# Tasks: Rename Subcommands

**Input**: Design documents from `specs/009-rename-subcommands/`
**Prerequisites**: plan.md, spec.md, contracts/cli-contract.md

**Organization**: All five files change independently — tasks can run in parallel after T001.

## Format: `[ID] [P?] [Story] Description`

- **[P]**: Can run in parallel (different files, no dependencies on incomplete tasks)
- **[Story]**: Which user story this task belongs to

---

## Phase 1: Setup

- [x] T001 Confirm baseline: run `./wbsp.sh --help` and record the current subcommand names, then run `./wbsp.sh check`, `./wbsp.sh apply`, and `./wbsp.sh compare-directories` to confirm current state before any changes

---

## Phase 3: User Stories 1, 2 & 3 — Rename All Subcommands (Priority: P1+P2) 🎯

**Goal**: Rename all three subcommands in both `wbsp.sh` and `wbsp.ts`, and update every USAGE string so `--help` output shows the new names.

**Independent Test (US1)**: `./wbsp.sh update-layer` runs successfully; `./wbsp.sh check` prints an error and exits 1.

**Independent Test (US2)**: `compare-directories` exits 1 when directories differ; exits 0 when in sync.

**Independent Test (US3)**: `./wbsp.sh --help` lists all three new names; old names absent.

- [x] T002 [P] [US1] [US2] [US3] In `scripts/wbsp.sh`, rename the three case labels: `check)` → `update-layer)`, `apply)` → `apply-layer)`, `compare)` → `compare-directories)` — no other changes
- [x] T003 [P] [US1] [US2] [US3] In `scripts/wbsp.ts`, rename the three switch cases from `'check'`, `'apply'`, `'compare'` to `'update-layer'`, `'apply-layer'`, `'compare-directories'`; update the USAGE constant to list the new names in the Subcommands section
- [x] T004 [P] [US3] In `scripts/src/check-cmd.ts`, update the USAGE constant first line from `Usage: wbsp check <targetDir>` to `Usage: wbsp update-layer <targetDir>`
- [x] T005 [P] [US3] In `scripts/src/apply-cmd.ts`, update the USAGE constant first line from `Usage: wbsp apply <layerDir>` to `Usage: wbsp apply-layer <layerDir>`
- [x] T006 [P] [US3] In `scripts/src/compare-cmd.ts`, update the USAGE constant first line from `Usage: wbsp compare <targetDir>` to `Usage: wbsp compare-directories <targetDir>`

**Checkpoint**: All five files updated; `./wbsp.sh --help` shows new names; old names produce errors

---

## Phase 5: Polish & Verification

- [x] T007 Run `npm run check` (tsc --noEmit) from `scripts/` and fix any type errors until exit 0
- [x] T008 Smoke test new names: run `./wbsp.sh update-layer`, `./wbsp.sh apply-layer`, `./wbsp.sh compare-directories` and confirm each produces the same output as the T001 baseline for the corresponding old command
- [x] T009 Smoke test old names produce errors: run `./wbsp.sh check`, `./wbsp.sh apply`, `./wbsp.sh compare` and confirm each exits 1 with an "unknown subcommand" error message
- [ ] T010 Smoke test `--help`: run `./wbsp.sh --help` and confirm output contains `update-layer`, `apply-layer`, `compare-directories` and does NOT contain `check`, `apply`, `compare` as subcommand names

---

## Dependencies & Execution Order

- **T001** (baseline): No dependencies — start immediately
- **T002–T006** (rename): All depend on T001; all are independent of each other (different files) — run in parallel
- **T007–T010** (verify): Depend on T002–T006 all complete; T008–T010 can run in any order

### Parallel Opportunities

- T002, T003, T004, T005, T006 can all run simultaneously (different files)
- T008, T009, T010 can all run simultaneously (read-only tests)

---

## Implementation Strategy

Complete in one pass: T001 → T002–T006 (parallel) → T007 → T008–T010 (parallel).

Total: 10 tasks, 5 files changed.

---

## Notes

- T002 and T003 both rename the same three subcommands — T002 in the shell wrapper, T003 in the TypeScript router
- The `*` (default) case in `wbsp.ts` handles unknown subcommands — no change needed there
- `compare-directories` exit-code behaviour (0=in-sync, 1=differences) is unchanged
