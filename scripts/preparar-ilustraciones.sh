#!/usr/bin/env bash
set -euo pipefail
cd "$(dirname "$0")/.."
sheet="${1:?Indica la ruta de la lámina original de 1536 × 1024}"
test "$(identify -format '%wx%h' "$sheet")" = 1536x1024
names=(desarrollo_urbano prosperidad_economica desigualdad_social cultura_organizacional analista_financiero sostenibilidad_economica sostenibilidad_social sostenibilidad_ambiental hospital_ilustrativo)
rows=(0 340 682 1024)
for i in "${!names[@]}"; do
  row=$((i / 3))
  col=$((i % 3))
  width=508
  height=$((rows[row + 1] - rows[row] - 4))
  x=$((col * 512 + 2))
  y=$((rows[row] + 2))
  convert "$sheet" -crop "${width}x${height}+${x}+${y}" +repage -strip -quality 92 "assets/${names[i]}.jpg"
done
node -e "require('sharp')('assets/proyecto_industrial.svg').jpeg({ quality: 93 }).toFile('assets/proyecto_industrial.jpg')"
identify assets/*.jpg
