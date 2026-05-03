# Research: Unified TypeScript CLI

**Feature**: 005-unified-ts-cli  
**Date**: 2026-05-03

## Decision 1: Subcommand routing approach

**Decision**: Parse `process.argv[2]` as the subcommand name in `wbsp.ts`; pass the remaining `process.argv.slice(3)` to the subcommand handler as its `args` array.

**Rationale**: Minimal surface area. No routing library needed — the existing scripts already do their own arg parsing from a positional array. By slicing at position 3, each handler sees the same shape of args it would see if invoked directly.

**Alternatives considered**:
- Commander.js / yargs: adds a dependency and requires restructuring all existing arg parsing — unjustified for three subcommands with simple positional args.
- Spawn subprocesses: clean separation but adds startup latency and makes exit-code propagation fragile.

---

## Decision 2: Refactoring approach for existing scripts

**Decision**: Extract the core logic from `check-changes.ts` into `src/check-cmd.ts` (exports `runCheck(args: string[]): void`) and from `apply-layers.ts` into `src/apply-cmd.ts` (exports `runApply(args: string[]): void`). Keep the standalone scripts as thin shims (`runCheck(process.argv.slice(2))`) so existing callers are not broken. `wbsp.ts` routes to these same exported functions.

**Rationale**: Zero behaviour change in the existing scripts; `wbsp.ts` and the standalone scripts call the exact same code paths. The shim wrappers are one-liners.

**Alternatives considered**:
- Inline all logic inside `wbsp.ts`: loses the ability to run the standalone scripts independently without going through `wbsp`.
- Delete standalone scripts immediately: riskier — callers in shell scripts and CI would break before verification is complete.

---

## Decision 3: Compare implementation

**Decision**: Build a `src/compare-cmd.ts` module that:
1. Recursively enumerates both directories using `fs.readdirSync(dir, { recursive: true })`.
2. Filters out any path segment equal to `node_modules` or `prisma` (checked per segment, not just the top-level entry).
3. Builds two `Set<string>` of relative paths.
4. Produces three lists: paths only in target (`+`), paths only in verify (`-`), and paths in both with differing content (`~`).
5. For content comparison, reads both files as `Buffer` and uses `Buffer.compare()`.

**Rationale**: `fs.readdirSync` with `{ recursive: true }` is available natively in Node 20 and is already used in `apply-layers.ts`. No additional dependency. `Buffer.compare()` handles both text and binary files uniformly.

**Alternatives considered**:
- Line-by-line text diff: out of scope per spec (deferred to future feature).
- `fs.readdirSync` with `withFileTypes: true` for more control over file/dir distinction: used in apply-layers but the flat-array form is simpler for building path sets. Will use `withFileTypes` version to correctly skip directory entries and apply the exclusion filter per path segment.

---

## Decision 4: Excluded directory matching

**Decision**: Split each relative path on `/` and check whether any segment exactly equals `node_modules` or `prisma`. This excludes the directory at any depth (e.g., `src/prisma/migrations/001.sql` is excluded).

**Rationale**: Matches the spec requirement ("regardless of depth"). Simple string split — no glob library needed.

---

## Decision 5: `wbsp.ts` invocation

**Decision**: The unified CLI is invoked as `npx tsx wbsp.ts <subcommand> [args]` during development, consistent with how `check-changes.ts` is currently run. The entry-point filename is `wbsp.ts`.

**Rationale**: Matches the confirmed executable name (`wbsp`); no build step or installation required during development.

---

## Decision 6: Exit code for `compare` with differences

**Decision**: Exit `1` when differences exist, `0` when none, matching the existing `check` and `apply` exit-code conventions.

**Rationale**: Enables use in shell scripts and CI pipelines: `wbsp compare ... && echo "in sync"`.
