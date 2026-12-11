"""Deterministic local-only starter language packs. No corpus payload in Git or CI artifacts."""
import argparse,hashlib,importlib.util,json,pathlib,sqlite3,unicodedata,urllib.request,gzip
ROOT=pathlib.Path("artifacts/lexical-v04d")
STANDARD={"zh-Hans":"电脑 学习 设计 建筑 空间 语言 工作 阅读 写作 时间 书 朋友 学校 城市 房子 水 食物 问题 计划 项目 产品 市场 研究 系统 数据 服务 价格 会议 文章 反馈","zh-Hant":"電腦 學習 設計 建築 空間 語言 工作 閱讀 寫作 時間 書 朋友 學校 城市 房子 水 食物 問題 計劃 項目 產品 市場 研究 系統 數據 服務 價格 會議 文章 反饋","ja":"日本 学校 本 友達 時間 水 食事 家 都市 建築 設計 空間 言語 学習 仕事 読書 文章 問題 計画 研究 製品 市場 価格 会議 情報 技術 電話 電車 旅行 教育"}
CORPUS={"es":"casa libro escuela amigo agua comida ciudad tiempo trabajo lenguaje diseño arquitectura espacio estudio lectura escritura proyecto producto mercado precio reunión información investigación sistema datos servicio problema pregunta plan viaje","fr":"maison livre école ami eau nourriture ville temps travail langue dessin architecture espace étude lecture écriture projet produit marché prix réunion information recherche système données service problème question plan voyage","de":"Haus Buch Schule Freund Wasser Essen Stadt Zeit Arbeit Sprache Entwurf Architektur Raum Studium Lesen Schreiben Projekt Produkt Markt Preis Sitzung Information Forschung System Daten Dienst Problem Frage Plan Reise","ru":"дом книга школа друг вода еда город время работа язык дизайн архитектура пространство учёба чтение письмо проект продукт рынок цена встреча информация исследование система данные услуга проблема вопрос план путешествие","ko":"학교 책 친구 물 음식 도시 시간 일 언어 디자인 건축 공간 공부 독서 글쓰기 프로젝트 제품 시장 가격 회의 정보 연구 시스템 데이터 서비스 문제 질문 계획 여행 집","ar":"كتاب مدرسة صديق ماء طعام مدينة وقت عمل لغة تصميم عمارة مساحة دراسة قراءة كتابة مشروع منتج سوق سعر اجتماع معلومات بحث نظام بيانات خدمة مشكلة سؤال خطة سفر بيت","he":"ספר בית ספר חבר מים אוכל עיר זמן עבודה שפה עיצוב אדריכלות מרחב לימוד קריאה כתיבה פרויקט מוצר שוק מחיר פגישה מידע מחקר מערכת נתונים שירות בעיה שאלה תוכנית נסיעה"}
SPECS={"zh-Hans":("cedict","CC-BY-SA-4.0"),"zh-Hant":("cedict","CC-BY-SA-4.0"),"ja":("jmdict","CC-BY-SA-4.0 / EDRDG conditions")}
ARCHIVE="5ff2c072f8099f2d2ce484bd6957bf179f046d2ad37bc36555edf8bb84cb5291"
def get_bridge():
 spec=importlib.util.spec_from_file_location("bridge",pathlib.Path(__file__).with_name("lexical-v04d-local-bridge.py"))
 m=importlib.util.module_from_spec(spec);spec.loader.exec_module(m);return m
# Independent historical candidate. Never change the original CC-CEDICT baseline.
CEDICT_CANDIDATE_SHA="00e6c188df0056c42c0448386d0b4f532aa805d9fdd87aef139f72b421ace2f4"
CEDICT_CANDIDATE_URL="https://github.com/oxalis-ink/cc-cedict/releases/download/1.0%2B20261007032622/cedict_1_0_ts_utf-8_mdbg.txt.gz"
def chinese_candidate(root):
 path=root/"cedict-offline-candidate.gz"
 if not path.is_file():
  with urllib.request.urlopen(CEDICT_CANDIDATE_URL,timeout=120) as r:
   raw=r.read(40000001)
  if len(raw)>40000000 or hashlib.sha256(raw).hexdigest()!=CEDICT_CANDIDATE_SHA:raise ValueError("Candidate archive digest mismatch")
  path.write_bytes(raw)
 if hashlib.sha256(path.read_bytes()).hexdigest()!=CEDICT_CANDIDATE_SHA:raise ValueError("Candidate archive digest mismatch")
 with gzip.open(path,"rb") as f:raw=f.read(250000001)
 if len(raw)>250000000:raise ValueError("Expanded size limit")
 spec=importlib.util.spec_from_file_location("data",pathlib.Path(__file__).with_name("lexical-v04d-data.py"))
 d=importlib.util.module_from_spec(spec);spec.loader.exec_module(d)
 index={}
 selected={locale:set(terms.split()) for locale,terms in STANDARD.items() if locale.startswith("zh-")}
 for locale,ident,forms,defs,reading in d.chinese(raw):
  for form in forms:
   if form in selected[locale]:
    index.setdefault((locale,form),[]).append({"source":"cedict","version":"1.0+20261007032622","license":"CC-BY-SA-4.0","attribution":"CC-CEDICT editors and contributors / MDBG; unmodified historical archive mirrored by oxalis-ink","id":ident,"definitions":defs,"reading":reading})
 class Candidate:
  PINNED={"cedict":(CEDICT_CANDIDATE_SHA,)}
  def query(self,term,locale,root):return {"senses":index.get((locale,term),[])}
 return Candidate()
def export(locale,terms,root=ROOT,bridge=None):
 b=bridge or get_bridge();rows={};missing=[];provenance=set();truncated=[]
 for term in sorted(set(unicodedata.normalize("NFC",x) for x in terms.split())):
  data=b.query(term,locale,root)
  source=SPECS.get(locale,("wiktionary-research",None))[0]
  if data.get("sensesTruncated"):truncated.append(term)
  found=[s for s in data["senses"] if s["source"]==source]
  if not found:missing.append(term);continue
  for s in found:
   provenance.add((s["source"],s["version"],s["license"],s["attribution"]))
   entry=rows.setdefault(s["id"],{"id":s["id"],"forms":[],"definitions":s["definitions"]})
   if entry["definitions"]!=s["definitions"]:raise ValueError("Conflicting source sense ID")
   if s.get("reading"):entry["reading"]=s["reading"]
   entry["forms"].append(term)
 if len(rows)<10 or len(provenance)!=1 or len(missing)>len(set(terms.split()))//4:raise ValueError("Starter coverage or provenance invalid: "+locale)
 source,version,license,attribution=next(iter(provenance))
 payload=json.dumps([rows[k] for k in sorted(rows)],ensure_ascii=False,separators=(",",":"),sort_keys=True).encode()
 if len(payload)>2_000_000:raise ValueError("Starter size budget")
 digest=hashlib.sha256(payload).hexdigest();name=f"{locale}-starter-v1"
 manifest={"source":name,"version":"2026-12-07.1","locale":locale,"sha256":digest,"license":license}
 (root/(name+".json")).write_bytes(payload)
 return {"manifest":manifest,"upstreamSource":source,"upstreamVersion":version,"sourceArchiveSHA256":b.PINNED[source][0] if source in b.PINNED else ARCHIVE,"attribution":attribution,"licenseUrl":("https://www.edrdg.org/edrdg/licence.html" if source=="jmdict" else "https://www.mdbg.net/chinese/dictionary?page=cc-cedict" if source=="cedict" else "https://kaikki.org/dictionary/"),"terms":len(set(terms.split()))-len(missing),"requestedTerms":len(set(terms.split())),"missingTerms":missing,"truncatedTerms":truncated,"senses":len(rows),"bytes":len(payload),"scope":"fixed authored exact-form subset; local research only; no frequency, CEFR or coverage claim"}
def main():
 p=argparse.ArgumentParser();p.add_argument("--group",choices=["standard","corpus"],required=True);a=p.parse_args()
 ROOT.mkdir(parents=True,exist_ok=True);spec=STANDARD if a.group=="standard" else CORPUS
 candidate=chinese_candidate(ROOT) if a.group=="standard" else None
 report=[export(locale,terms,bridge=candidate if locale.startswith("zh-") else None) for locale,terms in spec.items()]
 (ROOT/("language-packs-"+a.group+"-aggregate.json")).write_text(json.dumps(report,ensure_ascii=False,indent=2))
 print(json.dumps(report,ensure_ascii=False,indent=2))
if __name__=="__main__":main()
