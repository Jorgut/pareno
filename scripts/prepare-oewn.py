"""Extract only the four required WNDB text files from an explicit archive."""
from pathlib import Path
import sys, zipfile, hashlib
archive, out = map(Path, sys.argv[1:])
if archive.stat().st_size > 50_000_000:
    raise SystemExit("Unexpected archive size")
out.mkdir(parents=True, exist_ok=True)
print("Archive SHA-256:", hashlib.sha256(archive.read_bytes()).hexdigest())
names = {"data.noun", "data.verb", "data.adj", "data.adv"}
with zipfile.ZipFile(archive) as z:
    for name in sorted(names):
        found = [i for i in z.infolist() if not i.is_dir() and Path(i.filename).name == name]
        if len(found) != 1 or not 0 < found[0].file_size < 80_000_000:
            raise SystemExit("Invalid archive entry " + name)
        data = z.read(found[0])
        data.decode("utf-8")
        (out / name).write_bytes(data)
        print(name, len(data), hashlib.sha256(data).hexdigest())
