#!/bin/bash
. $(dirname $0)/PATHS.inc.sh

if [ ! -d "${ROOT}/target" ]; then
  echo "Error: target directory does not exist: ${ROOT}/target" >&2
  exit 1
fi

HASH=$(git -C "${ROOT}/target" rev-parse HEAD)
if [ $? -ne 0 ]; then
  echo "Error: could not read HEAD from target: ${ROOT}/target" >&2
  exit 1
fi

cd ${ROOT}/base
git worktree add -b verify ../verify "$HASH"
cd ../verify
#ln -s ../base/node_modules node_modules
echo 'node_modules/' >> .gitignore

# Remove unnecessary files
#rm -rf .git .github .vscode
