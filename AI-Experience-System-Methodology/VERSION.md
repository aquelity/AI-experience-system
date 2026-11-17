# AI Experience System Version

## Current Methodology Version

**Current methodology version: `AES-EN-1.0`**

This identifies the complete English methodology package. AI Experience System is created and maintained by Brooks and published as Methodology 01 of the Aquelity Human–AI Operating Methods Series.

The package includes:

- `AGENTS.md`
- `initialization-prompt-for-ai.md`
- `cross-project-merge-prompt-for-ai.md`
- `cross-project-merge-methodology.md`
- `ai-experience-system/`
- `method.json` and `method-profile.schema.json`; the public repository's `scripts/` provides profile generation and checks.
- The outer series seed `assets/series/seed.aqf`, referenced by `method.json.seriesSeedFile`; it is not part of the project experience mirror.

## Version Layering

- Methodology version: identifies rules, prompts, methodology documents, and delivery structure in `AI-Experience-System-Methodology/`.
- AI Experience System baseline version: recorded in `ai-experience-system/00_ai-experience-index.md`, identifying the experience baseline actually used by a project.
- Current methodology: `AES-EN-1.0`, displayed publicly as 1.0. The bundled starter experience baseline is `AES-EN-0.1`, not a user's current personal baseline. The fixed series seed and starter experience remain unchanged.
- Changes only to outer Agent rules, prompts, methodology, README, or delivery structure require a methodology-version bump, not a baseline bump.
- Formal experience additions, revisions, deprecation, or merges require only a baseline-version bump.
- Changes to the inner structure, index structure, ID rules, intake rules, template fields, or incremental mechanism affect methodology execution and require both versions to advance.
- Typographical, formatting, or non-semantic wording fixes in the inner system may advance only the methodology version.
- If it is unclear whether onboarding or AI maintenance behavior changes, treat the change as impactful and advance both.

CLI software has its own version. It is not a third methodology-content version.

## Version Records

| Version | Time | Type | Change Summary |
| ------- | ---- | ---- | -------------- |
| AES-EN-0.1 | 2026-07-10 09:38 | Initial draft | Established agent rules and cross-project merge documents |
| AES-EN-0.2 | 2026-11-12 10:36 | Complete English delivery | Added the inner baseline, initialization prompt, manifest and profile schema; aligned short Agent hooks, shared completion check, incremental maintenance, and structured JSON merge reports |
| AES-EN-0.3 | 2026-11-17 14:08 | Merge-to-distribution version handoff | Verify the existing parent method.json identity, versions, and write authorization; synchronize baselineVersion only after formal changes, leave no-change manifests untouched, and never invent missing metadata; baseline remains AES-EN-0.1 |
| AES-EN-0.4 | 2026-11-17 14:28 | Series seed integration | Include a fixed random key share with identity and digest in the outer package; Chinese and English share the same material; no seed enters project experience mirrors and the experience baseline is unchanged |
| AES-EN-1.0 | 2026-11-17 14:50 | Initial public version numbering | Reset the methodology version to 1.0 as approved by the author; show only methodology version at the top, add social logo badges, third-party notices, and explicit engineering-code licensing; starter experience versions and seed material are unchanged |
