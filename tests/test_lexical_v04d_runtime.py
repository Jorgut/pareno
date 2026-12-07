import importlib.util,json,pathlib,subprocess,sys,tempfile,unittest
scripts=pathlib.Path(__file__).resolve().parents[1]/"scripts";sys.path.insert(0,str(scripts))
def module(name,file):
 spec=importlib.util.spec_from_file_location(name,scripts/file);m=importlib.util.module_from_spec(spec);spec.loader.exec_module(m);return m
runtime=module("runtime","pareno-local-v04d.py")
data=module("data","lexical-v04d-data.py")
corpus=module("corpus","lexical-v04d-corpus.py")
class RuntimeTest(unittest.TestCase):
 def test_profiles(self):
  self.assertEqual(runtime.resources("english"),["oewn","cefr"])
  self.assertEqual(runtime.resources("standard",True,True),["oewn","cefr","cedict","jmdict","kiwi","camel","e5"])
  self.assertIn("corpus",runtime.resources("all"))
 def test_readonly_plan_and_explicit_consent(self):
  cmd=[sys.executable,str(scripts/"pareno-local-v04d.py")]
  r=subprocess.run(cmd+["plan","--profile","all"],capture_output=True,text=True,check=True)
  self.assertEqual(json.loads(r.stdout)["fullCorpusCompressedBytes"],3082476978)
  r=subprocess.run(cmd+["prepare"],capture_output=True,text=True)
  self.assertNotEqual(r.returncode,0);self.assertIn("--allow-download",r.stderr)
 def test_empty_resources(self):
  with tempfile.TemporaryDirectory() as d:
   for name in runtime.PROFILES["all"]:self.assertEqual(runtime.check(name,pathlib.Path(d))["state"],"missing",name)
 def test_local_archives_reject_wrong_bytes(self):
  with tempfile.TemporaryDirectory() as d:
   p=pathlib.Path(d)/"cedict.gz";p.write_bytes(b"wrong")
   with self.assertRaisesRegex(ValueError,"snapshot"):data.download("cedict",p)
   with self.assertRaisesRegex(ValueError,"digest"):corpus.local_archive(p)
   self.assertEqual(p.read_bytes(),b"wrong")
 def test_local_archive_command(self):
  with tempfile.TemporaryDirectory() as d:
   root=pathlib.Path(d);p=root/"oewn.gz";p.touch()
   self.assertEqual(runtime.command("oewn",root)[-2:],["--archive",str(p)])
   self.assertIsNone(runtime.command("e5"))
if __name__=="__main__":unittest.main()
