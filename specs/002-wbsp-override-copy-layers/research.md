# Research: Copy wbsp-override Files to Layers Directory

**Feature**: 002-wbsp-override-copy-layers  
**Date**: 2026-05-03

## Decision: File Copy Mechanism

**Decision**: Use `fs.mkdirSync(destDir, { recursive: true })` followed by `fs.copyFileSync(src, dest)`.

**Rationale**: Both are synchronous Node built-ins available since Node 10/12 — no additional dependencies needed. `mkdirSync` with `recursive: true` is idempotent (safe to call even if the directory exists). `copyFileSync` overwrites the destination by default, which matches FR-005.

**Alternatives considered**:
- `fs.cp` (Node 16.7+): async, supports recursive directory copies, but overkill for single-file copies; also requires await/async plumbing.
- `stream.pipeline`: appropriate for large files but adds complexity; not needed here.
- Shell `cp -r`: avoids Node API but reintroduces shell dependency and platform differences.

---

## Decision: Where Copy Logic Lives

**Decision**: Extend the handler signature to accept an `ActionContext` (`{ targetDir, layersDir, baseDir? }`). The `wbsp-override` handler performs the copy using `context.layersDir`. The entry point constructs the context and passes it when invoking handlers.

**Rationale**: Keeping copy logic inside the handler preserves the "handler = per-rule action" design. Passing context rather than closing over globals keeps handlers testable and free of side-effect coupling. The type change is backward-compatible — existing handlers that don't need copy context simply ignore the third argument.

**Alternatives considered**:
- Copy in `check-changes.ts` after handler call: simpler short-term but breaks encapsulation — the entry point would need rule-specific knowledge (which rules copy files).
- Rule factory pattern (handler closes over `layersDir`): works but requires rebuilding the `RULES` array at startup; more boilerplate for each new rule.

---

## Decision: Output Format for Copy

**Decision**: Append `→ <dest>` to the existing handler output line.

**Example**:
```
wbsp-override   src/components/Header.tsx → layers/src/components/Header.tsx
```

On failure, output:
```
wbsp-override   src/components/Header.tsx  [copy failed: <error message>]
```

**Rationale**: Inline annotation keeps the copy result on the same line as the classification, which is easier to scan. The `→` arrow is a conventional "copied to" symbol. Relative paths are used in the output to keep lines readable (full absolute paths can be very long).

---

## Decision: Optional baseDir Argument

**Decision**: Accept `baseDir` as an optional third positional argument. Validate it exists if provided. Store in `CLIOptions.baseDir` and pass through `ActionContext`. Not used for any operation in this version.

**Rationale**: This follows the same pattern as `layersDir` in feature 001 — accept and validate, hold for future use. Placing it in `ActionContext` means future handlers can use it without changing the handler interface again.

---

## Decision: Copy Error Handling Strategy

**Decision**: Wrap each copy in try/catch. On failure: print the error inline (`[copy failed: <message>]`), set a `hadCopyFailure` flag, continue processing remaining files. After the summary line, exit with code `1` if any copy failed.

**Rationale**: Continuing after failures is specified in FR-007. Accumulating a flag (rather than collecting all errors) keeps memory usage constant and avoids buffering output until the end.
