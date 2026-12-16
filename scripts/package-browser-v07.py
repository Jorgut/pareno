#!/usr/bin/env python3
"""Deterministic unpacked-extension ZIP from tracked files only; no release/upload."""
import hashlib,json,pathlib,subprocess,zipfile
root=pathlib.Path("browser-extension")
manifest=json.loads((root/"manifest.json").read_text())
assert manifest["manifest_version"]==3 and manifest["version"]=="0.9.0" and manifest["version_name"]=="0.9.0-beta.1"
out=pathlib.Path("artifacts/browser-v09/PARENO-Browser-"+manifest["version_name"]+".zip")
assert set(manifest["permissions"])=={"activeTab","scripting","storage","sidePanel"}
assert manifest["optional_host_permissions"]==["https://*/*"]
assert not manifest.get("host_permissions")
tracked=subprocess.check_output(["git","ls-files","-z","browser-extension/"]).decode().split("\0")
files=[]
for name in sorted(filter(None,tracked)):
 p=pathlib.Path(name)
 if p.is_symlink() or not p.is_file():raise ValueError("Invalid tracked path: "+name)
 rel=p.relative_to(root)
 if any(part.startswith(".") for part in rel.parts):continue
 if p.suffix.lower() not in {".js",".mjs",".json",".css",".html",".svg",".png",".ico",".md",".txt"}:raise ValueError("Unexpected extension file: "+name)
 data=p.read_bytes()
 if len(data)>2_000_000:raise ValueError("Unexpected large extension payload: "+name)
 files.append((rel.as_posix(),data))
assert {"manifest.json","popup.html","sidepanel.html","daily-reader-bundle.js"}<=set(n for n,_ in files)
assert sum(len(d) for _,d in files)<8_000_000
out.parent.mkdir(parents=True,exist_ok=True)
with zipfile.ZipFile(out,"w",compression=zipfile.ZIP_DEFLATED,compresslevel=9) as z:
 for name,data in files:
  info=zipfile.ZipInfo(name,date_time=(1980,1,1,0,0,0))
  info.compress_type=zipfile.ZIP_DEFLATED
  info.external_attr=0o100644<<16
  z.writestr(info,data,compresslevel=9)
with zipfile.ZipFile(out) as z:
 assert z.testzip() is None
 assert json.loads(z.read("manifest.json"))==manifest
report={"status":"local-beta-package-candidate","file":str(out),"files":len(files),"bytes":out.stat().st_size,"sha256":hashlib.sha256(out.read_bytes()).hexdigest(),"releaseAccepted":False}
print(json.dumps(report))
