import importlib.util,pathlib,unittest
p=pathlib.Path(__file__).resolve().parents[1]/"scripts/dictionary-v011-krdict-grade-audit.py"
s=importlib.util.spec_from_file_location("grades",p);m=importlib.util.module_from_spec(s);s.loader.exec_module(m)
def e(id,word,grade):
 return f'<LexicalEntry val="{id}"><feat att="partOfSpeech" val="명사"/><Lemma><feat att="writtenForm" val="{word}"/></Lemma><feat att="vocabularyLevel" val="{grade}"/><Sense><Equivalent><feat att="language" val="중국어"/><feat att="lemma" val="学校"/></Equivalent></Sense></LexicalEntry>'
class Test(unittest.TestCase):
 def test_native_bands_and_conflict(self):
  raw=("<LexicalResource>"+e(1,"학교","초급")+e(2,"학교","고급")+e(3,"말","중급")+e(4,"없음","없음")+"</LexicalResource>").encode()
  rows,bad=m.entries(raw);self.assertEqual(bad,0);result,stats,zh=m.extract(rows)
  self.assertEqual([r["band"] for r in result],["beginner","advanced","intermediate"]);self.assertEqual(stats["ungraded"],1);self.assertEqual(m.build_report(result)["conflictingHeadwords"],1);self.assertEqual(m.build_report(result)["consistentHeadwords"],1);self.assertEqual(len(zh),3)
 def test_entity_refused(self):
  with self.assertRaises(ValueError):m.entries(b'<!DOCTYPE root [<!ENTITY x "bad">]><root/>')
if __name__=="__main__":unittest.main()
