import importlib.util,pathlib,sys,tempfile,unittest
scripts=pathlib.Path(__file__).resolve().parents[1]/"scripts";sys.path.insert(0,str(scripts))
spec=importlib.util.spec_from_file_location("evaluation",scripts/"lexical-v04d-semantic-evaluate.py")
e=importlib.util.module_from_spec(spec);spec.loader.exec_module(e)
class EvaluationTest(unittest.TestCase):
 def gold(self,group="dev",context="A financial institution holds deposits.",expected=None):
  return {"id":group,"group":group,"locale":"en","term":"bank","context":context,"target":"sense","expected":expected or [["fixture","1","digest","finance"]]}
 def test_inventory_byte_lock(self):
  with tempfile.TemporaryDirectory() as d:
   root=pathlib.Path(d);file=root/"oewn.sqlite";file.write_bytes(b"fixture A")
   a=e.inventory_lock(root);self.assertIsNone(a["jmdict.sqlite"])
   file.write_bytes(b"fixture B");self.assertNotEqual(a,e.inventory_lock(root))
   (root/"oewn.sqlite-wal").write_bytes(b"fixture")
   with self.assertRaises(ValueError):e.inventory_lock(root)
 def test_split_leakage(self):
  dev=[self.gold()]
  for val in [[self.gold("dev","other context")],[self.gold("validation"," A FINANCIAL INSTITUTION HOLDS DEPOSITS. " )]]:
   with self.assertRaisesRegex(ValueError,"leakage"):e.ensure_disjoint(dev,val)
  e.ensure_disjoint(dev,[self.gold("other","New context.")])
 def test_invalid_abstain_gold(self):
  row=self.gold();row["target"]="abstain"
  with self.assertRaises(ValueError):e.validate([row])
 def test_baseline_and_semantic_metrics(self):
  rows=[self.gold(),{"id":"neg","group":"neg","locale":"en","term":"bank","context":"Ambiguous use.","target":"abstain","expected":[]}]
  def lookup(*args):
   return {"senses":[{"source":"fixture","version":"1","digest":"digest","id":"river","definitions":["land beside a river"]},{"source":"fixture","version":"1","digest":"digest","id":"finance","definitions":["financial institution holding deposits"]}]}
  def rank(term,ctx,senses):
   return {"order":[1,0],"scores":[.5,.8] if "financial" in ctx else [.8,.8]}
  result=e.evaluate_rows(rows,lookup,rank)
  report=e.summarize(result,.05)
  self.assertEqual(report["accepted"],1);self.assertEqual(report["selectivePrecision"],1);self.assertEqual(report["falseAcceptOnAbstain"],0)
  self.assertFalse(e.gate(report));self.assertIsNone(e.calibrate(result)["en"])
 def test_development_threshold_selection(self):
  pos={"locale":"en","target":"sense","retrieved":True,"baselineAccepted":False,"baselineCorrect":False,"semanticCorrect":True,"margin":.12}
  neg={"locale":"en","target":"abstain","retrieved":False,"baselineAccepted":False,"baselineCorrect":False,"semanticCorrect":False,"margin":.02}
  rows=[pos.copy() for _ in range(30)]+[neg.copy() for _ in range(10)]
  threshold=e.calibrate(rows)["en"];self.assertIsNotNone(threshold);self.assertGreater(threshold,.02)
  self.assertTrue(e.gate(e.summarize(rows,threshold)))
if __name__=="__main__":unittest.main()
