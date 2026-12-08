"""Bounded Getty SKOS-XL language extraction pilot. No per-concept bulk crawling."""
import hashlib,importlib.util,json,pathlib,re
ROOT=pathlib.Path("artifacts/lexical-v04d/v04e")
PIN="34a0709461851d806bcfd447ce82ad3adaffbc8aea4109adf25734128549d3ba"
def module(name):
 p=pathlib.Path(__file__).with_name(name+".py");s=importlib.util.spec_from_file_location(name,p);m=importlib.util.module_from_spec(s);s.loader.exec_module(m);return m
def main():
 h=module("lexical-v04e-getty-hierarchy")
 raw=(ROOT/"getty-professional-union.json").read_bytes()
 if hashlib.sha256(raw).hexdigest()!=PIN:raise ValueError("Hierarchy snapshot changed")
 data=json.loads(raw);records=data["records"]
 # Bounded sample plus all 12 previously verified concepts. Do not infer language from text.
 pilot={"300000226","300000245","300000285","300000289","300000888","300000891","300001695","300001993","300002002","300003219","300003221","300003784"}
 selected={r["id"].rsplit("/",1)[-1]:r for r in records[:100]}
 selected.update({r["id"].rsplit("/",1)[-1]:r for r in records if r["id"].rsplit("/",1)[-1] in pilot})
 if len(selected)>112 or not pilot<=set(selected):raise ValueError("Pilot inventory mismatch")
 ids=sorted(selected)
 if not all(re.fullmatch(r"[0-9]+",i) for i in selected):raise ValueError("Invalid identifier")
 pattern="""?concept (xl:prefLabel|xl:altLabel) ?name .
 ?name xl:literalForm ?label ; dct:language ?language .
 FILTER(?language IN (<http://vocab.getty.edu/aat/300388277>,<https://data.getty.edu/vocab/aat/300388277>))"""
 template="""PREFIX xl: <http://www.w3.org/2008/05/skos-xl#>
PREFIX dct: <http://purl.org/dc/terms/>
SELECT DISTINCT ?concept ?label ?language WHERE {
 VALUES ?concept { __VALUES__ }
 { """+pattern+""" } UNION { GRAPH ?g { """+pattern+""" } }
} ORDER BY STR(?concept) STR(?label) LIMIT 5001"""
 rows=[];queries=[]
 # Keep encoded GET URLs bounded; the first long request returned HTTP 400.
 for start in range(0,len(ids),10):
  values=" ".join("<http://vocab.getty.edu/aat/"+i+">" for i in ids[start:start+10])
  q=template.replace("__VALUES__",values);batch=h.query(q)
  if len(batch)>5000:raise ValueError("Truncated evidence query")
  rows.extend(batch);queries.append(q)
 found={}
 for r in rows:
  ident=r["concept"]["value"].rsplit("/",1)[-1]
  lang=r["language"]["value"]
  label=r["label"]["value"]
  if ident not in selected or lang not in {"http://vocab.getty.edu/aat/300388277","https://data.getty.edu/vocab/aat/300388277"} or not label.strip():raise ValueError("Invalid returned language evidence")
  found.setdefault(ident,set()).add(label)
 payload={"scope":"bounded source-linked candidate labels; no approved definitions or translations","sourcePayloadSHA256":PIN,"queries":queries,"records":[{"id":i,"labels":sorted(v),"domains":selected[i]["domains"]} for i,v in sorted(found.items())]}
 b=json.dumps(payload,ensure_ascii=False,sort_keys=True,separators=(",",":")).encode();(ROOT/"getty-batch-language-pilot.json").write_bytes(b)
 report={"sampledConcepts":len(selected),"conceptsWithEnglishEvidence":len(found),"previouslyVerifiedConceptsRecovered":len(pilot&set(found)),"nameAssociations":sum(map(len,found.values())),"payloadSHA256":hashlib.sha256(b).hexdigest(),"distributionApproved":False}
 (ROOT/"getty-batch-language-aggregate.json").write_text(json.dumps(report,indent=2));print(json.dumps(report,indent=2),flush=True)
 if not pilot<=set(found):
  # The current endpoint returned no explicit language triples for known-good concepts.
  # Inspect its graph shape, but never substitute an untagged label for language evidence.
  root="<http://vocab.getty.edu/aat/300000226> <https://data.getty.edu/vocab/aat/300000226>"
  diagnostic=h.query("SELECT DISTINCT ?p WHERE { VALUES ?concept { "+root+" } { ?concept ?p ?o } UNION { GRAPH ?g { ?concept ?p ?o } } } LIMIT 100")
  print(json.dumps({"diagnostic":"concept predicates","predicates":[r["p"]["value"] for r in diagnostic]}),flush=True)
  raise ValueError("Bulk language path does not recover all previously verified concepts; do not scale")
if __name__=="__main__":main()
