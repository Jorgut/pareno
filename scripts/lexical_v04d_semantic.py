"""Optional offline E5 research ranking. Similarity is not a calibrated probability."""
import hashlib,os,pathlib,threading,math
from functools import lru_cache
MODEL="intfloat/multilingual-e5-small"
REVISION="fd1525a9fd15316a2d503bf26ab031a61d056e98"
WEIGHTS="1a55775f53449dac10a2bcbc312469fac40b96d53198c407081a831f81c98477"
PINS={"config.json":"69137736cab8b8903a07fe8afaafdda25aac55415a12a55d1bffa9f581abf959","model.safetensors":WEIGHTS,"sentencepiece.bpe.model":"cfc8146abe2a0488e9e2a0c56de7952f7c11ab059eca145a0a727afce0db2865","tokenizer.json":"0b44a9d7b51c3c62626640cda0e2c2f70fdacdc25bbbd68038369d14ebdf4c39","tokenizer_config.json":"a1d6bc8734a6f635dc158508bef000f8e2e5a759c7d92f984b2c86e5ff53425b","special_tokens_map.json":"d05497f1da52c5e09554c0cd874037a083e1dc1b9cfd48034d1c717f1afc07a7"}
FILES=list(PINS)
LOCK=threading.RLock()
def acquire():
 from huggingface_hub import snapshot_download
 path=pathlib.Path(snapshot_download(repo_id=MODEL,revision=REVISION,allow_patterns=FILES))
 verify(path)
 print("Pinned E5 snapshot verified:",path)
 print("E5 file SHA256:",{name: file_digest(path/name) for name in FILES})
 return path
def file_digest(path):
 with path.open("rb") as f:return hashlib.file_digest(f,"sha256").hexdigest()
def verify(path):
 for name,digest in PINS.items():
  if not (path/name).is_file():raise ValueError("Incomplete local model")
  if file_digest(path/name)!=digest:raise ValueError("Pinned model file mismatch: "+name)
@lru_cache(maxsize=1)
def load():
 value=os.environ.get("PARENO_E5_DIR","")
 if not value:raise ValueError("Explicit local E5 directory required")
 path=pathlib.Path(value);verify(path)
 from transformers import AutoTokenizer,AutoModel
 tokenizer=AutoTokenizer.from_pretrained(path,local_files_only=True,trust_remote_code=False)
 model=AutoModel.from_pretrained(path,local_files_only=True,trust_remote_code=False,use_safetensors=True)
 model.eval()
 return tokenizer,model
def rank(term,context,senses):
 if not isinstance(term,str) or not isinstance(context,str) or not context.strip() or len(context)>2000 or not isinstance(senses,list) or len(senses)>100:raise ValueError("Invalid semantic ranking input")
 if len(senses)<2:return {"order":list(range(len(senses))),"scores":[],"status":"insufficient candidates","probability":None}
 passages=[]
 for s in senses:
  defs=s.get("definitions",[])
  if not isinstance(defs,list) or not defs or not all(isinstance(d,str) and d.strip() for d in defs):raise ValueError("Invalid candidate")
  passages.append("passage: "+str(s.get("term",term))+" — "+" / ".join(defs)[:2000])
 import torch
 with LOCK,torch.inference_mode():
  tokenizer,model=load()
  def encode(batch):
   inputs=tokenizer(batch,max_length=512,padding=True,truncation=True,return_tensors="pt")
   hidden=model(**inputs).last_hidden_state
   mask=inputs["attention_mask"].unsqueeze(-1).to(hidden.dtype)
   pooled=(hidden*mask).sum(1)/mask.sum(1).clamp(min=1)
   return torch.nn.functional.normalize(pooled,p=2,dim=1)
  q=encode(["query: "+term+" — "+context])
  scores=[]
  for i in range(0,len(passages),16):scores.extend((encode(passages[i:i+16])@q.T).flatten().tolist())
 if not all(math.isfinite(s) for s in scores):raise ValueError("Invalid similarity")
 order=sorted(range(len(scores)),key=lambda i:(-scores[i],i))
 return {"order":order,"scores":scores,"status":"experimental similarity ordering","probability":None,"model":MODEL,"revision":REVISION,"weightDigest":WEIGHTS}
if __name__=="__main__":acquire()
