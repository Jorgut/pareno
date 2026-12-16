#!/usr/bin/env python3
"""Structural preflight, not store approval. No network, submission or policy certification."""
import argparse, hashlib, json, pathlib, re, zipfile, struct
from html.parser import HTMLParser
class Scripts(HTMLParser):
 def __init__(self):
  super().__init__(); self.problems=[]; self.in_script=False
 def handle_starttag(self,tag,attrs):
  a=dict(attrs)
  if any(k.startswith("on") for k in a): self.problems.append("inline event handler")
  if tag=="script":
   self.in_script=True
   src=a.get("src","")
   if not src or re.match(r"^(?:[a-z]+:|//|/)",src,re.I): self.problems.append("non-local or inline script")
 def handle_endtag(self,tag):
  if tag=="script": self.in_script=False
 def handle_data(self,data):
  if self.in_script and data.strip(): self.problems.append("inline script body")
def inspect(path,license_path):
 with zipfile.ZipFile(path) as z:
  names=z.namelist(); issues=[]
  if len(names)!=len(set(names)) or any(n.startswith("/") or ".." in pathlib.PurePosixPath(n).parts or "\\" in n for n in names):issues.append("unsafe or duplicate package path")
  if z.testzip() is not None:issues.append("corrupt package")
  m=json.loads(z.read("manifest.json"))
  if m.get("manifest_version")!=3:issues.append("manifest is not V3")
  if set(m.get("permissions",[]))!={"activeTab","scripting","storage","sidePanel"}:issues.append("unexpected permissions")
  if m.get("host_permissions") or m.get("optional_host_permissions")!=["https://*/*"]:issues.append("unexpected host permissions")
  if m.get("content_security_policy",{}).get("extension_pages")!="script-src 'self'; object-src 'none'":issues.append("CSP changed")
  for p in [m.get("action",{}).get("default_popup"),m.get("side_panel",{}).get("default_path"),"daily-reader-bundle.js"]:
   if p not in names:issues.append("missing runtime entrypoint")
  if "LICENSE.txt" not in names or z.read("LICENSE.txt")!=license_path.read_bytes():issues.append("missing or changed repository license notice")
  for n in names:
   if n.endswith(".html"):
    p=Scripts();p.feed(z.read(n).decode("utf-8"));issues.extend(n+": "+x for x in p.problems)
   if n.endswith((".csv",".sqlite",".db",".zip",".xlsx")):issues.append("unexpected source-resource payload: "+n)
  icons=m.get("icons",{})
  missing_icons=[str(size) for size in (16,32,48,128) if icons.get(str(size)) not in names]
  for size in (16,32,48,128):
   p=icons.get(str(size))
   if p in names:
    data=z.read(p)
    if len(data)<24 or data[:8]!=b'\x89PNG\r\n\x1a\n' or data[12:16]!=b'IHDR' or struct.unpack('>II',data[16:24])!=(size,size):issues.append('invalid PNG dimensions: '+str(size))
  if m.get('action',{}).get('default_icon')!=icons:issues.append('toolbar icon mapping differs')
  if missing_icons:issues.append('missing private-beta icon sizes')
  blockers=["publisher identity/contact and developer account confirmation","public HTTPS privacy policy and dashboard disclosures","human source-rights and research-feature review","actual live Chrome site and permission acceptance (#33)","independent language validation and accessibility review","approved listing assets and final submission authorization"]
  if missing_icons:blockers.append("manifest icon assets missing: "+", ".join(missing_icons))
  return {"schema":1,"status":"structural-preflight","package":path.name,"sha256":hashlib.sha256(path.read_bytes()).hexdigest(),"files":len(names),"manifestVersion":m.get("manifest_version"),"extensionVersion":m.get("version"),"structuralChecksPassed":not issues,"issues":issues,"releaseBlockers":blockers,"submissionReady":False,"scope":"limited package inspection, not full source/security/license audit or Chrome Web Store approval"}
if __name__=="__main__":
 p=argparse.ArgumentParser();p.add_argument("package",type=pathlib.Path);p.add_argument("--require-release-ready",action="store_true");a=p.parse_args()
 report=inspect(a.package,pathlib.Path("LICENSE"));print(json.dumps(report,indent=2))
 if not report["structuralChecksPassed"] or a.require_release_ready:raise SystemExit(1)
