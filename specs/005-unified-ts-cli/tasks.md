# Tasks: Unified TypeScript CLI

**Input**: Design documents from `specs/005-unified-ts-cli/`
**Prerequisites**: plan.md, spec.md, research.md, data-model.md, contracts/cli-contract.md

**Organization**: Tasks are grouped by user story to enable independent implementation and testing.

## Format: `[ID] [P?] [Story] Description`

- **[P]**: Can run in parallel (different files, no dependencies on incomplete tasks)
- **[Story]**: Which user story this task belongs to (US1–US4)

---

## Phase 1: Setup

**Purpose**: Confirm baseline behaviour before refactoring.

- [x] T001 Confirm baseline: run `npx tsx check-changes.ts` and `npx tsx apply-layers.ts` from `scripts/` and record their output for smoke-test comparison

---

## Phase 2: Foundational — Subcommand Router (US4)

**Purpose**: Create the `wbsp.ts` entry point with routing and top-level help. All user story phases depend on this being in place before testing through the unified CLI.

**⚠️ CRITICAL**: No user story smoke-testing through `wbsp.ts` can begin until this phase is complete.

- [x] T002 Create `scripts/wbsp.ts` with top-level subcommand routing: parse `process.argv[2]` as subcommand; print top-level help listing `check`, `apply`, `compare` on `--help` or no args (exit 0); exit 1 with stderr error naming the unknown command on unrecognised subcommand; stub each of the three subcommands with a `process.stderr.write('not yet implemented\n'); process.exit(1)` placeholder

**Checkpoint**: `npx tsx wbsp.ts --help` prints subcommand list; `npx tsx wbsp.ts unknowncmd` prints error and exits 1

---

## Phase 3: User Stories 1 & 2 — Check and Apply Subcommands (Priority: P1) 🎯 MVP

**Goal**: Make `wbsp check` and `wbsp apply` work identically to the standalone scripts by extracting their logic into importable modules and wiring them into the router.

**Independent Test (US1)**: `npx tsx wbsp.ts check <targetDir> <layersDir>` produces identical output and file layout to the pre-refactor `npx tsx check-changes.ts` baseline.

**Independent Test (US2)**: `npx tsx wbsp.ts apply <layerDir> <verifyDir>` produces identical output and exit code to the pre-refactor `npx tsx apply-layers.ts` baseline.

### Implementation

- [x] T003 [P] [US1] Create `scripts/src/check-cmd.ts`: copy the entire `main()` body from `scripts/check-changes.ts` into `export function runCheck(args: string[]): void`; replace the single `process.argv.slice(2)` reference with the `args` parameter; copy all required imports to this new file
- [x] T004 [P] [US2] Create `scripts/src/apply-cmd.ts`: copy the entire `main()` body from `scripts/apply-layers.ts` into `export function runApply(args: string[]): void`; replace the single `process.argv.slice(2)` reference with the `args` parameter; copy all required imports to this new file
- [x] T005 [P] [US1] Replace the body of `scripts/check-changes.ts` with a two-line shim: `import { runCheck } from './src/check-cmd'` and `runCheck(process.argv.slice(2))`
- [x] T006 [P] [US2] Replace the body of `scripts/apply-layers.ts` with a two-line shim: `import { runApply } from './src/apply-cmd'` and `runApply(process.argv.slice(2))`
- [x] T007 [US1] Wire check subcommand into `scripts/wbsp.ts`: add `import { runCheck } from './src/check-cmd'`; replace the `check` stub with `runCheck(process.argv.slice(3))`
- [x] T008 [US2] Wire apply subcommand into `scripts/wbsp.ts`: add `import { runApply } from './src/apply-cmd'`; replace the `apply` stub with `runApply(process.argv.slice(3))`

**Checkpoint**: `wbsp check` and `wbsp apply` both match their baseline output; standalone shims also still work

---

## Phase 4: User Story 3 — Compare Subcommand (Priority: P2)

**Goal**: New `compare` subcommand that recursively diffs two directories, excluding `node_modules` and `prisma` at any depth, and reports `+`/`-`/`~` prefixed lines.

**Independent Test (US3)**: Run `npx tsx wbsp.ts compare <sameDir> <sameDir>` → `0 difference(s)`, exit 0. Add a file to targetDir → `+ relPath`, exit 1. Modify a shared file → `~ relPath`, exit 1. File under any `node_modules/` → not reported.

### Implementation

- [x] T009 [US3] Create `scripts/src/compare-cmd.ts` with the following:

  1. `const EXCLUDED_DIRS = new Set(['node_modules', 'prisma'])`
  2. `function walkDir(root: string): string[]` — calls `fs.readdirSync(root, { recursive: true, withFileTypes: true })`, filters to files only, converts each `Dirent` to a forward-slash relative path, skips any path whose segments contain a name in `EXCLUDED_DIRS`, returns the sorted array
  3. `export function runCompare(args: string[]): void`:
     - Validate two positional args; print usage and `process.exit(1)` if missing
     - Validate both directories exist; write to stderr and `process.exit(1)` if either missing
     - Walk both dirs to produce `targetPaths` and `verifyPaths` as `Set<string>`
     - Compute `targetOnly` (in target not verify), `verifyOnly` (in verify not target), `inBoth` (in both)
     - For each path in `inBoth`, read both files as `Buffer` with `fs.readFileSync`; collect paths where `Buffer.compare()` returns non-zero into `modified`
     - Collect all differences: prefix `+` for `targetOnly`, `-` for `verifyOnly`, `~` for `modified`; sort by relPath; print one per line
     - Print summary: `N difference(s): X target-only, Y verify-only, Z modified` (or `0 difference(s)` if clean)
     - `process.exit(0)` if zero differences; `process.exit(1)` if any

- [x] T010 [US3] Wire compare subcommand into `scripts/wbsp.ts`: add `import { runCompare } from './src/compare-cmd'`; replace the `compare` stub with `runCompare(process.argv.slice(3))`

**Checkpoint**: All three subcommands functional; `wbsp compare` correctly reports `+`, `-`, `~` lines and excludes `node_modules`/`prisma` paths

---

## Phase 5: Polish & Cross-Cutting Concerns

**Purpose**: Type safety, full smoke-test validation, backward-compat verification.

- [x] T011 Run `npm run check` (tsc --noEmit) from `scripts/` and fix all type errors until it exits 0
- [x] T012 Smoke test `wbsp check`: run `npx tsx wbsp.ts check <targetDir> <layersDir>` against the git repo used in T001 baseline and confirm output is identical (same classified/unclassified counts, same file paths, same exit code)
- [x] T013 [P] Smoke test `wbsp apply`: run `npx tsx wbsp.ts apply <layerDir> <verifyDir>` and confirm output and applied files match the T001 baseline
- [x] T014 [P] Smoke test `wbsp compare` — five scenarios: (a) identical dirs → `0 difference(s)`, exit 0; (b) file added to targetDir → `+ relPath`, exit 1; (c) file removed from targetDir (exists in verifyDir only) → `- relPath`, exit 1; (d) shared file content modified → `~ relPath`, exit 1; (e) file under `node_modules/` in targetDir → not reported
- [x] T015 [P] Smoke test backward-compat shims: confirm `npx tsx check-changes.ts <targetDir> <layersDir>` and `npx tsx apply-layers.ts <layerDir> <verifyDir>` both produce the same output as the T001 baseline
- [x] T016 Smoke test help and routing: (a) `npx tsx wbsp.ts --help` prints all three subcommands, exit 0; (b) `npx tsx wbsp.ts` with no args prints same help, exit 0; (c) `npx tsx wbsp.ts unknowncmd` prints error naming the unknown command, exit 1; (d) `npx tsx wbsp.ts check --help` prints check-specific usage, exit 0

---

## Dependencies & Execution Order

### Phase Dependencies

- **Setup (Phase 1)**: No dependencies — start immediately
- **Foundational (Phase 2)**: Depends on Phase 1 — blocks unified CLI smoke-testing for all user stories
- **US1+US2 (Phase 3)**: Depends on Phase 2; T003 and T004 are independent of each other and can run in parallel
- **US3 (Phase 4)**: Depends on Phase 2; independent of Phase 3
- **Polish (Phase 5)**: Depends on Phase 3 and Phase 4 both complete

### User Story Dependencies

- **US1 (P1)**: Can start after Phase 2; no dependency on US2 or US3
- **US2 (P1)**: Can start after Phase 2; no dependency on US1 or US3 — can run in parallel with US1
- **US3 (P2)**: Can start after Phase 2; independent of US1 and US2
- **US4 (router)**: Implemented in Phase 2 (foundational)

### Within Each User Story

- Extract module (`src/*-cmd.ts`) before shimming standalone script
- Shim standalone script before smoke testing backward compat
- Wire into `wbsp.ts` before smoke testing via unified CLI

### Parallel Opportunities

- T003 and T004 can run in parallel (different files, same phase)
- T005 and T006 can run in parallel (different files, same phase)
- T012, T013, T014, T015 can all run in parallel (read-only tests, different scripts)

---

## Parallel Example: Phase 3 (US1 + US2)

```bash
# These can run simultaneously (different source files):
Task T003: "Create scripts/src/check-cmd.ts"
Task T004: "Create scripts/src/apply-cmd.ts"

# Once both T003+T004 complete, these can also run simultaneously:
Task T005: "Replace scripts/check-changes.ts with shim"
Task T006: "Replace scripts/apply-layers.ts with shim"
```

---

## Implementation Strategy

### MVP First (US1 only — check subcommand)

1. Complete Phase 1: Setup (T001)
2. Complete Phase 2: Foundational router (T002)
3. Complete T003, T005, T007: extract check, shim, wire
4. **STOP and VALIDATE**: `wbsp check` matches baseline
5. Add US2 (T004, T006, T008), then US3 (T009, T010)

### Incremental Delivery

1. Phase 1 + Phase 2 → Router skeleton ready
2. Phase 3 → check and apply unified; backward-compat maintained
3. Phase 4 → compare added
4. Phase 5 → full smoke-test pass, type-safe

---

## Notes

- [P] tasks = different files, no blocking inter-dependencies
- [Story] label maps task to specific user story for traceability
- Smoke-test baseline (T001) is the reference for parity checks in Phase 5
- Old standalone scripts (`check-changes.ts`, `apply-layers.ts`) become shims — do not delete until Phase 5 smoke tests pass
