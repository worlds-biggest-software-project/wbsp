# CLI Contract: wbsp-check-changes (v3)

**Feature**: 003-untracked-files-copy-routing
**Date**: 2026-05-03

## Invocation (unchanged)

```
npx tsx check-changes.ts <targetDir> <layersDir> [baseDir] [--help]
```

No argument changes from v2.

---

## Output Format (stdout)

**Override file — successfully copied:**
```
wbsp-override   src/components/Header.tsx → /path/to/layers/overrides/src/components/Header.tsx
```

**Unclassified file — successfully copied:**
```
unauthorised    src/lib/utils.ts → /path/to/layers/unauthorised/src/lib/utils.ts
```

**Untracked file (no tag) — successfully copied:**
```
unauthorised    src/new-feature.ts → /path/to/layers/unauthorised/src/new-feature.ts
```

**Copy failure (override):**
```
wbsp-override   src/foo.ts  [copy failed: EACCES: permission denied]
```

**Copy failure (unclassified):**
```
unauthorised    src/bar.ts  [copy failed: EACCES: permission denied]
```

**Skipped — deleted:**
```
[skipped: deleted]      src/old-file.ts
```

**Skipped — unreadable (I/O error):**
```
[skipped: unreadable]   public/broken.bin
```

**Summary line:**
```
5 file(s) changed: 2 classified, 2 unclassified, 1 skipped
```

**Copy failure warning (if any):**
```
WARNING: 1 copy failure(s) — see output above
```

---

## Layers Directory Structure After a Run

```
layers/
├── overrides/
│   └── src/
│       └── components/
│           └── Header.tsx    ← @wbsp-override files
└── unauthorised/
    └── src/
        └── lib/
            └── utils.ts      ← unclassified and binary files
```

---

## Exit Codes (unchanged from v2)

| Code | Meaning |
|------|---------|
| `0` | All operations succeeded |
| `1` | Fatal validation error OR one or more copy failures |

---

## Help Text (updated layersDir description)

```
Usage: check-changes <targetDir> <layersDir> [baseDir]

Analyzes changed and untracked files in a git repository and classifies them by rule.
@wbsp-override files are copied to layersDir/overrides/.
All other changed files are copied to layersDir/unauthorised/.

Arguments:
  targetDir    Path to the git repository to analyze
  layersDir    Path to the layers directory (overrides/ and unauthorised/ subdirs are created here)
  baseDir      Optional base directory path (for future use)

Options:
  --help       Show this help message

Rules applied (in order):
  wbsp-override   File header contains @wbsp-override tag; file is copied to layersDir/overrides/
```
