import importlib.util,json,pathlib,sys,tempfile,unittest
scripts=pathlib.Path(__file__).resolve().parents[1]/"scripts";sys.path.insert(0,str(scripts))
spec=importlib.util.spec_from_file_location("packs",scripts/"lexical-v04d-language-packs.py");p=importlib.util.module_from_spec(spec);spec.loader.exec_module(p)
class Bridge:
 PINNED={"jmdict":("f"*64,)}
 def query(self,term,locale,root):
  return {"senses":[{"source":"jmdict","version":"fixture","license":"fixture","attribution":"fixture","id":term,"definitions":["fixture "+term]}]}
class PackTest(unittest.TestCase):
 def test_deterministic_repeated_export_and_report(self):
  with tempfile.TemporaryDirectory() as d:
   root=pathlib.Path(d);terms=" ".join("term"+str(i) for i in range(12))
   a=p.export("ja",terms,root,Bridge());raw=(root/"ja-starter-v1.json").read_bytes()
   b=p.export("ja",terms,root,Bridge())
   self.assertEqual(a,b);self.assertEqual(raw,(root/"ja-starter-v1.json").read_bytes())
   self.assertEqual(a["terms"],12);self.assertEqual(a["senses"],12);self.assertEqual(a["sourceArchiveSHA256"],"f"*64)
   self.assertEqual(len(json.loads(raw)),12)
 def test_missing_source_fails_closed(self):
  class Empty(Bridge):
   def query(self,*args):return {"senses":[]}
  with tempfile.TemporaryDirectory() as d:
   with self.assertRaises(ValueError):p.export("ja","a b c",pathlib.Path(d),Empty())
 def test_source_ids_conflict_fails(self):
  class Conflict(Bridge):
   def query(self,*args):
    s=super().query(*args);s["senses"][0]["id"]="same";return s
  with tempfile.TemporaryDirectory() as d:
   with self.assertRaisesRegex(ValueError,"Conflicting"):p.export("ja","a b",pathlib.Path(d),Conflict())
if __name__=="__main__":unittest.main()
