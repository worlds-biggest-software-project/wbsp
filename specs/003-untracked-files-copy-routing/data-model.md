# Data Model: Untracked Files and Copy Routing

**Feature**: 003-untracked-files-copy-routing
**Date**: 2026-05-03

## Changed Entities

### ChangeType *(updated)*

`'untracked'` is added to the union.

```
'modified' | 'added' | 'deleted' | 'renamed' | 'untracked' | 'unknown'
```

Untracked files returned by `git status --porcelain --untracked-files=all` as `??` lines have `changeType: 'untracked'`.

---

### AnalysisResult *(updated skipReason values)*

`skipReason` previously used `'binary'` for all unreadable/binary files. This feature splits the cases:

| `skipReason` | Meaning | Copy action |
|---|---|---|
| `'deleted'` | File was removed from git | No copy |
| `'unreadable'` | File read threw an I/O error | No copy |
| *(none)* | File was read; may be binary-content | Classify + copy |

Binary-content files (valid bytes but not UTF-8 text, detected by `�` replacement chars) are no longer marked as skipped — they are returned as unclassified (`matchedRule: null, skipped: false`) and copied to `unauthorised/`.

---

### CopySubdir *(new type)*

A string literal union used by `copyToLayer`:

```
'overrides' | 'unauthorised'
```

---

## Unchanged Entities

`ChangedFile`, `Rule`, `ActionContext`, `CLIOptions` — unchanged.

---

## Copy Routing Map

| File state | Condition | Copy destination |
|---|---|---|
| Any | `changeType === 'deleted'` | `[skipped: deleted]` — no copy |
| Any | I/O error reading file | `[skipped: unreadable]` — no copy |
| Any readable | Header contains `@wbsp-override` | `<layersDir>/overrides/<path>` |
| Any readable | No matching rule (incl. binary-content) | `<layersDir>/unauthorised/<path>` |

---

## Updated Handler Call Flow

```
check-changes.ts: for each AnalysisResult
       │
       ├── skipped (deleted or unreadable) → print skip line, no copy
       │
       ├── matchedRule (wbsp-override)
       │       └── handler: copyToLayer(file, 'overrides', ctx)
       │                     print: "wbsp-override   path → dest"
       │
       └── unclassified (no rule matched, including binary-content files)
               └── copyToLayer(file, 'unauthorised', ctx)
                   print: "unauthorised    path → dest"
```

---

## `copyToLayer` Function Signature

```
copyToLayer(
  file: ChangedFile,
  subdir: 'overrides' | 'unauthorised',
  ctx: ActionContext
): string   // returns absolute destination path
```

Steps:
1. `dest = path.join(ctx.layersDir, subdir, file.path)`
2. `fs.mkdirSync(path.dirname(dest), { recursive: true })`
3. `fs.copyFileSync(file.absPath, dest)`
4. Return `dest`
