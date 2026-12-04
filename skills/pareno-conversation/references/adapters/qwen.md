# Qwen / 千问

Status: documented entry point; PARENO installation and live response quality not verified in this study. Basic is the safe target, not a certified support claim. Reviewed 2026-12-05.

## Setup
Paste the template in consumer chat. For an authorized Model Studio compatible Chat API integration, use the supported system-message field and verify the selected model honors it.

## Pasteable configuration
```text
When I explicitly enable PARENO Conversation, answer my main task at full professional depth. Briefly correct genuine errors in my own English before answering; skip if correct, quoted, or correction is off. Use natural English at my chosen reading setting (B1 provisional if unspecified). Explain only useful unfamiliar terms in short contextual Chinese glosses, preserve facts, citations, figures, code, commands, quotes and clean deliverables exactly. Keep continuous paragraphs; no forced translations or quizzes. Use supported UI/audio only after host verification; otherwise use plain inline glosses. Do not infer language level from clicks, claim formal CEFR scores, save feedback or share profile data without my consent. Explicit task language and output format take priority.
Qwen consumer app is distinct from QwenWork and Model Studio.
```

## Verify
Explicitly enable, run the shared test suite in a fresh session, record host/version/model/plan/device and actual output. Do not paste private documents or credentials. Confirm protected text and citations, no false correction, no automatic full translation, and honest fallback. No custom inline UI until host-specific render tests pass. Disable by removing only the PARENO instruction or disabling the installed Skill; do not remove other rules.

Sources: https://www.alibabacloud.com/help/en/model-studio/qwen-api-via-openai-chat-completions
https://docs.modelstudio.console.alibabacloud.com/en/model-studio/text-generation
