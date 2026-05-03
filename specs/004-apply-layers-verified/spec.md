# Feature Specification: Apply Layers to Verify Directory

**Feature Branch**: `004-apply-layers-verified`
**Created**: 2026-05-03
**Status**: Draft
**Input**: User description: "I need a command that is the inverse of npx tsx check-changes.ts. Its CLI parameters are layerDirectory and verifyDirectory, and it copies files from [layerDirectory]/overrides and [layerDirectory]/unauthorised to the verify directory, in the reverse way as they were previously copied from the target directory, and with the same verification checks. For example, to copy a file from [layerDirectory]/overrides TO [verifyDirectory] the file must already exist in verify directory and must have the @wbsp... tag at the top of the file."

## User Scenarios & Testing *(mandatory)*

### User Story 1 - Apply Override Files to Verify Directory (Priority: P1)

A developer runs the apply command pointing it at the layer directory and a verify directory. For each file under `<layerDir>/overrides/`, the tool checks that the corresponding file already exists in the verify directory AND that its header contains the `@wbsp-override` tag. If both conditions are met, the file is copied from `<layerDir>/overrides/<path>` to `<verifyDir>/<path>`. If either condition fails, the file is reported as a verification failure and is NOT copied.

**Why this priority**: Applying override files is the primary operation — it safely propagates sanctioned changes back from the layer store to the verify directory, confirming that both sides still agree that the file is an authorized override.

**Independent Test**: Place a file under `<layerDir>/overrides/` whose corresponding path in `<verifyDir>/` exists and has `@wbsp-override` in its first few lines. Run the apply command. Verify the file in `<verifyDir>/` is updated with the content from the layer and the output reports a successful apply.

**Acceptance Scenarios**:

1. **Given** `<layerDir>/overrides/src/Header.tsx` exists and `<verifyDir>/src/Header.tsx` exists and has `@wbsp-override` in its header, **When** the apply command runs, **Then** `<verifyDir>/src/Header.tsx` is overwritten with the layer version and the output reports it as applied.
2. **Given** `<layerDir>/overrides/src/Footer.tsx` exists but `<verifyDir>/src/Footer.tsx` does NOT exist, **When** the apply command runs, **Then** the file is NOT copied and the output reports a verification failure: "target file does not exist in verify directory".
3. **Given** `<layerDir>/overrides/src/Nav.tsx` exists and `<verifyDir>/src/Nav.tsx` exists but does NOT have `@wbsp-override` in its header, **When** the apply command runs, **Then** the file is NOT copied and the output reports a verification failure: "target file is missing @wbsp-override tag".
4. **Given** the `overrides/` subdirectory does not exist under `layerDir`, **When** the apply command runs, **Then** zero override files are processed and this is reported in the summary.

---

### User Story 2 - Apply Unauthorised Files to Verify Directory (Priority: P2)

For each file under `<layerDir>/unauthorised/`, the file is copied unconditionally from `<layerDir>/unauthorised/<path>` to `<verifyDir>/<path>`. No pre-existence check and no tag check are performed — the file is always applied, creating it in the verify directory if it does not already exist. Any required subdirectories in the verify directory are created automatically.

**Why this priority**: Unauthorised files represent any change that was present in the target but lacked an override tag. Applying them unconditionally gives the developer a full restore of the captured state, without needing to pre-stage files in the verify directory first.

**Independent Test**: Place a file under `<layerDir>/unauthorised/` that does NOT have a corresponding file in `<verifyDir>/`. Run the apply command. Verify the file is created at the correct path in `<verifyDir>/` and reported in the output.

**Acceptance Scenarios**:

1. **Given** `<layerDir>/unauthorised/src/utils.ts` exists, **When** the apply command runs, **Then** `<verifyDir>/src/utils.ts` is written with the layer version (overwriting if it existed, creating if it did not) and reported as applied.
2. **Given** `<layerDir>/unauthorised/src/new-file.ts` exists and `<verifyDir>/src/` does not yet exist, **When** the apply command runs, **Then** the subdirectory is created and the file is copied successfully.

---

### User Story 3 - CLI Usability and Error Reporting (Priority: P2)

The apply command validates its arguments, reports each verification failure clearly, and exits with a non-zero code whenever any failure occurred, so the developer can distinguish a clean apply from a partial one.

**Why this priority**: Developers need confidence that a zero exit code means all files were applied without issue. Partial applies must be visible.

**Independent Test**: Run the apply command with a missing `layerDir`. Verify a clear error is printed to stderr and exit code is `1`. Run with one verification failure present. Verify exit code is `1` and the failure is described in the output.

**Acceptance Scenarios**:

1. **Given** the apply command is invoked without required arguments, **When** it starts, **Then** usage instructions are printed and exit code is `1`.
2. **Given** `layerDir` does not exist, **When** the command runs, **Then** an error names the missing path and exits with code `1`.
3. **Given** one or more verification failures occur, **When** all files are processed, **Then** the summary line reports the failure count and exit code is `1`.
4. **Given** all files apply successfully, **When** the command finishes, **Then** the summary reports the count and exit code is `0`.
5. **Given** `--help` is passed, **When** the command runs, **Then** usage instructions are printed and exit code is `0`.

---

### Edge Cases

- What if both `overrides/` and `unauthorised/` are empty or absent — the command completes successfully with a zero count.
- What if the same relative path appears in both `overrides/` and `unauthorised/` — each is processed independently by its own subdirectory rule; the override preconditions apply to the `overrides/` copy.
- What if a layer file is binary — it can still be copied (no tag inspection needed for binary files in `unauthorised/`; for `overrides/`, the tag check against the verify file would fail if the verify file is also binary and unreadable, resulting in a verification failure).
- What if writing to `<verifyDir>` fails — the failure is reported inline, the command continues processing remaining files, and exits with code `1`.
- What if the verify directory itself does not exist — this is a fatal error; the command exits before processing any files.

## Clarifications

### Session 2026-05-03

- Q: Should `unauthorised/` files be copied unconditionally or only when the target pre-exists in the verify directory? → A: Copy unconditionally — irrespective of whether the file exists in the verify directory.

## Requirements *(mandatory)*

### Functional Requirements

- **FR-001**: The apply command MUST accept `layerDir` and `verifyDir` as required positional arguments.
- **FR-002**: The apply command MUST process all files found recursively under `<layerDir>/overrides/` (if the subdirectory exists).
- **FR-003**: Before copying a file from `<layerDir>/overrides/<path>` to `<verifyDir>/<path>`, the command MUST verify that (a) `<verifyDir>/<path>` exists and (b) the first five lines of `<verifyDir>/<path>` contain the tag `@wbsp-override`. If either check fails, the file MUST NOT be copied and the failure MUST be reported.
- **FR-004**: The apply command MUST process all files found recursively under `<layerDir>/unauthorised/` (if the subdirectory exists).
- **FR-005**: Files from `<layerDir>/unauthorised/<path>` MUST be copied unconditionally to `<verifyDir>/<path>` — no pre-existence check and no tag check. Required subdirectories in `<verifyDir>` MUST be created automatically.
- **FR-006**: Each successfully applied file MUST be reported in the output with the source path and destination path.
- **FR-007**: Each verification failure MUST be reported inline with the file path and the reason for failure.
- **FR-008**: If any verification failure or write failure occurs, the command MUST exit with a non-zero status code after processing all files.
- **FR-009**: If all files apply successfully (or there are no files to apply), the command MUST exit with code `0`.
- **FR-010**: The command MUST provide a `--help` flag and usage instructions when invoked without required arguments.
- **FR-011**: The command MUST validate that `layerDir` and `verifyDir` exist before processing any files; if either is missing, it MUST exit with code `1` and a descriptive error.

### Key Entities

- **Layer Directory**: The root directory containing `overrides/` and `unauthorised/` subdirectories produced by `check-changes`.
- **Verify Directory**: The destination directory where layer files are applied; mirrors the structure of the original target directory.
- **Override File**: A file in `<layerDir>/overrides/`; subject to existence + tag verification before apply.
- **Unauthorised File**: A file in `<layerDir>/unauthorised/`; copied unconditionally to `<verifyDir>/` (no existence or tag check).
- **Verification Result**: The outcome of processing one layer file: applied successfully, or failed with a reason.

## Success Criteria *(mandatory)*

### Measurable Outcomes

- **SC-001**: Every eligible file (those that pass verification) is copied to `<verifyDir>/` at the correct relative path — 100% apply completeness for passing files.
- **SC-002**: Zero override files are copied when their verification preconditions are not met — 0 unsanctioned override copies.
- **SC-003**: Every verification failure is reported with a specific reason — 0 silent failures.
- **SC-004**: Exit code is `0` if and only if all eligible files were applied with no failures — 100% exit-code accuracy.
- **SC-005**: The command completes processing all layer files even when some verification failures occur — 0 early aborts due to individual file failures.

## Assumptions

- The `overrides/` and `unauthorised/` subdirectory names are fixed and match those produced by `check-changes` (not configurable in this version).
- The tag checked in the verify directory file is `@wbsp-override` — the same tag used by `check-changes`.
- "Header" for tag checking means the first five lines of the verify file (consistent with `check-changes` behaviour).
- The verify directory must already exist; the apply command does not create it.
- Files are overwritten in the verify directory without prompting (same as `check-changes` behaviour).
- Unauthorised files may create new files in the verify directory — this is intentional and expected.
- The apply command does not modify the layer directory — it is read-only with respect to `layerDir`.
- The apply command is a standalone new script; it shares the same rule-checking conventions as `check-changes` but is a separate entry point.
