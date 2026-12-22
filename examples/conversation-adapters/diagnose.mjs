import {readFileSync} from 'node:fs';
import {join} from 'node:path';
import {pathToFileURL} from 'node:url';

const required = /(?:answer|respond|reply|write).{0,50}(?:both languages|bilingually|english and chinese|chinese and english)|(?:always|default).{0,24}bilingual|双语(?:回答|回复|输出)|中英(?:文)?对照/i;
const conditional = /only (?:if|when|on request)|unless requested|do not|don't|never|不要|禁止|仅在|按需|除非|无需/i;

export function conflicts(rules) {
  return rules.flatMap((rule, index) => {
    const clauses = rule.split(/[。；;\n]|[.!?]\s+/);
    return clauses.some(x => required.test(x) && !conditional.test(x)) ? [index+1] : [];
  });
}

export function inspectReplies(replies) {
  if (!Array.isArray(replies)) return ['incomplete'];
  const issues = replies.length === 4 ? [] : ['incomplete'];
  for (const [i, raw] of replies.slice(0,4).entries()) {
    if (typeof raw !== 'string' || !raw.trim()) {
      if (!issues.includes('incomplete')) issues.push('incomplete');
      continue;
    }
    const text = raw.replace(/[*_]/g,'').replace(/’/g,"'");
    if (i === 0 || i === 3) {
      if (/^[^|\n]{1,90}[a-z]\s*[|｜]\s*\p{Script=Han}/imu.test(text))
        issues.push('check-heading-'+(i+1));
      if (/[a-z]\s+（\p{Script=Han}|）\s+[.,!?]/iu.test(text))
        issues.push('check-spacing-'+(i+1));
    }
    const body = i === 2 ? text : text.replace(/[a-z][ \t]*[（(][\p{Script=Han}、，]{1,12}[）)]/giu,'x');
    const zh = /\p{Script=Han}/u.test(body);
    const en = /[a-z]{2,}/i.test(body);
    if (i === 0 && !/i'?d like to test it out/i.test(text.slice(0,150))) issues.push('check-correction');
    if (i === 2 ? !(zh && en) : i === 1 ? (!zh || en) : (!en || zh))
      issues.push('check-language-'+(i+1));
    if (/^(?:#+\s*)?(?:quiz|vocabulary|词汇表|小测验)|^[•*-]\s*\w+\s+\//im.test(raw))
      issues.push('check-extras-'+(i+1));
  }
  return issues;
}

const base = new URL('../../skills/pareno-conversation/',import.meta.url);
export function localParity(root) {
  if (!root) return 'unverified';
  try {
    const files = ['SKILL.md','references/activation.md','references/AGENTS.snippet.md',
      'references/adapters/chatgpt-chat.md','references/adapters/chatgpt-work.md'];
    return files.every(p => readFileSync(join(root,p)).equals(readFileSync(new URL(p,base))))
      ? 'matched' : 'different';
  } catch { return 'unreadable'; }
}

export function diagnose({rules=[],current,fresh},root) {
  if (!Array.isArray(rules) || rules.some(x => typeof x !== 'string')) throw TypeError();
  const session = x => typeof x?.session === 'string' && x.session.trim();
  return {localFiles:localParity(root), conflictEntries:conflicts(rules),
    current:inspectReplies(current?.replies), fresh:inspectReplies(fresh?.replies),
    separateSession:Boolean(session(current) && session(fresh) &&
      session(current) !== session(fresh) && fresh.withoutSetup === true),
    globalVerified:false};
}

if (process.argv[1] && import.meta.url === pathToFileURL(process.argv[1]).href) {
  try {
    const r = diagnose(JSON.parse(readFileSync(0,'utf8')),process.argv[2]);
    console.log(JSON.stringify(r));
    if (r.current.length || r.fresh.length || !r.separateSession || r.conflictEntries.length ||
        ['different','unreadable'].includes(r.localFiles)) process.exitCode=1;
  } catch {
    console.error('Invalid diagnostic input');
    process.exitCode=2;
  }
}
