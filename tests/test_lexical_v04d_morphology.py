import pathlib,sys,tempfile,unittest
sys.path.insert(0,str(pathlib.Path(__file__).resolve().parents[1]/"scripts"))
from lexical_v04d_morphology import arabic_lookup_form,candidates,expand
class MorphologyTest(unittest.TestCase):
 def test_arabic_marks_not_letters(self):
  self.assertEqual(arabic_lookup_form("كِتَاب"),"كتاب")
  self.assertEqual(arabic_lookup_form("أَكْل"),"أكل")
  self.assertEqual(arabic_lookup_form("آمَنَ"),"آمن")
  self.assertEqual(arabic_lookup_form("عَلَى"),"على")
 def test_explicit_relations_are_one_hop(self):
  calls=[]
  def provider(form,locale,root):
   calls.append(form)
   return [{"target":"학교","kind":"form_of","pos":"noun"}] if form=="학교가" else []
  result=candidates("학교가","ko",pathlib.Path("."),provider)
  self.assertEqual(calls,["학교가"])
  self.assertEqual(result[0]["form"],"학교")
  self.assertEqual(result[0]["confidence"],"candidate-only")
 def test_exact_preserved_and_source_specific_deduplication(self):
  def exact(term,locale,root):
   def row(source,id):return {"source":source,"version":"fixture","digest":"fixture","id":id}
   return {"senses":[row("a","same")] if term=="كِتَاب" else [row("a","same"),row("b","same")],"grades":[]}
  result=expand("كِتَاب","ar",pathlib.Path("."),exact,lambda *args:[])
  self.assertEqual(result["queryTerm"],"كِتَاب")
  self.assertEqual(len(result["senses"]),2)
  self.assertEqual(result["senses"][0]["match"]["method"],"exact")
  self.assertEqual(result["senses"][1]["match"]["form"],"كتاب")
 def test_no_guessed_korean_stems(self):
  self.assertEqual(candidates("먹었습니다","ko",pathlib.Path("."),lambda *args:[]),[])
if __name__=="__main__":unittest.main()
