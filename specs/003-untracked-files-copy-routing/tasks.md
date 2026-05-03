# Tasks: Untracked Files and Copy Routing

**Input**: Design documents from `specs/003-untracked-files-copy-routing/`
**Prerequisites**: plan.md, spec.md, research.md, data-model.md, contracts/cli-contract.md

**Context**: Extends the CLI from features 001 and 002. Four files change: `src/types.ts`, `src/git.ts`, `src/analyzer.ts`, `src/rules.ts`, and `check-changes.ts`. No new dependencies.

## Format: `[ID] [P?] [Story] Description`

- **[P]**: Can run in parallel (different files, no incomplete dependencies)
- **[Story]**: User story label (US1, US2, US3)
- Exact file paths included in every description

---

## Phase 1: Setup

No new project setup required.

---

## Phase 2: Foundational (Blocking Prerequisites)

**Purpose**: Type system update that all other changes depend on

**⚠️ CRITICAL**: T001 must be complete before any other task begins

- [x] T001 Add `'untracked'` to the `ChangeType` union in `bin/src/types.ts` (alongside `'modified' | 'added' | 'deleted' | 'renamed' | 'unknown'`)

**Checkpoint**: Types updated — all other tasks can proceed

---

## Phase 3: User Story 1 — Untracked Files Included in Analysis (Priority: P1) 🎯 MVP seed

**Goal**: Untracked files appear in the CLI output and are processed by the rule engine alongside modified/added/deleted files.

**Independent Test**: Create a new file in `../target` that has never been committed. Run `tsx check-changes.ts ../target ../layers`. Verify the new file appears in the output.

### Implementation for User Story 1

- [x] T002 [P] [US1] Update `bin/src/git.ts`: add `'--untracked-files=all'` to the `spawnSync` args array (making it `['status', '--porcelain', '--untracked-files=all']`); change `if (xy.trim() === '??') return []` to `if (xy.trim() === '??') return [{ path: rawPath, changeType: 'untracked' as const, absPath: path.resolve(targetDir, rawPath) }]`
- [x] T003 [P] [US1] Update `bin/src/analyzer.ts`: in the replacement-char (`'�'`) check, change the return from `{ file, matchedRule: null, skipped: true, skipReason: 'binary' }` to `{ file, matchedRule: null, skipped: false }` so binary-content files are treated as unclassified; in the catch block, change `skipReason: 'binary'` to `skipReason: 'unreadable'`

**Checkpoint**: US1 complete — untracked files appear in output; binary-content files are now unclassified

---

## Phase 4: User Story 2 — Override Files Copied to overrides/ Subdirectory (Priority: P1)

**Goal**: `@wbsp-override` files are copied to `<layersDir>/overrides/<relativePath>` instead of `<layersDir>/<relativePath>`.

**Independent Test**: Run the CLI against a target with a `@wbsp-override`-tagged file. Verify the file appears at `../layers/overrides/<path>` on disk and NOT at `../layers/<path>`.

### Implementation for User Story 2

- [x] T004 [US2] Update `bin/src/rules.ts`: in the `wbsp-override` handler, change the `dest` computation from `path.join(ctx.layersDir, file.path)` to `path.join(ctx.layersDir, 'overrides', file.path)`; update the printed output to reflect the new destination path; no other logic changes needed

**Checkpoint**: US2 complete — `@wbsp-override` files land in `layers/overrides/`

---

## Phase 5: User Story 3 — Unclassified Files Copied to unauthorised/ Subdirectory (Priority: P1)

**Goal**: All changed/untracked files without a `@wbsp-override` tag (including binary-content files) are copied to `<layersDir>/unauthorised/<relativePath>` and reported in the output.

**Independent Test**: Run the CLI against a target with a changed file that has no `@wbsp-override` tag. Verify the file appears at `../layers/unauthorised/<path>` on disk and the output line shows `unauthorised   path → dest`.

### Implementation for User Story 3

- [x] T005 [US3] Add `copyToLayer(file: ChangedFile, subdir: 'overrides' | 'unauthorised', ctx: ActionContext): string` helper function to `bin/check-changes.ts`; the function must: compute `dest = path.join(ctx.layersDir, subdir, file.path)`, call `fs.mkdirSync(path.dirname(dest), { recursive: true })`, call `fs.copyFileSync(file.absPath, dest)`, and return `dest`; add the `ActionContext` and `ChangedFile` imports if not already present
- [x] T006 [US3] Update `bin/check-changes.ts` unclassified branch: replace `console.log('unclassified'.padEnd(16) + result.file.path)` with a try/catch that calls `copyToLayer(result.file, 'unauthorised', actionContext)`, prints `'unauthorised'.padEnd(16) + result.file.path + ' → ' + dest` on success, and on catch prints `'unauthorised'.padEnd(16) + result.file.path + '  [copy failed: ' + err.message + ']'` and sets `hadCopyFailure = true`
- [x] T007 [US3] Update `bin/check-changes.ts` skipped branch: change `[skipped: binary]` label check (if any) to `[skipped: unreadable]` to match the renamed `skipReason`; ensure the `padEnd(21)` formatting is applied to `[skipped: unreadable]` (18 chars → padEnd(21) gives 3 trailing spaces)
- [x] T008 [US3] Update the `USAGE` constant in `bin/check-changes.ts`: change `layersDir` description to `"Path to the layers directory (overrides/ and unauthorised/ subdirs are created here)"` and update the rules section to show `"@wbsp-override files are copied to layersDir/overrides/; all other files to layersDir/unauthorised/"`; update the `wbsp-override` rule description accordingly

**Checkpoint**: US3 complete — all non-deleted, non-unreadable files are routed to `overrides/` or `unauthorised/`

---

## Phase 6: Polish & Cross-Cutting Concerns

- [x] T009 Run `npx tsc --noEmit` in `bin/` and fix any TypeScript errors
- [x] T010 Smoke test routing: run `npx tsx check-changes.ts ../target ../layers`, verify (1) output lines show `overrides/` for `@wbsp-override` files and `unauthorised/` for others, (2) files exist on disk at the correct paths, (3) exit code is `0`
- [x] T011 [P] Smoke test untracked files: create a new file in `../target` (without `git add`), run the CLI, verify the untracked file appears in output and is copied to `../layers/unauthorised/`, then remove the test file

---

## Dependencies & Execution Order

### Phase Dependencies

- **Foundational (Phase 2)**: T001 — must complete first; blocks all others
- **US1 (Phase 3)**: T001 done → T002 ‖ T003 (different files)
- **US2 (Phase 4)**: T001 done → T004 (can start after T001, independent of T002/T003)
- **US3 (Phase 5)**: T001 done → T005 → T006 → T007 ‖ T008 (T007 and T008 are same file, sequential)
- **Polish (Phase 6)**: all story phases done → T009 → T010 ‖ T011

### Cross-Phase Parallel Opportunities

- T002 (`git.ts`), T003 (`analyzer.ts`), and T004 (`rules.ts`) all edit different files and can run in parallel after T001
- T005–T008 all edit `check-changes.ts` — must be sequential within that file
- T010 and T011 are independent smoke tests

---

## Parallel Example: After T001

```
# These three can run simultaneously after T001:
Task: "Update git.ts with --untracked-files=all"            (T002)
Task: "Update analyzer.ts binary→unclassified routing"       (T003)
Task: "Update rules.ts handler to copy to overrides/"        (T004)

# Then sequentially in check-changes.ts:
Task: "Add copyToLayer helper"                               (T005)
Task: "Route unclassified to unauthorised/"                  (T006)
Task: "Fix skipped branch label"                             (T007)
Task: "Update USAGE help text"                               (T008)
```

---

## Implementation Strategy

### MVP (all three stories are P1 — deliver together)

1. T001 — types
2. T002 ‖ T003 ‖ T004 — git, analyzer, rules (parallel)
3. T005 → T006 → T007 → T008 — check-changes.ts (sequential)
4. **STOP and VALIDATE** — run smoke test, verify `overrides/` and `unauthorised/` populated

### Incremental (if splitting across sessions)

1. T001 + T002 — untracked detection only (verify files appear in output)
2. T004 — routing to `overrides/` (verify @wbsp-override lands there)
3. T003 + T005 + T006 — routing to `unauthorised/` (verify all others land there)
4. T007 + T008 — cleanup and help text
5. T009–T011 — polish

---

## Notes

- No tests requested; test tasks omitted
- T002 and T003 are independent of each other and of T004
- T005 (`copyToLayer` helper) must exist before T006 can use it
- The `wbsp-override` handler in `rules.ts` (T004) calls `copyToLayer` indirectly — actually it currently has its own inline copy logic; update it to reuse `copyToLayer` if extracted to a shared module, or keep inline and just update the `subdir` to `'overrides'`
- `[skipped: unreadable]` is 20 chars — `.padEnd(21)` gives 1 trailing space; adjust to `.padEnd(24)` if aligning with `[skipped: deleted]` (17 chars, `.padEnd(21)` = 4 spaces). Check existing padding in check-changes.ts before finalising.
