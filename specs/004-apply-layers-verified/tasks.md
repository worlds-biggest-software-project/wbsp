# Tasks: Apply Layers to Verify Directory

**Input**: Design documents from `specs/004-apply-layers-verified/`
**Prerequisites**: plan.md, spec.md, research.md, data-model.md, contracts/cli-contract.md

**Context**: This feature adds one new file (`apply-layers.ts`). No existing files change. The script is self-contained and does not import from `src/rules.ts` or `src/analyzer.ts`.

## Format: `[ID] [P?] [Story] Description`

- **[P]**: Can run in parallel (different files, no incomplete dependencies)
- **[Story]**: User story label (US1, US2, US3)
- Exact file paths included in every description

---

## Phase 1: Setup

No new project setup required — this feature adds a single script to an existing TypeScript project.

---

## Phase 2: Foundational (Blocking Prerequisites)

No shared type changes needed — `apply-layers.ts` defines its own internal types (`LayerFile`, `ApplyResult`) inline. No foundational phase required.

---

## Phase 3: User Story 1 — Apply Override Files to Verify Directory (Priority: P1) 🎯 MVP

**Goal**: Files in `<layerDir>/overrides/` are applied to `<verifyDir>` only when the verify file pre-exists AND has `@wbsp-override` in its first 5 lines. Failures are reported and the command exits `1` if any occur.

**Independent Test**: Place a file in `../layer/overrides/app/page.tsx`. Ensure `../verify/app/page.tsx` exists with `@wbsp-override` in its header. Run `npx tsx apply-layers.ts ../layer ../verify`. Verify the file in `../verify/` is updated and the output line shows the destination path.

### Implementation for User Story 1

- [x] T001 [US1] Create `apply-layers.ts` with: (a) `USAGE` constant matching `specs/004-apply-layers-verified/contracts/cli-contract.md`; (b) `--help` flag handling (print USAGE, exit 0); (c) positional arg parsing — require `layerDir` and `verifyDir`, print USAGE to stderr and exit 1 if fewer than 2 provided; (d) validate both `layerDir` and `verifyDir` exist with `fs.existsSync`, print error to stderr and exit 1 if either is missing
- [x] T002 [US1] Add `enumerateLayerFiles(subdirPath: string): Array<{ relPath: string; sourcePath: string }>` to `apply-layers.ts`: call `fs.readdirSync(subdirPath, { recursive: true, withFileTypes: true })` if the directory exists (return `[]` if not), filter to `dirent.isFile()`, construct `relPath = path.join(dirent.path, dirent.name)` and `sourcePath = path.join(subdirPath, relPath)`
- [x] T003 [US1] Add `readHeader(filePath: string): string[] | null` to `apply-layers.ts`: try `fs.readFileSync(filePath, { encoding: 'utf8' })`, split on `'\n'`, take first 5 lines; if any line contains `'�'` (U+FFFD) or reading throws, return `null`
- [x] T004 [US1] Add override processing loop to `apply-layers.ts`: for each file from `enumerateLayerFiles(path.join(layerDir, 'overrides'))`: (a) compute `verifyPath = path.join(verifyDir, relPath)`; (b) if `!fs.existsSync(verifyPath)` → print `'[failed: not found]'.padEnd(24) + relPath`, increment failures; (c) else read header with `readHeader(verifyPath)` — if null or header has no line containing `'@wbsp-override'` → print `'[failed: no tag]'.padEnd(24) + relPath`, increment failures; (d) else `fs.copyFileSync(sourcePath, verifyPath)`, print `'overrides'.padEnd(16) + relPath + ' → ' + verifyPath`; increment applied
- [x] T005 [US1] Add summary, warning, and exit logic to `apply-layers.ts` after both processing loops: print `\n${total} file(s) processed: ${applied} applied, ${failures} failed`; if `failures > 0` print `WARNING: ${failures} failure(s) — see output above` and `process.exit(1)`

**Checkpoint**: US1 complete — override files are verified and applied; failures reported; exit code correct

---

## Phase 4: User Story 2 — Apply Unauthorised Files Unconditionally (Priority: P2)

**Goal**: Files in `<layerDir>/unauthorised/` are copied to `<verifyDir>` unconditionally — no pre-existence check, no tag check. Subdirectories are created as needed.

**Independent Test**: Place a file in `../layer/unauthorised/src/new-file.ts` that does NOT exist in `../verify/`. Run `npx tsx apply-layers.ts ../layer ../verify`. Verify the file is created at `../verify/src/new-file.ts` and reported in the output.

### Implementation for User Story 2

- [x] T006 [US2] Add unauthorised processing loop to `apply-layers.ts` (before the summary line added in T005): for each file from `enumerateLayerFiles(path.join(layerDir, 'unauthorised'))`: (a) compute `destPath = path.join(verifyDir, relPath)`; (b) wrap in try/catch: `fs.mkdirSync(path.dirname(destPath), { recursive: true })` then `fs.copyFileSync(sourcePath, destPath)`; on success print `'unauthorised'.padEnd(16) + relPath + ' → ' + destPath` and increment applied; on catch print `'[failed: ' + err.message + ']'.padEnd(24) + relPath` and increment failures; (c) increment total for each file

**Checkpoint**: US2 complete — unauthorised files are always applied; new files created in verify dir as needed

---

## Phase 5: User Story 3 — CLI Usability and Error Reporting (Priority: P2)

**Goal**: Missing args, missing directories, and file-level failures are all clearly reported with correct exit codes.

**Independent Test**: Run without args → exit 1 + usage. Run with non-existent layerDir → exit 1 + specific error. Run with one verification failure → exit 1 + failure described. Run clean → exit 0.

### Implementation for User Story 3

- [x] T007 [US3] Verify (by inspection of `apply-layers.ts`) that: T001 handles missing args (exit 1 + USAGE to stderr); T001 handles missing dirs (exit 1 + path to stderr); T004 handles per-file failures (inline print + failures counter); T005 exits 1 when failures > 0. No new code needed if T001–T005 already handle these cases; update any gaps found.

**Checkpoint**: US3 complete — all error scenarios produce correct output and exit codes

---

## Phase 6: Polish & Cross-Cutting Concerns

- [x] T008 Run `npx tsc --noEmit` in `.wbsp/scripts/` and fix any TypeScript errors in `apply-layers.ts`
- [x] T009 Smoke test overrides: run `npx tsx apply-layers.ts ../layer ../verify` against real layer and verify directories; confirm override files are updated at correct paths and output matches contract format
- [x] T010 [P] Smoke test unconditional apply: create a new file in `../layer/unauthorised/` that does not exist in `../verify/`, run the command, confirm the file is created in `../verify/`, then clean up the test file

---

## Dependencies & Execution Order

### Phase Dependencies

- **US1 (Phase 3)**: T001 → T002 → T003 → T004 → T005 (all sequential, single file)
- **US2 (Phase 4)**: T006 inserts before T005's summary; must follow T001–T004 (same file, sequential)
- **US3 (Phase 5)**: T007 is a verification pass — runs after T001–T006 are complete
- **Polish (Phase 6)**: T008 → T009 ‖ T010

### Within apply-layers.ts

All tasks T001–T006 edit the same single file and must be done sequentially. Suggested authoring order:
1. T001: scaffold (args, validation, USAGE)
2. T002: `enumerateLayerFiles` helper
3. T003: `readHeader` helper
4. T004: override loop
5. T006: unauthorised loop
6. T005: summary + exit

### Parallel Opportunities

- T009 and T010 (polish smoke tests) are independent

---

## Parallel Example

```
# All implementation is in one file — sequential:
T001 → T002 → T003 → T004 → T006 → T005 → T007

# After T007:
T008 (type-check) → T009 ‖ T010 (smoke tests)
```

---

## Implementation Strategy

### MVP (User Story 1 only)

1. T001–T005 — complete override apply with verification
2. **STOP and VALIDATE**: run against `../layer ../verify`, confirm override files applied or failed correctly

### Full delivery

1. MVP
2. T006 — unconditional unauthorised apply
3. T007 — error reporting verification pass
4. T008–T010 — polish

---

## Notes

- No tests requested; test tasks omitted
- All tasks edit `apply-layers.ts` — no parallel implementation possible within US phases
- T007 is intentionally a verification pass (read, inspect, patch gaps) — it may produce zero code changes if T001–T006 already cover all cases
- `enumerateLayerFiles` should handle a missing subdirectory gracefully (return `[]`) since either `overrides/` or `unauthorised/` may not exist
