#!/usr/bin/env python3
"""Local-only candidate extraction. First acquisition observes, not authenticates, a digest."""
import argparse, collections, gzip, hashlib, json, pathlib, re, unicodedata, urllib.request
ROOT=pathlib.Path(__file__).resolve().parents[1]
MAX_COMPRESSED=300_000_000
MAX_EXPANDED=3_000_000_000
MAX_LINE=2_000_000
HAN=re.compile(r"[\u3400-\u9fff\U00020000-\U000323af]")
TERM=re.compile(r"[a-z][a-z' -]{0,79}")
def encode(value):return json.dumps(value,ensure_ascii=False,sort_keys=True,separators=(",",":")).encode()
def norm(value):return " ".join(unicodedata.normalize("NFC",value).split())
def catalog(source):
 with urllib.request.urlopen(source["catalog"],timeout=60) as r:raw=r.read(1_000_001)
 if len(raw)>1_000_000:raise ValueError("Catalog size exceeded")
 page=raw.decode("utf-8")
 for token in [source["dumpDate"],source["extractedDate"],*source["extractorRevisions"]]:
  if token not in page:raise ValueError("Catalog edition changed; review and pin explicitly")
 return hashlib.sha256(raw).hexdigest()
def acquire(source,dest):
 before=catalog(source);h=hashlib.sha256();n=0;tmp=dest.with_suffix(".part")
 try:
  req=urllib.request.Request(source["url"],headers={"User-Agent":"PARENO-Research/0.10"})
  with urllib.request.urlopen(req,timeout=120) as r,tmp.open("wb") as f:
   if not r.geturl().startswith("https://kaikki.org/"):raise ValueError("Unexpected archive redirect")
   while b:=r.read(1024*1024):
    n+=len(b)
    if n>MAX_COMPRESSED:raise ValueError("Archive size limit")
    h.update(b);f.write(b)
  after=catalog(source)
  if before!=after:raise ValueError("Catalog changed during acquisition")
  if source.get("archiveSHA256") and h.hexdigest()!=source["archiveSHA256"]:raise ValueError("Pinned archive mismatch")
  tmp.replace(dest)
  return h.hexdigest(),n,before
 finally:tmp.unlink(missing_ok=True)
def extract(stream):
 stats=collections.Counter();rows=collections.defaultdict(dict);expanded=0
 while raw:=stream.readline(MAX_LINE+1):
  if len(raw)>MAX_LINE:raise ValueError("Oversized JSONL record")
  expanded+=len(raw)
  if expanded>MAX_EXPANDED:raise ValueError("Expanded size limit")
  stats["records"]+=1
  e=json.loads(raw)
  if e.get("lang_code")!="en":continue
  stats["englishRecords"]+=1
  word=e.get("word")
  if not isinstance(word,str):stats["invalidHeadwords"]+=1;continue
  term=norm(word).lower()
  if not TERM.fullmatch(term):stats["invalidHeadwords"]+=1;continue
  pos=e.get("pos") or "unknown"
  if pos in {"character","symbol","punct","romanization","prefix","suffix","infix","interfix","circumfix","letter"}:stats["excludedPOS"]+=1;continue
  for sense in e.get("senses",[]):
   stats["englishSenses"]+=1
   tags=sense.get("tags",[])
   if sense.get("form_of") or sense.get("alt_of") or any(t in tags for t in ("form-of","alt-of","no-gloss")):stats["referenceOnlySenses"]+=1;continue
   glosses=sorted(set(norm(g) for g in sense.get("glosses",[]) if isinstance(g,str) and HAN.search(g) and 0<len(norm(g))<=320))
   if not glosses:stats["noEligibleChineseGloss"]+=1;continue
   # Exact extracted record identity; no inferred sense equivalence or grading.
   record={"sourceWord":word,"pos":pos,"glosses":glosses,"tags":sorted(t for t in tags if isinstance(t,str))}
   ident=hashlib.sha256(encode(record)).hexdigest()
   rows[term][ident]={"id":ident,**record}
   stats["eligibleSenseOccurrences"]+=1
 result=[{"term":term,"senses":[senses[i] for i in sorted(senses)]} for term,senses in sorted(rows.items())]
 return result,{**stats,"expandedBytes":expanded,"uniqueHeadwords":len(result),"uniqueHeadwordSenseLinks":sum(len(x["senses"]) for x in result),"glossLinks":sum(len(s["glosses"]) for x in result for s in x["senses"])}
def compare(rows,freedict,editorial,ecdict):
 k={r["term"] for r in rows};f={r["term"] for r in freedict};p={r["term"] for r in editorial};e={r["term"] for r in ecdict}
 return {"editorial":len(p),"freedict":len(f),"ecdict":len(e),"kaikki":len(k),"kaikkiOverlapFreeDict":len(k&f),"kaikkiNewVsEditorialFreeDict":len(k-(p|f)),"unionWithoutECDICT":len(p|f|k),"unionWithECDICTResearchOnly":len(p|f|k|e)}
def main():
 p=argparse.ArgumentParser();p.add_argument("--freedict",type=pathlib.Path,required=True);p.add_argument("--ecdict",type=pathlib.Path,required=True);p.add_argument("--archive",type=pathlib.Path);p.add_argument("--archive-sha256");p.add_argument("--output",type=pathlib.Path,default=ROOT/"artifacts/dictionary-v010/d022");a=p.parse_args()
 source=next(s for s in json.loads((ROOT/"docs/research/dictionary-v0.10/source-registry.json").read_text())["sources"] if s["id"]=="kaikki-zhwiktionary")
 a.output.mkdir(parents=True,exist_ok=True)
 if a.archive:
  if not a.archive_sha256:raise ValueError("Local archive requires explicit SHA256")
  size=a.archive.stat().st_size
  if size>MAX_COMPRESSED:raise ValueError("Archive too large")
  with a.archive.open("rb") as f:digest=hashlib.file_digest(f,"sha256").hexdigest()
  if digest!=a.archive_sha256 or source.get("archiveSHA256",digest)!=digest:raise ValueError("Local archive digest mismatch")
  path=a.archive;catalog_digest=None
 else:
  path=a.output/"zh-extract.jsonl.gz";digest,size,catalog_digest=acquire(source,path)
 def verified_json(path,pin):
  raw=path.read_bytes()
  if hashlib.sha256(raw).hexdigest()!=pin:raise ValueError("Comparison baseline digest mismatch")
  return json.loads(raw)
 f=verified_json(a.freedict,"b5d9c8a042d766e02c027c3db2c5bfc29498b792f5c50ace27b2decab7a12771")
 e=verified_json(a.ecdict,"5d43a4b290f874e4fe4c2210b05a5b8b77730a62e91f961dc46cd68fcaec4aed")
 editorial=json.loads((ROOT/"browser-extension/daily-glossary.json").read_text())
 with gzip.open(path,"rb") as stream:rows,stats=extract(stream)
 if not rows:raise ValueError("No Chinese glosses for English")
 payload={"schema":1,"source":source["id"],"dumpDate":source["dumpDate"],"archiveSHA256":digest,"sourceLocale":"en","definitionLocale":"zh","scope":"extracted candidate glosses; case-folded lookup; source record provenance retained; no independent quality, script or sense grade certification","licenseDeclaration":source["licenseDeclaration"],"attribution":"Chinese Wiktionary contributors; Kaikki / Wiktextract; Tatu Ylonen","distributionApproved":False,"entries":rows}
 raw=encode(payload);(a.output/"candidate.json").write_bytes(raw)
 report={**stats,**compare(rows,f["entries"],editorial["entries"],e["entries"]),"archiveSHA256":digest,"archiveBytes":size,"catalogSHA256":catalog_digest,"snapshotStatus":"pinned" if source.get("archiveSHA256")==digest else "first-observation","payloadSHA256":hashlib.sha256(raw).hexdigest(),"payloadBytes":len(raw),"distributionApproved":False,"independentQualityVerified":False}
 (a.output/"audit.json").write_text(json.dumps(report,indent=2));print(json.dumps(report))
if __name__=="__main__":main()
