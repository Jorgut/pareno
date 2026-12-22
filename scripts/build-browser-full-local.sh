#!/usr/bin/env bash
# Build a complete local PARENO Browser research candidate. Never upload it.
set -euo pipefail
cd "$(cd "$(dirname "${BASH_SOURCE[0]}")/.." && pwd)"
command -v python3 >/dev/null || { echo 'Python 3 is required.' >&2; exit 1; }
command -v node >/dev/null || { echo 'Node.js 22 or newer is required.' >&2; exit 1; }
command -v npm >/dev/null || { echo 'npm is required.' >&2; exit 1; }
node -e 'if(Number(process.versions.node.split(".")[0])<22){console.error("Node.js 22 or newer is required.");process.exit(1)}'
index="${PARENO_LOCAL_INDEX:-artifacts/dictionary-v010/d03}"
if [[ -z "${PARENO_LOCAL_INDEX:-}" ]]; then
  echo 'Acquiring pinned research sources (approximately 230 MB Kaikki download plus other inputs)...'
  python3 scripts/dictionary-v010-freedict-audit.py
  python3 scripts/research-ecdict-v051.py
  python3 scripts/dictionary-v010-kaikki-audit.py --freedict artifacts/dictionary-v010/d01/candidate.json --ecdict artifacts/browser-v051/ecdict/candidate.json
  python3 scripts/dictionary-v010-build-index.py --freedict artifacts/dictionary-v010/d01/candidate.json --kaikki artifacts/dictionary-v010/d022/candidate.json
fi
multi="${PARENO_LOCAL_MULTILINGUAL_DIR:-}"
if [[ -z "$multi" && -d artifacts/dictionary-v011/multilingual-zh ]]; then multi="artifacts/dictionary-v011/multilingual-zh"; fi
if [[ -n "$multi" ]]; then
  echo "Bundling audited Chinese-gloss dictionaries for ja, ko, ru and es from $multi ..."
  PARENO_EMBEDDED_INDEX="$index" PARENO_EMBEDDED_MULTILINGUAL_DIR="$multi" node scripts/prepare-browser-wxt.mjs
else
  echo 'No multilingual bundle directory found. Pass PARENO_LOCAL_MULTILINGUAL_DIR to make the build out-of-box for ja/ko/ru/es.'
  PARENO_EMBEDDED_INDEX="$index" node scripts/prepare-browser-wxt.mjs
fi
npm install --prefix browser-wxt --no-audit --no-fund
rm -rf browser-wxt/.output/chrome-mv3
npm run --prefix browser-wxt build
node scripts/check-browser-wxt.mjs
python3 - <<'PY'
import hashlib,json,pathlib,zipfile
root=pathlib.Path("browser-wxt/.output/chrome-mv3")
mroot=root/"embedded-dictionary-v010"
raw=(mroot/"manifest.json").read_bytes()
assert hashlib.sha256(raw).hexdigest()=="b9c8d003d59fbd4afb1f54499539e2c7006cb523cf35c59f5cf708e26dfc3b32"
m=json.loads(raw)
assert m["forms"]==80969 and m["distributionApproved"] is False
for s in m["shards"]:
 data=(mroot/s["file"]).read_bytes()
 assert len(data)==s["bytes"] and hashlib.sha256(data).hexdigest()==s["sha256"],s["file"]
out=pathlib.Path("artifacts/browser-full-local/PARENO-Browser-Full-Local.zip")
out.parent.mkdir(parents=True,exist_ok=True)
tmp=out.with_suffix(".tmp")
with zipfile.ZipFile(tmp,"w",zipfile.ZIP_DEFLATED,compresslevel=6) as z:
 for f in sorted(root.rglob("*")):
  if f.is_file():z.write(f,f.relative_to(root))
tmp.replace(out)
print("LOCAL RESEARCH PACKAGE:",out.resolve())
print("SIZE:",out.stat().st_size,"bytes; 80,969 embedded dictionary forms")
print("No manual dictionary import required. Not approved for redistribution.")
PY
echo 'Open chrome://extensions/ and Load unpacked:'
echo "$PWD/browser-wxt/.output/chrome-mv3"
