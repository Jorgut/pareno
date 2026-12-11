"""Separate pinned candidate exporter; retains the historical exporter unchanged."""
import hashlib,json,pathlib,gzip,re,urllib.request
root=pathlib.Path("artifacts/cedict-20261207")
root.mkdir(parents=True,exist_ok=True)
url="https://www.mdbg.net/chinese/export/cedict/cedict_1_0_ts_utf-8_mdbg.txt.gz"
archive_sha="83327a1bdaab1e5a797cf849144d8ffb9bd348ffcce327de564e9aa3cca9a27a"
expanded_sha="11d33088adbb4ddf2581d768ce9bb4659bfc903589f3d5f56155ce1e6f4a6d5a"
import argparse
p=argparse.ArgumentParser();p.add_argument("--archive",type=pathlib.Path);args=p.parse_args()
if args.archive:
 with args.archive.open("rb") as f: compressed=f.read(40_000_001)
else:
 with urllib.request.urlopen(urllib.request.Request(url,headers={"User-Agent":"PARENO-Research/0.5"}),timeout=90) as r:
  if not r.geturl().startswith("https://"):raise ValueError("Non-HTTPS redirect")
  compressed=r.read(40_000_001)
if len(compressed)>40_000_000 or hashlib.sha256(compressed).hexdigest()!=archive_sha:raise ValueError("Candidate archive mismatch; use exact 2026-12-07 archive")
import io
with gzip.GzipFile(fileobj=io.BytesIO(compressed)) as f:raw=f.read(250_000_001)
if len(raw)>250_000_000 or hashlib.sha256(raw).hexdigest()!=expanded_sha:raise ValueError("Expanded snapshot mismatch")
rows={};hans=set();hant=set()
for line in raw.decode("utf-8-sig").splitlines():
 if not line.strip() or line.startswith("#"):continue
 m=re.fullmatch(r"(\S+) (\S+) \[([^\]]+)\] /(.+)/",line)
 if not m:raise ValueError("Malformed record")
 t,s,p,d=m.groups();ident=hashlib.sha256(line.encode()).hexdigest()
 defs=[x for x in d.split("/") if x]
 if not defs:raise ValueError("Missing definition")
 rows[ident]=dict(id=ident,definitions=defs,reading=p,forms={"zh-Hans":[s],"zh-Hant":[t]})
 hans.add(s);hant.add(t)
assert (len(rows),len(hans),len(hant))==(125557,121781,122976)
payload=json.dumps([rows[k] for k in sorted(rows)],ensure_ascii=False,sort_keys=True,separators=(",",":")).encode()
assert len(payload)==27239996
assert hashlib.sha256(payload).hexdigest()=="ac996228a3407a7e3c59cfa94d0175a53346602c9c600eece928fa52b170322d"
(root/"cedict-20261207.json").write_bytes(payload)
print(json.dumps(dict(records=len(rows),bytes=len(payload),sha256=hashlib.sha256(payload).hexdigest(),sourceArchiveSHA256=archive_sha,license="CC-BY-SA-4.0",attribution="CC-CEDICT contributors / MDBG",scope="local research only")))
