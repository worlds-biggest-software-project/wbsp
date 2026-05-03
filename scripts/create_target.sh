#!/bin/bash

scripts=$(dirname $0)
ROOT=$(cd ${scripts}/../.. && pwd)

cd ${ROOT}/base
git worktree add ../target -b target
cd ../target
#ln -s ../base/node_modules node_modules
echo 'node_modules/' >> .gitignore