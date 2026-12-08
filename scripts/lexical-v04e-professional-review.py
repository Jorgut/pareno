"""Private source-linked candidate review packet. Do not commit third-party content or reviewer decisions."""
import argparse,hashlib,json,pathlib
ROOT=pathlib.Path("artifacts/lexical-v04d/v04e")
MDN_SHA="e5019a930f48f27aaf8becc6de3dc034f047af1f56d408a390744e827471f580"
MDN_COMMIT="dbd34c7e56c48d4b23dc1fe27a3afe1182942881"
def encode(value):return json.dumps(value,ensure_ascii=False,sort_keys=True,separators=(",",":")).encode()
def read_pinned(path,digest):
 raw=path.read_bytes()
 if hashlib.sha256(raw).hexdigest()!=digest:raise ValueError("Candidate source digest mismatch")
 return json.loads(raw)
def mdn_packet(root=ROOT):
 data=read_pinned(root/"mdn-professional-candidates.json",MDN_SHA)
 if data.get("commit")!=MDN_COMMIT or len(data.get("records",[]))!=614:raise ValueError("Candidate snapshot mismatch")
 records=[]
 for r in data["records"]:
  records.append({"candidateId":"mdn:"+r["id"],"term":r["term"],"locale":"en","sourceEvidence":{"url":r["sourceURL"],"commit":r["sourceCommit"],"fileSHA256":r["sourceFileSHA256"],"introMarkdown":r["introMarkdown"],"license":data["license"]},"decision":{"status":None,"domain":None,"definition":None,"glossZhHans":None,"notes":""}})
 return {"scope":"private expert review; source excerpts are not approved definitions; no CEFR claim","sourcePayloadSHA256":MDN_SHA,"records":records}
def main():
 p=argparse.ArgumentParser();p.add_argument("--out",type=pathlib.Path,required=True);a=p.parse_args()
 packet=mdn_packet();raw=encode(packet);a.out.write_bytes(raw)
 print(json.dumps({"source":"MDN","records":len(packet["records"]),"packetSHA256":hashlib.sha256(raw).hexdigest(),"status":"unreviewed"}))
if __name__=="__main__":main()
