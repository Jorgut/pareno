#!/usr/bin/env python3
"""D01: verify immutable source archive, inspect bilingual TEI. Research outputs only."""
import argparse, hashlib, io, json, pathlib, re, tarfile, unicodedata, urllib.request
from xml.etree import ElementTree as ET
ROOT=pathlib.Path(__file__).resolve().parents[1]
NS={"t":"http://www.tei-c.org/ns/1.0"}
HAN=re.compile(r"[\u3400-\u9fff\U00020000-\U000323af]")
WORD=re.compile(r"[a-z][a-z' -]{0,79}")
def clean(s):return " ".join(unicodedata.normalize("NFC",s).split())
def parse_tei(raw):
 if len(raw)>32_000_000 or re.search(br"<!ENTITY\s",raw,re.I):raise ValueError("Unsafe or oversized TEI")
 root=ET.fromstring(raw)
 header=root.find("t:teiHeader",NS)
 if header is None:raise ValueError("Missing TEI header")
 body=root.find("t:text/t:body",NS)
 if body is None:raise ValueError("Missing TEI body")
 rows={};entries=0;unmatched=0;excluded=0
 for entry in body.findall(".//t:entry",NS):
  entries+=1
  terms={clean("".join(o.itertext())).lower() for o in entry.findall("t:form/t:orth",NS)}
  terms={t for t in terms if WORD.fullmatch(t)}
  if not terms:excluded+=1;continue
  # Explicit TEI translation equivalents, not definitions inferred from examples.
  values=set()
  for cit in entry.findall(".//t:cit",NS):
   if cit.attrib.get("type") not in ("trans","translation"):continue
   for q in cit.findall("t:quote",NS):
    value=clean("".join(q.itertext()))
    if HAN.search(value) and 0<len(value)<=320:values.add(value)
  if not values:unmatched+=1;continue
  for term in terms:rows.setdefault(term,set()).update(values)
 result=[{"term":k,"translations":sorted(v)} for k,v in sorted(rows.items())]
 return result,{"teiEntries":entries,"excludedHeadwordEntries":excluded,"noHanTranslationEntries":unmatched,"uniqueEligibleHeadwords":len(result),"translationLinks":sum(len(x["translations"]) for x in result),"headerAvailability":[clean("".join(a.itertext()))[:4000] for a in header.findall(".//t:availability",NS)],"headerLicenseTargets":[e.attrib.get("target","") for e in header.findall(".//t:licence",NS)],"sourceDescription":clean(" ".join("".join(a.itertext()) for a in header.findall(".//t:sourceDesc",NS)))[:4000]}
def archive_tei(data,source):
 if len(data)!=source["archiveBytes"] or hashlib.sha512(data).hexdigest()!=source["archiveSHA512"]:raise ValueError("Pinned source archive mismatch")
 with tarfile.open(fileobj=io.BytesIO(data),mode="r:xz") as t:
  members=[m for m in t.getmembers() if m.isfile() and pathlib.PurePosixPath(m.name).name=="eng-zho.tei"]
  if len(members)!=1 or members[0].size>32_000_000:raise ValueError("Unexpected TEI archive")
  return t.extractfile(members[0]).read()
def main():
 p=argparse.ArgumentParser();p.add_argument("--archive",type=pathlib.Path);p.add_argument("--output",type=pathlib.Path,default=ROOT/"artifacts/dictionary-v010/d01");a=p.parse_args()
 source=json.loads((ROOT/"docs/research/dictionary-v0.10/source-registry.json").read_text())["sources"][0]
 if a.archive:data=a.archive.read_bytes()
 else:
  with urllib.request.urlopen(source["url"],timeout=90) as r:data=r.read(source["archiveBytes"]+1)
 raw=archive_tei(data,source);rows,stats=parse_tei(raw)
 glossary=json.loads((ROOT/"browser-extension/daily-glossary.json").read_text())
 old={e["term"] for e in glossary["entries"]};new={e["term"] for e in rows}
 payload={"schema":1,"source":"freedict-eng-zho","version":source["version"],"sourceSHA512":source["archiveSHA512"],"definitionLocale":"zh","distributionApproved":False,"entries":rows}
 encoded=json.dumps(payload,ensure_ascii=False,sort_keys=True,separators=(",",":")).encode()
 report={**stats,"source":source["id"],"version":source["version"],"advertisedHeadwords":source["advertisedHeadwords"],"archiveSHA512":source["archiveSHA512"],"teiSHA256":hashlib.sha256(raw).hexdigest(),"payloadSHA256":hashlib.sha256(encoded).hexdigest(),"payloadBytes":len(encoded),"editorialHeadwords":len(old),"overlap":len(old&new),"uniqueUnion":len(old|new),"newHeadwords":len(new-old),"scriptVerified":False,"distributionApproved":False,"independentQualityVerified":False}
 a.output.mkdir(parents=True,exist_ok=True);(a.output/"candidate.json").write_bytes(encoded);(a.output/"audit.json").write_text(json.dumps(report,ensure_ascii=False,indent=2))
 print(json.dumps(report,ensure_ascii=False))
 if not rows:raise ValueError("No eligible bilingual rows; inspect schema, do not certify")
if __name__=="__main__":main()
