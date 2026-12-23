import os, sys, math
sys.path.insert(0, os.path.dirname(__file__))
from lib import *
import posts
import cairocffi as cairo

OUT = '/home/claude/out/destacados-v2'
os.makedirs(OUT, exist_ok=True)
DW, DH = 1080, 1920
CX, CY, R = DW/2, DH/2, 330


def base():
    s, c = new(DW, DH)
    c.arc(CX, CY, R, 0, 2*math.pi); c.set_source_rgb(*LIME); c.fill()
    return s, c


def ic_catalogo(c):
    sz, g = 120, 26
    for i in range(2):
        for j in range(2):
            x = CX - sz - g/2 + i*(sz + g); y = CY - sz - g/2 + j*(sz + g)
            rrect(c, x, y, sz, sz, 24); c.set_source_rgb(*CARBON); c.fill()


def ic_cotizar(c):
    w, h = 330, 240
    x, y = CX - w/2, CY - h/2 - 20
    rrect(c, x, y, w, h, 60); c.set_source_rgb(*CARBON); c.fill()
    c.move_to(x + 70, y + h - 5); c.line_to(x + 50, y + h + 70); c.line_to(x + 150, y + h - 5); c.close_path(); c.fill()
    for k in (-1, 0, 1):
        c.arc(CX + k*80, y + h/2, 24, 0, 2*math.pi); c.set_source_rgb(*LIME); c.fill()


def ic_envios(c):
    posts.truck(c, CX - 210, CY - 120, 420, CARBON)
    # wheels drawn with col=CARBON inner -> redraw inner in lime
    for wx in (0.16, 0.48, 0.84):
        c.arc(CX - 210 + 420*wx, CY - 120 + 420*0.46, 420*0.06, 0, 2*math.pi); c.set_source_rgb(*LIME); c.fill()
        c.arc(CX - 210 + 420*wx, CY - 120 + 420*0.46, 420*0.03, 0, 2*math.pi); c.set_source_rgb(*CARBON); c.fill()


def ic_preguntas(c):
    font(c, DISPLAY, 440)
    ext = c.text_extents("?")
    c.set_source_rgb(*CARBON)
    c.move_to(CX - ext[2]/2 - ext[0], CY - ext[3]/2 - ext[1]); c.show_text("?")


def ic_entregas(c):
    w = 300; cx, cy = CX, CY - 10
    c.save(); c.set_line_width(40); c.set_source_rgb(*CARBON); c.set_line_join(cairo.LINE_JOIN_ROUND); c.set_line_cap(cairo.LINE_CAP_ROUND)
    c.move_to(cx, cy - w*0.5); c.line_to(cx + w*0.5, cy - w*0.25); c.line_to(cx + w*0.5, cy + w*0.3)
    c.line_to(cx, cy + w*0.55); c.line_to(cx - w*0.5, cy + w*0.3); c.line_to(cx - w*0.5, cy - w*0.25); c.close_path(); c.stroke()
    c.move_to(cx - w*0.5, cy - w*0.25); c.line_to(cx, cy); c.line_to(cx + w*0.5, cy - w*0.25); c.stroke()
    c.move_to(cx, cy); c.line_to(cx, cy + w*0.55); c.stroke()
    c.restore()


def ic_resenas(c):
    r1, r2 = 200, 82
    c.move_to(CX, CY - r1 - 10)
    for k in range(1, 10):
        ang = -math.pi/2 + k*math.pi/5
        r = r2 if k % 2 else r1
        c.line_to(CX + r*math.cos(ang), CY - 10 + r*math.sin(ang))
    c.close_path(); c.set_source_rgb(*CARBON); c.fill()


ITEMS = [("1-catalogo", ic_catalogo), ("2-como-cotizar", ic_cotizar), ("3-envios", ic_envios),
         ("4-entregas", ic_entregas), ("5-preguntas", ic_preguntas), ("6-resenas", ic_resenas)]

for name, fn in ITEMS:
    s, c = base(); fn(c); s.write_to_png(f'{OUT}/{name}.png')
print('ok')
