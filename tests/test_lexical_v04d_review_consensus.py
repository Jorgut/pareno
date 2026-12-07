import copy,importlib.util,pathlib,unittest
p=pathlib.Path(__file__).resolve().parents[1]/"scripts"/"lexical-v04d-review-consensus.py"
spec=importlib.util.spec_from_file_location("consensus",p);c=importlib.util.module_from_spec(spec);spec.loader.exec_module(c)
class ConsensusTest(unittest.TestCase):
 def setUp(self):
  self.key=["fixture","1","digest","sense"]
  self.packet={"records":[{"id":"a","group":"g","locale":"en","term":"bank","context":"A test context.","candidates":[{"key":self.key}],"truncated":False}]}
 def reviewer(self,name,target="sense"):
  return {"packetSHA256":c.digest(self.packet),"reviewerRef":name,"reviewDate":"2026-12-07","decisions":[{"id":"a","target":target,"expected":[self.key] if target=="sense" else []}]}
 def test_agreement(self):
  gold,audit=c.consensus(self.packet,self.reviewer("A"),self.reviewer("B"));self.assertEqual(gold[0]["expected"],[self.key]);self.assertEqual(audit["agreed"],1);self.assertFalse(audit["releaseApproved"])
 def test_disagreement_excluded(self):
  gold,audit=c.consensus(self.packet,self.reviewer("A"),self.reviewer("B","abstain"));self.assertEqual(gold,[]);self.assertEqual(len(audit["excludedOrDisputed"]),1)
 def test_incomplete_excluded(self):
  self.packet["records"][0]["inventoryIncomplete"]=True
  gold,_=c.consensus(self.packet,self.reviewer("A"),self.reviewer("B"));self.assertEqual(gold,[])
 def test_reviewer_identity_and_packet_checks(self):
  with self.assertRaises(ValueError):c.consensus(self.packet,self.reviewer("A"),self.reviewer(" a "))
  a=self.reviewer("A");a["packetSHA256"]="wrong"
  with self.assertRaises(ValueError):c.consensus(self.packet,a,self.reviewer("B"))
 def test_unknown_gold_rejected(self):
  a=self.reviewer("A");a["decisions"][0]["expected"]=[["fixture","1","digest","invented"]]
  with self.assertRaises(ValueError):c.consensus(self.packet,a,self.reviewer("B"))
if __name__=="__main__":unittest.main()
