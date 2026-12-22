"""Build a private review candidate from the repository root. Requires Inkscape."""
from pathlib import Path
import json,zipfile,subprocess,tempfile,sys,struct,re
dest=Path(sys.argv[1])
manifest=Path('plugins/conversation/plugin.json')
m=json.loads(manifest.read_text())
ext=m['extensions']['com.openai']
ui=ext['interface']
assert not any('apps' in x for x in (m,ext))
assert len(ui['shortDescription'])<=30 and len(ui['displayName'])<=30
assert all(0<len(x)<=128 for x in ui['defaultPrompt'])
root=Path('skills/pareno-conversation')
s=(root/'SKILL.md').read_text()
assert 'version: "'+m['version']+'"' in s
for ref in re.findall(r'\]\((references/[^)]+)\)',s):
 assert (root/ref).is_file(),ref
with tempfile.TemporaryDirectory() as tmp:
 icon=Path(tmp)/'pareno.png'
 subprocess.run(['inkscape','brand/pareno-app-icon.svg','--export-width=512','--export-height=512','--export-filename='+str(icon)],check=True)
 assert struct.unpack('>II',icon.read_bytes()[16:24])==(512,512)
 with zipfile.ZipFile(dest,'w',zipfile.ZIP_DEFLATED) as z:
  z.write(manifest,'plugin.json')
  z.write(icon,'assets/pareno.png')
  for p in sorted(root.rglob('*')):
   if p.is_file() and p.suffix in ('.md','.html') and not p.is_symlink():z.write(p)
with zipfile.ZipFile(dest) as z:
 assert not z.testzip()
 assert ui['logo']==ui['composerIcon'] and ui['logo'][2:] in z.namelist()
 print(m['version'],len(z.namelist()),dest.stat().st_size)
