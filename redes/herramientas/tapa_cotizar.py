import os, sys, math
sys.path.insert(0, '/home/claude/scripts')
from lib import *
OUT = '/home/claude/out/destacados-v3'
DW, DH = 1080, 1920
CX, CY, R = DW/2, DH/2, 330
s, c = new(DW, DH)
c.arc(CX, CY, R, 0, 2*math.pi); c.set_source_rgb(*LIME); c.fill()
c.translate(CX, CY); c.scale(1.17, 1.17); c.translate(-CX + 8, -CY)
# hoja de presupuesto con esquina doblada
w, h, fold = 290, 370, 80
x, y = CX - w/2 - 30, CY - h/2 - 10
c.set_source_rgb(*CARBON)
c.move_to(x + 18, y); c.line_to(x + w - fold, y); c.line_to(x + w, y + fold); c.line_to(x + w, y + h - 18)
c.arc(x + w - 18, y + h - 18, 18, 0, math.pi/2); c.line_to(x + 18, y + h)
c.arc(x + 18, y + h - 18, 18, math.pi/2, math.pi); c.line_to(x, y + 18)
c.arc(x + 18, y + 18, 18, math.pi, 3*math.pi/2); c.close_path(); c.fill()
# esquina doblada
c.set_source_rgb(*LIME)
c.move_to(x + w - fold + 10, y + 12); c.line_to(x + w - fold + 10, y + fold - 10); c.line_to(x + w - 12, y + fold - 10); c.close_path(); c.fill()
# 3 renglones = 3 pasos
c.set_line_cap(cairo.LINE_CAP_ROUND); c.set_line_width(26)
for i, ln in enumerate([150, 190, 120]):
    yy = y + 140 + i*70
    c.arc(x + 58, yy, 14, 0, 2*math.pi); c.set_source_rgb(*LIME); c.fill()
    c.move_to(x + 96, yy); c.line_to(x + 96 + ln * (w - 130) / 190, yy); c.stroke()
# insignia con tilde
bx, by, br = x + w + 5, y + h - 25, 92
c.arc(bx, by, br + 14, 0, 2*math.pi); c.set_source_rgb(*LIME); c.fill()
c.arc(bx, by, br, 0, 2*math.pi); c.set_source_rgb(*CARBON); c.fill()
c.set_source_rgb(*LIME); c.set_line_width(26); c.set_line_join(cairo.LINE_JOIN_ROUND)
c.move_to(bx - 42, by + 2); c.line_to(bx - 10, by + 34); c.line_to(bx + 44, by - 30); c.stroke()
s.write_to_png(f'{OUT}/2-como-cotizar.png')
print('ok')
