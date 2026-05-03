# CLI Contract: wbsp

**Feature**: 005-unified-ts-cli  
**Date**: 2026-05-03

## Top-Level Invocation

```
npx tsx wbsp.ts <subcommand> [subcommand-args] [--help]
npx tsx wbsp.ts --help
```

### Subcommands

| Subcommand | Description |
|------------|-------------|
| `check`   | Analyze git-changed files and copy to layer directories |
| `apply`   | Apply layer files to a verify directory |
| `compare` | Compare a target directory against a verify directory |

### Top-Level Flags

| Flag     | Description                          |
|----------|--------------------------------------|
| `--help` | Print subcommand list and exit with `0` |

---

## `check` Subcommand

```
npx tsx wbsp.ts check <targetDir> <layersDir> [baseDir] [--help]
```

Identical behaviour to the existing `check-changes.ts` script.

### Arguments

| Position | Name        | Required | Description |
|----------|-------------|----------|-------------|
| 1        | `targetDir` | Yes | Path to the git repository whose changes are analyzed |
| 2        | `layersDir` | Yes | Path to the layers directory (`overrides/` and `unauthorised/` created here) |
| 3        | `baseDir`   | No  | Optional base directory path (reserved for future use) |

### Output Format (stdout)

```
wbsp-override   src/components/Header.tsx → /abs/path/to/layersDir/overrides/src/components/Header.tsx
unauthorised    src/lib/utils.ts → /abs/path/to/layersDir/unauthorised/src/lib/utils.ts
[skipped: deleted]   src/old-file.ts

4 file(s) changed: 1 classified, 2 unclassified, 1 skipped
```

### Exit Codes

| Code | Meaning |
|------|---------|
| `0`  | Success (including zero changed files) |
| `1`  | Any copy failure, argument error, or git error |

---

## `apply` Subcommand

```
npx tsx wbsp.ts apply <layerDir> <verifyDir> [--help]
```

Identical behaviour to the existing `apply-layers.ts` script.

### Arguments

| Position | Name        | Required | Description |
|----------|-------------|----------|-------------|
| 1        | `layerDir`  | Yes | Path to the layers directory (contains `overrides/` and/or `unauthorised/`) |
| 2        | `verifyDir` | Yes | Path to the verify directory where files are applied |

### Output Format (stdout)

```
overrides       src/components/Header.tsx → /abs/path/to/verifyDir/src/components/Header.tsx
[failed: not found]   src/components/Footer.tsx
unauthorised    src/lib/utils.ts → /abs/path/to/verifyDir/src/lib/utils.ts

3 file(s) processed: 2 applied, 1 failed
WARNING: 1 failure(s) — see output above
```

### Exit Codes

| Code | Meaning |
|------|---------|
| `0`  | All files applied (or no files to process) |
| `1`  | Any verification failure or write failure |

---

## `compare` Subcommand

```
npx tsx wbsp.ts compare <targetDir> <verifyDir> [--help]
```

### Arguments

| Position | Name        | Required | Description |
|----------|-------------|----------|-------------|
| 1        | `targetDir` | Yes | Path to the directory considered the source of truth |
| 2        | `verifyDir` | Yes | Path to the directory being verified against target |

### Output Format (stdout)

One line per differing file, sorted by relative path:

```
+ src/components/NewFile.tsx
- src/lib/RemovedFile.ts
~ src/pages/index.tsx
```

**Prefix meanings**:

| Prefix | Meaning |
|--------|---------|
| `+`    | File exists in `targetDir` only |
| `-`    | File exists in `verifyDir` only |
| `~`    | File exists in both but content differs |

**Summary line** (always last):

```
3 difference(s): 1 target-only, 1 verify-only, 1 modified
```

When no differences found:

```
0 difference(s)
```

**Excluded paths**: Any file whose relative path contains a segment named `node_modules` or `prisma` is silently excluded from the output.

### Exit Codes

| Code | Meaning |
|------|---------|
| `0`  | No differences found (directories are in sync) |
| `1`  | One or more differences found, OR argument/validation error |

---

## Error Output (stderr)

All errors are written to stderr. Examples:

```
Error: targetDir does not exist: /path/to/dir
Error: verifyDir does not exist: /path/to/dir
Error: unknown subcommand: "foo" — run with --help for usage
```

---

## Top-Level Help Text

```
Usage: wbsp <subcommand> [args]

Subcommands:
  check    Analyze git-changed files and copy to layer directories
  apply    Apply layer files to a verify directory
  compare  Compare a target directory against a verify directory

Run `wbsp <subcommand> --help` for subcommand-specific usage.
```
