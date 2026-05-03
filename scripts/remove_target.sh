#!/bin/bash
. $(dirname $0)/PATHS.inc.sh

cd ${BASE}
git worktree remove --force ${TARGET}
git branch -D ${TARGET_BRANCH_NAME}