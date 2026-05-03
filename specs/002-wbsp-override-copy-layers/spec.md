# Feature Specification: Copy wbsp-override Files to Layers Directory

**Feature Branch**: `002-wbsp-override-copy-layers`  
**Created**: 2026-05-03  
**Status**: Draft  
**Input**: User description: "Let's add a third command line parameter for the layers directory. When we find a wbsp-override We copy it to the layers directory with the same relative path as in the target directory."

## User Scenarios & Testing *(mandatory)*

### User Story 1 - Copy Override Files to Layers on Analysis (Priority: P1)

A developer runs the CLI with a target directory, a layers directory, and a source (base) directory. When the tool encounters a changed file tagged `@wbsp-override`, it copies that file into the layers directory at the same relative path as in the target directory, in addition to reporting it.

**Why this priority**: This is the core new behaviour — without the copy action, the layers directory parameter has no effect. The copy is the primary value delivered by this feature.

**Independent Test**: Run the CLI against a target directory containing a modified file tagged `@wbsp-override`. Verify that after the run, the file exists in the layers directory at the identical relative path. Verify the original file in the target directory is unchanged.

**Acceptance Scenarios**:

1. **Given** a target directory with a changed file at `src/components/Header.tsx` tagged `@wbsp-override`, and a layers directory that exists, **When** the CLI is invoked with both directories, **Then** the file is copied to `<layersDir>/src/components/Header.tsx` and reported as `wbsp-override` in the output.
2. **Given** a layers directory where the destination subdirectory does not yet exist, **When** the CLI copies an override file, **Then** the necessary subdirectories are created automatically before the copy.
3. **Given** a changed file that does NOT have the `@wbsp-override` tag, **When** the CLI processes it, **Then** no file is copied to the layers directory for that file.
4. **Given** the layers directory does not exist, **When** the CLI is invoked, **Then** the tool creates the layers directory before copying.

---

### User Story 2 - Report Copy Outcome in Output (Priority: P2)

The CLI output indicates whether each `@wbsp-override` file was successfully copied to the layers directory, so the developer can confirm the operation succeeded.

**Why this priority**: Silent copy failures would undermine trust in the tool. The developer needs to know whether the copy succeeded.

**Independent Test**: Invoke the CLI with a read-only layers directory (or one that causes a copy failure). Verify the output reports the failure clearly for the affected file, and the tool still processes remaining files and exits with a non-zero code.

**Acceptance Scenarios**:

1. **Given** an `@wbsp-override` file that is successfully copied, **When** the CLI reports it, **Then** the output line indicates the copy destination path.
2. **Given** an `@wbsp-override` file where the copy fails (e.g., permissions error), **When** the CLI processes it, **Then** the output reports the failure and the tool exits with a non-zero code after processing all files.

---

### Edge Cases

- What if the `@wbsp-override` file already exists in the layers directory — is it overwritten?
- What if the layers directory path resolves to the same location as the target directory?
- What if the file in the target directory is unreadable (permissions)?
- What if there are multiple `@wbsp-override` files — are they all copied?

## Requirements *(mandatory)*

### Functional Requirements

- **FR-001**: The CLI MUST use the existing second argument (`layersDir`) as the copy destination — the CLI signature `check-changes <targetDir> <layersDir> [baseDir]` requires no new required arguments.
- **FR-001b**: The CLI MUST accept an optional third argument `baseDir` (base directory). When provided it is available for future use; in this version it is accepted and validated to exist if supplied, but not otherwise used.
- **FR-002**: When a changed file is classified as `wbsp-override`, the tool MUST copy that file to the layers directory, preserving the file's relative path from the target directory root.
- **FR-003**: If the destination subdirectory path in the layers directory does not exist, the tool MUST create it before copying.
- **FR-004**: If the layers directory itself does not exist, the tool MUST create it before copying.
- **FR-005**: An existing file at the destination in the layers directory MUST be overwritten without prompting.
- **FR-006**: The CLI output for each `@wbsp-override` file MUST include the destination path the file was copied to.
- **FR-007**: If a copy operation fails, the tool MUST report the error for that file and continue processing remaining files, then exit with a non-zero status code.
- **FR-008**: Files classified by other rules or as unclassified MUST NOT be copied to the layers directory.

### Key Entities

- **Override File**: A changed file tagged `@wbsp-override`; subject to copying.
- **Layers Directory**: The destination root for copied files. Receives override files at paths mirroring the target directory structure.
- **Copy Operation**: The act of reproducing an override file from its target location to the equivalent path under the layers directory.

## Success Criteria *(mandatory)*

### Measurable Outcomes

- **SC-001**: Every `@wbsp-override` changed file in the target directory is present in the layers directory at the correct relative path after a successful run — 100% copy completeness.
- **SC-002**: The relative path of a copied file under the layers directory matches the relative path of the source file under the target directory exactly — 0 path mismatches.
- **SC-003**: When a copy fails, the CLI reports a specific error for that file and exits with a non-zero code in 100% of tested failure scenarios.
- **SC-004**: Files not tagged `@wbsp-override` are never copied to the layers directory — 0 unintended copies.

## Clarifications

### Session 2026-05-03

- Q: Should the layers directory be a new third argument or repurpose the existing second argument (`layersDir`)? → A: Repurpose the existing second argument (`layersDir`); additionally add a new optional third argument `baseDir` (base directory).

## Assumptions

- The CLI signature is `check-changes <targetDir> <layersDir> [baseDir]`. The `layersDir` argument (previously accepted but unused) now serves as the copy destination.
- The optional `baseDir` argument, when provided, is validated to exist but not otherwise used in this version.
- The layers directory is writable; if it does not exist, the tool has permission to create it.
- Overwriting an existing file in the layers directory is always the correct behaviour (no versioning or conflict resolution needed at this stage).
- The layers directory path is not inside the target directory, avoiding recursive copy scenarios.
- Symbolic links are treated as regular files; they are copied by value (the content at the link target), not as links.
- The copy operation is not atomic — partial copies on failure are acceptable for this initial version.
