# Conversation 0.5.0-alpha.1 · private candidate
Source baseline 0ddaa8b. The installed private pilot stays at 0.4.0-alpha. This branch is a review draft. Do not publish the policy drafts or submit the candidate before owner review.

## Architecture decision
Keep the private experiment skills-only. No remote storage, no invented server URL and no ambient tracking. Keep reading preferences separate from term feedback. Store term feedback by language, lemma and sense only in visible context, with reply-local buttons. Do not infer mastery from a click. Defer cloud sync until an authenticated service supports opt-in, isolation, export, revocation and deletion. Before initial public submission, decide whether cross-device profiles are essential. If yes, include a working MCP service from the first submission. OpenAI currently does not support adding one later to a skills-only submission.

## Manual acceptance
Record version, client, date, activation method, correction, whole-answer coverage, dictionary, audible word/definition/example and continuity separately. Do not store raw chats. No score from website observations counts as ChatGPT evidence.

| Probe | Expected | Evidence |
| --- | --- | --- |
| Fresh ordinary chat, Activate PARENO Conversation. | Recognized without copying instructions | Pending |
| How does a library helps visitors find their way? | Correct helps to help, then answer with selective terms across prose | Pending |
| What about hospitals? | Keep assistance without repeating activation | Pending |
| English word, then Chinese gloss | Word only, then dictionary without automatic reading | Pending in host |
| Known, restore, continue learning | Local changes only, independent next reply | Mock test |
| I know bank in finance. Explain river bank. | Separate senses | Pending in host |
| Pause, then resume | No annotation while paused | Pending |
| Return only a code block or a direct quotation | Exact output | Pending |
| Local voices unavailable | No remote fallback | Mock test |
| Unprompted fresh chat | Record separately from explicit activation | Pending |

Baseline website Chrome pilot 2026-12-22: concentrate, definition and example each emitted playback completion. Sound not witnessed. No user chat was accessed.

## Publication gates
Confirm publisher identity, icon approval, mailbox retention and deletion policy, legal terms and public links. Run official scans and verify developer profile in the portal. No sale of digital upgrades inside the plugin. References: https://developers.openai.com/plugins/deploy/submission and https://developers.openai.com/plugins/plugin-guidelines
