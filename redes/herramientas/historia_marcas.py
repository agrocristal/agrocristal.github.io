import os, sys, json, math
sys.path.insert(0, '/home/claude/scripts')
from lib import *
from PIL import Image

REPO = '/home/claude/agrocristal.github.io/docs'
OUT = '/home/claude/out/historias'
os.makedirs(OUT, exist_ok=True)
SW, SH = 1080, 1920

s = open(f'{REPO}/data/catalogo.js').read()
cat = json.loads(s[s.index('{'):s.rindex('}') + 1])
marcas = sorted(cat['marcas'], key=lambda m: m['orden'])
N = len(marcas)

surf, c = new(SW, SH)
# brillo lima arriba
g = cairo.RadialGradient(SW*0.85, 120, 0, SW*0.85, 120, 700)
g.add_color_stop_rgba(0, *LIME, 0.16); g.add_color_stop_rgba(1, *LIME, 0)
c.set_source(g); c.paint()
c.save(); c.set_source_rgba(1, 1, 1, 0.025); c.set_line_width(1.5)
for k in range(-12, 40):
    c.move_to(k*70, SH); c.line_to(k*70 + 900, SH - 1500)
c.stroke(); c.restore()

# sello
rrect(c, 60, 250, 442, 100, 24); c.set_source_rgba(*CARBON2, 0.95); c.fill()
rrect(c, 60, 250, 442, 100, 24); c.set_source_rgba(1, 1, 1, 0.08); c.set_line_width(2); c.stroke()
image(c, LOGO, 76, 266, 330)

# títulos
c.set_source_rgb(*LIME); c.rectangle(64, 418, 56, 4); c.fill()
text(c, "CRISTALES COMPATIBLES CON", 138, 430, BODY, 28, LIME, True, spacing=5)


def ital(t, x, y, size, col):
    c.select_font_face("Barlow Semi Condensed ExtraBold", cairo.FONT_SLANT_ITALIC, cairo.FONT_WEIGHT_NORMAL)
    c.set_font_size(size); c.set_source_rgb(*col); c.move_to(x, y); c.show_text(t)


ital(f"{N} MARCAS", 60, 545, 128, LIME)

# grilla de tarjetas
cols, gap, mx = 3, 16, 60
cw = (SW - 2*mx - gap*(cols - 1)) / cols
top, bottom = 590, 1610
rows = math.ceil(N / cols)
ch = (bottom - top - gap*(rows - 1)) / rows
boxes = []
for i in range(N):
    r, k = divmod(i, cols)
    x = mx + k*(cw + gap); y = top + r*(ch + gap)
    rrect(c, x, y, cw, ch, 18); c.set_source_rgb(1, 1, 1); c.fill()
    boxes.append((x, y))

# pie
text(c, "Cristales compatibles · No somos concesionarios oficiales de las marcas.",
     SW/2, 1660, BODY, 24, MUTED, align='c')

base = '/home/claude/grua/historia-base.png'
surf.write_to_png(base)
im = Image.open(base).convert('RGBA')

pad_x, pad_y = 26, 16
for (x, y), m in zip(boxes, marcas):
    lg = Image.open(f"{REPO}/{m['logo']}").convert('RGBA')
    bb = lg.getbbox()
    if bb: lg = lg.crop(bb)
    bw, bh = cw - 2*pad_x, ch - 2*pad_y
    sc = min(bw / lg.width, bh / lg.height)
    lg = lg.resize((max(1, int(lg.width*sc)), max(1, int(lg.height*sc))), Image.LANCZOS)
    px = int(x + (cw - lg.width)/2); py = int(y + (ch - lg.height)/2)
    im.alpha_composite(lg, (px, py))

im.convert('RGB').save(f'{OUT}/marcas-historia.png')
print('ok', N, round(cw), round(ch))
