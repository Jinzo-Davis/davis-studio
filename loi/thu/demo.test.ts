// @vitest-environment jsdom
import { expect, test } from 'vitest';
import { laCho, phanVai, svgDemo } from '../anh-demo';
import { daoChieu, thanhDuong, type Hinh } from '../hinh-hoc';
import { docSvg, ghiSvg } from '../svg';

const cn = (x: number, y: number, w: number, h: number) => thanhDuong({ loai: 'cn', x, y, w, h, r: 0 })[0], tr = (x: number, y: number, d: number) => thanhDuong({ loai: 'tron', x, y, w: d, h: d })[0];
test('phân vai: miếng, lót, lỗ camera, lỗ khâu', () => {
  // Bao, đường lót cách 2 mm, lỗ camera trong lót, lỗ khâu, viền trùng, miếng thứ hai, hình tròn nằm ngoài ở góc khung.
  const ds = [tr(20, 20, 15), cn(0, 0, 80, 160), cn(2, 2, 76, 156), tr(5, 5, 0.5), daoChieu(cn(0, 0, 80, 160)), cn(100, 0, 40, 40)];
  expect(phanVai(ds)).toEqual(['lo', 'mieng', 'net', 'cham', 'net', 'mieng']);
  expect(phanVai([tr(0, 0, 100), tr(1, 1, 10)])).toEqual(['mieng', 'mieng']);
});
test('ảnh demo bỏ ghi chú, hình ẩn, khung giữ chỗ; tỉ lệ đúng', () => {
  const h = (id: string, o: Partial<Hinh> = {}): Hinh => ({ id, ten: id, mau: 'do', dang: { loai: 'cn', x: 0, y: 0, w: 50, h: 100, r: 0 }, ...o });
  const xa = { loai: 'cn' as const, x: 500, y: 0, w: 50, h: 100, r: 0 };
  const a = svgDemo([h('a'), h('b', { dang: xa, an: true }), h('c', { dang: xa, dien: 'Logo' })], { da: '#8a5530', khac: '#000000', nen: '#ffffff', toKin: true }, 1000);
  expect(a.h).toBe(1000); expect(a.w).toBe(Math.round((62 / 112) * 1000));
  expect(() => svgDemo([h('c', { dien: 'Logo' })], { da: '#8a5530', khac: '#000000', nen: '#ffffff', toKin: true })).toThrow();
});
test('chỗ điền được lưu trong file', () => {
  const t = ghiSvg([{ id: 'a', ten: 'a', mau: 'xanh', dien: 'Logo "khách"', dang: { loai: 'cn', x: 0, y: 0, w: 5, h: 5, r: 0 } }]);
  expect(t).toContain('data-ds-file="3"');
  expect(laCho(docSvg(t)[0])).toBe(true);
  expect(docSvg(t)[0].dien).toBe('Logo "khách"');
});

test('ảnh demo dùng màu tô; miếng da có tô vẫn hở lỗ', () => {
  const k = { da: '#8a5530', khac: '#000000', nen: '#ffffff', toKin: true }, h = (o: Partial<Hinh>): Hinh => ({ id: 'a', ten: 'a', mau: 'do', dang: { loai: 'cn', x: 0, y: 0, w: 50, h: 100, r: 0 }, ...o });
  const lo = h({ id: 'b', dang: { loai: 'tron', x: 10, y: 10, w: 15, h: 15 } }), s = svgDemo([h({ to: '#0071bc' }), lo], k).svg;
  const vt = s.indexOf('#0071bc');
  expect(vt).toBeGreaterThan(s.indexOf('#8a5530')); expect(s.lastIndexOf('fill="#ffffff"')).toBeGreaterThan(vt);
  const s2 = svgDemo([h({}), { ...lo, to: '#ffed00' }], k).svg;
  expect(s2.indexOf('#ffed00')).toBeGreaterThan(s2.lastIndexOf('fill="#ffffff"'));
  expect(svgDemo([h({}), h({ id: 'c', mau: 'xanh', to: '#ef7f1a', dang: lo.dang })], { ...k, toKin: false }).svg).toContain('fill="#ef7f1a"');
});
