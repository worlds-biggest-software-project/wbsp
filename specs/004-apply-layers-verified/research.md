# Research: Apply Layers to Verify Directory

**Feature**: 004-apply-layers-verified
**Date**: 2026-05-03

## Decision: File Enumeration in Layer Subdirectories

**Decision**: Use `fs.readdirSync(dir, { recursive: true, withFileTypes: true })` to list all files in `overrides/` and `unauthorised/`, then filter to entries where `dirent.isFile()` is true.

**Rationale**: Node 20 supports `recursive: true` on `readdirSync`. Using `withFileTypes: true` allows filtering directories from files without a second stat call. The relative path is reconstructed from the `Dirent.path` + `Dirent.name` fields.

**Alternatives considered**:
- `fs.glob` (Node 22+): not available on Node 20.
- Manual recursive walk: more code, same result.
- `readdirSync` without `recursive: true` + manual recursion: works but unnecessary in Node 20.

---

## Decision: Tag Verification for Override Files

**Decision**: Inline the header-reading logic in `apply-layers.ts`: read the verify file with `fs.readFileSync(path, { encoding: 'utf8' })`, split into lines, take the first 5, check for `@wbsp-override` substring. If reading throws, report as `[failed: verify file unreadable]`. If content has replacement chars (`'�'`), treat as unreadable binary → failure.

**Rationale**: The same logic exists in `src/analyzer.ts` but imports would be circular-ish and the logic is small (< 15 lines). Inlining keeps `apply-layers.ts` self-contained. If the tag-check logic grows or is needed in a third script, extraction to `src/header.ts` can be deferred to a future refactor.

**Alternatives considered**:
- Extract `readHeader()` to `src/header.ts` and import from both scripts: correct approach long-term, but premature for two uses.
- Import from `analyzer.ts`: `classify()` returns a structured `AnalysisResult` which couples apply-layers to the rule engine unnecessarily.

---

## Decision: Unauthorised File Copy — Unconditional

**Decision**: For `unauthorised/` files, call `fs.mkdirSync(path.dirname(dest), { recursive: true })` then `fs.copyFileSync(source, dest)` with no precondition checks.

**Rationale**: Clarification Q1 confirmed: copy irrespective of whether the file exists in the verify directory. This matches the "full restore" semantics — the developer chose to run apply-layers knowing all layer content will be applied.

---

## Decision: Relative Path Extraction

**Decision**: Given a `Dirent` from `readdirSync` with `{ recursive: true, withFileTypes: true }`, the relative path is `path.join(dirent.path, dirent.name)` where `dirent.path` is already relative to the root passed to `readdirSync`. To get the path relative to the subdirectory root (`overrides/` or `unauthorised/`), strip the prefix.

**Implementation note**: Pass the full subdirectory path to `readdirSync`; the returned `dirent.path` will be relative to that root. Construct `relPath = path.join(dirent.path, dirent.name)`.

---

## Decision: New Standalone Script

**Decision**: `apply-layers.ts` is a new entry point in `.wbsp/scripts/` alongside `check-changes.ts`. It imports shared types from `./src/types` but is otherwise self-contained.

**Rationale**: The spec specifies a standalone command. Keeping it as a separate file makes it independently runnable (`npx tsx apply-layers.ts`) and avoids adding subcommand plumbing to `check-changes.ts`.
