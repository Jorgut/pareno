"""Private two-reviewer agreement gate. Does not certify reviewer identity or expertise."""
import argparse,hashlib,json,pathlib,sys
def canonical(value):return json.dumps(value,ensure_ascii=False,sort_keys=True,separators=(",",":")).encode()
def digest(value):return hashlib.sha256(canonical(value)).hexdigest()
def consensus(packet,a,b):
 records=packet["records"]
 if not isinstance(records,list) or not records:raise ValueError("Empty review packet")
 packet_hash=digest(packet)
 for reviewer in (a,b):
  if reviewer.get("packetSHA256")!=packet_hash or not all(isinstance(reviewer.get(k),str) and reviewer[k].strip() for k in ("reviewerRef","reviewDate")):raise ValueError("Reviewer metadata or packet digest mismatch")
 if a["reviewerRef"].strip().casefold()==b["reviewerRef"].strip().casefold():raise ValueError("Two distinct reviewers required")
 def decisions(r):
  rows=r["decisions"];out={x["id"]:x for x in rows}
  if len(out)!=len(rows) or set(out)!={x["id"] for x in records}:raise ValueError("Incomplete or duplicate decisions")
  return out
 da,db=decisions(a),decisions(b)
 accepted=[];disputed=[]
 for r in records:
  allowed={tuple(c["key"]) for c in r["candidates"]}
  def label(x):
   target=x.get("target");keys=x.get("expected")
   if target not in {"sense","abstain","exclude"} or not isinstance(keys,list) or any(not isinstance(k,list) or len(k)!=4 or not all(isinstance(v,str) for v in k) for k in keys):raise ValueError("Invalid reviewer decision")
   found={tuple(k) for k in keys}
   if not found<=allowed or len(found)!=len(keys) or bool(found)!=(target=="sense"):raise ValueError("Gold must refer to packet candidates")
   return target,found
  x,y=label(da[r["id"]]),label(db[r["id"]])
  if x!=y or r.get("truncated") or r.get("inventoryIncomplete") or x[0]=="exclude":
   disputed.append({"id":r["id"],"reason":"incomplete inventory" if r.get("truncated") or r.get("inventoryIncomplete") else "excluded or reviewer disagreement"});continue
  accepted.append({k:r[k] for k in ("id","group","locale","term","context")}|{"target":x[0],"expected":[list(k) for k in sorted(x[1])]})
 return accepted,{"scope":"reviewer metadata and exact decision agreement only; no identity authentication","packetSHA256":packet_hash,"reviewers":[a["reviewerRef"],b["reviewerRef"]],"total":len(records),"agreed":len(accepted),"excludedOrDisputed":disputed,"releaseApproved":False}
if __name__=="__main__":
 p=argparse.ArgumentParser();p.add_argument("--packet",required=True);p.add_argument("--review-a",required=True);p.add_argument("--review-b",required=True);p.add_argument("--gold-out",required=True);p.add_argument("--audit-out",required=True);a=p.parse_args()
 load=lambda path:json.loads(pathlib.Path(path).read_text())
 gold,audit=consensus(load(a.packet),load(a.review_a),load(a.review_b))
 pathlib.Path(a.gold_out).write_text(json.dumps(gold,ensure_ascii=False,indent=2))
 pathlib.Path(a.audit_out).write_text(json.dumps(audit,ensure_ascii=False,indent=2))
 print("Agreed",len(gold),"of",audit["total"],"private cases; see local audit. No release approval.")
