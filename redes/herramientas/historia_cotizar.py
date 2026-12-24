import os, sys, math
sys.path.insert(0, '/home/claude/scripts')
from lib import *

OUT = '/home/claude/out/historias'
os.makedirs(OUT, exist_ok=True)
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
text(c, "ASÍ DE SIMPLE", 138, 430, BODY, 28, LIME, True, spacing=5)


def ital(t, x, y, size, col):
    c.select_font_face("Barlow Semi Condensed ExtraBold", cairo.FONT_SLANT_ITALIC, cairo.FONT_WEIGHT_NORMAL)
    c.set_font_size(size); c.set_source_rgb(*col); c.move_to(x, y); c.show_text(t)


ital("COTIZÁ EN", 60, 540, 118, (0.96, 0.97, 0.95))
ital("3 PASOS", 60, 650, 118, LIME)


def ic_search(cx, cy):
    c.new_path(); c.set_source_rgb(*LIME); c.set_line_width(13); c.set_line_cap(cairo.LINE_CAP_ROUND)
    c.arc(cx - 8, cy - 8, 30, 0, 2*math.pi); c.stroke()
    c.move_to(cx + 15, cy + 15); c.line_to(cx + 38, cy + 38); c.stroke()


def ic_add(cx, cy):
    c.set_source_rgb(*LIME); c.set_line_width(11); c.set_line_join(cairo.LINE_JOIN_ROUND); c.set_line_cap(cairo.LINE_CAP_ROUND)
    rrect(c, cx - 34, cy - 40, 68, 84, 10); c.stroke()
    c.move_to(cx, cy - 18); c.line_to(cx, cy + 22); c.move_to(cx - 20, cy + 2); c.line_to(cx + 20, cy + 2); c.stroke()


def ic_chat(cx, cy):
    c.new_path(); c.set_source_rgb(*LIME); c.set_line_width(11); c.set_line_join(cairo.LINE_JOIN_ROUND)
    c.arc(cx, cy - 4, 36, math.radians(125), math.radians(105)); c.stroke()
    c.move_to(cx - 22, cy + 25); c.line_to(cx - 36, cy + 42); c.line_to(cx - 10, cy + 34); c.stroke()
    for k in (-1, 0, 1):
        c.arc(cx + k*15, cy - 4, 5.5, 0, 2*math.pi); c.fill()


steps = [
    ("Buscá tu cristal", ["En el catálogo, por marca,", "modelo o código."], ic_search),
    ("Agregalo a tu cotización", ["Elegí si sos particular", "o mayorista."], ic_add),
    ("Envianos la consulta", ["Por WhatsApp. Respondemos", "y cotizamos en el día."], ic_chat),
]
y = 720
ch = 220
for i, (t, d, ic) in enumerate(steps):
    card(c, 60, y, SW - 120, ch, r=26)
    badge(c, i + 1, 60 + 78, y + ch/2, r=40)
    text(c, t, 60 + 150, y + 92, DISPLAY7, 50, WHITE, True)
    for k, l in enumerate(d):
        text(c, l, 60 + 150, y + 142 + k*36, BODY, 30, MUTED)
    ic(SW - 60 - 82, y + ch/2)
    if i < 2:
        c.set_source_rgb(*LIME); c.set_line_width(4); c.set_dash([8, 8])
        c.move_to(60 + 78, y + ch/2 + 48); c.line_to(60 + 78, y + ch + 24 + ch/2 - 48); c.stroke(); c.set_dash([])
    y += ch + 24

c.new_path()
# tip foto
y += 6
rrect(c, 60, y, SW - 120, 150, 26); c.set_source_rgb(*LIME); c.fill()
# cámara
cx, cy = 60 + 82, y + 75
rrect(c, cx - 42, cy - 28, 84, 60, 12); c.set_source_rgb(*CARBON); c.fill()
c.move_to(cx - 16, cy - 27); c.line_to(cx - 10, cy - 40); c.line_to(cx + 10, cy - 40); c.line_to(cx + 16, cy - 27); c.close_path(); c.fill()
c.arc(cx, cy + 2, 18, 0, 2*math.pi); c.set_source_rgb(*LIME); c.fill()
c.arc(cx, cy + 2, 10, 0, 2*math.pi); c.set_source_rgb(*CARBON); c.fill()
text(c, "¿No sabés el código?", 60 + 150, y + 66, DISPLAY7, 46, CARBON, True)
text(c, "Mandanos una foto y lo buscamos.", 60 + 150, y + 112, BODY, 30, CARBON, True)

surf.write_to_png(f'{OUT}/como-cotizar-historia.png')
print('ok', y + 150)
