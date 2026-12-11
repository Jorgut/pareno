"""Bounded Linked Art language evidence audit; no inferred English labels."""
import argparse,hashlib,json,pathlib,re,urllib.request
ROOT=pathlib.Path("artifacts/lexical-v04d/v04e")
PIN="34a0709461851d806bcfd447ce82ad3adaffbc8aea4109adf25734128549d3ba"
ENGLISH={"http://vocab.getty.edu/aat/300388277","https://vocab.getty.edu/aat/300388277","https://data.getty.edu/vocab/aat/300388277"}
PREFERRED={"http://vocab.getty.edu/aat/300404670","https://vocab.getty.edu/aat/300404670","https://data.getty.edu/vocab/aat/300404670"}
def encode(x):return json.dumps(x,ensure_ascii=False,sort_keys=True,separators=(",",":")).encode()
def sha(b):return hashlib.sha256(b).hexdigest()
def ids(row,key):return {v["id"] for v in row.get(key,[]) if isinstance(v,dict) and isinstance(v.get("id"),str)}
def extract(record,ident):
 if record.get("type")!="Type" or not str(record.get("id","")).rstrip("/").endswith("/"+ident):raise ValueError("Unexpected concept identity")
 result=[]
 for n in record.get("identified_by",[]):
  if n.get("type")!="Name" or not isinstance(n.get("content"),str) or not n["content"].strip():continue
  langs=sorted(ids(n,"language"));english=bool(set(langs)&ENGLISH)
  result.append({"label":n["content"],"languageIDs":langs,"englishAttested":english,"preferred":bool(ids(n,"classified_as")&PREFERRED)})
 return result
def audit(root=ROOT,limit=12):
 raw=(root/"getty-professional-union.json").read_bytes()
 if sha(raw)!=PIN:raise ValueError("Unrecognized hierarchy snapshot")
 data=json.loads(raw);domains=sorted({d for r in data["records"] for d in r["domains"]})
 chosen={}
 for d in domains:
  for r in [r for r in data["records"] if d in r["domains"]][:2]:
   chosen[r["id"]]=r
 if len(chosen)>limit:raise ValueError("Audit request budget exceeded")
 records=[];deferred=[];metrics=[]
 for uri,r in sorted(chosen.items()):
  ident=uri.rsplit("/",1)[-1]
  if not re.fullmatch(r"[0-9]+",ident):raise ValueError("Invalid concept ID")
  url="https://data.getty.edu/vocab/aat/"+ident
  req=urllib.request.Request(url,headers={"Accept":"application/ld+json, application/json","User-Agent":"PARENO-Research/0.4e"})
  with urllib.request.urlopen(req,timeout=40) as res:
   if not res.geturl().startswith(("https://data.getty.edu/","https://vocab.getty.edu/")):raise ValueError("Unexpected redirect")
   b=res.read(2_000_001)
  if len(b)>2_000_000:raise ValueError("Record too large")
  names=extract(json.loads(b),ident)
  english=[n for n in names if n["englishAttested"]]
  evidence={"url":url,"names":names,"domains":r["domains"],"recordSHA256":sha(b),"sourcePayloadSHA256":PIN,"license":data["license"]}
  if english:
   best=sorted(english,key=lambda n:(not n["preferred"],n["label"]))[0]
   records.append({"candidateId":"getty:"+ident,"term":best["label"],"locale":"en","sourceEvidence":evidence,"decision":{"status":None,"domain":None,"definition":None,"glossZhHans":None,"notes":""}})
  else:deferred.append({"candidateId":"getty:"+ident,"sourceEvidence":evidence,"reason":"No attested English language identifier"})
  metrics.append({"id":ident,"names":len(names),"englishNames":len(english),"languageIDs":sorted({v for n in names for v in n["languageIDs"]}),"recordSHA256":sha(b)})
 packet={"scope":"bounded private language-evidence audit, unreviewed source names only","sourcePayloadSHA256":PIN,"records":records,"deferred":deferred}
 b=encode(packet);(root/"getty-language-review-pilot.json").write_bytes(b)
 report={"sampledConcepts":len(chosen),"englishAttestedConcepts":len(records),"deferred":len(deferred),"packetSHA256":sha(b),"records":metrics,"distributionApproved":False,"scope":"deterministic bounded pilot, not full inventory language coverage"}
 (root/"getty-language-audit-aggregate.json").write_text(json.dumps(report,indent=2));print(json.dumps(report,indent=2));return report
if __name__=="__main__":audit()
