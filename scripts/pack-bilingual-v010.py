#!/usr/bin/env python3
"""Create a single local research resource from the pinned bilingual index. No network or redistribution."""
import argparse, hashlib, json, pathlib, struct, tempfile, os
PIN="c6ac7a73e84fa085e265b3d596344c5a6934de3227d74413a4c6473e0a44f07f"
MAGIC=b"PRENO010"
def pack(root,output):
 root=pathlib.Path(root);output=pathlib.Path(output)
 manifest=(root/"manifest.json").read_bytes()
 if len(manifest)!=6141 or hashlib.sha256(manifest).hexdigest()!=PIN:raise ValueError("Manifest checksum mismatch")
 m=json.loads(manifest);shards=m["shards"]
 if len(shards)!=27 or sum(s["bytes"] for s in shards)!=26452623:raise ValueError("Invalid inventory")
 output.parent.mkdir(parents=True,exist_ok=True)
 tmp=None
 try:
  with tempfile.NamedTemporaryFile(dir=output.parent,delete=False) as f:
   tmp=pathlib.Path(f.name);f.write(MAGIC+struct.pack(">I",len(manifest))+manifest)
   for i,s in enumerate(shards):
    if s["file"]!=f"shard-{i:05d}.json":raise ValueError("Invalid shard name")
    raw=(root/s["file"]).read_bytes()
    if len(raw)!=s["bytes"] or hashlib.sha256(raw).hexdigest()!=s["sha256"]:raise ValueError("Shard checksum mismatch: "+s["file"])
    f.write(raw)
  if tmp.stat().st_size!=26458776:raise ValueError("Invalid package size")
  os.replace(tmp,output);tmp=None
 finally:
  if tmp is not None:tmp.unlink(missing_ok=True)
 print(json.dumps({"output":str(output),"bytes":output.stat().st_size,"sha256":hashlib.sha256(output.read_bytes()).hexdigest(),"forms":80969,"distributionApproved":False}))
if __name__=="__main__":
 p=argparse.ArgumentParser();p.add_argument("index");p.add_argument("output");a=p.parse_args();pack(a.index,a.output)
