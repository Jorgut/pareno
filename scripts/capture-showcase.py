#!/usr/bin/env python3
"""Record actual standalone browser interaction states as looping GIFs."""
import json, os, shutil, sys
from pathlib import Path
from PIL import Image
from playwright.sync_api import sync_playwright
from io import BytesIO
ROOT=Path(__file__).resolve().parents[1]
OUT=ROOT/'assets/demos'
OUT.mkdir(parents=True,exist_ok=True)
report=[]
with sync_playwright() as p:
    browser=p.chromium.launch(executable_path=os.environ.get('CHROME_BIN') or shutil.which('google-chrome') or shutil.which('chromium'),headless=True,args=['--no-sandbox'])
    page=browser.new_page(viewport={'width':1100,'height':800},device_scale_factor=1,color_scheme='dark')
    errors=[]
    page.on('pageerror',lambda e:errors.append(str(e)))
    url=(ROOT/'examples/interactive-showcase/index.html').as_uri()
    page.goto(url)
    page.evaluate('document.fonts.ready')
    assert page.locator('header img').evaluate('(e)=>e.complete && e.naturalWidth>0')
    assert page.locator('#nav button').count()==6
    frames=[]; durations=[]
    def snap(ms=1200):
        page.wait_for_timeout(100)
        assert page.evaluate('document.documentElement.scrollWidth <= innerWidth')
        assert page.evaluate('document.documentElement.scrollHeight <= innerHeight'), 'desktop content exceeds recording viewport'
        im=Image.open(BytesIO(page.screenshot())).convert('RGB')
        frames.append(im);durations.append(ms)
    def click(selector):
        page.locator(selector).click()
    def choose(value):
        click('[data-value="'+value+'"]')
    def begin(module):
        frames.clear();durations.clear()
        if page.locator('#dictionary').is_visible(): click('#close-dict')
        click('[data-module="'+module+'"]')
    def save(name):
        # Shared 96-color palette and optimized changed rectangles preserve text at modest size.
        thumb=Image.new('RGB',(550,400*len(frames)))
        for i,frame in enumerate(frames):thumb.paste(frame.resize((550,400)),(0,i*400))
        palette=thumb.quantize(colors=96)
        indexed=[f.quantize(palette=palette,dither=Image.Dither.NONE) for f in frames]
        path=OUT/(name+'.gif')
        indexed[0].save(path,save_all=True,append_images=indexed[1:],duration=durations,loop=0,optimize=True,disposal=1)
        with Image.open(path) as check:
            assert check.n_frames>=2 and check.info.get('loop')==0
            assert check.size==(1100,800)
            n=check.n_frames
        assert path.stat().st_size<1_500_000, f'{name} exceeds size budget'
        report.append(dict(file=path.name,frames=n,bytes=path.stat().st_size,seconds=sum(durations)/1000,width=1100,height=800))
    begin('correction');snap(1600);click('#review');assert 'How can we improve' in page.locator('.correction').inner_text();snap(3900);click('#review');snap(900);save('intelligent-correction')
    begin('vocabulary');choose('Light');assert page.locator('ruby').count()==1;snap(2200);choose('Adaptive');assert page.locator('ruby').count()==3;snap(2400);choose('Intensive');assert page.locator('ruby').count()==4;snap(2600);save('adaptive-vocabulary')
    begin('cefr')
    for v in ['A1','A2','B1','B2','C1','C2']:
        choose(v);assert page.locator('#panel .metric').first.inner_text()==v;assert page.locator('#panel .reading').count()==1;snap(2000)
    save('cefr-reading')
    begin('dictionary');snap(2000);click('[data-gloss="evaluate"]');assert page.locator('#dictionary').is_visible();assert page.locator('#dict-title').inner_text()=='evaluate';snap(3600);click('#known');assert page.locator('[data-word="evaluate"]').count()==0;snap(2100);click('#open-evaluate');click('#unfamiliar');assert page.locator('[data-word="evaluate"]').count()==1;snap(1300);save('word-wise-dictionary')
    begin('density')
    for v in ['A1','A2','B1','B2','C1','C2']:
        choose(v);assert page.locator('.barrow.active').inner_text().startswith(v);snap(1200)
    save('assistance-density')
    begin('profile');snap(2600);page.locator('#manual-level').select_option('A2');assert 'Effective assistance: A2' in page.locator('#panel').inner_text();snap(2500);page.locator('#manual-level').select_option('');snap(1600);save('language-profile')
    page.set_viewport_size({'width':390,'height':844})
    for module in ['correction','vocabulary','cefr','dictionary','density','profile']:
        begin(module)
        assert page.evaluate('document.documentElement.scrollWidth <= innerWidth'),module+' mobile overflow'
    assert not errors,errors
    browser.close()
(OUT/'capture-report.json').write_text(json.dumps({'method':'Actual Chromium browser states, deterministic sample interactions; no native-client or audible playback claim','viewport':[1100,800],'narrowViewportChecked':390,'source':'examples/interactive-showcase/index.html','animations':report,'totalBytes':sum(x['bytes'] for x in report)},indent=2)+'\n')
print(json.dumps(report,indent=2))
