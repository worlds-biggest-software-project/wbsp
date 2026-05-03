# Quickstart: Unified TypeScript CLI (`wbsp`)

**Feature**: 005-unified-ts-cli

## Prerequisites

- Node.js 20+
- `tsx` available (already in `scripts/node_modules/.bin/tsx` via the existing `package.json`)

## Running the Unified CLI

All commands are run from the `scripts/` directory (where `package.json` lives):

```bash
cd .wbsp/scripts
```

### Check changed files

```bash
npx tsx wbsp.ts check <targetDir> <layersDir>
```

Analyzes git-changed files in `targetDir` and copies them to `layersDir/overrides/` or `layersDir/unauthorised/`.

### Apply layers to verify directory

```bash
npx tsx wbsp.ts apply <layerDir> <verifyDir>
```

Applies files from `layerDir/overrides/` and `layerDir/unauthorised/` back to `verifyDir`.

### Compare target and verify directories

```bash
npx tsx wbsp.ts compare <targetDir> <verifyDir>
```

Reports files that differ between the two directories. Excludes `node_modules` and `prisma` at any depth.

Exit code `0` means in sync; exit code `1` means differences found.

### Get help

```bash
npx tsx wbsp.ts --help
npx tsx wbsp.ts check --help
npx tsx wbsp.ts apply --help
npx tsx wbsp.ts compare --help
```

## Type-Check

```bash
cd .wbsp/scripts
npx tsc --noEmit
```

## Backward Compatibility

The existing standalone scripts remain as thin shims and continue to work unchanged:

```bash
npx tsx check-changes.ts <targetDir> <layersDir>
npx tsx apply-layers.ts <layerDir> <verifyDir>
```
