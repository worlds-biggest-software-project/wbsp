# Quickstart: wbsp-check-changes v2

## Run (with copy)

```bash
tsx check-changes.ts ../target ../layers
```

Or with the optional base directory:

```bash
tsx check-changes.ts ../target ../layers ../base
```

## Expected output

```
wbsp-override   app/page.tsx → ../layers/app/page.tsx
unclassified    src/lib/utils.ts

2 file(s) changed: 1 classified, 1 unclassified
```

## Verify copy

After running, check that the copied file exists in the layers directory at the expected path:

```bash
ls ../layers/app/page.tsx
```

## Type-check only

```bash
npx tsc --noEmit
```
