# Codex

Status: documented entry point; PARENO installation and live response quality not verified in this study. Basic is the safe target, not a certified support claim. Reviewed 2026-12-05.

## Setup
Use the supported skills installation interface or repository skill location documented for the installed Codex version; append optional rules to the existing AGENTS.md after review, never replace it.

## Pasteable configuration
```text
When I explicitly enable PARENO Conversation, answer my main task at full professional depth. Briefly correct genuine errors in my own English before answering; skip if correct, quoted, or correction is off. Use natural English at my chosen reading setting (B1 provisional if unspecified). Explain only useful unfamiliar terms in short contextual Chinese glosses, preserve facts, citations, figures, code, commands, quotes and clean deliverables exactly. Keep continuous paragraphs; no forced translations or quizzes. Use supported UI/audio only after host verification; otherwise use plain inline glosses. Do not infer language level from clicks, claim formal CEFR scores, save feedback or share profile data without my consent. Explicit task language and output format take priority.
Keep commands, diffs, logs, paths, and code exact.
```

## Verify
Explicitly enable, run the shared test suite in a fresh session, record host/version/model/plan/device and actual output. Do not paste private documents or credentials. Confirm protected text and citations, no false correction, no automatic full translation, and honest fallback. No custom inline UI until host-specific render tests pass. Disable by removing only the PARENO instruction or disabling the installed Skill; do not remove other rules.

Sources: https://developers.openai.com/plugins/build/skills
https://developers.openai.com/cookbook/examples/codex/iterating-development-workflows-with-codex
