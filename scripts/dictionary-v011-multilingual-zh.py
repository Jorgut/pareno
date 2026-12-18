#!/usr/bin/env python3
"""V0.11 local research: extract direct Chinese Wiktionary glosses, never machine-translate.
No payload distribution, no language-level inference, no first-observation source replacement.
"""
import argparse, collections, gzip, hashlib, importlib.util, json, pathlib, re, unicodedata

ROOT=pathlib.Path(__file__).resolve().parents[1]
spec=importlib.util.spec_from_file_location("pinned_kaikki",ROOT/"scripts/dictionary-v010-kaikki-audit.py")
base=importlib.util.module_from_spec(spec);spec.loader.exec_module(base)
LOCALES=("ja","ko","ru","es")
EXCLUDED={"character","symbol","punct","romanization","prefix","suffix","infix","interfix","circumfix","letter"}
SCRIPTS={"ja":re.compile(r"[\u3040-\u30ff\u3400-\u9fff]"),"ko":re.compile(r"[\uac00-\ud7af\u1100-\u11ff]"),"ru":re.compile(r"[\u0400-\u052f]"),"es":re.compile(r"[a-záéíóúüñ]",re.I)}
PROBES={"ja":["読む","学習","図書館","設計","読んだ"],"ko":["읽다","공부","도서관","설계","읽었다"],"ru":["читать","обучение","библиотека","архитектура","читал"],"es":["leer","aprendizaje","biblioteca","arquitectura","leyendo"]}
def term_key(value):
 return base.norm(value) if isinstance(value,str) else ""
def eligible_term(value,locale):
 term=term_key(value)
 return term if 0<len(term)<=128 and not any(unicodedata.category(c).startswith("C") for c in term) and SCRIPTS[locale].search(term) else ""
def extract(stream):
 rows={l:collections.defaultdict(dict) for l in LOCALES}
 forms={l:collections.defaultdict(set) for l in LOCALES}
 stats={l:collections.Counter() for l in LOCALES}
 expanded=0
 while raw:=stream.readline(base.MAX_LINE+1):
  if len(raw)>base.MAX_LINE:raise ValueError("Oversized JSONL record")
  expanded+=len(raw)
  if expanded>base.MAX_EXPANDED:raise ValueError("Expanded size limit")
  entry=json.loads(raw);locale=entry.get("lang_code")
  if locale not in rows:continue
  s=stats[locale];s["sourceRecords"]+=1
  term=eligible_term(entry.get("word"),locale)
  pos=entry.get("pos") or "unknown"
  if not term or not isinstance(pos,str) or pos in EXCLUDED:s["excludedRecords"]+=1;continue
  for sense in entry.get("senses",[]):
   s["sourceSenses"]+=1
   tags=sorted(t for t in sense.get("tags",[]) if isinstance(t,str))
   if sense.get("form_of") or "form-of" in tags:
    for ref in sense.get("form_of",[]):
     lemma=eligible_term(ref.get("word") if isinstance(ref,dict) else None,locale)
     if lemma and lemma!=term:forms[locale][term].add(lemma)
    s["referenceOnlySenses"]+=1;continue
   if sense.get("alt_of") or any(t in tags for t in ("alt-of","no-gloss")):
    s["referenceOnlySenses"]+=1;continue
   glosses=sorted(set(base.norm(g) for g in sense.get("glosses",[]) if isinstance(g,str) and base.HAN.search(g) and 0<len(base.norm(g))<=320))
   if not glosses:s["noEligibleChineseGloss"]+=1;continue
   # Chinese-edition Han-bearing gloss is a candidate, not proof of Chinese quality/script.
   record={"pos":pos,"glosses":glosses,"tags":tags,"sourceWord":entry["word"]}
   ident=hashlib.sha256(base.encode(record)).hexdigest()
   rows[locale][term][ident]={"id":ident,**record}
   s["eligibleOccurrences"]+=1
 result={}
 for locale in LOCALES:
  entries=[{"term":term,"senses":[senses[i] for i in sorted(senses)]} for term,senses in sorted(rows[locale].items())]
  links=[{"surface":term,"lemmas":sorted(lemmas)} for term,lemmas in sorted(forms[locale].items())]
  result[locale]=(entries,links,{**stats[locale],"headwords":len(entries),"headwordSenseLinks":sum(len(x["senses"]) for x in entries),"explicitFormSurfaces":len(links),"explicitFormLinks":sum(len(x["lemmas"]) for x in links),"probeExactMatches":sum(p in rows[locale] for p in PROBES[locale]),"probeCount":len(PROBES[locale])})
 return result,expanded
def main():
 p=argparse.ArgumentParser();p.add_argument("--archive",type=pathlib.Path);p.add_argument("--output",type=pathlib.Path,default=ROOT/"artifacts/dictionary-v011/multilingual-zh");a=p.parse_args()
 source=next(s for s in json.loads((ROOT/"docs/research/dictionary-v0.10/source-registry.json").read_text())["sources"] if s["id"]=="kaikki-zhwiktionary")
 a.output.mkdir(parents=True,exist_ok=True)
 path=a.archive or a.output/"zh-extract.jsonl.gz"
 if a.archive:
  if path.stat().st_size>base.MAX_COMPRESSED:raise ValueError("Archive too large")
  with path.open("rb") as f:digest=hashlib.file_digest(f,"sha256").hexdigest()
 else:digest,_,_=base.acquire(source,path)
 if digest!=source["archiveSHA256"]:raise ValueError("Pinned archive mismatch")
 with gzip.open(path,"rb") as f:results,expanded=extract(f)
 report={"schema":1,"source":source["id"],"archiveSHA256":digest,"expandedBytes":expanded,"definitionLocale":"zh","distributionApproved":False,"independentQualityVerified":False,"gradeEvidence":"none","locales":{}}
 for locale,(entries,forms,stats) in results.items():
  if not entries:raise ValueError("No eligible candidates: "+locale)
  payload={"schema":1,"source":source["id"],"archiveSHA256":digest,"sourceLocale":locale,"definitionLocale":"zh","licenseDeclaration":source["licenseDeclaration"],"attribution":"Chinese Wiktionary contributors; Kaikki / Wiktextract; Tatu Ylonen","distributionApproved":False,"gradeEvidence":"none","entries":entries,"forms":forms}
  raw=base.encode(payload);(a.output/(locale+".json")).write_bytes(raw)
  report["locales"][locale]={**stats,"payloadBytes":len(raw),"payloadSHA256":hashlib.sha256(raw).hexdigest()}
 (a.output/"audit.json").write_text(json.dumps(report,indent=2)+"\n")
 print(json.dumps(report))
if __name__=="__main__":main()
