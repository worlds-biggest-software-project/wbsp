# Implementation Plan: TypeScript CLI File Change Analyzer

**Branch**: `001-typescript-cli-change-analyzer` | **Date**: 2026-05-03 | **Spec**: [spec.md](./spec.md)  
**Input**: Feature specification from `specs/001-typescript-cli-change-analyzer/spec.md`

## Summary

Build a TypeScript CLI tool (`check-changes.ts`) that accepts a target directory and a layers directory, runs `git status --porcelain` inside the target directory to discover changed files, evaluates each changed file against an ordered rule registry, and prints a classified report to stdout. The initial version ships with one built-in rule (`@wbsp-override` tag detection) and is designed so additional rules can be added by appending to a single array.

## Technical Context

**Language/Version**: TypeScript 5 / Node.js 20+  
**Primary Dependencies**: `tsx` (runtime), Node built-ins (`fs`, `path`, `child_process`)  
**Storage**: N/A — read-only filesystem access for file header inspection  
**Testing**: Node built-in `assert` or `vitest` (lightweight, zero-config)  
**Target Platform**: macOS / Linux developer workstation or CI  
**Project Type**: CLI tool (standalone script)  
**Performance Goals**: Analyze 100 changed files in under 10 seconds  
**Constraints**: No modification of target files; output to stdout only; errors to stderr  
**Scale/Scope**: Single developer tool; handles typical git working-tree sizes (tens to hundreds of changed files)

## Constitution Check

No project constitution has been defined for this project. No gates to evaluate.  
*Post-design check*: No violations identified — tool is purely additive, read-only, and self-contained.

## Project Structure

### Documentation (this feature)

```text
specs/001-typescript-cli-change-analyzer/
├── plan.md              # This file
├── research.md          # Phase 0 output
├── data-model.md        # Phase 1 output
├── quickstart.md        # Phase 1 output
├── contracts/
│   └── cli-contract.md  # Phase 1 output
└── tasks.md             # Phase 2 output (/speckit-tasks — not yet created)
```

### Source Code (bin/)

```text
bin/
├── check-changes.ts     # CLI entry point — arg parsing, orchestration, output
├── src/
│   ├── git.ts           # runGitStatus(targetDir): ChangedFile[]
│   ├── rules.ts         # RULES registry + built-in wbsp-override rule
│   └── analyzer.ts      # analyzeFiles(files, rules): AnalysisResult[]
├── package.json         # { "type": "module", tsx dev dependency }
└── tsconfig.json        # strict TypeScript config targeting Node 20
```

**Structure Decision**: Single flat package in `bin/`. The entry point is `check-changes.ts` at the root of `bin/`; supporting modules live in `bin/src/`. This keeps CLI invocation simple (`tsx check-changes.ts ...`) while separating concerns into three focused modules.

## Implementation Phases

### Phase 1 — Core CLI (P1 story)

Deliver `git.ts`, `check-changes.ts`, and the minimal rule engine so the tool can report changed files.

1. Create `bin/package.json` and `bin/tsconfig.json`
2. Implement `src/git.ts`: spawn `git status --porcelain` in target dir, parse output into `ChangedFile[]`
3. Implement `src/rules.ts`: define `Rule` and `ChangedFile` types; create `RULES` array with the `wbsp-override` rule and its handler
4. Implement `src/analyzer.ts`: `analyzeFiles()` — reads file headers, evaluates rules, returns `AnalysisResult[]`
5. Implement `check-changes.ts`: parse argv, validate dirs, call git + analyzer, print output, exit codes
6. Manual smoke test against `../target` directory

### Phase 2 — Robustness & Error Handling (P3 story)

7. Handle binary files (catch read errors, mark as skipped)
8. Handle deleted files (skip header read, mark as skipped)
9. Validate git availability (`git --version` check on startup)
10. Validate targetDir exists and is a git repo (`git -C <dir> rev-parse --is-inside-work-tree`)
11. `--help` flag and usage message

### Phase 3 — Extensibility Verification (P2 story)

12. Add a second stub rule (`@wbsp-generated`) to verify the rule engine is genuinely extensible without touching existing rule code
13. Remove stub rule (or keep as example in comments)

## Key Design Decisions (from research.md)

- **Git query**: `spawnSync('git', ['status', '--porcelain'], { cwd: targetDir })` — no npm dependency
- **Tag matching**: substring search across first 5 lines of file
- **Rule engine**: ordered array of `Rule` objects; first match wins; handler prints one line
- **TypeScript runner**: `tsx` — zero build step needed

## Complexity Tracking

No constitution violations.
