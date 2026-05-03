# Implementation Plan: Configurable Ignore Patterns

**Branch**: `008-configurable-ignore` | **Date**: 2026-05-03 | **Spec**: [spec.md](./spec.md)
**Input**: Feature specification from `specs/008-configurable-ignore/spec.md`

## Summary

Replace the hardcoded exclusion constants in `compare-cmd.ts` and add a new ignore mechanism to `check-cmd.ts` by introducing a shared `src/ignore.ts` module. The module reads up to three gitignore-syntax files (`scripts/wbsp-ignore`, `layer/.wbspignore`, `verify/.gitignore`), merges them into a single `Ignore` instance using the `ignore` npm package, and exposes helpers that both `check` and `compare` call. A default `scripts/wbsp-ignore` file is auto-created if absent.

## Technical Context

**Language/Version**: TypeScript 5 / Node.js 20+
**Primary Dependencies**: `ignore` ^7.x (new production dependency — gitignore pattern parser)
**Storage**: Filesystem reads only (three ignore source files); auto-write of `scripts/wbsp-ignore` on first run
**Testing**: Manual smoke tests confirming each ignore source suppresses the expected files
**Target Platform**: macOS / Linux developer workstation or CI
**Project Type**: CLI tool — new shared module + two modified modules
**Performance Goals**: Ignore set loaded once per command invocation; negligible overhead
**Constraints**: No CLI interface changes; behaviour parity with existing exclusions when `scripts/wbsp-ignore` holds the default patterns

## Constitution Check

No project constitution defined. No gates to evaluate.

*Post-design check*: One new file (`src/ignore.ts`), one new data file (`scripts/wbsp-ignore`), two modified source files, one modified `package.json`. No existing CLI contracts change.

## Project Structure

### Documentation (this feature)

```text
specs/008-configurable-ignore/
├── plan.md              # This file
├── research.md          # Phase 0 output
├── data-model.md        # Phase 1 output
├── quickstart.md        # Phase 1 output
├── contracts/
│   └── ignore-file-format.md  # Phase 1 output
└── tasks.md             # Phase 2 output (/speckit-tasks)
```

### Source Code (changes)

```text
scripts/
├── wbsp-ignore              # NEW — default ignore patterns (auto-created if absent)
├── package.json             # MODIFIED — add `ignore` production dependency
└── src/
    ├── ignore.ts            # NEW — shared ignore loading logic
    ├── check-cmd.ts         # MODIFIED — filter git-reported files against ignore set
    └── compare-cmd.ts       # MODIFIED — replace EXCLUDED_DIRS/EXCLUDED_FILES with ignore set
```

## Path Constants (in `src/ignore.ts`)

```
SCRIPTS_DIR      = path.join(__dirname, '..')        // scripts/
WBSP_ROOT        = path.join(__dirname, '../../..')  // wbsp-layers/
WBSP_IGNORE_FILE = path.join(SCRIPTS_DIR, 'wbsp-ignore')
LAYER_WBSPIGNORE = path.join(WBSP_ROOT, 'layer', '.wbspignore')
VERIFY_GITIGNORE = path.join(WBSP_ROOT, 'verify', '.gitignore')
```

## Implementation Phases

### Phase 1 — Install dependency and create `src/ignore.ts`

1. **Install `ignore`**: `cd scripts && npm install ignore`

2. **Create `scripts/src/ignore.ts`**:

   a. Import `Ignore` type and default export from `ignore` package.

   b. Define `DEFAULT_WBSP_IGNORE_CONTENT` string constant:
   ```
   # wbsp default ignore patterns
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

   c. Export `WBSP_IGNORE_FILE`, `LAYER_WBSPIGNORE`, `VERIFY_GITIGNORE` path constants.

   d. Export `ensureWbspIgnoreExists(): void` — checks if `WBSP_IGNORE_FILE` exists; if not, writes `DEFAULT_WBSP_IGNORE_CONTENT` to it.

   e. Export `loadIgnoreSet(sources: Array<string | undefined>): Ignore` — iterates over sources, reads each file that exists, adds its content lines to an `ignore()` instance, returns the instance.

### Phase 2 — Update `check-cmd.ts`

3. At the start of `runCheck()`, call `ensureWbspIgnoreExists()`.
4. Build the ignore set: `const ig = loadIgnoreSet([WBSP_IGNORE_FILE, LAYER_WBSPIGNORE, VERIFY_GITIGNORE])`.
5. After `runGitStatus(targetDir)` returns `files`, filter: `files = files.filter(f => !ig.ignores(f.path))`.

### Phase 3 — Update `compare-cmd.ts`

6. Remove `EXCLUDED_DIRS` and `EXCLUDED_FILES` constants.
7. At the start of `runCompare()`, call `ensureWbspIgnoreExists()`.
8. Build the ignore set: `const ig = loadIgnoreSet([WBSP_IGNORE_FILE, LAYER_WBSPIGNORE, VERIFY_GITIGNORE])`.
9. Update `walkDir` signature to accept `ig: Ignore` and replace the two exclusion checks with `if (ig.ignores(rel)) continue`.
10. Update the `walkDir` calls in `runCompare` to pass `ig`.
11. Update `USAGE` string to remove the hardcoded exclusion lists and add a note about `wbsp-ignore`.

### Phase 4 — Verify

12. Run `npm run check` — must exit 0.
13. Smoke test `check`: run `./wbsp.sh check` and confirm `.next/`, `specs/`, `CLAUDE.md` are absent from output.
14. Smoke test `compare`: run `./wbsp.sh compare` and confirm same exclusions apply.
15. Add `next-env.d.ts` to `layer/.wbspignore` and confirm `check` skips it.
16. Delete `scripts/wbsp-ignore` and confirm it is re-created on next run with default content.

## Key Design Decisions (from research.md)

- **`ignore` package**: full gitignore spec, built-in TypeScript types, standard in the ecosystem.
- **Path derivation from `__dirname`**: no CLI changes needed; consistent with the shell script convention.
- **Single `src/ignore.ts` module**: avoids duplication; both `check` and `compare` call the same three-source loader.
- **Filter before classify in `check`**: ignored files never reach the rule classification or copy logic.
- **Pass `ig` to `walkDir` in `compare`**: `walkDir` remains a pure function; ignore instance created once per run.

## Complexity Tracking

No constitution violations. One new dependency, one new module, two modified modules.
