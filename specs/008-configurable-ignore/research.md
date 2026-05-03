# Research: Configurable Ignore Patterns

**Feature**: 008-configurable-ignore
**Date**: 2026-05-03

## Decision 1: Gitignore pattern matching library

**Decision**: Use the `ignore` npm package (v7.x). Add it as a production dependency in `scripts/package.json`.

**Rationale**: The `ignore` package is the de-facto standard gitignore parser for Node.js. It implements the full gitignore specification including negation (`!`), path anchoring, `**` globbing, and directory-only patterns (`/` suffix). Implementing these rules manually is error-prone and the spec explicitly requires negation to be honoured. The package is lightweight (<5 KB), has built-in TypeScript types, and is used by virtually every tool that needs to respect `.gitignore` syntax (ESLint, Prettier, etc.).

**Alternatives considered**:
- `minimatch`: implements glob patterns, not the full gitignore spec — missing negation and anchoring semantics.
- `micromatch`: similar gap; doesn't match gitignore path-anchoring rules.
- Manual implementation: high maintenance risk; gitignore has subtle edge cases (trailing spaces, backslash escapes, anchored vs non-anchored patterns).

---

## Decision 2: How to resolve `layer/` and `verify/` paths inside TypeScript modules

**Decision**: Derive the layer and verify paths using a `WBSP_ROOT` constant computed from `__dirname` at module load time:
```
SCRIPTS_SRC_DIR = __dirname          // e.g. .../scripts/src
SCRIPTS_DIR     = path.join(__dirname, '..')  // .../scripts
WBSP_ROOT       = path.join(__dirname, '../../..')  // .../wbsp-layers
LAYER_DIR       = path.join(WBSP_ROOT, 'layer')
VERIFY_DIR      = path.join(WBSP_ROOT, 'verify')
```
This is the same convention used by the shell scripts (`ROOT=$(cd ${scripts}/../.. && pwd)`).

**Rationale**: No CLI changes are needed for `check` or `compare`. The directory layout is a fixed convention of this project — layer and verify are always siblings of the base/target directories. This keeps the three-source loading transparent and consistent between both subcommands.

**Alternatives considered**:
- Pass `verifyDir` to `check` and `layerDir` to `compare` as optional CLI arguments: cleaner if the directory layout ever changes, but requires shell script changes and CLI doc updates for what is currently an internal convention.
- Environment variable: adds operational complexity for no benefit in this fixed-layout project.

---

## Decision 3: New shared module `src/ignore.ts`

**Decision**: Create `scripts/src/ignore.ts` that exports:
- `DEFAULT_WBSP_IGNORE_CONTENT`: string constant with the default patterns (migrated from `compare-cmd.ts` hardcoded values, formatted as gitignore entries)
- `ensureWbspIgnoreExists(scriptsDir: string): void`: creates `scripts/wbsp-ignore` with defaults if absent
- `loadIgnoreSet(sources: Array<string | undefined>): Ignore`: reads each source path (skips non-existent), adds all patterns to a single `Ignore` instance, returns it

**Rationale**: Centralising the logic avoids duplication between `check-cmd.ts` and `compare-cmd.ts`. Both commands call the same function with the same three source paths.

---

## Decision 4: Default `wbsp-ignore` content

**Decision**: The initial `scripts/wbsp-ignore` content expresses the previous hardcoded values in standard gitignore syntax:

```gitignore
# wbsp default ignore patterns
# Directory names (excluded at any depth)
**/node_modules/
**/prisma/
**/.next/
**/.claude/
**/.git/
**/.specify/
**/specs/
**/.skills/

# Filenames (excluded at any location)
**/CLAUDE.md
```

Using `**/name/` for directories and `**/name` for files ensures matching at any depth regardless of how the `ignore` package is invoked with relative paths.

**Rationale**: The `ignore` package works on relative paths from the directory root. Using `**` prefixes ensures patterns match at any depth without requiring knowledge of the traversal root.

---

## Decision 5: How ignore filtering integrates into `check`

**Decision**: After `runGitStatus(targetDir)` returns the list of changed files, filter out any `ChangedFile` whose `file.path` (relative to target root) is matched by the active ignore set before passing the list to `analyzeFiles`.

**Rationale**: The filter is applied early so the classification/copy logic never sees ignored files — clean separation.

---

## Decision 6: How ignore filtering integrates into `compare`

**Decision**: Replace the `EXCLUDED_DIRS` / `EXCLUDED_FILES` checks in `walkDir` with an `ignore.ignores(rel)` call using the loaded ignore set. The `Ignore` instance is created once before calling `walkDir` and passed in as a parameter.

**Rationale**: Single point of change; the `walkDir` signature gains one parameter but the rest of the function is unchanged.
