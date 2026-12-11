"""Non-commercial research audit only. Never export these resources into product packs."""
import csv,hashlib,io,json,pathlib,urllib.request,unicodedata
ROOT=pathlib.Path("artifacts/lexical-v04d/v04e/cefrlex-nc")
SOURCES={
 "fr":("FLELex-Beacco","https://cental.uclouvain.be/cefrlex/static/resources/fr/FleLex_TT_Beacco.tsv","https://cental.uclouvain.be/cefrlex/flelex/download/"),
 "es":("ELELex","https://cental.uclouvain.be/cefrlex/static/resources/es/ELELex.tsv","https://cental.uclouvain.be/cefrlex/elelex/download/")
}
def audit(locale,source,raw):
 if len(raw)>30_000_000:raise ValueError("Source exceeds audit size limit")
 text=raw.decode("utf-8-sig")
 reader=csv.reader(io.StringIO(text),delimiter="\t")
 columns=next(reader);rows=[];bad=0
 for row in reader:
  if not row or not any(x.strip() for x in row):continue
  if len(row)!=len(columns):bad+=1;continue
  rows.append(row)
 if len(rows)<1000 or bad>len(rows)//100:raise ValueError("Unexpected TSV shape")
 # Report observed schema first; do not infer a grade from a frequency column.
 return {"locale":locale,"source":source[0],"url":source[1],"officialPage":source[2],"license":"CC-BY-NC-SA-4.0","commercialUseApproved":False,"distributionApproved":False,"sha256":hashlib.sha256(raw).hexdigest(),"bytes":len(raw),"columns":columns,"rows":len(rows),"malformedRows":bad,"scope":"research-only schema audit; no learner or sense-level CEFR assignment"}
def main():
 ROOT.mkdir(parents=True,exist_ok=True);reports=[]
 for locale,s in SOURCES.items():
  req=urllib.request.Request(s[1],headers={"User-Agent":"PARENO-Research/0.4e"})
  with urllib.request.urlopen(req,timeout=90) as r:
   if not r.geturl().startswith("https://cental.uclouvain.be/"):raise ValueError("Unexpected redirect")
   raw=r.read(30_000_001)
  report=audit(locale,s,raw);(ROOT/(locale+".tsv")).write_bytes(raw);reports.append(report)
 (ROOT.parent/"cefrlex-nc-aggregate.json").write_text(json.dumps(reports,indent=2));print(json.dumps(reports,indent=2))
if __name__=="__main__":main()
