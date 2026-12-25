// @vitest-environment jsdom
import { expect, test } from 'vitest';
import { xuatAi8 } from '../ai8';
import { khongCat, svgDemo } from '../anh-demo';
import { xuatDxf } from '../dxf';
import { doiCho, khungDuong, muiChi, tachMui, thanhDuong, type DangLo, type Hinh } from '../hinh-hoc';
import { coGian, raiLo } from '../song-song';
import { cumKhac } from '../sua-khach';
import { docSvg, ghiSvg } from '../svg';

const cn = (r = 0): Hinh => ({ id: 'v', ten: 'viền', mau: 'do', dang: { loai: 'cn', x: 0, y: 0, w: 100, h: 60, r } });
const chi = (v = cn(), them: Partial<Hinh> = {}): Hinh => ({ id: 'c', ten: 'Đường chỉ 1', mau: 'den', to: '#f4ead2', dang: raiLo(thanhDuong(v.dang), 0.6, 4, 3, 'v', 2.6), ...them });
const D = (h: Hinh) => h.dang as DangLo;

test('mũi là chữ nhật đúng cỡ, nằm dọc theo cạnh, không vắt qua góc', () => {
  const h = chi(), p = thanhDuong(h.dang), t = muiChi(D(h));
  // Đường khâu 94 × 54: mỗi cạnh dài 24 mũi (23,5 làm tròn), cạnh ngắn 14 mũi.
  expect(p.length).toBe(2 * 24 + 2 * 14);
  for (const q of p) {
    const k = khungDuong([q])!, ngang = k.w > k.h;
    expect(q.kin).toBe(true);
    expect(ngang ? k.w : k.h).toBeCloseTo(2.6, 3); expect(ngang ? k.h : k.w).toBeCloseTo(0.6, 3);
    expect(k.x).toBeGreaterThan(2.6); expect(k.x + k.w).toBeLessThan(97.4); expect(k.y).toBeGreaterThan(2.6); expect(k.y + k.h).toBeLessThan(57.4);
  }
  expect(Math.min(...t.buoc)).toBeGreaterThan(3.8);
});
test('viền bo tròn và đường hở: mũi xoay theo đường, cách đều', () => {
  const t = muiChi(D(chi({ ...cn(), dang: { loai: 'tron', x: 0, y: 0, w: 80, h: 80 } })));
  t.tam.forEach((c, i) => { expect(Math.hypot(c.x - 40, c.y - 40)).toBeGreaterThan(36.9); expect(Math.abs((c.x - 40) * t.huong[i].x + (c.y - 40) * t.huong[i].y)).toBeLessThan(0.1); });
  const ho = muiChi(raiLo([{ dau: { x: 0, y: 0 }, kin: false, doan: [{ loai: 'L', d: { x: 20, y: 0 } }] }], 0.5, 4, 0, undefined, 2.5));
  expect(ho.tam.map((c) => +c.x.toFixed(2))).toEqual([2, 6, 10, 14, 18]);
});
test('không bao giờ ra file cắt, kể cả khi đưa thẳng vào hàm xuất', () => {
  const v = cn();
  expect(khongCat(chi())).toBe(true);
  expect(xuatAi8([v, chi()], 'a')).toBe(xuatAi8([v], 'a'));
  expect(xuatDxf([v, chi()])).toBe(xuatDxf([v]));
});
test('có trong ảnh demo đúng màu chỉ; khách không kéo được', () => {
  const kieu = { da: '#7a4a2a', khac: '#3a2010', nen: '#ffffff', toKin: true }, s = svgDemo([cn(), chi(cn(), { to: '#c81e1e', mau: 'xanh' })], kieu).svg;
  expect(s).toContain('fill="#c81e1e"');
  expect(cumKhac([cn(), chi(cn(), { mau: 'xanh' })]).size).toBe(0);
});
test('lưu rồi mở lại giữ nguyên; file có đường chỉ mang số bản mới để app cũ không hiểu nhầm thành lỗ cắt', () => {
  const ds = [cn(8), chi(cn(8))], s = ghiSvg(ds), m = docSvg(s);
  expect(s).toContain('data-ds-file="5"');
  expect(D(m[1]).chi).toBe(2.6);
  expect(thanhDuong(m[1].dang).length).toBe(thanhDuong(ds[1].dang).length);
  expect(ghiSvg([cn()])).toContain('data-ds-file="2"');
});
test('co giãn, xoay: vẫn là đường chỉ, cỡ mũi giữ nguyên', () => {
  const r = coGian([cn(), chi()], () => true, { x: 0, y: 0, w: 100, h: 60 }, { x: 0, y: 0, w: 200, h: 60 })[1];
  expect(D(r).chi).toBe(2.6); expect(thanhDuong(r.dang).length).toBeGreaterThan(110);
  const c = Math.SQRT1_2, x = doiCho(chi().dang, [c, c, -c, c, 0, 0]) as DangLo;
  expect(x.chi).toBe(2.6); expect(thanhDuong(x).length).toBe(76);
});
test('tách ra từng mũi: đúng chỗ, đúng cỡ, lưu mở lại được và vẫn không ra file cắt', () => {
  for (const v of [cn(8), { ...cn(), dang: { loai: 'tron', x: 0, y: 0, w: 30, h: 30 } } as Hinh]) {
    const goc = chi(v), le = tachMui(D(goc)), p = thanhDuong(goc.dang);
    expect(le.length).toBe(p.length);
    const hinh = le.map((dang, i): Hinh => ({ ...goc, id: `m${i}`, dang })), mo = docSvg(ghiSvg(hinh));
    for (const bo of [hinh, mo]) bo.forEach((h, i) => {
      const q = thanhDuong(h.dang);
      expect(q.length).toBe(1); expect(khongCat(h)).toBe(true);
      const a = khungDuong(q)!, b = khungDuong([p[i]])!;
      // Mũi trên đường cong là đoạn thẳng nối hai đầu nên ngắn đi một chút khi tính lại.
      for (const k of ['x', 'y', 'w', 'h'] as const) expect(Math.abs(a[k] - b[k])).toBeLessThan(0.05);
    });
    expect(xuatAi8([v, ...hinh], 'a')).toBe(xuatAi8([v], 'a')); expect(xuatDxf([v, ...hinh])).toBe(xuatDxf([v]));
  }
});
