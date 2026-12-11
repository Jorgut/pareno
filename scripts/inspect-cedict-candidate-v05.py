"""Inspect a changing upstream archive without approving or replacing the frozen baseline."""
import hashlib,json,pathlib,gzip,re,urllib.request
root=pathlib.Path("artifacts/cedict-candidate")
root.mkdir(parents=True,exist_ok=True)
url="https://www.mdbg.net/chinese/export/cedict/cedict_1_0_ts_utf-8_mdbg.txt.gz"
path=root/"candidate.gz"
h=hashlib.sha256();size=0
with urllib.request.urlopen(urllib.request.Request(url,headers={"User-Agent":"PARENO-Research/0.5"}),timeout=90) as r,path.open("wb") as f:
 if not r.geturl().startswith("https://"):raise ValueError("Non-HTTPS redirect")
 last_modified=r.headers.get("Last-Modified")
 while b:=r.read(1024*1024):
  size+=len(b)
  if size>40_000_000:raise ValueError("Archive exceeds size limit")
  h.update(b);f.write(b)
with gzip.open(path,"rb") as f: raw=f.read(250_000_001)
if len(raw)>250_000_000:raise ValueError("Expansion limit")
ids=set();hans=set();hant=set();bad=0;headers=[]
for line in raw.decode("utf-8-sig").splitlines():
 if line.startswith("#"):
  if len(headers)<30:headers.append(line[:500])
  continue
 if not line.strip():continue
 m=re.fullmatch(r"(\S+) (\S+) \[([^\]]+)\] /(.+)/",line)
 if not m:bad+=1;continue
 t,s,p,d=m.groups()
 if not any(d.split("/")):bad+=1;continue
 ids.add(hashlib.sha256(line.encode()).hexdigest());hans.add(s);hant.add(t)
report=dict(status="candidate-unapproved",url=url,lastModified=last_modified,archiveSHA256=h.hexdigest(),expandedSHA256=hashlib.sha256(raw).hexdigest(),compressedBytes=size,expandedBytes=len(raw),records=len(ids),simplifiedForms=len(hans),traditionalForms=len(hant),malformed=bad,headers=headers,previousArchiveSHA256="464fc64fbd78ce9f8b0278451ff009530f64a88a9171f533921c5f48473dd77b")
print(json.dumps(report,ensure_ascii=False,indent=2))
(root/"aggregate.json").write_text(json.dumps(report,ensure_ascii=False,indent=2))
path.unlink()
