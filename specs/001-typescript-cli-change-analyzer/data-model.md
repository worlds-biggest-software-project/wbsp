# Data Model: TypeScript CLI File Change Analyzer

**Feature**: 001-typescript-cli-change-analyzer  
**Date**: 2026-05-03

## Entities

### ChangedFile

Represents a single file reported by git status.

| Field        | Type                              | Description                                      |
|-------------|-----------------------------------|--------------------------------------------------|
| `path`       | `string`                          | Relative path from the target directory root     |
| `changeType` | `'modified' \| 'added' \| 'deleted' \| 'renamed' \| 'unknown'` | Nature of the change per git status |
| `absPath`    | `string`                          | Absolute filesystem path (for file reads)        |

**Notes**:
- Deleted files have no readable content; tag inspection is skipped.
- Binary files are detected by attempting to read the header and catching non-UTF-8 sequences; tag inspection is skipped.
- Renamed files are represented as a single entry with `changeType: 'renamed'`; their new path is used.

---

### Rule

A named classification rule with a tag to match and a handler to invoke.

| Field     | Type                                      | Description                                       |
|-----------|-------------------------------------------|---------------------------------------------------|
| `name`    | `string`                                  | Human-readable rule name (e.g., `wbsp-override`)  |
| `tag`     | `string`                                  | Tag string to search for in the file header       |
| `handler` | `(file: ChangedFile, rule: Rule) => void` | Called when this rule matches the file            |

**Ordering**: Rules are evaluated in array order; the first match wins.

---

### AnalysisResult

The classification outcome for one changed file.

| Field        | Type            | Description                                               |
|-------------|-----------------|-----------------------------------------------------------|
| `file`       | `ChangedFile`   | The changed file                                          |
| `matchedRule`| `Rule \| null`  | The rule that matched, or `null` if unclassified          |
| `skipped`    | `boolean`       | True if file was skipped (deleted, binary)                |
| `skipReason` | `string \| undefined` | Reason for skip, if applicable                      |

---

### CLIOptions

Parsed command-line inputs.

| Field        | Type     | Description                          |
|-------------|----------|--------------------------------------|
| `targetDir`  | `string` | Absolute path to the target git repo |
| `layersDir`  | `string` | Absolute path to the layers directory|

## State Transitions

```
ChangedFile discovered
       │
       ▼
  Is deleted? ──yes──► AnalysisResult { skipped: true, skipReason: 'deleted' }
       │
       no
       ▼
  Is binary?  ──yes──► AnalysisResult { skipped: true, skipReason: 'binary' }
       │
       no
       ▼
  Read header (first 5 lines)
       │
       ▼
  Evaluate rules in order
       │
  ┌────┴────┐
match?     no match
  │             │
  ▼             ▼
invoke      AnalysisResult
handler     { matchedRule: null }
  │
  ▼
AnalysisResult { matchedRule: rule }
```
