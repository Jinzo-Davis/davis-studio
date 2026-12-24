"""Tạo mau-convert.ai bằng cong-cu/convert.py để ai8.ts so theo.
Chạy lại khi cần: pip install svgpathtools ezdxf cairocffi && python3 loi/thu/tao_mau.py"""
import json, math, os, sys, tempfile
HERE = os.path.dirname(os.path.abspath(__file__))
sys.path.insert(0, os.path.join(HERE, '../../cong-cu'))
sys.dont_write_bytecode = True
import convert
K = 0.5522847498307936
S = 72 / 25.4
f = lambda *v: ' '.join('%.9f' % (n * S) for n in v)
def rect(x, y, w, h, rx, ry):
    X, Y, kx, ky = x + w, y + h, rx * (1 - K), ry * (1 - K)
    c = lambda *v: f' C {f(*v)}' if rx else ''
    l = lambda ok, *v: f' L {f(*v)}' if ok else ''
    a, b = w - 2 * rx > 1e-9, h - 2 * ry > 1e-9
    return (f'M {f(x+rx, y)}' + l(a, X-rx, y) + c(X-kx, y, X, y+ky, X, y+ry) + l(b, X, Y-ry)
            + c(X, Y-ky, X-kx, Y, X-rx, Y) + l(a, x+rx, Y) + c(x+kx, Y, x, Y-ky, x, Y-ry)
            + l(b, x, y+ry) + c(x, y+ky, x+kx, y, x+rx, y))
D = [('#e30016', rect(20, 22, 79, 162.3, 9, 9)), ('#1b1918', rect(28, 30, .5, .5, .25, .25)),
     ('#009035', rect(40, 60, 30, 20, 15, 10)), ('#e30079', rect(112, 25, 73, 156.3, 0, 0)),
     ('#1b1918', rect(30, 100, 60, 10, 5, 5)),
     ('#009035', rect(60, 120, 30, 30, 0, 0) + ' ' + rect(65, 125, 10, 10, 5, 5))]
D += [('#1b1918', rect(x - .25, 9.75, .5, .5, .25, .25)) for x in (100, 105, 110)]  # dãy lỗ khâu
with tempfile.TemporaryDirectory() as t:
    p = os.path.join(t, 'a.xhtml')
    open(p, 'w').write('\n'.join(f'<svg:path d="{d}" style="stroke: {c}; stroke-width: 0.216"/>' for c, d in D))
    convert.write_ai8(convert.load(p), os.path.join(HERE, 'mau-convert.ai'), 'Bao Minh Quan')

# ---- File .dxf và lệnh path để kiểm phần nhập; số đối chứng do ezdxf và svgpathtools tính.
import ezdxf
from ezdxf import path as ep
from svgpathtools import parse_path
doc = ezdxf.new('R2000'); doc.header['$INSUNITS'] = 4
doc.layers.add('CAT', color=1); doc.layers.add('TAT', color=3).off()
m = doc.modelspace(); a = dict(layer='CAT')
b = doc.blocks.new('KHOI', base_point=(1, 1)); b.add_circle((2, 1), 1, dxfattribs=dict(color=0)); b.add_line((0, 0), (4, 0), dxfattribs=dict(color=3))
m.add_line((0, 0), (30, 0), dxfattribs=a)
m.add_circle((50, 50), 7.5, dxfattribs=dict(color=7))
m.add_arc((10, 40), 6, 300, 45, dxfattribs=a)
m.add_lwpolyline([(0, 60, 0.5), (20, 60, 0), (20, 80, -0.3), (0, 80, 1.7)], format='xyb', close=True, dxfattribs=a)
m.add_ellipse((70, 20), (12, 5), 0.4, 0.5, 4.5, dxfattribs=a)
m.add_open_spline([(80, 60), (90, 90), (100, 40), (115, 75), (125, 60)], degree=3, dxfattribs=a)
m.add_rational_spline([(80, 100), (90, 130), (110, 130), (120, 100)], [1, 3, 0.5, 1], degree=3, dxfattribs=a)
m.add_polyline2d([(0, 100, 0.4), (30, 100, 0), (30, 120, 0)], format='xyb', dxfattribs=a)
m.add_blockref('KHOI', (60, 90), dxfattribs=dict(rotation=30, xscale=2, yscale=-1.5, color=6, layer='CAT'))
m.add_arc((-40, 10), 5, 20, 100, dxfattribs=dict(extrusion=(0, 0, -1), color=1))
def do(e):
    v = list(ep.make_path(e).flattening(0.0005))
    return dict(dai=sum(p.distance(q) for p, q in zip(v, v[1:])), khung=[min(p.x for p in v), min(-p.y for p in v), max(p.x for p in v), max(-p.y for p in v)])
chuan = [do(e) for x in m for e in (x.virtual_entities() if x.dxftype() == 'INSERT' else [x])]
m.add_text('GHI CHU'); m.add_circle((0, 0), 500, dxfattribs=dict(layer='TAT'))
doc.saveas(os.path.join(HERE, 'mau-nhap.dxf'))
PD = ['M10-5.5l3.2.8.5 4h-7v-3.25zm20 0c1 2 3-4 5 1s2 2 4 0S50 9 60 1q3 9 9 2t5 5T90 0',
      'M10 10A20 12 30 0 1 40 25a5 5 0 1 0-8 6 3 7 45 11 9 9z', 'M1e1,2E+1L-3.5e-1.75']
def dop(s):
    p = parse_path(s); b = p.bbox(); return dict(d=s, dai=p.length(error=1e-6), khung=[b[0], b[2], b[1], b[3]])
json.dump(dict(dxf=chuan, d=[dop(s) for s in PD]), open(os.path.join(HERE, 'mau-nhap.json'), 'w'), indent=1)
