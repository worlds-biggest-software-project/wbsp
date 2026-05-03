#!/bin/bash

scripts=$(dirname $0)
ROOT=$(cd ${scripts}/../.. && pwd)

cd ${ROOT}/target
git reset --hard HEAD
git clean -fd
