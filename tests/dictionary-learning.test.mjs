import {test} from 'node:test';
import assert from 'node:assert/strict';
import {makeDictionaryLearningMarkdown} from '../src/learning-log.ts';
test('dictionary feedback exports existing Learning Log-compatible sense entry',()=>{const s=makeDictionaryLearningMarkdown('bank','local1:00000001-n','known',new Date('2026-12-03'));assert.match(s,/Sense:\*\* local1:00000001-n/);assert.throws(()=>makeDictionaryLearningMarkdown('bank','bad\nid','known'))});
