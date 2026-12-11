import assert from 'node:assert/strict';
import {normalizeChapter,restorePositions,chapterLabel,matchesBook,paragraphSegments,paragraphFingerprint,makeReadingLocator,resolveReadingLocator,restoreReadingAnchors,restoreBookmarks,paragraphMode,makeTextLocator,resolveTextOffset,repairTextLocator} from '../examples/reader-import/reading-state.js';
for (const [value,expected] of [[-1,0],[99,2],[1,1],[1.5,0],['1',0],[null,0]]) assert.equal(normalizeChapter(value,3),expected);
const books=[{id:'a',title:'Design',author:'Melville',format:'EPUB',chapters:['a','b']},{id:'b',title:'Other',chapters:['c']}];
const restored=restorePositions(books,{a:99,b:-1,removed:2});
assert.equal(restored.a,1);assert.equal(restored.b,0);assert.equal(restored.removed,undefined);
assert.equal(chapterLabel(1,2),'Chapter 2 of 2');
assert.ok(matchesBook(books[0],' melville '));assert.ok(matchesBook(books[0],'epub'));assert.ok(!matchesBook(books[0],'missing'));
console.log('Reader chapter-state checks passed');

const original='Lead paragraph.\n\n  Second paragraph with café and 中文.\r\n\r\nThird paragraph with the river bank.';
const segments=paragraphSegments(original);
assert.equal(segments.length,3);
assert.equal(segments.map(s=>s.text+s.separator).join(''),original,'chapter text must remain byte-for-byte identical');
assert.equal(paragraphSegments('\n\nLeading newline')[0].text,'');
assert.equal(paragraphSegments('\n\nLeading newline').map(s=>s.text+s.separator).join(''),'\n\nLeading newline');
assert.equal(paragraphFingerprint('café   中文'),paragraphFingerprint('café 中文'),'whitespace normalization must be stable');
const locator=makeReadingLocator('a',0,1,original);
assert.equal(locator.paragraphIndex,1);
assert.equal(locator.start,original.indexOf('  Second'));
assert.equal(resolveReadingLocator(original,locator),1);
const prefixed='New paragraph inserted ahead.\n\n'+original;
assert.equal(resolveReadingLocator(prefixed,locator),2,'fingerprint survives insertion of a prior paragraph');
assert.equal(resolveReadingLocator(original,{paragraphIndex:99,quote:'Second paragraph with café and 中文.'}),1,'quote fallback');
assert.equal(resolveReadingLocator(original,{paragraphIndex:NaN}),0,'reject invalid numeric index');
const localBook={id:'a',title:'Test book',chapters:[original,'Another chapter\n\nMore text']};
const anchored=restoreReadingAnchors([localBook],{a:locator,removed:{bookId:'removed'}});
assert.equal(anchored.a.paragraphIndex,1);
assert.equal(anchored.removed,undefined);
const savedBookmarks=[
 {...locator,id:'bookmark-1',createdAt:'2026-12-07T09:00:00.000Z'},
 {...locator,id:'bookmark-1',createdAt:'2026-12-07T09:00:00.000Z'},
 {...locator,id:'unknown-book',bookId:'removed'},
 {...locator,id:'outside',chapterIndex:900},
 {...makeReadingLocator('a',1,1,localBook.chapters[1]),id:'bookmark-2'}
];
const restoredBookmarks=restoreBookmarks([localBook],savedBookmarks);
assert.deepEqual(restoredBookmarks.map(b=>b.id),['bookmark-1','bookmark-2']);
assert.equal(restoredBookmarks[1].paragraphIndex,1);
assert.equal(restoreBookmarks([localBook],null).length,0);

const extracted={id:'book-epub',format:'EPUB 3.0',chapters:['Chapter title\nFirst section\nSecond section']};
assert.equal(paragraphMode(extracted),'line');
assert.equal(paragraphMode({format:'TXT'}),'blank');
const lines=paragraphSegments(extracted.chapters[0],paragraphMode(extracted));
assert.equal(lines.length,3,'EPUB text-edition line boundaries are paragraphs');
assert.equal(lines.map(p=>p.text+p.separator).join(''),extracted.chapters[0]);
const lineAnchor=makeReadingLocator(extracted.id,0,2,extracted.chapters[0],paragraphMode(extracted));
const extractedAnchors=restoreReadingAnchors([extracted],{[extracted.id]:lineAnchor});
assert.equal(extractedAnchors[extracted.id].paragraphIndex,2);
assert.equal(extractedAnchors[extracted.id].mode,'line');

console.log('Reader paragraph-locator, bookmark migration and fidelity checks passed');



const selected='Café by the river bank. The river bank is quiet.';
const charOffset=selected.indexOf('river bank');
const precise=makeTextLocator('book',0,0,selected,'blank',charOffset,'river bank');
assert.equal(precise.version,2);
assert.equal(precise.charOffset,charOffset);
assert.equal(precise.selectionQuote,'river bank');
assert.equal(resolveTextOffset(selected,precise),charOffset);
assert.equal(makeTextLocator('book',0,0,selected,'blank',-1,'river bank').version,1,'bad offset degrades to paragraph');
assert.equal(resolveTextOffset(selected,{charOffset:9999,selectionQuote:'river bank'}),selected.lastIndexOf('river bank'),'nearest repeated quote recovery');
assert.equal(resolveTextOffset(selected,{charOffset:0,selectionQuote:'absent'}),null,'never guess another word');
const shifted='Café beside the river bank. The river bank is quiet.';
assert.equal(repairTextLocator('book',0,shifted,'blank',precise).charOffset,shifted.indexOf('river bank'));
const withPrefix='Intro inserted.\n\n'+selected;
const relocated=repairTextLocator('book',0,withPrefix,'blank',precise);
assert.equal(relocated.paragraphIndex,1);
assert.equal(relocated.charOffset,charOffset);
const persisted=restoreBookmarks([{id:'book',format:'TXT',chapters:[selected]}],[{...precise,id:'word-bookmark'}]);
assert.equal(persisted[0].selectionQuote,'river bank');
assert.equal(restoreReadingAnchors([{id:'book',format:'TXT',chapters:[selected]}],{book:precise}).book.charOffset,charOffset);
assert.equal(repairTextLocator('book',0,'Completely unrelated text','blank',precise).version,1,'invalid words fall back safely');
console.log('Selected-text anchors, relocation and legacy fallback passed');
