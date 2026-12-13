#!/bin/bash
# Keep paths relative to this file, even when Finder launches from another folder.
set -eu
cd -P -- "$(dirname "$0")"
if [ ! -x runtime/node ] || [ ! -f dist/server.mjs ]; then
  echo 'Extract the entire Family Kart ZIP and keep this launcher inside the folder.'
  echo 'See READ ME FIRST.txt for an alternate startup method.'
  exit 1
fi
export KART_PREVIEW=0
exec ./runtime/node ./launch.mjs
