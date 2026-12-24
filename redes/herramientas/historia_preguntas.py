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
text(c, "LO QUE MÁS NOS CONSULTAN", 138, 430, BODY, 28, LIME, True, spacing=5)


def ital(t, x, y, size, col):
    c.select_font_face("Barlow Semi Condensed ExtraBold", cairo.FONT_SLANT_ITALIC, cairo.FONT_WEIGHT_NORMAL)
    c.set_font_size(size); c.set_source_rgb(*col); c.move_to(x, y); c.show_text(t)


ital("PREGUNTAS", 60, 535, 100, (0.96, 0.97, 0.95))
ital("FRECUENTES", 60, 635, 100, LIME)

faqs = [
    ("¿Tienen stock?", "Algunos códigos sí y el resto se fabrica a pedido. Disponibilidad y tiempos se confirman al cotizar."),
    ("¿Venden por unidad?", "Sí. Particulares desde 1 unidad. Mayoristas desde 4 unidades por código."),
    ("¿Cómo se paga?", "Particulares: transferencia. Mayoristas: transferencia o eCheq."),
    ("¿Y si no sé el código?", "Mandanos una foto del cristal o de la máquina por WhatsApp y lo buscamos."),
]
y = 690
tx = 60 + 110
maxw = SW - 60 - tx - 30
for q, a in faqs:
    lines = wrap(c, a, maxw, BODY, 29)
    h = 52 + 44 + len(lines)*38 + 36
    card(c, 60, y, SW - 120, h, r=24)
    cx, cy = 60 + 56, y + 70
    c.arc(cx, cy, 30, 0, 2*math.pi); c.set_source_rgb(*LIME); c.fill()
    text(c, "?", cx, cy + 15, DISPLAY, 42, CARBON, align='c')
    text(c, q, tx, y + 84, DISPLAY7, 44, WHITE, True)
    for k, l in enumerate(lines):
        text(c, l, tx, y + 130 + k*38, BODY, 29, MUTED)
    y += h + 24

text(c, "¿Otra duda? Escribinos por WhatsApp: respondemos en el día.", SW/2, y + 40, BODY6, 27, LIME, align='c')
surf.write_to_png(f'{OUT}/preguntas-historia.png')
print('ok', y + 30)
