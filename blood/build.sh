#!/usr/bin/env bash
# Checks the Blood rules, then builds dist/garbagetron.wasm and dist/garbagetron-blood.html.
# Needs Blood 0.0.26, Clang 16+ and wasm-ld: see README.md.
set -euo pipefail
cd "$(dirname "$0")"
blood check
blood lint
blood test
mkdir -p ../dist
blood build garbagetron.web --emit cdylib --target wasm32-unknown-unknown --opt z -o ../dist/garbagetron.wasm
chmod 644 ../dist/garbagetron.wasm
node ../tools/bundle.js blood
