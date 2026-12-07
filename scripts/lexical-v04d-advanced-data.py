"""Explicit installation of reviewed research data. Never upload the archive or derived model."""
import hashlib,io,pathlib,urllib.request,zipfile
URL="https://github.com/CAMeL-Lab/camel-tools-data/releases/download/2022.03.21/morphology_db_calima-msa-r13-0.4.0.zip"
ARCHIVE="566ad5f650b9a52190a092ed62f1f1496da195c5a8dc0bc7726c704abd5cc0f2"
FILES={"morphology.db":"195bc25a333237a2126470da888d7936b59ed3729f9210e0a4194ba43497dd70","LICENSE":"7a71f85f07e46759dcc1c16dba64352d9932447759cf71ca3deae3729d85d23e"}
ROOT=pathlib.Path("artifacts/lexical-v04d/camel")
def main():
 with urllib.request.urlopen(urllib.request.Request(URL,headers={"User-Agent":"PARENO-Research/0.4d"}),timeout=120) as r:
  if not r.geturl().startswith("https://"):raise ValueError("HTTPS required")
  raw=r.read(45000001)
 archive_digest=hashlib.sha256(raw).hexdigest()
 # Release API asset 60110654 reports 40488532 bytes; catalogue reports 40488318.
 # Repackaging is allowed only if every expected member is byte-identical to its pin.
 if (len(raw),archive_digest) not in {(40488318,ARCHIVE),(40488532,"fe6531250c5529307627cc63ed56447cbb9968020d6ea3ab867e6ad9af94c738")}:raise ValueError("Unrecognized model archive snapshot")
 print(f"Observed archive bytes={len(raw)} SHA256={archive_digest} catalogue_match={archive_digest==ARCHIVE}",flush=True)
 with zipfile.ZipFile(io.BytesIO(raw)) as z:
  verified={}
  members=[m for m in z.infolist() if not m.is_dir()]
  if len(members)!=len(FILES) or {pathlib.PurePosixPath(m.filename).name for m in members}!=set(FILES):raise ValueError("Unexpected model archive members")
  for name,digest in FILES.items():
   matches=[m for m in z.infolist() if not m.is_dir() and pathlib.PurePosixPath(m.filename).name==name]
   if len(matches)!=1 or matches[0].file_size>45000000:raise ValueError("Unexpected model archive")
   data=z.read(matches[0])
   actual=hashlib.sha256(data).hexdigest()
   if actual!=digest:raise ValueError(f"Pinned member mismatch: {name}, observed {actual}")
   verified[name]=data
 ROOT.mkdir(parents=True,exist_ok=True)
 for name,data in verified.items():(ROOT/name).write_bytes(data)
 print("Pinned Arabic morphology database 0.4.0 verified; GPL v2 research use, no redistribution.")
if __name__=="__main__":main()
