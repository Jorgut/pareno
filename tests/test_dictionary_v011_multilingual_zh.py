import io, importlib.util, json, pathlib, unittest
p=pathlib.Path(__file__).resolve().parents[1]/"scripts/dictionary-v011-multilingual-zh.py"
s=importlib.util.spec_from_file_location("multilingual",p);m=importlib.util.module_from_spec(s);s.loader.exec_module(m)
def stream(rows):return io.BytesIO(b"".join(json.dumps(r,ensure_ascii=False).encode()+b"\n" for r in rows))
def entry(locale,word,senses,pos="noun"):return {"lang_code":locale,"word":word,"pos":pos,"senses":senses}
class Extract(unittest.TestCase):
 def test_pair_isolation_and_script(self):
  rows=[entry(l,t,[{"glosses":["阅读","reading","阅读"]}]) for l,t in zip(m.LOCALES,["読む","읽다","читать","leer"])]
  rows+= [entry("en","read",[{"glosses":["阅读"]}]),entry("ru","leer",[{"glosses":["阅读"]}])]
  result,_=m.extract(stream(rows))
  for l,t in zip(m.LOCALES,["読む","읽다","читать","leer"]):
   entries,forms,stats=result[l];self.assertEqual([e["term"] for e in entries],[t]);self.assertEqual(entries[0]["senses"][0]["glosses"],["阅读"]);self.assertEqual(stats["headwordSenseLinks"],1)
 def test_reference_is_not_definition(self):
  rows=[entry("es","leyendo",[{"glosses":["阅读"],"tags":["form-of"],"form_of":[{"word":"leer"},{"word":"leer"}]}]),entry("es","leer",[{"glosses":["阅读"]}]),entry("es","lectura",[{"glosses":["阅读"],"alt_of":[{"word":"leer"}]}])]
  result,_=m.extract(stream(rows));entries,forms,stats=result["es"]
  self.assertEqual([e["term"] for e in entries],["leer"]);self.assertEqual(forms,[{"surface":"leyendo","lemmas":["leer"]}]);self.assertEqual(stats["referenceOnlySenses"],2)
 def test_exact_case_nfc_and_determinism(self):
  rows=[entry("es","cafe\u0301",[{"glosses":["咖啡"]}]),entry("es","café",[{"glosses":["咖啡"]}]),entry("es","Café",[{"glosses":["咖啡"]}])]
  first,_=m.extract(stream(rows));second,_=m.extract(stream(list(reversed(rows))))
  self.assertEqual(first,second);self.assertEqual([e["term"] for e in first["es"][0]],["Café","café"])
 def test_unknown_and_no_gloss_remain_unknown(self):
  result,_=m.extract(stream([entry("ja","日本",[{"glosses":["Japan"],"tags":["no-gloss"]}]),entry("ko","읽기",[{"glosses":["reading"]}])]))
  self.assertEqual(result["ja"][0],[]);self.assertEqual(result["ko"][0],[])
if __name__=="__main__":unittest.main()
