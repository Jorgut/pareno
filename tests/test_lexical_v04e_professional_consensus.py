import copy,importlib.util,pathlib,unittest
p=pathlib.Path(__file__).resolve().parents[1]/"scripts"/"lexical-v04e-professional-consensus.py"
s=importlib.util.spec_from_file_location("c",p);c=importlib.util.module_from_spec(s);s.loader.exec_module(c)
class TestConsensus(unittest.TestCase):
 def setUp(self):
  self.packet={"records":[{"candidateId":"fixture:1","term":"fixture","locale":"en","sourceEvidence":{"url":"fixture"}}]}
 def review(self,name):
  return {"packetSHA256":c.digest(self.packet),"reviewerRef":name,"reviewDate":"2026-12-08","expertise":"fixture","decisions":[{"candidateId":"fixture:1","status":"accept","domain":"hci-ux","definition":"Fixture definition","glossZhHans":"测试"}]}
 def test_agreement_is_not_distribution(self):
  rows,audit=c.consensus(self.packet,self.review("a"),self.review("b"))
  self.assertEqual(len(rows),1);self.assertIsNone(rows[0]["grade"]);self.assertFalse(rows[0]["distributionApproved"]);self.assertFalse(audit["distributionApproved"])
 def test_disagreement(self):
  b=self.review("b");b["decisions"][0]["glossZhHans"]="不同"
  rows,audit=c.consensus(self.packet,self.review("a"),b)
  self.assertEqual(rows,[]);self.assertEqual(audit["excluded"][0]["reason"],"disagreement")
 def test_same_reviewer(self):
  with self.assertRaises(ValueError):c.consensus(self.packet,self.review("a"),self.review(" A "))
 def test_hash_and_completeness(self):
  for key,value in [("packetSHA256","wrong"),("decisions",[])]:
   b=self.review("b");b[key]=value
   with self.assertRaises(ValueError):c.consensus(self.packet,self.review("a"),b)
 def test_invalid_grade_and_missing_definition(self):
  b=self.review("b");b["decisions"][0]["definition"]=""
  with self.assertRaises(ValueError):c.consensus(self.packet,self.review("a"),b)
 def test_attested_name_choice_and_disagreement(self):
  candidate=self.packet["records"][0];del candidate["term"];candidate["termOptions"]=["one","two"]
  a,b=self.review("a"),self.review("b")
  a["decisions"][0]["term"]=b["decisions"][0]["term"]="one"
  rows,_=c.consensus(self.packet,a,b);self.assertEqual(rows[0]["term"],"one")
  b["decisions"][0]["term"]="two"
  rows,audit=c.consensus(self.packet,a,b);self.assertEqual(rows,[]);self.assertEqual(audit["excluded"][0]["reason"],"disagreement")
  b["decisions"][0]["term"]="invented"
  with self.assertRaises(ValueError):c.consensus(self.packet,a,b)
if __name__=="__main__":unittest.main()
