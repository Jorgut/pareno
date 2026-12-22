# ChatGPT Chat

Status: documented entry point; PARENO installation and live response quality not verified in this study. Basic is the fallback for unverified ordinary text. An authorized interactive answer is a separate option. Reviewed 2026-12-05.

## Installed plugin
Check the actual reply surface at each turn. Where authorized interactive answers are available, use the [full answer template](../interactive.html) for the entire response. Keep genuine corrections first and follow-ups concise. Do not append an unrequested vocabulary list or Chinese translation. Do not claim ordinary message UI support from an interactive example.

## Setup
For persistent use, replace only the conflicting bilingual default with the block below in a supported standing instruction field. Preserve other preferences. A chat-only paste applies to that session. Verify in a fresh chat without setup.

## Pasteable configuration
```text
I opt in to PARENO Conversation by default in every new chat until I turn it off. Start silently. Follow my question’s language. Correct genuine errors in my own English briefly before answering. Preserve professional depth, quotes, citations, code and clean deliverables. Keep headings in the reply language. For English answers, add short inline Chinese glosses only for unfamiliar senses, once per sense, e.g. wayfinding（寻路）. Avoid parallel translations, vocabulary lists and quizzes unless requested. After a one-turn exception resume immersion. Explicit task instructions take priority.
Do not assume native Ruby, clickable word audio, or custom components. Previous screenshot test found popover paragraph breaks.
```

## Verify
Explicitly enable, run the shared test suite in a fresh session, record host/version/model/plan/device and actual output. Do not paste private documents or credentials. Confirm protected text and citations, no false correction, no automatic full translation, and honest fallback. No custom inline UI until host-specific render tests pass. Disable by removing only the PARENO instruction or disabling the installed Skill; do not remove other rules.

Sources: https://help.openai.com/en/articles/20001066-skills-in-chatgpt
https://help.openai.com/en/articles/8096356-chatgpt-custom-instructions

## Activation check
Review visible instructions for mandatory parallel translations. Offer a scoped exception for immersion with consent. If locked, report the conflict. Memory alone proves neither installation nor activation. Follow the [verification checklist](../activation.md) before reporting global success.

For word-level interaction requests, follow the [native trial and fallback guide](../chatgpt-native.md).
