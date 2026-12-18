#!/usr/bin/env bash
set -euo pipefail

ASSETS_DIR="/run/media/aidil/SATA/coding/personal/assets/sertifikat"
OUT_DIR="/run/media/aidil/SATA/coding/personal/static/cert-thumbs"
mkdir -p "$OUT_DIR"

for pdf in "$ASSETS_DIR"/*.pdf; do
  [ -e "$pdf" ] || continue
  base=$(basename "$pdf" .pdf)
  out="$OUT_DIR/${base}.jpg"
  if [ ! -f "$out" ] || [ "$pdf" -nt "$out" ]; then
    echo "Generating thumbnail for $base"
    pdftoppm -jpeg -singlefile -scale-to 800 "$pdf" "$OUT_DIR/${base}"
    mv "$OUT_DIR/${base}.jpg" "$out" 2>/dev/null || true
  fi
done
