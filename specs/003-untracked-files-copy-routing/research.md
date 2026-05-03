# Research: Untracked Files and Copy Routing

**Feature**: 003-untracked-files-copy-routing
**Date**: 2026-05-03

## Decision: Including Untracked Files in git status

**Decision**: Pass `--untracked-files=all` to `git status --porcelain`, changing the command to `git status --porcelain --untracked-files=all`. Include lines whose `XY` field is `??` as `changeType: 'untracked'`.

**Rationale**: The `--untracked-files=all` flag causes git to list every untracked file individually rather than collapsing an untracked directory to a single `?? dir/` entry. This means the parser requires no recursive directory expansion — git does the work. The `??` prefix is stable and unambiguous in porcelain v1 output.

**Alternatives considered**:
- `git ls-files --others --exclude-standard`: lists untracked files individually without needing `--untracked-files=all`, but requires a second git invocation alongside `git status --porcelain`, complicating the implementation.
- Recursive `fs.readdirSync` expansion of `?? dir/` entries: works but adds filesystem traversal code and duplicates what git already does with `--untracked-files=all`.

---

## Decision: Copy Routing — Overrides Subdirectory

**Decision**: In the `wbsp-override` handler in `src/rules.ts`, change the copy destination from `path.join(ctx.layersDir, file.path)` to `path.join(ctx.layersDir, 'overrides', file.path)`.

**Rationale**: The `overrides/` subdirectory is the canonical location for files the developer has intentionally tagged. Separating overrides from unauthorised changes makes the layers directory self-auditing.

**Alternatives considered**:
- Configurable subdirectory name: adds complexity without benefit at this stage; the name is fixed per the spec.

---

## Decision: Copy Routing — Unauthorised Subdirectory

**Decision**: In `check-changes.ts`, handle unclassified files (and binary files) with a copy to `path.join(ctx.layersDir, 'unauthorised', file.path)`. Extract a shared `copyToLayer(file, subdir, ctx)` helper function within `check-changes.ts`.

**Rationale**: Currently unclassified files are only printed; now they must also be copied. Placing the copy logic in `check-changes.ts` (not in `rules.ts`) is appropriate because unclassified files have no rule — the routing decision belongs to the orchestration layer, not a rule handler.

**Alternatives considered**:
- A default/fallback rule in `RULES` that matches everything: would force all files through the rule engine for copy, conflating classification with copy routing; harder to explain and test.
- New `src/copy.ts` module: appropriate if copy logic grows; premature for a single helper function.

---

## Decision: Binary File Handling

**Decision**: Distinguish between truly unreadable files (read throws an I/O error → `skipped: true, skipReason: 'unreadable'`) and binary-content files (read succeeds but content contains UTF-8 replacement characters → `skipped: false`, treated as unclassified and copied to `unauthorised/`).

**Rationale**: `fs.copyFileSync` operates on bytes and can copy any file regardless of encoding. A binary file whose bytes can be read can also be copied — it just cannot be tag-inspected. Routing it to `unauthorised/` matches the spec (FR-007) and gives the developer visibility into binary files that changed.

Previously the `skipReason` was called `'binary'` for both cases. This feature renames the catch-all skip to `'unreadable'` (reserved for true I/O failures) and lets replacement-char files flow through as unclassified.

---

## Decision: ChangeType Extension

**Decision**: Add `'untracked'` to the `ChangeType` union in `src/types.ts`.

**Rationale**: Untracked files are a distinct state from `'added'` (staged) or `'modified'`. Giving them their own type makes the data model accurate and allows future rules to target specifically untracked files if needed.

---

## Decision: `copyToLayer` Helper

**Decision**: Add a `copyToLayer(file: ChangedFile, subdir: 'overrides' | 'unauthorised', ctx: ActionContext): string` function in `check-changes.ts`. It computes `dest`, creates the directory, copies the file, and returns `dest` for inclusion in the output line.

**Rationale**: Both the unclassified branch and the binary branch perform the same copy-to-unauthorised operation. The override handler in `rules.ts` does the same thing to `overrides/`. A shared helper avoids duplication and gives a consistent `mkdirSync + copyFileSync` pattern.
