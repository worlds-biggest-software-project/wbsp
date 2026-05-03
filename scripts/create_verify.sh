#!/bin/bash

scripts=$(dirname $0)
ROOT=$(cd ${scripts}/../.. && pwd)

cd ${ROOT}/base
git worktree add ../verify -b verify
cd ../verify
#ln -s ../base/node_modules node_modules
echo 'node_modules/' >> .gitignore

# Remove unnecessary files
#rm -rf .git .github .vscode

