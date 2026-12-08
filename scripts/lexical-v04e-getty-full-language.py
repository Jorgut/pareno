"""Getty full hierarchy English-name evidence audit, bounded paged SPARQL; no per-concept crawl."""
import hashlib,importlib.util,json,pathlib,re,time
ROOT=pathlib.Path("artifacts/lexical-v04d/v04e")
PIN="34a0709461851d806bcfd447ce82ad3adaffbc8aea4109adf25734128549d3ba"
PAGE=1000
MAX_REQUESTS=72
ENGLISH={"http://vocab.getty.edu/aat/300388277","https://data.getty.edu/vocab/aat/300388277"}
PILOT={"300000226","300000245","300000285","300000289","300000888","300000891","300001695","300001993","300002002","300003219","300003221","300003784"}
def module(name):
 p=pathlib.Path(__file__).with_name(name+".py");s=importlib.util.spec_from_file_location(name,p);m=importlib.util.module_from_spec(s);s.loader.exec_module(m);return m
def main():
 h=module("lexical-v04e-getty-hierarchy")
 raw=(ROOT/"getty-professional-union.json").read_bytes()
 if hashlib.sha256(raw).hexdigest()!=PIN:raise ValueError("Hierarchy snapshot changed")
 data=json.loads(raw)
 known={r["id"].rsplit("/",1)[-1]:r for r in data["records"]}
 if len(known)!=6543:raise ValueError("Inventory mismatch")
 found={};reports=[];queries=[];requests=0
 for domain,root_id in h.ROOTS.items():
  roots=" ".join("<"+base+root_id+">" for base in ("http://vocab.getty.edu/aat/","https://data.getty.edu/vocab/aat/","https://vocab.getty.edu/aat/"))
  pattern="""?concept skos:broader+ ?root ; crm:P1_is_identified_by ?name .
 ?name crm:P190_has_symbolic_content ?label ; crm:P72_has_language ?language .
 FILTER(?language IN (<http://vocab.getty.edu/aat/300388277>,<https://data.getty.edu/vocab/aat/300388277>))"""
  template="""PREFIX crm: <http://www.cidoc-crm.org/cidoc-crm/>
PREFIX skos: <http://www.w3.org/2004/02/skos/core#>
SELECT DISTINCT ?concept ?label ?language WHERE {
 VALUES ?root { """+roots+""" }
 { """+pattern+""" } UNION { GRAPH ?g { """+pattern+""" } }
} ORDER BY STR(?concept) STR(?label) STR(?language) LANG(?label)"""
  branch={};seen=set();offset=0
  while True:
   if requests>=MAX_REQUESTS:raise ValueError("Bounded request budget exhausted; no completeness claim")
   q=template+f" LIMIT {PAGE} OFFSET {offset}"
   batch=h.query(q);queries.append(q);requests+=1
   if len(batch)>PAGE:raise ValueError("Unexpected page size")
   for row in batch:
    uri=row["concept"]["value"];ident=uri.rsplit("/",1)[-1];lang=row["language"]["value"];label=row["label"]["value"]
    if not re.fullmatch(r"https?://(?:vocab\.getty\.edu/aat|data\.getty\.edu/vocab/aat)/[0-9]+",uri) or lang not in ENGLISH or not label.strip():raise ValueError("Unexpected name evidence")
    if ident not in known or domain not in known[ident]["domains"]:raise ValueError("Returned concept outside frozen domain inventory")
    key=(uri,label,lang,row["label"].get("xml:lang"),row["label"].get("datatype"))
    if key in seen:raise ValueError("Repeated paginated row; possible source drift")
    seen.add(key);branch.setdefault(ident,set()).add(label)
    found.setdefault(ident,set()).add((label,lang))
   if len(batch)<PAGE:break
   offset+=PAGE;time.sleep(.3)
  reports.append({"domain":domain,"attestedConcepts":len(branch),"nameRows":sum(map(len,branch.values())),"requests":offset//PAGE+1})
  print(json.dumps(reports[-1]),flush=True)
 if not PILOT<=set(found):raise ValueError("Prior evidence not recovered; do not admit output")
 records=[{"candidateId":"getty:"+i,"locale":"en","sourceEvidence":{"url":known[i]["id"],"domains":known[i]["domains"],"names":[{"label":label,"languageID":lang} for label,lang in sorted(names)],"sourcePayloadSHA256":PIN,"license":data["license"]},"decision":{"status":None,"domain":None,"definition":None,"glossZhHans":None,"notes":""}} for i,names in sorted(found.items())]
 # Every missing concept is represented, rather than assigned an inferred English label.
 deferred=[{"candidateId":"getty:"+i,"sourceEvidence":{"url":r["id"],"labels":r["labels"],"domains":r["domains"],"sourcePayloadSHA256":PIN,"license":data["license"]},"reason":"No English language evidence returned by bounded graph query"} for i,r in sorted(known.items()) if i not in found]
 payload={"scope":"private terminology review evidence, not approved definitions or translations; live query results","sourcePayloadSHA256":PIN,"queries":queries,"records":records,"deferred":deferred}
 raw=json.dumps(payload,ensure_ascii=False,sort_keys=True,separators=(",",":")).encode()
 (ROOT/"getty-full-language-review-evidence.json").write_bytes(raw)
 report={"inventory":len(known),"englishAttested":len(records),"deferred":len(deferred),"nameAssociations":sum(len(x) for x in found.values()),"pilotRecovered":len(PILOT&set(found)),"requests":requests,"domains":reports,"payloadSHA256":hashlib.sha256(raw).hexdigest(),"bytes":len(raw),"distributionApproved":False}
 (ROOT/"getty-full-language-aggregate.json").write_text(json.dumps(report,indent=2));print(json.dumps(report,indent=2))
if __name__=="__main__":main()
