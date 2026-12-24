"""Tạo mau-convert.ai bằng cong-cu/convert.py để ai8.ts so theo.
Chạy lại khi cần: pip install svgpathtools ezdxf cairocffi && python3 loi/thu/tao_mau.py"""
import os, sys, tempfile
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
     ('#1b1918', rect(30, 100, 60, 10, 5, 5))]
with tempfile.TemporaryDirectory() as t:
    p = os.path.join(t, 'a.xhtml')
    open(p, 'w').write('\n'.join(f'<svg:path d="{d}" style="stroke: {c}; stroke-width: 0.216"/>' for c, d in D))
    convert.write_ai8(convert.load(p), os.path.join(HERE, 'mau-convert.ai'), 'Bao Minh Quan')
