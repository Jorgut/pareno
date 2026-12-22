"""Package the exact allowlisted website export for manual import."""
import hashlib, json, sys, zipfile
from pathlib import Path
out,archive=Path(sys.argv[1]),sys.argv[2]
data=json.loads((out/'version.json').read_text())
def add(name,content):
    entry=zipfile.ZipInfo(name)
    entry.external_attr=0o100644<<16
    z.writestr(entry,content,compress_type=zipfile.ZIP_DEFLATED)
with zipfile.ZipFile(out/archive,'w') as z:
    add('plugin.json',Path('../plugins/conversation/plugin.json').read_bytes())
    add('assets/pareno.png',(out/'pareno.png').read_bytes())
    for name,expected in data['sha256'].items():
        content=(out/name).read_bytes()
        if hashlib.sha256(content).hexdigest()!=expected:
            raise ValueError(name)
        add('skills/pareno-conversation/'+name,content)
with zipfile.ZipFile(out/archive) as z:
    if z.testzip() or len(z.namelist())!=2+len(data['sha256']):
        raise ValueError('Invalid archive')
