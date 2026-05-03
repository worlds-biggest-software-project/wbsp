# Implementation Plan: Verify Directory Pinned to Target Commit

**Branch**: `007-verify-pin-commit` | **Date**: 2026-05-03 | **Spec**: [spec.md](./spec.md)
**Input**: Feature specification from `specs/007-verify-pin-commit/spec.md`

## Summary

Modify `scripts/create_verify.sh` to read the current commit hash from the target worktree and pass it explicitly to `git worktree add`, so the verify directory is created at the exact same commit as target. Adds a pre-flight check that target exists. All post-creation steps are unchanged.

## Technical Context

**Language/Version**: Bash (POSIX-compatible shell)
**Primary Dependencies**: `git` (already required)
**Storage**: N/A — filesystem worktree creation only
**Testing**: Manual — run `create_verify.sh` and compare `git rev-parse HEAD` in both target and verify
**Target Platform**: macOS / Linux developer workstation
**Project Type**: Internal setup script — no CLI contract
**Performance Goals**: N/A
**Constraints**: Must not change any behaviour after the `git worktree add` line

## Constitution Check

No project constitution defined. No gates to evaluate.

*Post-design check*: Single file modified. Two lines inserted, one line changed. No existing behaviour removed.

## Project Structure

### Documentation (this feature)

```text
specs/007-verify-pin-commit/
├── plan.md              # This file
├── research.md          # Phase 0 output
├── data-model.md        # Phase 1 output
├── quickstart.md        # Phase 1 output
└── tasks.md             # Phase 2 output (/speckit-tasks — not yet created)
```

*(No contracts/ — internal setup script)*

### Source Code (only changed file)

```text
scripts/
└── create_verify.sh    # MODIFIED — pre-flight check + hash reading + pinned worktree creation
```

## Implementation

### Before (current `create_verify.sh`)

```bash
cd ${ROOT}/base
git worktree add ../verify -b verify
```

### After

```bash
# Validate target exists
if [ ! -d "${ROOT}/target" ]; then
  echo "Error: target directory does not exist: ${ROOT}/target" >&2
  exit 1
fi

# Read the exact commit hash from target
HASH=$(git -C "${ROOT}/target" rev-parse HEAD)
if [ $? -ne 0 ]; then
  echo "Error: could not read HEAD from target: ${ROOT}/target" >&2
  exit 1
fi

cd ${ROOT}/base
git worktree add -b verify ../verify "$HASH"
```

Everything from `cd ../verify` onward is unchanged.

### Verification

1. Run `create_target.sh` to create target.
2. (Optional) make commits to target to advance it beyond base HEAD.
3. Run `create_verify.sh`.
4. Run `git -C ../../target rev-parse HEAD` and `git -C ../../verify rev-parse HEAD` — both must print the same hash.
5. Run `remove_verify.sh` to clean up.
6. Run `create_verify.sh` without target present — confirm error message and exit 1.

## Key Design Decisions (from research.md)

- **`git -C` flag**: reads hash without changing shell working directory — cleaner than `cd`-based approach.
- **Named branch `-b verify`**: preserved from current script so verify's commits stay on a named branch, not detached HEAD.
- **Directory check before git call**: gives a human-readable error if target is absent; git's own error covers the "target exists but isn't a git repo" case.
- **No changes after `git worktree add`**: FR-004 requires all post-creation steps to be preserved exactly.

## Complexity Tracking

No constitution violations. One file modified, minimal insertions only.
