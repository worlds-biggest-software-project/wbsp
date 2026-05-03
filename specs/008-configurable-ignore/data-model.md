# Data Model: Configurable Ignore Patterns

**Feature**: 008-configurable-ignore
**Date**: 2026-05-03

## Ignore Source Files

| File | Location | Who reads it | Required |
|------|----------|--------------|----------|
| `scripts/wbsp-ignore` | `SCRIPTS_DIR/wbsp-ignore` | `check`, `compare` | Auto-created if absent |
| `layer/.wbspignore` | `WBSP_ROOT/layer/.wbspignore` | `check`, `compare` | Optional |
| `verify/.gitignore` | `WBSP_ROOT/verify/.gitignore` | `check`, `compare` | Optional |

## `DEFAULT_WBSP_IGNORE_CONTENT` (constant in `src/ignore.ts`)

The string written to `scripts/wbsp-ignore` when auto-creating it. Contains gitignore-syntax equivalents of the previous hardcoded values:

```
**/node_modules/
**/prisma/
**/.next/
**/.claude/
**/.git/
**/.specify/
**/specs/
**/.skills/
**/CLAUDE.md
```

## Module: `src/ignore.ts`

### Exports

| Export | Type | Description |
|--------|------|-------------|
| `DEFAULT_WBSP_IGNORE_CONTENT` | `string` | Default file content for `scripts/wbsp-ignore` |
| `ensureWbspIgnoreExists(scriptsDir)` | `void` | Creates `wbsp-ignore` with defaults if file is absent |
| `loadIgnoreSet(sources)` | `Ignore` | Reads each source path, returns merged `Ignore` instance |

### `loadIgnoreSet` signature

```
loadIgnoreSet(sources: Array<string | undefined>): Ignore
```

- Skips any `undefined` or non-existent path silently
- Returns a single `Ignore` instance with all valid patterns merged

## Path Resolution (in `src/ignore.ts`)

```
SCRIPTS_SRC_DIR  = __dirname                        // .../scripts/src
SCRIPTS_DIR      = path.join(__dirname, '..')        // .../scripts
WBSP_ROOT        = path.join(__dirname, '../../..')  // .../wbsp-layers
LAYER_WBSPIGNORE = path.join(WBSP_ROOT, 'layer/.wbspignore')
VERIFY_GITIGNORE = path.join(WBSP_ROOT, 'verify/.gitignore')
WBSP_IGNORE_FILE = path.join(SCRIPTS_DIR, 'wbsp-ignore')
```

## Changed Files

| File | Change type | What changes |
|------|-------------|--------------|
| `scripts/src/ignore.ts` | NEW | Shared ignore loading logic |
| `scripts/src/check-cmd.ts` | MODIFIED | Filter git-reported files against ignore set |
| `scripts/src/compare-cmd.ts` | MODIFIED | Replace `EXCLUDED_DIRS`/`EXCLUDED_FILES` with ignore set |
| `scripts/package.json` | MODIFIED | Add `ignore` as production dependency |
| `scripts/wbsp-ignore` | NEW (auto or manual) | Default ignore patterns |
