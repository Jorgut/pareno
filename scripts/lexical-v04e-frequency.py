"""Research frequency tiers, distinct from CEFR or sense-level difficulty."""
import argparse, hashlib, importlib.metadata, importlib.util, json, pathlib, sqlite3, unicodedata
ROOT=pathlib.Path("artifacts/lexical-v04d")
OUT=ROOT/"v04e"
FREQUENCY_VERSION="3.1.1"
# Wordfreq uses a generic zh frequency resource. Do not imply script-specific frequency.
LANGS={"en":"en","ja":"ja","es":"es","fr":"fr","de":"de","ru":"ru","ko":"ko","ar":"ar","he":"he"}
TIERS=(5000,20000,50000)
def build(locale):
 if locale not in LANGS:raise ValueError("Frequency source not separately validated for locale")
 if importlib.metadata.version("wordfreq")!=FREQUENCY_VERSION:raise ValueError("Unreviewed wordfreq version")
 from wordfreq import iter_wordlist,zipf_frequency
 spec=importlib.util.spec_from_file_location("pack",pathlib.Path(__file__).with_name("lexical-v04e-pack.py"))
 p=importlib.util.module_from_spec(spec);spec.loader.exec_module(p)
 sources=p.inventory(locale,ROOT)
 # Build the actual inventory set once. No definition payload retained.
 terms=set()
 try:
  for db,m,q,fmt in sources:
   for row in db.execute(q):terms.add(unicodedata.normalize("NFC",row[0]))
 finally:
  for db,*_ in sources:db.close()
 selected=[];seen=set();scanned=0
 for word in iter_wordlist(LANGS[locale],wordlist="best"):
  scanned+=1;term=unicodedata.normalize("NFC",word)
  if term not in terms or term in seen:continue
  seen.add(term);selected.append({"term":term,"rank":len(selected)+1,"zipf":zipf_frequency(word,LANGS[locale],wordlist="best")})
  if len(selected)>=TIERS[-1]:break
 if not selected:raise ValueError("No source-matched frequency forms")
 OUT.mkdir(parents=True,exist_ok=True)
 raw=json.dumps(selected,ensure_ascii=False,sort_keys=True,separators=(",",":")).encode()
 (OUT/(locale+"-frequency.json")).write_bytes(raw)
 report={"locale":locale,"source":"wordfreq","version":FREQUENCY_VERSION,"dataLicense":"CC-BY-SA-4.0","codeLicense":"Apache-2.0","attribution":"Robyn Speer / wordfreq; see https://github.com/rspeer/wordfreq/blob/master/NOTICE.md for source credits","frequencyLanguage":LANGS[locale],"matchedForms":len(selected),"scannedFrequencyForms":scanned,"tiers":{str(t):min(t,len(selected)) for t in TIERS},"payloadSHA256":hashlib.sha256(raw).hexdigest(),"payloadBytes":len(raw),"scope":"exact inventory intersection ranked by frequency, not lemmas, CEFR, or validated learner level"}
 (OUT/(locale+"-frequency-aggregate.json")).write_text(json.dumps(report,indent=2));print(json.dumps(report,indent=2))
 return report
if __name__=="__main__":
 p=argparse.ArgumentParser();p.add_argument("--locale",choices=sorted(LANGS),required=True);a=p.parse_args();build(a.locale)
