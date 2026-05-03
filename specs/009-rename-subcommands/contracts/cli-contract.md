# CLI Contract: wbsp (updated subcommand names)

**Feature**: 009-rename-subcommands
**Date**: 2026-05-03
**Supersedes**: `specs/005-unified-ts-cli/contracts/cli-contract.md`

## Top-Level Invocation

```
npx tsx wbsp.ts <subcommand> [subcommand-args] [--help]
npx tsx wbsp.ts --help
./wbsp.sh <subcommand> [flags]
```

### Subcommands

| Subcommand | Replaces | Description |
|------------|----------|-------------|
| `update-layer` | `check` | Analyze git-changed files and copy to layer directories |
| `apply-layer` | `apply` | Apply layer files to a verify directory |
| `compare-directories` | `compare` | Compare a target directory against a verify directory |

Old names (`check`, `apply`, `compare`) are no longer accepted and produce an error.

---

## `update-layer` Subcommand

```
npx tsx wbsp.ts update-layer <targetDir> <layersDir> [baseDir] [--help]
./wbsp.sh update-layer [flags]
```

Behaviour identical to former `check` subcommand.

---

## `apply-layer` Subcommand

```
npx tsx wbsp.ts apply-layer <layerDir> <verifyDir> [--help]
./wbsp.sh apply-layer [flags]
```

Behaviour identical to former `apply` subcommand.

---

## `compare-directories` Subcommand

```
npx tsx wbsp.ts compare-directories <targetDir> <verifyDir> [--help]
./wbsp.sh compare-directories [flags]
```

Behaviour identical to former `compare` subcommand.

### Exit Codes

| Code | Meaning |
|------|---------|
| `0`  | No differences found (directories in sync) |
| `1`  | Differences found, OR argument/validation error |

---

## Updated Top-Level Help

```
Usage: wbsp <subcommand> [args]

Subcommands:
  update-layer        Analyze git-changed files and copy to layer directories
  apply-layer         Apply layer files to a verify directory
  compare-directories Compare a target directory against a verify directory

Run `wbsp <subcommand> --help` for subcommand-specific usage.
```
