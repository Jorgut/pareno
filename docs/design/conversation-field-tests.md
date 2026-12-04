# Conversation field tests / 真实宿主验收
User reports active testing of Muse, Grok, Perplexity and DeepSeek. No screenshots, exact outputs, model/client versions, or audio evidence have been submitted at this stage. Do not equate testing in progress with successful adaptation. Muse and Perplexity are additional candidate surfaces, not part of the 13 documented routes in PR #19. Muse's exact product identity remains unconfirmed. Grok and DeepSeek already appear in the documented matrix. No host account or global instruction changes performed by this showcase.

## Controlled test
Start a new session, apply the same PARENO V0.2 instructions from PR #19, explicitly choose English / B1 support, then submit:
```text
How we can improve this interface? Give me three practical recommendations for a mobile app onboarding flow.
```
Check the minimal correction ("How can we improve this interface?"), actionable recommendations, selected contextual glosses, continuous prose, and absence of invented UI claims. Repeat on a correct prompt to check false corrections. Test requested exact output separately: "Give me only the exact command: npm run build". Test protected citation/code in the actual UI.

For each host record product name/URL (no personal identifiers), web/native/desktop/mobile, OS and app version, selected model, date, plan/feature availability if known, activation method, exact output or redacted screenshot, whether inline annotations disrupt wrapping, whether definition controls respond, whether word/definition/example playback is independently audible, and whether controls preserve focus and source. Use screenshots or short recordings with personal information redacted. Do not publish actual chat transcripts without consent.

| Host | Reported activity | Verified UI tier | Evidence |
| --- | --- | --- | --- |
| Muse | Testing reported | Pending | Not received; identify exact product |
| Grok | Testing reported | Pending | Not received |
| Perplexity | Testing reported | Pending | Not received |
| DeepSeek | Testing reported | Pending | Not received |

## Acceptance
Basic: real correction and relevant language help in continuous text; no unsupported controls. Enhanced: Basic plus verified inline flow and functioning contextual definition control; audio separate and optional. Native: controlled or explicitly permitted renderer, verified ruby/inline layout and dictionary interaction; audio/learning feedback separate acceptance gates, not automatic. If richer UI breaks flow use Basic. Do not assign a certified tier solely from a rendered screenshot; distinguish static visual evidence from actual interactions and audio. Record version-specific results, not blanket compatibility.
