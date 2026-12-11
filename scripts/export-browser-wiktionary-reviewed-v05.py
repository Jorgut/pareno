"""Research-only deterministic per-locale shards; no corpus redistribution."""
import argparse,hashlib,json,pathlib,sqlite3,collections,re
LOCALES=("es","fr","de","ru","ko","ar","he")
PIN="5ff2c072f8099f2d2ce484bd6957bf179f046d2ad37bc36555edf8bb84cb5291"
p=argparse.ArgumentParser();p.add_argument("--locale",choices=LOCALES,required=True);p.add_argument("--root",type=pathlib.Path,default=pathlib.Path("artifacts/lexical-v04d/corpus"));a=p.parse_args()
dest=a.root/"shards-reviewed-v2"/a.locale;dest.mkdir(parents=True,exist_ok=True)
def encode(x):return json.dumps(x,ensure_ascii=False,sort_keys=True,separators=(",",":")).encode()
with sqlite3.connect((a.root/(a.locale+".sqlite")).resolve().as_uri()+"?mode=ro",uri=True) as db:
 meta=dict(db.execute("select key,value from metadata"))
 if meta["archive_sha256"]!=PIN or meta["snapshot"]!="2026-10-01" or meta["locale"]!=a.locale:raise ValueError("Unapproved source snapshot")
 shards=[];rows=[];total=0;rejected=collections.Counter();samples=[]
 def flush():
  global rows,total
  if not rows:return
  data=encode(rows)
  if len(data)>24_000_000:raise ValueError("Shard size limit")
  name=f"{len(shards):05d}.json";(dest/name).write_bytes(data)
  shards.append(dict(name=name,count=len(rows),bytes=len(data),sha256=hashlib.sha256(data).hexdigest()))
  total+=len(rows);rows=[]
 for ident,word,pos,payload in db.execute("select id,word,pos,gloss from senses order by id"):
  w,p,gloss,tags,form_of,alt_of=json.loads(payload)
  if w!=word or p!=pos:raise ValueError("Indexed payload identity mismatch")
  issues=[]
  if not re.fullmatch(r'[a-f0-9]{64}',ident):issues.append('id')
  if not isinstance(word,str) or not word.strip():issues.append('word')
  if not isinstance(pos,str):issues.append('pos')
  if not isinstance(gloss,list) or not gloss or not all(isinstance(x,str) and x.strip() for x in gloss):issues.append('definitions')
  if not isinstance(tags,list) or not all(isinstance(x,str) for x in tags):issues.append('tags')
  if not isinstance(form_of,list):issues.append('formOf')
  if not isinstance(alt_of,list):issues.append('altOf')
  if issues:
   rejected.update(issues)
   if len(samples)<20:samples.append(dict(id=ident,fields=issues))
   continue
  rows.append(dict(id=ident,word=word,pos=pos,definitions=gloss,tags=tags,formOf=form_of,altOf=alt_of))
  if len(rows)>=5000:flush()
 flush()
 baseline=db.execute("select count(*) from senses").fetchone()[0]
 excluded=baseline-total
 if total<1:raise ValueError('Empty reviewed resource')
 audit=dict(locale=a.locale,baseline=baseline,accepted=total,excluded=excluded,fieldFailures=dict(rejected),sampleIDs=samples)
 (dest/'quality-audit.json').write_bytes(encode(audit))
 print(json.dumps(audit))
 manifest=dict(schema=1,exportRevision=2,locale=a.locale,source="english-wiktionary-kaikki",snapshot=meta["snapshot"],archiveSHA256=PIN,license=meta["license"],attribution="English Wiktionary contributors; Kaikki/Wiktextract",definitionLocale="en",count=total,shards=shards)
 raw=encode(manifest);(dest/"manifest.json").write_bytes(raw)
 print(json.dumps(dict(locale=a.locale,count=total,shards=len(shards),bytes=sum(s["bytes"] for s in shards),manifestSHA256=hashlib.sha256(raw).hexdigest())))
