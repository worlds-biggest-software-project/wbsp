# Research: Verify Directory Pinned to Target Commit

**Feature**: 007-verify-pin-commit
**Date**: 2026-05-03

## Decision 1: How to read the target commit hash

**Decision**: Use `git -C ${ROOT}/target rev-parse HEAD` without changing directory, assigned to a variable (`HASH`). Validate the exit code before proceeding; if non-zero, print an error and exit.

**Rationale**: `-C <path>` runs git in the specified directory without changing the shell's working directory. This avoids the need to `cd` back and forth and makes the script easier to follow. The variable name `HASH` is explicit about what it holds.

**Alternatives considered**:
- `cd ${ROOT}/target && git rev-parse HEAD && cd ${ROOT}/base`: works but the `cd` chain is fragile; if any step fails the working directory is unpredictable.
- Reading the `.git/HEAD` file directly: brittle — does not handle worktrees, packed refs, or symbolic refs correctly. `git rev-parse HEAD` is the authoritative approach.

---

## Decision 2: How to create the verify worktree at a specific commit

**Decision**: From within `${ROOT}/base`, run `git worktree add -b verify ../verify "$HASH"`. This creates a new `verify` branch starting at `$HASH` and checks it out in the `../verify` worktree path.

**Rationale**: This is the direct equivalent of the current `git worktree add ../verify -b verify`, except the starting commit is now explicit. The `-b verify` flag preserves the named-branch behaviour (so subsequent commits in verify land on the `verify` branch, not a detached HEAD).

**Alternatives considered**:
- `git worktree add --detach ../verify "$HASH"`: would leave verify in detached HEAD state — any commits made in verify wouldn't be on a named branch, which is inconsistent with the current setup and makes the branch harder to track.
- `git worktree add ../verify "$HASH"` (no `-b`): same detached-HEAD problem.

---

## Decision 3: Pre-flight validation of the target directory

**Decision**: Before reading the hash, check that `${ROOT}/target` exists as a directory (`[ -d "${ROOT}/target" ]`). If not, print `Error: target directory does not exist: ${ROOT}/target` to stderr and exit 1.

**Rationale**: The spec requires a clear error if target is absent (FR-003). A simple directory-existence check is sufficient — if the directory exists but is not a valid git repo, `git rev-parse HEAD` will fail with its own error and the subsequent `exit 1` handles that case.

**Alternatives considered**:
- Explicitly running `git -C ${ROOT}/target rev-parse --is-inside-work-tree` as a pre-check: adds a second git call for a case that `git rev-parse HEAD` already handles. Unnecessary.

---

## Decision 4: Script structure — preserve all existing post-creation steps

**Decision**: The only change to the script is inserting the hash-reading and validation logic between the `ROOT` assignment and the `git worktree add` call. Everything from `cd ../verify` onward is unchanged.

**Rationale**: FR-004 explicitly requires all post-creation steps to be preserved. Touching nothing else minimises regression risk.
