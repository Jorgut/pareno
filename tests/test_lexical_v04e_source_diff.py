import importlib.util,pathlib,unittest
p=pathlib.Path(__file__).resolve().parents[1]/"scripts"/"lexical-v04e-source-diff.py"
spec=importlib.util.spec_from_file_location("d",p);d=importlib.util.module_from_spec(spec);spec.loader.exec_module(d)
class SourceDiffTest(unittest.TestCase):
 def test_partitions_and_changed_definition(self):
  base={"forms":["bank"],"definitions":["fixture"],"pos":"n","lemmaPOS":"n","synset":"s1","ili":"i1"}
  old={"same":base,"changed":base,"removed":base}
  new={"same":base,"changed":dict(base,definitions=["changed fixture"]),"added":base}
  rows,fields=d.compare(old,new)
  self.assertEqual(rows["exactUnchanged"],["same"])
  self.assertEqual(rows["changedSameID"],[{"id":"changed","fields":["definitions"]}])
  self.assertEqual(rows["removedIDs"],["removed"]);self.assertEqual(rows["addedIDs"],["added"]);self.assertEqual(fields,{"definitions":1})
 def test_different_id_never_inherits(self):
  row={"definitions":["same fixture"]}
  rows,_=d.compare({"old":row},{"new":row})
  self.assertFalse(rows["exactUnchanged"])
 def test_forms_and_concept_change(self):
  rows,fields=d.compare({"a":{"forms":["x"],"synset":"old"}},{"a":{"forms":["x","y"],"synset":"new"}})
  self.assertFalse(rows["exactUnchanged"]);self.assertEqual(fields,{"forms":1,"synset":1})
if __name__=="__main__":unittest.main()
