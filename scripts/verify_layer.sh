#!/bin/bash
#
#	This script checks that the 'layer' definition will recreate the project the same as the target directory.
#
. $(dirname $0)/PATHS.inc.sh

./remove_verify.sh
./create_verify.sh
./wbsp.sh apply-layer "$VERIFY"
./wbsp.sh compare-directories "$TARGET" "$VERIFY"
