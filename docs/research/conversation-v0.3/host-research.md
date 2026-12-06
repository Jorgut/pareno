# Host capability research / 宿主能力研究
Checked 2026-12-06. Documentation is not installation evidence. Prompt-only fallback for all ten; no verified external custom in-message PARENO controls. Never bypass host restrictions or alter account settings without consent.
| Host | Documented configuration route / 文档入口 | Next test / 待验收 |
|---|---|---|
| Claude | [Skills](https://support.claude.com/en/articles/12512198-how-to-create-custom-skills), [profile instructions](https://support.claude.com/en/articles/10185728-understanding-claude-s-personalization-features), [Artifacts](https://support.claude.com/en/articles/17153992-what-are-artifacts-and-how-do-i-use-them) | Upload candidate only with user consent; compare chat vs separate Artifact renderer |
| OpenCode | [Skills](https://opencode.ai/docs/skills/), [instructions](https://opencode.ai/docs/instructions/) | Project .opencode/skills/pareno-conversation-v03/SKILL.md; invoke explicitly; sandbox test |
| Antigravity | [Skills](https://antigravity.google/docs/skills), [rules](https://antigravity.google/docs/rules/) | workspace .agents/skills; verify selected client and actual skill invocation |
| Gemini | [Gems](https://support.google.com/gemini/answer/15146780), [Canvas](https://support.google.com/gemini/answer/16047321) | Gem instruction test; separate Canvas is not in-message native UI; click dotted underline |
| Perplexity | [Projects](https://www.perplexity.ai/en-GB/hub/products/projects) | Project instructions, preserve citation links; investigate scope of extra summaries |
| DeepSeek | [API system messages](https://api-docs.deepseek.com/api/create-chat-completion/) | API separate from consumer web; global instruction/skill in tested client unverified |
| Doubao | [Open platform skill integration](https://open.doubao.com/document/doubao-developer-guide/skill-integration-guide) | developer publishing path is not evidence of direct desktop package import; test consented account |
| WorkBuddy | [Enterprise Skills](https://cloud.tencent.com/document/product/1831/134432) | enterprise docs not a guarantee for exact desktop build; test local skill import, visual controls and playback |
| Grok | [Official product description](https://x.ai/grok) documents custom instructions; exact desktop Jojo client mapping not independently confirmed | verify settings, install route and model/client identity |
| Muse | user label only; exact product URL unknown | identify vendor/client before official route claims |

Reusable template: use Quick Start text as explicitly scoped instructions, or use the instruction-only candidate skill after inspecting host package requirements. Account-wide instructions are opt-in and reversible. Never assume host UI APIs, cross-session persistence, or installation. No browser extension built here; future owned renderer requires explicit selection, read-only source, accessibility and no automatic external transfer.

Next-wave ChatGPT research: [Custom Instructions](https://help.openai.com/en/articles/8096356-chatgpt-custom-instructions), [Skills](https://help-lb.openai.com/en/articles/20001066-skills-in-chatgpt). Account/plan-specific availability and actual PARENO behavior remain untested; not an eleventh field-test claim.
