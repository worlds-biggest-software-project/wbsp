# Quickstart: apply-layers

## Run

```bash
npx tsx apply-layers.ts ../layer ../verify
```

## Expected output

```
overrides       app/page.tsx → ../verify/app/page.tsx
unauthorised    src/lib/utils.ts → ../verify/src/lib/utils.ts
[failed: no tag]      src/components/Nav.tsx

3 file(s) processed: 2 applied, 1 failed
WARNING: 1 failure(s) — see output above
```

Exit code `1` when any failure.

## Verify results

```bash
# Check override was applied
ls ../verify/app/page.tsx

# Check unauthorised was applied
ls ../verify/src/lib/utils.ts
```

## Type-check

```bash
npx tsc --noEmit
```
