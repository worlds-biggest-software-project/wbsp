#!/bin/bash
. $(dirname $0)/PATHS.inc.sh

cd ${ROOT}/target
git reset --hard HEAD
git clean -fd
