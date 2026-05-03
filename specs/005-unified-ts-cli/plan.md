# Implementation Plan: Unified TypeScript CLI

**Branch**: `005-unified-ts-cli` | **Date**: 2026-05-03 | **Spec**: [spec.md](./spec.md)
**Input**: Feature specification from `specs/005-unified-ts-cli/spec.md`

## Summary

Merge the two existing standalone TypeScript scripts (`check-changes.ts`, `apply-layers.ts`) into a single entry point `wbsp.ts` that routes to three subcommands: `check`, `apply`, and `compare`. The `compare` subcommand is new — it recursively diffs two directories, excluding `node_modules` and `prisma` at any depth, and reports differences as a categorised `+`/`-`/`~` prefix list. Existing script behaviour is preserved exactly: both scripts become thin shims calling the same extracted logic.

## Technical Context

**Language/Version**: TypeScript 5 / Node.js 20+  
**Primary Dependencies**: Node built-ins (`fs`, `path`) — no new dependencies  
**Storage**: Filesystem reads only (compare); filesystem writes to verifyDir/layersDir (check/apply)  
**Testing**: Manual smoke test against `../target` and `../verify` using existing helper scripts  
**Target Platform**: macOS / Linux developer workstation or CI  
**Project Type**: CLI tool (unified entry point + three subcommand modules)  
**Performance Goals**: Process a typical project directory in under 30 seconds  
**Constraints**: No new npm dependencies; `node_modules` and `dist` excluded from compare by default

## Constitution Check

No project constitution defined. No gates to evaluate.

*Post-design check*: The two existing scripts become one-line shims — their externally observable behaviour is unchanged. The compare subcommand is a pure addition. No existing files are removed in this feature (removal is deferred until smoke tests pass).

## Project Structure

### Documentation (this feature)

```text
specs/005-unified-ts-cli/
├── plan.md              # This file
├── research.md          # Phase 0 output
├── data-model.md        # Phase 1 output
├── quickstart.md        # Phase 1 output
├── contracts/
│   └── cli-contract.md  # Phase 1 output
└── tasks.md             # Phase 2 output (/speckit-tasks — not yet created)
```

### Source Code (changes)

```text
scripts/
├── wbsp.ts              # NEW — unified entry point; subcommand router
├── src/
│   ├── check-cmd.ts     # NEW — extracted check logic (runCheck)
│   ├── apply-cmd.ts     # NEW — extracted apply logic (runApply)
│   ├── compare-cmd.ts   # NEW — compare logic (runCompare)
│   ├── types.ts         # UNCHANGED
│   ├── rules.ts         # UNCHANGED
│   ├── analyzer.ts      # UNCHANGED
│   └── git.ts           # UNCHANGED
├── check-changes.ts     # MODIFIED — becomes a one-line shim
└── apply-layers.ts      # MODIFIED — becomes a one-line shim
```

**Structure Decision**: Single project. All new modules live under `scripts/src/` following the existing pattern. `wbsp.ts` lives at `scripts/wbsp.ts` alongside the existing standalone scripts.

## Implementation Phases

### Phase 1 — Extract and Route

1. **Create `src/check-cmd.ts`**:
   - Move the entire `main()` body from `check-changes.ts` into `export function runCheck(args: string[]): void`.
   - Replace all references to `process.argv.slice(2)` with `args`.
   - All imports from `src/` remain the same.

2. **Create `src/apply-cmd.ts`**:
   - Move the entire `main()` body from `apply-layers.ts` into `export function runApply(args: string[]): void`.
   - Replace all references to `process.argv.slice(2)` with `args`.

3. **Create `src/compare-cmd.ts`**:
   - `EXCLUDED_DIRS = new Set(['node_modules', 'prisma'])`.
   - `function walkDir(root: string): string[]` — uses `fs.readdirSync(root, { recursive: true, withFileTypes: true })`, keeps only files, splits each relative path on `/`, skips if any segment is in `EXCLUDED_DIRS`, returns sorted array of relative paths (forward-slash separated).
   - `export function runCompare(args: string[]): void`:
     - Validate args: require two positionals; print usage and exit `1` if missing.
     - Validate both directories exist; exit `1` with descriptive error if not.
     - Walk both directories → `targetPaths: Set<string>`, `verifyPaths: Set<string>`.
     - Compute `targetOnly` (`+`), `verifyOnly` (`-`), `both`.
     - For each path in `both`, read both files as `Buffer`, compare with `Buffer.compare()`; collect those that differ (`~`).
     - Sort all difference lines by `relPath`.
     - Print: `+ relPath`, `- relPath`, or `~ relPath` for each difference.
     - Print summary: `N difference(s): X target-only, Y verify-only, Z modified` (or `0 difference(s)` if clean).
     - Exit `0` if zero differences; exit `1` otherwise.

4. **Create `wbsp.ts`**:
   - Parse `process.argv[2]` as subcommand.
   - If no subcommand or `--help`: print top-level help, exit `0`.
   - Route: `check` → `runCheck(process.argv.slice(3))`, `apply` → `runApply(process.argv.slice(3))`, `compare` → `runCompare(process.argv.slice(3))`.
   - Unknown subcommand: print error to stderr naming the unrecognised command, suggest `--help`, exit `1`.

5. **Shim `check-changes.ts`**:
   - Replace the entire file body with:
     ```ts
     import { runCheck } from './src/check-cmd'
     runCheck(process.argv.slice(2))
     ```

6. **Shim `apply-layers.ts`**:
   - Replace the entire file body with:
     ```ts
     import { runApply } from './src/apply-cmd'
     runApply(process.argv.slice(2))
     ```

### Phase 2 — Verify

7. Run `npx tsc --noEmit` — fix any type errors.
8. Smoke test `check`: run `npx tsx wbsp.ts check <targetDir> <layersDir>` and verify output matches current behaviour.
9. Smoke test `apply`: run `npx tsx wbsp.ts apply <layerDir> <verifyDir>` and verify output matches current behaviour.
10. Smoke test `compare`:
    - Same directory → `0 difference(s)`, exit `0`.
    - One file added to target → `+ path/to/file`, exit `1`.
    - One file content changed → `~ path/to/file`, exit `1`.
    - File under `node_modules/` → not reported.
11. Smoke test backward-compat shims:
    - `npx tsx check-changes.ts <targetDir> <layersDir>` → same output as before.
    - `npx tsx apply-layers.ts <layerDir> <verifyDir>` → same output as before.

## Key Design Decisions (from research.md)

- **Subcommand routing**: `process.argv[2]` as subcommand key; `process.argv.slice(3)` passed as `args` to the handler — no routing library needed.
- **Extraction strategy**: Logic moved to `src/*-cmd.ts` modules; standalone scripts become one-line shims — zero behaviour change.
- **Compare traversal**: `fs.readdirSync` with `{ recursive: true, withFileTypes: true }` — Node 20 native, already used in `apply-layers.ts`.
- **Compare exclusion**: Path segment matching (`split('/').some(seg => EXCLUDED_DIRS.has(seg))`) — handles any depth.
- **Content comparison**: `Buffer.compare()` — handles both text and binary uniformly; no diff library needed.
- **Old scripts**: Kept as shims (not deleted) until smoke tests confirm parity.

## Complexity Tracking

No constitution violations. Two existing files are modified (shim-only), four new files are added, zero files deleted.
