# Implementation Plan: Extended Compare Exclusions

**Branch**: `006-compare-exclusions` | **Date**: 2026-05-03 | **Spec**: [spec.md](./spec.md)
**Input**: Feature specification from `specs/006-compare-exclusions/spec.md`

## Summary

Extend the exclusion lists in `scripts/src/compare-cmd.ts` to suppress tooling and framework noise from `wbsp compare` output. Two constants change: `EXCLUDED_DIRS` gains six new directory-name segments (`.next`, `.claude`, `.git`, `.specify`, `specs`, `.skills`), and a new `EXCLUDED_FILES` constant is added for filename exclusions (`CLAUDE.md`). The `walkDir` function gains one additional filter line. No other logic changes.

## Technical Context

**Language/Version**: TypeScript 5 / Node.js 20+ (unchanged)
**Primary Dependencies**: Node built-ins — no new dependencies
**Storage**: N/A
**Testing**: Manual smoke test confirming excluded paths no longer appear in output
**Target Platform**: macOS / Linux developer workstation or CI
**Project Type**: CLI tool — single file modification
**Performance Goals**: No change (filtering is O(n) on path segments)
**Constraints**: Exclusions are hardcoded — no configurable exclusion file in this feature

## Constitution Check

No project constitution defined. No gates to evaluate.

*Post-design check*: Single file modified (`scripts/src/compare-cmd.ts`). Pure addition of filter constants; zero behaviour change for non-excluded paths.

## Project Structure

### Documentation (this feature)

```text
specs/006-compare-exclusions/
├── plan.md              # This file
├── research.md          # Phase 0 output
├── data-model.md        # Phase 1 output
├── quickstart.md        # Phase 1 output
├── contracts/
│   └── cli-contract.md  # Phase 1 output (compare section only)
└── tasks.md             # Phase 2 output (/speckit-tasks — not yet created)
```

### Source Code (only changed file)

```text
scripts/src/
└── compare-cmd.ts    # MODIFIED — EXCLUDED_DIRS extended, EXCLUDED_FILES added, walkDir updated, USAGE updated
```

## Implementation

### Step 1 — Update `scripts/src/compare-cmd.ts`

1. Replace `EXCLUDED_DIRS` with the extended set:
   `node_modules`, `prisma`, `.next`, `.claude`, `.git`, `.specify`, `specs`, `.skills`

2. Add `EXCLUDED_FILES = new Set(['CLAUDE.md'])` immediately after `EXCLUDED_DIRS`.

3. In `walkDir`, add a second filter after the existing `EXCLUDED_DIRS` check:
   skip if `segments[segments.length - 1]` is in `EXCLUDED_FILES`.

4. Update the `USAGE` constant to list all excluded paths and filenames.

### Step 2 — Verify

5. Run `npm run check` (tsc --noEmit) — must exit 0.
6. Smoke test: run `wbsp compare ../../target ../../verify` and confirm `.next/`, `.git/`, `.specify/`, `specs/`, `.claude/`, and `CLAUDE.md` entries do NOT appear in output.
7. Confirm non-excluded differences still appear (e.g., `app/page.tsx` if it differs).

## Key Design Decisions (from research.md)

- **Two separate sets**: `EXCLUDED_DIRS` for path-segment matching; `EXCLUDED_FILES` for filename matching — distinct semantics, easy to extend independently.
- **No depth restriction**: all new exclusions apply at any depth, consistent with existing behaviour.
- **USAGE update**: help text updated to list all exclusions so users can discover them via `--help`.

## Complexity Tracking

No constitution violations. One file modified, two constants changed, one filter line added.
