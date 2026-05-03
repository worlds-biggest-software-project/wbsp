# CLI Contract: wbsp compare (updated)

**Feature**: 006-compare-exclusions
**Date**: 2026-05-03
**Supersedes**: `specs/005-unified-ts-cli/contracts/cli-contract.md` (compare section only)

## Invocation

```
npx tsx wbsp.ts compare <targetDir> <verifyDir> [--help]
```

## Arguments

| Position | Name        | Required | Description |
|----------|-------------|----------|-------------|
| 1        | `targetDir` | Yes | Path to the directory considered the source of truth |
| 2        | `verifyDir` | Yes | Path to the directory being verified against target |

## Excluded Paths

The following are silently omitted from both directories during traversal:

**Directory names** (excluded at any depth — any file under a directory with this name is excluded):

| Name | Reason |
|------|--------|
| `node_modules` | npm packages |
| `prisma` | ORM schema/migrations |
| `.next` | Next.js build output |
| `.claude` | Claude Code configuration |
| `.git` | Git repository internals |
| `.specify` | Spec Kit configuration |
| `specs` | Feature specification documents |
| `.skills` | Claude Code skills directory |

**Filenames** (excluded at any location — any file with this exact name is excluded):

| Name | Reason |
|------|--------|
| `CLAUDE.md` | Claude Code context file |

## Output Format (stdout)

```
+ src/components/NewFile.tsx
- src/lib/RemovedFile.ts
~ src/pages/index.tsx

3 difference(s): 1 target-only, 1 verify-only, 1 modified
```

When no differences found:
```
0 difference(s)
```

## Exit Codes

| Code | Meaning |
|------|---------|
| `0`  | No differences found |
| `1`  | Differences found, OR argument/validation error |

## Help Text

```
Usage: wbsp compare <targetDir> <verifyDir>

Compares two directories recursively, excluding build, tooling, and config
paths at any depth. Reports files that differ between the two directories.

Arguments:
  targetDir    Path to the directory considered the source of truth
  verifyDir    Path to the directory being verified against target

Options:
  --help       Show this help message

Output prefixes:
  +  File exists in targetDir only
  -  File exists in verifyDir only
  ~  File exists in both but content differs

Excluded paths (directory names at any depth):
  node_modules, prisma, .next, .claude, .git, .specify, specs, .skills

Excluded filenames (at any location):
  CLAUDE.md
```
