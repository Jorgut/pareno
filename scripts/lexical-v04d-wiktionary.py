"""Local research importer for explicitly acquired per-language English Wiktionary JSONL.
No automatic download of deprecated endpoints; no raw data redistribution."""
import argparse, collections, gzip, hashlib, json, pathlib, sqlite3, unicodedata
LOCALES={"es","fr","de","ru","ko","ar","he"}
def relation_targets(sense):
 # Relation-only records are navigation hints, never definitions.
 for kind in ("form_of","alt_of"):
  targets=sense.get(kind,[])
  if not isinstance(targets,list): continue
  for target in targets:
   if isinstance(target,dict) and isinstance(target.get("word"),str) and target["word"].strip():
    yield kind,unicodedata.normalize("NFC",target["word"])
def main():
 p=argparse.ArgumentParser()
 p.add_argument("--locale",choices=sorted(LOCALES),required=True)
 p.add_argument("--input",type=pathlib.Path,required=True)
 p.add_argument("--sha256",required=True)
 p.add_argument("--snapshot",required=True)
 p.add_argument("--output",type=pathlib.Path,required=True)
 a=p.parse_args()
 h=hashlib.sha256()
 with a.input.open("rb") as f:
  while b:=f.read(1024*1024): h.update(b)
 if h.hexdigest()!=a.sha256: raise ValueError("Source digest mismatch")
 if a.output.resolve()==a.input.resolve(): raise ValueError("Output must differ from input")
 a.output.parent.mkdir(parents=True,exist_ok=True)
 tmp=a.output.with_suffix(".tmp");tmp.unlink(missing_ok=True)
 db=sqlite3.connect(tmp)
 n=0;skipped=0;expanded=0;skip_reasons=collections.Counter()
 try:
  db.executescript("CREATE TABLE senses(id TEXT PRIMARY KEY,word TEXT NOT NULL,pos TEXT NOT NULL,gloss TEXT NOT NULL,tags TEXT NOT NULL) WITHOUT ROWID; CREATE INDEX word_idx ON senses(word); CREATE TABLE metadata(key TEXT PRIMARY KEY,value TEXT NOT NULL); CREATE TABLE relations(word TEXT NOT NULL,pos TEXT NOT NULL,kind TEXT NOT NULL,target TEXT NOT NULL,PRIMARY KEY(word,pos,kind,target)) WITHOUT ROWID;")
  opener=gzip.open if a.input.suffix==".gz" else open
  with opener(a.input,"rb") as f:
   while line:=f.readline(8_000_001):
    expanded+=len(line)
    if len(line)>8_000_000 or expanded>20_000_000_000: raise ValueError("Input limit")
    row=json.loads(line)
    if row.get("lang_code")!=a.locale: continue
    word=row.get("word");pos=row.get("pos")
    if not isinstance(word,str) or not word or not isinstance(pos,str):
     skipped+=1;skip_reasons['invalid_word_or_pos']+=1;continue
    word=unicodedata.normalize("NFC",word)
    for sense in row.get("senses",[]):
     gloss=sense.get("glosses",[])
     tags=sense.get("tags",[])
     for kind,target in relation_targets(sense):
      db.execute("INSERT OR IGNORE INTO relations VALUES (?,?,?,?)",(word,pos,kind,target))
     if not isinstance(gloss,list) or not gloss or not all(isinstance(x,str) and x.strip() for x in gloss):
      skipped+=1
      if isinstance(gloss,list) and not gloss:
       reason='missing_gloss_with_relation' if sense.get('form_of') or sense.get('alt_of') else 'missing_gloss_without_relation'
      else: reason='invalid_gloss'
      skip_reasons[reason]+=1
      continue
     if not isinstance(tags,list) or not all(isinstance(x,str) for x in tags): raise ValueError("Unexpected tags")
     payload=json.dumps([word,pos,gloss,tags,sense.get("form_of",[]),sense.get("alt_of",[])],ensure_ascii=False,sort_keys=True)
     ident=hashlib.sha256(payload.encode()).hexdigest()
     # Preserve form-of and alternate-form relationships in payload, do not treat as independent lemmas.
     db.execute("INSERT OR IGNORE INTO senses VALUES (?,?,?,?,?)",(ident,word,pos,payload,json.dumps(tags,ensure_ascii=False)))
     n+=1
  meta={"locale":a.locale,"source":"English Wiktionary via Kaikki/Wiktextract","snapshot":a.snapshot,"sha256":a.sha256,"glossLanguage":"en","license":"CC BY-SA / GFDL; exact terms require distribution review","notice":"https://kaikki.org/dictionary/","scope":"local research"}
  db.executemany("INSERT INTO metadata VALUES (?,?)",meta.items())
  count=db.execute("SELECT count(*) FROM senses").fetchone()[0]
  if not count or db.execute("PRAGMA integrity_check").fetchone()[0]!="ok": raise ValueError("Empty or corrupt index")
  report={**meta,"sourceSenseRows":n,"indexedRecords":count,"uniqueForms":db.execute("SELECT count(DISTINCT word) FROM senses").fetchone()[0],"skipped":skipped,"skipReasons":dict(sorted(skip_reasons.items())),"relationRecords":db.execute("SELECT count(*) FROM relations").fetchone()[0],"relationOnlyForms":db.execute("SELECT count(DISTINCT r.word) FROM relations r WHERE NOT EXISTS (SELECT 1 FROM senses s WHERE s.word=r.word)").fetchone()[0]}
  db.commit()
 finally: db.close()
 tmp.replace(a.output)
 report["databaseBytes"]=a.output.stat().st_size
 print(json.dumps(report,ensure_ascii=False,indent=2))
if __name__=="__main__": main()
