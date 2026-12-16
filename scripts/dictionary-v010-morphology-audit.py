#!/usr/bin/env python3
"""D04 exact source morphology relation audit; candidate-only, no suffix guessing."""
import argparse, collections, gzip, hashlib, json, pathlib, re, unicodedata
ROOT=pathlib.Path(__file__).resolve().parents[1]
ARCHIVE="6ebd8e0f55a226fb38df11d48e6f3d85041b2427da7684bcee2ccf5892189657"
MANIFEST="c6ac7a73e84fa085e265b3d596344c5a6934de3227d74413a4c6473e0a44f07f"
WORD=re.compile(r"[a-z][a-z'-]{0,39}")
PHRASE=re.compile(r"[a-z][a-z'-]{0,39}(?: [a-z][a-z'-]{0,39}){1,3}")
def encode(x):return json.dumps(x,ensure_ascii=False,sort_keys=True,separators=(",",":")).encode()
def digest(x):return hashlib.sha256(x).hexdigest()
def normal(x):return unicodedata.normalize("NFC",x).strip().lower()
def inventory(path):
 raw=(path/"manifest.json").read_bytes()
 if digest(raw)!=MANIFEST:raise ValueError("Wrong bilingual manifest")
 m=json.loads(raw);words=set();phrases=0
 for s in m["shards"]:
  b=(path/s["file"]).read_bytes()
  if digest(b)!=s["sha256"] or len(b)!=s["bytes"]:raise ValueError("Shard checksum mismatch")
  data=json.loads(b);words.update(data)
  phrases+=sum(bool(PHRASE.fullmatch(t)) and len(t)<=80 for t in data)
 if len(words)!=80969:raise ValueError("Inventory mismatch")
 return words,phrases
def collect(stream,words):
 rows=collections.defaultdict(dict);stats=collections.Counter();size=0
 while raw:=stream.readline(2_000_001):
  size+=len(raw)
  if len(raw)>2_000_000 or size>3_000_000_000:raise ValueError("Expanded size limit")
  e=json.loads(raw)
  if e.get("lang_code")!="en" or not isinstance(e.get("word"),str):continue
  surface=normal(e["word"])
  if not WORD.fullmatch(surface):continue
  for s in e.get("senses",[]):
   for ref in s.get("form_of",[]):
    stats["sourceFormRelations"]+=1
    if not isinstance(ref,dict) or not isinstance(ref.get("word"),str):stats["invalidRelation"]+=1;continue
    lemma=normal(ref["word"])
    if not WORD.fullmatch(lemma) or lemma==surface:stats["invalidRelation"]+=1;continue
    if lemma not in words:stats["targetMissing"]+=1;continue
    record={"lemma":lemma,"pos":e.get("pos") or "unknown","tags":sorted(t for t in s.get("tags",[]) if isinstance(t,str)),"method":"explicit-form-of"}
    ident=digest(encode(record));rows[surface][ident]=record
 entries=[{"surface":surface,"relations":[r for _,r in sorted(rs.items())]} for surface,rs in sorted(rows.items())]
 stats["distinctSurfaces"]=len(entries)
 stats["relationRecords"]=sum(len(r["relations"]) for r in entries)
 stats["exactHeadwordSurfaces"]=sum(e["surface"] in words for e in entries)
 stats["ambiguousSurfaces"]=sum(len({r["lemma"] for r in e["relations"]})>1 for e in entries)
 stats["uniqueLemmaWithoutExactHeadword"]=sum(e["surface"] not in words and len({r["lemma"] for r in e["relations"]})==1 for e in entries)
 return entries,dict(stats)
def main():
 p=argparse.ArgumentParser();p.add_argument("--archive",type=pathlib.Path,required=True);p.add_argument("--index",type=pathlib.Path,required=True);p.add_argument("--output",type=pathlib.Path,default=ROOT/"artifacts/dictionary-v010/d04");a=p.parse_args()
 with a.archive.open("rb") as f:
  if hashlib.file_digest(f,"sha256").hexdigest()!=ARCHIVE:raise ValueError("Archive checksum mismatch")
 words,phrases=inventory(a.index)
 with gzip.open(a.archive,"rb") as stream:entries,stats=collect(stream,words)
 if not entries:raise ValueError("Empty form relation inventory")
 payload={"schema":1,"source":"kaikki-zhwiktionary","version":"2026-12-01","archiveSHA256":ARCHIVE,"bilingualManifestSHA256":MANIFEST,"license":"CC BY-SA / GFDL; distribution review pending","attribution":"Chinese Wiktionary contributors; Kaikki / Wiktextract","scope":"explicit form-of candidate relations, not verified lemmas or contextual senses","distributionApproved":False,"entries":entries}
 raw=encode(payload);a.output.mkdir(parents=True,exist_ok=True);(a.output/"morphology-candidate.json").write_bytes(raw)
 report={**stats,"exactPhraseHeadwords2to4":phrases,"payloadBytes":len(raw),"payloadSHA256":digest(raw),"independentAccuracyVerified":False,"distributionApproved":False}
 (a.output/"audit.json").write_text(json.dumps(report,indent=2));print(json.dumps(report))
if __name__=="__main__":main()
