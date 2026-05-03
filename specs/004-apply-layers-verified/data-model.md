# Data Model: Apply Layers to Verify Directory

**Feature**: 004-apply-layers-verified
**Date**: 2026-05-03

## New Entities

### LayerFile

A file discovered in `<layerDir>/overrides/` or `<layerDir>/unauthorised/`.

| Field       | Type                       | Description                                                   |
|-------------|----------------------------|---------------------------------------------------------------|
| `relPath`   | `string`                   | Path relative to the subdirectory root (e.g. `src/Header.tsx`) |
| `sourcePath`| `string`                   | Absolute path to the file in the layer directory              |
| `subdir`    | `'overrides' \| 'unauthorised'` | Which layer subdirectory the file came from             |

---

### ApplyResult

Outcome of processing one `LayerFile`.

| Field           | Type                | Description                                        |
|-----------------|---------------------|----------------------------------------------------|
| `file`          | `LayerFile`         | The layer file that was processed                  |
| `destPath`      | `string`            | Absolute destination path in the verify directory  |
| `applied`       | `boolean`           | `true` if the file was successfully copied         |
| `failureReason` | `string \| undefined` | Human-readable reason if `applied` is `false`    |

---

### VerificationCheck (overrides only)

The two-gate check applied to each override file before copying.

| Check | Condition | Failure message |
|---|---|---|
| Pre-existence | `<verifyDir>/<relPath>` must exist | `file not found in verify directory` |
| Tag presence | First 5 lines of verify file must contain `@wbsp-override` | `missing @wbsp-override tag` |

---

## Processing Flow

```
apply-layers.ts
  │
  ├── Enumerate layerDir/overrides/ → []LayerFile
  │     For each LayerFile:
  │       1. verifyPath = join(verifyDir, relPath)
  │       2. Exists? → No → ApplyResult { applied: false, failureReason: 'file not found' }
  │       3. Has @wbsp-override? → No → ApplyResult { applied: false, failureReason: 'missing tag' }
  │       4. copyFileSync(sourcePath, verifyPath)
  │       5. ApplyResult { applied: true }
  │
  └── Enumerate layerDir/unauthorised/ → []LayerFile
        For each LayerFile:
          1. destPath = join(verifyDir, relPath)
          2. mkdirSync(dirname(destPath), { recursive: true })
          3. copyFileSync(sourcePath, destPath)
          4. ApplyResult { applied: true }
          On error → ApplyResult { applied: false, failureReason: err.message }
```

## Unchanged Shared Types

`ActionContext`, `Rule`, `ChangedFile`, `AnalysisResult` — not used by `apply-layers.ts`.
