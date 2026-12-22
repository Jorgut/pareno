import importlib.util,io,json,pathlib,unittest
p=pathlib.Path(__file__).resolve().parents[1]/"scripts"/"dictionary-v010-morphology-audit.py"
s=importlib.util.spec_from_file_location("morph",p);m=importlib.util.module_from_spec(s);s.loader.exec_module(m)
class MorphTests(unittest.TestCase):
 def test_only_explicit_relations_and_ambiguity(self):
  def row(word,*lemmas):return {"lang_code":"en","word":word,"pos":"verb","senses":[{"form_of":[{"word":x} for x in lemmas],"tags":["past"]},{"alt_of":[{"word":"other"}]}]}
  data=[row("went","go"),row("saw","see","saw"),row("axes","ax","axis"),row("made","missing"),row("went","go"),dict(row("ging","go"),lang_code="de")]
  stream=io.BytesIO(b"".join(json.dumps(r).encode()+b"\n" for r in data))
  rows,stats=m.collect(stream,{"go","see","saw","ax","axis"})
  self.assertEqual(stats["distinctSurfaces"],3);self.assertEqual(stats["ambiguousSurfaces"],1);self.assertEqual(stats["uniqueLemmaWithoutExactHeadword"],1);self.assertEqual(stats["targetMissing"],1);self.assertEqual(stats["relationRecords"],4)
  self.assertEqual(next(r for r in rows if r["surface"]=="went")["relations"][0]["lemma"],"go")
 def test_phrase_bounds(self):
  self.assertTrue(m.PHRASE.fullmatch("take into account"))
  self.assertIsNone(m.PHRASE.fullmatch("one two three four five"))
  self.assertIsNone(m.PHRASE.fullmatch("take, account"))
if __name__=="__main__":unittest.main()
