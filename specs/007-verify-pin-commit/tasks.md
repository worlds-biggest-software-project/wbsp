# Tasks: Verify Directory Pinned to Target Commit

**Input**: Design documents from `specs/007-verify-pin-commit/`
**Prerequisites**: plan.md, spec.md, research.md, data-model.md, quickstart.md

**Organization**: Single user story, one file changed.

## Format: `[ID] [P?] [Story] Description`

- **[P]**: Can run in parallel (different files, no dependencies on incomplete tasks)
- **[Story]**: Which user story this task belongs to

---

## Phase 1: Setup

**Purpose**: Record baseline before making changes.

- [x] T001 Record baseline: confirm current `scripts/create_verify.sh` behaviour by reading it and noting that it uses `git worktree add ../verify -b verify` without pinning to any specific commit

---

## Phase 2: Foundational

No foundational infrastructure changes required.

---

## Phase 3: User Story 1 — Verify Pinned to Target Commit (Priority: P1) 🎯

**Goal**: Modify `scripts/create_verify.sh` so it reads the commit hash from the target directory and creates the verify worktree at that exact commit.

**Independent Test**: After running `create_verify.sh`, run `git -C ../../target rev-parse HEAD` and `git -C ../../verify rev-parse HEAD` — both must return the same hash.

- [x] T002 [US1] In `scripts/create_verify.sh`, add a pre-flight check immediately after the `ROOT` assignment: `if [ ! -d "${ROOT}/target" ]; then echo "Error: target directory does not exist: ${ROOT}/target" >&2; exit 1; fi`
- [x] T003 [US1] In `scripts/create_verify.sh`, add immediately after the pre-flight check: `HASH=$(git -C "${ROOT}/target" rev-parse HEAD)` followed by `if [ $? -ne 0 ]; then echo "Error: could not read HEAD from target: ${ROOT}/target" >&2; exit 1; fi`
- [x] T004 [US1] In `scripts/create_verify.sh`, change the `git worktree add` line from `git worktree add ../verify -b verify` to `git worktree add -b verify ../verify "$HASH"` — the `cd ${ROOT}/base` line above it and everything from `cd ../verify` onward remain unchanged

**Checkpoint**: Script reads target hash; verify is created at the same commit as target

---

## Phase 4: Polish & Verification

**Purpose**: Confirm the change works end-to-end.

- [x] T005 Smoke test (requires target to already exist): run `./scripts/create_verify.sh` from the project root and then compare `git -C target rev-parse HEAD` vs `git -C verify rev-parse HEAD` — both hashes must match; clean up with `./scripts/remove_verify.sh` afterward
- [x] T006 Error-path test: run `./scripts/create_verify.sh` without a `target` directory present and confirm the output is `Error: target directory does not exist: ...` and exit code is `1`

---

## Dependencies & Execution Order

- **Phase 1** → **Phase 3** → **Phase 4** (sequential, same file)
- T002 → T003 → T004 must run in order (all edit the same file)
- T005 and T006 can run after T004 in any order

---

## Implementation Strategy

Complete in one pass: T001 → T002 → T003 → T004 → T005 → T006.

Total: 6 tasks, one file changed.

---

## Notes

- T002–T004 all edit `scripts/create_verify.sh` — must run sequentially
- T005 requires target to exist; if it does not, run `./scripts/create_target.sh` first, then T005, then clean up
- The `cd ${ROOT}/base` line and all lines after `git worktree add` are untouched
