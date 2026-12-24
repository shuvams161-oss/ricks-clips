"""contact_sheet.py - small contact sheet (~800 px wide) with one frame every N seconds.

  python contact_sheet.py <video.mp4> <out.png> [interval_s] [width_px] [cols]
"""
import sys
import cv2
import numpy as np

video, out = sys.argv[1], sys.argv[2]
interval = float(sys.argv[3]) if len(sys.argv) > 3 else 0.5
width = int(sys.argv[4]) if len(sys.argv) > 4 else 800
cols = int(sys.argv[5]) if len(sys.argv) > 5 else 4

cap = cv2.VideoCapture(video)
fps = cap.get(cv2.CAP_PROP_FPS) or 30.0
frames = []
while True:
    ok, fr = cap.read()
    if not ok:
        break
    frames.append(fr)
cap.release()
if not frames:
    sys.exit("no frames read from " + video)

n = max(1, int(round(len(frames) / fps / interval)))
if n * interval < len(frames) / fps - 1e-6 and round(n * interval * fps) < len(frames):
    n += 1
h, w = frames[0].shape[:2]
tw = width // cols
th = int(round(tw * h / w))
rows = (n + cols - 1) // cols
sheet = np.zeros((rows * th, cols * tw, 3), np.uint8)
for i in range(n):
    idx = min(len(frames) - 1, int(round(i * interval * fps)))
    tile = cv2.resize(frames[idx], (tw, th), interpolation=cv2.INTER_AREA)
    t = idx / fps
    label = f"{t:.1f}s f{idx}"
    cv2.putText(tile, label, (6, 20), cv2.FONT_HERSHEY_SIMPLEX, 0.5, (0, 0, 0), 3, cv2.LINE_AA)
    cv2.putText(tile, label, (6, 20), cv2.FONT_HERSHEY_SIMPLEX, 0.5, (255, 255, 255), 1, cv2.LINE_AA)
    r, c = divmod(i, cols)
    sheet[r * th:(r + 1) * th, c * tw:(c + 1) * tw] = tile
cv2.imwrite(out, sheet)
print(f"{out}: {n} frames, {sheet.shape[1]}x{sheet.shape[0]} px, video {len(frames)} frames @ {fps:g} fps, source {w}x{h}")
