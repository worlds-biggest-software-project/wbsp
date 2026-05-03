# CLI Contract: wbsp-check-changes

**Feature**: 001-typescript-cli-change-analyzer  
**Date**: 2026-05-03

## Invocation

```
npx tsx check-changes.ts <targetDir> <layersDir> [--help]
```

### Arguments

| Position | Name        | Required | Description                                            |
|----------|-------------|----------|--------------------------------------------------------|
| 1        | `targetDir` | Yes      | Path to the git repository whose changes are analyzed  |
| 2        | `layersDir` | Yes      | Path to the layers directory (context for analysis)    |

### Flags

| Flag     | Description                  |
|----------|------------------------------|
| `--help` | Print usage and exit with 0  |

---

## Output Format (stdout)

One line per changed file:

```
[RULE]   path/to/file.ts
```

Where `RULE` is the matched rule name (e.g., `wbsp-override`) or `unclassified`.

**Example output**:
```
wbsp-override   src/components/Header.tsx
unclassified    src/lib/utils.ts
unclassified    src/pages/index.tsx
wbsp-override   src/styles/globals.css
```

**Summary line** (always last):
```
4 file(s) changed: 2 classified, 2 unclassified
```

**Skipped files** (deleted or binary) appear as:
```
[skipped: deleted]   src/old-file.ts
[skipped: binary]    public/logo.png
```

---

## Exit Codes

| Code | Meaning                                              |
|------|------------------------------------------------------|
| `0`  | Success (including "no changed files" case)          |
| `1`  | Fatal error (missing args, bad path, git unavailable)|

---

## Error Output (stderr)

All errors are written to stderr, not stdout.

**Examples**:
```
Error: targetDir does not exist: /path/to/missing
Error: targetDir is not a git repository: /path/to/dir
Error: git is not available in PATH
```

---

## Help Text

```
Usage: check-changes <targetDir> <layersDir>

Analyzes changed files in a git repository and classifies them by rule.

Arguments:
  targetDir    Path to the git repository to analyze
  layersDir    Path to the layers directory

Options:
  --help       Show this help message

Rules applied (in order):
  wbsp-override   File header contains @wbsp-override tag
```
