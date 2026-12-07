import assert from 'node:assert/strict';
import {normalizeChapter,restorePositions,chapterLabel,matchesBook} from '../examples/reader-import/reading-state.js';
for (const [value,expected] of [[-1,0],[99,2],[1,1],[1.5,0],['1',0],[null,0]]) assert.equal(normalizeChapter(value,3),expected);
const books=[{id:'a',title:'Design',author:'Melville',format:'EPUB',chapters:['a','b']},{id:'b',title:'Other',chapters:['c']}];
const restored=restorePositions(books,{a:99,b:-1,removed:2});
assert.equal(restored.a,1);assert.equal(restored.b,0);assert.equal(restored.removed,undefined);
assert.equal(chapterLabel(1,2),'Chapter 2 of 2');
assert.ok(matchesBook(books[0],' melville '));assert.ok(matchesBook(books[0],'epub'));assert.ok(!matchesBook(books[0],'missing'));
console.log('Reader chapter-state checks passed');
