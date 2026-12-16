import importlib.util, pathlib, unittest
p=pathlib.Path(__file__).resolve().parents[1]/"scripts"/"dictionary-v010-freedict-audit.py"
spec=importlib.util.spec_from_file_location("audit",p);m=importlib.util.module_from_spec(spec);spec.loader.exec_module(m)
def tei(body):
 return ('<TEI xmlns="http://www.tei-c.org/ns/1.0"><teiHeader><fileDesc><publicationStmt><availability><p>Fixture rights</p></availability></publicationStmt></fileDesc></teiHeader><text><body>'+body+'</body></text></TEI>').encode()
class AuditTests(unittest.TestCase):
 def test_only_translation_equivalents_and_deduplication(self):
  e='<entry><form><orth>Focus</orth></form><sense><cit type="trans"><quote>专注</quote></cit><cit type="example"><quote>例句</quote></cit></sense></entry>'
  rows,stats=m.parse_tei(tei(e+e))
  self.assertEqual(rows,[{"term":"focus","translations":["专注"]}]);self.assertEqual(stats["teiEntries"],2);self.assertEqual(stats["translationLinks"],1)
 def test_no_han_not_padded(self):
  rows,stats=m.parse_tei(tei('<entry><form><orth>run</orth></form><sense><cit type="trans"><quote>run</quote></cit></sense></entry>'))
  self.assertEqual(rows,[]);self.assertEqual(stats["noHanTranslationEntries"],1)
 def test_reject_entity_definition_and_bad_digest(self):
  with self.assertRaises(ValueError):m.parse_tei(b'<!DOCTYPE TEI [<!ENTITY x "test">]><TEI/>')
  with self.assertRaises(ValueError):m.archive_tei(b'bad',{"archiveBytes":3,"archiveSHA512":"0"*128})
if __name__=="__main__":unittest.main()
