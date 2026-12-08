# Cut a drawing out of its plain paper background (makes the background see-through).
# Use: python3 cutout.py in.png out.webp height [tolerance]
# (a smaller tolerance keeps light parts of the drawing, like the middle of a bamboo stick)
import sys, cv2, numpy as np
from PIL import Image

src, dst, height = sys.argv[1], sys.argv[2], int(sys.argv[3])
tol = int(sys.argv[4]) if len(sys.argv) > 4 else 9
T = (tol, max(2, tol * 2 // 3), tol)
im = np.array(Image.open(src).convert('RGB'))
h, w = im.shape[:2]
lab = cv2.cvtColor(im, cv2.COLOR_RGB2LAB)
# flood the background from every edge, stopping at colours that are clearly different
mask = np.zeros((h + 2, w + 2), np.uint8)
flags = 4 | (255 << 8) | cv2.FLOODFILL_MASK_ONLY | cv2.FLOODFILL_FIXED_RANGE
# start only from edge pixels that look like the paper (a drawing can touch the edge, like a stick)
paper = np.median(np.concatenate([lab[:6, :6].reshape(-1, 3), lab[-6:, -6:].reshape(-1, 3)]), 0)
def seed(x, y):
    if mask[y + 1, x + 1] == 0 and np.abs(lab[y, x].astype(int) - paper).max() <= tol + 3:
        cv2.floodFill(lab, mask, (x, y), 0, T, T, flags)
for x in range(0, w, 8):
    for y in (0, h - 1): seed(x, y)
for y in range(0, h, 8):
    for x in (0, w - 1): seed(x, y)
fg = (mask[1:-1, 1:-1] == 0).astype(np.uint8)
# keep only the main drawing (drops thin lines and specks left at the edges)
opened = cv2.morphologyEx(fg, cv2.MORPH_OPEN, np.ones((7, 7), np.uint8))
n, lab_, st, _ = cv2.connectedComponentsWithStats(opened)
keep = (lab_ == 1 + np.argmax(st[1:, 4])).astype(np.uint8)
keep = cv2.dilate(keep, np.ones((7, 7), np.uint8)) & fg
alpha = cv2.GaussianBlur(keep.astype(np.float32) * 255, (0, 0), 1)
out = Image.fromarray(np.dstack([im, alpha.astype(np.uint8)]), 'RGBA')
out = out.crop(out.getbbox())
out = out.resize((int(out.width * height / out.height), height), Image.LANCZOS)
out.save(dst, quality=92, method=6)
print(dst, out.size)
