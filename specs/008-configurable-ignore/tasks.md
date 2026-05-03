# Tasks: Configurable Ignore Patterns

**Input**: Design documents from `specs/008-configurable-ignore/`
**Prerequisites**: plan.md, spec.md, research.md, data-model.md, contracts/ignore-file-format.md

**Organization**: Tasks grouped by user story. US1–US3 (P1) all flow through `check-cmd.ts`; US4 (P2) through `compare-cmd.ts`; US5 (P2) through `ignore.ts` in the foundational phase.

## Format: `[ID] [P?] [Story] Description`

- **[P]**: Can run in parallel (different files, no dependencies on incomplete tasks)
- **[Story]**: Which user story this task belongs to

---

## Phase 1: Setup

**Purpose**: Add the `ignore` npm package dependency.

- [x] T001 Install the `ignore` package: run `npm install ignore` from `scripts/` directory, then verify `scripts/package.json` lists `"ignore"` under `dependencies` and `scripts/package-lock.json` is updated

---

## Phase 2: Foundational — Shared Ignore Module (US5)

**Purpose**: Create `scripts/src/ignore.ts` and the default `scripts/wbsp-ignore` file. These are prerequisites for all user story phases.

**⚠️ CRITICAL**: No user story work can begin until T002 and T003 are complete.

- [x] T002 Create `scripts/src/ignore.ts` with the following exports:
  1. Path constants (computed from `__dirname`):
     - `SCRIPTS_DIR = path.join(__dirname, '..')`
     - `WBSP_ROOT = path.join(__dirname, '../../..')`
     - `WBSP_IGNORE_FILE = path.join(SCRIPTS_DIR, 'wbsp-ignore')`
     - `LAYER_WBSPIGNORE = path.join(WBSP_ROOT, 'layer', '.wbspignore')`
     - `VERIFY_GITIGNORE = path.join(WBSP_ROOT, 'verify', '.gitignore')`
  2. `DEFAULT_WBSP_IGNORE_CONTENT` string constant containing the default gitignore patterns (see `contracts/ignore-file-format.md` for exact content)
  3. `export function ensureWbspIgnoreExists(): void` — if `WBSP_IGNORE_FILE` does not exist, write `DEFAULT_WBSP_IGNORE_CONTENT` to it; if it already exists, do nothing
  4. `export function loadIgnoreSet(sources: Array<string | undefined>): import('ignore').Ignore` — for each non-undefined path that exists as a file, read it and add its content to an `ignore()` instance; return the instance

- [x] T003 Create `scripts/wbsp-ignore` as a new text file containing the default gitignore patterns from `contracts/ignore-file-format.md` (exactly: `**/node_modules/`, `**/prisma/`, `**/.next/`, `**/.claude/`, `**/.git/`, `**/.specify/`, `**/specs/`, `**/.skills/`, `**/CLAUDE.md`, with comment headers)

**Checkpoint**: `src/ignore.ts` compiles; `scripts/wbsp-ignore` exists with correct default content

---

## Phase 3: User Stories 1, 2 & 3 — Check Ignore Filtering (Priority: P1) 🎯 MVP

**Goal**: `wbsp check` reads all three ignore sources and skips git-reported files matching any active pattern.

**Independent Test (US1)**: Add `next-env.d.ts` to `scripts/wbsp-ignore`. Run `./wbsp.sh check`. Confirm `next-env.d.ts` does NOT appear in output.

**Independent Test (US2)**: Add `*.log` to `layer/.wbspignore`. Create a tracked `.log` file in target. Run `./wbsp.sh check`. Confirm `.log` file does NOT appear in output.

**Independent Test (US3)**: Confirm `next-env.d.ts` in `verify/.gitignore` already suppresses it from check output.

- [x] T004 [US1] [US2] [US3] Update `scripts/src/check-cmd.ts`:
  1. Add imports: `import { ensureWbspIgnoreExists, loadIgnoreSet, WBSP_IGNORE_FILE, LAYER_WBSPIGNORE, VERIFY_GITIGNORE } from './ignore'`
  2. At the start of `runCheck()`, call `ensureWbspIgnoreExists()`
  3. After `ensureWbspIgnoreExists()`, build: `const ig = loadIgnoreSet([WBSP_IGNORE_FILE, LAYER_WBSPIGNORE, VERIFY_GITIGNORE])`
  4. After `runGitStatus(targetDir)` returns `files`, add: `const filteredFiles = files.filter(f => !ig.ignores(f.path))` and use `filteredFiles` in place of `files` for the `analyzeFiles` call and all subsequent counting

**Checkpoint**: `wbsp check` skips files matching patterns from all three sources; non-matching files processed normally

---

## Phase 4: User Story 4 — Compare Ignore Migration (Priority: P2)

**Goal**: `wbsp compare` uses the three-source ignore mechanism instead of hardcoded `EXCLUDED_DIRS` / `EXCLUDED_FILES` constants.

**Independent Test (US4)**: Run `./wbsp.sh compare` before and after the change. Confirm output is identical (same files excluded) when only `scripts/wbsp-ignore` with default patterns is active.

- [x] T005 [US4] Update `scripts/src/compare-cmd.ts`:
  1. Add imports: `import { ensureWbspIgnoreExists, loadIgnoreSet, WBSP_IGNORE_FILE, LAYER_WBSPIGNORE, VERIFY_GITIGNORE } from './ignore'`
  2. Remove the `EXCLUDED_DIRS` constant and `EXCLUDED_FILES` constant entirely
  3. Update `walkDir` signature to `function walkDir(root: string, ig: import('ignore').Ignore): string[]`
  4. Inside `walkDir`, replace the two `if (segments.some(...EXCLUDED_DIRS...) continue` and `if (EXCLUDED_FILES... continue` lines with a single: `if (ig.ignores(segments.join('/'))) continue`
  5. At the start of `runCompare()`, call `ensureWbspIgnoreExists()`
  6. After `ensureWbspIgnoreExists()`, build: `const ig = loadIgnoreSet([WBSP_IGNORE_FILE, LAYER_WBSPIGNORE, VERIFY_GITIGNORE])`
  7. Pass `ig` to both `walkDir(targetDir, ig)` and `walkDir(verifyDir, ig)` calls
  8. Update the `USAGE` constant: replace the "Excluded directory names" and "Excluded filenames" sections with: `Excluded paths: read from scripts/wbsp-ignore, layer/.wbspignore, and verify/.gitignore (gitignore syntax)`

**Checkpoint**: `wbsp compare` output matches the baseline (same files excluded); `.next/`, `.git/`, `CLAUDE.md` still absent

---

## Phase 5: Polish & Verification

**Purpose**: Type safety, full smoke-test pass, auto-creation verification.

- [x] T006 Run `npm run check` (tsc --noEmit) from `scripts/` and fix all type errors until exit 0
- [x] T007 Smoke test `wbsp check`: run `./wbsp.sh check` and confirm output matches pre-feature baseline (same files classified, excluded paths absent, exit code unchanged)
- [x] T008 Smoke test `wbsp compare`: run `./wbsp.sh compare` and confirm output matches pre-feature baseline (same excluded/included files, same exit code)
- [x] T009 Test per-project ignore: append `next-env.d.ts` to `layer/.wbspignore`; run `./wbsp.sh check` and confirm `next-env.d.ts` is absent; run `./wbsp.sh compare` and confirm `next-env.d.ts` is absent; then remove the entry from `layer/.wbspignore`
- [x] T010 Test auto-creation: delete `scripts/wbsp-ignore`; run `./wbsp.sh check`; confirm `scripts/wbsp-ignore` is re-created with default patterns and the command completes normally

---

## Dependencies & Execution Order

- **Phase 1** (T001): No dependencies — start immediately
- **Phase 2** (T002, T003): Depends on T001 (`ignore` package must be installed before `ignore.ts` can import it); T002 and T003 can run in parallel (different files)
- **Phase 3** (T004): Depends on T002 complete; T004 is a single file change
- **Phase 4** (T005): Depends on T002 complete; independent of T004 — can run in parallel with Phase 3
- **Phase 5** (T006–T010): Depends on T004 and T005 both complete

### Parallel Opportunities

- T002 and T003 can run in parallel (different files, both depend only on T001)
- T004 and T005 can run in parallel (different files, both depend only on T002)
- T007, T008, T009, T010 can run in any order (all are read-only smoke tests after implementation)

---

## Implementation Strategy

### MVP First (US1+US2+US3 — check filtering only)

1. T001 → T002 + T003 (parallel) → T004 → T006 → T007
2. **STOP and VALIDATE**: `wbsp check` skips patterns from all three sources
3. Add US4 (T005) → T008

### Full Delivery

1. Phase 1 + Phase 2 → shared module ready
2. Phase 3 → check filtering complete
3. Phase 4 → compare migration complete
4. Phase 5 → full verification pass

---

## Notes

- [P] applies to T002/T003 (after T001) and T004/T005 (after T002)
- T002 is the largest single task — `ignore.ts` has four exports; read `data-model.md` and `research.md` before writing it
- T004 and T005 both import from `ignore.ts`; T002 must be complete before either can compile
- The `wbsp-ignore` file (T003) is also auto-created by `ensureWbspIgnoreExists()` (T002 step 3) — T003 creates it upfront so smoke tests work even if the auto-creation path is never exercised until T010
