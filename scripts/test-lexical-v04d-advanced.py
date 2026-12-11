"""Actual provider smoke tests; authored cases, not independent accuracy evaluation."""
import argparse,json,time
from lexical_v04d_advanced import advanced
p=argparse.ArgumentParser();p.add_argument("--locale",choices=["ko","ar"],required=True);a=p.parse_args()
cases={"ko":["학교에서 공부합니다","먹었습니다","아름다운 건축 공간"],"ar":["كتب","الكتاب","يكتب"]}[a.locale]
rows=[]
for term in cases:
 start=time.perf_counter();r=advanced(term,a.locale);elapsed=(time.perf_counter()-start)*1000
 assert r and all(x["grade"]=="candidate-only" for x in r),term
 if a.locale=="ko":
  assert all(x["surface"]==term[x["start"]:x["end"]] for x in r)
  if term==cases[0]:assert any(x["lemmaCandidate"]=="학교" for x in r)
  if term==cases[1]:assert any(x["lemmaCandidate"]=="먹다" for x in r)
 else:
  assert any(x["rootCandidate"] and x["rootCandidate"] not in {"na","-"} for x in r)
 rows.append({"case":term,"candidateRecords":len(r),"elapsedMs":round(elapsed,2),"rootCandidates":len(set(x["rootCandidate"] for x in r if x.get("rootCandidate")))})
print(json.dumps({"scope":"actual analyzer smoke tests; not independent gold evaluation","locale":a.locale,"cases":rows},ensure_ascii=False))
