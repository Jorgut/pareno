"""Create a private Getty expert review packet; retain labels, never invent translations."""
import argparse,hashlib,json,pathlib
ROOT=pathlib.Path("artifacts/lexical-v04d/v04e")
PIN="34a0709461851d806bcfd447ce82ad3adaffbc8aea4109adf25734128549d3ba"
def build(root=ROOT):
 raw=(root/"getty-professional-union.json").read_bytes()
 if hashlib.sha256(raw).hexdigest()!=PIN:raise ValueError("Unrecognized Getty research snapshot")
 data=json.loads(raw)
 if len(data["records"])!=6543:raise ValueError("Unexpected concept inventory")
 records=[];deferred=[]
 for r in data["records"]:
  english=sorted({x["label"] for x in r["labels"] if (x.get("language") or "").lower().split("-")[0]=="en"})
  evidence={"url":r["id"],"labels":r["labels"],"domains":r["domains"],"sourcePayloadSHA256":PIN,"license":data["license"]}
  if not english:
   deferred.append({"candidateId":"getty:"+r["id"].rsplit("/",1)[-1],"sourceEvidence":evidence,"reason":"No explicitly English-tagged label; expert language verification required"});continue
  records.append({"candidateId":"getty:"+r["id"].rsplit("/",1)[-1],"term":english[0],"locale":"en","sourceEvidence":evidence,"decision":{"status":None,"domain":None,"definition":None,"glossZhHans":None,"notes":""}})
 return {"scope":"private expert review, source labels only; not dictionary definitions or grades","sourcePayloadSHA256":PIN,"records":records,"deferred":deferred}
if __name__=="__main__":
 p=argparse.ArgumentParser();p.add_argument("--out",type=pathlib.Path,required=True);a=p.parse_args()
 packet=build();raw=json.dumps(packet,ensure_ascii=False,sort_keys=True,separators=(",",":")).encode();a.out.write_bytes(raw)
 print(json.dumps({"source":"Getty AAT","reviewable":len(packet["records"]),"deferred":len(packet["deferred"]),"packetSHA256":hashlib.sha256(raw).hexdigest(),"status":"unreviewed"}))
