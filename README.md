<h1 align="center">AI Experience System</h1>

<p align="center">
  <a href="README.md">English</a> | <a href="README.zh-CN.md">简体中文</a>
</p>

<p align="center">
  <img alt="Methodology 01" src="https://img.shields.io/badge/Methodology-01-7C3AED">
  <a href="AI-Experience-System-Methodology/VERSION.md"><img alt="Methodology version 1.0" src="https://img.shields.io/badge/Methodology%20Version-1.0-2563EB"></a>
  <a href="https://www.npmjs.com/package/@aquelity/methods"><img alt="CLI version on npm" src="https://img.shields.io/npm/v/%40aquelity%2Fmethods?label=CLI&amp;logo=npm&amp;color=0F766E"></a>
  <img alt="Methodology License CC BY 4.0" src="https://img.shields.io/badge/Methodology%20License-CC%20BY%204.0-2563EB">
  <img alt="CLI License Apache 2.0" src="https://img.shields.io/badge/CLI%20License-Apache--2.0-0F766E">
  <img alt="Languages zh-CN and en-US" src="https://img.shields.io/badge/Languages-ZH--CN%20%7C%20EN--US-16A34A">
  <img alt="Human-AI Operating Methods" src="https://img.shields.io/badge/Human--AI-Operating%20Methods-EA580C">
</p>

<p align="center">Aquelity Human–AI Operating Methods Series · Methodology 01</p>

<p align="center">By Brooks, founder of <a href="https://aquelity.com">Aquelity</a>.</p>

<p align="center"><strong>Methods for humans to operate, govern, and grow with AI.</strong></p>

<!-- AQUELITY:METHOD-PROFILE:EN-US:START -->
<p align="center"><img src="assets/method-profile.en-US.svg" width="840" alt="AI Experience System method profile: AI-first, Human-led decisions; maintenance effort split is an estimate."></p>

This profile describes the current project mirror mode; [view profile details and scoring standards](#method-profile-and-scoring-standards).
<!-- AQUELITY:METHOD-PROFILE:EN-US:END -->

> Does your AI keep getting stuck on the same kind of problem?
>
> Has the same pitfall already been handled, the same command already been worked around, or the same environment issue already been solved, only for the next AI session to search, judge, and retry from scratch?
>
> Have you also found that generic skills and prompts keep piling up, but only a small part of them actually match your projects, environment, and working style?
>
> AI Experience System is built for this problem: it turns the experience repeatedly verified in real AI work into long-term assets that AI can read, route, merge, and reuse.

## Table of Contents

- [3-Minute Start](#3-minute-start)
- [What Does an Experience Entry Look Like?](#what-does-an-experience-entry-look-like)
- [Why You Need Your Own AI Experience System](#why-you-need-your-own-ai-experience-system)
- [How It Differs from AGENTS, Skills, and Automatic Memory](#how-it-differs-from-agents-skills-and-automatic-memory)
- [Method Profile and Scoring Standards](#method-profile-and-scoring-standards)
- [Highlights](#highlights)
- [Installation Options](#installation-options)
- [How to Use](#how-to-use)
- [Directory Structure](#directory-structure)
- [Who Is This For](#who-is-this-for)
- [Feedback and Contributions](#feedback-and-contributions)
- [License](#license)
- [About Aquelity](#about-aquelity)

AI Experience System is a methodology for capturing, retrieving, merging, and reusing experience from AI-assisted work. It helps developers, designers, product managers, creators, and teams turn repeatedly verified AI-assisted work experience into **long-term assets that AI can read, route, and execute**.

This is not a document template invented from theory. It was shaped through **months of real vibe coding, real project development, deep AI collaboration, and repeated troubleshooting**. The agent rules, experience layers, incremental merge workflow, and repeated-exception capture mechanism were all formed after repeated failures, corrections, and re-validation in actual use.

The first version of this repository uses AI-assisted development and engineering tasks as the main examples, but the methodology is not limited to coding. Any workflow that needs long-term reuse of AI working experience, such as product design, UI/UX, presentations, documentation, operations, or market analysis, can build its own experience system with the same structure.

This repository provides the methodology and a starter experience template, not a hosted personal experience library. Users maintain their own accumulated experience and baseline versions after onboarding.

**The current version uses project mirror mode** for both local work and projects used across devices or remote workspaces. Shared baseline mode is planned for a future iteration. See [Why the Initial Release Uses Project Mirrors](#why-the-initial-release-uses-project-mirrors).

## 3-Minute Start

![AI Experience System three-minute onboarding](assets/three-minute-onboarding.en-US.svg)

Both the CLI and manual steps below use project mirror mode.

If you are comfortable with terminal commands, use the CLI:

See the [CLI guide](cli/README.en-US.md) for installation options and the full parameter reference.

```bash
npx @aquelity/methods@latest --ui-lang en-US init ai-experience-system --root "your-long-term-storage-directory" --project "your-project-path" --lang en-US
```

For manual setup:

1. Download `AI-Experience-System-Methodology/` to a long-term local directory.
2. Copy the `ai-experience-system` folder inside that package into your project root—not the outer package folder.
3. Merge the rules from the package's `AGENTS.md` into your Agent rules entry point. Do not overwrite existing project rules.
4. A new project is ready. For an existing project, send the prompt in `initialization-prompt-for-ai.md` to AI for an initial intake from existing context.

## What Does an Experience Entry Look Like?

**An experience entry is not a chat log or a vague suggestion. It is a practice verified in real work that helps AI avoid a recurring pitfall or resolve a problem faster.**

These three examples come from the author’s working experience baseline, with private details removed and some wording shortened. Source IDs are retained for illustration; not every example is bundled into the default template. The goal is to build experience suited to your own environment and workflow.

### 1. Pitfall Guide: prevent damage before taking action

I added this entry after encountering the pitfall myself—not because I anticipated it in advance. While trying to solve an immediate problem, AI treated the version in Git as the reference for “restoring normal behavior,” without first checking whether it was current or whether my working directory contained newer, uncommitted work.

**For me, this is not simply “restoring a file”: recently completed work can be overwritten by an older version, and I have to interrupt development to compare changes and recover content.** I therefore added this warning to the experience system: AI must establish which version is authoritative, check the scope, and obtain explicit approval before acting—not decide on my behalf which work can be discarded.

| ID | Trigger | Required action |
| -- | ------- | --------------- |
| TW-004 | Before restoring or reverting files, cleaning untracked files, deleting files, or force-pushing | First inspect the worktree, target paths, commits, and differences without changing them. The repository version is not necessarily the latest source of truth. Do not restore, delete, or force-push without explicit authorization; even after approval, act only within the confirmed scope |

This entry belongs in the Pitfall Guide. Its purpose is **to trigger a warning before a risky action**, rather than help recover only after damage occurs.

### 2. Short Troubleshooting Experience: match the symptom to a verified fix

If AI reads a Chinese-language file and sees garbled text, it should not start over with the assumption that the file is corrupt. A short entry puts the symptom, environment, handling, and verification together:

| Field | Content |
| ----- | ------- |
| ID | SE-001 |
| Title | Explicitly use UTF-8 when reading text in PowerShell |
| Tags | Windows, PowerShell, encoding |
| Symptom | Reading a text file produces garbled text, question marks, or replacement characters |
| Environment | Windows PowerShell, especially projects with Chinese paths or content |
| Handling | Specify UTF-8 explicitly, for example `Get-Content -LiteralPath 'README.md' -Encoding UTF8`. Check the reading method before concluding that the source file is damaged |
| Verification | Read it again and confirm that Chinese text and special characters display correctly before drawing conclusions. If the issue remains, investigate further rather than claiming a fix |
| Submitted | 2026-07-10 09:38 (Beijing time, UTC+8) |
| Updated by | GPT-5 Codex |

This entry belongs in Short Troubleshooting Experience. It **gives the next AI that encounters the symptom an already-verified path to try**.

### 3. Specialized Experience: preserve the complete workflow for complex tasks

**If a short entry can explain the handling clearly, it does not need to become a specialized document.** Use a specialized entry when correct execution requires multiple decision or action steps, coordination across tools, or explicit boundaries around permissions, backups, verification, and recovery. It can capture a reusable complex task workflow, not just troubleshooting.

**SP-003, “Layered Troubleshooting for pnpm Installation Failures on Windows,”** covers installations that fail—or appear to succeed but leave modules, commands, or type declarations missing.

Reducing it to “reinstall dependencies” would lose essential guidance. AI must record the environment and first real failure, choose the relevant version-resolution, file-locking/linking, or store-import branch, confirm authorization and backup boundaries before moving dependencies or changing configuration, and finally rerun the original failing import, test, or build. **The reusable experience is the complete workflow—decisions, actions, verification, and safety boundaries—not merely a command.**

→ [Read the complete specialized experience example](examples/en-US/SP-003_windows-pnpm-installation-troubleshooting.md)

**Pitfall entries warn before action; short entries resolve clear symptoms; specialized entries guide complex workflows.** AI is not expected to reread them all on every task—the master index routes it to the relevant entry.

## Why You Need Your Own AI Experience System

For many AI users, the core problem is not that the AI is not smart enough. The real problem is that **AI often has to search again, judge again, and try again when it encounters a similar problem**. A tool issue, command behavior, environment constraint, framework pitfall, or platform exception may have already appeared and been solved in your project, but the next AI session can still get stuck, misjudge the cause, and take a long detour.

This repeated trial-and-error slows down project progress and consumes a large amount of context and tokens. In worse cases, AI may misread a tool exception as file corruption, a business-code bug, or an unusable environment, pulling the whole task in the wrong direction.

These problems are also highly dependent on the user’s own environment and project context. Different users have different operating systems, shells, frameworks, design tools, deployment environments, AI models, agent tools, project types, and collaboration styles. Because of these differences, generic experience usually covers only common issues. Its hit rate and reuse value are often limited when applied to one specific user’s real recurring problems.

So the thing that improves long-term AI efficiency is not stacking more generic rules. It is continuously building a **local AI experience system that belongs to you or your team**: recording only the pitfalls, solutions, and workflows that you have actually encountered, verified, and may reuse later, so that AI can gradually inherit your working style, risk awareness, and decision boundaries.

AI Experience System is designed to:

- let AI know what experience is available;
- help AI identify high-risk pitfalls before taking action;
- help AI quickly find the relevant experience when a problem appears;
- let experience from multiple projects flow back, merge, and redistribute;
- keep each experience traceable through IDs, versions, and sources.

It is not a generic knowledge base or a large prompt collection. It is a methodology for continuously building your own AI workflow assets.

## How It Differs from AGENTS, Skills, and Automatic Memory

| Approach | What it mainly solves | Limitation | How AI Experience System is different |
| -------- | --------------------- | ---------- | ------------------------------------- |
| `AGENTS.md` | Fixed project rules and behavior constraints | Not suitable as a continuously growing experience base | Experience can be ID-based, searchable, mergeable, and evolvable |
| Agent Skills | Reusable capabilities and operating workflows | Usually not a personal project pitfall library | Captures local real pitfalls, verified paths, and project experience |
| Automatic memory / MCP | Automatic storage and retrieval of context or knowledge | More complex to deploy, and results may be less transparent | File-based, human-controllable, auditable, and portable |
| AI Experience System | Governance of verified experience | Requires a small amount of maintenance discipline | Designed for long-term reuse, incremental capture, and cross-project merging |

![AI Experience System workflow](assets/ai-experience-system-workflow.en-US.svg)

<!-- AQUELITY:PROFILE-SCORING:EN-US:START -->
## Method Profile and Scoring Standards

The profile at the top describes how the method operates; it is not a certification or ranking. All five dimensions use integer levels from 1 to 5, with a fixed axis order and scale. Higher is not always better, and no overall score is calculated.

Current levels are assessed for project mirror mode only. Planned shared baselines, automatic partitioning, and MCP capabilities are not counted. The human/AI maintenance split is a separate estimate—not measured hours, value contribution, or decision authority.

### Current Profile and Rationale

<p>Primary user: AI-first; key decisions: Human-led; estimated maintenance effort: human 10% / AI 90%.</p>
<p>Scope: Cross-domain, Individual, Multi-project. Characteristics: File-based, Continuous accumulation, Cross-project reuse.</p>
<table>
<thead><tr><th>Dimension</th><th>Level</th><th>Rationale</th></tr></thead>
<tbody>
<tr><td>Automation</td><td>4</td><td>AI handles most routine retrieval, application, and incremental capture; people still initiate and review merging and distribution.</td></tr>
<tr><td>Generality</td><td>4</td><td>The method works across domains. Current examples mainly come from engineering, and not every short-lived task warrants adopting it.</td></tr>
<tr><td>Setup ease</td><td>4</td><td>A small amount of file copying and rule setup gets it running; existing projects also need an initial experience capture.</td></tr>
<tr><td>Maintenance ease</td><td>3</td><td>Incremental experience needs periodic review and merging, followed by updates to project mirrors.</td></tr>
<tr><td>Output longevity</td><td>5</td><td>Verified experience can accumulate over time, remain versioned, and be reused across projects.</td></tr>
</tbody>
</table>
<p>Estimated for a typical individual working across multiple projects, including routine experience maintenance and periodic merging and distribution, but excluding the initial system design. Actual effort varies by project and agent behavior.</p>
<p>The author’s assessment and estimated maintenance split describe the current project mirror mode. They are not measured working hours, shares of value, or decision authority. No overall score is calculated.</p>

### Automation Level

How far routine operation can run autonomously through AI, CLI tools, or the system after initialization.

Excludes the initial design of the method. High automation does not imply AI decision authority or maintenance-free operation.

| Level | Definition |
| ---- | ---- |
| 1 | People do most of the work; AI only assists |
| 2 | People perform most steps; AI handles selected parts |
| 3 | People and AI work together, with recurring manual checkpoints |
| 4 | AI handles most of the process; people intervene at a few checkpoints |
| 5 | Apart from initialization or exceptions, routine operation is largely autonomous |

### Project Generality

The range of project types and work contexts in which the method applies.

This describes breadth, not quality. A specialized method can be excellent while scoring low on generality.

| Level | Definition |
| ---- | ---- |
| 1 | One specific, clearly defined scenario |
| 2 | A narrow professional domain |
| 3 | A whole domain, such as software development |
| 4 | Multiple domains and most knowledge-work projects |
| 5 | Almost any project involving human–AI collaboration |

### Activation Ease

How little effort it takes to go from choosing the method to installing, initializing, configuring, integrating, and using it.

Covers initialization, configuration, and project adaptation—not just software installation.

| Level | Definition |
| ---- | ---- |
| 1 | Extensive learning, design, configuration, and project changes |
| 2 | Substantial manual preparation and customization |
| 3 | Standard configuration plus some project adaptation |
| 4 | Only a small amount of configuration |
| 5 | Ready to use immediately after installation or initialization |

### Maintenance Ease

How little ongoing human effort is needed once the method is running steadily.

Distinct from automation: routine execution may be highly automated while keeping the system useful still requires merging, distribution, and human review.

| Level | Definition |
| ---- | ---- |
| 1 | Frequent, continuous, intensive manual maintenance |
| 2 | Relatively frequent manual maintenance |
| 3 | Periodic human involvement |
| 4 | Occasional maintenance or a few confirmations |
| 5 | Almost no manual maintenance except for exceptions |

### Output Longevity

How long the outputs accumulated through the method can remain useful.

Describes the useful lifespan of outputs, not the value of the method or merely whether outputs can be reused across projects.

| Level | Definition |
| ---- | ---- |
| 1 | Primarily useful for a single task |
| 2 | Primarily useful for one project phase |
| 3 | Useful throughout one complete project lifecycle |
| 4 | Useful over the long term across multiple projects |
| 5 | Can keep accumulating and remain useful to a person or organization over time |
<!-- AQUELITY:PROFILE-SCORING:EN-US:END -->

## Highlights

### 1. Local experience first, not more generic rules

This project encourages users to capture experience from their real workflows instead of importing large amounts of generic skills without filtering. The closer an experience is to your environment, toolchain, project constraints, and AI usage style, the more likely it is to reduce future detours and context noise.

### 2. Let AI know what exists, when it applies, and where to find it

Experience scattered across documents is still hard for AI to use.

This system uses a master index, stable IDs, tags, trigger conditions, and maintenance rules to make experience **routable, referenceable, and executable**. This reduces unnecessary full-document reads and lowers token usage.

### 3. Cover both prevention and troubleshooting

The system has three layers:

- Pitfall Guide: warnings before action, preventing problems before they happen;
- Short Troubleshooting Experience: quick handling for clear recurring issues;
- Specialized Experience: complete workflows for complex scenarios.

This means the system does not only solve problems after they appear. It also helps avoid them in advance.

### 4. Project mirrors work independently and travel with your project

Each project keeps its own readable copy of the experience baseline. This works for local projects on one machine and lets you carry the copy with your project files to another device or remote workspace, reducing reliance on a single external shared directory.

Projects receive experience from one **experience baseline repository**, capture new experience in their own incremental sections, and periodically merge those increments back into the baseline repository. Existing experience can be used independently within each project; cross-project reuse relies on periodic merges and mirror updates.

### 5. Built-in versions, IDs, and incremental sections

Each experience has a stable ID. The methodology version and AI Experience System baseline version are both traceable. Each project keeps an incremental section for new experience waiting to be merged.

This makes experience traceable, reusable, deduplicable, mergeable, and suitable for long-term AI workflows.

## Installation Options

AI Experience System offers CLI and manual installation. **Both use the current project mirror mode**; they are installation options, not different operating modes:

| Option | Best for | What it does |
| ------ | -------- | ------------ |
| CLI installation | Users comfortable with terminal commands | Saves the methodology in your chosen directory, copies the selected-language payload, merges managed Agent rules and completion checks, and records project onboarding state |
| Manual installation | Users who prefer to inspect every file operation | Download the methodology package, copy the runtime directory manually, and merge the agent rules yourself |

### Option 1: CLI Installation

Onboard the first project:

```bash
npx @aquelity/methods@latest --ui-lang en-US init ai-experience-system --root "./AquelityMethods" --project "./your-project" --lang en-US
```

Onboard another project:

```bash
npx @aquelity/methods@latest --ui-lang en-US add-project ai-experience-system --project "./another-project" --lang en-US
```

Check installation status:

```bash
npx @aquelity/methods@latest status
```

Where:

- `--root` selects where to store your Aquelity methodologies. The CLI creates an `Aquelity` folder inside it. The English package is stored at `chosen-directory/Aquelity/Methods/01_AI-Experience-System-Methodology/`; its `ai-experience-system/` folder is your local distributable baseline;
- `--project` is the root directory of the project you want to onboard.

The first language prompt is bilingual. Complete Chinese and English packages are available. These examples select English content with `--lang en-US` and an English interface with `--ui-lang en-US`. For a new unattended installation, also add `--yes`; an existing project can inherit its actual content language. The CLI never silently switches or migrates content languages. See [language selection](cli/README.en-US.md#language-selection) for filtering and safety rules.

### Option 2: Manual Installation

If you do not want to use the CLI, follow the manual onboarding steps below using the complete English package.

## How to Use

AI Experience System has two main maintenance scenarios:

1. **Project onboarding**: introduce the experience system into a specific project, then let AI maintain it according to the rules;
2. **Cross-project experience merge**: have a human actively drive AI to merge incremental experience from multiple projects back into the experience baseline repository.

### Scenario 1: Project Onboarding

#### Step 1: Choose an installation method

Use the CLI command above, or download `AI-Experience-System-Methodology/` to a long-term local directory. Avoid temporary or download folders. Keep this package as your experience baseline repository for future distribution. Check its `VERSION.md` for the methodology version.

#### Step 2: Choose projects that benefit from it

Use it for long-lived or complex projects, recurring AI-assisted work, or workflows involving deployment, permissions, data, cross-platform tools, third-party integrations, or complex design.

One-off demos, tiny scripts, short experiments, and assets with no ongoing maintenance may not justify the extra maintenance and context cost.

#### Step 3: Copy the experience folder to the project root

The CLI does this automatically. For manual setup, copy only the `ai-experience-system` folder inside `AI-Experience-System-Methodology` to the target project root, keeping its name:

~~~text
your-project/
├── ai-experience-system/
│   ├── 00_ai-experience-index.md
│   ├── 01_pitfall-guide.md
│   ├── 02_short-troubleshooting-experiences.md
│   └── specialized-experiences/
└── AGENTS.md or another Agent rules entry point
~~~

The project holds a readable local mirror that can travel with its files.

#### Step 4: Integrate the Agent rules

The CLI creates or updates managed blocks in the project-root `AGENTS.md`. Confirm that your Agent actually reads that file. For manual setup, merge the contents of the package's `AGENTS.md` into existing project rules; do not overwrite them.

Keep one shared `AQUELITY:COMPLETION-CHECKS` region. Each methodology has its own `AQUELITY:CHECK:<method-id>` child block; preserve other methods and handwritten checks. Repeat CLI onboarding is idempotent and updates only this method's blocks. Damaged markers cause a stop, not a guessed repair. Existing unmarked sections are not automatically reorganized. Checks are performed afresh for each task, not permanently ticked.

Standing rules contain triggers, capture signals, classification, and write boundaries. Detailed maintenance rules are in the payload's `00_ai-experience-index.md`, read on demand. All entry paths are relative to the project root regardless of where the Agent rules file lives.

Typical locations:

- Codex: project-root `AGENTS.md`.
- Claude Code: project-root `CLAUDE.md`, or import the rules through it.
- Cursor: the supported project-rules entry, such as `.cursor/rules/`.
- Windsurf, Kilo Code, Roo Code, and Cline: their supported project rules or custom-instructions entry.

The CLI does not automatically configure these tools' private entry points or prove that an Agent loaded the rules.

#### Step 5: Perform an initial intake for an existing project

If the project already has memory, reports, troubleshooting records, or long-term rules, open `initialization-prompt-for-ai.md` in the methodology package and send its prompt to AI in that project.

AI should extract only verified, reusable experience from relevant authorized context and add it to pending incremental sections—not copy entire documents. Skip this step for a new project.

### Scenario 2: Cross-Project Experience Merge

The current version manages cross-project experience through an experience baseline repository, local project mirrors, and incremental merges back into the baseline repository.

#### Core Idea

```text
experience baseline repository
  ↓ distribute
local mirror in project A
local mirror in project B
local mirror in project C
  ↓ incremental return
baseline repository merged into a new version
  ↓ redistribute
projects updated to the new baseline
```

Each project keeps a local mirror. New experience created inside a project first goes into its incremental section. On a regular basis, a human drives AI to collect, filter, deduplicate, assign IDs to, and merge incremental experience from multiple projects back into the experience baseline repository.

#### Why the Initial Release Uses Project Mirrors

The current version uses project mirror mode: each project keeps its own readable copy of the experience baseline, captures new experience locally, and periodically contributes those increments back to the baseline repository. The resulting baseline can then be distributed as needed.

**Project mirror mode is a broadly applicable way to adopt the system.** It works for local projects on one machine, projects used across devices, remote workspaces, and environments with restricted directory access. The experience copy travels with the project files, so each working environment does not need continuous access to the same external directory.

The trade-off is that projects do not automatically receive the latest experience. Increments must be collected, merged into the baseline, and distributed through mirror updates. In return, each project can use its experience copy independently and retain an explicit baseline version.

**Shared baseline mode is planned for a future iteration.** Multiple projects would read the same experience baseline repository, submit new experience to isolated candidate areas, and have it reviewed before promotion to formal experience. For local multi-project workflows with reliable access to one shared directory, this can reduce copy maintenance and distribution work. It also requires directory access configuration, isolated candidate writes, and protection of formal experience.

Both modes follow the same experience-selection and formal-intake principles. Their main differences are where experience is stored and how projects receive updates. **The current rules, prompts, and CLI onboarding flow are designed for project mirror mode; shared baseline mode is not yet fully supported.**

| Aspect | Project mirror mode: available now | Shared baseline mode: planned |
| ------ | --------------------------------- | ----------------------------- |
| Formal experience | Each project keeps a copy | Projects read one baseline repository |
| Updates | Update project mirrors after a merge | Subsequent lookups use the updated baseline |
| Best suited to | Local work, multiple devices, remote workspaces, and restricted environments | Projects with reliable access to one shared center |
| Main overhead | Collecting increments and maintaining and updating copies | Access configuration, write isolation, and center maintenance |

When running a cross-project merge, grant AI access only to the baseline repository and project directories needed for that task. Revoke one-time permissions afterward; there is no need to grant unrelated directory access or unrestricted filesystem access.

For projects on other devices or in remote workspaces, first transfer the pending increments securely to the environment performing the merge, or authorize AI to access the relevant directories. **Project mirror mode does not itself provide automatic cross-device synchronization.**

#### Suggested Merge Frequency

- High-frequency development: every 2 weeks to 1 month;
- Medium-frequency development: every 1 to 2 months;
- Low-frequency maintenance: every 2 to 4 months;
- Before a project is completed or paused: run a closing merge.

The experience system is not a log system and does not need to be merged every day. Merge only when a project has accumulated incremental experience worth reusing.

#### Step 1: Copy the merge prompt

Open `cross-project-merge-prompt-for-ai.md` in the methodology package and copy the prompt.

#### Step 2: Fill in baseline and project paths

Point every path to the inner `ai-experience-system` directory, not just a project root. For example:

~~~text
Experience baseline repository:
D:\AI-Experience-Source\AI-Experience-System-Methodology\ai-experience-system

Project payloads:
D:\Projects\AppA\ai-experience-system
D:\Projects\AppB\ai-experience-system
~~~

On macOS or Linux, use paths such as `/Users/you/projects/app-a/ai-experience-system`. AI reads the merge methodology from the baseline directory's parent. The prompt requires a JSON report saved outside the distributed payload; review it and the actual changes.

#### Step 3: Distribute the confirmed new baseline

After reviewing the merge, copy the baseline package's inner `ai-experience-system` folder back to each project's root, replacing its old mirror. Confirm first that each project's increments have been merged or safely retained; never overwrite unmerged work or unrelated project files.

For projects onboarded and registered through the CLI, preview distribution with `npx @aquelity/methods@latest --ui-lang en-US sync-all ai-experience-system --dry-run`, then apply with `npx @aquelity/methods@latest --ui-lang en-US sync-all ai-experience-system --yes`. Local increments or other edits still require project-specific snapshot confirmation; `--yes` does not bypass it. Preview one project with `npx @aquelity/methods@latest --ui-lang en-US sync-project ai-experience-system --project "your-project-path" --dry-run`. See the [CLI guide](cli/README.en-US.md#baseline-distribution) for backup and recovery boundaries. Distribution uses each project’s actual content language and its corresponding local baseline.

## Directory Structure

```text
ai-experience-system/
├── LICENSE
├── NOTICE.md
├── VERSION.md
├── cli/                # Installation, onboarding, status, and distribution; assets/dist are generated
│   ├── README.md
│   ├── README.en-US.md
│   ├── catalog/
│   └── src/
├── examples/           # Public README examples, not automatically added to the template
│   ├── zh-CN/
│   └── en-US/
├── assets/
│   ├── ai-experience-system-workflow.zh-CN.svg
│   ├── ai-experience-system-workflow.en-US.svg
│   ├── three-minute-onboarding.zh-CN.svg
│   └── three-minute-onboarding.en-US.svg
├── README.md
├── README.zh-CN.md
├── AI-Experience-System-Methodology/
│   ├── VERSION.md
│   ├── AGENTS.md
│   ├── initialization-prompt-for-ai.md
│   ├── method.json
│   ├── method-profile.schema.json
│   ├── cross-project-merge-prompt-for-ai.md
│   ├── cross-project-merge-methodology.md
│   └── ai-experience-system/
│       ├── 00_ai-experience-index.md
│       ├── 01_pitfall-guide.md
│       ├── 02_short-troubleshooting-experiences.md
│       └── specialized-experiences/
│           ├── SP-000_specialized-experience-template.md
│           └── SP-001_remote-command-escaping.md
└── AI经验体系方法论/
    ├── VERSION.md
    ├── method.json
    ├── method-profile.schema.json
    ├── AGENTS.md
    ├── 初始化提示词_AI用.md
    ├── 跨项目合并提示词_AI用.md
    ├── 跨项目合并方法论.md
    └── AI经验体系/
        ├── 00_AI经验总索引.md
        ├── 01_避坑指南.md
        ├── 02_问题处理短经验.md
        └── 专项经验/
            ├── SP-000_专项经验模板.md
            └── SP-001_远端命令多层转义排查.md
```

## Who Is This For

Suitable for:

- individuals who use AI long-term for development, design, documentation, or product work;
- users of agent tools such as Codex, Workbuddy, Qoder, TRAE, Antigravity, Cursor, Kilo Code, Roo Code, Cline, and Claude Code;
- people maintaining multiple projects who want experience to be reusable across projects;
- people switching between local work, remote workspaces, or different devices;
- people who want to turn AI workflows from one-off conversations into long-term assets.

Not suitable for:

- one-off temporary tasks;
- users who do not want to maintain any rules or documents;
- projects that are very small and will not be iterated long-term;
- users who want something plug-and-play but do not want to capture their own experience.

## Feedback and Contributions

Please use [Issues](https://github.com/aquelity/AI-experience-system/issues) to report problems, share your experience, or suggest improvements. **This project does not accept pull requests (PRs).** All changes are evaluated and implemented by the maintainer. See [Contributing guidelines](CONTRIBUTING.md).

## License

The methodology, documentation, templates, and example files in this project are licensed under CC BY 4.0 unless otherwise stated. See [LICENSE](LICENSE).

Software code under `cli/`, `scripts/`, and `tests/` is licensed under Apache License 2.0. See [cli/LICENSE](cli/LICENSE), [scripts/LICENSE](scripts/LICENSE), and [tests/LICENSE](tests/LICENSE). Documentation in those directories and methodology content bundled inside the npm package remain licensed under CC BY 4.0.

Third-party dependencies, icons, and trademarks remain subject to their respective licenses or usage rules. This project's licensing notices do not replace third-party terms.

Copyright © 2026 Brooks.

“Aquelity”, “淡泊湖科技”, related names, marks, logos, and visual identities are not included in the license grant. See [NOTICE.md](NOTICE.md).

Unless otherwise stated, use of this project does not imply official approval, partnership, sponsorship, or endorsement by Brooks, Aquelity, or Danbohu Technology.

## About Aquelity

AI Experience System is created and maintained by Brooks. It is the first open-source methodology in the Aquelity Human–AI Operating Methods Series.

Aquelity is the brand used by Danbohu Technology for international and open-source communities. Danbohu Technology focuses on applying AI and lightweight software tools to real life and work scenarios, using software as a medium to bring warmth to everyday life through technology. Learn more at the [Aquelity website](https://aquelity.com) and the [Danbohu Technology website](https://danbohu.com).

This project comes from months of real AI collaboration and project practice by Brooks. Its goal is to help users turn repeated AI-work pitfalls, verified paths, and collaboration rules into long-term reusable experience assets.

Business inquiries: [brooks@aquelity.com](mailto:brooks@aquelity.com)

### Connect with us

[![X · @AquelityTech](https://img.shields.io/badge/X-%40AquelityTech-000000?style=flat-square&logo=x&logoColor=white)](https://x.com/AquelityTech)
[![Reddit · r/aquelity](https://img.shields.io/badge/Reddit-r%2Faquelity-FF4500?style=flat-square&logo=reddit&logoColor=white)](https://www.reddit.com/r/aquelity/)
