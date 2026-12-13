"""Research audit only: pinned Octanove C1/C2; no lexical records in reports."""
import argparse,collections,csv,hashlib,io,json,pathlib,sqlite3,unicodedata,urllib.request
ROOT=pathlib.Path("artifacts/lexical-v04d")
COMMIT="d4e45b75b38f27b30dfc5c44d8c571aec7e7092f"
BLOB="3a0505e98c9a6ef92be32466e43de4b7f14683d0"
SIZE=46462
URL="https://raw.githubusercontent.com/openlanguageprofiles/olp-en-cefrj/"+COMMIT+"/octanove-vocabulary-profile-c1c2-1.0.csv"
def key(s):return unicodedata.normalize("NFC",s.strip()).lower()
p=argparse.ArgumentParser();p.add_argument("--csv",type=pathlib.Path);args=p.parse_args()
if args.csv:
 b=args.csv.read_bytes()
else:
 with urllib.request.urlopen(URL,timeout=60) as response:b=response.read(SIZE+1)
if len(b)!=SIZE or hashlib.sha1(("blob "+str(len(b))+"\0").encode()+b).hexdigest()!=BLOB:raise ValueError("Pinned Octanove CSV mismatch")
r=csv.DictReader(io.StringIO(b.decode("utf-8-sig"),newline=""))
if r.fieldnames!=["headword","pos","CEFR","notes"]:raise ValueError("Unexpected schema")
rows=set();counts=collections.Counter();notes=0;variants=0;quarantined=[];source_rows=0
for item in r:
 source_rows+=1
 t,pos,level=key(item["headword"]),key(item["pos"]),item["CEFR"].strip()
 if not t or level not in {"C1","C2"}:raise ValueError("Invalid source record")
 if not pos:
  quarantined.append({"line":r.line_num,"reason":"missing POS","level":level});continue
 counts[level]+=1;rows.add((t,pos,level));notes+=bool(item["notes"].strip());variants+=("/" in t)
if quarantined!=[{"line":606,"reason":"missing POS","level":"C1"}]:raise ValueError("Unexpected quarantined record set")
if not 1500<=len(rows)<=3000 or set(counts)!={"C1","C2"}:raise ValueError("Unexpected coverage")
advanced=collections.defaultdict(set)
for t,pos,level in rows:advanced[t].add(level)
with sqlite3.connect((ROOT/"cefr.sqlite").resolve().as_uri()+"?mode=ro",uri=True) as db:
 meta=dict(db.execute("select key,value from metadata"))
 if meta.get("sha256")!="c837d2c00ab8954ed8db48e79afd8ef37099570295fec36950dbf9322303a37a":raise ValueError("Unapproved basic source")
 basic=collections.defaultdict(set)
 for t,pos,level in db.execute("select term,pos,level from grades"):basic[key(t)].add(level)
overlap=set(advanced)&set(basic)
report={"scope":"research only; no grade activation or redistributable rows","source":URL,"commit":COMMIT,"gitBlob":BLOB,"bytes":len(b),"sha256":hashlib.sha256(b).hexdigest(),"license":"CC BY-SA 4.0 per pinned README","attribution":"Octanove Vocabulary Profile C1/C2 Version 1.0, Octanove Labs, Open Language Profiles","sourceRows":source_rows,"acceptedRows":sum(counts.values()),"quarantined":quarantined,"levelRows":dict(counts),"uniqueTermPosLevel":len(rows),"headwords":len(advanced),"withinAdvancedConflicts":sum(len(v)>1 for v in advanced.values()),"variantRows":variants,"notesRows":notes,"overlapWithBasicHeadwords":len(overlap),"combinedHeadwords":len(set(advanced)|set(basic)),"crossSourceConflicts":sum(len(advanced[t]|basic[t])>1 for t in overlap),"policy":"keep source-specific records separate; cross-source conflict abstains; no automatic C1/C2 assignment to unknown words"}
ROOT.mkdir(parents=True,exist_ok=True);(ROOT/"octanove-c1c2-audit.json").write_text(json.dumps(report,indent=2))
print(json.dumps(report))
