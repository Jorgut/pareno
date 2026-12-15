import {readFile,writeFile} from 'node:fs/promises';
import {sha,scoreEvaluation} from './browser-language-eval-v07.mjs';
const [blindPath,goldPath,predPath,out]=process.argv.slice(2);
if(!blindPath||!goldPath||!predPath||!out)throw Error('Usage: node scripts/score-browser-language-eval-v07.mjs BLIND.json GOLD.json PREDICTIONS.json NEW_REPORT.json');
const read=async p=>{const b=await readFile(p);if(b.length>8_000_000)throw Error('Oversized input');return b};
const [b,g,p]=await Promise.all([blindPath,goldPath,predPath].map(read));
const engine=await readFile(new URL('../browser-extension/daily-reader-bundle.js',import.meta.url));
const report=scoreEvaluation(JSON.parse(b),JSON.parse(g),JSON.parse(p),{blindDigest:sha(b),engineDigest:sha(engine)});
await writeFile(out,JSON.stringify(report,null,2)+'\n',{flag:'wx',mode:0o600});console.log(JSON.stringify(report));
