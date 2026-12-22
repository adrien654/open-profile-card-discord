#!/bin/sh
# Runs your card on this computer: sh start-mac-linux.sh
cd "$(dirname "$0")" || exit 1
command -v node >/dev/null || { echo "Node.js is missing. Install it from https://nodejs.org"; exit 1; }
node scripts/start.mjs
