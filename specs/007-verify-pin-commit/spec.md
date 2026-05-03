# Feature Specification: Verify Directory Pinned to Target Commit

**Feature Branch**: `007-verify-pin-commit`
**Created**: 2026-05-03
**Status**: Draft
**Input**: User description: "When we create the verify directory, in scripts/create_verify.sh, we should first go to the target directory and determine the exact hash that is checked out, and then use that same hash to create the verify directory."

## User Scenarios & Testing *(mandatory)*

### User Story 1 - Create Verify Directory at the Same Commit as Target (Priority: P1)

A developer has already created the target directory (which may have its own commits on top of the base). When they run the `create_verify.sh` script, the verify directory is created at the exact same commit that the target directory currently has checked out — not at the base HEAD. This guarantees that the verify and target directories start from an identical snapshot, giving the developer a reliable baseline for comparison.

**Why this priority**: The purpose of the verify directory is to provide a clean "before" snapshot identical to what target started from. If the verify directory is created from a different commit than target, the comparison is meaningless — every changed file would appear as a difference even before the developer makes any intentional changes.

**Independent Test**: Set target to a specific commit that is ahead of base HEAD. Run `create_verify.sh`. Confirm that `git log --oneline -1` in verify matches the same commit hash as `git log --oneline -1` in target.

**Acceptance Scenarios**:

1. **Given** the target directory is checked out at commit `abc1234`, **When** `create_verify.sh` runs, **Then** the verify directory is created at commit `abc1234` and `git rev-parse HEAD` in verify returns `abc1234`.
2. **Given** target is at the same commit as base HEAD, **When** `create_verify.sh` runs, **Then** verify is created at that commit (behaviour is identical to the current script in this case).
3. **Given** the target directory does not exist, **When** `create_verify.sh` runs, **Then** the script exits with a non-zero code and reports that the target directory could not be found.
4. **Given** the verify directory already exists as a worktree, **When** `create_verify.sh` runs, **Then** the script exits with a non-zero code (same behaviour as the existing git worktree command when the path already exists).

---

### Edge Cases

- What if the target directory exists but is in a detached HEAD state — the script reads the detached HEAD commit hash and pins verify to that same hash.
- What if `git rev-parse HEAD` fails in the target directory — the script exits immediately with an error rather than creating verify at an unknown commit.

## Requirements *(mandatory)*

### Functional Requirements

- **FR-001**: Before creating the verify directory, `create_verify.sh` MUST read the current commit hash from the target directory.
- **FR-002**: The verify directory MUST be created at the exact commit hash read from the target directory in FR-001.
- **FR-003**: If the target directory does not exist or is not a valid git repository, the script MUST exit with a non-zero status code and report the problem before attempting to create the verify directory.
- **FR-004**: All existing post-creation steps in `create_verify.sh` (such as adding `.gitignore` entries) MUST be preserved unchanged.
- **FR-005**: The verify directory MUST be created as a new named branch (`verify`) starting at the pinned commit, so subsequent commits to verify remain on a named branch.

## Success Criteria *(mandatory)*

### Measurable Outcomes

- **SC-001**: After running `create_verify.sh`, the commit hash in verify exactly matches the commit hash in target — 100% commit-hash parity.
- **SC-002**: Running `create_verify.sh` when target does not exist produces a clear error and exits without creating the verify directory — 0 partial-creation failures.
- **SC-003**: All functionality that existed in `create_verify.sh` before this change continues to work — 0 regressions.

## Assumptions

- The target directory is always a git worktree created by `create_target.sh` or equivalent; it always has a valid git HEAD.
- The verify directory is created as a worktree of the same base repository, so any commit reachable from `base` is valid for verify.
- The script is run interactively by a developer on a workstation; no CI/automated invocation is assumed.
- The existing `create_verify.sh` behaviour for the post-creation steps (`.gitignore` append, commented-out lines) is out of scope for this feature — only the commit-pinning logic changes.
