import importlib.util,io,json,pathlib,unittest
p=pathlib.Path(__file__).resolve().parents[1]/"scripts"/"dictionary-v010-kaikki-audit.py"
s=importlib.util.spec_from_file_location("kaikki",p);m=importlib.util.module_from_spec(s);s.loader.exec_module(m)
def stream(rows):return io.BytesIO(b"".join(json.dumps(r,ensure_ascii=False).encode()+b"\n" for r in rows))
class Tests(unittest.TestCase):
 def test_language_and_gloss_not_translation_guess(self):
  row={"lang_code":"en","word":"Focus","pos":"noun","senses":[{"glosses":["焦點","焦點"]},{"glosses":["test"]},{"form_of":[{"word":"focus"}],"glosses":["屈折形式"]}]}
  rows,stats=m.extract(stream([row,row,dict(row,lang_code="de")]))
  self.assertEqual(len(rows),1);self.assertEqual(rows[0]["term"],"focus");self.assertEqual(len(rows[0]["senses"]),1);self.assertEqual(rows[0]["senses"][0]["sourceWord"],"Focus");self.assertEqual(stats["referenceOnlySenses"],2)
 def test_exact_union(self):
  r=lambda *terms:[{"term":t} for t in terms]
  d=m.compare(r("a","b","c"),r("b","d"),r("d","e"),r("a","f"))
  self.assertEqual(d["unionWithoutECDICT"],5);self.assertEqual(d["unionWithECDICTResearchOnly"],6);self.assertEqual(d["kaikkiNewVsEditorialFreeDict"],2)
 def test_bad_json_fails(self):
  with self.assertRaises(json.JSONDecodeError):m.extract(io.BytesIO(b"bad\n"))
if __name__=="__main__":unittest.main()
