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
    return c.text_extents(t)[4]


ital("CAJÓN DE MADERA", 60, 535, 100, (0.96, 0.97, 0.95))
ital("A MEDIDA", 60, 635, 100, LIME)

# fotos (ya limpias), mejoradas levemente
PW, PH, PY = 470, 720, 680
fotos = [('/home/claude/cajon/abierto.png', (130, 10, 960, 1280), "POR DENTRO"),
         ('/home/claude/cajon/cerrado.png', (100, 270, 930, 1540), "LISTO PARA DESPACHAR")]
for i, (f, box, lab) in enumerate(fotos):
    im = Image.open(f).convert('RGB').crop(box).resize((PW, PH), Image.LANCZOS)
    im = ImageEnhance.Contrast(im).enhance(1.06)
    im = ImageEnhance.Color(im).enhance(1.05)
    im = ImageEnhance.Sharpness(im).enhance(1.15)
    p = f'/home/claude/cajon/panel{i}.png'; im.save(p)
    x = 60 + i*(PW + 20)
    c.save(); rrect(c, x, PY, PW, PH, 26); c.clip()
    c.set_source_surface(cairo.ImageSurface.create_from_png(p), x, PY); c.paint()
    gg = cairo.LinearGradient(0, PY + PH - 160, 0, PY + PH)
    gg.add_color_stop_rgba(0, 0, 0, 0, 0); gg.add_color_stop_rgba(1, 0, 0, 0, 0.6)
    c.set_source(gg); c.rectangle(x, PY + PH - 160, PW, 160); c.fill()
    c.restore()
    font(c, BODY, 22, True)
    lw = sum(tw(c, ch) for ch in lab) + 2.5*(len(lab) - 1) + 40
    rrect(c, x + 20, PY + PH - 72, lw, 50, 25); c.set_source_rgb(*LIME); c.fill()
    text(c, lab, x + 40, PY + PH - 39, BODY, 22, CARBON, True, spacing=2.5)

# características
y = PY + PH + 60
items = ["Estructura de madera reforzada, hecha a medida",
         "Cristales separados y protegidos con cartón",
         "Zunchos y film para el traslado"]
for t in items:
    cx, cy = 60 + 24, y - 12
    c.arc(cx, cy, 22, 0, 2*math.pi); c.set_source_rgb(*LIME); c.fill()
    c.new_path(); c.set_source_rgb(*CARBON); c.set_line_width(5.5); c.set_line_cap(cairo.LINE_CAP_ROUND); c.set_line_join(cairo.LINE_JOIN_ROUND)
    c.move_to(cx - 10, cy + 1); c.line_to(cx - 3, cy + 8); c.line_to(cx + 11, cy - 7); c.stroke()
    text(c, t, 60 + 66, y, DISPLAY7, 38, WHITE, True)
    y += 70
text(c, "El embalaje tiene costo adicional y se confirma al cotizar.", 60, y + 10, BODY, 27, MUTED)

surf.write_to_png(f'{OUT}/cajon-madera-historia.png')
print('ok', y)
