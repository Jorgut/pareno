"""Synthetic contract tests, not real corpus or accuracy evidence."""
import gzip, hashlib, json, pathlib, sqlite3, subprocess, sys, tempfile, unittest
SCRIPT=pathlib.Path(__file__).resolve().parents[1]/"scripts/lexical-v04d-wiktionary.py"
class ImportTests(unittest.TestCase):
 def setUp(self):
  self.temp=tempfile.TemporaryDirectory();self.addCleanup(self.temp.cleanup)
  self.root=pathlib.Path(self.temp.name);self.src=self.root/"data.jsonl.gz";self.out=self.root/"index.sqlite"
 def write(self,rows):
  with gzip.open(self.src,"wt",encoding="utf-8") as f:
   for row in rows: f.write(json.dumps(row,ensure_ascii=False)+"\n")
  return hashlib.sha256(self.src.read_bytes()).hexdigest()
 def invoke(self,digest,locale="es"):
  return subprocess.run([sys.executable,str(SCRIPT),"--locale",locale,"--input",str(self.src),"--sha256",digest,"--snapshot","synthetic-test","--output",str(self.out)],capture_output=True,text=True)
 def test_identity_ambiguity_and_locale(self):
  row={"lang_code":"es","word":"hablo","pos":"verb","senses":[{"glosses":["fixture one"],"tags":["form-of"],"form_of":[{"word":"hablar"}]},{"glosses":["fixture two"],"tags":[]}]}
  digest=self.write([row,row,{**row,"lang_code":"fr"}])
  result=self.invoke(digest);self.assertEqual(result.returncode,0,result.stderr)
  report=json.loads(result.stdout);self.assertEqual(report["indexedRecords"],2);self.assertEqual(report["uniqueForms"],1)
  with sqlite3.connect(self.out) as db:
   payloads=[json.loads(r[0]) for r in db.execute("SELECT gloss FROM senses")]
   self.assertTrue(any(p[4]==[{"word":"hablar"}] for p in payloads))
   self.assertEqual(dict(db.execute("SELECT key,value FROM metadata"))["locale"],"es")
 def test_digest_and_atomic_failure(self):
  digest=self.write([{"lang_code":"es","word":"x","pos":"noun","senses":[{"glosses":["fixture"]}]}])
  self.assertEqual(self.invoke(digest).returncode,0);before=self.out.read_bytes()
  self.assertNotEqual(self.invoke("0"*64).returncode,0)
  self.assertEqual(self.out.read_bytes(),before)
  self.assertNotEqual(self.invoke(digest,"de").returncode,0)
  self.assertEqual(self.out.read_bytes(),before)
 def test_skip_reason_accounting(self):
  row={"lang_code":"ar","word":"كتاب","pos":"noun","senses":[{"glosses":["book"]},{"form_of":[{"word":"كتب"}]},{"glosses":[]},{"glosses":[""]}]}
  digest=self.write([row,{"lang_code":"ar","word":"","pos":"noun","senses":[]}])
  result=self.invoke(digest,"ar");self.assertEqual(result.returncode,0,result.stderr)
  report=json.loads(result.stdout)
  self.assertEqual(report["indexedRecords"],1)
  self.assertEqual(report["skipped"],4)
  self.assertEqual(report["skipReasons"],{"invalid_gloss":1,"invalid_word_or_pos":1,"missing_gloss_with_relation":1,"missing_gloss_without_relation":1})
  self.assertEqual(sum(report["skipReasons"].values()),report["skipped"])
 def test_relation_only_forms_are_not_definitions(self):
  rows=[{"lang_code":"ar","word":"كتب","pos":"verb","senses":[{"glosses":["fixture definition"]}]},{"lang_code":"ar","word":"كَتَبَ","pos":"verb","senses":[{"form_of":[{"word":"كتب"},{"word":"كتب"},{"word":""}]}]},{"lang_code":"ko","word":"다른","pos":"noun","senses":[{"alt_of":[{"word":"다른말"}]}]}]
  digest=self.write(rows)
  result=self.invoke(digest,"ar");self.assertEqual(result.returncode,0,result.stderr)
  report=json.loads(result.stdout);self.assertEqual(report["indexedRecords"],1)
  self.assertEqual(report["relationRecords"],1);self.assertEqual(report["relationOnlyForms"],1)
  with sqlite3.connect(self.out) as db:
   self.assertEqual(db.execute("SELECT word,pos,kind,target FROM relations").fetchall(),[("كَتَبَ","verb","form_of","كتب")])
   self.assertEqual(db.execute("SELECT word FROM senses").fetchall(),[("كتب",)])
 def test_nfc(self):
  digest=self.write([{"lang_code":"es","word":"cafe\u0301","pos":"noun","senses":[{"glosses":["fixture"]}]}])
  self.assertEqual(self.invoke(digest).returncode,0)
  with sqlite3.connect(self.out) as db: self.assertEqual(db.execute("SELECT word FROM senses").fetchone()[0],"café")
if __name__=="__main__": unittest.main()
