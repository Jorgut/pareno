"""Create a second real-data packaging revision, not a new upstream lexical snapshot."""
import hashlib,json,pathlib,shutil
ROOT=pathlib.Path("artifacts/lexical-v04d/v04e")
def encode(x):return json.dumps(x,ensure_ascii=False,sort_keys=True,separators=(",",":")).encode()
def sha(b):return hashlib.sha256(b).hexdigest()
def build(root=ROOT):
 old=root/"en";out=root/"en-revision2";out.mkdir(parents=True,exist_ok=True)
 raw=(old/"manifest.json").read_bytes();m=json.loads(raw);base=sha(raw)
 if m["locale"]!="en" or m["version"]!="v04e-1" or m["forms"]!=131798:raise ValueError("Expected original complete English pack")
 shards=[]
 def write(payload):
  name=f"shard-{len(shards):05d}.json";b=encode(payload)
  if not payload or len(b)>4_000_000:raise ValueError("Invalid shard")
  (out/name).write_bytes(b);keys=list(payload)
  shards.append({"file":name,"sha256":sha(b),"bytes":len(b),"first":keys[0],"last":keys[-1],"forms":len(keys),"senseLinks":sum(len(v) for v in payload.values())})
 for i,s in enumerate(m["shards"]):
  b=(old/s["file"]).read_bytes()
  if len(b)!=s["bytes"] or sha(b)!=s["sha256"]:raise ValueError("Original shard integrity")
  if i==0:
   rows=list(json.loads(b).items());half=len(rows)//2
   write(dict(rows[:half]));write(dict(rows[half:]))
  else:
   name=f"shard-{len(shards):05d}.json";(out/name).write_bytes(b);shards.append(dict(s,file=name))
 if sum(s["forms"] for s in shards)!=m["forms"] or sum(s["senseLinks"] for s in shards)!=m["senseLinks"]:raise ValueError("Revision parity")
 # Independently compare all exact form/sense payloads, not just counts.
 def rows(directory,manifest):
  for s in manifest["shards"]:
   b=(directory/s["file"]).read_bytes()
   if sha(b)!=s["sha256"]:raise ValueError("Shard digest mismatch")
   yield from json.loads(b).items()
 revised=dict(m,version="v04e-2",shards=shards)
 import itertools
 if any(a!=b for a,b in itertools.zip_longest(rows(old,m),rows(out,revised))):raise ValueError("Semantic payload changed")
 result=encode(revised);(out/"manifest.json").write_bytes(result)
 oldhashes={s["sha256"] for s in m["shards"]};new=[s for s in shards if s["sha256"] not in oldhashes]
 report={"locale":"en","version":"v04e-2","manifestSHA256":sha(result),"manifestBytes":len(result),"forms":m["forms"],"senseLinks":m["senseLinks"],"shards":len(shards),"totalShardBytes":sum(s["bytes"] for s in shards),"largestShardBytes":max(s["bytes"] for s in shards),"sources":m["sources"],"feedbackBaseDigest":base,"reusedShards":len(shards)-len(new),"requiredShards":len(new),"requiredBytes":sum(s["bytes"] for s in new),"scope":"same frozen lexical inventory, independently verified packaging revision; not upstream source update"}
 (root/"en-revision2-aggregate.json").write_text(json.dumps(report,indent=2));print(json.dumps(report,indent=2))
if __name__=="__main__":build()
