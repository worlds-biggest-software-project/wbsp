# Tasks: Extended Compare Exclusions

**Input**: Design documents from `specs/006-compare-exclusions/`
**Prerequisites**: plan.md, spec.md, research.md, data-model.md, contracts/cli-contract.md

**Organization**: Tasks grouped by user story. Single source file changed.

## Format: `[ID] [P?] [Story] Description`

- **[P]**: Can run in parallel (different files, no dependencies on incomplete tasks)
- **[Story]**: Which user story this task belongs to

---

## Phase 1: Setup

**Purpose**: Record baseline before making changes.

- [x] T001 Record baseline: run `./wbsp.sh compare` from `scripts/` and note which excluded-candidate paths currently appear (`.next/`, `.git/`, etc.) — this becomes the before/after reference

---

## Phase 2: Foundational

No foundational changes required. All work is in a single existing file.

---

## Phase 3: User Story 1 — New Exclusions (Priority: P1) 🎯

**Goal**: Extend `scripts/src/compare-cmd.ts` so that `.next`, `.claude`, `.git`, `.specify`, `specs`, `.skills` (directory names) and `CLAUDE.md` (filename) are silently excluded from compare output.

**Independent Test**: Run `wbsp compare ../../target ../../verify` and confirm zero lines in the output contain `.next/`, `.git/`, `.specify/`, `specs/`, `.claude/`, `.skills/`, or the filename `CLAUDE.md`.

- [x] T002 [US1] In `scripts/src/compare-cmd.ts`, replace the `EXCLUDED_DIRS` constant with the extended set: `new Set(['node_modules', 'prisma', '.next', '.claude', '.git', '.specify', 'specs', '.skills'])`
- [x] T003 [US1] In `scripts/src/compare-cmd.ts`, add `const EXCLUDED_FILES = new Set(['CLAUDE.md'])` on the line immediately after `EXCLUDED_DIRS`
- [x] T004 [US1] In `scripts/src/compare-cmd.ts`, add a second filter line in `walkDir` immediately after the existing `EXCLUDED_DIRS` check: `if (EXCLUDED_FILES.has(segments[segments.length - 1])) continue`
- [x] T005 [US1] In `scripts/src/compare-cmd.ts`, update the `USAGE` constant first line to read: `Compares two directories recursively, excluding build, tooling, and config paths at any depth.` and append a section listing all excluded directory names and filenames (matching the contract in `specs/006-compare-exclusions/contracts/cli-contract.md`)

**Checkpoint**: All four edits made; file compiles and filters correctly

---

## Phase 4: User Story 2 — Regression (Priority: P1)

**Goal**: Confirm existing `node_modules` and `prisma` exclusions still work after the changes.

**Independent Test**: Run `wbsp compare ../../target ../../verify` and confirm no `node_modules/` or `prisma/` paths appear in output.

- [x] T006 [US2] Verify regression: run `./wbsp.sh compare` and confirm `node_modules` and `prisma` paths are absent from the output (no code change — observation only)

---

## Phase 5: Polish & Verification

**Purpose**: Type safety and full smoke-test pass.

- [x] T007 Run `npm run check` (tsc --noEmit) from `scripts/` and fix any type errors until it exits 0
- [x] T008 Smoke test new exclusions: run `./wbsp.sh compare` and pipe output through `grep` to confirm each of the following produces zero matches: `.next`, `.git/`, `.specify/`, `specs/`, `.claude/`, `CLAUDE.md`
- [x] T009 Smoke test non-excluded paths: confirm application files (e.g. `app/`, `lib/`) still appear in the output when they differ — zero suppression of non-excluded differences

---

## Dependencies & Execution Order

- **Phase 1**: No dependencies — start immediately
- **Phase 3**: Depends on Phase 1 (T002–T005 all edit the same file — run sequentially)
- **Phase 4**: Depends on Phase 3 complete (T006 verifies the changed file)
- **Phase 5**: Depends on Phase 3 and Phase 4 complete

### Within Phase 3

T002 → T003 → T004 → T005 must run sequentially (same file, each edit builds on the previous state).

---

## Implementation Strategy

### Complete in one pass

1. T001 — baseline
2. T002–T005 — all four edits to `compare-cmd.ts`
3. T006 — regression check
4. T007–T009 — type-check and smoke tests

Total: 9 tasks, one file changed.

---

## Notes

- [Story] label maps task to specific user story for traceability
- T002–T005 edit the same file — must run in order, cannot parallelize
- T006 requires no code change — it is a read-only verification step
- Smoke tests in T008–T009 can be run together (different greps against same output)
