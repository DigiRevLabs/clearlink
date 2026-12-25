#!/usr/bin/env bash
set -euo pipefail

VERSION="${1:-0.1.0}"
mkdir -p dist
rm -f "dist/clearlink-${VERSION}.zip"
zip -r "dist/clearlink-${VERSION}.zip" manifest.json background content icons popup rules shared LICENSE README.md -x "*.DS_Store"
echo "Packed dist/clearlink-${VERSION}.zip"
ls -lh "dist/clearlink-${VERSION}.zip"
