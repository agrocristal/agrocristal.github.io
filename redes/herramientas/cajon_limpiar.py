import cv2, numpy as np

def clean(src, dst, teal_rects, dark_rects, dark_thr=95, radius=9, rel_rects=(), s_min=45, dil=3, cool_rects=(), full_rects=()):
    im = cv2.imread(src)
    hsv = cv2.cvtColor(im, cv2.COLOR_BGR2HSV)
    mask = np.zeros(im.shape[:2], np.uint8)
    for x0, y0, x1, y1 in teal_rects:   # logo verde azulado
        h, s, v = [hsv[y0:y1, x0:x1, i] for i in range(3)]
        m = ((h > 70) & (h < 105) & (s > s_min)).astype(np.uint8) * 255
        mask[y0:y1, x0:x1] |= m
    for x0, y0, x1, y1 in dark_rects:   # letras oscuras / marcador
        v = hsv[y0:y1, x0:x1, 2]
        mask[y0:y1, x0:x1] |= (v < dark_thr).astype(np.uint8) * 255
    for x0, y0, x1, y1 in full_rects:
        mask[y0:y1, x0:x1] = 255
    for x0, y0, x1, y1 in cool_rects:   # restos verdosos (más verde que rojo)
        b, g_, r = [im[y0:y1, x0:x1, i].astype(np.int16) for i in range(3)]
        mask[y0:y1, x0:x1] |= ((g_ - r) > 4).astype(np.uint8) * 255
    for x0, y0, x1, y1 in rel_rects:    # trazos más oscuros que su entorno (marcador bajo el film)
        v = hsv[y0:y1, x0:x1, 2].astype(np.int16)
        bg = cv2.GaussianBlur(v.astype(np.uint8), (0, 0), 6).astype(np.int16)
        mask[y0:y1, x0:x1] |= ((bg - v) > 26).astype(np.uint8) * 255
    mask = cv2.dilate(mask, np.ones((5, 5), np.uint8), dil)
    out = cv2.inpaint(im, mask, radius, cv2.INPAINT_TELEA)
    cv2.imwrite(dst, out)
    cv2.imwrite(dst.replace('.png', '-mask.png'), mask)

# foto 2: cajón abierto
clean('/mnt/user-data/uploads/c081876b-image.jpg', '/home/claude/cajon/abierto.png',
      teal_rects=[(320, 800, 430, 940), (200, 640, 280, 680)],
      dark_rects=[(205, 640, 270, 675), (215, 765, 300, 835), (268, 322, 305, 352)],
      cool_rects=[(185, 630, 265, 685), (262, 318, 315, 358)])
# foto 3: cajón cerrado con film
clean('/mnt/user-data/uploads/9512aa69-image.jpg', '/home/claude/cajon/cerrado-a.png',
      teal_rects=[], dark_rects=[], rel_rects=[(350, 420, 428, 472)], dil=1, radius=3)
clean('/home/claude/cajon/cerrado-a.png', '/home/claude/cajon/cerrado.png',
      teal_rects=[(325, 900, 425, 1020)], dark_rects=[(250, 860, 310, 905)], dark_thr=110, s_min=28, dil=2, radius=7, cool_rects=[(335, 925, 405, 985)], full_rects=[(788, 346, 872, 382), (836, 398, 925, 448), (792, 430, 842, 458)])
print('ok')
