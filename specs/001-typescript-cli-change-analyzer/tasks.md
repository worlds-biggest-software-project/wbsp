# Tasks: TypeScript CLI File Change Analyzer

**Input**: Design documents from `specs/001-typescript-cli-change-analyzer/`
**Prerequisites**: plan.md, spec.md, research.md, data-model.md, contracts/cli-contract.md

**Organization**: Tasks are grouped by user story to enable independent implementation and testing of each story.

## Format: `[ID] [P?] [Story] Description`

- **[P]**: Can run in parallel (different files, no dependencies on incomplete tasks)
- **[Story]**: Which user story this task belongs to (US1, US2, US3)
- Exact file paths are included in every description

---

## Phase 1: Setup

**Purpose**: Project initialization — create package config and directory structure

- [x] T001 Create `bin/package.json` with `"type": "module"`, `tsx` as dev dependency, and a `check` script that runs `tsc --noEmit`
- [x] T002 Create `bin/tsconfig.json` with `strict: true`, `module: NodeNext`, `moduleResolution: NodeNext`, `target: ES2022`
- [x] T003 Create directory `bin/src/` (empty placeholder; populated in later phases)

---

## Phase 2: Foundational (Blocking Prerequisites)

**Purpose**: Shared TypeScript types used by every module — must exist before any implementation begins

**⚠️ CRITICAL**: No user story implementation can begin until this phase is complete

- [x] T004 Create `bin/src/types.ts` defining `ChangeType`, `ChangedFile`, `Rule`, `AnalysisResult`, and `CLIOptions` types exactly as specified in `specs/001-typescript-cli-change-analyzer/data-model.md`

**Checkpoint**: Types defined — user story phases can now proceed

---

## Phase 3: User Story 1 — Analyze Changed Files in Target Project (Priority: P1) 🎯 MVP

**Goal**: The CLI runs, queries git status inside the target directory, classifies each changed file against the `@wbsp-override` rule, and prints a report to stdout.

**Independent Test**: Run `tsx check-changes.ts <targetDir> <layersDir>` against a directory containing known changed files. Verify every changed file appears in stdout with either `wbsp-override` or `unclassified` label, and the summary line shows the correct counts.

### Implementation for User Story 1

- [x] T005 [P] [US1] Implement `bin/src/git.ts`: export `runGitStatus(targetDir: string): ChangedFile[]` — spawn `git status --porcelain` with `cwd: targetDir`, parse each output line into a `ChangedFile` using the `ChangeType` mapping from `data-model.md`
- [x] T006 [P] [US1] Implement `bin/src/rules.ts`: define the `RULES` array containing one rule object `{ name: 'wbsp-override', tag: '@wbsp-override', handler }` where the handler prints `wbsp-override   <file.path>` to stdout; export `RULES`
- [x] T007 [US1] Implement `bin/src/analyzer.ts`: export `analyzeFiles(files: ChangedFile[], rules: Rule[]): AnalysisResult[]` — for each non-deleted, non-binary file read the first 5 lines, search each line for each rule's tag (substring match), invoke the matching rule's handler or mark as unclassified
- [x] T008 [US1] Implement `bin/check-changes.ts` entry point: parse `process.argv` for `targetDir` and `layersDir`, call `runGitStatus` then `analyzeFiles`, print one line per result in the format from `contracts/cli-contract.md`, print the summary line, and exit with code `0`

**Checkpoint**: US1 complete — `tsx check-changes.ts ../target ../base` should produce a classified report

---

## Phase 4: User Story 2 — Extend the Analyzer with Additional Rules (Priority: P2)

**Goal**: Prove the rule engine is genuinely extensible by adding a second rule without touching the analyzer or entry point.

**Independent Test**: Add a rule `{ name: 'wbsp-generated', tag: '@wbsp-generated', handler }` to `RULES` in `bin/src/rules.ts`. Run the CLI against a directory where one file has `@wbsp-generated` at the top. Confirm the file is classified as `wbsp-generated` and no existing `wbsp-override` behaviour changes.

### Implementation for User Story 2

- [x] T009 [US2] Add a second rule to `bin/src/rules.ts` — append `{ name: 'wbsp-generated', tag: '@wbsp-generated', handler }` to the `RULES` array; the handler prints `wbsp-generated   <file.path>`; confirm no changes are required in `analyzer.ts` or `check-changes.ts`
- [x] T010 [US2] Manually verify the extensibility checkpoint: run the CLI with both `@wbsp-override` and `@wbsp-generated` tagged files present; confirm correct classification for each; then remove or comment out the `wbsp-generated` stub rule (or retain it as a documented example)

**Checkpoint**: US2 complete — the rule engine is confirmed extensible; adding a rule touches only `src/rules.ts`

---

## Phase 5: User Story 3 — CLI Usability and Error Reporting (Priority: P3)

**Goal**: The CLI validates its inputs, handles edge cases (deleted/binary files), and provides clear error messages and a `--help` flag.

**Independent Test**: Invoke the CLI without arguments — verify usage instructions are printed and exit code is `1`. Invoke with a non-existent path — verify an error message naming the missing path is printed to stderr and exit code is `1`. Invoke with a path that is not a git repo — verify an informative error and exit code `1`.

### Implementation for User Story 3

- [x] T011 [P] [US3] Add `--help` handling to `bin/check-changes.ts`: detect `--help` in `process.argv`, print the help text from `contracts/cli-contract.md`, and exit with code `0`
- [x] T012 [P] [US3] Add argument validation to `bin/check-changes.ts`: when fewer than 2 positional args are provided, print usage instructions to stderr and exit with code `1`
- [x] T013 [US3] Add directory validation to `bin/check-changes.ts`: check that `targetDir` exists (using `fs.existsSync`); if not, print `Error: targetDir does not exist: <path>` to stderr and exit `1`
- [x] T014 [US3] Add git-repo validation to `bin/check-changes.ts`: run `git -C <targetDir> rev-parse --is-inside-work-tree` via `spawnSync`; if it fails or returns non-zero, print `Error: targetDir is not a git repository: <path>` to stderr and exit `1`
- [x] T015 [US3] Add git availability check to `bin/check-changes.ts`: run `git --version` via `spawnSync` before any other git calls; if it fails, print `Error: git is not available in PATH` to stderr and exit `1`
- [x] T016 [US3] Add deleted-file handling to `bin/src/analyzer.ts`: when `file.changeType === 'deleted'`, skip header reading and return `AnalysisResult { skipped: true, skipReason: 'deleted' }`; print `[skipped: deleted]   <path>` in `check-changes.ts` output
- [x] T017 [US3] Add binary-file handling to `bin/src/analyzer.ts`: wrap the `readFileSync` call in a try/catch; if reading throws or the buffer is not valid UTF-8, return `AnalysisResult { skipped: true, skipReason: 'binary' }`; print `[skipped: binary]   <path>` in `check-changes.ts` output

**Checkpoint**: US3 complete — all error scenarios from the spec produce correct exit codes and messages

---

## Phase 6: Polish & Cross-Cutting Concerns

**Purpose**: Final validation and documentation alignment

- [x] T018 [P] Run `tsc --noEmit` in `bin/` and fix any TypeScript errors
- [x] T019 Run the quickstart.md smoke test end-to-end against `../target` and confirm output matches the format in `contracts/cli-contract.md`
- [x] T020 Verify the "no changed files" case: invoke CLI against a clean git repo and confirm the message "0 file(s) changed" is printed and exit code is `0`

---

## Dependencies & Execution Order

### Phase Dependencies

- **Setup (Phase 1)**: No dependencies — start immediately
- **Foundational (Phase 2)**: Depends on Phase 1 — blocks all user stories
- **US1 (Phase 3)**: Depends on Phase 2 — T005 and T006 can run in parallel; T007 needs T005+T006; T008 needs T007
- **US2 (Phase 4)**: Depends on US1 completion (T008 must exist before extensibility can be verified)
- **US3 (Phase 5)**: Depends on Phase 2 — T011/T012 can start after T008; T013–T017 depend on T008
- **Polish (Phase 6)**: Depends on all desired user stories being complete

### User Story Dependencies

- **US1 (P1)**: Foundational complete → T005 ‖ T006 → T007 → T008
- **US2 (P2)**: US1 complete → T009 → T010
- **US3 (P3)**: US1 complete → T011 ‖ T012 → T013 → T014 → T015 → T016 ‖ T017

### Parallel Opportunities

- T005 (`git.ts`) and T006 (`rules.ts`) are independent — implement in parallel
- T011 (`--help`) and T012 (arg validation) touch the same file but are small sequential edits
- T016 (deleted) and T017 (binary) are independent changes to `analyzer.ts`
- T018 (type-check) can run after any phase is complete

---

## Parallel Example: User Story 1

```
# After T004 (types) is complete, launch in parallel:
Task: "Implement bin/src/git.ts"          (T005)
Task: "Implement bin/src/rules.ts"        (T006)

# Then sequentially:
Task: "Implement bin/src/analyzer.ts"     (T007) — needs T005 + T006
Task: "Implement bin/check-changes.ts"    (T008) — needs T007
```

---

## Implementation Strategy

### MVP First (User Story 1 Only)

1. Complete Phase 1: Setup (T001–T003)
2. Complete Phase 2: Foundational (T004)
3. Complete Phase 3: User Story 1 (T005–T008)
4. **STOP and VALIDATE**: Run `tsx check-changes.ts ../target ../base` — confirm output
5. Ship MVP if validated

### Incremental Delivery

1. Setup + Foundational → types and config in place
2. US1 → working CLI with `@wbsp-override` classification (MVP)
3. US2 → extensibility verified (adds confidence, minimal risk)
4. US3 → robustness and error handling (production-ready)
5. Polish → final validation

---

## Notes

- No tests are requested in the spec; all test tasks omitted
- [P] marks tasks that operate on different files with no incomplete-task dependencies
- US2 (extensibility) is intentionally lightweight — it validates a design property, not new behaviour
- Binary detection: attempt `readFileSync` then check if `Buffer.isBuffer` and replace invalid UTF-8; simplest approach is catching a read error or using `Buffer.toString('utf8')` and checking for replacement characters
