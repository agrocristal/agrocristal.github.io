import cairocffi as cairo, math

W, H = 1080, 1350
CARBON = (0x0c/255, 0x10/255, 0x0b/255)
CARBON2 = (0x15/255, 0x1b/255, 0x13/255)
CARBON3 = (0x1e/255, 0x26/255, 0x1b/255)
LIME = (0x86/255, 0xd5/255, 0x08/255)
LIME2 = (0xa5/255, 0xee/255, 0x2c/255)
WHITE = (1, 1, 1)
MUTED = (0xa9/255, 0xb5/255, 0xa4/255)
LINE = (0x2c/255, 0x36/255, 0x29/255)

DISPLAY = "Barlow Semi Condensed ExtraBold"
DISPLAY7 = "Barlow Semi Condensed"
BODY = "Barlow"
BODY6 = "Barlow SemiBold"

LOGO = cairo.ImageSurface.create_from_png('/home/claude/ref/logo-c-alpha.png')
ICONO = cairo.ImageSurface.create_from_png('/home/claude/ref/icono-alpha.png')


def new(w=W, h=H):
    s = cairo.ImageSurface(cairo.FORMAT_ARGB32, w, h)
    c = cairo.Context(s)
    c.set_source_rgb(*CARBON); c.paint()
    return s, c


def font(c, fam, size, bold=False):
    c.select_font_face(fam, cairo.FONT_SLANT_NORMAL,
                       cairo.FONT_WEIGHT_BOLD if bold else cairo.FONT_WEIGHT_NORMAL)
    c.set_font_size(size)


def tw(c, t):
    return c.text_extents(t)[4]


def text(c, t, x, y, fam, size, col, bold=False, align='l', spacing=0):
    font(c, fam, size, bold)
    if spacing:
        widths = [tw(c, ch) for ch in t]
        total = sum(widths) + spacing * (len(t) - 1)
    else:
        total = tw(c, t)
    if align == 'c': x -= total / 2
    elif align == 'r': x -= total
    c.set_source_rgb(*col)
    if spacing:
        for ch, w in zip(t, widths):
            c.move_to(x, y); c.show_text(ch); x += w + spacing
    else:
        c.move_to(x, y); c.show_text(t)
    return total


def wrap(c, t, maxw, fam, size, bold=False):
    font(c, fam, size, bold)
    words, lines, cur = t.split(), [], ''
    for w in words:
        test = (cur + ' ' + w).strip()
        if tw(c, test) <= maxw: cur = test
        else:
            lines.append(cur); cur = w
    if cur: lines.append(cur)
    return lines


def para(c, t, x, y, maxw, fam, size, col, lh=1.3, bold=False, align='l'):
    lines = wrap(c, t, maxw, fam, size, bold)
    for i, l in enumerate(lines):
        text(c, l, x, y + i * size * lh, fam, size, col, bold, align)
    return y + len(lines) * size * lh


def rrect(c, x, y, w, h, r):
    c.new_sub_path()
    c.arc(x + w - r, y + r, r, -math.pi/2, 0)
    c.arc(x + w - r, y + h - r, r, 0, math.pi/2)
    c.arc(x + r, y + h - r, r, math.pi/2, math.pi)
    c.arc(x + r, y + r, r, math.pi, 3*math.pi/2)
    c.close_path()


def image(c, surf, x, y, w):
    sc = w / surf.get_width()
    c.save(); c.translate(x, y); c.scale(sc, sc)
    c.set_source_surface(surf, 0, 0)
    c.get_source().set_filter(cairo.FILTER_BEST)
    c.paint(); c.restore()
    return surf.get_height() * sc


def glow(c):
    # soft lime glow top right, drawn as radial gradient
    g = cairo.RadialGradient(W*0.92, H*0.06, 0, W*0.92, H*0.06, 620)
    g.add_color_stop_rgba(0, *LIME, 0.16)
    g.add_color_stop_rgba(1, *LIME, 0)
    c.set_source(g); c.paint()
    # subtle diagonal stripes like the glass mark
    c.save()
    c.set_source_rgba(1, 1, 1, 0.025)
    for i, wd in [(0, 120), (170, 40)]:
        c.move_to(W*0.62 + i, H); c.line_to(W*0.62 + i + wd, H)
        c.line_to(W + 160 + i + wd, H*0.55); c.line_to(W + 160 + i, H*0.55); c.close_path(); c.fill()
    c.restore()


def frame(c, num, eyebrow, title_lines, title_size=118):
    glow(c)
    image(c, LOGO, 72, 70, 330)
    text(c, f"{num:02d}", W - 72, 112, DISPLAY, 34, LINE, align='r')
    y = 300
    text(c, eyebrow.upper(), 72, y, BODY, 30, LIME, bold=True, spacing=4.5)
    y += 26
    for l in title_lines:
        y += title_size * 0.98
        text(c, l.upper(), 68, y, DISPLAY, title_size, WHITE)
    # footer
    c.set_source_rgb(*LIME)
    c.rectangle(0, H - 104, W, 104); c.fill()
    text(c, "Cristales para maquinaria agrícola y vial  ·  Cotizá por WhatsApp",
         W/2, H - 42, BODY, 31, CARBON, bold=True, align='c')
    return y


def card(c, x, y, w, h, fill=CARBON2, stroke=LINE, r=22, lw=2):
    rrect(c, x, y, w, h, r)
    c.set_source_rgb(*fill); c.fill_preserve()
    c.set_line_width(lw); c.set_source_rgb(*stroke); c.stroke()


def badge(c, n, cx, cy, r=34):
    c.arc(cx, cy, r, 0, 2*math.pi); c.set_source_rgb(*LIME); c.fill()
    text(c, str(n), cx, cy + r*0.42, DISPLAY, r*1.25, CARBON, align='c')


def glass(c, x, y, w, h, body=CARBON, s1=(0.9, 0.9, 0.9), s2=(0.58, 0.6, 0.57)):
    """The AGROCRISTAL glass mark (trapezoid with two diagonal stripes)."""
    ins = w * 0.12
    c.save()
    c.move_to(x + ins, y); c.line_to(x + w - ins, y); c.line_to(x + w, y + h); c.line_to(x, y + h); c.close_path()
    c.set_source_rgb(*body); c.fill()
    c.set_source_rgb(*s1)
    c.move_to(x + w*0.36, y + h*0.1); c.line_to(x + w*0.60, y + h*0.1)
    c.line_to(x + w*0.36, y + h*0.9); c.line_to(x + w*0.10, y + h*0.9); c.close_path(); c.fill()
    c.set_source_rgb(*s2)
    c.move_to(x + w*0.66, y + h*0.1); c.line_to(x + w*0.76, y + h*0.1)
    c.line_to(x + w*0.51, y + h*0.9); c.line_to(x + w*0.41, y + h*0.9); c.close_path(); c.fill()
    c.restore()
