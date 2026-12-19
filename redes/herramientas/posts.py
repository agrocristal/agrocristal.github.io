import json, math, os, sys
sys.path.insert(0, os.path.dirname(__file__))
from lib import *

OUT = '/home/claude/out/publicaciones'
os.makedirs(OUT, exist_ok=True)

s = open('/home/claude/repo/docs/data/catalogo.js').read()
cat = json.loads(s[s.index('{'):s.rindex('}') + 1])
MARCAS = [m['nombre'] for m in sorted(cat['marcas'], key=lambda m: m['orden'])]


def save(surf, name):
    surf.write_to_png(f'{OUT}/{name}.png')


# ---------------------------------------------------------------- 05 marcas
def p05():
    s, c = new()
    y = frame(c, 5, "Cristales compatibles con", [f"{len(MARCAS)} marcas"], 150)
    y += 80
    x0, maxx = 72, W - 72
    x = x0
    fs, ph, gap = 37, 78, 16
    font(c, DISPLAY7, fs, True)
    for i, m in enumerate(MARCAS):
        wv = tw(c, m) + 44
        if x + wv > maxx:
            x = x0; y += ph + gap
        top = i < 6
        rrect(c, x, y, wv, ph, ph/2)
        if top:
            c.set_source_rgb(*LIME); c.fill()
            text(c, m, x + wv/2, y + ph/2 + fs*0.36, DISPLAY7, fs, CARBON, True, 'c')
        else:
            c.set_source_rgb(*CARBON2); c.fill_preserve(); c.set_line_width(2); c.set_source_rgb(*LINE); c.stroke()
            text(c, m, x + wv/2, y + ph/2 + fs*0.36, DISPLAY7, fs, WHITE, True, 'c')
        x += wv + gap
    y += ph + 70
    para(c, "Cristales compatibles: no somos concesionarios oficiales de las marcas.",
         72, y, W - 144, BODY, 28, MUTED)
    save(s, '05-marcas')


# ---------------------------------------------------------------- 06 foto
def camera(c, cx, cy, sz):
    w, h = sz, sz*0.72
    x, y = cx - w/2, cy - h/2
    rrect(c, x, y, w, h, sz*0.12); c.set_source_rgb(*LIME); c.fill()
    c.move_to(cx - w*0.18, y + 2); c.line_to(cx - w*0.12, y - h*0.16); c.line_to(cx + w*0.12, y - h*0.16)
    c.line_to(cx + w*0.18, y + 2); c.close_path(); c.fill()
    c.arc(cx, cy + h*0.03, h*0.32, 0, 2*math.pi); c.set_source_rgb(*CARBON); c.fill()
    c.arc(cx, cy + h*0.03, h*0.2, 0, 2*math.pi); c.set_source_rgb(*LIME); c.fill()
    c.arc(cx, cy + h*0.03, h*0.11, 0, 2*math.pi); c.set_source_rgb(*CARBON); c.fill()


def p06():
    s, c = new()
    y = frame(c, 6, "¿No encontrás tu cristal?", ["Mandanos", "una foto"], 132)
    camera(c, W - 230, 520, 230)
    y += 70
    steps = [("Sacale una foto", "Al cristal, a la cabina o a la máquina."),
             ("Mandala por WhatsApp", "Si sabés la marca o el modelo, sumalo."),
             ("Lo buscamos", "Te respondemos y cotizamos en el día.")]
    for i, (t, d) in enumerate(steps):
        card(c, 72, y, W - 144, 150)
        badge(c, i + 1, 72 + 82, y + 75)
        text(c, t, 72 + 150, y + 66, DISPLAY7, 46, WHITE, True)
        text(c, d, 72 + 150, y + 112, BODY, 29, MUTED)
        y += 172
    y += 18
    text(c, "No hace falta saber el código.", 72, y + 20, BODY6, 32, LIME)
    save(s, '06-busqueda-por-foto')


# ---------------------------------------------------------------- 07 particulares y mayoristas
def p07():
    s, c = new()
    y = frame(c, 7, "Particulares y mayoristas", ["¿Cómo querés", "comprar?"], 128)
    y += 70
    cw = (W - 144 - 28) / 2
    ch = 470
    data = [("Particulares", "1", "unidad", "Desde un solo cristal.\nIdeal para reponer\nel de tu máquina.", False),
            ("Mayoristas", "4", "por código", "Desde 4 unidades\nde cada código.\nPara talleres y comercios.", True)]
    for i, (t, n, u, d, hi) in enumerate(data):
        x = 72 + i * (cw + 28)
        card(c, x, y, cw, ch, fill=LIME if hi else CARBON2, stroke=LIME if hi else LINE)
        fg = CARBON if hi else WHITE
        sub = CARBON if hi else MUTED
        text(c, t.upper(), x + 36, y + 70, BODY, 28, fg if hi else LIME, True, spacing=3)
        text(c, "desde", x + 36, y + 130, BODY, 30, sub)
        nw = text(c, n, x + 30, y + 290, DISPLAY, 190, fg)
        text(c, u, x + 44 + nw, y + 286, DISPLAY7, 44, fg, True)
        for k, l in enumerate(d.split('\n')):
            text(c, l, x + 36, y + 360 + k * 36, BODY, 27, sub)
    y += ch + 52
    para(c, "Elegí tu modalidad y armá la consulta. Disponibilidad y tiempos se confirman al cotizar.",
         72, y, W - 144, BODY, 29, MUTED)
    save(s, '07-particulares-y-mayoristas')


# ---------------------------------------------------------------- 08 pagos
def p08():
    s, c = new()
    y = frame(c, 8, "Formas de pago", ["Pagá", "simple"], 150)
    y += 70
    rows = [("Particulares", ["Transferencia bancaria"]),
            ("Mayoristas", ["Transferencia bancaria", "eCheq"])]
    for t, opts in rows:
        h = 140 + 84 * len(opts)
        card(c, 72, y, W - 144, h)
        text(c, t.upper(), 112, y + 70, BODY, 28, LIME, True, spacing=3)
        for k, o in enumerate(opts):
            yy = y + 160 + k * 84
            c.arc(126, yy - 17, 14, 0, 2*math.pi); c.set_source_rgb(*LIME); c.fill()
            text(c, o, 160, yy, DISPLAY7, 60, WHITE, True)
        y += h + 30
    save(s, '08-formas-de-pago')


# ---------------------------------------------------------------- 09 embalaje
def box(c, cx, cy, sz, col):
    c.save(); c.set_line_width(sz*0.07); c.set_source_rgb(*col); c.set_line_join(cairo.LINE_JOIN_ROUND)
    w = sz
    c.move_to(cx, cy - w*0.5); c.line_to(cx + w*0.5, cy - w*0.25); c.line_to(cx + w*0.5, cy + w*0.3)
    c.line_to(cx, cy + w*0.55); c.line_to(cx - w*0.5, cy + w*0.3); c.line_to(cx - w*0.5, cy - w*0.25); c.close_path(); c.stroke()
    c.move_to(cx - w*0.5, cy - w*0.25); c.line_to(cx, cy); c.line_to(cx + w*0.5, cy - w*0.25); c.stroke()
    c.move_to(cx, cy); c.line_to(cx, cy + w*0.55); c.stroke()
    c.restore()


def crate(c, cx, cy, sz, col):
    c.save(); c.set_line_width(sz*0.07); c.set_source_rgb(*col)
    x, y, w, h = cx - sz/2, cy - sz*0.42, sz, sz*0.84
    c.rectangle(x, y, w, h); c.stroke()
    for k in (1, 2):
        c.move_to(x, y + h*k/3); c.line_to(x + w, y + h*k/3); c.stroke()
    c.move_to(x, y); c.line_to(x + w, y + h); c.stroke()
    c.restore()


def p09():
    s, c = new()
    y = frame(c, 9, "Embalaje", ["Cada cristal,", "protegido"], 128)
    y += 70
    cw = (W - 144 - 28) / 2
    ch = 440
    items = [("Caja de cartón", "Para retiros y envíos\npor transporte.", box),
             ("Cajón de madera", "Hecho a medida\npara cada pedido.", crate)]
    for i, (t, d, ic) in enumerate(items):
        x = 72 + i * (cw + 28)
        card(c, x, y, cw, ch)
        ic(c, x + cw/2, y + 140, 150, LIME)
        text(c, t, x + cw/2, y + 300, DISPLAY7, 48, WHITE, True, 'c')
        for k, l in enumerate(d.split('\n')):
            text(c, l, x + cw/2, y + 350 + k * 36, BODY, 28, MUTED, align='c')
    y += ch + 52
    para(c, "El embalaje tiene costo adicional. Las opciones dependen de la forma de entrega y se confirman al cotizar.",
         72, y, W - 144, BODY, 29, MUTED)
    save(s, '09-embalaje')


# ---------------------------------------------------------------- 10 tipos
def p10():
    s, c = new()
    y = frame(c, 10, "Más de 500 códigos", ["¿Qué cristales", "hacemos?"], 128)
    y += 56
    tipos = ["Parabrisas", "Ventanas", "Puertas", "Lunetas", "Mirasurcos", "Ventiletes", "Techos", "y más"]
    cols, gap = 2, 20
    cw = (W - 144 - gap) / cols
    ch = 100
    for i, t in enumerate(tipos):
        x = 72 + (i % cols) * (cw + gap)
        yy = y + (i // cols) * (ch + gap)
        last = t == "y más"
        card(c, x, yy, cw, ch, fill=CARBON if last else CARBON2, stroke=LINE)
        if not last:
            glass(c, x + 30, yy + 25, 62, 50, body=LIME, s1=CARBON, s2=CARBON3)
            text(c, t, x + 120, yy + 66, DISPLAY7, 46, WHITE, True)
        else:
            text(c, "Y más...", x + 30, yy + 66, DISPLAY7, 46, MUTED, True)
    y += 4 * (ch + gap) + 36
    para(c, "Para maquinaria agrícola y vial. Fabricación nacional.",
         72, y, W - 144, BODY, 29, MUTED)
    save(s, '10-tipos-de-cristales')


# ---------------------------------------------------------------- 11 confianza
def p11():
    s, c = new()
    y = frame(c, 11, "AgroCristal", ["Por qué", "elegirnos"], 140)
    y += 50
    items = [("Fabricación nacional", None),
             ("Envíos a todo el país", None),
             ("Respondemos y cotizamos en el día", None),
             ("Lunes a viernes de 8 a 17 h", None),
             ("Córdoba, con entregas también en Buenos Aires", None)]
    for t, _ in items:
        lines = wrap(c, t, W - 144 - 130, DISPLAY7, 44, True)
        h = 50 + 46 * len(lines)
        card(c, 72, y, W - 144, h)
        cx, cy = 72 + 62, y + h/2
        c.arc(cx, cy, 26, 0, 2*math.pi); c.set_source_rgb(*LIME); c.fill()
        c.set_source_rgb(*CARBON); c.set_line_width(6); c.set_line_cap(cairo.LINE_CAP_ROUND); c.set_line_join(cairo.LINE_JOIN_ROUND)
        c.move_to(cx - 11, cy + 1); c.line_to(cx - 3, cy + 9); c.line_to(cx + 12, cy - 8); c.stroke()
        for k, l in enumerate(lines):
            text(c, l, 72 + 118, y + 25 + 40 + k * 46, DISPLAY7, 44, WHITE, True)
        y += h + 14
    save(s, '11-por-que-elegirnos')


# ---------------------------------------------------------------- 12 camiones
def truck(c, x, y, sz, col):
    c.save(); c.set_source_rgb(*col)
    rrect(c, x, y, sz*0.62, sz*0.42, sz*0.03); c.fill()
    c.move_to(x + sz*0.66, y + sz*0.12); c.line_to(x + sz*0.86, y + sz*0.12); c.line_to(x + sz, y + sz*0.27)
    c.line_to(x + sz, y + sz*0.42); c.line_to(x + sz*0.66, y + sz*0.42); c.close_path(); c.fill()
    c.set_source_rgb(*CARBON)
    c.move_to(x + sz*0.71, y + sz*0.17); c.line_to(x + sz*0.84, y + sz*0.17); c.line_to(x + sz*0.93, y + sz*0.26)
    c.line_to(x + sz*0.71, y + sz*0.26); c.close_path(); c.fill()
    for wx in (0.16, 0.48, 0.84):
        c.arc(x + sz*wx, y + sz*0.46, sz*0.085, 0, 2*math.pi); c.set_source_rgb(*CARBON); c.fill()
        c.arc(x + sz*wx, y + sz*0.46, sz*0.06, 0, 2*math.pi); c.set_source_rgb(*col); c.fill()
    c.restore()


def p12():
    s, c = new()
    y = frame(c, 12, "También atendemos", ["Parabrisas", "para camiones"], 128)
    truck(c, 72, y + 70, 330, LIME)
    y += 330
    para(c, "Además de cristales para maquinaria agrícola y vial, consultanos por el parabrisas de tu camión.",
         72, y, W - 144, BODY, 34, WHITE, lh=1.32)
    y += 130
    card(c, 72, y, W - 144, 150)
    text(c, "Pasanos marca y modelo", 112, y + 66, DISPLAY7, 44, LIME, True)
    text(c, "y verificamos disponibilidad.", 112, y + 112, BODY, 30, MUTED)
    save(s, '12-parabrisas-camiones')


for f in (p05, p06, p07, p08, p09, p10, p11, p12):
    f()
print('ok')
