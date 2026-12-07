"""Optional research analyzers; explicitly installed models only, no runtime downloads."""
from importlib.metadata import version
from functools import lru_cache
import os,hashlib,pathlib
import re,unicodedata,threading
LOCK=threading.RLock()
@lru_cache(maxsize=1)
def kiwi():
 if version("kiwipiepy")!="0.24.1":raise ValueError("Unreviewed Kiwi version")
 model=version("kiwipiepy-model")
 if model!="0.24.0":raise ValueError("Unreviewed Kiwi model version")
 from kiwipiepy import Kiwi
 return Kiwi(),model
@lru_cache(maxsize=1)
def camel():
 if version("camel-tools")!="1.6.0":raise ValueError("Unreviewed CAMeL Tools version")
 from camel_tools.morphology.database import MorphologyDB
 from camel_tools.morphology.analyzer import Analyzer
 path=pathlib.Path(os.environ.get("PARENO_CAMEL_DB",""))
 digest="195bc25a333237a2126470da888d7936b59ed3729f9210e0a4194ba43497dd70"
 if not path.is_file():raise ValueError("Explicit local database required")
 with path.open("rb") as f:
  if hashlib.file_digest(f,"sha256").hexdigest()!=digest:raise ValueError("Arabic database digest mismatch")
 return Analyzer(MorphologyDB(str(path)))
def analyze_ko(text):
 with LOCK:
  engine,model=kiwi();tokens=engine.tokenize(text)
  rows=[]
  for t in tokens[:64]:
   if t.start<0 or t.len<0 or t.start+t.len>len(text):continue
   tag=t.tag.split("-")[0]
   # Predicate dictionary headword, not a claim that every stem is a lemma.
   lemma=t.form+"다" if tag in {"VV","VA","VX"} else t.form if tag in {"NNG","NNP","MAG","NP","NR"} else None
   rows.append({"surface":text[t.start:t.start+t.len],"form":t.form,"start":t.start,"end":t.start+t.len,"pos":t.tag,"lemmaCandidate":lemma,"source":"kiwi","version":"0.24.1","modelVersion":model,"grade":"candidate-only"})
  return rows
def analyze_ar(text):
 if not re.fullmatch(r"[\u0600-\u06ff]+",text) or len(text)>64:return []
 with LOCK: raw=camel().analyze(text)
 rows=[];seen=set()
 for a in raw:
  lex=a.get("lex","");root=a.get("root","")
  # CAMeL lex identifiers may include homograph suffixes; retain original identifier.
  lemma=re.sub(r"_\d+$","",lex)
  if not lemma or lemma in {"NOAN","na"}:continue
  record={"surface":text,"lemmaCandidate":lemma,"lexicalId":lex,"rootCandidate":root if root not in {"","na","NOAN","-"} else None,"pos":a.get("pos"),"features":{k:a.get(k) for k in ("asp","per","gen","num","vox","stt") if a.get(k)},"source":"camel-tools","version":"1.6.0","model":"calima-msa-r13","modelVersion":"0.4.0","modelDigest":"195bc25a333237a2126470da888d7936b59ed3729f9210e0a4194ba43497dd70","grade":"candidate-only"}
  key=(lex,root,record["pos"],tuple(record["features"].items()))
  if key in seen:continue
  seen.add(key);rows.append(record)
  if len(rows)>=64:break
 return rows
def advanced(text,locale):
 if not isinstance(text,str) or not text.strip() or len(text)>256 or locale not in {"ko","ar"}:raise ValueError("Unsupported advanced analysis query")
 return analyze_ko(text) if locale=="ko" else analyze_ar(text)
