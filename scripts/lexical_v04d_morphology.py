"""Bounded, provenance-preserving candidate generation. No inferred roots or calibrated confidence."""
import json, pathlib, sqlite3, unicodedata
SPA_DIGEST="7a165d4b44eb078d23964f3eee3813f5140c5df0ffab0143c806c562e67f8771"
SPA_URL="https://raw.githubusercontent.com/unimorph/spa/b9655efb0e5ce0f99809badaa7f4e93017ab8430/spa"
AR_MARKS=set(range(0x064b,0x0653))|{0x0670,0x0640}
def arabic_lookup_form(term):
 # Only short-vowel marks, shadda, sukun, superscript alef and tatweel.
 # Preserve hamza, madda, letter variants, original spelling and word boundaries.
 return unicodedata.normalize("NFC","".join(c for c in unicodedata.normalize("NFC",term) if ord(c) not in AR_MARKS))
def candidates(term,locale,root,relation_provider):
 out=[];seen=set()
 def add(form,method,source,features=None):
  if not isinstance(form,str) or not form.strip() or len(form)>256:return
  form=unicodedata.normalize("NFC",form)
  key=(form,method,source,json.dumps(features,sort_keys=True))
  if form==term or key in seen or len(out)>=16:return
  seen.add(key);out.append({"form":form,"method":method,"source":source,"features":features,"confidence":"candidate-only"})
 if locale=="ar":
  form=arabic_lookup_form(term)
  if form!=term and any("\u0621"<=c<="\u064a" for c in form):add(form,"remove-optional-arabic-marks","pareno-normalization-v1")
 if locale in {"es","fr","de","ru","ko","ar","he"}:
  # Explicit one-hop relations; never silently stem or recurse.
  for form in dict.fromkeys([term]+[x["form"] for x in out]):
   for row in relation_provider(form,locale,root):
    add(row["target"],row["kind"],"wiktionary-research",{"pos":row["pos"]})
 if locale=="es":
  path=pathlib.Path(root)/"spa.sqlite"
  if path.is_file():
   with sqlite3.connect(path.resolve().as_uri()+"?mode=ro",uri=True) as db:
    meta=dict(db.execute("SELECT key,value FROM metadata"))
    if meta.get("source")==SPA_URL and meta.get("sha256")==SPA_DIGEST:
     for lemma,features in db.execute("SELECT lemma,features FROM morphology WHERE form=? ORDER BY lemma,features LIMIT 32",(term,)):
      add(lemma,"unimorph-analysis","unimorph-spa",{"features":features,"digest":SPA_DIGEST})
 return out
def expand(term,locale,root,exact,relation_provider,model_rows=()):
 baseline=exact(term,locale,root)
 baseline["queryTerm"]=term;baseline["morphology"]=[]
 for row in baseline["senses"]:row["match"]={"form":term,"method":"exact"}
 seen={(s["source"],s["version"],s["digest"],s["id"]) for s in baseline["senses"]}
 try: analyses=candidates(term,locale,root,relation_provider)
 except (sqlite3.Error,ValueError):analyses=[];baseline["morphologyUnavailable"]=True
 # Use model lemmas only under explicit opt-in. Never query an asserted root.
 for row in model_rows:
  form=row.get("lemmaCandidate");source=row.get("source")
  if not isinstance(form,str) or source not in {"kiwi","camel-tools"} or not form.strip() or len(form)>256:continue
  form=unicodedata.normalize("NFC",form.strip())
  if locale=="ar":form=arabic_lookup_form(form)
  if form==term or not form or len(analyses)>=16:continue
  if any(a["form"]==form and a["source"]==source for a in analyses):continue
  analyses.append({"form":form,"method":"model-lemma-candidate","source":source,"features":{"pos":row.get("pos"),"modelVersion":row.get("modelVersion"),"version":row.get("version")},"confidence":"candidate-only"})
 baseline["morphology"]=analyses
 # At most 8 distinct expanded lookup forms and 100 additional senses.
 forms=list(dict.fromkeys(a["form"] for a in analyses))
 baseline["expansionTruncated"]=len(forms)>8
 additional=0
 for form in forms[:8]:
  try:r=exact(form,locale,root)
  except (sqlite3.Error,ValueError):continue
  evidence=[a for a in analyses if a["form"]==form]
  for s in r["senses"]:
   key=(s["source"],s["version"],s["digest"],s["id"])
   if key in seen:continue
   if additional>=100:baseline["expansionTruncated"]=True;break
   seen.add(key);additional+=1;s["match"]={"form":form,"method":"expanded","evidence":evidence};baseline["senses"].append(s)
  if r.get("sensesTruncated"):baseline["expansionTruncated"]=True
 return baseline
