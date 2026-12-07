"""Compare pinned local research resources using distinct NFC exact forms, not semantic equivalence."""
import importlib.util,json,pathlib,sqlite3
ROOT=pathlib.Path("artifacts/lexical-v04d").resolve()
spec=importlib.util.spec_from_file_location("bridge",pathlib.Path(__file__).with_name("lexical-v04d-local-bridge.py"))
bridge=importlib.util.module_from_spec(spec);spec.loader.exec_module(bridge)
def compare(locale,root=ROOT):
 source=bridge.SUPPLEMENTS[locale][0]
 probe={"ko":"학교","ar":"كتاب"}[locale]
 if bridge.corpus_query(probe,locale,root) is None or bridge.supplement_query(probe,locale,root) is None:raise ValueError("Both pinned sources required")
 with sqlite3.connect(":memory:",uri=True) as db:
  db.execute("ATTACH DATABASE ? AS baseline",((root/"corpus"/(locale+".sqlite")).as_uri()+"?mode=ro",))
  db.execute("ATTACH DATABASE ? AS supplement",((root/(source+".sqlite")).as_uri()+"?mode=ro",))
  base=db.execute("SELECT count(DISTINCT word) FROM baseline.senses").fetchone()[0]
  extra=db.execute("SELECT count(DISTINCT word) FROM supplement.senses").fetchone()[0]
  overlap=db.execute("SELECT count(*) FROM (SELECT word FROM baseline.senses INTERSECT SELECT word FROM supplement.senses)").fetchone()[0]
  added=extra-overlap
  union=base+added
  assert 0<=overlap<=min(base,extra) and union==base+extra-overlap
 return {"locale":locale,"source":source,"baselineExactForms":base,"supplementExactForms":extra,"overlapExactForms":overlap,"newExactForms":added,"unionExactForms":union,"relativeExactFormGain":added/base}
if __name__=="__main__":
 report={"scope":"NFC exact-form set comparison only; not distinct lemmas, sense accuracy, learner coverage or repaired missing definitions","results":[compare(l) for l in ("ko","ar")]}
 (ROOT/"supplement-coverage-aggregate.json").write_text(json.dumps(report,indent=2))
 print(json.dumps(report,indent=2))
