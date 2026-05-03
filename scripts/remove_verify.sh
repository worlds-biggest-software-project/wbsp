#!/bin/bash
. $(dirname $0)/PATHS.inc.sh

cd ${ROOT}/base
git worktree remove --force ../verify
git branch -D verify