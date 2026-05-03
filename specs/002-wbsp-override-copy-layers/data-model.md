# Data Model: Copy wbsp-override Files to Layers Directory

**Feature**: 002-wbsp-override-copy-layers  
**Date**: 2026-05-03

## Changed/New Entities

### ActionContext *(new)*

Passed to every rule handler at invocation time. Gives handlers access to directory paths without closing over global state.

| Field       | Type              | Required | Description                                          |
|-------------|-------------------|----------|------------------------------------------------------|
| `targetDir` | `string`          | Yes      | Absolute path to the git repository being analyzed   |
| `layersDir` | `string`          | Yes      | Absolute path to the layers copy destination         |
| `baseDir`   | `string`          | No       | Absolute path to the base directory (future use)     |

---

### Rule *(updated handler signature)*

The `handler` field gains a third parameter.

| Field     | Type                                                   | Description                              |
|-----------|--------------------------------------------------------|------------------------------------------|
| `name`    | `string`                                               | Rule name                                |
| `tag`     | `string`                                               | Tag to search for in file header         |
| `handler` | `(file: ChangedFile, rule: Rule, ctx: ActionContext) => void` | Invoked on match; may copy files    |

---

### CLIOptions *(updated)*

| Field       | Type              | Required | Description                          |
|-------------|-------------------|----------|--------------------------------------|
| `targetDir` | `string`          | Yes      | Absolute path to git repository      |
| `layersDir` | `string`          | Yes      | Absolute path to layers directory    |
| `baseDir`   | `string`          | No       | Absolute path to base directory      |

---

### CopyResult *(new, internal)*

Not a persisted entity — represents the outcome of one copy operation, used by the handler to determine what to print.

| Field       | Type                | Description                                      |
|-------------|---------------------|--------------------------------------------------|
| `src`       | `string`            | Absolute source path                             |
| `dest`      | `string`            | Absolute destination path                        |
| `success`   | `boolean`           | Whether the copy succeeded                       |
| `error`     | `string | undefined`| Error message if copy failed                     |

---

## Unchanged Entities

`ChangedFile`, `AnalysisResult`, `ChangeType` — unchanged from feature 001.

## Handler Call Flow (updated)

```
check-changes.ts: for each AnalysisResult
       │
       ├── skipped? → print skip line
       │
       ├── matchedRule? → call rule.handler(file, rule, actionContext)
       │                       │
       │                       └── wbsp-override handler:
       │                             1. Compute dest = path.join(layersDir, file.path)
       │                             2. mkdirSync(path.dirname(dest), { recursive: true })
       │                             3. copyFileSync(file.absPath, dest)
       │                             4. Print classification + copy destination (or failure)
       │
       └── unclassified → print unclassified line
```
