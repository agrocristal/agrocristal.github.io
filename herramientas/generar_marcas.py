#!/usr/bin/env python3
"""
Genera una página por marca (docs/marcas/<marca>/index.html), el índice
docs/marcas/index.html y docs/sitemap.xml a partir del catálogo.

Uso (desde la carpeta del proyecto), después de cada cambio en el catálogo:
    python3 herramientas/generar_marcas.py             escribe las páginas
    python3 herramientas/generar_marcas.py --revisar   solo avisa si quedaron viejas

No editar a mano los archivos de docs/marcas/: se pisan al volver a generar.
"""
import datetime, html, json, os, re, shutil, sys
from urllib.parse import quote

DOCS = os.path.join(os.path.dirname(os.path.dirname(os.path.abspath(__file__))), 'docs')
SITIO = 'https://agrocristal.com.ar/'
TIPOS = ['Parabrisas', 'Puertas', 'Lunetas', 'Ventanas', 'Ventiletes', 'Techos', 'Mirasurcos', 'Otros cristales']
# Marcas que se escriben siempre en mayúsculas.
SIGLAS = {'AGCO', 'JCB', 'PLA', 'XCMG', 'IH'}

e = html.escape


def leer(ruta):
    with open(os.path.join(DOCS, ruta), encoding='utf-8') as f:
        return f.read()


def nombre_lindo(n):
    return ' '.join(p if p in SIGLAS else p.capitalize() for p in n.split())


def lista(palabras):
    return palabras[0] if len(palabras) == 1 else ', '.join(palabras[:-1]) + ' y ' + palabras[-1]


def orden_codigo(c):
    return [(0, int(p), '') if p.isdigit() else (1, 0, p) for p in re.findall(r'\d+|\D+', c['codigo'])]


def plural(n):
    return '%d %s' % (n, 'cristal' if n == 1 else 'cristales')


def cargar():
    t = leer('data/catalogo.js')
    d = json.loads(t[t.index('{'):t.rindex('}') + 1])
    cfg = leer('assets/js/config.js')
    wa = re.search(r'whatsappNumero:\s*"(\d+)"', cfg).group(1)
    visible = re.search(r'whatsappNumeroVisible:\s*"([^"]+)"', cfg).group(1)
    version = re.search(r'estilos\.css\?v=(\w+)', leer('index.html')).group(1)
    marcas = []
    for m in sorted(d['marcas'], key=lambda m: m.get('orden', 999)):
        cs = sorted((c for c in d['cristales'] if c['marca'] == m['id']), key=orden_codigo)
        if cs:
            marcas.append(dict(m, lindo=nombre_lindo(m['nombre']), cristales=cs))
    return marcas, wa, visible, version


def pagina(ruta, base, titulo, descripcion, migas, cuerpo, wa, visible, version, mensaje):
    url = SITIO + ruta
    datos = {
        '@context': 'https://schema.org', '@type': 'BreadcrumbList',
        'itemListElement': [{'@type': 'ListItem', 'position': i + 1, 'name': n, 'item': SITIO + r}
                            for i, (n, r) in enumerate(migas)],
    }
    camino = ' <span aria-hidden="true">›</span> '.join(
        '<a href="%s">%s</a>' % (base + r, e(n)) if i < len(migas) - 1 else '<span aria-current="page">%s</span>' % e(n)
        for i, (n, r) in enumerate(migas))
    link = 'https://wa.me/%s?text=%s' % (wa, quote(mensaje))
    return f'''<!doctype html>
<html lang="es-AR">
<head>
<meta charset="utf-8">
<meta name="viewport" content="width=device-width, initial-scale=1, viewport-fit=cover">
<meta http-equiv="Content-Security-Policy" content="default-src 'self'; script-src 'self'; style-src 'self'; font-src 'self'; img-src 'self' data:; connect-src 'none'; object-src 'none'; base-uri 'self'; form-action 'none'">
<meta name="referrer" content="strict-origin-when-cross-origin">
<title>{e(titulo)}</title>
<meta name="description" content="{e(descripcion)}">
<meta name="theme-color" content="#000000">
<meta property="og:type" content="website">
<meta property="og:title" content="{e(titulo)}">
<meta property="og:description" content="{e(descripcion)}">
<meta property="og:image" content="{SITIO}assets/img/og-agrocristal.jpg">
<meta property="og:image:width" content="1200">
<meta property="og:image:height" content="630">
<meta property="og:image:type" content="image/jpeg">
<meta property="og:image:alt" content="Logo de AGROCRISTAL, cristales para maquinaria">
<meta property="og:site_name" content="AGROCRISTAL">
<meta property="og:locale" content="es_AR">
<meta property="og:url" content="{url}">
<meta name="twitter:card" content="summary_large_image">
<link rel="canonical" href="{url}">
<link rel="icon" type="image/png" sizes="32x32" href="{base}assets/img/favicon-32.png">
<link rel="apple-touch-icon" href="{base}assets/img/apple-touch-icon.png">
<script type="application/ld+json">{json.dumps(datos, ensure_ascii=False)}</script>
<link rel="stylesheet" href="{base}assets/css/estilos.css?v={version}">
</head>
<body class="mp">
<a class="skip" href="#contenido">Saltar al contenido</a>
<header class="top">
  <div class="top-in wrap">
    <a class="top-logo" href="{base}" aria-label="AGROCRISTAL, ir al inicio"><img src="{base}assets/img/logo-agrocristal.webp" width="800" height="149" alt="AGROCRISTAL"></a>
    <div class="top-actions"><a class="btn btn-lime mp-top-btn" href="{base}#catalogo">Ver catálogo</a></div>
  </div>
</header>
<main class="wrap mp-main" id="contenido">
<nav class="mp-migas" aria-label="Estás en">{camino}</nav>
{cuerpo}
<aside class="photo-cta" aria-label="Búsqueda por foto">
  <div class="photo-txt">
    <h2>¿No encontrás tu cristal?</h2>
    <p>Mandanos por WhatsApp una foto del cristal o de la máquina, con la marca y el modelo si los tenés, y lo buscamos por vos.</p>
  </div>
  <a class="btn btn-wa" href="{e(link)}" target="_blank" rel="noopener noreferrer">Enviar foto por WhatsApp</a>
</aside>
</main>
<footer class="foot">
  <div class="wrap mp-foot">
    <p><b>AGROCRISTAL</b> · Cristales para maquinaria agrícola y vial. Fabricación nacional y envíos a todo el país desde Córdoba.</p>
    <p>Lunes a viernes de 8 a 17 h · WhatsApp <a href="https://wa.me/{wa}" target="_blank" rel="noopener noreferrer">{e(visible)}</a></p>
    <p><a href="{base}">Inicio</a> · <a href="{base}marcas/">Todas las marcas</a> · <a href="{base}#entregas">Formas de entrega</a> · <a href="{base}#preguntas">Preguntas frecuentes</a> · <a href="{base}#nosotros">Quiénes somos</a></p>
  </div>
  <div class="wrap foot-legal">Cristales compatibles: no somos concesionarios oficiales. Las marcas y logos de maquinaria pertenecen a sus respectivos titulares y se muestran solo para identificar la compatibilidad de los cristales.</div>
</footer>
</body>
</html>
'''


def tarjeta(c, m, base):
    specs = [(k, c.get(v)) for k, v in (('Color', 'color'), ('Agujeros', 'agujeros'), ('Medidas', 'medidas')) if c.get(v)]
    im = c.get('imagen')
    foto = ('<div class="card-img"><img src="%simg/croquis/%s" width="%d" height="%d" alt="%s" loading="lazy" decoding="async"></div>'
            % (base, e(im['archivo']), im['ancho'], im['alto'], e('Dibujo: ' + c['descripcion'] + ', código ' + c['codigo']))
            if im else '<div class="card-img mp-sin">Dibujo no disponible</div>')
    fab = c.get('codigoFabricante')
    enlace = '%s?cristal=%s' % (base, e(c['id']))
    return ('<article class="card"><a class="card-media" href="%s" tabindex="-1" aria-hidden="true">%s</a><div class="card-body">'
            '<div class="card-code"><span>Código</span><strong>%s</strong></div><h3 class="card-title">%s</h3>%s%s'
            '<div class="card-actions"><a class="btn btn-dark add" href="%s" aria-label="Cotizar el cristal %s">Cotizar este cristal</a></div></div></article>') % (
        enlace, foto, e(c['codigo']), e(c['descripcion']),
        '<ul class="card-specs">%s</ul>' % ''.join('<li><span>%s</span> %s</li>' % (k, e(v)) for k, v in specs) if specs else '',
        '<p class="card-fab">%s: <b>%s</b></p>' % (e(fab['etiqueta']), e(fab['valor'])) if fab else '',
        enlace, e(c['codigo']))


def pagina_marca(m, wa, visible, version):
    base = '../../'
    grupos = {}
    for c in m['cristales']:
        grupos.setdefault(c['tipo'], []).append(c)
    tipos = sorted(grupos, key=lambda t: TIPOS.index(t) if t in TIPOS else 99)
    nombres = [t.lower() for t in tipos if t != 'Otros cristales'] or ['cristales']
    n = len(m['cristales'])
    titulo = '%s %s | AGROCRISTAL' % (lista([t.capitalize() if i == 0 else t for i, t in enumerate(nombres[:3])]), m['lindo'])
    descripcion = ('Cristales compatibles con maquinaria %s: %s. %s en catálogo, con código y dibujo. '
                   'Envíos a todo el país y cotización en el día por WhatsApp.') % (m['lindo'], lista(nombres), plural(n))
    ancla = lambda t: re.sub(r'\W+', '-', t.lower())
    cuerpo = ['<header class="mp-head"><span class="mp-logo%s"><img src="%s%s" alt="Logo %s"></span><div>' %
              (' is-dark' if m.get('fondoLogo') == 'oscuro' else '', base, e(m['logo']), e(m['lindo'])) if m.get('logo')
              else '<header class="mp-head"><div>',
              '<h1>Cristales para maquinaria %s</h1>' % e(m['lindo']),
              '<p>%s en catálogo: %s. Buscá el tuyo por código o por descripción y pedí tu cotización por WhatsApp; te respondemos en el día.</p></div></header>' % (plural(n), e(lista(nombres)))]
    if len(tipos) > 1:
        cuerpo.append('<nav class="chips mp-tipos" aria-label="Tipos de cristal">%s</nav>' % ''.join(
            '<a class="chip" href="#%s">%s <span>%d</span></a>' % (ancla(t), e(t), len(grupos[t])) for t in tipos))
    for t in tipos:
        cuerpo.append('<section class="mp-grupo" id="%s"><h2>%s %s</h2><div class="cards">' % (ancla(t), e(t), e(m['lindo'])))
        cuerpo += [tarjeta(c, m, base) for c in grupos[t]]
        cuerpo.append('</div></section>')
    ruta = 'marcas/%s/' % m['id']
    return pagina(ruta, base, titulo, descripcion, [('Inicio', ''), ('Marcas', 'marcas/'), (m['lindo'], ruta)], '\n'.join(cuerpo),
                  wa, visible, version, '¡Hola! No encuentro mi cristal en el catálogo. Les mando una foto. Máquina %s, modelo: ' % m['lindo'])


def pagina_indice(marcas, wa, visible, version):
    base = '../'
    cuerpo = ['<header class="mp-head"><div><h1>Cristales por marca de maquinaria</h1><p>Elegí la marca de tu máquina para ver sus cristales, con código y dibujo.</p></div></header>',
              '<div class="brand-grid mp-marcas">']
    for m in marcas:
        logo = '<span class="brand-logo%s"><img src="%s%s" alt="" loading="lazy" decoding="async"></span>' % (
            ' is-dark' if m.get('fondoLogo') == 'oscuro' else '', base, e(m['logo'])) if m.get('logo') else ''
        cuerpo.append('<a class="brand-tile%s" href="%s/">%s<span class="brand-name">%s</span><span class="brand-count">%s</span></a>' % (
            '' if logo else ' no-logo', m['id'], logo, e(m['nombre']), plural(len(m['cristales']))))
    cuerpo.append('</div>')
    return pagina('marcas/', base, 'Cristales por marca de maquinaria agrícola y vial | AGROCRISTAL',
                  'Cristales compatibles con %s y más marcas de maquinaria agrícola y vial. Envíos a todo el país y cotización en el día por WhatsApp.' % ', '.join(m['lindo'] for m in marcas[:6]),
                  [('Inicio', ''), ('Marcas', 'marcas/')], '\n'.join(cuerpo), wa, visible, version,
                  '¡Hola! No encuentro mi cristal en el catálogo. Les mando una foto. Marca y modelo de la máquina: ')


def generar():
    marcas, wa, visible, version = cargar()
    salida = {'marcas/index.html': pagina_indice(marcas, wa, visible, version)}
    for m in marcas:
        salida['marcas/%s/index.html' % m['id']] = pagina_marca(m, wa, visible, version)
    return salida, ['', 'marcas/'] + ['marcas/%s/' % m['id'] for m in marcas]


def desactualizadas():
    """Lista de páginas que no coinciden con el catálogo actual."""
    salida, urls = generar()
    malas = [r for r, t in salida.items() if not os.path.exists(os.path.join(DOCS, r)) or leer(r) != t]
    carpeta = os.path.join(DOCS, 'marcas')
    if os.path.isdir(carpeta):
        malas += ['marcas/' + d for d in os.listdir(carpeta)
                  if os.path.isdir(os.path.join(carpeta, d)) and 'marcas/%s/index.html' % d not in salida]
    if re.findall(r'<loc>(.*?)</loc>', leer('sitemap.xml')) != [SITIO + u for u in urls]:
        malas.append('sitemap.xml')
    return malas


if __name__ == '__main__':
    if '--revisar' in sys.argv:
        malas = desactualizadas()
        print('\n'.join(malas) if malas else 'OK: páginas de marca al día.')
        sys.exit(1 if malas else 0)
    salida, urls = generar()
    shutil.rmtree(os.path.join(DOCS, 'marcas'), ignore_errors=True)
    for ruta, texto in salida.items():
        destino = os.path.join(DOCS, ruta)
        os.makedirs(os.path.dirname(destino), exist_ok=True)
        with open(destino, 'w', encoding='utf-8') as f:
            f.write(texto)
    hoy = datetime.date.today().isoformat()
    with open(os.path.join(DOCS, 'sitemap.xml'), 'w', encoding='utf-8') as f:
        f.write('<?xml version="1.0" encoding="UTF-8"?>\n<urlset xmlns="http://www.sitemaps.org/schemas/sitemap/0.9">\n')
        for u in urls:
            f.write('  <url>\n    <loc>%s</loc>\n    <lastmod>%s</lastmod>\n  </url>\n' % (SITIO + u, hoy))
        f.write('</urlset>\n')
    print('Generadas %d páginas y el sitemap.' % len(salida))
