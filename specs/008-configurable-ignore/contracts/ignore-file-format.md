# Contract: Ignore File Format

**Feature**: 008-configurable-ignore
**Date**: 2026-05-03

## Applies to

- `scripts/wbsp-ignore`
- `layer/.wbspignore`
- `verify/.gitignore`

## Format

All three files use standard `.gitignore` syntax as defined by the Git documentation.

### Supported syntax

| Pattern | Meaning |
|---------|---------|
| `**/node_modules/` | Directory named `node_modules` at any depth |
| `**/.next/` | Directory named `.next` at any depth |
| `**/CLAUDE.md` | File named `CLAUDE.md` at any depth |
| `*.log` | Any file with `.log` extension |
| `next-env.d.ts` | File named `next-env.d.ts` anywhere |
| `# comment` | Comment — ignored |
| `!important.log` | Negation — un-ignores `important.log` |
| Blank line | Ignored |

### Default content of `scripts/wbsp-ignore`

```gitignore
# wbsp default ignore patterns
# Directory names (excluded at any depth)
**/node_modules/
**/prisma/
**/.next/
**/.claude/
**/.git/
**/.specify/
**/specs/
**/.skills/

# Filenames (excluded at any location)
**/CLAUDE.md
```

### Matching semantics

- Patterns are matched against the **relative path** of each file (relative to the directory being processed).
- The union of all active sources is applied: a file is ignored if ANY source matches it.
- Negation patterns (`!`) in any source can un-ignore a file previously matched by an earlier pattern in the same file; cross-file negation is not supported.
- If a source file does not exist, it contributes zero patterns.
