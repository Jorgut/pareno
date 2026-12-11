"""Local candidate-name index, not approved terminology or distributable definitions."""
import hashlib,json,pathlib,unicodedata
ROOT=pathlib.Path("artifacts/lexical-v04d/v04e")
PINS={"getty":("getty-professional-expert-packet.json","c933dc054c1391d56be0a3e2738bbd8954ed5b720bbfdbb977fe3aaaf0362ff5"),"mdn":("mdn-professional-candidates.json","e5019a930f48f27aaf8becc6de3dc034f047af1f56d408a390744e827471f580")}
def encode(x):return json.dumps(x,ensure_ascii=False,sort_keys=True,separators=(",",":")).encode()
def build(source,root=ROOT):
 filename,pin=PINS[source];raw=(root/filename).read_bytes()
 if hashlib.sha256(raw).hexdigest()!=pin:raise ValueError("Candidate source checksum mismatch")
 data=json.loads(raw);rows=[];seen=set()
 for r in data["records"]:
  if source=="getty":
   ident=r["candidateId"];names=r["termOptions"];ev=r["sourceEvidence"];url=ev["url"];domains=ev["domains"]
  else:
   ident="mdn:"+r["id"];names=[r["term"]];url=r["sourceURL"];domains=["software-ai"]
  if ident in seen or not names or any(not isinstance(n,str) or not n.strip() or len(n)>512 for n in names):raise ValueError("Invalid candidate identity")
  if not isinstance(url,str) or not url.startswith(("https://data.getty.edu/","https://developer.mozilla.org/")):raise ValueError("Invalid source URL")
  seen.add(ident)
  rows.append({"id":ident,"names":sorted(set(unicodedata.normalize("NFC",n) for n in names)),"domains":sorted(set(domains)),"url":url})
 expected=6410 if source=="getty" else 614
 if len(rows)!=expected:raise ValueError("Unexpected coverage")
 payload={"schemaVersion":1,"source":source,"sourceDigest":pin,"reviewStatus":"unreviewed","distributionApproved":False,"records":sorted(rows,key=lambda r:r["id"])}
 b=encode(payload);(root/(source+"-professional-index.json")).write_bytes(b)
 report={"source":source,"sourceDigest":pin,"concepts":len(rows),"nameAssociations":sum(len(r["names"]) for r in rows),"uniqueExactNames":len({n for r in rows for n in r["names"]}),"bytes":len(b),"sha256":hashlib.sha256(b).hexdigest(),"reviewStatus":"unreviewed","distributionApproved":False}
 (root/(source+"-professional-index-aggregate.json")).write_text(json.dumps(report,indent=2));print(json.dumps(report,indent=2))
if __name__=="__main__":
 import argparse
 p=argparse.ArgumentParser();p.add_argument("--source",choices=PINS,required=True);a=p.parse_args();build(a.source)
