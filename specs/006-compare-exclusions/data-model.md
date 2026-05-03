# Data Model: Extended Compare Exclusions

**Feature**: 006-compare-exclusions
**Date**: 2026-05-03

## Exclusion Constants (in `scripts/src/compare-cmd.ts`)

### `EXCLUDED_DIRS` — `Set<string>`

Path-segment exclusions. Any file whose relative path contains a segment exactly equal to one of these names is silently omitted from the comparison.

| Name | Type | Reason |
|------|------|--------|
| `node_modules` | existing | npm package directory |
| `prisma` | existing | ORM schema/migrations directory |
| `.next` | new | Next.js build output directory |
| `.claude` | new | Claude Code configuration directory |
| `.git` | new | Git repository internals |
| `.specify` | new | Spec Kit configuration and templates |
| `specs` | new | Feature specification documents |
| `.skills` | new | Claude Code skills directory |

### `EXCLUDED_FILES` — `Set<string>` (new)

Filename exclusions. Any file whose name (final path segment) exactly equals one of these names is silently omitted, regardless of where it appears in the tree.

| Name | Type | Reason |
|------|------|--------|
| `CLAUDE.md` | new | Claude Code context file |

## Impact on `walkDir`

The existing check:
```
if (segments.some(seg => EXCLUDED_DIRS.has(seg))) continue
```

Gains a second check:
```
if (EXCLUDED_FILES.has(segments[segments.length - 1])) continue
```

No other logic changes.
