import cv2, numpy as np, math, sys, os
sys.path.insert(0, '/home/claude/scripts')
from lib import *
import cairocffi as cairo
from PIL import Image, ImageEnhance, ImageFilter

SRC = '/mnt/user-data/uploads/620736ef-image.jpg'
OX, OY = 150, 200  # crop offset used for the cutout

# ---------- 1. limpiar textos de otra empresa (nombre, web, teléfonos, patente)
im = cv2.imread(SRC)
hsv = cv2.cvtColor(im, cv2.COLOR_BGR2HSV)
mask = np.zeros(im.shape[:2], np.uint8)
rects = [(245, 458, 462, 520), (278, 520, 428, 572), (975, 668, 1046, 772),
         (1192, 692, 1352, 732), (1255, 812, 1340, 840)]
for x0, y0, x1, y1 in rects:
    mask[y0:y1, x0:x1] = (hsv[y0:y1, x0:x1, 2] < 120).astype(np.uint8) * 255
mask = cv2.dilate(mask, np.ones((5, 5), np.uint8), 2)
clean = cv2.inpaint(im, mask, 7, cv2.INPAINT_TELEA)
clean = cv2.cvtColor(clean, cv2.COLOR_BGR2RGB)
crop = Image.fromarray(clean).crop((OX, OY, 1920, 1000))

# ---------- 2. mejorar imagen (sin agregar nada)
crop = ImageEnhance.Contrast(crop).enhance(1.10)
crop = ImageEnhance.Color(crop).enhance(1.02)
_r, _g, _b = crop.split()
crop = Image.merge('RGB', (_r.point(lambda v: min(255, int(v*1.04))), _g, _b.point(lambda v: int(v*0.95))))
crop = crop.filter(ImageFilter.UnsharpMask(radius=2, percent=70, threshold=3))

# ---------- 3. recorte (máscara del modelo isnet)
a = np.array(Image.open('/home/claude/grua/cut-isnet-general-use.png'))[:, :, 3].astype(np.float32) / 255
a = np.clip((a - 0.35) / 0.3, 0, 1)            # bordes más definidos
a[:, :18] = 0                                   # sacar restos de la otra grúa
a = cv2.GaussianBlur(a, (3, 3), 0)
rgba = np.dstack([np.array(crop), (a * 255).astype(np.uint8)])
cut = Image.fromarray(rgba, 'RGBA')
bbox = cut.getbbox(); cut = cut.crop(bbox)
bx, by = bbox[0], bbox[1]

# ---------- 4. lienzo
s, c = new()
# fondo: foto real de obra (Pexels 38520038), desenfocada como profundidad de campo
BGH = 900
bgim = Image.open('/home/claude/fondos/obra-pexels-38520038.png')
scb = BGH / bgim.height
bgim = bgim.resize((int(bgim.width * scb), BGH), Image.LANCZOS)
offx = int((bgim.width - W) * 1.0)
bgim = bgim.crop((offx, 0, offx + W, BGH))
bgim = bgim.filter(ImageFilter.GaussianBlur(1.8))
bgim = ImageEnhance.Brightness(bgim).enhance(0.86)
bgim = ImageEnhance.Contrast(bgim).enhance(1.05)
bgim.convert('RGBA').save('/home/claude/grua/bg.png')
c.set_source_surface(cairo.ImageSurface.create_from_png('/home/claude/grua/bg.png'), 0, 0); c.paint()
# viñeta superior suave para que lea el sello
g = cairo.LinearGradient(0, 0, 0, 260)
g.add_color_stop_rgba(0, *CARBON, 0.45); g.add_color_stop_rgba(1, *CARBON, 0)
c.set_source(g); c.rectangle(0, 0, W, 260); c.fill()
ground = 772
# máquina
MW = 1050
sc = MW / cut.width
mh = cut.height * sc
mx = (W - MW) / 2 + 8
my = ground + 2 - mh
# sombra de contacto
# sombra suave general
c.save(); c.translate(W/2 + 10, ground - 4); c.scale(1, 0.09)
g = cairo.RadialGradient(0, 0, 0, 0, 0, 560)
g.add_color_stop_rgba(0, 0, 0, 0, 0.55); g.add_color_stop_rgba(0.75, 0, 0, 0, 0.25); g.add_color_stop_rgba(1, 0, 0, 0, 0)
c.set_source(g); c.arc(0, 0, 560, 0, 2*math.pi); c.fill(); c.restore()
cut.resize((MW, int(round(mh))), Image.LANCZOS).save('/home/claude/grua/cut-final.png')
_al = np.array(Image.open('/home/claude/grua/cut-final.png'))[:, :, 3]
_hh = _al.shape[0]
_band = np.zeros_like(_al); _band[_hh-70:] = _al[_hh-70:]
_sh = np.zeros((_hh + 60, _al.shape[1] + 120), np.uint8)
_sh[40:40+_hh, 60:60+_al.shape[1]] = _band
_sh = cv2.dilate(_sh, np.ones((9, 45), np.uint8))
_sh = cv2.GaussianBlur(_sh, (0, 0), 14)
_rgba = np.zeros(_sh.shape + (4,), np.uint8); _rgba[:, :, 3] = (_sh * 0.8).astype(np.uint8)
Image.fromarray(_rgba, 'RGBA').save('/home/claude/grua/shadow.png')
c.set_source_surface(cairo.ImageSurface.create_from_png('/home/claude/grua/shadow.png'), mx - 60, my - 40 + 18); c.paint()
msurf = cairo.ImageSurface.create_from_png('/home/claude/grua/cut-final.png')
c.set_source_surface(msurf, mx, my); c.paint()

# fundido de la foto hacia el bloque inferior
g = cairo.LinearGradient(0, 700, 0, 900)
g.add_color_stop_rgba(0, *CARBON, 0); g.add_color_stop_rgba(0.55, *CARBON, 0.8); g.add_color_stop_rgba(1, *CARBON, 1)
c.set_source(g); c.rectangle(0, 700, W, H - 700); c.fill()
# líneas diagonales sutiles en el bloque inferior
c.save(); c.set_source_rgba(1, 1, 1, 0.025); c.set_line_width(1.5)
for k in range(-8, 30):
    c.move_to(k*70, H); c.line_to(k*70 + 400, 880)
c.stroke(); c.restore()

def P(x, y):  # coords de la foto original -> lienzo
    return mx + (x - OX - bx) * sc, my + (y - OY - by) * sc

# parabrisas del conductor marcado
ws = [P(1086, 497), P(1440, 500), P(1474, 656), P(1100, 660)]
c.move_to(*ws[0]); [c.line_to(*p) for p in ws[1:]]; c.close_path()
c.set_source_rgba(*LIME, 0.22); c.fill_preserve()
c.set_source_rgb(*LIME); c.set_line_width(4); c.set_dash([12, 8]); c.stroke(); c.set_dash([])
anchor = P(1300, 498)
c.arc(*anchor, 8, 0, 2*math.pi); c.set_source_rgb(*LIME); c.fill()

# etiqueta
lx, ly, lw_, lh = 640, 196, 360, 92
c.set_source_rgb(*LIME); c.set_line_width(3)
c.move_to(*anchor); c.line_to(anchor[0], ly + lh); c.stroke()
rrect(c, lx, ly, lw_, lh, 16); c.set_source_rgb(*LIME); c.fill()
text(c, "PARABRISAS CONDUCTOR", lx + 22, ly + 34, BODY, 21, CARBON, True, spacing=2.6)
text(c, "60715", lx + 20, ly + 78, DISPLAY, 44, CARBON)

# sello
rrect(c, 56, 56, 442, 100, 24); c.set_source_rgba(*CARBON2, 0.92); c.fill()
rrect(c, 56, 56, 442, 100, 24); c.set_source_rgba(1, 1, 1, 0.08); c.set_line_width(2); c.stroke()
image(c, LOGO, 72, 72, 330)

# ---------- 5. bloque inferior
y = 832
c.set_source_rgb(*LIME); c.rectangle(72, y - 10, 56, 4); c.fill()
text(c, "GRÚAS · MAQUINARIA VIAL", 148, y + 2, BODY, 26, LIME, True, spacing=6)

def ital(t, x, y, size, col):
    c.select_font_face("Barlow Semi Condensed ExtraBold", cairo.FONT_SLANT_ITALIC, cairo.FONT_WEIGHT_NORMAL)
    c.set_font_size(size); c.set_source_rgb(*col); c.move_to(x, y); c.show_text(t)

ital("PARABRISAS PARA", 72, 950, 104, (0.96, 0.97, 0.95))
ital("LIEBHERR KR", 72, 1052, 104, LIME)

x = 72; yy = 1092; ph = 56
for t, hi in [("CÓDIGO 60715", True), ("Fabricación nacional", False), ("Envíos a todo el país", False)]:
    fam, fs = (BODY, 24) if hi else (DISPLAY7, 25)
    font(c, fam, fs, True)
    wv = (sum(tw(c, ch) for ch in t) + 2.5*(len(t)-1) if hi else tw(c, t)) + 44
    rrect(c, x, yy, wv, ph, ph/2)
    c.set_source_rgba(*LIME, 0.06) if hi else c.set_source_rgba(1, 1, 1, 0.03); c.fill_preserve()
    c.set_line_width(2); c.set_source_rgb(*LIME) if hi else c.set_source_rgba(1, 1, 1, 0.22); c.stroke()
    text(c, t, x + 22, yy + ph/2 + 9, fam, fs, LIME if hi else WHITE, True, spacing=2.5 if hi else 0)
    x += wv + 16

c.set_source_rgba(1, 1, 1, 0.12); c.rectangle(72, 1184, W - 144, 2); c.fill()
text(c, "Consultá disponibilidad y precio", 72, 1262, BODY, 25, MUTED)
bx0, by0, bw, bh = 607, 1214, 401, 76
rrect(c, bx0, by0, bw, bh, bh/2); c.set_source_rgb(*LIME); c.fill()
# ícono de chat
cx, cy = bx0 + 54, by0 + bh/2
c.set_source_rgb(*CARBON); c.set_line_width(3.2)
c.arc(cx, cy, 12, math.radians(130), math.radians(110)); c.stroke()
c.move_to(cx - 8, cy + 9); c.line_to(cx - 13, cy + 15); c.line_to(cx - 4, cy + 12); c.stroke()
text(c, "Cotizá por WhatsApp", bx0 + 86, by0 + bh/2 + 10, DISPLAY7, 31, CARBON, True)

os.makedirs('/home/claude/out/productos', exist_ok=True)
s.write_to_png('/home/claude/out/productos/liebherr-kr-60715.png')
Image.open('/home/claude/out/productos/liebherr-kr-60715.png').convert('RGB').save('/home/claude/out/productos/liebherr-kr-60715.jpg', quality=93)
print('ok')
