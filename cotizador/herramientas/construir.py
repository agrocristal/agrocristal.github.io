"""Arma dist/ (index.html y lib/, lo que se sube al artifact) a partir de src/, assets/ y lib/.
Uso: python3 herramientas/construir.py"""
import base64, pathlib, shutil
R = pathlib.Path(__file__).resolve().parent.parent
b64 = lambda p: base64.b64encode((R / 'assets' / p).read_bytes()).decode()
s = (R / 'src' / 'sistema.html').read_text(encoding='utf-8')
s = (s.replace('__CAT__', (R / 'assets' / 'catalogo.json').read_text(encoding='utf-8').replace('<', '\\u003c'))
      .replace('__LOGO__', b64('logo-presupuesto.png')).replace('__ICON__', b64('icono-app.png')).replace('__FAV__', b64('favicon-32.png')))
for k in ('__CAT__', '__LOGO__', '__ICON__', '__FAV__'):
    assert k not in s, k
(R / 'dist').mkdir(exist_ok=True)
shutil.copytree(R / 'lib', R / 'dist' / 'lib', dirs_exist_ok=True)
(R / 'dist' / 'index.html').write_text(s, encoding='utf-8')
print('dist/index.html', len(s), 'bytes')
