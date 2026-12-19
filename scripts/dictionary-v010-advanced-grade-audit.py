#!/usr/bin/env python3
"""D06.1: pinned Octanove C1/C2 source coverage audit. Aggregate output only."""
import argparse, collections, csv, hashlib, io, json, pathlib, unicodedata, urllib.request
COMMIT="d4e45b75b38f27b30dfc5c44d8c571aec7e7092f"
BLOB="3a0505e98c9a6ef92be32466e43de4b7f14683d0"
URL=f"https://raw.githubusercontent.com/openlanguageprofiles/olp-en-cefrj/{COMMIT}/octanove-vocabulary-profile-c1c2-1.0.csv"
LEVELS=("A1","A2","B1","B2","C1","C2")
def norm(s):return unicodedata.normalize("NFC",s).strip().lower()
def main():
 p=argparse.ArgumentParser()
 p.add_argument("--cefr",type=pathlib.Path,required=True)
 p.add_argument("--index",type=pathlib.Path,required=True)
 p.add_argument("--source",type=pathlib.Path)
 p.add_argument("--local-test-evidence",type=pathlib.Path,help="Temporary CI research input; never publish or bundle")
 p.add_argument("--output",type=pathlib.Path,default=pathlib.Path("artifacts/dictionary-v010/d06/coverage.json"))
 a=p.parse_args()
 if a.source:
  raw=a.source.read_bytes()
 else:
  with urllib.request.urlopen(urllib.request.Request(URL,headers={"User-Agent":"PARENO-Research/0.10"}),timeout=60) as r:
   if not r.geturl().startswith("https://raw.githubusercontent.com/"):raise ValueError("Unexpected redirect")
   raw=r.read(46463)
 if len(raw)!=46462 or hashlib.sha1(b"blob "+str(len(raw)).encode()+b"\0"+raw).hexdigest()!=BLOB:raise ValueError("Pinned Octanove blob mismatch")
 reader=csv.DictReader(io.StringIO(raw.decode("utf-8-sig")))
 if reader.fieldnames!=["headword","pos","CEFR","notes"]:raise ValueError("Unexpected schema")
 advanced=collections.defaultdict(set);rows=collections.Counter();pairs=set();quarantined=[];raw_rows=0
 allowed_pos={'noun','verb','adjective','adverb','preposition','conjunction'}
 for row in reader:
  term,pos,level=norm(row["headword"]),row["pos"].strip(),row["CEFR"].strip()
  raw_rows+=1
  if not term or level not in ("C1","C2"):raise ValueError("Invalid headword or grade")
  if pos not in allowed_pos:
   quarantined.append((term,pos,level));continue
  pairs.add((term,pos,level));advanced[term].add(level);rows[level]+=1
 # The pinned source contains exactly these two known POS defects. Any drift fails closed.
 if raw_rows!=2136 or sorted(quarantined)!=[('batter','','C1'),('remonstrate','vern','C2')]:raise ValueError('Unexpected source defects; re-audit required')
 baseline=json.loads(a.cefr.read_bytes())
 if baseline["sourceSHA256"]!="c837d2c00ab8954ed8db48e79afd8ef37099570295fec36950dbf9322303a37a" or baseline["scheme"]!="CEFR-J 1.6" or len(baseline["entries"])!=7801:raise ValueError("Invalid CEFR-J baseline")
 base=collections.defaultdict(set)
 for row in baseline["entries"]:base[norm(row["term"])].add(row["level"])
 manifest_raw=(a.index/"manifest.json").read_bytes()
 if hashlib.sha256(manifest_raw).hexdigest()!="c6ac7a73e84fa085e265b3d596344c5a6934de3227d74413a4c6473e0a44f07f":raise ValueError("Dictionary manifest changed")
 manifest=json.loads(manifest_raw);forms=set()
 for shard in manifest["shards"]:
  b=(a.index/shard["file"]).read_bytes()
  if hashlib.sha256(b).hexdigest()!=shard["sha256"]:raise ValueError("Shard checksum mismatch")
  forms.update(json.loads(b))
 if len(forms)!=80969:raise ValueError("Dictionary inventory changed")
 def count(mapping):
  c=collections.Counter()
  for term in forms:
   g=mapping.get(term,set());c[next(iter(g)) if len(g)==1 else "conflict" if g else "ungraded"]+=1
  return {k:c[k] for k in (*LEVELS,"conflict","ungraded")}
 combined={term:base.get(term,set())|advanced.get(term,set()) for term in base.keys()|advanced.keys()}
 before,after=count(base),count(combined)
 assert before=={"A1":770,"A2":855,"B1":1468,"B2":1524,"C1":0,"C2":0,"conflict":533,"ungraded":75819}
 overlap=forms&base.keys()&advanced.keys()
 report={"scope":"aggregate headword evidence coverage, not linguistic accuracy or release approval","source":{"name":"Octanove Vocabulary Profile C1/C2 1.0","commit":COMMIT,"gitBlobSHA1":BLOB,"sha256":hashlib.sha256(raw).hexdigest(),"url":URL,"license":"CC BY-SA 4.0","attribution":"Octanove Labs / Open Language Profiles","rows":dict(rows),"rawRows":raw_rows,"quarantinedRows":len(quarantined),"quarantineReasons":{"missingPOS":1,"invalidPOS":1},"distinctHeadwordPOSLevel":len(pairs),"distinctHeadwords":len(advanced)},"dictionaryForms":len(forms),"before":before,"after":after,"advancedMatches":len(forms&advanced.keys()),"newlyCovered":len((forms&advanced.keys())-base.keys()),"crossSourceConflicts":len(overlap),"consistentBefore":sum(before[l] for l in LEVELS),"consistentAfter":sum(after[l] for l in LEVELS),"independentAccuracyVerified":False,"distributionApproved":False}
 a.output.parent.mkdir(parents=True,exist_ok=True);a.output.write_text(json.dumps(report,indent=2),encoding="utf-8")
 if a.local_test_evidence:
  records=[dict(term=norm(r["term"]),pos=r["pos"],level=r["level"],source="cefr-j",version="1.6",digest=baseline["sourceSHA256"]) for r in baseline["entries"]]
  records.extend(dict(term=t,pos=p,level=l,source="octanove",version="1.0",digest=BLOB) for t,p,l in sorted(pairs))
  a.local_test_evidence.parent.mkdir(parents=True,exist_ok=True)
  a.local_test_evidence.write_text(json.dumps(records,ensure_ascii=False),encoding="utf-8")
 print(json.dumps(report))
if __name__=="__main__":main()
