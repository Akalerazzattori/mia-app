#!/bin/sh
# Mía Escritorio (Linux). Uso:  curl -fsSL https://mia-lab.app/apps/escritorio/instalar.sh | sh
set -e
BASE="${MIA_BASE:-https://mia-lab.app}/apps/escritorio"; T="$(mktemp -d)"
echo "Bajando Mía Escritorio…"; curl -fsSL "$BASE/mia-escritorio.tar.gz" -o "$T/p.tar.gz"
echo "e884ee7d7f09aeb8de5ee2c1a9e03eb5e29921eac2002b12b3fed8aa8c875bf6  $T/p.tar.gz" | sha256sum -c - >/dev/null || { echo "El paquete no coincide con el esperado: no sigo."; exit 1; }
tar -xzf "$T/p.tar.gz" -C "$T" && sh "$T/escritorio/instalar-sin-sudo.sh"
