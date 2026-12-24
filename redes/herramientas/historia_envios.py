import os, sys, math
sys.path.insert(0, '/home/claude/scripts')
from lib import *

OUT = '/home/claude/out/historias'
SW, SH = 1080, 1920
surf, c = new(SW, SH)
g = cairo.RadialGradient(SW*0.85, 120, 0, SW*0.85, 120, 700)
g.add_color_stop_rgba(0, *LIME, 0.16); g.add_color_stop_rgba(1, *LIME, 0)
c.set_source(g); c.paint()
c.save(); c.set_source_rgba(1, 1, 1, 0.025); c.set_line_width(1.5)
for k in range(-12, 40):
    c.move_to(k*70, SH); c.line_to(k*70 + 900, SH - 1500)
c.stroke(); c.restore()

rrect(c, 60, 250, 442, 100, 24); c.set_source_rgba(*CARBON2, 0.95); c.fill()
rrect(c, 60, 250, 442, 100, 24); c.set_source_rgba(1, 1, 1, 0.08); c.set_line_width(2); c.stroke()
image(c, LOGO, 76, 266, 330)

c.set_source_rgb(*LIME); c.rectangle(64, 418, 56, 4); c.fill()
text(c, "ENVIAMOS A TODO EL PAÍS", 138, 430, BODY, 28, LIME, True, spacing=5)


def ital(t, x, y, size, col):
    c.select_font_face("Barlow Semi Condensed ExtraBold", cairo.FONT_SLANT_ITALIC, cairo.FONT_WEIGHT_NORMAL)
    c.set_font_size(size); c.set_source_rgb(*col); c.move_to(x, y); c.show_text(t)


ital("¿CÓMO TE LLEGA", 60, 528, 92, (0.96, 0.97, 0.95))
ital("TU PEDIDO?", 60, 620, 92, LIME)


def chip(x, y, t, hi=False):
    font(c, BODY, 20, True)
    w = tw(c, t) + 28
    rrect(c, x, y, w, 36, 18)
    if hi: c.set_source_rgba(*LIME, 0.14); c.fill_preserve(); c.set_source_rgba(*LIME, 0.7)
    else: c.set_source_rgba(1, 1, 1, 0.04); c.fill_preserve(); c.set_source_rgba(1, 1, 1, 0.22)
    c.set_line_width(1.5); c.stroke()
    text(c, t, x + 14, y + 25, BODY, 20, LIME if hi else (0.85, 0.88, 0.84), True)
    return w


def block(y, titulo, sub, opciones):
    rows = len(opciones)
    h = 124 + rows*98
    card(c, 60, y, SW - 120, h, r=26)
    text(c, titulo.upper(), 96, y + 56, BODY, 26, LIME, True, spacing=4)
    text(c, sub, SW - 96, y + 56, BODY, 24, MUTED, align='r')
    c.set_source_rgba(1, 1, 1, 0.08); c.rectangle(96, y + 84, SW - 192, 2); c.fill()
    yy = y + 112
    for letra, t, emb in opciones:
        c.arc(96 + 22, yy + 22, 22, 0, 2*math.pi); c.set_source_rgb(*LIME); c.fill()
        text(c, letra, 96 + 22, yy + 31, DISPLAY, 26, CARBON, align='c')
        text(c, t, 96 + 62, yy + 32, DISPLAY7, 34, WHITE, True)
        x = 96 + 62
        for e in emb:
            x += chip(x, yy + 50, e, hi=(e in ("Sin costo", "Sujeta a evaluación"))) + 10
        yy += 98
    return y + h


y = 676
y = block(y, "Particulares", "desde 1 unidad", [
    ("A", "Retirás por fábrica", ["A granel", "Caja de cartón", "Cajón de madera"]),
    ("B", "Lo llevamos al transporte que elijas", ["Sin costo", "Caja de cartón"]),
]) + 22
y = block(y, "Mayoristas", "desde 4 por código", [
    ("A", "Retirás por fábrica", ["A granel", "Caja de cartón", "Cajón de madera"]),
    ("B", "Lo llevamos al transporte que elijas", ["Sin costo", "Caja de cartón"]),
    ("C", "Tu transporte retira por fábrica", ["Caja de cartón", "Cajón de madera"]),
    ("D", "Entrega a domicilio con camión", ["Sujeta a evaluación", "Se confirma después de cotizar"]),
]) + 44

notas = ["Retiros por fábrica en Córdoba o Buenos Aires.",
         "El flete del transporte lo paga el cliente.",
         "El embalaje tiene costo adicional.",
         "Lo coordinamos por WhatsApp después de cotizar."]
for n in notas:
    c.arc(72, y - 9, 5, 0, 2*math.pi); c.set_source_rgb(*LIME); c.fill()
    text(c, n, 90, y, BODY, 25, MUTED)
    y += 34

surf.write_to_png(f'{OUT}/formas-de-envio-historia.png')
print('ok', y)
