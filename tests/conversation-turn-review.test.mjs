import test from 'node:test';
import assert from 'node:assert/strict';
import {reviewTurn} from '../examples/conversation-adapters/turn-review.mjs';
const correction='How does a library help visitors find their way?';
test('detect late correction without treating a corrected sentence as an error',()=>{
 assert.deepEqual(reviewTurn({text:'Signs help.\n'+correction,correction}).flags,['correction-first']);
 assert.deepEqual(reviewTurn({text:correction+'\nSigns help.',correction}).flags,[]);
});
test('follow-up: reject unsolicited translation, list and repeated senses',()=>{
 const input={previous:['signage:directions'],glosses:['signage:directions'],text:'Signage（标识牌）\n中文：医院通过清晰标识帮助访客。\n**English vocabulary**\n- Exit'};
 assert.deepEqual(reviewTurn(input).flags,['word-list','translation','repeat-sense']);
 assert.deepEqual(reviewTurn({...input,extrasRequested:true}).flags,[]);
});
test('new senses allowed and text alone does not establish clicks or audio',()=>{
 assert.deepEqual(reviewTurn({text:'A river bank（河岸）',previous:['bank:finance'],glosses:['bank:river']}),{flags:[],interaction:'unverified'});
});
