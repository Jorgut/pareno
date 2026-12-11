"""Prepare private Getty terminology review packet from verified English name evidence."""
import hashlib,json,pathlib
ROOT=pathlib.Path("artifacts/lexical-v04d/v04e")
PIN="14789d70acec254c0af0fc210b28a1db9c67688ec13772afa5d805b5c2631dee"
def encode(x):return json.dumps(x,ensure_ascii=False,sort_keys=True,separators=(",",":")).encode()
def build(root=ROOT):
 raw=(root/"getty-full-language-review-evidence.json").read_bytes()
 if hashlib.sha256(raw).hexdigest()!=PIN:raise ValueError("Getty evidence checksum changed")
 source=json.loads(raw)
 if len(source["records"])!=6410 or len(source["deferred"])!=133:raise ValueError("Unexpected evidence coverage")
 ids=set();records=[]
 for r in source["records"]:
  ident=r["candidateId"]
  if ident in ids or r["locale"]!="en":raise ValueError("Unexpected identity")
  ids.add(ident)
  names=r["sourceEvidence"]["names"]
  if not names or any(n["languageID"] not in {"http://vocab.getty.edu/aat/300388277","https://data.getty.edu/vocab/aat/300388277"} for n in names):raise ValueError("Invalid language evidence")
  options=sorted({n["label"] for n in names if isinstance(n["label"],str) and n["label"].strip()})
  if not options:raise ValueError("No attested term options")
  records.append({"candidateId":ident,"locale":"en","termOptions":options,"sourceEvidence":r["sourceEvidence"],"decision":{"status":None,"term":None,"domain":None,"definition":None,"glossZhHans":None,"notes":""}})
 packet={"scope":"private expert review; select an attested English name; no preferred-name or definition inference","sourcePayloadSHA256":PIN,"records":records,"deferred":source["deferred"]}
 out=encode(packet);(root/"getty-professional-expert-packet.json").write_bytes(out)
 report={"candidateConcepts":len(records),"deferred":len(packet["deferred"]),"attestedNameOptions":sum(len(r["termOptions"]) for r in records),"packetSHA256":hashlib.sha256(out).hexdigest(),"reviewStatus":"unreviewed","distributionApproved":False}
 (root/"getty-review-packet-aggregate.json").write_text(json.dumps(report,indent=2));print(json.dumps(report,indent=2))
if __name__=="__main__":build()
