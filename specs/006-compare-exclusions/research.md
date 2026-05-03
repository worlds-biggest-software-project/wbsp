# Research: Extended Compare Exclusions

**Feature**: 006-compare-exclusions
**Date**: 2026-05-03

## Decision 1: Separate sets for directory-name vs filename exclusions

**Decision**: Keep `EXCLUDED_DIRS` as a `Set<string>` for path-segment matching and add a new `EXCLUDED_FILES` as a `Set<string>` for exact filename matching. In `walkDir`, apply both checks: skip if any path segment is in `EXCLUDED_DIRS`, skip if the filename (last segment) is in `EXCLUDED_FILES`.

**Rationale**: The two exclusion types have different semantics. Directory-name exclusions (`node_modules`, `.next`, etc.) match any path segment at any depth. Filename exclusions (`CLAUDE.md`) match only the final segment (the actual filename). Keeping them in separate constants makes the intent explicit and makes it easy to extend each list independently.

**Alternatives considered**:
- Single unified set with both names: loses the distinction between "skip if a directory with this name is on the path" vs "skip if the file itself has this name". Would incorrectly exclude a directory named `CLAUDE.md` (unlikely but semantically wrong).
- Single regex/glob filter: more flexible but harder to read and extend for this use case.

---

## Decision 2: No changes to the exclusion matching depth rule

**Decision**: All new exclusions — both directory-name and filename — apply at any depth in the tree, consistent with the existing `node_modules` and `prisma` behaviour.

**Rationale**: The spec explicitly states "at any depth" and consistency with existing behaviour reduces cognitive overhead.

---

## Decision 3: USAGE string update

**Decision**: Update the `USAGE` constant in `compare-cmd.ts` to list the full set of exclusions, replacing the old "excluding node_modules and prisma" description.

**Rationale**: The help text is the canonical user-visible documentation for the command's behaviour. Outdated help text causes confusion.
