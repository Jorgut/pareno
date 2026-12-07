"""Optional offline E5 research ranking. Similarity is not a calibrated probability."""
import hashlib,os,pathlib,threading,math
from functools import lru_cache
MODEL="intfloat/multilingual-e5-small"
REVISION="fd1525a9fd15316a2d503bf26ab031a61d056e98"
WEIGHTS="1a55775f53449dac10a2bcbc312469fac40b96d53198c407081a831f81c98477"
FILES=["config.json","model.safetensors","sentencepiece.bpe.model","tokenizer.json","tokenizer_config.json","special_tokens_map.json"]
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
 for name in FILES:
  if not (path/name).is_file():raise ValueError("Incomplete local model")
 with (path/"model.safetensors").open("rb") as f:
  if hashlib.file_digest(f,"sha256").hexdigest()!=WEIGHTS:raise ValueError("Model weights mismatch")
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
