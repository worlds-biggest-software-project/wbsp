# Quickstart: Extended Compare Exclusions

**Feature**: 006-compare-exclusions

## What changed

`wbsp compare` now excludes the following in addition to `node_modules` and `prisma`:

**Directory names** (any depth): `.next`, `.claude`, `.git`, `.specify`, `specs`, `.skills`

**Filenames** (any location): `CLAUDE.md`

## Usage (unchanged)

```bash
cd .wbsp/scripts
npx tsx wbsp.ts compare <targetDir> <verifyDir>
# or via the shell script:
./wbsp.sh compare
```

## Verifying the new exclusions

```bash
# Files under .next/ should NOT appear:
npx tsx wbsp.ts compare ../../target ../../verify | grep "^[+~-] \.next" | wc -l
# expected: 0

# Files under .git/ should NOT appear:
npx tsx wbsp.ts compare ../../target ../../verify | grep "^[+~-] \.git" | wc -l
# expected: 0

# CLAUDE.md should NOT appear:
npx tsx wbsp.ts compare ../../target ../../verify | grep "CLAUDE.md" | wc -l
# expected: 0
```
