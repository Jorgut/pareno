"""Explicit CI-only downloads. Do not extract arbitrary archive paths or publish raw data."""
import pathlib, urllib.request, tarfile, gzip, zipfile, hashlib, json, shutil
root=pathlib.Path("artifacts/multilingual-engine/data"); root.mkdir(parents=True, exist_ok=True)
def download(url,path,limit):
    with urllib.request.urlopen(urllib.request.Request(url,headers={"User-Agent":"PARENO-Research/0.4b"}),timeout=90) as r, path.open("wb") as f:
        total=0
        while chunk:=r.read(1024*1024):
            total+=len(chunk)
            if total>limit: raise ValueError("download limit")
            f.write(chunk)
    print("DOWNLOAD",url,path.stat().st_size,hashlib.sha256(path.read_bytes()).hexdigest(),flush=True)
codes="eng_Latn spa_Latn fra_Latn deu_Latn rus_Cyrl jpn_Jpan kor_Hang arb_Arab heb_Hebr zho_Hans zho_Hant ukr_Cyrl pes_Arab por_Latn".split()
archive=root/"flores.tar.gz"
download("https://dl.fbaipublicfiles.com/nllb/flores200_dataset.tar.gz",archive,60_000_000)
with tarfile.open(archive) as t:
    for code in codes:
        filename=code+".devtest"; matches=[m for m in t.getmembers() if m.name.endswith("/devtest/"+filename) and m.isfile()]
        if len(matches)!=1 or matches[0].size>2_000_000: raise ValueError("missing or oversized corpus "+code)
        (root/filename).write_bytes(t.extractfile(matches[0]).read())
try:
    p=root/"cedict.gz"; download("https://www.mdbg.net/chinese/export/cedict/cedict_1_0_ts_utf-8_mdbg.txt.gz",p,20_000_000)
    with gzip.open(p) as f:
        b=f.read(45_000_001)
        if len(b)>45_000_000: raise ValueError("expanded limit")
        (root/"cedict.txt").write_bytes(b)
except Exception as e: print("CEDICT_BLOCKED",str(e),flush=True)
try:
    p=root/"jmdict.zip"; version="3.6.2+20261201004531"
    download("https://github.com/scriptin/jmdict-simplified/releases/download/"+version.replace("+","%2B")+"/jmdict-eng-"+version+".json.zip",p,40_000_000)
    with zipfile.ZipFile(p) as z:
        m=[i for i in z.infolist() if i.filename.endswith(".json") and not i.is_dir()]
        if len(m)!=1 or m[0].file_size>150_000_000: raise ValueError("unexpected JMdict archive")
        (root/"jmdict.json").write_bytes(z.read(m[0]))
except Exception as e: print("JMDICT_BLOCKED",str(e),flush=True)
