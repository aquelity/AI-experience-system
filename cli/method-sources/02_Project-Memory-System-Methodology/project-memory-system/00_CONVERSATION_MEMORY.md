# Project decision evolution and history

Purpose: preserve the background, trade-offs, evolution, and rejected-approach immunity behind decisions, so later AI sessions do not repeat rejected suggestions without context.

## 0. Decision documentary entry point

### 0.1 Responsibility

This file preserves long-term decision evolution. It does not replace current truth in `00_PROJECT_CONTEXT.md`. It explains why the project originally chose an approach, what problems emerged, what concerned the owner, what was rejected, and why the current conclusion holds.

Do not record routine logs, every commit/review/test, temporary discussions with no long-term effect, or active debt and future-plan status.

### 0.2 Key decision history index

Keep IDs, topics, and locations only, not full conclusions or narratives. Each real history corresponds to a current-context decision. Leave the empty state if there are none.

| Decision ID | Topic | Full history location | Current conclusion |
| ----------- | ----- | --------------------- | ------------------ |
| None yet | None yet | None yet | None yet |

### 0.3 Entry format

The example below is not a real decision. Place each full entry in exactly one of sections 1–4, by topic. Indexes, concerns, and the immunity list reference that location. Do not duplicate a DEC across topics.

For a first decision without an earlier alternative, background, reasons, source, and a current-conclusion reference may be enough. Do not invent problems, revisions, or immunity warnings. If an approach really was rejected, preserve the reason and the warning.

#### DEC-<DOMAIN>-<NUMBER> Decision title: evolution

**First documented decision**: The earliest evidenced approach, background, and constraints.

**Basis / source**: Existing confirmation, project materials, or verification evidence. Mark unknown sources or dates as pending confirmation.

**Problems encountered, if any**: Facts, risks, costs, experience, or platform rules that made the earlier approach unsuitable.

**Subsequent changes, if any**: Actual corrections, reductions, or replacements; do not manufacture a change.

**Owner's concern at the time**: Relevant goals, experience, cost, quality, operational, or security considerations; exclude unrelated private information.

**Current conclusion reference**: Link to the corresponding DEC in `00_PROJECT_CONTEXT.md`. Maintain the current conclusion there, not as another competing version here.

**Rejected-approach immunity reminder, when applicable**: What future AI must not recommend again without justification, and why. Keep the full evidence in this entry; the immunity list contains only a short reminder and a reference.

## 1. Project origin and goal evolution

Use existing evidence for why the project started, early goals/audience/collaboration assumptions, delivery or business assumptions if relevant, and what changed or remains valid. Do not invent history that is unavailable.

## 2. Direction changes

Record relevant audience, scope, creative direction, format, product positioning, business-model, or market changes. Software form-factor changes are optional examples. Explain the trigger and reference the current conclusion. If a full narrative already exists under another topic, link rather than duplicate it.

## 3. Structure, tools, and ways of working

Record actual changes in phases, content structure, collaboration and responsibilities, tools, formats, and external dependencies with the trade-off behind them. Software architecture, data storage, AI calls, and rejected middleware are optional examples. State why earlier tools or processes were retired.

## 4. Long-term risk and cost changes

Use relevant constraints that affected long-term direction or delivery: budget, schedule, people, equipment, copyright, security, privacy, quality, platform rules, AI calls, subscriptions, storage, or other resources. Login, permissions, payments, review, risk controls, and graceful degradation are software examples only. Do not introduce unrelated fields or extra systems to fill examples.

## 5. Owner concern index

Use short references; full reasons belong in the decision history. This does not replace existing planning or personal reminder materials and does not require creating any. Leave the empty row when there are no entries.

| Topic | Owner concern | Current location | Needs an existing personal reminder entry? |
| ----- | ------------- | ---------------- | ----------------------------------------- |
| None yet | None yet | None yet | None yet |

## 6. Rejected-approach immunity list

Record approaches that look plausible but have been rejected on evidence or explicit owner confirmation. Each row contains a one-sentence reminder and references. Full rejection reasoning belongs in the DEC history; the current conclusion belongs in current context, not as another long narrative here.

| Rejected approach | One-sentence immunity reminder | Current conclusion | History evidence (DEC / location) |
| ----------------- | ------------------------------ | ------------------ | -------------------------------- |
| None yet | None yet | None yet | None yet |

## 7. Maintenance rules

- Check that an entry changes long-term judgment before adding it.
- Do not create a long historical narrative with no corresponding current-context conclusion.
- Maintain one full evolution entry per decision; append later changes there.
- Do not paste full process reports.
- Do not describe a rejected approach as though it remains an available option.
- If a rejected approach becomes valid again, first update current context, then explain the new evidence here.
- Resolve conflicts with current instructions or verified facts under the index's gap rules; do not silently rewrite an approved decision to erase the conflict.
- Replace examples and empty rows only where real content is written. Mark unknowns as pending confirmation and follow the index's sensitive-information boundaries.
