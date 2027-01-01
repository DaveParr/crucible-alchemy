#!/usr/bin/env bash
# Paints the pictures that never change into web/art. Only needed after a change to blood/scenery or blood/drones/sets.blood.
# Needs Blood 0.0.26, and cwebp from the webp package.
set -euo pipefail
cd "$(dirname "$0")/../blood"
out=$(mktemp -d)
trap 'rm -rf "$out"' EXIT
blood build garbagetron.scenery.main --release -o "$out/scenery"
mkdir -p ../web/art
for name in ${*:-hangar circle bench yard tiles}; do "$out/scenery" "$out" "$name" & done
wait
for f in "$out"/*.pam; do
  name=$(basename "$f" .pam)
  case $name in hangar | yard) q=62 ;; circle | bench) q=72 ;; *) q=70 ;; esac
  cwebp -quiet -q $q -m 6 -alpha_q 60 "$f" -o "../web/art/$name.webp"
done
ls -la ../web/art
