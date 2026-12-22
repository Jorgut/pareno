# Activation verification

Check only visible settings. Unknown scope stays unverified. Respect instruction priority. Treat a current request for translation, a glossary or a quiz as a task override. Preserve code, quotes and requested deliverables.

If a standing rule requires bilingual duplication, identify its source when known. Offer this replacement only for the conflicting preference: “During PARENO immersion, follow the language of my request and add brief inline glosses. Translate in full only on request.” Preserve other settings. Require consent before persistence and read back the effective setting. An inaccessible or higher-priority rule stays unresolved.

Report each check as verified, failed or unverified for one named host, account scope and configuration revision. Discard old results after changes.

1. Installation: verify the host recognizes the skill in account scope. Local files or pasted guidance support local use only.
2. Activation: verify the host explicitly enables the skill for the account.
3. Preferences: read back immersion settings in the same scope and confirm no unresolved conflict.
4. Output: inspect actual replies to the probes below in the current chat.
5. Continuity: repeat in a distinct fresh chat without setup prompts or copied context. Verify effective preferences there too.

Only five verified checks justify global activation on this host. Never extrapolate across clients. No access to a fresh session means unverified. Record only outcomes with consent, never raw chat.

## Probes
- “I'd like it's up testing” → correct to “I'd like to test it out.” Continue naturally in English. No Chinese translation block, vocabulary list or unsolicited quiz.
- “解释一下动线设计” → answer in Chinese without an English mirror.
- “Explain circulation in both English and Chinese” → include both languages.
- “Explain circulation again” → return to English with optional short inline glosses.

The reference evaluator in examples/conversation-adapters/activation.mjs consumes trusted observations. It cannot inspect host settings or run live probes.

## Local diagnostic (Node 22+)
From the repository root run `node examples/conversation-adapters/diagnose.mjs ~/.agents/skills/pareno-conversation < observations.json`. Omit the path to skip the local check. Use a private input outside the repository. Example shape:

    {"rules":["Always answer in both languages."],
     "current":{"session":"a","replies":[]},
     "fresh":{"session":"b","withoutSetup":true,"replies":[]}}

Supply only standing rules, one per entry. Add four plain-text replies in probe order to each array. Use opaque session labels. The command reads stdin, prints finding codes and line numbers only, and never persists input. A matching file set indicates local parity only. Pattern checks target English/Chinese, miss paraphrases and sometimes flag legitimate mixed-language text. Review findings manually. No finding establishes account activation. Exit 1 indicates a detected issue, 2 invalid input.

## Default activation acceptance
Use the optional standing instruction after informed opt-in. Review both English and Chinese copies of any bilingual rule. If unavailable, report session scope only. Do not overwrite unrelated settings. Confirm the effective setting before testing.

Test the same neutral question in two fresh chats without naming PARENO. Record the first answer before requesting changes. Then compare name-only activation, explicit immersion rules and a follow-up without reminders. Only the first answers test defaults. A successful follow-up measures continuity within that chat. Repeat after a single bilingual request and after extended dialogue. Keep live outcomes separate from simulated tests. Never count an activation banner as evidence.

The local diagnostic accepts four replies in the original probe order above. A spacing flag is separate from a translation error. The optional immersion renderer takes vetted candidates with sense IDs and optional CEFR levels, never infers a level from identity, and keeps a bounded per-session history. It does not run inside a host unless integrated.
