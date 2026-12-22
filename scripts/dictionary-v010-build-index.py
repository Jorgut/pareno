#!/usr/bin/env python3
"""D03 research-only bilingual range pack, compatible with V0.4e manifest verifier."""
import argparse, collections, hashlib, json, pathlib, re
ROOT=pathlib.Path(__file__).resolve().parents[1]
FREE="b5d9c8a042d766e02c027c3db2c5bfc29498b792f5c50ace27b2decab7a12771"
KAIKKI="c83626de784bcaf6740a6bc81eecd410afb3385be49facc1f037e22c5459605a"
MAX_SHARD=1_000_000
def encode(x):return json.dumps(x,ensure_ascii=False,sort_keys=True,separators=(",",":")).encode()
def sha(x):return hashlib.sha256(x).hexdigest()
def verified(path,pin):
 raw=path.read_bytes()
 if sha(raw)!=pin:raise ValueError("Candidate checksum mismatch")
 return json.loads(raw)
def build(free,kaikki,editorial,editorial_digest,out):
 rows=collections.defaultdict(list)
 sources=[
 {"id":"pareno-editorial","version":"0.9.0","digest":editorial_digest,"license":"MIT repository original editorial draft","attribution":"PARENO contributors"},
 {"id":"freedict-eng-zho","version":"2026.12.07","digest":FREE,"license":"CC-BY-SA-4.0","attribution":"Wiktionary contributors; Karl Bartel / WikDict via DBnary and FreeDict"},
 {"id":"kaikki-zhwiktionary","version":"2026-12-01","digest":KAIKKI,"license":"CC BY-SA / GFDL; distribution review pending","attribution":"Chinese Wiktionary contributors; Kaikki / Wiktextract"}]
 for e in editorial["entries"]:
  rows[e["term"]].append({"source":0,"id":e.get("sourceVersion",editorial["version"])+":"+e["term"],"definitions":[e["gloss"]],"kind":"editorial-headword","definitionLocale":"zh-Hans"})
 for e in free["entries"]:
  rows[e["term"]].append({"source":1,"id":"headword:"+e["term"],"definitions":e["translations"],"kind":"translation-equivalents","definitionLocale":"zh"})
 for e in kaikki["entries"]:
  for s in e["senses"]:
   rows[e["term"]].append({"source":2,"id":s["id"],"definitions":s["glosses"],"kind":"extracted-sense","definitionLocale":"zh","sourceWord":s["sourceWord"],"pos":s["pos"],"tags":s["tags"]})
 if not rows:raise ValueError("Empty dictionary")
 out.mkdir(parents=True,exist_ok=True);shards=[];batch={};estimated=2
 def flush():
  nonlocal batch,estimated
  if not batch:return
  raw=encode(batch)
  if len(raw)>MAX_SHARD:raise ValueError("Shard exceeds budget")
  name=f"shard-{len(shards):05d}.json";(out/name).write_bytes(raw)
  keys=list(batch);shards.append({"file":name,"sha256":sha(raw),"bytes":len(raw),"first":keys[0],"last":keys[-1],"forms":len(keys),"senseLinks":sum(map(len,batch.values()))})
  batch={};estimated=2
 for term,values in sorted(rows.items(),key=lambda x:x[0].encode("utf-8")):
  ids={(r["source"],r["id"]) for r in values}
  if len(ids)!=len(values) or any(not r["definitions"] for r in values):raise ValueError("Invalid source identity")
  size=len(encode({term:values}))+1
  if size>MAX_SHARD-2:raise ValueError("Single headword exceeds budget")
  if batch and estimated+size>MAX_SHARD:flush()
  batch[term]=values;estimated+=size
 flush()
 forms=len(rows);links=sum(map(len,rows.values()))
 if sum(s["forms"] for s in shards)!=forms or sum(s["senseLinks"] for s in shards)!=links:raise ValueError("Inventory mismatch")
 m={"schemaVersion":2,"source":"pareno-full-en","locale":"en","version":"v010-bilingual-1","algorithm":"nfc-utf8-ordered-ranges","sources":sources,"forms":forms,"senseLinks":links,"shards":shards,"definitionLocale":"zh","distributionApproved":False}
 raw=encode(m);(out/"manifest.json").write_bytes(raw)
 report={"locale":"en","version":m["version"],"forms":forms,"senseLinks":links,"manifestSHA256":sha(raw),"manifestBytes":len(raw),"totalShardBytes":sum(s["bytes"] for s in shards),"largestShardBytes":max(s["bytes"] for s in shards),"shards":len(shards),"distributionApproved":False,"scope":"bilingual exact-headword research; senseLinks include editorial headword and translation-equivalent records"}
 (out/"audit.json").write_text(json.dumps(report,indent=2));return report
def main():
 p=argparse.ArgumentParser();p.add_argument("--freedict",type=pathlib.Path,required=True);p.add_argument("--kaikki",type=pathlib.Path,required=True);p.add_argument("--output",type=pathlib.Path,default=ROOT/"artifacts/dictionary-v010/d03");a=p.parse_args()
 raw=(ROOT/"browser-extension/daily-glossary.json").read_bytes();report=build(verified(a.freedict,FREE),verified(a.kaikki,KAIKKI),json.loads(raw),sha(raw),a.output)
 assert report["forms"]==80969 and report["senseLinks"]==120459
 print(json.dumps(report))
if __name__=="__main__":main()
