# Data Model: Verify Directory Pinned to Target Commit

**Feature**: 007-verify-pin-commit
**Date**: 2026-05-03

## Key Values

### `HASH` (shell variable)

The full 40-character SHA-1 commit hash read from the target worktree.

| Property | Value |
|----------|-------|
| Source | `git -C ${ROOT}/target rev-parse HEAD` |
| Format | 40-character hex string (full SHA-1) |
| Used for | `git worktree add -b verify ../verify "$HASH"` |
| Scope | Local to the script execution — not persisted |

### `ROOT` (shell variable, existing)

The absolute path two levels above the `scripts/` directory — the root of the wbsp-layers project. Unchanged from the current script.

## State Transitions

```
[target exists at commit HASH]
        ↓
create_verify.sh runs
        ↓
[verify worktree created, branch "verify" at HASH]
        ↓  (developer makes changes to target)
wbsp.sh check  →  layer populated
        ↓
wbsp.sh apply  →  changes applied to verify
        ↓
wbsp.sh compare  →  compares target vs verify
        ↓
remove_verify.sh  →  verify worktree removed, "verify" branch deleted
```

The pinned-commit feature ensures the initial state of verify is identical to target — removing the off-by-one-commit source of false compare differences.
