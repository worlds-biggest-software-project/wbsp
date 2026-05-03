# Implementation Plan: Apply Layers to Verify Directory

**Branch**: `004-apply-layers-verified` | **Date**: 2026-05-03 | **Spec**: [spec.md](./spec.md)
**Input**: Feature specification from `specs/004-apply-layers-verified/spec.md`

## Summary

Create a new standalone CLI script `apply-layers.ts` that is the inverse of `check-changes.ts`. It reads files from `<layerDir>/overrides/` and `<layerDir>/unauthorised/` and applies them to `<verifyDir>`. Override files are subject to a two-gate check (pre-existence + `@wbsp-override` tag in the verify file) before copying; unauthorised files are copied unconditionally. No existing files change — this is a pure addition.

## Technical Context

**Language/Version**: TypeScript 5 / Node.js 20+ (unchanged)
**Primary Dependencies**: Node built-ins (`fs`, `path`) — no new dependencies
**Storage**: Filesystem writes to `<verifyDir>`; read-only access to `<layerDir>`
**Testing**: Manual smoke test against `../layer` and `../verify`
**Target Platform**: macOS / Linux developer workstation or CI
**Project Type**: CLI tool (new standalone script alongside `check-changes.ts`)
**Performance Goals**: Process all files in a typical layer directory in under 10 seconds
**Constraints**: No modification of `layerDir`; verifyDir must already exist

## Constitution Check

No project constitution defined. No gates to evaluate.
*Post-design check*: Pure addition — no existing files modified.

## Project Structure

### Documentation (this feature)

```text
specs/004-apply-layers-verified/
├── plan.md              # This file
├── research.md          # Phase 0 output
├── data-model.md        # Phase 1 output
├── quickstart.md        # Phase 1 output
├── contracts/
│   └── cli-contract.md  # Phase 1 output
└── tasks.md             # Phase 2 output (/speckit-tasks — not yet created)
```

### Source Code (only new files)

```text
.wbsp/scripts/
├── apply-layers.ts      # NEW — complete CLI entry point; self-contained
└── src/
    └── types.ts         # Unchanged; apply-layers.ts may import shared types if needed
```

No existing files change. `src/git.ts`, `src/rules.ts`, `src/analyzer.ts`, `check-changes.ts` are untouched.

## Implementation Phases

### Phase 1 — Core Script (US1 + US2)

1. Create `apply-layers.ts` with:
   - `USAGE` constant and `--help` / missing-args handling
   - `layerDir` / `verifyDir` argument parsing and validation (both must exist)
   - `enumerateLayerFiles(subdir: string): LayerFile[]` helper using `fs.readdirSync(..., { recursive: true, withFileTypes: true })`
   - `readHeader(filePath: string): string[] | null` helper — reads first 5 lines; returns `null` on I/O error or binary content
   - Override processing loop: check pre-existence → check tag → copy → report
   - Unauthorised processing loop: `mkdirSync` + `copyFileSync` unconditionally → report
   - Summary line and `WARNING` suffix if any failures
   - Exit code `0` on full success, `1` on any failure

### Phase 2 — Polish

2. Run `npx tsc --noEmit` — fix any type errors
3. Smoke test: run against `../layer ../verify`, verify override and unauthorised files are applied correctly

## Key Design Decisions (from research.md)

- **File enumeration**: `fs.readdirSync(dir, { recursive: true, withFileTypes: true })` — Node 20 native
- **Tag check**: inline `readHeader()` in `apply-layers.ts` — no shared module needed at this stage
- **Unconditional copy for unauthorised**: per clarification — `mkdirSync` + `copyFileSync`, no existence check
- **Standalone script**: no subcommand routing; `apply-layers.ts` is independently runnable

## Complexity Tracking

No constitution violations. Pure addition; zero impact on existing features.
