#!/bin/bash
. $(dirname $0)/PATHS.inc.sh

SUBCMD=$1
shift

cd ${SCRIPTS}
case "$SUBCMD" in
  update-layer)
    npx tsx wbsp.ts update-layer "$TARGET" "$LAYER" "$@"
    ;;
  apply-layer)
    if [ $# -ne 1 ]; then
      echo "Usage: wbsp.sh apply-layer <target-dir>" >&2
      exit 1
    fi
    TARGET_DIR=$1
    npx tsx wbsp.ts apply-layer "$LAYER" "$TARGET_DIR"
    ;;
  compare-directories)
    npx tsx wbsp.ts compare-directories "$TARGET" "$VERIFY" "$@"
    ;;
  --help|"")
    npx tsx wbsp.ts --help
    ;;
  *)
    npx tsx wbsp.ts "$SUBCMD" "$@"
    ;;
esac

exit $?