"""Research-only pinned English UniMorph audit. Export aggregate evidence only."""
import argparse,collections,csv,hashlib,json,pathlib,re,sqlite3,urllib.request
ROOT=pathlib.Path("artifacts/lexical-v04d")
COMMIT="66e0e9e8e2dcd196da081a25a48e5c1fe3d8b49b"
BLOB="8eae5ed242e87e50f6bd182133277f50fe93cef3"
SIZE=18022905
URL="https://raw.githubusercontent.com/unimorph/eng/"+COMMIT+"/eng"
p=argparse.ArgumentParser();p.add_argument("--source-file",type=pathlib.Path);a=p.parse_args()
if a.source_file:b=a.source_file.read_bytes()
else:
 with urllib.request.urlopen(URL,timeout=90) as r:b=r.read(SIZE+1)
if len(b)!=SIZE or hashlib.sha1(("blob "+str(len(b))+"\0").encode()+b).hexdigest()!=BLOB:raise ValueError("English morphology pin mismatch")
ROOT.mkdir(parents=True,exist_ok=True)
db=sqlite3.connect(":memory:")
db.execute("CREATE TABLE forms(lemma TEXT,form TEXT,features TEXT,PRIMARY KEY(lemma,form,features)) WITHOUT ROWID")
db.execute("CREATE TABLE lexical(lemma TEXT PRIMARY KEY) WITHOUT ROWID")
db.execute("CREATE TABLE grades(lemma TEXT,level TEXT,PRIMARY KEY(lemma,level)) WITHOUT ROWID")
word=re.compile(r"^[a-z][a-z'-]{1,39}$")
def normalize(s):return s.strip().lower()
candidate=json.loads(pathlib.Path("artifacts/browser-v051/ecdict/candidate.json").read_text())
editorial=json.loads(pathlib.Path("browser-extension/daily-glossary.json").read_text())
db.executemany("INSERT OR IGNORE INTO lexical VALUES (?)",((normalize(e["term"]),) for d in [candidate,editorial] for e in d["entries"] if word.fullmatch(normalize(e["term"]))))
with sqlite3.connect((ROOT/"cefr.sqlite").resolve().as_uri()+"?mode=ro",uri=True) as source:
 meta=dict(source.execute("select key,value from metadata"))
 if meta.get("sha256")!="c837d2c00ab8954ed8db48e79afd8ef37099570295fec36950dbf9322303a37a":raise ValueError("Unapproved CEFR source")
 db.executemany("INSERT OR IGNORE INTO grades VALUES (?,?)",((normalize(t),l) for t,l in source.execute("select term,level from grades") if word.fullmatch(normalize(t))))
stats=collections.Counter();feature_prefix=collections.Counter()
for line in b.decode("utf-8").splitlines():
 if not line.strip():continue
 stats["sourceRows"]+=1
 cols=line.split("\t")
 if len(cols)!=3 or not all(c.strip() for c in cols):stats["schemaRejected"]+=1;continue
 lemma,form,features=cols
 features=features.strip();feature_prefix[features.split(";")[0]]+=1
 if not word.fullmatch(lemma) or not word.fullmatch(form):stats["nonSimpleLowercase"]+=1;continue
 if lemma==form:stats["identity"]+=1;continue
 # Restrict research candidate to clear inflection labels; never include derivational records.
 if features.split(";")[0] not in {"N","V","ADJ","ADV"}:stats["otherPOS"]+=1;continue
 stats["acceptedRows"]+=1
 db.execute("INSERT OR IGNORE INTO forms VALUES (?,?,?)",(lemma,form,features))
db.execute("CREATE INDEX forms_surface ON forms(form,lemma)")
if not stats["sourceRows"] or stats["acceptedRows"]<1000:raise ValueError("Insufficient accepted English morphology")
def count(query):return db.execute(query).fetchone()[0]
report={"scope":"research only, no source rows exported or runtime integration","source":URL,"commit":COMMIT,"gitBlob":BLOB,"sourceSHA256":hashlib.sha256(b).hexdigest(),"bytes":len(b),"license":"CC BY-SA 3.0 as declared by pinned README; upstream attribution/provenance review pending","stats":dict(stats),"featurePrefixes":dict(feature_prefix.most_common(20))}
report.update({"uniqueAnalyses":count("SELECT count(*) FROM forms"),"distinctLemmas":count("SELECT count(DISTINCT lemma) FROM forms"),"distinctForms":count("SELECT count(DISTINCT form) FROM forms"),"ambiguousForms":count("SELECT count(*) FROM (SELECT form FROM forms GROUP BY form HAVING count(DISTINCT lemma)>1)"),"lexicalHeadwords":count("SELECT count(*) FROM lexical"),"lexicalLemmasCovered":count("SELECT count(DISTINCT f.lemma) FROM forms f JOIN lexical l ON l.lemma=f.lemma"),"rawFormsForLexicalLemmas":count("SELECT count(DISTINCT f.form) FROM forms f JOIN lexical l ON l.lemma=f.lemma")})
# Global uniqueness, not just uniqueness after filtering to our own dictionary.
db.execute("CREATE TABLE unique_form AS SELECT form,min(lemma) AS lemma FROM forms GROUP BY form HAVING count(DISTINCT lemma)=1")
db.execute("CREATE INDEX unique_form_lemma ON unique_form(lemma)")
report["unambiguousAdditionalForms"]=count("SELECT count(*) FROM unique_form f JOIN lexical l ON l.lemma=f.lemma LEFT JOIN lexical exact ON exact.lemma=f.form WHERE exact.lemma IS NULL")
report["additionalFormsWithUniqueLemmaGrade"]=count("SELECT count(*) FROM unique_form f JOIN lexical l ON l.lemma=f.lemma LEFT JOIN lexical exact ON exact.lemma=f.form JOIN (SELECT lemma FROM grades GROUP BY lemma HAVING count(DISTINCT level)=1) g ON g.lemma=f.lemma WHERE exact.lemma IS NULL")
report["existingExactFormCollisions"]=count("SELECT count(*) FROM unique_form f JOIN lexical l ON l.lemma=f.lemma JOIN lexical exact ON exact.lemma=f.form")
# These counts are potential dictionary coverage, not verified semantic equivalence or observed recall.
report["policy"]="exact entries win; abstain on ambiguous observed lemmas; POS and sense uncertainty remain; no suffix guessing; no unknown grade inference; validate independent corpus before adoption"
(ROOT/"english-morphology-audit-v052.json").write_text(json.dumps(report,indent=2))
print(json.dumps(report))
