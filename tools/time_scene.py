# Make a time-of-day version of the shop picture (sunset, night ...) from Cherry's edited picture.
# 1. Crop and scale it to the shop picture size, and line it up with the day picture.
# 2. The edit has lock icons painted in: put the day picture's locked items back there,
#    recoloured to the light of the new picture, so they blend in.
# Use: python3 tools/time_scene.py edited.png assets/images/shop-sunset.webp
import sys, json, numpy as np, cv2
from PIL import Image

src, dst = sys.argv[1], sys.argv[2]
day = np.asarray(Image.open('assets/images/shop.webp').convert('RGB')).astype(np.float32)
H, W = day.shape[:2]
im = Image.open(src).convert('RGB')
a = np.asarray(im).astype(int)
# crop off the dark frame around the picture
# (a night picture is dark everywhere, so the frame can also be given by hand: left top right bottom)
if len(sys.argv) > 3:
    box = tuple(int(v) for v in sys.argv[3].split(','))
else:
    light = a.sum(2) >= 200
    rows = np.where(light.mean(1) > 0.5)[0]; cols = np.where(light.mean(0) > 0.5)[0]
    box = (cols.min(), rows.min(), cols.max() + 1, rows.max() + 1)
print('crop', box)
im = im.crop(box).resize((W, H), Image.LANCZOS)
new = np.asarray(im).astype(np.float32)

# line up with the day picture: find the best small shift (compare edges, so the colour change does not matter)
edges = lambda x: cv2.Canny(cv2.cvtColor(x.astype(np.uint8), cv2.COLOR_RGB2GRAY), 60, 140).astype(np.float32)
ed, en = cv2.GaussianBlur(edges(day), (0, 0), 2), cv2.GaussianBlur(edges(new), (0, 0), 2)
best = (0, 0, -1)
for dx in range(-8, 9):
    for dy in range(-8, 9):
        sh = np.roll(np.roll(en, dy, 0), dx, 1)
        score = (sh[40:-40, 40:-40] * ed[40:-40, 40:-40]).sum()
        if score > best[2]: best = (dx, dy, score)
dx, dy = best[:2]
new = cv2.warpAffine(new, np.float32([[1, 0, dx], [0, 1, dy]]), (W, H), borderMode=cv2.BORDER_REFLECT)
print('shift', dx, dy)

# put back the locked items without locks, recoloured to match
shop = json.load(open('assets/data/shop.json'))
spots = {h['id']: h['rect'] for h in shop['hotspots']}
locked = ['siumaiMenu', 'jar-iced', 'jar-eggroll', 'jar-fish', 'jar-flower',
          'bottle-sprite', 'bottle-cola', 'bottle-fanta', 'bottle-chrysanthemum']
out = new.copy()
for k in locked:
    x, y, w, h = spots[k]
    d, n = day[y:y + h, x:x + w], new[y:y + h, x:x + w]
    # match the colour of the day pixels to the new light (per colour channel)
    fixed = (d - d.mean((0, 1))) / (d.std((0, 1)) + 1e-3) * n.std((0, 1)) + n.mean((0, 1))
    m = np.zeros((H, W), np.float32); m[y + 3:y + h - 3, x + 3:x + w - 3] = 1
    m = cv2.GaussianBlur(m, (0, 0), 3)[..., None]
    full = out.copy(); full[y:y + h, x:x + w] = fixed
    out = out * (1 - m) + full * m
Image.fromarray(np.clip(out, 0, 255).astype(np.uint8)).save(dst, quality=92, method=6)
print('saved', dst)
