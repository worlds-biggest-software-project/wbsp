# Feature Specification: Configurable Ignore Patterns

**Feature Branch**: `008-configurable-ignore`
**Created**: 2026-05-03
**Status**: Draft
**Input**: User description: "When running `./wbsp.sh check`, in the underlying typescript program read a separate file (scripts/wbsp-ignore) to specify the files to ignore, rather than the hard coded exclusions. Initialize this file from the hard coded exclusions. Also include layer/.wbspignore, and also verify/.gitignore in deciding what to ignore. These files should all use the syntax and pattern matching of .gitignore."

## Clarifications

### Session 2026-05-03

- Q: Should `wbsp compare` also use `layer/.wbspignore` and `verify/.gitignore` as additional ignore sources, or only `scripts/wbsp-ignore`? → A: Both `compare` and `check` use all three sources.

## User Scenarios & Testing *(mandatory)*

### User Story 1 - Skip Files via wbsp-ignore During Check (Priority: P1)

A developer runs `wbsp check` and the tool reads `scripts/wbsp-ignore` to determine which git-reported files should be silently skipped instead of copied to the layer directory. The file uses the same pattern syntax as `.gitignore`. Files matching any pattern in this file are not classified or copied.

**Why this priority**: This is the core of the feature — replacing hardcoded skip logic with a user-editable file. Without this, the developer cannot add project-specific patterns (such as `next-env.d.ts`) to the ignore list.

**Independent Test**: Add a pattern matching a git-reported changed file to `scripts/wbsp-ignore`. Run `wbsp check`. Confirm that file does not appear in the output and is not copied to the layer directory.

**Acceptance Scenarios**:

1. **Given** `scripts/wbsp-ignore` contains the pattern `next-env.d.ts` and `next-env.d.ts` is reported by git as changed, **When** `wbsp check` runs, **Then** `next-env.d.ts` does NOT appear in the output and is NOT copied to the layer directory.
2. **Given** `scripts/wbsp-ignore` contains the pattern `**/.next/` and files under `.next/` are reported as untracked, **When** `wbsp check` runs, **Then** no `.next/` files appear in the output.
3. **Given** `scripts/wbsp-ignore` does not exist, **When** `wbsp check` runs, **Then** the tool proceeds without error using only the other active ignore sources.
4. **Given** a file does NOT match any pattern in any active ignore source, **When** `wbsp check` runs, **Then** that file is still classified and copied normally.

---

### User Story 2 - Layer-Specific Ignores via layer/.wbspignore (Priority: P1)

A developer places a `.wbspignore` file in the layer directory. Patterns in this file are merged with `scripts/wbsp-ignore` and applied during both `wbsp check` and `wbsp compare`. This allows per-project customisation without modifying the shared `wbsp-ignore` file.

**Why this priority**: Different projects using the same wbsp tooling may have different files to ignore. Separating project-level patterns from the shared ignore file avoids polluting the shared configuration.

**Independent Test**: Add a pattern to `layer/.wbspignore` matching a git-reported file. Run `wbsp check`. Confirm that file is skipped. Run `wbsp compare` with the same pattern active. Confirm that file is also excluded from compare output.

**Acceptance Scenarios**:

1. **Given** `layer/.wbspignore` contains `*.log` and a `.log` file is reported by git, **When** `wbsp check` runs, **Then** the `.log` file is NOT copied to the layer directory.
2. **Given** `layer/.wbspignore` contains `*.log` and a `.log` file differs between target and verify, **When** `wbsp compare` runs, **Then** the `.log` file does NOT appear in the compare output.
3. **Given** `layer/.wbspignore` does not exist, **When** `wbsp check` or `wbsp compare` runs, **Then** the tool proceeds without error, using only the other active ignore sources.

---

### User Story 3 - Respect verify/.gitignore During Check and Compare (Priority: P1)

Both `wbsp check` and `wbsp compare` read `verify/.gitignore` and merge its patterns with the other ignore sources. Files matching patterns in `verify/.gitignore` are skipped. For `check`, this ensures files the verify directory would ignore are not copied into the layer. For `compare`, it ensures the comparison excludes files that verify considers irrelevant.

**Why this priority**: The verify directory's gitignore defines what files are irrelevant to the verify project. Copying those files into the layer would create spurious entries that would fail or be meaningless when applied to verify.

**Independent Test**: Add a pattern to `verify/.gitignore`. Run `wbsp check` — confirm that file is not copied to the layer. Run `wbsp compare` — confirm that file does not appear in the compare output.

**Acceptance Scenarios**:

1. **Given** `verify/.gitignore` contains `next-env.d.ts` and `next-env.d.ts` is git-reported in target, **When** `wbsp check` runs, **Then** `next-env.d.ts` is NOT copied to the layer directory.
2. **Given** `verify/.gitignore` contains `next-env.d.ts` and `next-env.d.ts` differs between target and verify, **When** `wbsp compare` runs, **Then** `next-env.d.ts` does NOT appear in the compare output.
3. **Given** `verify/.gitignore` does not exist, **When** `wbsp check` or `wbsp compare` runs, **Then** the tool proceeds without error.

---

### User Story 4 - Replace Hardcoded Exclusions in Compare with Three-Source Ignore (Priority: P2)

The `wbsp compare` operation currently uses hardcoded exclusion constants. These are replaced by the same three-source ignore mechanism used by `check`: `scripts/wbsp-ignore`, `layer/.wbspignore`, and `verify/.gitignore`. The hardcoded values are migrated to `scripts/wbsp-ignore` as its initial content.

**Why this priority**: Unifies the ignore mechanism across `check` and `compare` so all three sources control both operations equally.

**Independent Test**: Confirm that `wbsp compare` output is identical before and after the migration when `scripts/wbsp-ignore` contains the patterns equivalent to the previous hardcoded values and no other ignore files are present.

**Acceptance Scenarios**:

1. **Given** `scripts/wbsp-ignore` contains the migrated patterns and no other ignore files exist, **When** `wbsp compare` runs, **Then** the output is identical to the pre-migration output.
2. **Given** a new pattern is added to `layer/.wbspignore`, **When** `wbsp compare` runs, **Then** files matching that pattern are excluded from the comparison output.
3. **Given** a pattern exists in `verify/.gitignore`, **When** `wbsp compare` runs, **Then** files matching that pattern are excluded from the comparison output.

---

### User Story 5 - wbsp-ignore File Created Automatically (Priority: P2)

When `wbsp-ignore` does not exist in `scripts/`, it is created automatically with the patterns equivalent to the previous hardcoded exclusions. The developer does not need to manually create this file.

**Why this priority**: Prevents the tool from silently losing exclusions on first run after the feature ships. Existing workflows continue to work without any manual setup step.

**Independent Test**: Delete `scripts/wbsp-ignore`. Run `wbsp check` or `wbsp compare`. Confirm the file is created with the default patterns and the tool behaves as before.

**Acceptance Scenarios**:

1. **Given** `scripts/wbsp-ignore` does not exist, **When** any wbsp command runs, **Then** the file is created with the default patterns before processing begins.
2. **Given** `scripts/wbsp-ignore` already exists, **When** any wbsp command runs, **Then** the existing file is not overwritten or modified.

---

### Edge Cases

- What if a pattern in one ignore source matches a file that another source would not match — the union of all active sources is used; a file is skipped if it matches ANY source.
- What if `verify/.gitignore` contains negation patterns (lines starting with `!`) — negations are honoured, consistent with standard gitignore behaviour.
- What if `scripts/wbsp-ignore` contains a syntax error or unrecognised pattern — the invalid line is silently skipped; valid lines in the same file continue to apply.
- What if multiple ignore sources contain the same pattern — duplicate patterns are deduplicated; no error or warning is produced.

## Requirements *(mandatory)*

### Functional Requirements

- **FR-001**: When `wbsp check` runs, it MUST read and apply patterns from `scripts/wbsp-ignore` (if it exists) to filter which git-reported files are classified and copied.
- **FR-002**: When `wbsp check` runs, it MUST read and apply patterns from `layer/.wbspignore` (if it exists) as an additional ignore source.
- **FR-003**: When `wbsp check` runs, it MUST read and apply patterns from `verify/.gitignore` (if it exists) as an additional ignore source.
- **FR-004**: All three ignore sources (FR-001, FR-002, FR-003) MUST use gitignore-compatible pattern syntax; a file is skipped if its relative path matches any pattern in any active source.
- **FR-005**: If any of the three ignore source files does not exist, `wbsp check` MUST proceed without error, treating that source as empty.
- **FR-006**: When `wbsp compare` runs, it MUST read and apply patterns from `scripts/wbsp-ignore` instead of the current hardcoded exclusion constants.
- **FR-011**: When `wbsp compare` runs, it MUST also read and apply patterns from `layer/.wbspignore` (if it exists) as an additional ignore source.
- **FR-012**: When `wbsp compare` runs, it MUST also read and apply patterns from `verify/.gitignore` (if it exists) as an additional ignore source.
- **FR-007**: If `scripts/wbsp-ignore` does not exist when any wbsp command runs, the tool MUST create it automatically with the default patterns equivalent to the previous hardcoded exclusions.
- **FR-008**: The automatically created `scripts/wbsp-ignore` MUST NOT overwrite an existing file.
- **FR-009**: Files that match any active ignore pattern MUST be silently skipped — no output line is printed for skipped-by-ignore files.
- **FR-010**: Files that do NOT match any active ignore pattern MUST continue to be processed normally.

### Key Entities

- **wbsp-ignore file** (`scripts/wbsp-ignore`): The primary, shared ignore configuration for the wbsp toolset. Uses gitignore syntax. Created automatically with default patterns if absent.
- **layer wbspignore file** (`layer/.wbspignore`): Optional per-project ignore file. Merged with the other sources during both `check` and `compare`.
- **verify gitignore** (`verify/.gitignore`): The standard gitignore file of the verify directory. Merged with the other sources during both `check` and `compare`.
- **Active ignore set**: The union of all patterns from all ignore sources that exist at the time a command runs.

## Success Criteria *(mandatory)*

### Measurable Outcomes

- **SC-001**: Any file matching a pattern in any active ignore source is absent from `wbsp check` output and absent from the layer directory — 0 ignored files copied.
- **SC-002**: No files outside the ignored set are suppressed — 0 false-positive skips.
- **SC-003**: `wbsp compare` output is identical to its pre-migration output when `scripts/wbsp-ignore` holds the equivalent of the old hardcoded patterns — 100% behavioural parity.
- **SC-004**: Adding a pattern to any of the three ignore sources takes effect on the next run of both `check` and `compare` without restarting or rebuilding anything — 100% runtime configurability.
- **SC-005**: Running any wbsp command on a fresh setup (no `wbsp-ignore` file) succeeds and creates the default file — 0 first-run failures.

## Assumptions

- The relative paths used to match patterns are: for `check`, the paths reported by `git status` relative to the target git repository root; for `compare`, paths relative to the respective directory roots being compared.
- `verify/.gitignore` path for `compare` is resolved from the `verifyDir` argument passed to the compare subcommand.
- Gitignore pattern matching follows the standard rules: `#` for comments, `!` for negation, `**` for any number of path segments, `/` suffix for directories only, etc.
- `scripts/wbsp-ignore` is relative to the `scripts/` directory where the wbsp executables live.
- `layer/.wbspignore` is relative to the layer directory (the second argument to `wbsp check`).
- `verify/.gitignore` is relative to the verify directory (the third argument to `wbsp.sh check` as resolved by the shell script).
- The initial default content of `scripts/wbsp-ignore` exactly mirrors the patterns currently hardcoded in `compare-cmd.ts` (directory names: `node_modules`, `prisma`, `.next`, `.claude`, `.git`, `.specify`, `specs`, `.skills`; filename: `CLAUDE.md`).
- The `apply` subcommand is not in scope for this feature — it does not use an ignore mechanism.
