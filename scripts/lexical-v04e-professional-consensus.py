"""Private expert consensus: no automatic professional terminology approval."""
import argparse,hashlib,json,pathlib,unicodedata
DOMAINS={"architecture-urban","interior-landscape","hci-ux","software-ai","business-finance","academic","law-medicine"}
def encode(x):return json.dumps(x,ensure_ascii=False,sort_keys=True,separators=(",",":")).encode()
def digest(x):return hashlib.sha256(encode(x)).hexdigest()
def norm(x):return unicodedata.normalize("NFC",x.strip())
def consensus(packet,a,b):
 records=packet["records"];ids={r["candidateId"] for r in records}
 if not records or len(ids)!=len(records):raise ValueError("Invalid candidate packet")
 pin=digest(packet)
 def decisions(review):
  if review.get("packetSHA256")!=pin or not all(isinstance(review.get(k),str) and review[k].strip() for k in ("reviewerRef","reviewDate","expertise")):raise ValueError("Reviewer provenance missing")
  rows=review["decisions"];mapped={r["candidateId"]:r for r in rows}
  if len(mapped)!=len(rows) or set(mapped)!=ids:raise ValueError("Incomplete or duplicate reviews")
  return mapped
 if str(a.get("reviewerRef","")).strip().casefold()==str(b.get("reviewerRef","")).strip().casefold():raise ValueError("Distinct reviewer references required")
 da,db=decisions(a),decisions(b)
 def label(r,candidate):
  status=r.get("status")
  if status in {"reject","defer"}:return (status,None,None,None,None)
  if status!="accept" or r.get("domain") not in DOMAINS or not all(isinstance(r.get(k),str) and norm(r[k]) for k in ("definition","glossZhHans")):raise ValueError("Accepted term requires domain, definition and Chinese gloss")
  options=candidate.get("termOptions")
  if options is not None:
   if not isinstance(options,list) or not options or any(not isinstance(t,str) or not t.strip() for t in options) or r.get("term") not in options:raise ValueError("Select an exact source-attested term")
   term=r["term"]
  else:term=candidate["term"]
  return status,r["domain"],norm(r["definition"]),norm(r["glossZhHans"]),term
 accepted=[];excluded=[]
 for r in records:
  x,y=label(da[r["candidateId"]],r),label(db[r["candidateId"]],r)
  if x!=y or x[0]!="accept":excluded.append({"candidateId":r["candidateId"],"reason":"disagreement" if x!=y else x[0]});continue
  # No grades or rights approval inferred; preserve the exact source evidence.
  accepted.append({"candidateId":r["candidateId"],"term":x[4],"locale":r["locale"],"domain":x[1],"definition":x[2],"glossZhHans":x[3],"sourceEvidence":r["sourceEvidence"],"reviewStatus":"two-reviewer-exact-agreement","distributionApproved":False,"grade":None})
 return accepted,{"packetSHA256":pin,"reviewers":[a["reviewerRef"],b["reviewerRef"]],"total":len(records),"accepted":len(accepted),"excluded":excluded,"scope":"agreement of supplied decisions only; reviewer credentials, independence and rights require human verification","distributionApproved":False}
def main():
 p=argparse.ArgumentParser()
 for k in ("packet","review-a","review-b","accepted-out","audit-out"):p.add_argument("--"+k,type=pathlib.Path,required=True)
 a=p.parse_args();read=lambda path:json.loads(path.read_text())
 accepted,audit=consensus(read(a.packet),read(a.review_a),read(a.review_b))
 a.accepted_out.write_bytes(encode(accepted));a.audit_out.write_bytes(encode(audit));print(json.dumps({"total":audit["total"],"accepted":audit["accepted"],"distributionApproved":False}))
if __name__=="__main__":main()
