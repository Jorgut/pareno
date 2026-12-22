import {readFile, mkdir, writeFile} from 'node:fs/promises';
import {createHash} from 'node:crypto';
import {dirname} from 'node:path';
const root = '../skills/pareno-conversation/';
const out = 'dist/conversation/';
const files = [
  "SKILL.md",
  "references/AGENTS.snippet.md",
  "references/activation.md",
  "references/adapters/README.md",
  "references/adapters/chatgpt-chat.md",
  "references/adapters/chatgpt-work.md",
  "references/adapters/claude-code.md",
  "references/adapters/claude.md",
  "references/adapters/codex.md",
  "references/adapters/cursor.md",
  "references/adapters/deepseek.md",
  "references/adapters/gemini.md",
  "references/adapters/grok.md",
  "references/adapters/opencode.md",
  "references/adapters/qwen.md",
  "references/adapters/qwenwork.md",
  "references/adapters/workbuddy.md",
  "references/chatgpt-native.md",
  "references/interactive.html",
  "references/profile.md",
  "references/protocol.md",
  "references/rendering.md"
];
const skill = await readFile(root+'SKILL.md','utf8');
const version = skill.match(/^  version: "([^"]+)"/m)?.[1];
if (!version || !version.match(/^[0-9]+[.][0-9]+[.][0-9]+[-a-z0-9.]*$/)) throw Error('Invalid Conversation version');
const sha256 = {};
for (const path of files) {
  const bytes = await readFile(root+path);
  await mkdir(dirname(out+path),{recursive:true});
  await writeFile(out+path,bytes);
  sha256[path] = createHash('sha256').update(bytes).digest('hex');
}
await writeFile(out+'version.json',JSON.stringify({version,sha256},null,2));
await writeFile(out+'preview.html','<!doctype html><meta charset="utf-8"><meta name="viewport" content="width=device-width,initial-scale=1"><style>:root{color-scheme:light dark}body{margin:0}button{cursor:pointer}</style>'+await readFile(root+'references/interactive.html','utf8'));

import {createRequire} from 'node:module';
import {execFileSync} from 'node:child_process';
const sharp = createRequire(import.meta.url)('sharp');
const manifest = JSON.parse(await readFile('../plugins/conversation/plugin.json','utf8'));
if(manifest.version !== version) throw Error('Plugin and skill versions differ');
// Original pareno-conversation-v1.3.svg with the parenthesized cv mark.
const icon = await readFile('public/pareno-conversation-icon.svg');
if (createHash('sha256').update(icon).digest('hex') !== '267d0148d9163dd0fa0a94e53424b7d268a88974c170c95a12889402e4667723') throw Error('Check the Conversation V1.3 master before changing the product icon');
await sharp(icon).resize(512,512).png().toFile(out+'pareno.png');
const archive = 'PARENO-Conversation-'+version+'.zip';
execFileSync('python3',['scripts/pack-conversation.py',out,archive],{stdio:'inherit'});
const digest = createHash('sha256').update(await readFile(out+archive)).digest('hex');
await writeFile(out+'version.json',JSON.stringify({version,archive,digest,sha256},null,2));
