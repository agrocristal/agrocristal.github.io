import os, sys, math
sys.path.insert(0, '/home/claude/scripts')
from lib import *

OUT = '/home/claude/out/destacados-v3'
os.makedirs(OUT, exist_ok=True)
DW, DH = 1080, 1920
CX, CY, R = DW/2, DH/2, 330


def base():
    s, c = new(DW, DH)
    c.arc(CX, CY, R, 0, 2*math.pi); c.set_source_rgb(*LIME); c.fill()
    return s, c


def tractor(c, ox, oy, k=1.0):
    """Tractor de perfil mirando a la derecha; (ox, oy) = apoyo de la rueda trasera."""
    def P(x, y): return ox + x*k, oy + y*k
    c.set_source_rgb(*CARBON)
    # cabina
    c.move_to(*P(-95, -200)); c.line_to(*P(-80, -480)); c.line_to(*P(95, -480)); c.line_to(*P(125, -200)); c.close_path(); c.fill()
    rrect(c, *P(-110, -510), 250*k, 38*k, 12*k); c.fill()
    # capot y chasis
    c.move_to(*P(120, -235)); c.line_to(*P(330, -215)); c.line_to(*P(340, -120)); c.line_to(*P(110, -120)); c.close_path(); c.fill()
    rrect(c, *P(-60, -200), 400*k, 90*k, 14*k); c.fill()
    rrect(c, *P(235, -330), 20*k, 110*k, 7*k); c.fill()
    # cristal de la cabina, con el reflejo de la marca
    c.set_source_rgb(*LIME)
    c.move_to(*P(-62, -260)); c.line_to(*P(-52, -452)); c.line_to(*P(72, -452)); c.line_to(*P(98, -260)); c.close_path(); c.fill()
    c.set_source_rgb(*CARBON)
    c.move_to(*P(-5, -440)); c.line_to(*P(32, -440)); c.line_to(*P(-8, -275)); c.line_to(*P(-45, -275)); c.close_path(); c.fill()
    c.move_to(*P(46, -440)); c.line_to(*P(60, -440)); c.line_to(*P(20, -275)); c.line_to(*P(6, -275)); c.close_path(); c.fill()
    # ruedas
    for wx, wr in [(-20, 138), (285, 88)]:
        cx, cy = P(wx, -wr)
        c.arc(cx, cy, (wr + 8)*k, 0, 2*math.pi); c.set_source_rgb(*LIME); c.fill()
        c.arc(cx, cy, wr*k, 0, 2*math.pi); c.set_source_rgb(*CARBON); c.fill()
        c.arc(cx, cy, wr*0.6*k, 0, 2*math.pi); c.set_source_rgb(*LIME); c.fill()
        c.arc(cx, cy, wr*0.34*k, 0, 2*math.pi); c.set_source_rgb(*CARBON); c.fill()


s, c = base()
tractor(c, CX - 120, CY + 215, 0.86)
s.write_to_png(f'{OUT}/1-marcas.png')
print('ok')
