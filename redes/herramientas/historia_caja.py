import os, sys, math
sys.path.insert(0, '/home/claude/scripts')
from lib import *
from PIL import Image, ImageEnhance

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
text(c, "EMBALAJE", 138, 430, BODY, 28, LIME, True, spacing=5)


def ital(t, x, y, size, col):
    c.select_font_face("Barlow Semi Condensed ExtraBold", cairo.FONT_SLANT_ITALIC, cairo.FONT_WEIGHT_NORMAL)
    c.set_font_size(size); c.set_source_rgb(*col); c.move_to(x, y); c.show_text(t)


ital("CAJA DE", 60, 535, 100, (0.96, 0.97, 0.95))
ital("CARTÓN", 60, 635, 100, LIME)

# foto
PX, PY, PW, PH = 60, 680, 540, 964
im = Image.open('/home/claude/cajon/caja-limpia.png').convert('RGB').crop((140, 110, 900, 1467)).resize((PW, PH), Image.LANCZOS)
im = ImageEnhance.Contrast(im).enhance(1.06); im = ImageEnhance.Color(im).enhance(1.05); im = ImageEnhance.Sharpness(im).enhance(1.15)
im.save('/home/claude/cajon/panel-caja.png')
c.save(); rrect(c, PX, PY, PW, PH, 26); c.clip()
c.set_source_surface(cairo.ImageSurface.create_from_png('/home/claude/cajon/panel-caja.png'), PX, PY); c.paint()
c.restore()

# columna derecha
x = PX + PW + 30; w = SW - 60 - x
items = [("box", "Bien cerrada", ["y encintada, para", "viajar protegida"]),
         ("fragil", "Con avisos", ["de frágil y", "de este lado arriba"]),
         ("truck", "Ideal para", ["envíos por", "transporte"])]
y = PY
ih = 250


def ic_box(cx, cy):
    c.new_path(); c.set_source_rgb(*LIME); c.set_line_width(7); c.set_line_join(cairo.LINE_JOIN_ROUND)
    s = 32
    c.move_to(cx, cy - s); c.line_to(cx + s, cy - s/2); c.line_to(cx + s, cy + s*0.6); c.line_to(cx, cy + s*1.1)
    c.line_to(cx - s, cy + s*0.6); c.line_to(cx - s, cy - s/2); c.close_path(); c.stroke()
    c.move_to(cx - s, cy - s/2); c.line_to(cx, cy); c.line_to(cx + s, cy - s/2); c.move_to(cx, cy); c.line_to(cx, cy + s*1.1); c.stroke()


def ic_fragil(cx, cy):
    c.new_path(); c.set_source_rgb(*LIME); c.set_line_width(7); c.set_line_cap(cairo.LINE_CAP_ROUND)
    c.move_to(cx - 22, cy - 34); c.line_to(cx + 22, cy - 34); c.line_to(cx + 18, cy - 8)
    c.curve_to(cx + 14, cy + 6, cx - 14, cy + 6, cx - 18, cy - 8); c.close_path(); c.stroke()
    c.move_to(cx, cy + 2); c.line_to(cx, cy + 30); c.move_to(cx - 16, cy + 32); c.line_to(cx + 16, cy + 32); c.stroke()


def ic_truck(cx, cy):
    c.new_path(); c.set_source_rgb(*LIME)
    rrect(c, cx - 42, cy - 26, 52, 40, 5); c.fill()
    c.move_to(cx + 14, cy - 14); c.line_to(cx + 32, cy - 14); c.line_to(cx + 44, cy); c.line_to(cx + 44, cy + 14); c.line_to(cx + 14, cy + 14); c.close_path(); c.fill()
    for wx in (-26, 30):
        c.arc(cx + wx, cy + 20, 10, 0, 2*math.pi); c.set_source_rgb(*CARBON); c.fill_preserve()
        c.set_source_rgb(*LIME); c.set_line_width(5); c.stroke()


ics = {"box": ic_box, "fragil": ic_fragil, "truck": ic_truck}
for k, t, d in items:
    card(c, x, y, w, ih, r=24)
    c.arc(x + 70, y + 72, 46, 0, 2*math.pi); c.set_source_rgba(*LIME, 0.12); c.fill()
    ics[k](x + 70, y + 72)
    text(c, t, x + 28, y + 160, DISPLAY7, 36, WHITE, True)
    for j, l in enumerate(d):
        text(c, l, x + 28, y + 196 + j*30, BODY, 25, MUTED)
    y += ih + 20

# nota final debajo de la columna
text(c, "Costo adicional.", x + 4, y + 24, BODY6, 26, LIME)
text(c, "Se confirma al cotizar.", x + 4, y + 58, BODY, 25, MUTED)

surf.write_to_png(f'{OUT}/caja-carton-historia.png')
print('ok', y)
