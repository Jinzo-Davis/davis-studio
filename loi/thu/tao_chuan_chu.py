"""Số đối chứng cho chu.test.ts: dàn chữ bằng uharfbuzz, hợp nét bằng skia-pathops.
Chạy ở gốc repo: pip install uharfbuzz skia-pathops && python3 loi/thu/tao_chuan_chu.py"""
import json, uharfbuzz as hb, pathops
from fontTools.pens.transformPen import TransformPen
ND = ['Nguyễn Hữu Đức', 'Quỳnh Anh', '0987.654.321', 'Thương yêu AVATo ffi']
ra = []
for f in json.load(open('ds-file/src/font-san.json')):
    if f['nghieng'] and f['dam']: continue
    face = hb.Face(hb.Blob.from_file_path('ds-file/public/font/' + f['tep'])); fo = hb.Font(face)
    if 'wght' in f: fo.set_variations({'wght': f['wght']})
    # Khung thật của chữ H (get_glyph_extents tính cả điểm điều khiển của nét cong nên lớn hơn).
    H = pathops.Path(); fo.draw_glyph_with_pen(fo.get_nominal_glyph(ord('H')), H.getPen()); k = 10 / (H.bounds[3] - H.bounds[1])
    for nd in ND:
        if not f['duDau'] and not nd[0].isdigit(): nd = 'Minh Anh fi'
        b = hb.Buffer(); b.add_str(nd); b.guess_segment_properties(); hb.shape(fo, b, {})
        X = 0; p = pathops.Path()
        for i, q in zip(b.glyph_infos, b.glyph_positions):
            g = pathops.Path(); fo.draw_glyph_with_pen(i.codepoint, TransformPen(g.getPen(), (1, 0, 0, 1, X + q.x_offset, q.y_offset)))
            g.draw(p.getPen())
            X += q.x_advance
        p.simplify(fix_winding=True, keep_starting_points=False)
        x0, y0, x1, y1 = p.bounds
        ra.append(dict(id=f['id'], nd=nd, khung=[x0 * k, -y1 * k, x1 * k, -y0 * k], dt=abs(p.area) * k * k))
json.dump(ra, open('loi/thu/chuan-chu.json', 'w'), ensure_ascii=False, indent=0)
print(len(ra))
