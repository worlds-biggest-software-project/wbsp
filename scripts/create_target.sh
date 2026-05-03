#!/bin/bash
. $(dirname $0)/PATHS.inc.sh

cd ${ROOT}/base
git worktree add ../target -b target
cd ../target
#ln -s ../base/node_modules node_modules
echo 'node_modules/' >> .gitignore