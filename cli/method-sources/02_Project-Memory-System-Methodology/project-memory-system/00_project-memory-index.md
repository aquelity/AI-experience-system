# Project memory index and maintenance rules

## 1. Stable entry points

This directory has one entry index and two primary memories. The index routes reading and maintenance; the two primary files preserve current truth and decision history separately. Do not create another primary memory for every module, page, interface, or workstream.

Use the system to carry memory across sessions, preserve trade-offs across multiple discussions, or support continued iteration across project phases. These are separate use cases, not cumulative requirements, and switching sessions is not a prerequisite.

| File | Responsibility | When to use |
| ---- | -------------- | ----------- |
| `00_project-memory-index.md` | Reading routes and maintenance rules | Read first to choose the right primary memory |
| `00_PROJECT_CONTEXT.md` | Current truth, rules in force, effective conclusions | Determine what governs now |
| `00_CONVERSATION_MEMORY.md` | Decision documentary, evolution, rejected-approach immunity | Understand why the project chose this path and rejected another |

The value is not collecting more text. It is preventing a later AI from recommending an already rejected approach without understanding the original trade-off. Current context is the project's present rulebook; decision history is its documentary.

This system does not replace existing project rules, tasks, planning and reminder materials, test/review/acceptance evidence, configuration references, or external service and delivery agreements. Refer only to materials that actually exist. Do not require extra systems to use memory. Software, writing, design, and other projects should use only relevant examples and fields.

## 2. Responsibilities of the two primary memories

### 2.1 Current context

`00_PROJECT_CONTEXT.md` stores current effective conclusions and their actual status. A long-term decision includes its ID, current conclusion, source or basis, effective date or phase, and implementation/verification status when execution is involved.

Add a retired approach, reason, and historical reference only when they really exist. A first decision does not need a fictitious predecessor. Approved direction is not implementation; completed work is not proof of external acceptance.

Maintain the full current conclusion once. Indexes and other sections link to it. Do not treat retired alternatives in old materials as current options. Resolve conflicts under section 6 rather than assuming either memory or the implementation must be correct.

### 2.2 Decision history

`00_CONVERSATION_MEMORY.md` stores decision evolution: the first documented decision, its sources, problems and corrections when real, the project owner's relevant concerns, and a reference to the current conclusion.

A first decision may contain only its background, reasoning, source, and current-conclusion reference. Do not manufacture an A-to-B narrative. Maintain one full history per decision; quick indexes, concern indexes, and the rejected-approach immunity list contain only short reminders and references.

## 3. Decision identifiers

Use `DEC-<DOMAIN>-<NUMBER>`. Domain codes classify decisions; they do not require separate files. Enable only those relevant to the project.

| Code | Domain |
| ---- | ------ |
| GLOBAL | Project-wide rules, AI collaboration, delivery discipline |
| PRODUCT | Direction, audience, experience, business model where applicable |
| AUTH | Authentication, accounts, permissions |
| USER | User profiles, identity, privacy, personal data |
| PAY | Payments, refunds, subscriptions, financial settlement |
| BILLING | Pricing, plans, billing cycles, entitlement duration |
| ENT | Entitlements, points, memberships, tasks, promotions |
| CONTENT | Content, works, editors, publishing |
| STORAGE | Files, images, object storage, CDN |
| RISK | Risk controls, verification, rate limits, abuse prevention |
| ADMIN | Administrative and operational tools |
| NOTIFY | Email, push, in-app notifications |
| DATA | Analytics, reports, exports |
| AI | Models, prompts, generation, AI cost |
| INFRA | Deployment, caching, networks, infrastructure |
| INTEGRATION | External services, platform integration, public interfaces |

Software-specific codes are optional examples, not obligations for other projects.

## 4. Key decision index

After initialization, list only real IDs, topics, and locations. Keep conclusions, reasoning, and verification status in the primary memories. Leave the empty state when there are no long-term decisions.

| Decision ID | Topic | Current conclusion | Decision history |
| ----------- | ----- | ------------------ | ---------------- |
| None yet | None yet | None yet | None yet |

## 5. When and where to update

At the end of a project phase, iteration, or important correction, assess long-term value. Record a change when it alters direction, structure, collaboration, important constraints, resources, delivery standards, or core experience; rejects an apparently reasonable but risky approach; preserves a relevant long-term owner concern; or incorporates review, audit, test, or real-user evidence that changed strategy.

Do not record routine fixes, ordinary test results, one-off integration details, implementation steps with no long-term effect, or process logs that future judgment does not need. Active debt, future plans, reminders, and task lists belong in existing planning materials, not primary memory. Reasons for a constraint that already affects a decision may still belong in memory.

| Change | Destination |
| ------ | ----------- |
| Current effective conclusion | `00_PROJECT_CONTEXT.md` |
| Actual evolution or a rejected approach | `00_CONVERSATION_MEMORY.md` |
| Real decision ID or index/covered-version reference changes | This index |
| Conflict with current instructions or verified facts | Follow section 6 and record the gap in current context |

## 6. Unresolved gaps

First separate approved intent from actual completion. Record the observation, evidence, and open question. Do not assume old memory is correct or infer that a decision expired merely because the implementation differs.

Do not modify implementation, data, configuration, creative work, deliverables, or approved decisions just to eliminate a discrepancy. Ordinary stale memory may be corrected with sufficient evidence and an explicit source. A change in direction, constraints, or a key trade-off requires the project owner's confirmation.

| Gap | Meaning | Handling |
| --- | ------- | -------- |
| Documentation ahead of facts | An approved target is not yet implemented or delivered | Record intent and actual status separately |
| Documentation behind facts | Verified facts changed, memory did not | Preserve evidence; update routine stale facts, confirm decision changes |
| Actual status unknown | Materials exist but completion, publication, or operation is unverified | Keep unknown; do not infer success |
| External closure pending | A partner, platform, reviewer, or real environment must still verify | State the gap; local completion is not external acceptance |
| Project decision pending | Direction, scope, business, or experience remains undecided | Ask the project owner |

Use the existing gap table in `00_PROJECT_CONTEXT.md` first. Reference an existing analysis or task when needed; do not require a new report for ordinary discrepancies. Production verification applies only to projects that actually have such an environment.

## 7. Examples, empty states, and sensitive information

- When adding real content, replace instructions and examples in that area and remove its obsolete “None yet” row. Leave a clear empty state elsewhere; do not invent content to fill the template.
- `DEC-<DOMAIN>-<NUMBER>` is an example, not an actual decision. Index only real entries. Mark unknown dates, sources, or history as pending confirmation; do not reconstruct a past that is not evidenced.
- Maintain memory content, sources, and decision evolution directly, without a separate per-edit document revision table. Do not inherit another project's history or this methodology's development records.
- Necessary project-private background and decisions are allowed. Passwords, tokens, keys, real customer privacy, and unrelated third-party personal data are not.
- Use only necessary, safe references to sensitive material, not sensitive values. A filename or path must not itself disclose secrets or unrelated privacy.

## 8. Prohibited shortcuts

- Do not freeze these two primary memories and create a parallel “current” set.
- Do not create a separate primary memory for each module.
- Do not paste full development or process reports into memory.
- Do not delete the only evidence for old decisions to save tokens.
- Do not present retired history as current fact.
- Do not present approved targets as completed without relevant evidence.
- Do not place active debt, plans, or personal task lists in primary memory, or require extra systems for them.
- Do not treat a one-off chat conclusion as a long-term decision unless it changes the project's future direction.
