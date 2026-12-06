# V0.3b integration and interaction acceptance / 集成与交互验收

## Implemented in owned browser Lab
- Enhanced preview: inline term button, contextual detail in a separate panel, keyboard focus return and Escape. Native preview: real HTML ruby, gloss button, same detail. Basic: plain text; separate explicit inspect control belongs to our own UI, not third-party chat. Ambiguous fixture abstains.
- Independent word, definition, and example playback requests through browser SpeechSynthesis. Only voices reported localService=true and English are selectable. No remote voice fallback. Disabled if absent; actual audible output, device and latency require manual validation. Mocked dispatch is not heard audio.
- User-controlled JSON transfer uses the pinned PR #19 v1 envelope. No chat, example text, definitions or assessment in export. Explicit consent, strict shape and size checks, review before applying; unknown dictionary versions unmapped, conflicts require explicit choice. Session only. Fixture source identity version 1 is not OEWN or Reader identity; cross-product adapters remain pending.
- Fourteen-case manual experiment runner with separate Prompt, Skill, global-instruction and baseline arms; evidence ID mandatory for non-missing outcomes. No host automation, no screenshot upload, no fabricated runs, no comparative score. Export is user-triggered. Keep records private until reviewed. Actual client labels are self-reported.

## Priority host verification (all pending)
| Host | Route | Required evidence | UI boundary |
|---|---|---|---|
| Claude | candidate Skill, if eligible; then prompt control | actual invocation, matched final output | Artifact separate from chat |
| ChatGPT Chat | candidate Skill when available; Custom Instructions otherwise | actual load or visible opt-in config, same model | inline controls must be clicked and layout observed |
| WorkBuddy | supported skill import if available | load record, version, matched tests | static diagrams are not dictionary controls |
| Antigravity | scoped workspace Skill; no global config edits | explicit invocation, matched model, protected sandbox files | IDE/tool capability separate from message UI |
| Gemini | Gem instruction arm, not Skill unless actual verified skill route | same model and instruction contents, matched output | Canvas separate from chat |
| OpenCode CLI | project-local skill, explicitly invoked | tool load record, matched output | terminal plain text fallback |

Read existing host-research.md and official documentation before installation. Do not alter global account settings or install into existing projects without explicit user choice. Each host needs 3 repeats per arm; preserve exact outputs privately. A/B experiment has zero executed live Skill runs in this change. Record real interaction separately: click target, keyboard operation, focus, paragraph wrapping, independent audible playback, exact-source preservation, support level and feedback. Browser CI verifies only owned implementation. The exported evidence records are not automatically trusted.

## 中文
本轮实现自有网页内真实词典点击、Ruby 注释及可用时的独立本地语音请求，增加显式授权画像 JSON 导出、导入预览及冲突处理。新增14项统一人工测试，可分别记录 Prompt、Skill、全局指令和基线。没有第三方账号安装、音频听感验收或真实宿主对照实验。保留 PR #19 的共享画像格式，不把示例词义与正式词典混合，不宣称跨应用同步。
