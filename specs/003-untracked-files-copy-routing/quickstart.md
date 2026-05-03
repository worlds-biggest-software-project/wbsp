# Quickstart: wbsp-check-changes v3

## Run

```bash
tsx check-changes.ts ../target ../layers
```

## Expected output (with mixed changed and untracked files)

```
wbsp-override   app/page.tsx → ../layers/overrides/app/page.tsx
unauthorised    src/lib/utils.ts → ../layers/unauthorised/src/lib/utils.ts
[skipped: deleted]      src/removed.ts

3 file(s) changed: 1 classified, 1 unclassified, 1 skipped
```

## Verify routing

```bash
ls ../layers/overrides/     # @wbsp-override files
ls ../layers/unauthorised/  # all other changed/untracked files
```

## Type-check

```bash
npx tsc --noEmit
```
