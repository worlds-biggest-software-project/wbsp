# Quickstart: wbsp-check-changes

## Prerequisites

- Node.js 20+
- TypeScript 5 (via `tsx` runner)
- Git installed and in PATH

## Setup

```bash
cd bin
npm install   # installs tsx and any declared dependencies
```

## Run

```bash
npx tsx check-changes.ts ../target ../base
```

Or if `tsx` is installed globally:

```bash
tsx check-changes.ts <targetDir> <layersDir>
```

## Example

```bash
tsx check-changes.ts /path/to/my-project /path/to/layers
```

Expected output:
```
wbsp-override   src/components/Header.tsx
unclassified    src/lib/utils.ts
2 file(s) changed: 1 classified, 1 unclassified
```

## Type-check only (no run)

```bash
npx tsc --noEmit
```

## Adding a New Rule

Open `src/rules.ts` and append a rule object to the `RULES` array:

```typescript
{
  name: 'my-new-rule',
  tag: '@wbsp-my-tag',
  handler: (file, rule) => {
    console.log(`[${rule.name}]   ${file.path}`)
  }
}
```

No other files need to change.
