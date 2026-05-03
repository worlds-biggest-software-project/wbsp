#!/bin/bash

scripts=$(dirname $0)
ROOT=$(cd ${scripts}/../.. && pwd)

cd ${ROOT}/base
git worktree remove --force ../target
git branch -D target