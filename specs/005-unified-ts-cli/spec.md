# Feature Specification: Unified TypeScript CLI

**Feature Branch**: `005-unified-ts-cli`
**Created**: 2026-05-03
**Status**: Draft
**Input**: User description: "Combine my two typescript commands into a single executable. Add a third operation, to compare the verify directory and the target directory. We'll add rules later to how this comparison works, but for now exclude node_modules and the prisma directory."

## User Scenarios & Testing *(mandatory)*

### User Story 1 - Run the Check-Changes Operation via Unified CLI (Priority: P1)

A developer invokes the unified tool using a subcommand (e.g., `check`) with the same arguments as the current `check-changes` script. The tool analyzes changed and untracked files in the target git repository, classifies them by rule, and copies `@wbsp-override` files to `<layersDir>/overrides/` and all other changed files to `<layersDir>/unauthorised/`.

**Why this priority**: This is a direct migration of the existing `check-changes` script. It must behave identically to preserve all current workflows.

**Independent Test**: Run `wbsp check <targetDir> <layersDir>` against a git repository with known changed files. Verify the same output and file layout as running `npx tsx check-changes.ts` directly.

**Acceptance Scenarios**:

1. **Given** a git repository with changed files including one tagged `@wbsp-override`, **When** `wbsp check <targetDir> <layersDir>` is run, **Then** the override file is in `<layersDir>/overrides/` and remaining changed files are in `<layersDir>/unauthorised/`.
2. **Given** the unified CLI is invoked with `check --help`, **When** it runs, **Then** usage instructions for the check operation are printed and exit code is `0`.
3. **Given** `<targetDir>` does not exist, **When** `wbsp check` is run, **Then** an error is printed to stderr and exit code is `1`.

---

### User Story 2 - Run the Apply-Layers Operation via Unified CLI (Priority: P1)

A developer invokes the unified tool using the `apply` subcommand with the same arguments as the current `apply-layers` script. Files in `<layerDir>/overrides/` are applied only if the verify file pre-exists and has `@wbsp-override`; files in `<layerDir>/unauthorised/` are copied unconditionally.

**Why this priority**: Direct migration of `apply-layers` — must behave identically to preserve all current workflows.

**Independent Test**: Run `wbsp apply <layerDir> <verifyDir>` with a prepared layer directory. Verify the same file outcomes and exit code as running `npx tsx apply-layers.ts` directly.

**Acceptance Scenarios**:

1. **Given** `<layerDir>/overrides/` contains a file whose verify counterpart exists and has `@wbsp-override`, **When** `wbsp apply <layerDir> <verifyDir>` runs, **Then** the verify file is updated and reported as applied.
2. **Given** an override file whose verify counterpart is missing or lacks the tag, **When** `wbsp apply` runs, **Then** the file is NOT copied and the failure is reported.
3. **Given** `<layerDir>/unauthorised/` contains a file, **When** `wbsp apply` runs, **Then** the file is copied unconditionally to `<verifyDir>/`.

---

### User Story 3 - Compare Verify Directory and Target Directory (Priority: P2)

A developer invokes `wbsp compare <targetDir> <verifyDir>` to see the differences between the two directories. The tool reports files that are present in one directory but not the other, and files that exist in both but have differing content. The comparison excludes `node_modules` and `prisma` directories wherever they appear in the tree.

**Why this priority**: This is a new diagnostic capability that helps the developer confirm whether the verify directory reflects the current state of the target — without needing to run check or apply first.

**Independent Test**: Run `wbsp compare <targetDir> <verifyDir>` against two directories with known differences. Verify the output lists the expected discrepancies and does not include any files from `node_modules` or `prisma` subtrees.

**Acceptance Scenarios**:

1. **Given** `<targetDir>` and `<verifyDir>` are identical (excluding `node_modules` and `prisma`), **When** `wbsp compare` runs, **Then** the output reports zero differences and exit code is `0`.
2. **Given** a file exists in `<targetDir>` but not in `<verifyDir>` (outside excluded directories), **When** `wbsp compare` runs, **Then** the file is reported as present only in target.
3. **Given** a file exists in both directories but with different content, **When** `wbsp compare` runs, **Then** the file is reported as modified.
4. **Given** a file exists under `<targetDir>/node_modules/` or `<targetDir>/prisma/`, **When** `wbsp compare` runs, **Then** that file is NOT included in the comparison output.
5. **Given** `<verifyDir>` does not exist, **When** `wbsp compare` runs, **Then** an error is printed to stderr and exit code is `1`.

---

### User Story 4 - Top-Level Help and Subcommand Routing (Priority: P2)

A developer runs the unified CLI with no arguments, with `--help`, or with an unknown subcommand, and receives clear guidance on available operations and their usage.

**Why this priority**: Discoverability — the single entry point must guide users to the right subcommand rather than silently failing.

**Independent Test**: Run `wbsp --help` and verify all three subcommands are listed. Run `wbsp unknown-command` and verify an error message and non-zero exit.

**Acceptance Scenarios**:

1. **Given** the CLI is invoked with no arguments or `--help`, **When** it runs, **Then** a usage summary listing `check`, `apply`, and `compare` is printed and exit code is `0`.
2. **Given** an unrecognised subcommand is passed, **When** the CLI runs, **Then** an error names the unknown command and suggests `--help`, exiting with code `1`.

---

### Edge Cases

- What if no subcommand is given — top-level help is printed and exit code is `0`.
- What if a subcommand is given but required positional arguments are missing — that subcommand's usage is printed and exit code is `1`.
- What if `node_modules` or `prisma` appear at multiple levels of nesting in `compare` — all occurrences are excluded regardless of depth.
- What if `<targetDir>` and `<verifyDir>` point to the same path in `compare` — the tool reports zero differences (identical).

## Clarifications

### Session 2026-05-03

- Q: What should the unified executable be named? → A: `wbsp`
- Q: What format should the `compare` output use? → A: Categorised list — one line per file prefixed with `+` (target-only), `-` (verify-only), or `~` (modified)

## Requirements *(mandatory)*

### Functional Requirements

- **FR-001**: The unified CLI MUST expose three subcommands: `check`, `apply`, and `compare`.
- **FR-002**: The `check` subcommand MUST accept and behave identically to the existing `check-changes` script, including all argument validation, rule classification, and file-copy behaviour.
- **FR-003**: The `apply` subcommand MUST accept and behave identically to the existing `apply-layers` script, including all verification checks and copy behaviour.
- **FR-004**: The `compare` subcommand MUST accept two positional arguments: `targetDir` and `verifyDir`.
- **FR-005**: The `compare` subcommand MUST recursively traverse both directories and report differences as a categorised list — one line per file prefixed with `+` (present only in `targetDir`), `-` (present only in `verifyDir`), or `~` (present in both but content differs).
- **FR-006**: The `compare` subcommand MUST exclude any path component named `node_modules` or `prisma` from the traversal, regardless of depth.
- **FR-007**: The `compare` subcommand MUST exit with code `0` when no differences are found, and code `1` when differences exist.
- **FR-008**: The `compare` subcommand MUST validate that both `targetDir` and `verifyDir` exist before processing; if either is missing, it MUST exit with code `1` and a descriptive error.
- **FR-009**: The unified CLI MUST provide a top-level `--help` flag listing all subcommands with brief descriptions.
- **FR-010**: Each subcommand MUST provide its own `--help` flag with argument documentation.
- **FR-011**: Invoking the CLI with no arguments MUST print top-level help and exit with code `0`.
- **FR-012**: Invoking the CLI with an unrecognised subcommand MUST print an error and exit with code `1`.

### Key Entities

- **Unified CLI**: The single entry-point executable that routes to one of three subcommands.
- **Subcommand**: A named operation (`check`, `apply`, `compare`) with its own argument signature and behaviour.
- **Target Directory**: The git working tree being analyzed (used by `check` and `compare`).
- **Layers Directory**: The directory holding `overrides/` and `unauthorised/` subdirectories (used by `check` and `apply`).
- **Verify Directory**: The directory where layer files are applied or compared against (used by `apply` and `compare`).
- **Excluded Directory**: A named subdirectory (`node_modules`, `prisma`) omitted from `compare` traversal at any depth.

## Success Criteria *(mandatory)*

### Measurable Outcomes

- **SC-001**: Both `check` and `apply` subcommands produce identical output and file results to the standalone scripts they replace — 100% behavioural parity.
- **SC-002**: The `compare` subcommand correctly identifies all file-level differences between two directories (excluding `node_modules` and `prisma`) and reports each as a `+`, `-`, or `~` prefixed line — 0 missed or falsely reported differences.
- **SC-003**: No file under an excluded directory (`node_modules`, `prisma`) appears in `compare` output — 0 excluded-path leakage.
- **SC-004**: All subcommands exit with the correct code — 100% exit-code accuracy.
- **SC-005**: A developer familiar with the existing scripts can migrate to the unified CLI without consulting external documentation — all usage discoverable via `--help`.

## Assumptions

- The existing `check-changes.ts` and `apply-layers.ts` scripts are the authoritative reference for the `check` and `apply` subcommand behaviour; no behaviour changes are introduced during the merge.
- The unified CLI entry point replaces the two separate scripts; the old standalone scripts may be removed once the unified CLI is verified.
- The `compare` operation is purely diagnostic — it reads both directories and reports differences without modifying either.
- Additional exclusion rules for `compare` (beyond `node_modules` and `prisma`) will be added in a future feature; only these two are in scope now.
- The unified CLI executable is named `wbsp`.
- The `compare` subcommand determines modification by comparing file content; a per-line diff view is out of scope and deferred to future work.
