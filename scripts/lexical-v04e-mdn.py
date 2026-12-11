"""Pinned MDN glossary candidate ingestion. No third-party definitions committed."""
import hashlib,json,pathlib,re,subprocess,tempfile
ROOT=pathlib.Path("artifacts/lexical-v04d/v04e")
COMMIT="dbd34c7e56c48d4b23dc1fe27a3afe1182942881"
URL="https://github.com/mdn/content.git"
def parse(path,base):
 raw=path.read_bytes()
 if len(raw)>250000:raise ValueError("Unexpected glossary file size")
 text=raw.decode("utf-8")
 if not text.startswith("---\n"):raise ValueError("Missing front matter")
 _,front,body=text.split("---",2)
 fields={}
 for key in ("title","slug"):
  m=re.search(r"^"+key+r":\s*(.+)$",front,re.M)
  if not m:raise ValueError("Missing "+key)
  fields[key]=m.group(1).strip().strip("'"+'"')
 if not fields["slug"].startswith("Glossary/"):raise ValueError("Unexpected slug")
 # Keep original Markdown, not a fabricated or automatically simplified definition.
 # Exclude front matter and ancillary license claims; all content remains local pending review.
 paragraphs=[p.strip() for p in re.split(r"\n\s*\n",body.strip()) if p.strip()]
 intro=next((p for p in paragraphs if not p.startswith(("#","{{","[!","<!--","\x60\x60\x60",">"))),None)
 if not intro:return None
 return {"id":fields["slug"],"term":fields["title"],"introMarkdown":intro,"sourceURL":"https://developer.mozilla.org/en-US/docs/"+fields["slug"],"sourceFile":str(path.relative_to(base)),"sourceFileSHA256":hashlib.sha256(raw).hexdigest(),"sourceCommit":COMMIT,"reviewStatus":"unreviewed"}
def main():
 ROOT.mkdir(parents=True,exist_ok=True)
 with tempfile.TemporaryDirectory() as tmp:
  base=pathlib.Path(tmp)/"mdn"
  subprocess.run(["git","init",str(base)],check=True,stdout=subprocess.DEVNULL)
  def git(*args):return subprocess.check_output(["git","-C",str(base),*args],text=True)
  git("remote","add","origin",URL);git("config","remote.origin.promisor","true");git("config","remote.origin.partialclonefilter","blob:none")
  git("sparse-checkout","init","--cone");git("sparse-checkout","set","files/en-us/glossary")
  git("fetch","--depth=1","--filter=blob:none","origin",COMMIT);git("checkout","--detach","FETCH_HEAD")
  if git("rev-parse","HEAD").strip()!=COMMIT:raise ValueError("Snapshot mismatch")
  rows=[];skipped=0
  for path in sorted((base/"files/en-us/glossary").glob("*/index.md")):
   r=parse(path,base)
   if r:rows.append(r)
   else:skipped+=1
  if len(rows)<300 or len({r["id"] for r in rows})!=len(rows):raise ValueError("Unexpected candidate inventory")
  payload={"source":"MDN Web Docs glossary","commit":COMMIT,"license":"CC BY-SA 2.5 or later unless otherwise indicated; record-level rights review pending","attribution":"MDN contributors; per-record source URL and Git commit retained","scope":"software/web/accessibility candidate terms; original introductory Markdown, not reviewed dictionary definitions","records":rows}
  b=json.dumps(payload,ensure_ascii=False,sort_keys=True,separators=(",",":")).encode()
  (ROOT/"mdn-professional-candidates.json").write_bytes(b)
  report={"sourceCommit":COMMIT,"candidateRecords":len(rows),"uniqueTitles":len({r["term"] for r in rows}),"skipped":skipped,"bytes":len(b),"sha256":hashlib.sha256(b).hexdigest(),"reviewStatus":"unreviewed"}
  (ROOT/"mdn-professional-aggregate.json").write_text(json.dumps(report,indent=2));print(json.dumps(report,indent=2))
if __name__=="__main__":main()
