import cv2, numpy as np
im = cv2.imread('/mnt/user-data/uploads/96f9816f-image.jpg')
hsv = cv2.cvtColor(im, cv2.COLOR_BGR2HSV)
H, S, V = [hsv[..., i].astype(np.int16) for i in range(3)]
mask = np.zeros(im.shape[:2], np.uint8)
def R(x0, y0, x1, y1, cond):
    mask[y0:y1, x0:x1] |= cond[y0:y1, x0:x1].astype(np.uint8) * 255
teal = (H > 70) & (H < 105) & (S > 35)
R(185, 360, 225, 440, teal)            # texto verde chico
R(175, 600, 230, 770, teal)            # logo
dark = V < 85
R(171, 525, 200, 760, dark)            # letras de arriba
R(171, 755, 212, 945, dark)            # letras grandes
R(198, 860, 222, 950, V < 120)         # bajada chica
# letras grises tenues del texto chico (más oscuras que su entorno)
v8 = V.astype(np.uint8); bg = cv2.GaussianBlur(v8, (0, 0), 5).astype(np.int16)
R(171, 520, 222, 950, (bg - V) > 18)
# marcador rosa/rojo sobre las tapas
Bc, Gc, Rc = [im[..., i].astype(np.int16) for i in range(3)]
pink = ((H < 10) | (H > 150)) & (S > 15) & (V > 110)
R(180, 180, 800, 460, pink)
mask = cv2.dilate(mask, np.ones((5, 5), np.uint8), 2)
out = cv2.inpaint(im, mask, 7, cv2.INPAINT_TELEA)
cv2.imwrite('/home/claude/cajon/caja-limpia.png', out)
cv2.imwrite('/home/claude/cajon/caja-mask.png', mask)
print('ok')
