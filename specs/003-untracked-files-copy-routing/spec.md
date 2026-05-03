# Feature Specification: Untracked Files and Copy Routing

**Feature Branch**: `003-untracked-files-copy-routing`
**Created**: 2026-05-03
**Status**: Draft
**Input**: User description: "We want to include untracked files and directories when we are checking git for changes. Change where we copy the @wbsp-override files, to [layerDirectory]/overrides/[relativePath]. For files that do not have @wbsp-override at the top of the file, copy them to [layerDirectory]/unauthorised/[relativePath]"

## User Scenarios & Testing *(mandatory)*

### User Story 1 - Untracked Files Are Included in Analysis (Priority: P1)

A developer runs the CLI against a target directory that has both tracked-and-changed files and new, untracked files that have never been committed. The tool includes untracked files alongside modified/added/deleted files in its analysis and copy operations.

**Why this priority**: Without this change, newly created files in the target directory are silently ignored. This is the foundational change that makes the tool useful for detecting any file divergence, not just changes to previously-committed files.

**Independent Test**: Create a new file in the target directory without adding it to git. Run the CLI. Verify the new file appears in the tool's output and is copied to the appropriate layer subdirectory.

**Acceptance Scenarios**:

1. **Given** a target directory with a new untracked file that has no git history, **When** the CLI is run, **Then** the untracked file appears in the output alongside modified files and is processed by the rule engine.
2. **Given** an untracked file tagged `@wbsp-override`, **When** the CLI processes it, **Then** it is classified as `wbsp-override` and copied to `layersDir/overrides/`.
3. **Given** an untracked file with no `@wbsp-override` tag, **When** the CLI processes it, **Then** it is copied to `layersDir/unauthorised/`.
4. **Given** an untracked directory containing multiple files, **When** the CLI runs, **Then** all files within that directory are individually reported and processed.

---

### User Story 2 - Override Files Are Copied to the Overrides Subdirectory (Priority: P1)

When a changed or untracked file is tagged `@wbsp-override`, the tool copies it to `<layersDir>/overrides/<relativePath>` instead of directly to `<layersDir>/<relativePath>`.

**Why this priority**: The `overrides/` subdirectory separates intentionally overridden files from unauthorised changes, making the layers directory structure self-describing and easier to audit.

**Independent Test**: Run the CLI against a target directory containing a `@wbsp-override`-tagged changed file. Verify the copied file appears at `<layersDir>/overrides/<relativePath>` and NOT at `<layersDir>/<relativePath>`.

**Acceptance Scenarios**:

1. **Given** a changed file tagged `@wbsp-override`, **When** the CLI runs, **Then** the file is copied to `<layersDir>/overrides/<file-relative-path>` and the output shows the destination path.
2. **Given** the `overrides/` subdirectory does not exist under `layersDir`, **When** the CLI copies the first override file, **Then** the subdirectory is created automatically.

---

### User Story 3 - Unclassified Files Are Copied to the Unauthorised Subdirectory (Priority: P1)

Any changed or untracked file that does not have a `@wbsp-override` tag is copied to `<layersDir>/unauthorised/<relativePath>`, regardless of its change type.

**Why this priority**: This ensures every changed file is captured in the layers directory — either as a sanctioned override or as an unauthorised change — giving a complete picture of what has diverged from the base.

**Independent Test**: Run the CLI against a target directory containing a changed file without any `@wbsp-override` tag. Verify the file appears at `<layersDir>/unauthorised/<relativePath>` in the output and on disk.

**Acceptance Scenarios**:

1. **Given** a changed file with no `@wbsp-override` tag, **When** the CLI runs, **Then** the file is copied to `<layersDir>/unauthorised/<file-relative-path>` and reported in the output.
2. **Given** the `unauthorised/` subdirectory does not exist under `layersDir`, **When** the CLI processes the first unclassified file, **Then** the subdirectory is created automatically.
3. **Given** a mix of `@wbsp-override` and untagged changed files, **When** the CLI runs, **Then** override files land in `overrides/` and untagged files land in `unauthorised/` — no file appears in the wrong subdirectory.

---

### Edge Cases

- What happens to deleted files (removed from git) — they have no content to copy; they should be reported as skipped, not copied to either subdirectory.
- What happens to binary files — they should be skipped for tag inspection but still copied (to `unauthorised/` since the tag cannot be confirmed).
- What if a file already exists at the copy destination in `overrides/` or `unauthorised/` — it is overwritten.
- What if an untracked path is a directory symlink — the files inside are treated as individual untracked files.
- What if the same relative path would be copied to both `overrides/` and `unauthorised/` due to a race condition or duplicate reporting — this should not occur as each file is processed once.

## Requirements *(mandatory)*

### Functional Requirements

- **FR-001**: The git status query MUST include untracked files and directories in addition to modified, added, deleted, and renamed files.
- **FR-002**: Each untracked file discovered MUST be treated as a candidate for rule classification and copy, identical to modified or added tracked files.
- **FR-003**: When a file is classified as `wbsp-override`, it MUST be copied to `<layersDir>/overrides/<relativePath>`, where `<relativePath>` is the file's path relative to the target directory root.
- **FR-004**: When a file is not classified by any rule (i.e., unclassified / no recognised tag), it MUST be copied to `<layersDir>/unauthorised/<relativePath>`.
- **FR-005**: The `overrides/` and `unauthorised/` subdirectories MUST be created automatically under `layersDir` if they do not exist.
- **FR-006**: Deleted files MUST NOT be copied to either subdirectory; they MUST be reported as skipped.
- **FR-007**: Binary files MUST NOT have their tag inspected; they MUST be copied to `<layersDir>/unauthorised/<relativePath>` since their classification cannot be determined.
- **FR-008**: The output for each file MUST indicate the subdirectory it was copied to (`overrides` or `unauthorised`) alongside the destination path.
- **FR-009**: Copy failures for either subdirectory MUST be reported inline and MUST result in a non-zero exit code after all files are processed.

### Key Entities

- **Override File**: A changed or untracked file whose header contains `@wbsp-override`; copied to `<layersDir>/overrides/`.
- **Unauthorised File**: A changed or untracked file with no recognised rule tag; copied to `<layersDir>/unauthorised/`.
- **Untracked File**: A file present in the target directory but not yet tracked by git; treated equivalently to a modified or added file for analysis and copy purposes.
- **Overrides Directory**: `<layersDir>/overrides/` — destination for sanctioned override files.
- **Unauthorised Directory**: `<layersDir>/unauthorised/` — destination for all other changed files.

## Success Criteria *(mandatory)*

### Measurable Outcomes

- **SC-001**: Every untracked file in the target directory appears in the tool's output — 0 untracked files silently omitted.
- **SC-002**: Every `@wbsp-override` changed or untracked file is copied to `<layersDir>/overrides/` at the correct relative path — 100% correct routing for override files.
- **SC-003**: Every changed or untracked file without a recognised tag is copied to `<layersDir>/unauthorised/` at the correct relative path — 100% correct routing for unauthorised files.
- **SC-004**: No file appears in both `overrides/` and `unauthorised/` — 0 dual-routing errors.
- **SC-005**: After a successful run, the union of files in `overrides/` and `unauthorised/` equals the set of all non-deleted, non-binary changed and untracked files — 0 files missing from layers.

## Assumptions

- Untracked directories are expanded to their constituent files; the directory itself is not copied as a unit.
- The `overrides/` and `unauthorised/` subdirectory names are fixed (not configurable) in this version.
- Binary files cannot be tag-inspected and are therefore always routed to `unauthorised/`.
- Deleted files are reported in output but not copied to either subdirectory.
- The previous feature (002) copied files directly to `<layersDir>/`; this feature replaces that behaviour — files no longer land at the root of `layersDir`.
- Files inside `.git/` are never reported by git status and are therefore never processed.
