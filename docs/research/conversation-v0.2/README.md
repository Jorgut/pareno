# PARENO Conversation V0.2 — Universal AI Platform Adaptation
© 2026 ArchIntera. Independent stacked draft based on PR #12 (d31c154047f72119fd2a3546107ca4588f2108e9); no changes to that PR or to Reader/Showcase branches. This is a development proposal and a tested reference contract, not a release or universal compatibility certification.

## Deliverables
- [Platform matrix](platforms.json) and [adapter index](../../../skills/pareno-conversation/references/adapters/README.md)
- [Universal protocol](../../../skills/pareno-conversation/references/protocol.md)
- [Browser extension feasibility](browser-extension.md)
- [Portable profile and shared vocabulary](shared-profile.md)
- [Cross-host evaluation](evaluation.md) and [fixtures](cases.json)
- [Reference contract](../../../examples/conversation-adapters/protocol.mjs)
- [Automated tests](../../../tests/conversation-protocol.test.mjs)
- [Roadmap](roadmap.md)

## Capability matrix
| Surface | Documented route | Actual PARENO status |
|---|---|---|
| ChatGPT Chat | skill + custom instructions | [Guide](../../../skills/pareno-conversation/references/adapters/chatgpt-chat.md); live untested |
| ChatGPT Work | skill / plugin | [Guide](../../../skills/pareno-conversation/references/adapters/chatgpt-work.md); live untested |
| Codex | agent skill + AGENTS.md | [Guide](../../../skills/pareno-conversation/references/adapters/codex.md); live untested |
| Claude | skill + profile/project instructions | [Guide](../../../skills/pareno-conversation/references/adapters/claude.md); live untested |
| Claude Code | agent skill + CLAUDE.md | [Guide](../../../skills/pareno-conversation/references/adapters/claude-code.md); live untested |
| Gemini Apps | Gemini skill / transitioning Gems | [Guide](../../../skills/pareno-conversation/references/adapters/gemini.md); live untested |
| Grok | API instructions; manual consumer prompt | [Guide](../../../skills/pareno-conversation/references/adapters/grok.md); live untested |
| DeepSeek | API system message; manual consumer prompt | [Guide](../../../skills/pareno-conversation/references/adapters/deepseek.md); live untested |
| Qwen / 千问 | API system message; manual consumer prompt | [Guide](../../../skills/pareno-conversation/references/adapters/qwen.md); live untested |
| QwenWork / 千问办公 | Agent Skills | [Guide](../../../skills/pareno-conversation/references/adapters/qwenwork.md); live untested |
| Cursor | Rules + Agent Skills | [Guide](../../../skills/pareno-conversation/references/adapters/cursor.md); live untested |
| OpenCode | Agent Skills + AGENTS.md | [Guide](../../../skills/pareno-conversation/references/adapters/opencode.md); live untested |
| WorkBuddy | Skills | [Guide](../../../skills/pareno-conversation/references/adapters/workbuddy.md); live untested |

Skill support is not UI support. All external hosts default to Basic. Enhanced requires independent verification of inline rendering and interaction on the specific host. Native is reserved for PARENO-controlled or explicitly permitted, verified integration surfaces. Existing ChatGPT feedback about forced line breaks is retained; no new native host or audio proof.

No third-party model calls, credentials, browser extension installation, production deployments or paid tests were made. Same-input deterministic tests exercise our protocol and safeguards, not other providers' generated answers. See evaluation for the manual live run sheet.
