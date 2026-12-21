# Generates the invitation corner artwork in public/ornaments. Run: python scripts/ornaments.py
import math, os
OUT = os.path.join(os.path.dirname(__file__), "..", "public", "ornaments")

def leaf(x, y, length, angle, fill, vein):
    a = math.radians(angle); ex, ey = x + length * math.cos(a), y + length * math.sin(a)
    nx, ny = -math.sin(a) * length * 0.32, math.cos(a) * length * 0.32
    mx, my = (x + ex) / 2, (y + ey) / 2
    return (f'<path d="M{x:.1f} {y:.1f} Q{mx+nx:.1f} {my+ny:.1f} {ex:.1f} {ey:.1f} Q{mx-nx:.1f} {my-ny:.1f} {x:.1f} {y:.1f}Z" fill="{fill}"/>'
            f'<path d="M{x:.1f} {y:.1f} L{ex:.1f} {ey:.1f}" stroke="{vein}" stroke-width="0.8" opacity=".55"/>')

def rose(cx, cy, r, base, mid, dark):
    parts = [f'<circle cx="{cx}" cy="{cy}" r="{r}" fill="{base}"/>']
    for i, k in enumerate((0.82, 0.62, 0.42)):
        rr = r * k; start = i * 70
        a1, a2 = math.radians(start), math.radians(start + 250)
        x1, y1 = cx + rr * math.cos(a1), cy + rr * math.sin(a1)
        x2, y2 = cx + rr * math.cos(a2), cy + rr * math.sin(a2)
        parts.append(f'<path d="M{x1:.1f} {y1:.1f} A{rr:.1f} {rr:.1f} 0 1 1 {x2:.1f} {y2:.1f}" fill="none" stroke="{mid if i < 2 else dark}" stroke-width="{max(1.2, r*0.12):.1f}" stroke-linecap="round"/>')
    parts.append(f'<circle cx="{cx}" cy="{cy}" r="{r*0.18:.1f}" fill="{dark}"/>')
    return "".join(parts)

def bud(cx, cy, r, fill):
    return f'<ellipse cx="{cx}" cy="{cy}" rx="{r*0.7:.1f}" ry="{r:.1f}" fill="{fill}" transform="rotate(-35 {cx} {cy})"/>'

FOREST, EMERALD, SAGE = "#1f4d3a", "#2f6b5a", "#5f8f78"
BURG, BURG_MID, BURG_DARK = "#6e2438", "#8e3a50", "#4a1626"
BLUSH, BLUSH_MID, BLUSH_DARK = "#e2b4b6", "#d89a9e", "#b8737a"
CHAMP = "#c5a46d"

def floral():
    g = []
    # Foliage sweeping along the top and left edges.
    for x, y, l, a, f in [(10, 18, 92, -8, FOREST), (20, 30, 80, 12, EMERALD), (60, 14, 70, -4, SAGE), (95, 22, 62, 6, FOREST),
                          (18, 10, 92, 98, FOREST), (30, 22, 78, 76, EMERALD), (14, 60, 70, 92, SAGE), (22, 96, 60, 84, FOREST),
                          (40, 40, 58, 40, EMERALD), (120, 16, 46, 2, EMERALD), (16, 124, 44, 88, EMERALD)]:
        g.append(leaf(x, y, l, a, f, "#dfe9e3"))
    g.append(f'<path d="M6 6 C60 20 120 14 186 8 M6 6 C20 60 14 120 8 186" fill="none" stroke="{CHAMP}" stroke-width="1.2" opacity=".8"/>')
    g.append(rose(42, 42, 22, BURG, BURG_MID, BURG_DARK))
    g.append(rose(84, 30, 15, BLUSH, BLUSH_MID, BLUSH_DARK))
    g.append(rose(30, 86, 15, BLUSH, BLUSH_MID, BLUSH_DARK))
    g.append(rose(74, 70, 11, BURG_MID, BURG, BURG_DARK))
    for cx, cy, r, f in [(118, 30, 6, BLUSH_MID), (30, 120, 6, BLUSH_MID), (104, 52, 5, BURG), (52, 104, 5, BURG), (140, 20, 4, BLUSH), (20, 142, 4, BLUSH)]:
        g.append(bud(cx, cy, r, f))
    for cx, cy in [(100, 12), (12, 100), (62, 58), (130, 40), (40, 130)]:
        g.append(f'<circle cx="{cx}" cy="{cy}" r="2.2" fill="{CHAMP}"/>')
    return g

def georgian(line, accent):
    g = [f'<g fill="none" stroke="{line}" stroke-width="2.2" stroke-linecap="square">',
         # Stepped corner band, as in carved stone and embroidered borders.
         '<path d="M6 120 V6 H120"/><path d="M16 110 V16 H110"/>',
         '<path d="M26 60 V26 H60"/></g>']
    # Eight-point star in the corner.
    cx = cy = 42; pts = []
    for i in range(16):
        r = 13 if i % 2 == 0 else 6; a = math.radians(i * 22.5 - 90)
        pts.append(f"{cx + r*math.cos(a):.1f},{cy + r*math.sin(a):.1f}")
    g.append(f'<polygon points="{" ".join(pts)}" fill="{accent}"/>')
    g.append(f'<circle cx="{cx}" cy="{cy}" r="3" fill="{line}"/>')
    # Small diamonds running along the bands.
    for d in range(70, 118, 16):
        g.append(f'<path d="M{d} 11 l4 -4 4 4 -4 4z M11 {d} l4 -4 4 4 -4 4z" fill="{line}"/>')
    return g

def write(name, body, turn=0):
    inner = "".join(body)
    if turn:
        inner = f'<g transform="rotate({turn} 100 100)">{inner}</g>'
    svg = f'<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 200 200">{inner}</svg>\n'
    open(os.path.join(OUT, name), "w", encoding="utf-8").write(svg)

os.makedirs(OUT, exist_ok=True)
write("floral-tl.svg", floral()); write("floral-br.svg", floral(), turn=180)
# One file per corner: CSS can't rotate a single background layer.
for corner, turn in [("tl", 0), ("tr", 90), ("br", 180), ("bl", 270)]:
    write(f"georgian-{corner}.svg", georgian("#c5a46d", "#123c35"), turn)
    write(f"georgian-dark-{corner}.svg", georgian("#c5a46d", "#d9bd8a"), turn)
print("ok")
