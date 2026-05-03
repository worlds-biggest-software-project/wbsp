# CLI Contract: wbsp-check-changes (v2)

**Feature**: 002-wbsp-override-copy-layers  
**Date**: 2026-05-03

## Invocation

```
npx tsx check-changes.ts <targetDir> <layersDir> [baseDir] [--help]
```

### Arguments

| Position | Name        | Required | Description                                                        |
|----------|-------------|----------|--------------------------------------------------------------------|
| 1        | `targetDir` | Yes      | Path to the git repository whose changes are analyzed              |
| 2        | `layersDir` | Yes      | Path to the layers directory; `@wbsp-override` files are copied here |
| 3        | `baseDir`   | No       | Path to the base directory (accepted for future use; validated if provided) |

### Flags

| Flag     | Description                   |
|----------|-------------------------------|
| `--help` | Print usage and exit with `0` |

---

## Output Format (stdout)

**Classified file with successful copy:**
```
wbsp-override   src/components/Header.tsx → layers/src/components/Header.tsx
```

**Classified file with copy failure:**
```
wbsp-override   src/components/Header.tsx  [copy failed: EACCES: permission denied]
```

**Unclassified file** (unchanged from v1):
```
unclassified    src/lib/utils.ts
```

**Skipped file** (unchanged from v1):
```
[skipped: deleted]   src/old-file.ts
[skipped: binary]    public/logo.png
```

**Summary line** (always last):
```
3 file(s) changed: 1 classified, 1 unclassified, 1 skipped
```

If any copy failed, a warning follows the summary:
```
WARNING: 1 copy failure(s) — see output above
```

---

## Exit Codes

| Code | Meaning                                                  |
|------|----------------------------------------------------------|
| `0`  | All operations succeeded (including "no changed files")  |
| `1`  | Fatal validation error OR one or more copy failures      |

---

## Error Output (stderr)

Fatal errors (validation failures) go to stderr. Copy failures are printed inline to stdout.

**Examples (stderr)**:
```
Error: targetDir does not exist: /path/to/missing
Error: targetDir is not a git repository: /path/to/dir
Error: baseDir does not exist: /path/to/missing-base
Error: git is not available in PATH
```

---

## Help Text

```
Usage: check-changes <targetDir> <layersDir> [baseDir]

Analyzes changed files in a git repository and classifies them by rule.
Files tagged @wbsp-override are copied to the layers directory.

Arguments:
  targetDir    Path to the git repository to analyze
  layersDir    Path to the layers directory (copy destination for overrides)
  baseDir      Optional base directory path (for future use)

Options:
  --help       Show this help message

Rules applied (in order):
  wbsp-override   File header contains @wbsp-override tag; file is copied to layersDir
```
