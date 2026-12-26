"""Builds fonts/MLG.ttf: a chunky rounded all-caps cartoon face (Latin + Cyrillic),
drawn as centre-line strokes and expanded to outlines. Standard library only."""
import math, struct, sys, os

W = 172            # stroke weight
H = 530            # skeleton cap height
SX = 560           # skeleton width of 1.0
SIDE = 26          # side bearing

def A(cx, cy, rx, ry, a0, a1, n=None):
    n = n or max(5, int(abs(a1 - a0) / 15))
    return [(cx + rx * math.cos(math.radians(a0 + (a1 - a0) * i / n)), cy + ry * math.sin(math.radians(a0 + (a1 - a0) * i / n))) for i in range(n + 1)]
def O(cx, cy, rx, ry): return ('closed', A(cx, cy, rx, ry, 0, 360, 28)[:-1])

G = {}
def g(ch, *strokes): G[ch] = list(strokes)
# ---- digits
g('0', O(.36, .5, .36, .5))
g('1', [(.02, .76), (.28, 1), (.28, 0)])
g('2', A(.34, .69, .33, .31, 165, -28) + [(.02, 0), (.70, 0)])
g('3', A(.32, .75, .31, .25, 150, -90), A(.32, .26, .35, .26, 90, -150))
g('4', [(.52, 0), (.52, 1), (0, .30), (.74, .30)])
g('5', [(.62, 1), (.12, 1), (.07, .57)] , [(.07, .57)] + A(.32, .32, .35, .32, 118, -145))
g('6', O(.36, .31, .35, .31), [(.56, 1), (.30, .82), (.08, .50), (.01, .31)])
g('7', [(0, 1), (.64, 1), (.24, 0)])
g('8', O(.35, .76, .29, .24), O(.35, .26, .35, .26))
g('9', O(.36, .69, .35, .31), [(.16, 0), (.42, .18), (.64, .50), (.71, .69)])
# ---- latin
g('A', [(0, 0), (.40, 1), (.80, 0)], [(.16, .28), (.64, .28)])
g('B', [(0, 0), (0, 1)], [(0, 1), (.36, 1)] + A(.36, .765, .26, .235, 80, -90) + [(0, .53)], [(.36, .53)] + A(.40, .265, .29, .265, 80, -90) + [(0, 0)])
g('C', A(.42, .5, .42, .5, 48, 312))
g('D', [(0, 0), (0, 1)], [(0, 1), (.26, 1)] + A(.28, .5, .46, .5, 85, -85) + [(0, 0)])
g('E', [(.58, 1), (0, 1), (0, 0), (.58, 0)], [(0, .52), (.50, .52)])
g('F', [(.58, 1), (0, 1), (0, 0)], [(0, .50), (.50, .50)])
g('G', A(.42, .5, .42, .5, 48, 345), [(.83, .40), (.50, .40)])
g('H', [(0, 0), (0, 1)], [(.72, 0), (.72, 1)], [(0, .5), (.72, .5)])
g('I', [(0, 0), (0, 1)])
g('J', [(.52, 1), (.52, .30)] + A(.26, .28, .26, .28, 0, -160))
g('K', [(0, 0), (0, 1)], [(.64, 1), (.06, .47)], [(.24, .60), (.68, 0)])
g('L', [(0, 1), (0, 0), (.56, 0)])
g('M', [(0, 0), (0, 1), (.46, .34), (.92, 1), (.92, 0)])
g('N', [(0, 0), (0, 1), (.72, 0), (.72, 1)])
g('O', O(.44, .5, .44, .5))
g('P', [(0, 0), (0, 1)], [(0, 1), (.36, 1)] + A(.36, .70, .30, .30, 80, -90) + [(0, .40)])
g('Q', O(.44, .5, .44, .5), [(.56, .24), (.88, -.08)])
g('R', [(0, 0), (0, 1)], [(0, 1), (.36, 1)] + A(.36, .71, .29, .29, 80, -90) + [(0, .42)], [(.34, .42), (.66, 0)])
g('S', A(.34, .755, .32, .245, 35, 270) + A(.34, .26, .34, .26, 88, -150))
g('T', [(0, 1), (.76, 1)], [(.38, 1), (.38, 0)])
g('U', [(0, 1), (0, .34)] + A(.36, .34, .36, .34, 180, 360) + [(.72, 1)])
g('V', [(0, 1), (.40, 0), (.80, 1)])
g('W', [(0, 1), (.27, 0), (.56, .78), (.85, 0), (1.12, 1)])
g('X', [(0, 1), (.72, 0)], [(.72, 1), (0, 0)])
g('Y', [(0, 1), (.38, .48), (.76, 1)], [(.38, .48), (.38, 0)])
g('Z', [(0, 1), (.66, 1), (0, 0), (.68, 0)])
# ---- cyrillic
for a, b in zip('АВЕКМНОРСТХ', 'ABEKMHOPCTX'): G[a] = G[b]
g('Б', [(.58, 1), (0, 1), (0, 0)], [(0, .57), (.36, .57)] + A(.36, .285, .29, .285, 80, -90) + [(0, 0)])
g('Г', [(.56, 1), (0, 1), (0, 0)])
g('Д', [(.10, .02), (.26, 1), (.70, 1), (.70, .02)], [(0, -.16), (0, .02), (.86, .02), (.86, -.16)])
g('Ё', *(G['E'] + [[(.12, 1.38), (.12, 1.39)], [(.46, 1.38), (.46, 1.39)]]))
g('Ж', [(.56, 0), (.56, 1)], [(0, 1), (.42, .5), (0, 0)], [(1.12, 1), (.70, .5), (1.12, 0)], [(.42, .5), (.70, .5)])
g('З', *G['3'])
g('И', [(0, 1), (0, 0), (.72, 1), (.72, 0)])
g('Й', [(0, 1), (0, 0), (.72, 1), (.72, 0)], A(.36, 1.46, .20, .12, 190, 350))
g('Л', [(0, .02), (.10, .10), (.20, .45), (.24, 1), (.72, 1), (.72, 0)])
g('П', [(0, 0), (0, 1), (.70, 1), (.70, 0)])
g('У', [(0, 1), (.39, .38)], [(.76, 1), (.30, .10), (.06, .02)])
g('Ф', O(.50, .53, .50, .32), [(.50, 0), (.50, 1.04)])
g('Ц', [(0, 1), (0, .02), (.70, .02), (.70, 1)], [(.70, .02), (.88, .02), (.88, -.17)])
g('Ч', [(0, 1), (0, .66)] + A(.22, .66, .22, .22, 180, 270) + [(.64, .44)], [(.64, 1), (.64, 0)])
g('Ш', [(0, 1), (0, 0), (1.04, 0), (1.04, 1)], [(.52, 0), (.52, 1)])
g('Щ', [(0, 1), (0, .02), (1.04, .02), (1.04, 1)], [(.52, .02), (.52, 1)], [(1.04, .02), (1.22, .02), (1.22, -.17)])
g('Ъ', [(0, 1), (.24, 1), (.24, 0)], [(.24, .57), (.56, .57)] + A(.56, .285, .28, .285, 80, -90) + [(.24, 0)])
g('Ы', [(0, 1), (0, 0)], [(0, .57), (.28, .57)] + A(.28, .285, .27, .285, 80, -90) + [(0, 0)], [(.90, 1), (.90, 0)])
g('Ь', [(0, 1), (0, 0)], [(0, .57), (.34, .57)] + A(.34, .285, .29, .285, 80, -90) + [(0, 0)])
g('Э', A(.34, .5, .42, .5, 140, -140), [(.28, .5), (.74, .5)])
g('Ю', [(0, 0), (0, 1)], O(.72, .5, .38, .5), [(0, .5), (.34, .5)])
g('Я', [(.66, 0), (.66, 1)], [(.66, 1), (.30, 1)] + A(.30, .71, .29, .29, 100, 270) + [(.66, .42)], [(.34, .42), (0, 0)])
# ---- ukrainian
G['І'] = G['I']
g('Ї', [(.18, 0), (.18, 1)], [(0, 1.38), (0, 1.39)], [(.36, 1.38), (.36, 1.39)])
g('Є', A(.42, .5, .42, .5, 48, 312), [(.06, .5), (.52, .5)])
g('Ґ', [(.56, 1.24), (.56, 1), (0, 1), (0, 0)])
# ---- punctuation
g('.', [(0, 0), (0, .01)]); g(',', [(.06, .02), (0, -.18)]); g(':', [(0, .10), (0, .11)], [(0, .66), (0, .67)])
g('!', [(0, 1), (0, .40)], [(0, 0), (0, .01)]); g('?', A(.29, .72, .29, .28, 165, -60) + [(.29, .36)], [(.29, 0), (.29, .01)])
g('-', [(0, .46), (.36, .46)]); g('+', [(0, .5), (.60, .5)], [(.30, .20), (.30, .80)]); g('/', [(0, -.04), (.40, 1.04)])
g('%', O(.14, .80, .10, .15), O(.72, .20, .10, .15), [(.16, 0), (.70, 1)]); g('(', A(.42, .5, .42, .66, 130, 230)); g(')', A(-.12, .5, .42, .66, 50, -50))
g('×', [(.06, .24), (.54, .76)], [(.54, .24), (.06, .76)]); g("'", [(0, 1), (0, .80)]); g('—', [(0, .46), (.80, .46)]); g('•', [(0, .5), (0, .51)])
g('→', [(0, .5), (.74, .5)], [(.46, .82), (.78, .5), (.46, .18)])

def split(pts):
    """break at sharp corners so every piece offsets cleanly"""
    out, cur = [], [pts[0]]
    for i in range(1, len(pts)):
        if math.dist(pts[i], cur[-1]) < 1e-6: continue
        cur.append(pts[i])
        if i < len(pts) - 1:
            a, b, c = cur[-2], pts[i], pts[i + 1]
            u = math.atan2(b[1] - a[1], b[0] - a[0]); v = math.atan2(c[1] - b[1], c[0] - b[0])
            d = abs((v - u + math.pi) % (2 * math.pi) - math.pi)
            if d > math.radians(32): out.append(cur); cur = [b]
    out.append(cur); return [c for c in out if len(c) > 1]

def norms(p, closed):
    n = len(p); N = []
    for i in range(n):
        a = p[i - 1] if (i or closed) else p[i]; b = p[(i + 1) % n] if (i < n - 1 or closed) else p[i]
        dx, dy = b[0] - a[0], b[1] - a[1]; l = math.hypot(dx, dy) or 1; N.append((-dy / l, dx / l))
    return N

def area(c): return sum(c[i][0] * c[(i + 1) % len(c)][1] - c[(i + 1) % len(c)][0] * c[i][1] for i in range(len(c))) / 2

def outline(strokes):
    r = W / 2; C = []
    sc = lambda p: (p[0] * SX, p[1] * H)
    for s in strokes:
        if isinstance(s, tuple):
            p = [sc(q) for q in s[1]]; N = norms(p, True)
            o = [(q[0] + n[0] * r, q[1] + n[1] * r) for q, n in zip(p, N)]; i = [(q[0] - n[0] * r, q[1] - n[1] * r) for q, n in zip(p, N)]
            if abs(area(o)) < abs(area(i)): o, i = i, o
            if area(o) > 0: o = o[::-1]
            C.append(o)
            xs = [q[0] for q in p]; ys = [q[1] for q in p]
            if min(max(xs) - min(xs), max(ys) - min(ys)) > W + 12:
                if area(i) < 0: i = i[::-1]
                C.append(i)
            continue
        for part in split([tuple(q) for q in s]):
            p = [sc(q) for q in part]; N = norms(p, False)
            L = [(q[0] + n[0] * r, q[1] + n[1] * r) for q, n in zip(p, N)]; Rr = [(q[0] - n[0] * r, q[1] - n[1] * r) for q, n in zip(p, N)]
            def cap(c, n, k=9):
                a = math.atan2(n[1], n[0]); return [(c[0] + r * math.cos(a - math.pi * j / k), c[1] + r * math.sin(a - math.pi * j / k)) for j in range(1, k)]
            c = L + cap(p[-1], N[-1]) + Rr[::-1] + cap(p[0], (-N[0][0], -N[0][1]))
            if area(c) > 0: c = c[::-1]
            C.append(c)
    return C

def build(path):
    names, glyphs, adv, cmap = ['.notdef', 'space'], [[], []], [500, 250], {32: 1, 160: 1}
    cache = {}
    for ch, st in G.items():
        key = id(st)
        if key in cache: cmap[ord(ch)] = cache[key]; continue
        C = outline(st); xs = [p[0] for c in C for p in c]; mn = min(xs)
        C = [[(round(p[0] - mn + SIDE), round(p[1] + W / 2)) for p in c] for c in C]
        gid = len(glyphs); glyphs.append(C); adv.append(round(max(xs) - mn + 2 * SIDE)); cmap[ord(ch)] = gid; cache[key] = gid
    for ch in list(cmap):
        lo = chr(ch).lower()
        if len(lo) == 1 and ord(lo) not in cmap: cmap[ord(lo)] = cmap[ch]
    cmap[ord('–')] = cmap[ord('—')]; cmap[ord('…')] = cmap[ord('.')]
    glyf, loca, boxes, mp, mc = b'', [0], [], 0, 0
    for C in glyphs:
        if not C: loca.append(len(glyf)); boxes.append((0, 0, 0, 0)); continue
        C = [[p for i, p in enumerate(c) if p != c[i - 1]] for c in C]
        pts = [p for c in C for p in c]; bx = (min(p[0] for p in pts), min(p[1] for p in pts), max(p[0] for p in pts), max(p[1] for p in pts)); boxes.append(bx); mp = max(mp, len(pts)); mc = max(mc, len(C))
        d = struct.pack('>hhhhh', len(C), *bx); e = -1
        for c in C: e += len(c); d += struct.pack('>H', e)
        d += struct.pack('>H', 0); fl = bytearray([1] * len(pts)); fl[0] |= 0x40; d += bytes(fl); lx = ly = 0; X = b''; Y = b''
        for x, y in pts: X += struct.pack('>h', x - lx); Y += struct.pack('>h', y - ly); lx, ly = x, y
        d += X + Y; d += b'\0' * (-len(d) % 4); glyf += d; loca.append(len(glyf))
    n = len(glyphs); xmin = min(b[0] for b in boxes); ymin = min(b[1] for b in boxes); xmax = max(b[2] for b in boxes); ymax = max(b[3] for b in boxes)
    codes = sorted(cmap); segs = []
    for c in codes:
        if segs and segs[-1][1] == c - 1 and cmap[c] - c == segs[-1][2]: segs[-1][1] = c
        else: segs.append([c, c, cmap[c] - c])
    segs.append([0xFFFF, 0xFFFF, 1]); sc = len(segs); sr = 2 * 2 ** int(math.log2(sc))
    sub = struct.pack('>HHHHHHH', 4, 16 + 8 * sc, 0, sc * 2, sr, int(math.log2(sr / 2)), sc * 2 - sr) + b''.join(struct.pack('>H', s[1]) for s in segs) + b'\0\0' + b''.join(struct.pack('>H', s[0]) for s in segs) + b''.join(struct.pack('>H', s[2] & 0xFFFF) for s in segs) + b'\0\0' * sc
    cm = struct.pack('>HH', 0, 2) + struct.pack('>HHL', 0, 3, 20) + struct.pack('>HHL', 3, 1, 20) + sub
    asc, desc = 860, 220
    head = struct.pack('>LLLLHHQQhhhhHHhhh', 0x00010000, 0x00010000, 0, 0x5F0F3CF5, 0x000B, 1000, 3800000000, 3800000000, xmin, ymin, xmax, ymax, 1, 8, 2, 1, 0)
    hhea = struct.pack('>LhhhHhhhhhhhhhhhH', 0x00010000, asc, -desc, 0, max(adv), xmin, 0, xmax, 1, 0, 0, 0, 0, 0, 0, 0, n)
    maxp = struct.pack('>LHHHHHHHHHHHHHH', 0x00010000, n, mp, mc, 0, 0, 1, 0, 0, 0, 0, 0, 0, 0, 0)
    os2 = struct.pack('>HhHHHhhhhhhhhhhh', 4, 600, 900, 5, 0, 650, 600, 0, 75, 650, 600, 0, 350, 50, 300, 0) + bytes([2, 0, 9, 0, 0, 0, 0, 0, 0, 0]) + struct.pack('>LLLL', 0x00000201, 0, 0, 0) + b'MLGH' + struct.pack('>HHHhhhHHLLhhHHH', 0x0040, 32, min(0xFFFF, max(codes)), asc, -desc, 0, 1000, 300, 0x00000005, 0, 700, 700, 0, 32, 1)
    nm = [(1, 'MLG'), (2, 'Regular'), (3, 'MLG Regular 1.0'), (4, 'MLG'), (5, 'Version 1.0'), (6, 'MLG-Regular')]; recs, st = b'', b''
    for i, t in nm: e = t.encode('utf-16-be'); recs += struct.pack('>HHHHHH', 3, 1, 0x409, i, len(e), len(st)); st += e
    name = struct.pack('>HHH', 0, len(nm), 6 + 12 * len(nm)) + recs + st
    post = struct.pack('>LLhhLLLLL', 0x00030000, 0, -100, 50, 0, 0, 0, 0, 0)
    T = {'OS/2': os2, 'cmap': cm, 'glyf': glyf, 'head': head, 'hhea': hhea, 'hmtx': b''.join(struct.pack('>Hh', a, b[0]) for a, b in zip(adv, boxes)), 'loca': b''.join(struct.pack('>L', l) for l in loca), 'maxp': maxp, 'name': name, 'post': post}
    ck = lambda b: sum(struct.unpack('>%dL' % (len(b + b'\0' * (-len(b) % 4)) // 4), b + b'\0' * (-len(b) % 4))) & 0xFFFFFFFF
    k = len(T); p2 = 2 ** int(math.log2(k)); out = struct.pack('>LHHHH', 0x00010000, k, p2 * 16, int(math.log2(p2)), k * 16 - p2 * 16); off = 12 + 16 * k; body = b''; hp = 0
    for t in sorted(T):
        b = T[t]; out += t.encode() + struct.pack('>LLL', ck(b), off + len(body), len(b))
        if t == 'head': hp = off + len(body)
        body += b + b'\0' * (-len(b) % 4)
    f = bytearray(out + body); f[hp + 8:hp + 12] = struct.pack('>L', (0xB1B0AFBA - ck(bytes(f))) & 0xFFFFFFFF)
    os.makedirs(os.path.dirname(path), exist_ok=True); open(path, 'wb').write(f); print(path, len(f), 'bytes', n, 'glyphs', len(codes), 'codes')

build(sys.argv[1] if len(sys.argv) > 1 else os.path.join(os.path.dirname(__file__), '..', 'fonts', 'MLG.ttf'))
