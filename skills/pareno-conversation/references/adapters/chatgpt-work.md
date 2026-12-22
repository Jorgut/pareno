# ChatGPT Work

Status: documented entry point; PARENO installation and live response quality not verified in this study. Basic is the safe target, not a certified support claim. Reviewed 2026-12-05.

## Setup
Install or enable the Skill in the eligible Work environment and ask explicitly to use it for conversation. If unavailable, paste the prompt into the task.

## Pasteable configuration
```text
When I explicitly enable PARENO Conversation, by default, answer in the language of the request. For English, correct genuine errors briefly, then use selective inline Chinese glosses. Skip parallel translations, standalone word lists and quizzes unless requested. A one-turn bilingual request does not change the default. Always answer my main task at full professional depth. Briefly correct genuine errors in my own English before answering; skip if correct, quoted, or correction is off. Use natural English at my chosen reading setting (B1 provisional if unspecified). Explain only useful unfamiliar terms in short contextual Chinese glosses, preserve facts, citations, figures, code, commands, quotes and clean deliverables exactly. Keep continuous paragraphs; no forced translations or quizzes. Use supported UI/audio only after host verification; otherwise use plain inline glosses. Do not infer language level from clicks, claim formal CEFR scores, save feedback or share profile data without my consent. Explicit task language and output format take priority.
Apply only to conversational commentary; do not modify generated artifacts, code, or file languages.
```

## Verify
Explicitly enable, run the shared test suite in a fresh session, record host/version/model/plan/device and actual output. Do not paste private documents or credentials. Confirm protected text and citations, no false correction, no automatic full translation, and honest fallback. No custom inline UI until host-specific render tests pass. Disable by removing only the PARENO instruction or disabling the installed Skill; do not remove other rules.

Sources: https://developers.openai.com/plugins/concepts/skills
https://help.openai.com/en/articles/20001275-chatgpt-work-and-codex

## Activation check
Review visible instructions for mandatory parallel translations. Offer a scoped exception for immersion with consent. If locked, report the conflict. Memory alone proves neither installation nor activation. Follow the [verification checklist](../activation.md) before reporting global success.
