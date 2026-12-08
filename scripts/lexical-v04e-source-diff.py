"""Conservative real upstream edition audit. No feedback migration or release implied."""
import gzip,hashlib,json,pathlib,unicodedata,urllib.request,xml.etree.ElementTree as ET
ROOT=pathlib.Path("artifacts/lexical-v04d/v04e/source-diff")
EDITIONS={"2024":("https://github.com/globalwordnet/english-wordnet/releases/download/2024-edition/english-wordnet-2024.xml.gz","e1f633b0a93758cae34ea27c44c4dad310a8af2467b155f99dd6673af697e875"),"2025":("https://github.com/globalwordnet/english-wordnet/releases/download/2025-edition/english-wordnet-2025.xml.gz","9ca6d1dcb75f822fdd66617f7d9da48142ace38dd544d6ad5e2feca1674ad3fe")}
def encode(x):return json.dumps(x,ensure_ascii=False,sort_keys=True,separators=(",",":")).encode()
def sha(b):return hashlib.sha256(b).hexdigest()
def acquire(year,root):
 url,pin=EDITIONS[year];path=root/(year+".xml.gz")
 if not path.exists():
  req=urllib.request.Request(url,headers={"User-Agent":"PARENO-Research/0.4e"})
  with urllib.request.urlopen(req,timeout=90) as r:
   if not r.geturl().startswith("https://"):raise ValueError("Unexpected redirect")
   raw=r.read(40_000_001)
  if len(raw)>40_000_000 or sha(raw)!=pin:raise ValueError("Archive digest mismatch")
  path.write_bytes(raw)
 if path.stat().st_size>40_000_000 or sha(path.read_bytes())!=pin:raise ValueError("Archive digest mismatch")
 with gzip.open(path,"rb") as f:b=f.read(250_000_001)
 if len(b)>250_000_000:raise ValueError("Expanded size limit")
 return b
def inventory(raw):
 root=ET.fromstring(raw)
 tag=lambda e:e.tag.rsplit("}",1)[-1]
 synsets={}
 for e in root.iter():
  if tag(e)!="Synset":continue
  defs=[x.text.strip() for x in e if tag(x)=="Definition" and x.text and x.text.strip()]
  if defs:
   if e.attrib["id"] in synsets:raise ValueError("Duplicate synset identity")
   synsets[e.attrib["id"]]={"definitions":defs,"ili":e.get("ili"),"pos":e.get("partOfSpeech")}
 rows={}
 for e in root.iter():
  if tag(e)!="LexicalEntry":continue
  forms=sorted({unicodedata.normalize("NFC",x.attrib["writtenForm"]) for x in e if tag(x) in ("Lemma","Form") and x.get("writtenForm")})
  lemma=next((x for x in e if tag(x)=="Lemma"),None)
  for s in e:
   if tag(s)!="Sense" or not forms or s.get("synset") not in synsets:continue
   ident=s.attrib["id"]
   if ident in rows:raise ValueError("Duplicate sense identity")
   rows[ident]={"forms":forms,"lemmaPOS":lemma.get("partOfSpeech") if lemma is not None else None,"synset":s.get("synset"),**synsets[s.get("synset")]}
 return rows
def compare(old,new):
 shared=old.keys()&new.keys();same=[];changed=[];reasons={}
 for ident in sorted(shared):
  a,b=old[ident],new[ident]
  if a==b:same.append(ident)
  else:
   fields=[key for key in sorted(set(a)|set(b)) if a.get(key)!=b.get(key)]
   changed.append({"id":ident,"fields":fields})
   for field in fields:reasons[field]=reasons.get(field,0)+1
 removed=sorted(old.keys()-new.keys());added=sorted(new.keys()-old.keys())
 if len(same)+len(changed)+len(removed)!=len(old) or len(same)+len(changed)+len(added)!=len(new):raise ValueError("Partition parity failure")
 return {"exactUnchanged":same,"changedSameID":changed,"removedIDs":removed,"addedIDs":added},reasons
def main():
 ROOT.mkdir(parents=True,exist_ok=True)
 old=inventory(acquire("2024",ROOT));new=inventory(acquire("2025",ROOT))
 if min(len(old),len(new))<100000:raise ValueError("Incomplete inventory")
 decisions,reasons=compare(old,new)
 payload={"source":"Open English WordNet","sourceEdition":"2024","targetEdition":"2025","sourceSHA256":EDITIONS["2024"][1],"targetSHA256":EDITIONS["2025"][1],"license":"CC-BY-4.0","attribution":"Open English WordNet Community; derived from Princeton WordNet","scope":"exact sense ID and lexical payload equality candidates only; changed or removed identities require review; no automatic migration",**decisions}
 raw=encode(payload);(ROOT/"edition-diff.json").write_bytes(raw)
 report={"oldSenses":len(old),"newSenses":len(new),"exactUnchanged":len(decisions["exactUnchanged"]),"changedSameID":len(decisions["changedSameID"]),"removedIDs":len(decisions["removedIDs"]),"addedIDs":len(decisions["addedIDs"]),"changeFields":reasons,"candidateMapSHA256":sha(raw),"candidateMapBytes":len(raw),"migrationApproved":False,"scope":"real official 2024 versus 2025; exact ID, NFC form set, definition, POS, synset and ILI equality; not semantic equivalence certification"}
 (ROOT.parent/"source-edition-diff-aggregate.json").write_text(json.dumps(report,indent=2));print(json.dumps(report,indent=2))
if __name__=="__main__":main()
