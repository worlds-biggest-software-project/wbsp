# Quickstart: Verify Directory Pinned to Target Commit

**Feature**: 007-verify-pin-commit

## What changed

`scripts/create_verify.sh` now reads the current commit hash from the target directory and creates the verify worktree at that exact commit, rather than at the current HEAD of `base`.

## Typical workflow

```bash
# 1. Create the target worktree (unchanged)
./create_target.sh

# 2. Make changes to the target directory as needed
#    (target can be at any commit)

# 3. Create verify — now pinned to target's current commit
./create_verify.sh

# 4. Verify they start at the same commit:
git -C ../../target rev-parse HEAD
git -C ../../verify rev-parse HEAD
# Both should print the same hash

# 5. Run the wbsp workflow
./wbsp.sh check
./wbsp.sh apply
./wbsp.sh compare

# 6. Clean up
./remove_verify.sh
```

## Error: target directory does not exist

```
Error: target directory does not exist: /path/to/target
```

Run `./create_target.sh` first, then `./create_verify.sh`.
