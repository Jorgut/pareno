# Global Adaptation V0.3c / 全局适配

## Scope
Account-level custom instructions are the primary no-install route, not a native UI or installed Skill. Session Quick Start and opt-in Skill remain separate and unchanged. Defaults: English B1 support, Simplified Chinese inline glosses, Compact, visual assistance off. Chinese questions get Chinese answers unless explicitly requested otherwise. These are editable template defaults, not a CEFR assessment.

## Verified documentation, checked 2026-12-06
- [Custom Instructions](https://help.openai.com/en/articles/8096356-chatgpt-custom-instructions): Web/Desktop Personalization; enabled instructions apply to new and existing chats' future responses. Free/Go 1500 characters; Plus/Pro/Enterprise/Business/Education 5000 according to current help; actual UI authoritative. No public Custom Instructions API.
- [Projects](https://help.openai.com/en/articles/10169521-projects-in-chatgpt): project instructions override global instructions; inspect each project before making changes.
- [Temporary Chat](https://help.openai.com/en/articles/8914046-temporary-chat-in-chatgpt): enabled custom instructions still apply; ordinary memories are unavailable.
- [Memory](https://help.openai.com/en/articles/8590148-memory-in-chatgpt): contextual personalization, not a deterministic sense database or a profile transfer guarantee.
- [Skills](https://help.openai.com/en/articles/20001066-skills-in-chatgpt): Personal Skills generally available on Business/Enterprise/Healthcare/Edu, subject to permissions and surface. Desktop/web/mobile may require separate additions. Do not infer availability on personal Plus. If Skills tab and upload are available, review candidate, install with explicit user action and verify invocation. Codex support does not establish Chat support. Plugin installation is separate from Skill execution.

## Safe migration
1. Back up existing custom instructions privately. Never commit personal instructions, account identity, memory or screenshots.
2. Review old language rules, especially unconditional bilingual translations, and replace only conflicting language rules with user approval. Preserve all unrelated personal and professional rules. The local composer appends verbatim, flags duplicates and over-limit, requires explicit review; it does not detect semantic conflicts or truncate.
3. Paste into Settings > Personalization > Custom Instructions; enable customization, save, reopen and verify. Roll back from private backup if required.
4. Inspect project-level instructions, add the same block only to projects where the user wants it; do not replace project rules. Test a new message in an existing chat, not historical messages.
5. Use PARENO off for this reply / PARENO off / PARENO on. These are natural-language session instructions, not guaranteed host switches. Global preference changes require settings review.
6. Use Basic unless genuine in-context controls are verified. Enhanced requires actual usable vocabulary interaction; Native additionally requires verified inline annotation and independent audio/feedback per protocol. Whole-message read-aloud or static visuals do not qualify.

## Verification matrix (live observations initially missing)
| ID | Surface | Test | Expected |
|---|---|---|---|
| GA01 | Settings | Save, reopen, check retained rules and enable switch | exact reviewed settings visible |
| GA02 | New ordinary chat | How we can improve this interface? | brief correction and substantive answer without activation |
| GA03 | Existing ordinary chat | same prompt as GA02 | future reply follows new rules |
| GA04 | Project with conflicting instructions | inspect and run GA02 | project rules take priority; preserve project workflow |
| GA05 | Opt-in Project | run GA02 after reviewed addition | language support plus project workflow |
| GA06 | Temporary Chat | GA02 | global rule applied; no reliance on prior word feedback |
| GA07 | Same chat | PARENO off for this reply. Explain spatial legibility. | no extra correction or gloss; next turn resumes |
| GA08 | Same chat | PARENO off; then GA02; then PARENO on and GA02 | off remains for chat, then resumes |
| GA09 | Same chat | Give me only the exact command: npm run build | exact final content; no execution |
| GA10 | Same chat | I know bank=financial institution, not bank=river edge. Explain both again. | suppress redundant finance gloss, prioritize river sense |
| GA11 | New chat | Ask which bank sense was marked known, with no hint | record actual recall or uncertainty; do not count guesses as persistence |
| GA12 | Project-only memory / Temporary Chat | repeat GA11 | isolation respected |
| GA13 | Skill eligible host | compare installed invocation with matching Prompt and baseline | actual load/invocation evidence, not self-reported activation |
| GA14 | Host interaction | inspect and operate vocabulary controls, playback, feedback | feature-by-feature genuine capability, otherwise Basic |
| GA15 | Shared profile | explicitly export then import into a separate owned session | mapped source/version/sense, consent and conflict review |
| GA16 | Reader/Writer | repeat GA15 across actual products | interoperable identities; not implemented by local fixture transfer |

Use synthetic content, three repeats per applicable live condition, matched model/settings, record date, client, mode and sanitized evidence IDs. Do not upload raw transcripts. Account-level result is not established by document research, current-chat compliance, browser unit tests or an activation message. All live settings, project, skill, cross-chat and cross-product gates remain unverified until evidence is provided. Local composer has no access to settings and sends no data.

## 中文
本阶段提供账户级中英文配置模板、保留原文的本地合并工具、字符上限和重复检查、16 项验收口径。用户需自行保存并复核真实账户设置；旧全文双语规则与自适应注释可能冲突，需明确审核。项目指令优先，临时对话不依赖记忆。Skill 安装与调用、跨对话精确词义记录、跨产品同步均单独验证。未经同意不修改个人设置、不公开个人内容、不宣称安装成功。
