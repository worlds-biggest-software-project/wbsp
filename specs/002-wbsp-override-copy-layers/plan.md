# Implementation Plan: Copy wbsp-override Files to Layers Directory

**Branch**: `002-wbsp-override-copy-layers` | **Date**: 2026-05-03 | **Spec**: [spec.md](./spec.md)  
**Input**: Feature specification from `specs/002-wbsp-override-copy-layers/spec.md`

## Summary

Extend the existing `check-changes` CLI to activate the already-accepted `layersDir` argument: when a file is classified as `wbsp-override`, copy it to the layers directory preserving the relative path. Add an optional third argument `baseDir` (accepted, validated if provided, held for future use). Extend the handler interface with an `ActionContext` so handlers receive directory paths at call time.

## Technical Context

**Language/Version**: TypeScript 5 / Node.js 20+ (unchanged from feature 001)  
**Primary Dependencies**: Node built-ins (`fs`, `path`) — no new dependencies  
**Storage**: Filesystem writes to `layersDir`  
**Testing**: Manual smoke test against `../target` and `../layers`  
**Target Platform**: macOS / Linux developer workstation or CI  
**Project Type**: CLI tool extension (incremental change to existing tool)  
**Performance Goals**: Unchanged — 100 files under 10 seconds  
**Constraints**: Copy is synchronous; no atomicity guarantee; `layersDir` must not be inside `targetDir`  
**Scale/Scope**: Same as feature 001

## Constitution Check

No project constitution defined. No gates to evaluate.  
*Post-design check*: Changes are additive — no regressions to existing classification or error-handling logic.

## Project Structure

### Documentation (this feature)

```text
specs/002-wbsp-override-copy-layers/
├── plan.md              # This file
├── research.md          # Phase 0 output
├── data-model.md        # Phase 1 output
├── quickstart.md        # Phase 1 output
├── contracts/
│   └── cli-contract.md  # Phase 1 output
└── tasks.md             # Phase 2 output (/speckit-tasks — not yet created)
```

### Source Code Changes (bin/)

Only these files change — all others from feature 001 are unchanged:

```text
bin/
├── check-changes.ts     # Parse optional baseDir; build ActionContext; pass to handlers
└── src/
    ├── types.ts         # Add ActionContext interface; update Rule.handler signature
    └── rules.ts         # Update wbsp-override handler to copy file using ctx.layersDir
```

`src/git.ts` and `src/analyzer.ts` require **no changes**.

## Implementation Phases

### Phase 1 — Type Changes (foundational, blocks all other work)

1. Add `ActionContext` interface to `bin/src/types.ts`
2. Update `Rule.handler` signature in `bin/src/types.ts`: add `ctx: ActionContext` third parameter

### Phase 2 — Handler Update (P1 story — copy behaviour)

3. Update `wbsp-override` handler in `bin/src/rules.ts`:
   - Compute `dest = path.join(ctx.layersDir, file.path)`
   - Call `fs.mkdirSync(path.dirname(dest), { recursive: true })`
   - Call `fs.copyFileSync(file.absPath, dest)`
   - Print `rule.name.padEnd(16) + file.path + ' → ' + dest` on success
   - On failure: print `rule.name.padEnd(16) + file.path + '  [copy failed: ' + err.message + ']'`; re-throw or signal failure

### Phase 3 — Entry Point Update (P1 + P3 stories — args, context, exit code)

4. Parse optional `baseDir` from `process.argv` in `bin/check-changes.ts`
5. Validate `baseDir` exists if provided
6. Construct `ActionContext` from `{ targetDir, layersDir, baseDir }`
7. Pass `ActionContext` when invoking handlers in the results loop
8. Accumulate copy failures; exit with code `1` if any occurred
9. Update `--help` text with new `baseDir` argument and `layersDir` description

### Phase 4 — Polish

10. Run `tsc --noEmit` and fix any TypeScript errors
11. Smoke test: run against `../target ../layers` and verify file is copied

## Key Design Decisions (from research.md)

- **Copy mechanism**: `fs.mkdirSync` (recursive) + `fs.copyFileSync` — zero new dependencies
- **Handler context**: `ActionContext` passed as third arg — no rule factory boilerplate
- **Error strategy**: inline print + `hadCopyFailure` flag + deferred non-zero exit
- **Output format**: `rule.name   file.path → dest` on success; `[copy failed: ...]` inline on failure

## Complexity Tracking

No constitution violations.
