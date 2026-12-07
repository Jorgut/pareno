"""Research-only, pinned-source import. No audio, examples or external data redistribution."""
import argparse, hashlib, json, pathlib, re, sqlite3, unicodedata, urllib.request, xml.etree.ElementTree as ET
ROOT=pathlib.Path("artifacts/lexical-v04d")
KO="https://raw.githubusercontent.com/spellcheck-ko/korean-dict-nikl-krdict/e7249562dca526461a347eb2cc5a2e67a17c4488/"
AR="https://raw.githubusercontent.com/freedict/fd-dictionaries/5bdceeac8d0dba3298c1bebe734f60d54dad30f7/ara-eng/"
KOPINS={
"5000.xml":"c11b53abd04a53c503ec107b94003ed66276d0a8","10000.xml":"d345ec6a0d87b2809ea1feb6f6148ea8839025c7","15000.xml":"d66c318e0d07f10da45634f0d6037820f1707afa","20000.xml":"152c468c7fb2b1c75b7874c6f72712db80418504","25000.xml":"9a865cab64ee88477eb3f7b4b07ccd0265423de2","30000.xml":"96ffd985573462d22bc9ab3f13410bc5d8825ce8","35000.xml":"3a3d45454ab3433cb750827249661de34cefff42","40000.xml":"78f2152f70bf432abac96217ad7fce2ea7aaaee0","45000.xml":"4514168fdcc081761972a646d11ae003a97519df","50000.xml":"a2cd1fd3da83b5e12debab29c603a3911da37014","51947.xml":"a0f48359625e32b7490ac4cf08521772e3593d25"}
SOURCES={"krdict":(KO,KOPINS,"ko","CC-BY-SA-2.0-KR","National Institute of Korean Language; archived spellcheck-ko XML mirror","2019-08-02"),
"freedict":(AR,{"ara-eng.tei":"c58534ff3b79b4db433ce10f519ccc1c0990f49a"},"ar","GPL-2.0-or-later","Arabeyes.org / FreeDict contributors","0.6.3")}
def fetch(url,pin):
 with urllib.request.urlopen(urllib.request.Request(url,headers={"User-Agent":"PARENO-Research/0.4d"}),timeout=120) as r:
  if not r.geturl().startswith("https://raw.githubusercontent.com/"): raise ValueError("Unexpected redirect")
  b=r.read(45_000_001)
 if len(b)>45_000_000 or hashlib.sha1(("blob "+str(len(b))+"\0").encode()+b).hexdigest()!=pin: raise ValueError("Pinned Git blob mismatch")
 return b
def feat(e,k):
 if e is None:return ""
 return next((f.get("val","").strip() for f in e.findall("feat") if f.get("att")==k),"")
def ko_rows(root):
 for e in root.iter("LexicalEntry"):
  w=feat(e.find("Lemma"),"writtenForm");ident=e.get("val")
  for s in e.findall("Sense"):
   if not w or not ident or not s.get("val"):continue
   for equiv in s.findall("Equivalent"):
    if feat(equiv,"language")!="영어":continue
    d=feat(equiv,"definition");g=feat(equiv,"lemma")
    if d:yield (ident+":"+s.get("val"),w,[d],g,"definition")
def ar_rows(root):
 ns={"t":"http://www.tei-c.org/ns/1.0"}
 for i,e in enumerate(root.findall(".//t:body/t:entry",ns)):
  words=[x.text.strip() for x in e.findall("t:form/t:orth",ns) if x.text and x.text.strip()]
  for j,s in enumerate(e.findall("t:sense",ns)):
   glosses=[ "".join(x.itertext()).strip() for x in s.findall("t:cit[@type='trans']/t:quote",ns)]
   glosses=[g for g in glosses if g]
   for k,w in enumerate(words):
    if glosses:yield (f"{i}:{j}:{k}",w,glosses,"","translation")
def parse_ko(b):
 # Some historical exports contain invalid XML characters. Preserve source bytes,
 # quarantine entire malformed entries rather than altering any definition.
 try:
  return ko_rows(ET.fromstring(b)),0,False
 except ET.ParseError:
  starts=len(re.findall(rb"<LexicalEntry(?:\s|>)",b))
  chunks=re.findall(rb"<LexicalEntry(?:\s[^>]*|)>(.*?)</LexicalEntry>",b,re.S)
  blocks=list(re.finditer(rb"<LexicalEntry(?:\s[^>]*|)>.*?</LexicalEntry>",b,re.S))
  if not starts or len(blocks)!=starts or len(chunks)!=starts or b.count(b"</LexicalEntry>")!=starts:raise ValueError("Unbalanced lexical entry boundaries")
  rows=[];rejected=0
  for block in blocks:
   try:e=ET.fromstring(block.group())
   except ET.ParseError:rejected+=1;continue
   rows.extend(ko_rows(e))
  if not rows or rejected>max(1,starts//100):raise ValueError("Excess malformed entries")
  return rows,rejected,True
def build(source):
 base,pins,locale,license,attribution,version=SOURCES[source]
 ROOT.mkdir(parents=True,exist_ok=True);tmp=ROOT/(source+".tmp");out=ROOT/(source+".sqlite");tmp.unlink(missing_ok=True)
 db=sqlite3.connect(tmp);digests={};quarantine={}
 try:
  db.executescript("CREATE TABLE metadata(key TEXT PRIMARY KEY,value TEXT NOT NULL); CREATE TABLE senses(id TEXT PRIMARY KEY,word TEXT NOT NULL,definitions TEXT NOT NULL,gloss TEXT NOT NULL,kind TEXT NOT NULL); CREATE INDEX word_idx ON senses(word);")
  for filename,pin in pins.items():
   b=fetch(base+filename,pin);digests[filename]=hashlib.sha256(b).hexdigest()
   # ElementTree does not retrieve external DTDs; reject internal entity declarations.
   if b"<!ENTITY" in b:raise ValueError("Entity declarations not accepted")
   if locale=="ko":
    rows,rejected,recovered=parse_ko(b)
    if recovered:quarantine[filename]=rejected
   else:rows=ar_rows(ET.fromstring(b))
   for ident,w,defs,gloss,kind in rows:
    db.execute("INSERT OR IGNORE INTO senses VALUES (?,?,?,?,?)",(ident,unicodedata.normalize("NFC",w),json.dumps(defs,ensure_ascii=False),gloss,kind))
  digest=hashlib.sha256(json.dumps(digests,sort_keys=True).encode()).hexdigest()
  meta={"source":source,"locale":locale,"license":license,"attribution":attribution,"version":version,"sha256":digest,"scope":"research only"}
  db.executemany("INSERT INTO metadata VALUES (?,?)",meta.items())
  n,forms=db.execute("SELECT count(*),count(DISTINCT word) FROM senses").fetchone()
  if n<10000 or db.execute("PRAGMA integrity_check").fetchone()[0]!="ok":raise ValueError("Insufficient records or index corrupt")
  probe="학교" if locale=="ko" else "كتاب"
  hits=db.execute("SELECT count(*) FROM senses WHERE word=?",(probe,)).fetchone()[0]
  if not hits:raise ValueError("Smoke lookup missing")
  db.commit()
 finally:db.close()
 tmp.replace(out)
 report={**meta,"sourceFiles":digests,"malformedEntriesQuarantined":quarantine,"indexedRecords":n,"uniqueForms":forms,"probeHits":hits,"databaseBytes":out.stat().st_size}
 # Compare only locally available baseline forms; no new accuracy claim.
 baseline=ROOT/"corpus"/(locale+".sqlite")
 if baseline.is_file():
  with sqlite3.connect(out) as db:
   db.execute("ATTACH DATABASE ? AS baseline",(str(baseline),))
   report["newExactForms"]=db.execute("SELECT count(*) FROM (SELECT word FROM senses EXCEPT SELECT word FROM baseline.senses)").fetchone()[0]
 (ROOT/(source+"-aggregate.json")).write_text(json.dumps(report,ensure_ascii=False,indent=2))
 print(json.dumps(report,ensure_ascii=False,indent=2))
if __name__=="__main__":
 p=argparse.ArgumentParser();p.add_argument("--source",choices=SOURCES,required=True);build(p.parse_args().source)
