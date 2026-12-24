import os, sys, math
sys.path.insert(0, '/home/claude/scripts')
from lib import *
OUT = '/home/claude/out/destacados-v3'
DW, DH = 1080, 1920
CX, CY, R = DW/2, DH/2, 330
s, c = new(DW, DH)
c.arc(CX, CY, R, 0, 2*math.pi); c.set_source_rgb(*LIME); c.fill()
# globo de diálogo
w, h = 400, 300
x, y = CX - w/2, CY - h/2 - 35
c.set_source_rgb(*CARBON)
rrect(c, x, y, w, h, 70); c.fill()
c.move_to(x + 90, y + h - 10); c.line_to(x + 60, y + h + 85); c.line_to(x + 190, y + h - 10); c.close_path(); c.fill()
# signo de pregunta
font(c, DISPLAY, 250)
ext = c.text_extents("?")
c.set_source_rgb(*LIME)
c.move_to(CX - ext[2]/2 - ext[0], y + h/2 - ext[3]/2 - ext[1]); c.show_text("?")
s.write_to_png(f'{OUT}/4-preguntas.png')
print('ok')
