import os, sys, math
sys.path.insert(0, '/home/claude/scripts')
from lib import *
OUT = '/home/claude/out/destacados-v3'
DW, DH = 1080, 1920
CX, CY, R = DW/2, DH/2, 330
s, c = new(DW, DH)
c.arc(CX, CY, R, 0, 2*math.pi); c.set_source_rgb(*LIME); c.fill()
k = 1.0
ox, oy = CX - 215, CY - 150   # esquina sup. izq. de la caja de carga
c.set_source_rgb(*CARBON)
# caja de carga
rrect(c, ox, oy, 300, 230, 18); c.fill()
# cabina
c.move_to(ox + 312, oy + 50); c.line_to(ox + 410, oy + 50); c.line_to(ox + 480, oy + 140)
c.line_to(ox + 480, oy + 230); c.line_to(ox + 312, oy + 230); c.close_path(); c.fill()
# chasis
rrect(c, ox - 6, oy + 214, 492, 40, 10); c.fill()
# ventana de la cabina (cristal, con el reflejo de la marca)
c.set_source_rgb(*LIME)
c.move_to(ox + 334, oy + 70); c.line_to(ox + 398, oy + 70); c.line_to(ox + 450, oy + 136); c.line_to(ox + 334, oy + 136); c.close_path(); c.fill()
c.set_source_rgb(*CARBON)
c.move_to(ox + 372, oy + 76); c.line_to(ox + 392, oy + 76); c.line_to(ox + 366, oy + 130); c.line_to(ox + 346, oy + 130); c.close_path(); c.fill()
# cajón de madera dibujado en la caja de carga
c.set_source_rgb(*LIME); c.set_line_width(16); c.set_line_join(cairo.LINE_JOIN_ROUND)
bx, by, bw, bh = ox + 70, oy + 45, 160, 140
c.rectangle(bx, by, bw, bh); c.stroke()
c.move_to(bx, by + bh/3); c.line_to(bx + bw, by + bh/3); c.move_to(bx, by + 2*bh/3); c.line_to(bx + bw, by + 2*bh/3); c.stroke()
c.move_to(bx + 8, by + bh - 8); c.line_to(bx + bw - 8, by + 8); c.stroke()
# ruedas
for wx in (80, 240, 400):
    cx, cy = ox + wx, oy + 262
    c.arc(cx, cy, 62, 0, 2*math.pi); c.set_source_rgb(*LIME); c.fill()
    c.arc(cx, cy, 52, 0, 2*math.pi); c.set_source_rgb(*CARBON); c.fill()
    c.arc(cx, cy, 22, 0, 2*math.pi); c.set_source_rgb(*LIME); c.fill()
# líneas de velocidad
c.set_source_rgb(*CARBON); c.set_line_width(16); c.set_line_cap(cairo.LINE_CAP_ROUND)
for yy, ln in [(oy + 40, 45), (oy + 110, 70), (oy + 180, 40)]:
    c.move_to(ox - 30, yy); c.line_to(ox - 30 - ln, yy); c.stroke()
s.write_to_png(f'{OUT}/3-envios.png')
print('ok')
