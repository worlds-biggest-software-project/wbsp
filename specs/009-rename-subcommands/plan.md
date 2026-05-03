# Implementation Plan: Rename Subcommands

**Branch**: `009-rename-subcommands` | **Date**: 2026-05-03 | **Spec**: [spec.md](./spec.md)
**Input**: Feature specification from `specs/009-rename-subcommands/spec.md`

## Summary

Rename the three `wbsp` subcommands: `check` → `update-layer`, `apply` → `apply-layer`, `compare` → `compare-directories`. Changes touch five files: `wbsp.sh` (shell wrapper case statement), `wbsp.ts` (TypeScript router switch + USAGE), and three USAGE constants in `src/check-cmd.ts`, `src/apply-cmd.ts`, `src/compare-cmd.ts`. All operation logic is unchanged.

## Technical Context

**Language/Version**: TypeScript 5 / Bash (existing)
**Primary Dependencies**: None new
**Storage**: N/A
**Testing**: Manual smoke test with new names; confirm old names produce errors
**Target Platform**: macOS / Linux developer workstation
**Project Type**: CLI tool — string replacements only
**Performance Goals**: N/A
**Constraints**: Old names must NOT work after the change (no backward-compat aliases)

## Constitution Check

No project constitution defined. No gates to evaluate.

*Post-design check*: Five files changed, all string substitutions. Zero behaviour changes to operation logic.

## Project Structure

### Documentation (this feature)

```text
specs/009-rename-subcommands/
├── plan.md              # This file
├── contracts/
│   └── cli-contract.md  # Updated CLI contract
└── tasks.md             # Phase 2 output (/speckit-tasks)
```

### Source Code (files changed)

```text
scripts/
├── wbsp.sh              # MODIFIED — case statement renamed
├── wbsp.ts              # MODIFIED — switch cases + USAGE string
└── src/
    ├── check-cmd.ts     # MODIFIED — USAGE string only
    ├── apply-cmd.ts     # MODIFIED — USAGE string only
    └── compare-cmd.ts   # MODIFIED — USAGE string only
```

## Name Mapping

| File | Old value | New value |
|------|-----------|-----------|
| `wbsp.sh` | `check)` | `update-layer)` |
| `wbsp.sh` | `apply)` | `apply-layer)` |
| `wbsp.sh` | `compare)` | `compare-directories)` |
| `wbsp.ts` | `'check'` (switch case) | `'update-layer'` |
| `wbsp.ts` | `'apply'` (switch case) | `'apply-layer'` |
| `wbsp.ts` | `'compare'` (switch case) | `'compare-directories'` |
| `wbsp.ts` | USAGE listing `check`, `apply`, `compare` | `update-layer`, `apply-layer`, `compare-directories` |
| `src/check-cmd.ts` | `Usage: wbsp check` | `Usage: wbsp update-layer` |
| `src/apply-cmd.ts` | `Usage: wbsp apply` | `Usage: wbsp apply-layer` |
| `src/compare-cmd.ts` | `Usage: wbsp compare` | `Usage: wbsp compare-directories` |

## Complexity Tracking

No constitution violations. Five string-replacement edits across five files.
