# Feature Specification: Rename Subcommands

**Feature Branch**: `009-rename-subcommands`
**Created**: 2026-05-03
**Status**: Draft
**Input**: User description: "Rename the operations for wbsp.sh and also wbsp.ts. 'check' becomes 'update-layer'. 'apply' becomes 'apply-layer'. 'compare' becomes 'compare-directories' and returns non-zero if the directories are different."

## User Scenarios & Testing *(mandatory)*

### User Story 1 - Use New Subcommand Names (Priority: P1)

A developer runs the wbsp toolset using the new subcommand names: `update-layer`, `apply-layer`, and `compare-directories`. These names are more descriptive than the old names and make the purpose of each operation immediately obvious. The old names no longer work.

**Why this priority**: The rename makes the tool self-documenting — a developer reading a script or command history immediately understands what each operation does without consulting help text.

**Independent Test**: Run `./wbsp.sh update-layer`, `./wbsp.sh apply-layer`, and `./wbsp.sh compare-directories`. All three complete with the same behaviour as the old `check`, `apply`, and `compare` commands respectively.

**Acceptance Scenarios**:

1. **Given** the developer runs `./wbsp.sh update-layer`, **When** it executes, **Then** it behaves identically to the former `./wbsp.sh check` command (analyzes git-changed files and copies them to the layer directory).
2. **Given** the developer runs `./wbsp.sh apply-layer`, **When** it executes, **Then** it behaves identically to the former `./wbsp.sh apply` command (applies layer files to the verify directory).
3. **Given** the developer runs `./wbsp.sh compare-directories`, **When** it executes, **Then** it behaves identically to the former `./wbsp.sh compare` command (compares target and verify directories).
4. **Given** the developer runs `./wbsp.sh check` (old name), **When** it executes, **Then** the tool prints an error naming the unknown subcommand and exits with a non-zero code.
5. **Given** the developer runs `./wbsp.sh apply` (old name), **When** it executes, **Then** the tool prints an error and exits with a non-zero code.
6. **Given** the developer runs `./wbsp.sh compare` (old name), **When** it executes, **Then** the tool prints an error and exits with a non-zero code.

---

### User Story 2 - compare-directories Exit Code on Differences (Priority: P1)

When `compare-directories` finds differences between the target and verify directories, it exits with a non-zero status code. When no differences are found, it exits with code `0`. This makes the command usable in shell scripts and CI pipelines without additional parsing.

**Why this priority**: The exit code behaviour is the primary way a script can know whether the directories are in sync. Non-zero on differences is the natural semantic for a "compare" command.

**Independent Test**: Run `compare-directories` against two identical directories — exit code is `0`. Run it against two directories with known differences — exit code is non-zero.

**Acceptance Scenarios**:

1. **Given** target and verify are in sync (no differences), **When** `compare-directories` runs, **Then** exit code is `0`.
2. **Given** target and verify have at least one difference, **When** `compare-directories` runs, **Then** exit code is non-zero (`1`).
3. **Given** a required argument is missing, **When** `compare-directories` runs, **Then** exit code is non-zero (`1`) and usage is printed.

---

### User Story 3 - Help Text Reflects New Names (Priority: P2)

Running `wbsp --help`, `wbsp update-layer --help`, `wbsp apply-layer --help`, and `wbsp compare-directories --help` all display the new subcommand names and correct usage.

**Why this priority**: If the help text still shows old names after the rename, it causes confusion and undermines the value of the rename.

**Independent Test**: Run `./wbsp.sh --help` and verify all three new names appear in the output. Run each subcommand with `--help` and verify the usage line shows the new name.

**Acceptance Scenarios**:

1. **Given** the developer runs `./wbsp.sh --help`, **When** it executes, **Then** the output lists `update-layer`, `apply-layer`, and `compare-directories` — and does NOT list `check`, `apply`, or `compare`.
2. **Given** the developer runs `./wbsp.sh update-layer --help`, **When** it executes, **Then** the usage line reads `wbsp update-layer <targetDir> <layersDir> [baseDir]`.
3. **Given** the developer runs `./wbsp.sh apply-layer --help`, **When** it executes, **Then** the usage line reads `wbsp apply-layer <layerDir> <verifyDir>`.
4. **Given** the developer runs `./wbsp.sh compare-directories --help`, **When** it executes, **Then** the usage line reads `wbsp compare-directories <targetDir> <verifyDir>`.

---

### Edge Cases

- Running `wbsp` with no arguments prints the updated top-level help listing the three new names and exits with code `0`.
- Running `wbsp` with an unrecognised subcommand prints an error and exits with code `1` — the error message names the unrecognised subcommand.

## Requirements *(mandatory)*

### Functional Requirements

- **FR-001**: The `check` subcommand name MUST be replaced by `update-layer` in both the shell wrapper (`wbsp.sh`) and the TypeScript router (`wbsp.ts`).
- **FR-002**: The `apply` subcommand name MUST be replaced by `apply-layer` in both `wbsp.sh` and `wbsp.ts`.
- **FR-003**: The `compare` subcommand name MUST be replaced by `compare-directories` in both `wbsp.sh` and `wbsp.ts`.
- **FR-004**: The old subcommand names (`check`, `apply`, `compare`) MUST no longer work — they MUST produce an error and a non-zero exit code.
- **FR-005**: All USAGE strings and `--help` output throughout the codebase MUST reflect the new subcommand names.
- **FR-006**: `compare-directories` MUST exit with code `1` when differences are found between the two directories, and `0` when none are found.
- **FR-007**: All functional behaviour of the renamed subcommands MUST remain identical to their predecessors — only the names change.

## Success Criteria *(mandatory)*

### Measurable Outcomes

- **SC-001**: All three new subcommand names (`update-layer`, `apply-layer`, `compare-directories`) work correctly and produce identical output to their predecessors — 100% functional parity.
- **SC-002**: All three old subcommand names (`check`, `apply`, `compare`) produce an error with a non-zero exit code — 0 silent backward-compatibility shims.
- **SC-003**: Every `--help` output and USAGE string across the tool shows the new names — 0 occurrences of the old names in user-visible output.
- **SC-004**: `compare-directories` exits non-zero when directories differ and zero when they match — 100% exit-code accuracy.

## Assumptions

- No backward-compatibility aliases are provided for the old names — the rename is a clean break.
- The underlying operation logic (classification rules, copy behaviour, comparison algorithm, ignore patterns) is unchanged.
- Documentation files (spec files, plan files, README) are out of scope — only the executable files (`wbsp.sh`, `wbsp.ts`) and their help text change.
- The `compare-directories` non-zero-on-difference exit code is the same behaviour as the current `compare` command — this is a confirmation, not a behaviour change.
