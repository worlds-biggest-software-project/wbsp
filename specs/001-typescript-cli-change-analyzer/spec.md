# Feature Specification: TypeScript CLI File Change Analyzer

**Feature Branch**: `001-typescript-cli-change-analyzer`  
**Created**: 2026-05-03  
**Status**: Draft  
**Input**: User description: "Create a TypeScript CLI application. It takes a parameter of a target directory and a layers directory. Perform a git status command or use a package or an API to get the status of which files have changed. And for each file that's changed, we'll have to use a rule to work out why it's changed. Our first rule is if we have @wbsp-override tag at the top of the file, and we'll create a function that will be called if that command is there."

## User Scenarios & Testing *(mandatory)*

### User Story 1 - Analyze Changed Files in a Target Project (Priority: P1)

A developer runs the CLI tool pointing it at a target project directory and a layers directory. The tool runs git status inside the target directory to discover which files have changed, applies classification rules to each changed file, and prints a report of what it finds.

**Why this priority**: This is the core value of the tool — without it nothing else functions. A developer needs to understand what category of change each file represents so they can decide how to handle it.

**Independent Test**: Can be fully tested by running the CLI against a git repository with known changed files and verifying the printed output lists each changed file alongside its classified reason.

**Acceptance Scenarios**:

1. **Given** a target directory containing a git-tracked project with one or more modified files, **When** the CLI is invoked with the target directory and a layers directory, **Then** the tool prints a list of all changed files along with the rule matched for each.
2. **Given** a changed file whose header contains the tag `@wbsp-override`, **When** the CLI processes that file, **Then** the tool prints the file path and labels it with the "wbsp-override" rule.
3. **Given** a changed file that does not match any registered rule, **When** the CLI processes that file, **Then** the tool prints the file path and labels it as unclassified.
4. **Given** a target directory with no changed files, **When** the CLI is invoked, **Then** the tool prints a message indicating no changed files were found and exits cleanly.

---

### User Story 2 - Extend the Analyzer with Additional Rules (Priority: P2)

A developer adds a new rule to the analyzer so that future changed files matching that pattern are automatically classified and handled by a custom function.

**Why this priority**: The rule-based architecture is a key design goal — the `@wbsp-override` rule is explicitly described as "our first rule", implying more rules will follow. Supporting extensibility enables the tool to grow without rewriting core logic.

**Independent Test**: Can be tested by registering a second rule (e.g., a tag `@wbsp-generated`) and verifying that files matching that tag are classified and their handler is invoked independently of the `@wbsp-override` handler.

**Acceptance Scenarios**:

1. **Given** a rule is registered with a tag pattern and a handler function, **When** a changed file's header matches that tag, **Then** the correct handler is called for that file and not others.
2. **Given** multiple rules are registered, **When** a changed file matches more than one rule's tag, **Then** the tool applies the first matching rule (priority order) and reports which rule was matched.

---

### User Story 3 - CLI Usability and Error Reporting (Priority: P3)

A developer invokes the CLI with missing, invalid, or inaccessible directories and receives clear, actionable error messages.

**Why this priority**: Reliable error feedback prevents silent failures that would make the tool untrustworthy in automated pipelines.

**Independent Test**: Can be tested by invoking the CLI with a non-existent target directory or a directory that is not a git repository, and verifying a human-readable error is printed and a non-zero exit code is returned.

**Acceptance Scenarios**:

1. **Given** the CLI is invoked without required arguments, **When** it starts, **Then** it prints usage instructions and exits with a non-zero code.
2. **Given** the target directory does not exist, **When** the CLI runs, **Then** it prints a clear error identifying the missing path and exits with a non-zero code.
3. **Given** the target directory is not a git repository, **When** the CLI queries for changed files, **Then** it prints an informative error and exits gracefully.

---

### Edge Cases

- What happens when a changed file is binary (e.g., an image) and cannot be read for tag inspection?
- How does the tool handle files that are deleted (removed from git tracking) — are they inspected for tags?
- What if the layers directory does not exist or is empty?
- What if the `@wbsp-override` tag appears on line 2 or later rather than at the very top?

## Requirements *(mandatory)*

### Functional Requirements

- **FR-001**: The CLI MUST accept a target directory path and a layers directory path as required arguments.
- **FR-002**: The CLI MUST run git status inside the target directory (the directory passed as the target argument) to determine which files have changed (modified, added, or deleted).
- **FR-003**: For each changed file, the tool MUST evaluate registered rules in priority order to classify the reason for the change.
- **FR-004**: The tool MUST include a built-in rule that matches files whose first line contains the tag `@wbsp-override`, and MUST invoke the registered handler function when this rule matches.
- **FR-005**: When a rule matches a changed file, the tool MUST invoke the handler function associated with that rule, passing at minimum the file path and the matched rule name; in this initial version the handler prints a summary line for that file.
- **FR-006**: The tool MUST print its findings to standard output — for each changed file: the file path and the matched rule name (or "unclassified"). No further action beyond reporting is taken at this stage.
- **FR-007**: The tool MUST exit with a non-zero status code when a fatal error occurs (missing arguments, inaccessible directory, git not available).
- **FR-008**: The tool MUST provide a help/usage message when invoked without required arguments or with a `--help` flag.
- **FR-009**: The rule engine MUST be designed so that new rules can be added without modifying existing rule logic.

### Key Entities

- **Rule**: A named pattern (tag string to match in file header) paired with a handler function. Has a priority order.
- **Changed File**: A file path returned by git status, along with its change type (modified, added, deleted, renamed).
- **Handler Function**: A callable unit invoked when its associated rule matches a changed file; receives file path and rule context, and prints a report line for that file.
- **Analysis Result**: The printed output for a single changed file: path and matched rule name (or "unclassified").

## Success Criteria *(mandatory)*

### Measurable Outcomes

- **SC-001**: The CLI can be invoked from the command line and completes analysis of a project with 100 changed files in under 10 seconds.
- **SC-002**: Every changed file in the target project appears in the output — zero files are silently skipped.
- **SC-003**: The `@wbsp-override` rule correctly classifies 100% of files bearing that tag at the top of the file across a test suite of representative files.
- **SC-004**: Adding a new rule requires changes to a single, well-defined location (rule registry) without touching existing rule or handler code.
- **SC-005**: On invalid input (bad path, missing git), the CLI exits with a non-zero code and prints an error message in 100% of tested error scenarios.

## Assumptions

- The target directory (passed as the first CLI argument) is a git repository; all git status queries are run within that directory. Git must be installed and accessible in the environment.
- In this initial version, the tool only reports findings — it does not modify files, copy files, or take any action beyond printing results.
- The layers directory provides context for understanding the project structure but is not itself required to be a git repository.
- "Top of file" for tag detection means within the first 5 lines of the file, to accommodate shebangs and encoding declarations above the tag.
- Deleted files (removed from git) are reported but not inspected for tags, since their content may not be accessible.
- Binary files are reported as changed but skipped for tag inspection, with a note in the output.
- The initial implementation handles modified, added, and deleted change types; renamed files are treated as a deleted + added pair.
- The tool is run by developers locally or in CI pipelines, not by end users.
