import importlib.util,json,pathlib,sqlite3,sys,tempfile,unittest
path=pathlib.Path(__file__).resolve().parents[1]/"scripts"/"lexical-v04d-local-bridge.py"
sys.path.insert(0,str(path.parent))
spec=importlib.util.spec_from_file_location("bridge",path)
bridge=importlib.util.module_from_spec(spec);spec.loader.exec_module(bridge)
class SupplementBridgeTest(unittest.TestCase):
 def setUp(self):
  self.temp=tempfile.TemporaryDirectory();self.root=pathlib.Path(self.temp.name)
  (self.root/"corpus").mkdir()
 def tearDown(self):self.temp.cleanup()
 def base(self,locale,term):
  with sqlite3.connect(self.root/"corpus"/(locale+".sqlite")) as db:
   db.executescript("CREATE TABLE metadata(key TEXT,value TEXT);CREATE TABLE senses(id TEXT,word TEXT,gloss TEXT);")
   db.executemany("INSERT INTO metadata VALUES (?,?)",{"locale":locale,"snapshot":"2026-10-01","source":"English Wiktionary via Kaikki/Wiktextract","sha256":bridge.CORPUS[locale],"license":"fixture"}.items())
   db.execute("INSERT INTO senses VALUES (?,?,?)",("same",term,json.dumps([term,"noun",["baseline fixture"]])))
 def supplement(self,locale,term,valid=True):
  source,version,digest,license,kind=bridge.SUPPLEMENTS[locale]
  with sqlite3.connect(self.root/(source+".sqlite")) as db:
   db.executescript("CREATE TABLE metadata(key TEXT,value TEXT);CREATE TABLE senses(id TEXT,word TEXT,definitions TEXT,gloss TEXT,kind TEXT);")
   db.executemany("INSERT INTO metadata VALUES (?,?)",{"source":source,"locale":locale,"version":version,"sha256":digest if valid else "0"*64,"license":license,"scope":"research only","attribution":"fixture"}.items())
   db.execute("INSERT INTO senses VALUES (?,?,?,?,?)",("same",term,json.dumps(["supplement fixture"]),"",kind))
 def test_source_isolation(self):
  for locale,term,kind in [("ko","학교","definition"),("ar","كتاب","translation")]:
   self.base(locale,term);self.supplement(locale,term)
   r=bridge.query(term,locale,self.root)
   self.assertEqual(len(r["senses"]),2)
   self.assertNotEqual(r["senses"][0]["source"],r["senses"][1]["source"])
   self.assertEqual(r["senses"][1]["kind"],kind)
   self.assertEqual(bridge.query("unknown fixture",locale,self.root)["senses"],[])
 def test_missing_supplement_preserves_baseline(self):
  self.base("ko","학교");r=bridge.query("학교","ko",self.root)
  self.assertEqual(len(r["senses"]),1);self.assertIn("krdict",r["unavailable"])
 def test_wrong_digest_rejected_without_losing_baseline(self):
  self.base("ar","كتاب");self.supplement("ar","كتاب",False)
  r=bridge.query("كتاب","ar",self.root)
  self.assertEqual(len(r["senses"]),1);self.assertIn("freedict",r["rejected"])
if __name__=="__main__":unittest.main()
