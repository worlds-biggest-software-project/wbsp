#!/bin/bash

scriptDir=$(dirname $0)
ROOT=$(cd ${scriptDir}/../.. && pwd)
SCRIPTS=${ROOT}/.wbsp/scripts
BASE=${ROOT}/base
TARGET=${ROOT}/target
LAYER=${ROOT}/layer
VERIFY=${ROOT}/verify

TARGET_BRANCH_NAME="target"

TARGET_PORT=3000
