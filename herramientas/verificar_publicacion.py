#!/usr/bin/env python3
"""
Verificación antes de publicar el sitio AGROCRISTAL.

Uso (desde la carpeta del proyecto):
    python3 herramientas/verificar_publicacion.py sitio

Revisa TODOS los archivos de la carpeta a publicar y falla si encuentra:
  * valores monetarios o referencias a precios,
  * la denominación del proveedor (palabra restringida),
  * la palabra "vidrio" en textos públicos,
  * archivos que no deberían publicarse (mapas de código, respaldos, etc.),
y además controla la integridad del catálogo (códigos, marcas, imágenes).
"""
import os, re, sys, json

RAIZ = sys.argv[1] if len(sys.argv) > 1 else 'sitio'
# Palabra restringida guardada codificada para no exponerla en este archivo.
RESTRINGIDA = ''.join(chr(c) for c in (102, 97, 118, 105, 99, 117, 114))
TEXTO = ('.html', '.htm', '.js', '.css', '.json', '.webmanifest', '.txt', '.md', '.xml', '.svg', '.csv')
PROHIBIDOS = ('.map', '.bak', '.orig', '.xls', '.xlsx', '.csv', '.zip', '.b64')

problemas = []
def mal(msg): problemas.append(msg)

for base, _, archivos in os.walk(RAIZ):
    for a in archivos:
        ruta = os.path.join(base, a)
        rel = os.path.relpath(ruta, RAIZ)
        if RESTRINGIDA in rel.lower(): mal('Nombre de archivo con palabra restringida: ' + rel)
        if a.lower().endswith(PROHIBIDOS): mal('Archivo que no debería publicarse: ' + rel)
        datos = open(ruta, 'rb').read()
        if RESTRINGIDA.encode() in datos.lower(): mal('Palabra restringida dentro de: ' + rel)
        if not a.lower().endswith(TEXTO) or 'LICENCIA' in a: continue
        t = datos.decode('utf-8', 'ignore')
        if re.search(r'\$\s?\d', t): mal('Posible valor monetario ($) en: ' + rel)
        if re.search(r'\bprecios?\b', t, re.I): mal('Referencia a "precio" en: ' + rel)
        if re.search(r'\bvidrios?\b', t, re.I): mal('Palabra "vidrio" en: ' + rel)

# Integridad del catálogo
cat = os.path.join(RAIZ, 'data', 'catalogo.js')
t = open(cat, encoding='utf-8').read()
j = json.loads(t[t.index('{'):t.rindex('}') + 1])
marcas = {m['id'] for m in j['marcas']}
ids, n = set(), 0
for c in j['cristales']:
    n += 1
    for campo in ('id', 'marca', 'codigo', 'tipo', 'descripcion'):
        if not str(c.get(campo, '')).strip(): mal('Cristal sin "%s": %s' % (campo, c))
    if c['id'] in ids: mal('ID repetido: ' + c['id'])
    ids.add(c['id'])
    if c['marca'] not in marcas: mal('Marca inexistente "%s" en %s' % (c['marca'], c['id']))
    if c.get('imagen') and not os.path.exists(os.path.join(RAIZ, 'img', 'croquis', c['imagen']['archivo'])):
        mal('Falta la imagen %s (%s)' % (c['imagen']['archivo'], c['id']))
    extra = set(c) - {'id', 'marca', 'codigo', 'tipo', 'descripcion', 'color', 'agujeros', 'medidas', 'codigoFabricante', 'imagen'}
    if extra: mal('Campos no previstos en %s: %s (¿datos privados?)' % (c['id'], extra))

# Las páginas por marca se generan desde el catálogo: tienen que estar al día.
sys.path.insert(0, os.path.dirname(os.path.abspath(__file__)))
import generar_marcas
if os.path.realpath(RAIZ) == os.path.realpath(generar_marcas.DOCS):
    for r in generar_marcas.desactualizadas():
        mal('Desactualizado: %s (correr python3 herramientas/generar_marcas.py)' % r)

print('Cristales: %d · Marcas: %d' % (n, len(marcas)))
if problemas:
    print('\n%d PROBLEMA(S) — NO PUBLICAR:' % len(problemas))
    for p in problemas: print('  - ' + p)
    sys.exit(1)
print('OK: sin precios, sin denominación restringida, sin "vidrio" y catálogo íntegro. Listo para publicar.')
