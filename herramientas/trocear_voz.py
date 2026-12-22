#!/usr/bin/env python3
"""Prepara una voz Piper para publicarla como archivos normales de la web (gratis, sin servidor).
Uso:  python3 herramientas/trocear_voz.py rocio.onnx rocio.onnx.json [id]
Crea publico/voces/<id>/meta.json y 0.bin, 1.bin… (trozos de 16 MiB: Cloudflare admite hasta 25 MiB por archivo)."""
import json, os, sys
TROZO = 16 * 1024 * 1024
onnx, cfg = sys.argv[1], sys.argv[2]
vid = sys.argv[3] if len(sys.argv) > 3 else 'rocio'
c = open(cfg, encoding='utf8').read()
j = json.loads(c)
assert j.get('phoneme_id_map') and j.get('espeak') and j.get('audio'), 'El .json no es de una voz Piper'
datos = open(onnx, 'rb').read()
assert len(datos) > 1_000_000, 'El .onnx parece incompleto'
dest = os.path.join(os.path.dirname(os.path.abspath(__file__)), '..', 'publico', 'voces', vid)
os.makedirs(dest, exist_ok=True)
n = 0
for i in range(0, len(datos), TROZO):
    open(os.path.join(dest, f'{n}.bin'), 'wb').write(datos[i:i + TROZO]); n += 1
json.dump({'partes': n, 'bytes': len(datos), 'cfg': c}, open(os.path.join(dest, 'meta.json'), 'w', encoding='utf8'), ensure_ascii=False)
print(f'{vid}: {n} trozos, {len(datos)} bytes en {os.path.normpath(dest)}')
