# Data Model: Unified TypeScript CLI

**Feature**: 005-unified-ts-cli  
**Date**: 2026-05-03

## Existing Types (unchanged — `src/types.ts`)

These types are already defined and used by the `check` subcommand. No changes.

- **`ChangedFile`**: `{ path: string, changeType: ChangeType, absPath: string }` — a file reported by `git status`.
- **`ActionContext`**: `{ targetDir: string, layersDir: string, baseDir?: string }` — runtime paths for the `check` operation.
- **`Rule`**: `{ name: string, tag: string, handler: fn }` — a classification rule applied to changed files.
- **`AnalysisResult`**: `{ file, matchedRule, skipped, skipReason? }` — outcome of applying rules to one file.

---

## New Types (to be added — `src/compare-cmd.ts` or a new `src/compare-types.ts`)

### `CompareEntry`

A file discovered during directory traversal for the `compare` subcommand.

| Field | Type | Description |
|-------|------|-------------|
| `relPath` | `string` | Path relative to the root being traversed (forward-slash separated) |
| `absPath` | `string` | Absolute path on disk |

### `CompareResult`

The outcome of comparing one relative path across both directories.

| Field | Type | Description |
|-------|------|-------------|
| `relPath` | `string` | The relative path being compared |
| `status` | `'+' \| '-' \| '~'` | `+` target-only, `-` verify-only, `~` content differs |

### `ExcludedDirs`

A constant `Set<string>` of directory name segments to skip during traversal: `{ 'node_modules', 'prisma' }`. Checked against every path segment, not just the top level.

---

## Module Responsibilities

| Module | Responsibility |
|--------|---------------|
| `wbsp.ts` | Subcommand routing; top-level `--help`; exit-code propagation |
| `src/check-cmd.ts` | Extracted `check` logic (was `check-changes.ts` `main()`) |
| `src/apply-cmd.ts` | Extracted `apply` logic (was `apply-layers.ts` `main()`) |
| `src/compare-cmd.ts` | New `compare` logic: traversal, exclusion, content comparison, output |
| `src/types.ts` | Shared types (unchanged) |
| `src/rules.ts` | Classification rules (unchanged) |
| `src/analyzer.ts` | Rule-matching logic (unchanged) |
| `src/git.ts` | Git status reader (unchanged) |
| `check-changes.ts` | Thin shim: `runCheck(process.argv.slice(2))` |
| `apply-layers.ts` | Thin shim: `runApply(process.argv.slice(2))` |
