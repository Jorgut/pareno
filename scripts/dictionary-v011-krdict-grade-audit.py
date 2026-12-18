#!/usr/bin/env python3
"""Audit source-native KRD vocabulary bands, never convert them to TOPIK."""
import argparse, collections, hashlib, importlib.util, json, pathlib, re, unicodedata, xml.etree.ElementTree as ET
ROOT=pathlib.Path(__file__).resolve().parents[1]
spec=importlib.util.spec_from_file_location("pinned_supplement",ROOT/"scripts/lexical-v04d-supplement.py")
base=importlib.util.module_from_spec(spec);spec.loader.exec_module(base)
BANDS={"초급":"beginner","중급":"intermediate","고급":"advanced"}
def norm(value):return " ".join(unicodedata.normalize("NFC",value).split())
def entries(raw):
 if b"<!ENTITY" in raw:raise ValueError("Entity declarations not accepted")
 try:return list(ET.fromstring(raw).iter("LexicalEntry")),0
 except ET.ParseError:
  blocks=list(re.finditer(rb"<LexicalEntry(?:\s[^>]*|)>.*?</LexicalEntry>",raw,re.S))
  if not blocks or len(blocks)!=len(re.findall(rb"<LexicalEntry(?:\s|>)",raw)) or len(blocks)!=raw.count(b"</LexicalEntry>"):raise ValueError("Unbalanced source entry boundaries")
  result=[];bad=0
  for block in blocks:
   try:result.append(ET.fromstring(block.group()))
   except ET.ParseError:bad+=1
  if bad>max(1,len(blocks)//100):raise ValueError("Excess malformed entries")
  return result,bad
def extract(records):
 result=[];stats=collections.Counter();chinese=set()
 for e in records:
  stats["entries"]+=1
  term=norm(base.feat(e.find("Lemma"),"writtenForm"));raw=base.feat(e,"vocabularyLevel");band=BANDS.get(raw);ident=e.get("val");pos=base.feat(e,"partOfSpeech")
  if not term or not ident or not pos:stats["missingIdentity"]+=1;continue
  if band:
   stats[band]+=1;result.append({"term":term,"entryId":ident,"pos":pos,"band":band,"sourceLabel":raw})
  else:stats["ungraded"]+=1
  for sense in e.findall("Sense"):
   for eq in sense.findall("Equivalent"):
    if base.feat(eq,"language")=="중국어" and (base.feat(eq,"lemma") or base.feat(eq,"definition")):
     stats["chineseEquivalentRecords"]+=1;chinese.add(term)
 return result,stats,chinese
def build_report(rows):
 by=collections.defaultdict(set)
 for row in rows:by[row["term"]].add(row["band"])
 return {"gradedHeadwords":len(by),"consistentHeadwords":sum(len(v)==1 for v in by.values()),"conflictingHeadwords":sum(len(v)>1 for v in by.values()),"byBand":dict(collections.Counter(row["band"] for row in rows))}
def main():
 p=argparse.ArgumentParser();p.add_argument("--output",type=pathlib.Path,default=ROOT/"artifacts/dictionary-v011/krdict-grades");a=p.parse_args();a.output.mkdir(parents=True,exist_ok=True)
 all_rows=[];stats=collections.Counter();chinese=set();files={};quarantine={}
 for name,pin in base.KOPINS.items():
  raw=base.fetch(base.KO+name,pin);files[name]=hashlib.sha256(raw).hexdigest()
  records,bad=entries(raw)
  if bad:quarantine[name]=bad
  rows,counts,terms=extract(records);all_rows.extend(rows);stats.update(counts);chinese.update(terms)
 unique={r["entryId"]:r for r in all_rows}
 if len(unique)!=len(all_rows):raise ValueError("Duplicate graded entry identity")
 if any(stats[b]<100 for b in BANDS.values()):raise ValueError("Expected native bands absent")
 payload={"schema":1,"source":"krdict","version":"2019-08-02","sourceCommit":"e7249562dca526461a347eb2cc5a2e67a17c4488","sourceLocale":"ko","scheme":"KRDict-vocabulary-band","attribution":"National Institute of Korean Language","license":"CC-BY-SA-2.0-KR","topikConversion":False,"distributionApproved":False,"entries":sorted(all_rows,key=lambda r:(r["term"],r["entryId"]))}
 raw=json.dumps(payload,ensure_ascii=False,sort_keys=True,separators=(",",":")).encode();(a.output/"candidate.json").write_bytes(raw)
 report={**stats,**build_report(all_rows),"chineseEquivalentHeadwords":len(chinese),"quarantine":quarantine,"sourceFiles":files,"payloadBytes":len(raw),"payloadSHA256":hashlib.sha256(raw).hexdigest(),"scheme":payload["scheme"],"topikConversion":False,"distributionApproved":False}
 (a.output/"audit.json").write_text(json.dumps(report,indent=2)+"\n");print(json.dumps(report))
if __name__=="__main__":main()
