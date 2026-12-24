"""Convert libcdr xhtml output to AI (Illustrator 8, PostScript), PDF-based AI, and DXF R12.
Units in source: points (1/72 in), y axis down."""
import re, sys, math
from svgpathtools import parse_path, CubicBezier, Line, QuadraticBezier, Arc
import ezdxf, cairocffi as cairo

PT2MM = 25.4 / 72

# libcdr renders Corel CMYK palette colors to these RGB values; map back to pure CMYK
COLORS = {
    '#e30016': ('do',   (0, 1, 1, 0), (1, 0, 0), 1),      # red  -> cut outer
    '#1b1918': ('den',  (0, 0, 0, 1), (0, 0, 0), 7),      # black -> cut first / holes
    '#000000': ('den',  (0, 0, 0, 1), (0, 0, 0), 7),
    '#009035': ('xanh', (1, 0, 1, 0), (0, 1, 0), 3),      # green -> engrave
    '#e30079': ('hong', (0, 1, 0, 0), (1, 0, 1), 6),      # magenta -> other material
    '#102a83': ('xanhduong', (1, 1, 0, 0), (0, 0, 1), 5), # blue
}

def color_info(hexc):
    if hexc is None:
        return None
    hexc = hexc.lower()
    if hexc in COLORS:
        return COLORS[hexc]
    r, g, b = (int(hexc[i:i+2], 16) / 255 for i in (1, 3, 5))
    k = 1 - max(r, g, b)
    if k >= 1:
        cmyk = (0, 0, 0, 1)
    else:
        cmyk = ((1-r-k)/(1-k), (1-g-k)/(1-k), (1-b-k)/(1-k), k)
    return ('khac_' + hexc[1:], cmyk, (r, g, b), 8)

def load(fn):
    src = open(fn, encoding='utf-8').read()
    objs = []
    for d, st in re.findall(r'<svg:path d="([^"]*)"\s*style="([^"]*)"', src):
        sm = re.search(r'stroke: (#\w{6})', st)
        fm = re.search(r'fill: (#\w{6})', st)
        wm = re.search(r'stroke-width: ([\d.]+)', st)
        p = parse_path(d)
        if len(p) == 0:
            continue
        objs.append(dict(path=p, stroke=sm.group(1) if sm else None,
                         fill=fm.group(1) if fm else None,
                         width=float(wm.group(1)) if wm else 0.216,
                         evenodd='evenodd' in st))
    return objs

def subpaths(p):
    return p.continuous_subpaths()

def is_closed(sp):
    return abs(sp.start - sp.end) < 1e-3

def circle_of(sp):
    """Return (center, r) if subpath is a 4-cubic circle."""
    if len(sp) != 4 or not all(isinstance(s, CubicBezier) for s in sp) or not is_closed(sp):
        return None
    xmin, xmax, ymin, ymax = sp.bbox()
    w, h = xmax - xmin, ymax - ymin
    if w <= 0 or abs(w - h) > 0.01 * w:
        return None
    c = complex((xmin + xmax) / 2, (ymin + ymax) / 2)
    r = w / 2
    for t in (0.25, 0.5, 0.75):
        for s in sp:
            if abs(abs(s.point(t) - c) - r) > 0.01 * r + 1e-3:
                return None
    return c, r

def flatten(sp, tol_pt=0.03):
    pts = [sp.start]
    for s in sp:
        if isinstance(s, Line):
            pts.append(s.end)
        else:
            L = s.length(error=1e-4)
            n = max(4, int(math.ceil(L / 0.6)))  # ~0.2 mm chords
            pts += [s.point(i / n) for i in range(1, n + 1)]
    return pts

def _poly(sp):
    return [ (z.real, z.imag) for z in flatten(sp) ]
def _area(p):
    return sum(p[i][0]*p[(i+1)%len(p)][1]-p[(i+1)%len(p)][0]*p[i][1] for i in range(len(p)))/2
def _inside(pt, poly):
    x, y = pt; c = False; n = len(poly)
    for i in range(n):
        x1, y1 = poly[i]; x2, y2 = poly[(i+1) % n]
        if (y1 > y) != (y2 > y) and x < (x2-x1)*(y-y1)/(y2-y1)+x1:
            c = not c
    return c
def orient(sps):
    """Alternate winding by nesting depth so nonzero fill == even-odd fill."""
    polys = [_poly(sp) for sp in sps]
    out = []
    for i, sp in enumerate(sps):
        pt = polys[i][len(polys[i])//2]
        depth = sum(1 for j in range(len(sps)) if j != i and _inside(pt, polys[j]))
        want_positive = (depth % 2 == 0)
        if (_area(polys[i]) > 0) != want_positive:
            sp = sp.reversed()
        out.append(sp)
    return out

# ---------------- AI 8 (PostScript-based Illustrator) ----------------
def write_ai8(objs, fn, title):
    allb = [o['path'].bbox() for o in objs]
    x0 = min(b[0] for b in allb); x1 = max(b[1] for b in allb)
    y0 = min(b[2] for b in allb); y1 = max(b[3] for b in allb)
    H = y1  # flip: Y_ai = H - y  (keeps positive coordinates roughly)
    def P(z):
        return f"{z.real - x0 + 10:.4f} {H - z.imag + 10:.4f}"
    W = x1 - x0 + 20; HH = y1 - y0 + 20
    out = []
    out.append("%!PS-Adobe-3.0 \n%%Creator: Adobe Illustrator(R) 8.0\n%%AI8_CreatorVersion: 8.0\n"
               f"%%For: (Davis) ()\n%%Title: ({title})\n%%CreationDate: () ()\n"
               f"%%BoundingBox: 0 0 {math.ceil(W)} {math.ceil(HH)}\n"
               f"%%HiResBoundingBox: 0 0 {W:.4f} {HH:.4f}\n"
               "%%DocumentProcessColors: Cyan Magenta Yellow Black\n%AI5_FileFormat 4.0\n"
               "%AI3_ColorUsage: Color\n"
               f"%AI3_TemplateBox: {W/2:.1f} {HH/2:.1f} {W/2:.1f} {HH/2:.1f}\n"
               f"%AI3_TileBox: 0 0 {W:.1f} {HH:.1f}\n%AI3_DocumentPreview: None\n"
               f"%AI5_ArtSize: {W:.4f} {HH:.4f}\n%AI5_RulerUnits: 1\n%AI5_ArtFlags: 0 0 0 1 0 0 1 0 0\n"
               "%AI5_TargetResolution: 800\n%AI5_NumLayers: 1\n%AI8_OpenToView: 0 0 1 1 1 1 1 0 0 0 0 0 0 1 0 1 1 0\n"
               "%AI5_OpenViewLayers: 7\n%%PageOrigin:0 0\n%%EndComments\n"
               "%%BeginProlog\n%%EndProlog\n%%BeginSetup\n%%EndSetup\n"
               "%AI5_BeginLayer\n1 1 1 1 0 0 0 79 128 255 0 100 Lb\n(Layer 1) Ln\n0 A\n")
    for o in objs:
        sc = color_info(o['stroke']); fc = color_info(o['fill'])
        sps = subpaths(o['path'])
        compound = len(sps) > 1
        if compound and fc:
            sps = orient(sps)
        if fc:
            out.append("%.4f %.4f %.4f %.4f k\n" % fc[1])
        if sc:
            out.append("%.4f %.4f %.4f %.4f K\n" % sc[1])
            out.append("0 i 0 J 0 j %.4f w 4 M []0 d\n" % o['width'])
        if compound:
            out.append("*u\n")
        for sp in sps:
            out.append(P(sp.start) + " m\n")
            for s in sp:
                if isinstance(s, Line):
                    out.append(P(s.end) + " l\n")
                elif isinstance(s, CubicBezier):
                    out.append(f"{P(s.control1)} {P(s.control2)} {P(s.end)} c\n")
                else:
                    for q in flatten(type(o['path'])(s))[1:]:
                        out.append(P(q) + " l\n")
            closed = is_closed(sp)
            if fc and sc: op = 'b' if closed else 'B'
            elif fc: op = 'f' if closed else 'F'
            elif sc: op = 's' if closed else 'S'
            else: op = 'n'
            if compound and fc:
                op = op  # each subpath painted inside compound group
            out.append(op + "\n")
        if compound:
            out.append("*U\n")
    out.append("LB\n%AI5_EndLayer--\n%%PageTrailer\ngsave annotatepage grestore showpage\n%%Trailer\n%%EOF\n")
    open(fn, 'w', encoding='latin-1').write(''.join(out))
    return W, HH

# ---------------- PDF-based AI ----------------
def write_pdf(objs, fn):
    allb = [o['path'].bbox() for o in objs]
    x0 = min(b[0] for b in allb); x1 = max(b[1] for b in allb)
    y0 = min(b[2] for b in allb); y1 = max(b[3] for b in allb)
    W, H = x1 - x0 + 20, y1 - y0 + 20
    surf = cairo.PDFSurface(fn, W, H)
    ctx = cairo.Context(surf)
    ctx.translate(10 - x0, 10 - y0)
    for o in objs:
        ctx.new_path()
        for sp in subpaths(o['path']):
            ctx.move_to(sp.start.real, sp.start.imag)
            for s in sp:
                if isinstance(s, Line):
                    ctx.line_to(s.end.real, s.end.imag)
                elif isinstance(s, CubicBezier):
                    ctx.curve_to(s.control1.real, s.control1.imag, s.control2.real, s.control2.imag, s.end.real, s.end.imag)
                else:
                    for q in flatten(type(o['path'])(s))[1:]:
                        ctx.line_to(q.real, q.imag)
            if is_closed(sp):
                ctx.close_path()
        fc = color_info(o['fill']); sc = color_info(o['stroke'])
        ctx.set_fill_rule(cairo.FILL_RULE_EVEN_ODD if o['evenodd'] else cairo.FILL_RULE_WINDING)
        if fc:
            ctx.set_source_rgb(*fc[2])
            ctx.fill_preserve() if sc else ctx.fill()
        if sc:
            ctx.set_source_rgb(*sc[2]); ctx.set_line_width(o['width']); ctx.stroke()
        ctx.new_path()
    surf.finish()

# ---------------- DXF R12 ----------------
def write_dxf(objs, fn):
    doc = ezdxf.new('R12')
    doc.header['$INSUNITS'] = 4
    msp = doc.modelspace()
    allb = [o['path'].bbox() for o in objs]
    x0 = min(b[0] for b in allb); y1 = max(b[3] for b in allb)
    def M(z):
        return ((z.real - x0) * PT2MM, (y1 - z.imag) * PT2MM)
    stats = {}
    for o in objs:
        ci = color_info(o['stroke']) or color_info(o['fill'])
        if ci is None:
            continue
        layer = ci[0].upper()
        if layer not in doc.layers:
            doc.layers.add(layer, color=ci[3])
        for sp in subpaths(o['path']):
            c = circle_of(sp)
            if c:
                cx, cy = M(c[0])
                msp.add_circle((cx, cy), c[1] * PT2MM, dxfattribs={'layer': layer, 'color': ci[3]})
                stats[layer + '_circle'] = stats.get(layer + '_circle', 0) + 1
            else:
                pts = [M(z) for z in flatten(sp)]
                closed = is_closed(sp)
                if closed and len(pts) > 1:
                    pts = pts[:-1]
                msp.add_polyline2d(pts, close=closed, dxfattribs={'layer': layer, 'color': ci[3]})
                stats[layer + '_poly'] = stats.get(layer + '_poly', 0) + 1
    doc.saveas(fn)
    return stats

if __name__ == '__main__':
    src, base, title = sys.argv[1], sys.argv[2], sys.argv[3]
    objs = load(src)
    print('objects', len(objs))
    print('AI8 size pt', write_ai8(objs, base + '_AI8.ai', title))
    write_pdf(objs, base + '_PDF.ai')
    print('DXF', write_dxf(objs, base + '.dxf'))
