"""Extract attested WordNet topic-linked professional candidates, never infer approved terminology."""
import gzip,hashlib,json,pathlib,xml.etree.ElementTree as ET
ROOT=pathlib.Path("artifacts/lexical-v04d")
PIN="9ca6d1dcb75f822fdd66617f7d9da48142ace38dd544d6ad5e2feca1674ad3fe"
DOMAINS={
 "architecture-urban":["architecture","urban planning","city planning","civil engineering","construction"],
 "interior-landscape":["interior design","landscape architecture","horticulture","gardening"],
 "hci-ux":["human-computer interaction","ergonomics","cognitive science","psychology","design"],
 "software-ai":["computer science","computing","artificial intelligence","software engineering","information technology"],
 "business-finance":["business","commerce","finance","economics","accounting","banking"],
 "academic":["science","research","statistics","linguistics","mathematics"],
 "law-medicine":["law","jurisprudence","medicine","medical science","pharmacology"]
}
def build(root=ROOT):
 path=root/"oewn.gz"
 with path.open("rb") as f:
  if hashlib.file_digest(f,"sha256").hexdigest()!=PIN:raise ValueError("Pinned WordNet archive required")
 with gzip.open(path,"rb") as f:raw=f.read(250_000_001)
 if len(raw)>250_000_000:raise ValueError("Expanded limit")
 tree=ET.fromstring(raw);synsets={};members={};anchors={};topic={}
 def tag(e):return e.tag.rsplit("}",1)[-1]
 for e in tree.iter():
  if tag(e)=="Synset":
   sid=e.attrib["id"];defs=[x.text.strip() for x in e if tag(x)=="Definition" and x.text and x.text.strip()]
   synsets[sid]=defs
   for r in e:
    if tag(r)!="SynsetRelation":continue
    kind,target=r.get("relType"),r.get("target")
    if kind=="domain_topic":topic.setdefault(target,set()).add(sid)
    elif kind=="has_domain_topic":topic.setdefault(sid,set()).add(target)
  elif tag(e)=="LexicalEntry":
   lemma=next((x.get("writtenForm") for x in e if tag(x)=="Lemma"),None)
   if not lemma:continue
   for s in e:
    if tag(s)!="Sense" or not s.get("synset"):continue
    members.setdefault(s.get("synset"),[]).append((lemma,s.get("id")))
    anchors.setdefault(lemma.casefold(),set()).add(s.get("synset"))
 out=root/"v04e";out.mkdir(parents=True,exist_ok=True);reports=[]
 for domain,terms in DOMAINS.items():
  roots={s for term in terms for s in anchors.get(term.casefold(),set()) if s in topic}
  rows={}
  for root_id in sorted(roots):
   for sid in sorted(topic[root_id]):
    if not synsets.get(sid):continue
    for term,ident in members.get(sid,[]):
     if not ident:continue
     r=rows.setdefault(ident,{"term":term,"id":ident,"synset":sid,"definitions":synsets[sid],"topicAnchors":[]})
     r["topicAnchors"].append(root_id)
  payload={"domain":domain,"source":"Open English WordNet 2025","digest":PIN,"license":"CC-BY-4.0","attribution":"Open English WordNet Community; derived from Princeton WordNet","reviewStatus":"unreviewed-source-linked-candidates","anchors":[{"id":a,"lemmas":sorted({term for term,_ in members.get(a,[])}),"definitions":synsets.get(a,[])} for a in sorted(roots)],"records":[rows[k] for k in sorted(rows)]}
  b=json.dumps(payload,ensure_ascii=False,sort_keys=True,separators=(",",":")).encode()
  (out/(domain+"-professional-candidates.json")).write_bytes(b)
  reports.append({"domain":domain,"anchors":len(roots),"candidateSenses":len(rows),"candidateHeadwords":len({r["term"] for r in rows.values()}),"bytes":len(b),"sha256":hashlib.sha256(b).hexdigest(),"reviewStatus":"unreviewed"})
 (out/"professional-candidate-aggregate.json").write_text(json.dumps(reports,indent=2))
 print(json.dumps(reports,indent=2))
 return reports
if __name__=="__main__":build()
