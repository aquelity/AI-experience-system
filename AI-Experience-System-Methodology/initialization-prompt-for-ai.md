# AI Experience System Initialization Prompt

Use this prompt for the first experience intake when introducing `ai-experience-system/` into a project already in progress. A new project does not need to run it.

Before use, confirm that the `ai-experience-system` folder has been copied to the current project root and that the package's `AGENTS.md` rules have been merged into the Agent's project rules.

## Initialization Prompt

Send the following to AI:

Please initialize AI Experience System for this project and perform the first experience intake if needed.

1. Read the project's Agent rules first to confirm how it uses `ai-experience-system/`.
2. Read `ai-experience-system/00_ai-experience-index.md` for goals, versions, IDs, and maintenance rules.
3. Confirm the project root contains:
   - `ai-experience-system/00_ai-experience-index.md`
   - `ai-experience-system/01_pitfall-guide.md`
   - `ai-experience-system/02_short-troubleshooting-experiences.md`
   - `ai-experience-system/specialized-experiences/`
4. Do not overwrite existing experience.
5. If an older system is present, analyze structural differences and report a migration proposal first. Do not delete or rewrite it.
6. Fill the index's “Experience Applicable to This Project” table using the actual technology stack, tools, deployment approach, and high-risk scenarios.
7. Determine whether this is mid-project onboarding:
   - For a new project, confirm structure and applicability only.
   - If AI memory, development or test reports, troubleshooting records, rules, long-term context, or historical pitfalls already exist, perform the first intake.
8. Limit reading before intake: read only directly relevant files in the current project that the Agent is already authorized to access. Do not read `.env`, secrets, database exports, user data, or unrelated business files.
9. Select only verified experience likely to be reused, useful for prevention, diagnosis, or workflows, free of secrets, account details, customer data, or sensitive internal paths, and not merely routine project logs.
10. Write eligible entries to pending increments:
    - Pitfalls: the incremental section of `01_pitfall-guide.md`.
    - Short experience: the incremental section of `02_short-troubleshooting-experiences.md`.
    - Complex workflows: `specialized-experiences/INC-SP-xxx_title.md`.
    - Synchronize the pending increment index in `00_ai-experience-index.md`.
11. Handle empty-section comments:
    - Remove the relevant “No incremental … yet” comment when adding the first real entry.
    - Continue incremental IDs sequentially.
    - Do not leave empty comments alongside real entries or merge the comments themselves.
    - If nothing is eligible, keep the comments; do not fabricate entries to remove them.
12. Report the confirmed baseline version, applicable high-risk categories, older experience requiring migration, whether first intake was performed, new increment IDs, and how AI will maintain increments here afterward.

Constraints:

- Do not import ordinary project documents wholesale into the experience system.
- Do not fabricate entries to fill a template or delete existing experience.
- Do not turn non-reusable project details into general experience.
- All additions must enter pending incremental sections first.
- Extract reusable experience rather than copying entire memory files, reports, or rules.
