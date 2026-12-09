"""Bounded Getty AAT hierarchy candidate export using official Linked Art SPARQL."""
import argparse,datetime,hashlib,json,pathlib,re,urllib.parse,urllib.request
ROOT=pathlib.Path("artifacts/lexical-v04d/v04e")
ENDPOINT="https://data.getty.edu/vocab/sparql"
ROOTS={"architecture-elements":"300003217","landscape-site-elements":"300139081","architectural-components":"300000885","single-built-works":"300004790","site-elements":"300078073","furniture":"300037680"}
# Separate source labels from dictionary definitions; no claim of reviewed terminology.
def query(q):
 url=ENDPOINT+"?"+urllib.parse.urlencode({"query":q})
 req=urllib.request.Request(url,headers={"Accept":"application/sparql-results+json","User-Agent":"PARENO-Research/0.4e"})
 with urllib.request.urlopen(req,timeout=90) as r:
  if not r.geturl().startswith("https://data.getty.edu/"):raise ValueError("Unexpected endpoint redirect")
  raw=r.read(12_000_001)
 if len(raw)>12_000_000:raise ValueError("Result limit")
 return json.loads(raw)["results"]["bindings"]
BASELINE_SHA='34a0709461851d806bcfd447ce82ad3adaffbc8aea4109adf25734128549d3ba'
def build(reproduce_baseline=False):
 retrieved=datetime.datetime.now(datetime.timezone.utc).isoformat()
 # Historical date is part of the original serialization, not today's acquisition date.
 consulted='2026-12-08' if reproduce_baseline else datetime.date.today().isoformat()
 ROOT.mkdir(parents=True,exist_ok=True);reports=[];union={}
 for domain,ident in ROOTS.items():
  # Linked Art CRM P127 is the broader-concept relationship. Accept canonical HTTPS/HTTP variants.
  roots=" ".join("<"+base+ident+">" for base in ("https://data.getty.edu/vocab/aat/","http://vocab.getty.edu/aat/","https://vocab.getty.edu/aat/"))
  q="""PREFIX crm: <http://www.cidoc-crm.org/cidoc-crm/>
PREFIX rdfs: <http://www.w3.org/2000/01/rdf-schema#>
SELECT DISTINCT ?concept ?label WHERE {
 VALUES ?root { """+roots+""" }
 ?concept crm:P127_has_broader_term+ ?root ; (rdfs:label|<http://www.w3.org/2004/02/skos/core#prefLabel>|<http://www.w3.org/2008/05/skos-xl#prefLabel>/<http://www.w3.org/2008/05/skos-xl#literalForm>) ?label .
 FILTER(isIRI(?concept))
} ORDER BY STR(?concept) STR(?label) LIMIT 5001"""
  rows=query(q)
  if not rows:
   # Diagnose the new endpoint's actual graph and predicate layout before assuming a mapping.
   diagnostic=query("SELECT DISTINCT ?p WHERE { VALUES ?root { "+roots+" } { ?s ?p ?root } UNION { GRAPH ?g { ?s ?p ?root } } } LIMIT 100")
   print(json.dumps({"domain":domain,"incomingPredicates":[x["p"]["value"] for x in diagnostic]}),flush=True)
   verified=[x["p"]["value"] for x in diagnostic if x["p"]["value"].rsplit("/",1)[-1] in {"P127_has_broader_term","broader"} or x["p"]["value"].endswith("#broader")]
   if len(verified)!=1:raise ValueError("No uniquely verified broader predicate for "+domain)
   predicate=verified[0]
   if predicate not in {"http://www.cidoc-crm.org/cidoc-crm/P127_has_broader_term","https://www.cidoc-crm.org/cidoc-crm/P127_has_broader_term","http://www.w3.org/2004/02/skos/core#broader"}:raise ValueError("Unsupported broader predicate")
   q="""PREFIX rdfs: <http://www.w3.org/2000/01/rdf-schema#>
SELECT DISTINCT ?concept ?label WHERE {
 VALUES ?root { """+roots+""" }
 { ?concept <"""+predicate+""">+ ?root ; (rdfs:label|<http://www.w3.org/2004/02/skos/core#prefLabel>|<http://www.w3.org/2008/05/skos-xl#prefLabel>/<http://www.w3.org/2008/05/skos-xl#literalForm>) ?label . }
 UNION { GRAPH ?g { ?concept <"""+predicate+""">+ ?root ; (rdfs:label|<http://www.w3.org/2004/02/skos/core#prefLabel>|<http://www.w3.org/2008/05/skos-xl#prefLabel>/<http://www.w3.org/2008/05/skos-xl#literalForm>) ?label . } }
 FILTER(isIRI(?concept))
} ORDER BY STR(?concept) STR(?label) LIMIT 5001"""
   rows=query(q)
   if not rows:raise ValueError("No verified labeled descendants for "+domain)
  items={}
  for row in rows[:5000]:
   uri=row["concept"]["value"];label=row["label"]["value"];lang=row["label"].get("xml:lang")
   if not re.fullmatch(r"https?://(?:vocab\.getty\.edu/aat|data\.getty\.edu/vocab/aat)/[0-9]+",uri) or not label.strip():raise ValueError("Unexpected concept identity")
   items.setdefault(uri,[]).append({"label":label,"language":lang})
  records=[{"id":uri,"labels":items[uri]} for uri in sorted(items)]
  for r in records:
   ident_key=r["id"].rstrip("/").rsplit("/",1)[-1]
   entry=union.setdefault(ident_key,{"id":"https://data.getty.edu/vocab/aat/"+ident_key,"domains":set(),"labels":set()})
   entry["domains"].add(domain)
   for label in r["labels"]:entry["labels"].add((label["label"],label["language"] or ""))
  payload={"domain":domain,"rootId":ident,"source":"Getty AAT Linked Art SPARQL","license":"CC0 per API usage guidelines","consulted":consulted,"query":q,"scope":"bounded hierarchy-linked concept labels; not definitions, not complete inventory","records":records}
  b=json.dumps(payload,ensure_ascii=False,sort_keys=True,separators=(",",":")).encode()
  (ROOT/(domain+"-getty-candidates.json")).write_bytes(b)
  reports.append({"domain":domain,"rootId":ident,"concepts":len(records),"labelRows":sum(len(r["labels"]) for r in records),"limitReached":len(rows)>5000,"sha256":hashlib.sha256(b).hexdigest(),"bytes":len(b),"reviewStatus":"unreviewed"})
  print(json.dumps(reports[-1],ensure_ascii=False),flush=True)
 (ROOT/"getty-hierarchy-aggregate.json").write_text(json.dumps(reports,indent=2));print(json.dumps(reports,indent=2))
 combined=[{"id":r["id"],"domains":sorted(r["domains"]),"labels":[{"label":label,"language":lang or None} for label,lang in sorted(r["labels"])]} for _,r in sorted(union.items())]
 payload={"source":"Getty AAT","consulted":consulted,"license":"CC0 per API usage guidelines","sourceQueries":reports,"records":combined,"reviewStatus":"unreviewed","scope":"canonical concept ID union; source labels, not reviewed definitions or translations"}
 raw=json.dumps(payload,ensure_ascii=False,sort_keys=True,separators=(",",":")).encode()
 if reproduce_baseline and hashlib.sha256(raw).hexdigest()!=BASELINE_SHA:raise ValueError("Historical baseline content differs; do not repin automatically")
 (ROOT/"getty-professional-union.json").write_bytes(raw)
 audit={"retrievedAtUTC":retrieved,"reproducedHistoricalSerialization":reproduce_baseline,"snapshotDate":consulted,"uniqueConcepts":len(combined),"domainMemberships":sum(len(r["domains"]) for r in combined),"sourceBranchCounts":sum(r["concepts"] for r in reports),"labelRows":sum(len(r["labels"]) for r in combined),"sha256":hashlib.sha256(raw).hexdigest(),"bytes":len(raw),"reviewStatus":"unreviewed","distributionApproved":False}
 (ROOT/"getty-union-aggregate.json").write_text(json.dumps(audit,indent=2));print(json.dumps(audit,indent=2))
if __name__=="__main__":
 p=argparse.ArgumentParser();p.add_argument("--reproduce-baseline",action="store_true");a=p.parse_args();build(a.reproduce_baseline)
