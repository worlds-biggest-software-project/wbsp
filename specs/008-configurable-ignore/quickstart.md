# Quickstart: Configurable Ignore Patterns

**Feature**: 008-configurable-ignore

## What changed

`wbsp check` and `wbsp compare` now load ignore patterns from three sources (all using gitignore syntax) instead of hardcoded constants:

1. `scripts/wbsp-ignore` — master list; auto-created with defaults on first run
2. `layer/.wbspignore` — project-specific patterns (optional)
3. `verify/.gitignore` — the verify project's own gitignore (optional)

## Adding a project-specific ignore

```bash
# Ignore next-env.d.ts in both check and compare:
echo 'next-env.d.ts' >> layer/.wbspignore

# Verify it's applied:
./scripts/wbsp.sh check      # next-env.d.ts should not appear
./scripts/wbsp.sh compare    # next-env.d.ts should not appear
```

## Editing the master ignore list

```bash
# Open the master list:
nano scripts/wbsp-ignore
# Add or remove patterns using standard .gitignore syntax
```

## First run (auto-creation)

If `scripts/wbsp-ignore` does not exist, it is created automatically when any wbsp command runs:

```bash
rm scripts/wbsp-ignore   # simulate a fresh install
./scripts/wbsp.sh check  # wbsp-ignore is recreated with default patterns
cat scripts/wbsp-ignore  # verify default content
```

## Verifying ignore coverage

```bash
# Confirm a pattern is active:
./scripts/wbsp.sh compare | grep 'next-env'   # should print nothing if ignored
./scripts/wbsp.sh compare | grep 'node_modules'  # should print nothing
```
