#!/usr/bin/env bash
# Checks and tests the game, then builds web/game.js and dist/garbagetron.html.
# Needs Blood 0.0.26, Clang 16+, wasm-ld and Node: see CLAUDE.md.
set -euo pipefail
cd "$(dirname "$0")"
if [ "${1:-}" != quick ]; then
  blood check
  blood lint
  blood test
fi
out=$(mktemp -d)
trap 'rm -rf "$out"' EXIT
# Older Android web views can't run WebAssembly's SIMD instructions
BLOOD_CPU=-mno-simd128 blood build garbagetron.web --emit cdylib --target wasm32-unknown-unknown --opt z -o "$out/game.wasm"
node ../tools/bundle.js "$out/game.wasm"
