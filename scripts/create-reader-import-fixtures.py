from pathlib import Path
from zipfile import ZipFile, ZIP_STORED
import base64
p=Path('reader-fixtures');p.mkdir(exist_ok=True)
text='Architects evaluate design options. This is original PARENO test prose. The river bank was covered with trees.'
cover=base64.b64decode('iVBORw0KGgoAAAANSUhEUgAAAAEAAAABCAQAAAC1HAwCAAAAC0lEQVR42mP8/x8AAwMCAO+aX1kAAAAASUVORK5CYII=')
xhtml=lambda title,content:f'<html xmlns="http://www.w3.org/1999/xhtml"><head><title>{title}</title></head><body><h1>{title}</h1><p>{content}</p></body></html>'
for v in ('2.0','3.0'):
 with ZipFile(p/('epub'+v[0]+'.epub'),'w',compression=ZIP_STORED) as z:
  z.writestr('mimetype','application/epub+zip')
  z.writestr('META-INF/container.xml','<container xmlns="urn:oasis:names:tc:opendocument:xmlns:container" version="1.0"><rootfiles><rootfile full-path="OEBPS/book.opf" media-type="application/oebps-package+xml"/></rootfiles></container>')
  nav='<item id="nav" href="nav.xhtml" media-type="application/xhtml+xml" properties="nav"/>' if v=='3.0' else '<item id="ncx" href="toc.ncx" media-type="application/x-dtbncx+xml"/>'
  z.writestr('OEBPS/book.opf',f'<package xmlns="http://www.idpf.org/2007/opf" version="{v}" unique-identifier="id"><metadata xmlns:dc="http://purl.org/dc/elements/1.1/"><dc:identifier id="id">urn:pareno:fixture:{v}</dc:identifier><dc:title>Reader Fixture {v}</dc:title><dc:creator>ArchIntera</dc:creator><dc:language>en</dc:language><meta name="cover" content="cover"/></metadata><manifest><item id="c1" href="c1.xhtml" media-type="application/xhtml+xml"/><item id="c2" href="c2.xhtml" media-type="application/xhtml+xml"/><item id="cover" href="cover.png" media-type="image/png" '+('properties="cover-image"' if v=='3.0' else '')+f'/>{nav}</manifest><spine '+('toc="ncx"' if v=='2.0' else '')+'><itemref idref="c1"/><itemref idref="c2"/></spine></package>')
  z.writestr('OEBPS/c1.xhtml',xhtml('First chapter',text));z.writestr('OEBPS/c2.xhtml',xhtml('Second chapter','Second original chapter. We observe occupants.'))
  z.writestr('OEBPS/cover.png',cover)
  if v=='3.0':z.writestr('OEBPS/nav.xhtml','<html xmlns="http://www.w3.org/1999/xhtml" xmlns:epub="http://www.idpf.org/2007/ops"><body><nav epub:type="toc"><ol><li><a href="c1.xhtml">First chapter</a></li><li><a href="c2.xhtml">Second chapter</a></li></ol></nav></body></html>')
  else:z.writestr('OEBPS/toc.ncx','<ncx xmlns="http://www.daisy.org/z3986/2005/ncx/" version="2005-1"><head/><docTitle><text>Fixture</text></docTitle><navMap><navPoint id="one" playOrder="1"><navLabel><text>First chapter</text></navLabel><content src="c1.xhtml"/></navPoint><navPoint id="two" playOrder="2"><navLabel><text>Second chapter</text></navLabel><content src="c2.xhtml"/></navPoint></navMap></ncx>')
(p/'sample.fb2').write_text(f'<FictionBook xmlns="http://www.gribuser.ru/xml/fictionbook/2.0"><description><title-info><genre>nonf_biography</genre><author><first-name>Arch</first-name><last-name>Intera</last-name></author><book-title>FB2 Fixture</book-title><lang>en</lang></title-info><document-info><id>fixture-fb2</id><version>1.0</version></document-info></description><body><section id="one"><title><p>First chapter</p></title><p>{text}</p></section><section id="two"><title><p>Second chapter</p></title><p>Second original chapter.</p></section></body></FictionBook>',encoding='utf-8')
(p/'sample.txt').write_text(text,encoding='utf-8');(p/'sample.md').write_text('# First chapter\n'+text+'\n# Second chapter\nSecond original chapter.',encoding='utf-8')
(p/'sample.html').write_text('<title>HTML Fixture</title><meta name="author" content="ArchIntera"><h1>First chapter</h1><p>'+text+'</p><script>window.PARENO_INJECTION=true</script><img src="https://example.invalid/tracker"><iframe src="https://example.invalid/tracker"></iframe>',encoding='utf-8')
(p/'invalid.epub').write_bytes(b'not an epub')
(p/'invalid.txt').write_bytes(b'\xff\xfe\x00')
with ZipFile(p/'traversal.epub','w') as z:z.writestr('../evil','no')
with ZipFile(p/'encrypted.epub','w') as z:z.writestr('mimetype','application/epub+zip');z.writestr('META-INF/encryption.xml','<encryption/>')
(p/'empty.txt').touch()
print('Original synthetic format fixtures generated; not commercial books.')
