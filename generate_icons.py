"""
generate_icons.py
Draws the PhishGuard shield icon at 16x16, 48x48, and 128x128 px
using only Pillow — no external assets required.
"""

import math
import os
from PIL import Image, ImageDraw, ImageFilter

OUTPUT_DIR = os.path.join(os.path.dirname(__file__), "extension", "public", "icons")
os.makedirs(OUTPUT_DIR, exist_ok=True)

SIZES = [16, 48, 128]

BG_COLOR       = (15,  15,  19,  255)   # #0f0f13
SHIELD_DARK    = (22,  27,  58,  255)   # dark navy
SHIELD_MID     = (30,  40,  80,  255)   # lighter navy
SHIELD_LIGHT   = (45,  58, 110,  255)   # highlight edge
CHECK_COLOR    = (34, 197,  94,  255)   # #22c55e
GLOW_COLOR     = (34, 197,  94,  80)    # translucent green glow


def draw_shield(draw: ImageDraw.ImageDraw, cx: float, cy: float, r: float) -> list:
    """Return shield polygon points centred at (cx,cy) with radius r."""
    # Shield = rounded top + pointed bottom
    pts = []
    # Top-left arc
    for a in range(180, 270, 6):
        rad = math.radians(a)
        pts.append((cx - r * 0.55 + r * 0.45 * math.cos(rad),
                    cy - r * 0.60 + r * 0.40 * math.sin(rad)))
    # Top-right arc
    for a in range(270, 360, 6):
        rad = math.radians(a)
        pts.append((cx + r * 0.55 - r * 0.45 + r * 0.45 * math.cos(rad),
                    cy - r * 0.60 + r * 0.40 * math.sin(rad)))
    # Right side going down
    pts.append((cx + r * 0.55, cy - r * 0.20))
    pts.append((cx + r * 0.55, cy + r * 0.10))
    # Bottom point
    pts.append((cx,             cy + r * 0.70))
    # Left side going up
    pts.append((cx - r * 0.55, cy + r * 0.10))
    pts.append((cx - r * 0.55, cy - r * 0.20))
    return pts


def render_icon(size: int) -> Image.Image:
    SCALE = 4  # supersample for anti-aliasing
    S = size * SCALE
    cx, cy = S / 2, S / 2
    r = S * 0.44

    img = Image.new("RGBA", (S, S), BG_COLOR)
    draw = ImageDraw.Draw(img)

    # ── Glow (blurred green ellipse behind shield) ────────────────────────
    glow_layer = Image.new("RGBA", (S, S), (0, 0, 0, 0))
    gd = ImageDraw.Draw(glow_layer)
    gw = r * 1.1
    gh = r * 1.2
    gd.ellipse([cx - gw, cy - gh * 0.5, cx + gw, cy + gh * 0.7],
               fill=GLOW_COLOR)
    glow_layer = glow_layer.filter(ImageFilter.GaussianBlur(radius=S * 0.12))
    img = Image.alpha_composite(img, glow_layer)
    draw = ImageDraw.Draw(img)

    # ── Shield body ───────────────────────────────────────────────────────
    pts = draw_shield(draw, cx, cy, r)
    draw.polygon(pts, fill=SHIELD_DARK)

    # Right half lighter (3D effect)
    right_pts = [(cx, cy - r * 0.60)] + \
                [(x, y) for x, y in pts if x >= cx] + \
                [(cx, cy + r * 0.70)]
    draw.polygon(right_pts, fill=SHIELD_MID)

    # Top centre ridge
    ridge_w = S * 0.015
    draw.polygon([
        (cx - ridge_w, cy - r * 0.60),
        (cx + ridge_w, cy - r * 0.60),
        (cx,           cy + r * 0.70),
    ], fill=SHIELD_LIGHT)

    # ── Checkmark ─────────────────────────────────────────────────────────
    lw = max(2, int(r * 0.16))   # stroke width
    x0 = cx - r * 0.30
    y0 = cy + r * 0.08
    xm = cx - r * 0.02
    ym = cy + r * 0.38
    x1 = cx + r * 0.34
    y1 = cy - r * 0.18

    # Glow pass (thicker, translucent)
    glow_lw = lw + max(2, int(r * 0.10))
    draw.line([(x0, y0), (xm, ym)], fill=(34, 197, 94, 100), width=glow_lw)
    draw.line([(xm, ym), (x1, y1)], fill=(34, 197, 94, 100), width=glow_lw)

    # Main checkmark
    draw.line([(x0, y0), (xm, ym)], fill=CHECK_COLOR, width=lw)
    draw.line([(xm, ym), (x1, y1)], fill=CHECK_COLOR, width=lw)

    # ── Downsample (LANCZOS for quality) ──────────────────────────────────
    img = img.resize((size, size), Image.LANCZOS)
    return img


for sz in SIZES:
    icon = render_icon(sz)
    path = os.path.join(OUTPUT_DIR, f"icon{sz}.png")
    icon.save(path, "PNG")
    print(f"  [+] Saved icon{sz}.png  ({sz}x{sz}px)")

print("\n[✓] All icons generated successfully!")
