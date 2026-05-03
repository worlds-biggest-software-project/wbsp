# Implementation Plan: Untracked Files and Copy Routing

**Branch**: `003-untracked-files-copy-routing` | **Date**: 2026-05-03 | **Spec**: [spec.md](./spec.md)
**Input**: Feature specification from `specs/003-untracked-files-copy-routing/spec.md`

## Summary

Three related changes: (1) add `--untracked-files=all` to the git status query so untracked files appear alongside tracked changes; (2) route `@wbsp-override` copies to `<layersDir>/overrides/` instead of the root; (3) copy all unclassified changed/untracked files to `<layersDir>/unauthorised/`. A shared `copyToLayer` helper centralises the `mkdirSync + copyFileSync` pattern. Binary-content files (readable bytes, non-UTF-8) are now routed to `unauthorised/` rather than silently skipped.

## Technical Context

**Language/Version**: TypeScript 5 / Node.js 20+ (unchanged)
**Primary Dependencies**: Node built-ins only — no new dependencies
**Storage**: Filesystem writes to `<layersDir>/overrides/` and `<layersDir>/unauthorised/`
**Testing**: Manual smoke test against `../target` and `../layers`
**Target Platform**: macOS / Linux developer workstation or CI
**Project Type**: CLI tool extension (incremental change to existing tool)
**Performance Goals**: Unchanged
**Constraints**: All changed and untracked (non-deleted, non-unreadable) files must be copied

## Constitution Check

No project constitution defined. No gates to evaluate.
*Post-design check*: Additive changes; existing error-handling and exit-code logic preserved.

## Project Structure

### Documentation (this feature)

```text
specs/003-untracked-files-copy-routing/
├── plan.md              # This file
├── research.md          # Phase 0 output
├── data-model.md        # Phase 1 output
├── quickstart.md        # Phase 1 output
├── contracts/
│   └── cli-contract.md  # Phase 1 output
└── tasks.md             # Phase 2 output (/speckit-tasks — not yet created)
```

### Source Code Changes (bin/)

Four files change; `src/analyzer.ts` is the only non-trivial logic change outside `check-changes.ts`:

```text
bin/
├── check-changes.ts     # Add copyToLayer helper; route unclassified+binary to unauthorised/; update help text
└── src/
    ├── types.ts         # Add 'untracked' to ChangeType union; rename skipReason 'binary' → 'unreadable'
    ├── git.ts           # Add --untracked-files=all flag; include '??' lines as changeType:'untracked'
    ├── rules.ts         # Update wbsp-override handler: copy to overrides/ subdir
    └── analyzer.ts      # Binary-content files: return unclassified (not skipped); rename skip to 'unreadable'
```

## Implementation Phases

### Phase 1 — Types (foundational)

1. Add `'untracked'` to `ChangeType` in `bin/src/types.ts`
2. Update `skipReason` documentation comment: `'binary'` is renamed to `'unreadable'` (only for I/O errors now)

### Phase 2 — Git query (P1 story)

3. Add `'--untracked-files=all'` to the `spawnSync` args array in `bin/src/git.ts`
4. Change `if (xy.trim() === '??') return []` to include `??` lines with `changeType: 'untracked'`

### Phase 3 — Analyzer (binary-content routing)

5. In `bin/src/analyzer.ts`: change the replacement-char check from returning `{ skipped: true, skipReason: 'binary' }` to returning `{ file, matchedRule: null, skipped: false }` (unclassified — will be routed to `unauthorised/` by the orchestrator); rename catch-block `skipReason` from `'binary'` to `'unreadable'`

### Phase 4 — Copy routing (P1, P2, P3 stories)

6. In `bin/src/rules.ts`: update `wbsp-override` handler to call `copyToLayer(file, 'overrides', ctx)` — see step 8 for the helper
7. In `bin/check-changes.ts`: add `copyToLayer(file, subdir, ctx)` helper that computes `dest = path.join(ctx.layersDir, subdir, file.path)`, calls `mkdirSync` + `copyFileSync`, and returns `dest`
8. In `bin/check-changes.ts`: update unclassified branch to call `copyToLayer(file, 'unauthorised', ctx)`, wrap in try/catch to track failures, print `'unauthorised'.padEnd(16) + file.path + ' → ' + dest`
9. In `bin/check-changes.ts`: update skipped branch — change `'binary'` check to `'unreadable'`; update `[skipped: ...]` label accordingly
10. In `bin/check-changes.ts`: update `USAGE` help text to describe `overrides/` and `unauthorised/` subdirectories

### Phase 5 — Polish

11. `npx tsc --noEmit` — fix any type errors
12. Smoke test: run against `../target ../layers`, verify `layers/overrides/` and `layers/unauthorised/` populated correctly
13. Verify untracked file detection: create a new file in `../target`, run CLI, confirm it appears in output

## Key Design Decisions (from research.md)

- **Untracked files**: `--untracked-files=all` flag — git expands dirs, no filesystem traversal needed
- **Copy routing**: `copyToLayer(file, subdir, ctx)` helper in `check-changes.ts`
- **Binary-content files**: now routed to `unauthorised/` instead of being silently skipped
- **`skipReason: 'unreadable'`**: reserved for true I/O failures only

## Complexity Tracking

No constitution violations.
