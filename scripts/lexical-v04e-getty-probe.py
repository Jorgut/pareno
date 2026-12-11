"""Bounded real Getty AAT Linked Art API research probe; not an approved dictionary pack."""
import datetime,hashlib,json,pathlib,urllib.request
ROOT=pathlib.Path("artifacts/lexical-v04d/v04e/getty")
# Source hierarchy references documented in Getty's editorial guidelines and record pages.
IDS=("300003217","300139081","300000888")
def main():
 ROOT.mkdir(parents=True,exist_ok=True);results=[]
 for ident in IDS:
  url="https://data.getty.edu/vocab/aat/"+ident
  req=urllib.request.Request(url,headers={"Accept":"application/ld+json, application/json","User-Agent":"PARENO-Research/0.4e"})
  with urllib.request.urlopen(req,timeout=40) as r:
   if not r.geturl().startswith(("https://data.getty.edu/","https://vocab.getty.edu/")):raise ValueError("Unexpected API redirect")
   raw=r.read(2_000_001)
  if len(raw)>2_000_000:raise ValueError("Unexpected record size")
  record=json.loads(raw)
  if not isinstance(record,dict) or record.get("type")!="Type" or not str(record.get("id","")).rstrip("/").endswith("/"+ident):raise ValueError("Unexpected Linked Art record identity")
  names=[x for x in record.get("identified_by",[]) if x.get("type")=="Name" and isinstance(x.get("content"),str)]
  notes=[x for x in record.get("referred_to_by",[]) if isinstance(x.get("content"),str)]
  if not names:raise ValueError("No attested concept names")
  (ROOT/(ident+".json")).write_bytes(raw)
  results.append({"id":ident,"sourceURL":url,"nameRecords":len(names),"noteRecords":len(notes),"sha256":hashlib.sha256(raw).hexdigest(),"bytes":len(raw)})
 report={"source":"Getty AAT Linked Art API","consulted":datetime.date.today().isoformat(),"license":"CC0 per new API usage guidelines","attribution":"Getty Vocabularies, Art & Architecture Thesaurus; canonical record IDs retained","scope":"live API smoke only, no frozen release or full bulk dataset; candidate concepts, not reviewed dictionary senses","records":results}
 (ROOT.parent/"getty-probe-aggregate.json").write_text(json.dumps(report,indent=2));print(json.dumps(report,indent=2))
if __name__=="__main__":main()
