# Feature Specification: Extended Compare Exclusions

**Feature Branch**: `006-compare-exclusions`
**Created**: 2026-05-03
**Status**: Draft
**Input**: User description: "In compare, exclude .next, .claude, .skills, .git, .specify, specs, CLAUDE.md"

## User Scenarios & Testing *(mandatory)*

### User Story 1 - Compare Two Directories Without Tooling Noise (Priority: P1)

A developer runs the compare operation against a target directory and a verify directory. The output shows only meaningful application file differences — it does not include entries from tooling, configuration, build, or framework directories such as `.next`, `.git`, `.claude`, `.specify`, or `specs`, nor framework metadata files such as `CLAUDE.md`. The developer can immediately focus on the files that matter without filtering noise from the output.

**Why this priority**: The primary value of the compare operation is identifying application-level differences. Tooling and framework directories produce hundreds of irrelevant entries that obscure the real differences; excluding them is essential for the output to be useful.

**Independent Test**: Run compare against two directories where the only differences are inside `.next/` and `.git/`. Verify the output reports `0 difference(s)` and exits with code `0`.

**Acceptance Scenarios**:

1. **Given** a file exists only under `<targetDir>/.next/`, **When** compare runs, **Then** that file does NOT appear in the output.
2. **Given** a file exists only under `<targetDir>/.git/`, **When** compare runs, **Then** that file does NOT appear in the output.
3. **Given** a file exists only under `<targetDir>/.claude/`, **When** compare runs, **Then** that file does NOT appear in the output.
4. **Given** a file exists only under `<targetDir>/.specify/`, **When** compare runs, **Then** that file does NOT appear in the output.
5. **Given** a file exists only under `<targetDir>/specs/`, **When** compare runs, **Then** that file does NOT appear in the output.
6. **Given** `CLAUDE.md` exists in `<targetDir>` but not `<verifyDir>`, **When** compare runs, **Then** `CLAUDE.md` does NOT appear in the output.
7. **Given** a file exists only under `<targetDir>/app/` (a non-excluded path), **When** compare runs, **Then** that file DOES appear in the output as `+ app/...`.
8. **Given** all differences are inside excluded paths, **When** compare runs, **Then** the output reports `0 difference(s)` and exits `0`.

---

### User Story 2 - Previously Excluded Directories Remain Excluded (Priority: P1)

The existing exclusions (`node_modules`, `prisma`) continue to work alongside the new exclusions. No previously excluded path appears in compare output.

**Why this priority**: Regression prevention — the new exclusions must not disturb the exclusions already in place.

**Independent Test**: Run compare against two directories where the only difference is a file under `node_modules/`. Verify the output reports `0 difference(s)`.

**Acceptance Scenarios**:

1. **Given** a file differs only under `node_modules/`, **When** compare runs, **Then** that file does NOT appear in the output.
2. **Given** a file differs only under `prisma/`, **When** compare runs, **Then** that file does NOT appear in the output.

---

### Edge Cases

- What if `.next` or `.git` appear as a path segment deeper in the tree (e.g., `src/.next/file`) — they are excluded at any depth, consistent with the existing exclusion behaviour for `node_modules` and `prisma`.
- What if `CLAUDE.md` appears in a subdirectory (e.g., `subdir/CLAUDE.md`) — it is also excluded, as the exclusion applies to the filename at any path.
- What if both directories are empty or all files are in excluded paths — compare reports `0 difference(s)` and exits `0`.
- What if `.skills` is a nested directory at any depth — it is excluded regardless of depth.

## Requirements *(mandatory)*

### Functional Requirements

- **FR-001**: The compare operation MUST exclude any file whose relative path contains a segment exactly equal to `.next`, `.claude`, `.git`, `.specify`, or `specs`.
- **FR-002**: The compare operation MUST exclude any file whose relative path contains a segment exactly equal to `.skills`.
- **FR-003**: The compare operation MUST exclude any file named `CLAUDE.md`, regardless of the directory it appears in.
- **FR-004**: The exclusions in FR-001, FR-002, and FR-003 MUST apply at any depth in the directory tree, not only at the top level.
- **FR-005**: The existing exclusions (`node_modules`, `prisma`) MUST continue to function without change.
- **FR-006**: Files outside all excluded paths MUST continue to be reported normally — the extended exclusions must not suppress non-excluded differences.

## Success Criteria *(mandatory)*

### Measurable Outcomes

- **SC-001**: Zero files from any excluded path (`.next`, `.claude`, `.git`, `.specify`, `specs`, `.skills`, `CLAUDE.md`, `node_modules`, `prisma`) appear in compare output — 0 excluded-path leakage.
- **SC-002**: All non-excluded differences continue to be reported correctly — 0 missed application-level differences.
- **SC-003**: When all differences are within excluded paths, compare reports `0 difference(s)` and exits with code `0` — 100% exit-code accuracy.

## Assumptions

- The new exclusions (`.next`, `.claude`, `.git`, `.specify`, `specs`, `.skills`, `CLAUDE.md`) are additions to the existing exclusion list and do not replace it.
- Directory-name exclusions (`.next`, `.claude`, `.git`, `.specify`, `specs`, `.skills`) match path segments exactly — a directory named `.next-backup` is NOT excluded.
- `CLAUDE.md` is a filename exclusion, not a directory exclusion — any file with that exact name is excluded regardless of where it appears.
- The exclusion rules are hardcoded for this feature; a configurable exclusion file is out of scope.
- `.skills` is treated as a directory-name segment, consistent with how `.claude` is treated.
