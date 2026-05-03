# Tasks: Copy wbsp-override Files to Layers Directory

**Input**: Design documents from `specs/002-wbsp-override-copy-layers/`
**Prerequisites**: plan.md, spec.md, research.md, data-model.md, contracts/cli-contract.md

**Context**: This feature extends the existing CLI from feature 001. Only `src/types.ts`, `src/rules.ts`, and `check-changes.ts` change. `src/git.ts` and `src/analyzer.ts` are untouched.

## Format: `[ID] [P?] [Story] Description`

- **[P]**: Can run in parallel (different files, no incomplete dependencies)
- **[Story]**: User story label (US1, US2)
- Exact file paths included in every description

---

## Phase 1: Setup

No new project setup required — this feature extends an already-initialised TypeScript project.

---

## Phase 2: Foundational (Blocking Prerequisites)

**Purpose**: Update shared types before any handler or entry-point work can begin

**⚠️ CRITICAL**: T001 must be complete before T002 or T003

- [x] T001 Add `ActionContext` interface to `bin/src/types.ts` with fields `targetDir: string`, `layersDir: string`, `baseDir?: string`; update `Rule.handler` type to `(file: ChangedFile, rule: Rule, ctx: ActionContext) => void`

**Checkpoint**: Types updated — handler and entry point changes can now proceed

---

## Phase 3: User Story 1 — Copy Override Files to Layers on Analysis (Priority: P1) 🎯 MVP

**Goal**: When a `@wbsp-override` file is found, copy it to `layersDir` at the same relative path; report the destination in the output line.

**Independent Test**: Run `tsx check-changes.ts ../target ../layers` against a target directory with a `@wbsp-override`-tagged changed file. Verify the file appears in `../layers/` at the correct relative path and the output line shows the `→ <dest>` annotation.

### Implementation for User Story 1

- [x] T002 [P] [US1] Update `bin/src/rules.ts`: add `fs` and `path` imports; rewrite the `wbsp-override` handler to accept `(file, rule, ctx)`, compute `dest = path.join(ctx.layersDir, file.path)`, call `fs.mkdirSync(path.dirname(dest), { recursive: true })`, call `fs.copyFileSync(file.absPath, dest)`, and print `rule.name.padEnd(16) + file.path + ' → ' + dest` on success; on any error print `rule.name.padEnd(16) + file.path + '  [copy failed: ' + (err as Error).message + ']'` and re-throw
- [x] T003 [P] [US1] Update `bin/check-changes.ts`: parse optional third positional arg as `baseDir`; if provided validate it exists with `fs.existsSync` (print error to stderr and exit 1 if not); build `ActionContext` object `{ targetDir, layersDir, baseDir }`; pass it as third argument when calling `result.matchedRule.handler(result.file, result.matchedRule, actionContext)`; update `USAGE` constant with the `[baseDir]` argument and updated `layersDir` description

**Checkpoint**: US1 complete — running the CLI copies `@wbsp-override` files and prints `→ <dest>`

---

## Phase 4: User Story 2 — Report Copy Outcome in Output (Priority: P2)

**Goal**: Copy failures are reported inline and cause a non-zero exit code after all files are processed.

**Independent Test**: Invoke the CLI where the `layersDir` is not writable (or temporarily remove write permission). Verify the output shows `[copy failed: ...]` for the affected file, remaining files are still processed, and the exit code is `1`.

### Implementation for User Story 2

- [x] T004 [US2] Update `bin/check-changes.ts`: wrap the `handler` call in a try/catch; on catch, set a `hadCopyFailure = true` flag and print `WARNING: <N> copy failure(s) — see output above` after the summary line; exit with code `1` if `hadCopyFailure` is true (in addition to the existing error-exit conditions)
- [x] T005 [US2] Update `bin/check-changes.ts`: update the `--help` text to reflect the new `layersDir` description ("copy destination for overrides") and `[baseDir]` optional argument, matching the format in `specs/002-wbsp-override-copy-layers/contracts/cli-contract.md`

**Checkpoint**: US2 complete — copy failures are visible in output and reflected in exit code

---

## Phase 5: Polish & Cross-Cutting Concerns

- [x] T006 Run `npx tsc --noEmit` in `bin/` and fix any TypeScript errors caused by the handler signature change
- [x] T007 Smoke test: run `npx tsx check-changes.ts ../target ../layers` and verify (1) `@wbsp-override` files appear in `../layers/` at the correct path, (2) output shows `→ <dest>`, (3) exit code is `0`
- [x] T008 [P] Smoke test optional baseDir: run `npx tsx check-changes.ts ../target ../layers ../base` and verify the tool accepts the argument and behaves identically to the two-argument form

---

## Dependencies & Execution Order

### Phase Dependencies

- **Foundational (Phase 2)**: T001 — must complete first; blocks T002 and T003
- **US1 (Phase 3)**: T001 done → T002 ‖ T003 (different files, can run in parallel) → both must be done before US2
- **US2 (Phase 4)**: T002 + T003 done → T004 → T005
- **Polish (Phase 5)**: all story phases done → T006 → T007 ‖ T008

### Within User Story 1

T002 (`rules.ts`) and T003 (`check-changes.ts`) edit different files and can be done in parallel once T001 is complete.

### Parallel Opportunities

- T002 and T003 are independent (different files)
- T007 and T008 are independent smoke tests

---

## Parallel Example: User Story 1

```
# After T001 (types) is complete:
Task: "Update bin/src/rules.ts with copy handler"       (T002)
Task: "Update bin/check-changes.ts with ActionContext"  (T003)

# Then sequentially:
Task: "Add copy failure tracking"   (T004) — needs T003
Task: "Update --help text"          (T005) — needs T003
```

---

## Implementation Strategy

### MVP (User Story 1 only)

1. T001 — update types
2. T002 ‖ T003 — update handler and entry point
3. Run smoke test (`tsx check-changes.ts ../target ../layers`)
4. **STOP and VALIDATE** — file copied, output correct

### Full delivery

1. MVP
2. T004 + T005 — copy failure reporting and help text
3. T006 + T007 + T008 — type-check and polish

---

## Notes

- No tests requested in the spec; test tasks omitted
- T002 (`rules.ts`) re-throws copy errors — T004 (`check-changes.ts`) catches them in the handler call wrapper
- The commented-out `wbsp-generated` example in `rules.ts` will need its handler signature updated to `(file, rule, ctx)` for TypeScript to accept it (even commented, tsc may flag it — update the comment if needed)
