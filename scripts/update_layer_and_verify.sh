#!/bin/bash
#
#	This script checks that the 'layer' definition will recreate the project the same as the target directory.
#
. $(dirname $0)/PATHS.inc.sh

# Update the layer definition based on the current state of the target directory
./wbsp.sh update-layer "$LAYER" "$VERIFY"

# Create the verify directory and apply the layer to it, then compare it to the target directory
./remove_verify.sh
./create_verify.sh
./wbsp.sh apply-layer "$VERIFY"
./wbsp.sh compare-directories "$TARGET" "$VERIFY"
exit $?