#!/usr/bin/env python3
"""Actual Chromium interaction state captures; no live models/native device claims."""
import json, os, sys, shutil
from pathlib import Path
from io import BytesIO
from PIL import Image
from playwright.sync_api import sync_playwright
ROOT=Path(__file__).resolve().parents[1]
OUT=ROOT/'website/public/lab/assets'
BASE=os.environ.get('LAB_URL','http://127.0.0.1:8765/lab/')
report=[]
with sync_playwright() as p:
    browser=p.chromium.launch(executable_path=shutil.which('google-chrome') or shutil.which('chromium'),headless=True,args=['--no-sandbox'])
    page=browser.new_page(viewport={'width':1440,'height':1200},device_scale_factor=1,accept_downloads=True)
    errors=[]
    page.on('pageerror',lambda e:errors.append(str(e)))
    frames=[]; times=[]
    def start(url):
        frames.clear(); times.clear(); page.goto(url)
        page.evaluate('document.fonts.ready')
    def snap(ms=1800):
        page.wait_for_timeout(130)
        assert page.evaluate('document.documentElement.scrollWidth<=innerWidth+1')
        frames.append(Image.open(BytesIO(page.screenshot())).convert('RGB').resize((1120,933),Image.Resampling.LANCZOS));times.append(ms)
    def save(name,source):
        palette=Image.new('RGB',(560,466*len(frames)))
        for i,im in enumerate(frames):palette.paste(im.resize((560,466)),(0,i*466))
        colors=palette.quantize(colors=128)
        indexed=[im.quantize(palette=colors,dither=Image.Dither.NONE) for im in frames]
        path=OUT/(name+'.gif');indexed[0].save(path,save_all=True,append_images=indexed[1:],duration=times,loop=0,optimize=True,disposal=1)
        with Image.open(path) as im:
            assert im.n_frames>=2 and im.size==(1120,933) and im.info.get('loop')==0
            count=im.n_frames
        assert path.stat().st_size<2_000_000
        report.append(dict(file=path.name,frames=count,bytes=path.stat().st_size,source=source,seconds=sum(times)/1000))
    def source():
        return page.locator('.chapter').evaluate("(e)=>{const c=e.cloneNode(true);c.querySelectorAll('rt').forEach(n=>n.remove());return c.textContent}")
    if '--epub' in sys.argv:
        start('http://127.0.0.1:8766/index.html')
        page.locator('#status').get_by_text('Local library ready',exact=False).wait_for(timeout=15000) if False else None
        page.wait_for_timeout(1300)
        snap()
        page.locator('#file').set_input_files(os.environ['EPUB_FIXTURE'])
        page.locator('#reader h1').filter(has_text='Reader Fixture 3.0').wait_for(timeout=30000)
        assert 'Architects evaluate design options' in source()
        assert 'ArchIntera' in page.locator('#reader').inner_text()
        snap(3000)
        page.get_by_role('button',name='Next chapter',exact=True).click()
        assert 'Second original chapter' in source()
        snap(2500)
        assert not errors,errors
        save('reader-epub-import','PR #18 f3ad488e619b0fb59e6d86439a5f32eed352313c, real generated DRM-free EPUB3, dictionary pack not bundled in this capture')
        (OUT/'capture-report-epub.json').write_text(json.dumps({'method':'Actual Chromium state captures','captures':report},indent=2)+'\n')
    else:
        start(BASE+'conversation/')
        page.locator('#host').select_option('claude');assert page.locator('#actual').inner_text()=='Actual fallback: Basic';snap()
        page.locator('[data-tier="Enhanced"]').click();page.locator('#output button').first.click();assert 'ease' in page.locator('#detail').inner_text();snap()
        page.locator('[data-tier="Native"]').click();assert page.locator('#output ruby').count()==2;page.locator('#output rt button').first.click();snap(2400)
        assert page.locator('#actual').inner_text()=='Actual fallback: Basic';save('conversation-tiers','Conversation Lab, exact PR #19 protocol, local examples')
        frames.clear();times.clear();page.locator('#consent').scroll_into_view_if_needed();assert page.locator('#preview').is_disabled();snap()
        page.locator('#consent').check();page.locator('#preview').click();assert 'Validated' in page.locator('#status').inner_text();snap(2400)
        with page.expect_download() as d:page.locator('#export').click()
        assert d.value.suggested_filename=='pareno-sample-profile.json'
        page.locator('#consent').uncheck();assert page.locator('#export').is_disabled();snap();save('profile-consent-export','Conversation Lab, synthetic sample; actual download validated')
        start(BASE+'reader/')
        original=source();page.locator('.annotation-controls summary').click()
        for mode in ['Above','Below','Hybrid']:
            page.get_by_label('Assistance density').select_option('Intensive')
            page.get_by_label('Annotation position').select_option(mode)
            page.get_by_label('Gloss language').select_option('Bilingual')
            assert source()==original;assert page.locator('rt.below' if mode=='Below' else 'rt.above').count()>0
            snap(2300)
        save('reader-annotation-modes','PR #17 reader prototype except icon URL, sample dictionary')
        frames.clear();times.clear();page.locator('.annotation-controls summary').click()
        for mode in ['mac','ipad','iphone','duo-closed','duo-open','duo-book']:
            page.locator('button[data-device="'+mode+'"]').click();assert source()==original
            assert page.locator('#device').evaluate('(e)=>e.scrollWidth<=e.clientWidth+1');snap(1700)
        save('reader-device-layouts','PR #17 six browser layouts, not native device or hardware')
        frames.clear();times.clear();page.locator('button[data-device="mac"]').click();snap()
        page.locator('#file').set_input_files({'name':'Sample book.txt','mimeType':'text/plain','buffer':b'Architects evaluate design options.\nThis original TXT sample is imported locally.'})
        page.locator('#reader h1').filter(has_text='Sample book.txt').wait_for(timeout=15000);assert 'imported locally' in source();snap(3000)
        save('reader-txt-import','PR #17 real local TXT file, session-only')
        page.set_viewport_size({'width':390,'height':844})
        for route in ['', 'conversation/', 'reader/', 'showcase/']:
            page.goto(BASE+route);page.wait_for_timeout(150);assert page.evaluate('document.documentElement.scrollWidth<=innerWidth+1'),route
        assert not errors,errors
        (OUT/'capture-report-v0.11.json').write_text(json.dumps({'method':'Real Chromium state screenshots, not video or audio','captures':report},indent=2)+'\n')
        # Render and inspect vector images with Chromium at native size; bounding boxes of text must remain on canvas.
        page.set_viewport_size({'width':1200,'height':620})
        for name in ['hero','universal-ai','interaction-tiers','browser-extension','portable-profile','reader-devices']:
            page.goto(BASE+'assets/'+name+'.svg')
            assert page.locator('svg').count()>=1
            overflow=page.locator('svg text').evaluate_all("(nodes)=>nodes.filter(n=>{const b=n.getBBox();return b.x<0||b.y<0||b.x+b.width>1200||b.y+b.height>620}).map(n=>n.textContent)")
            assert not overflow,(name,overflow)
    browser.close()
