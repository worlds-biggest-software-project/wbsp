# Research: TypeScript CLI File Change Analyzer

**Feature**: 001-typescript-cli-change-analyzer  
**Date**: 2026-05-03

## Decision: Git Status Query Method

**Decision**: Use Node.js `child_process.spawnSync` to invoke `git status --porcelain` directly inside the target directory.

**Rationale**: The spec explicitly names "git status command" as the mechanism. Spawning git directly requires zero additional dependencies, is predictable, and `--porcelain` output format is stable across git versions. The structured output (`XY filepath`) is trivially parseable.

**Alternatives considered**:
- `simple-git` npm package: clean typed API, but adds a runtime dependency for a task that `spawnSync` handles in ~10 lines.
- `isomorphic-git`: pure JS, no git binary required, but overkill and diverges from "run git status" intent.

**Porcelain format reference**:
```
M  src/foo.ts      # modified staged
 M src/bar.ts      # modified unstaged
?? src/new.ts      # untracked (not reported — only tracked changes)
A  src/added.ts    # added/staged
D  src/deleted.ts  # deleted
```
We treat any line where the file appears (columns 1 or 2 non-space, non-`?`) as a changed file.

---

## Decision: CLI Argument Parsing

**Decision**: Use Node.js `process.argv` with a hand-written usage message. No arg-parsing library.

**Rationale**: The tool takes exactly two positional arguments (`targetDir`, `layersDir`). A full library (commander, yargs) adds weight and complexity for a two-argument interface. The spec requires a `--help` flag and usage output; these are straightforward to implement manually.

**Alternatives considered**:
- `commander`: well-suited for multi-subcommand CLIs; unnecessary here.
- `minimist`: lightweight but still an extra dependency for two positional args.

---

## Decision: TypeScript Execution

**Decision**: Ship as TypeScript source, executed with `npx tsx` (or a locally installed `tsx`). No pre-compilation step required for initial version.

**Rationale**: The parent project (`base/`) already uses TypeScript 5 and Node 20+. `tsx` is the de-facto zero-config TypeScript runner for Node scripts. It avoids needing a build step while retaining full TypeScript type-checking via `tsc --noEmit`.

**Alternatives considered**:
- Compile to JS with `tsc`: adds a build step; fine for production but unnecessary for a developer tool.
- `ts-node`: slower startup than `tsx`; `tsx` is preferred for modern Node.

---

## Decision: File Header Reading

**Decision**: Read the first 5 lines of a file using `fs.readFileSync`, split on newlines, and search each line for the tag pattern.

**Rationale**: Per spec assumption, "top of file" means within the first 5 lines to accommodate shebangs (`#!/usr/bin/env node`) and encoding markers. A line-by-line scan of 5 lines is O(1) in practice and requires no streaming.

**Tag matching**: A line "contains" a tag if the tag string appears anywhere on that line (substring match). This handles inline tags like `// @wbsp-override` or `/* @wbsp-override */`.

---

## Decision: Rule Engine Pattern

**Decision**: A rule is a plain object `{ name: string; tag: string; handler: (file: ChangedFile) => void }`. Rules are stored in an ordered array; the first matching rule wins.

**Rationale**: The spec calls for an extensible rule registry where new rules can be added in one place. A simple array of rule objects satisfies this: adding a rule means pushing one object. No class hierarchy, no configuration files, no dynamic loading needed at this stage.

**Handler responsibility**: In v1, each handler prints one summary line to stdout. The handler signature is intentional — future handlers can do more (copy files, log to a file, etc.) without changing the engine.
