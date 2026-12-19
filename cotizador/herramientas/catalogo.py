"""Regenera assets/catalogo.json desde el catálogo público del sitio (docs/data/catalogo.js).
Uso (desde la carpeta cotizador): python3 herramientas/catalogo.py"""
import json, sys, pathlib
base = pathlib.Path(__file__).resolve().parents[2] / "docs" / "data" / "catalogo.js"
s = pathlib.Path(sys.argv[1] if len(sys.argv) > 1 else base).read_text(encoding='utf-8')
j = json.loads(s[s.index('{'):s.rstrip().rstrip(';').rindex('}') + 1])
M = {m['id']: m['nombre'] for m in j['marcas']}
rows = [[c['codigo'], M[c['marca']], c['descripcion'], c.get('color', ''), c.get('medidas', '')] for c in j['cristales']]
out = pathlib.Path(__file__).resolve().parent.parent / 'assets' / 'catalogo.json'
out.write_text(json.dumps(rows, ensure_ascii=False, separators=(',', ':')), encoding='utf-8')
print(len(rows), 'cristales ->', out)
