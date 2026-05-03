# CLI Contract: apply-layers

**Feature**: 004-apply-layers-verified
**Date**: 2026-05-03

## Invocation

```
npx tsx apply-layers.ts <layerDir> <verifyDir> [--help]
```

### Arguments

| Position | Name        | Required | Description                                               |
|----------|-------------|----------|-----------------------------------------------------------|
| 1        | `layerDir`  | Yes      | Path to the layers directory (contains `overrides/` and `unauthorised/`) |
| 2        | `verifyDir` | Yes      | Path to the verify directory where files are applied      |

### Flags

| Flag     | Description                  |
|----------|------------------------------|
| `--help` | Print usage and exit with `0` |

---

## Output Format (stdout)

**Override file — successfully applied:**
```
overrides       src/components/Header.tsx → /path/to/verify/src/components/Header.tsx
```

**Override file — verification failure (file not found):**
```
[failed: not found]   src/components/Footer.tsx
```

**Override file — verification failure (missing tag):**
```
[failed: no tag]      src/components/Nav.tsx
```

**Unauthorised file — successfully applied:**
```
unauthorised    src/lib/utils.ts → /path/to/verify/src/lib/utils.ts
```

**Write failure (either subdirectory):**
```
[failed: EACCES]      src/lib/utils.ts
```

**Summary line** (always last):
```
3 file(s) processed: 2 applied, 1 failed
```

If any failures occurred, a warning follows:
```
WARNING: 1 failure(s) — see output above
```

---

## Exit Codes

| Code | Meaning                                      |
|------|----------------------------------------------|
| `0`  | All files applied (or no files to apply)     |
| `1`  | Any verification failure or write failure    |

---

## Layers Directory Structure Expected

```
layerDir/
├── overrides/
│   └── src/
│       └── components/
│           └── Header.tsx    ← must pre-exist with @wbsp-override in verifyDir
└── unauthorised/
    └── src/
        └── lib/
            └── utils.ts      ← copied unconditionally
```

---

## Help Text

```
Usage: apply-layers <layerDir> <verifyDir>

Applies layer files back to a verify directory.
Files in layerDir/overrides/ are applied only if the verify file pre-exists and has @wbsp-override.
Files in layerDir/unauthorised/ are copied unconditionally.

Arguments:
  layerDir     Path to the layers directory (must contain overrides/ and/or unauthorised/)
  verifyDir    Path to the verify directory where files are applied

Options:
  --help       Show this help message
```
