// @vitest-environment jsdom
import { expect, test } from 'vitest';
import { laCho, phanLop, phanVai, svgDemo } from '../anh-demo';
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

test('miếng da chồng lên được tô màu da, lỗ thủng vẫn hở', () => {
  const k = { da: '#8a5530', khac: '#000000', nen: '#ffffff', toKin: true };
  const h = (id: string, x: number, y: number, w: number, c: number, o: Partial<Hinh> = {}): Hinh => ({ id, ten: id, mau: 'do', dang: { loai: 'cn', x, y, w, h: c, r: 0 }, ...o });
  // Quai cài chung mép dưới, miếng tem có khắc, lỗ camera trống.
  const vi = h('vi', 0, 0, 200, 100), quai = h('quai', 80, 40, 20, 60), tem = h('tem', 150, 20, 20, 30), khac = h('k', 155, 25, 8, 8, { mau: 'xanh' }), cam = h('cam', 20, 20, 20, 20);
  const mau = (ds: Hinh[]) => svgDemo(ds, k).svg;
  expect((mau([vi, quai, tem, khac, cam]).match(/fill="#8a5530"/g) ?? []).length).toBe(3);
  expect((mau([vi, cam]).match(/fill="#8a5530"/g) ?? []).length).toBe(1);
  // Người vẽ tự chọn thì theo người vẽ.
  expect((mau([vi, { ...cam, anh: 'da' }]).match(/fill="#8a5530"/g) ?? []).length).toBe(2);
  expect((mau([vi, { ...quai, anh: 'thung' }]).match(/fill="#8a5530"/g) ?? []).length).toBe(1);
  // Ống kính tô màu trong lỗ camera không làm lỗ thành miếng da.
  expect((mau([vi, cam, h('ok', 24, 24, 10, 10, { to: '#1b1b1b', dang: { loai: 'tron', x: 24, y: 24, w: 10, h: 10 } })]).match(/fill="#8a5530"/g) ?? []).length).toBe(1);
  // Lỗ trên miếng chồng: thấy da bên dưới, không thấy nền.
  const s = mau([vi, quai, h('khe', 85, 60, 8, 20)]);
  expect(s).toContain('fill-opacity=".3"'); expect(s).not.toMatch(/<path[^>]*fill="#ffffff"/);
  expect(phanLop([cn(0, 0, 200, 100), cn(80, 40, 20, 60), cn(85, 60, 8, 20)]).map((c) => c.vai)).toEqual(['mieng', 'lop', 'lo']);
});
test('lựa chọn miếng da, lỗ thủng được lưu trong file', () => {
  const t = ghiSvg([{ id: 'a', ten: 'a', mau: 'do', anh: 'da', dang: { loai: 'cn', x: 0, y: 0, w: 5, h: 5, r: 0 } }]);
  expect(docSvg(t)[0].anh).toBe('da');
});

test('quai cài vẽ lệch mép vẫn là miếng da', () => {
  const k = { da: '#8a5530', khac: '#000000', nen: '#ffffff', toKin: true };
  const h = (id: string, dang: Hinh['dang'], o: Partial<Hinh> = {}): Hinh => ({ id, ten: id, mau: 'do', dang, ...o });
  const than = h('vi', { loai: 'cn', x: 0, y: 0, w: 260, h: 75, r: 10 }), lo = h('khe', { loai: 'cn', x: 132, y: 45, w: 8, h: 12, r: 0 });
  const cham = h('c', { loai: 'duong', duong: Array.from({ length: 18 }, (_, i) => { const x = 137 + 8 * Math.cos(i / 3), y = 39 + 8 * Math.sin(i / 3); return { kin: false, dau: { x, y }, doan: [{ loai: 'L' as const, d: { x: x + 0.3, y } }] }; }) });
  for (const cao of [44, 46, 46.5, 47, 47.3, 50]) for (const nguoc of [false, true]) for (const to of [undefined, '#ffffff' as const]) {
    const q = thanhDuong({ loai: 'cn', x: 126, y: 28, w: 22, h: cao, r: 0 })[0], quai = h('quai', { loai: 'duong', duong: [nguoc ? daoChieu(q) : q] }, to ? { to } : {});
    const s = svgDemo([than, quai, cham, lo], { ...k, anhDa: 'data:,' }).svg;
    expect(s.match(/<path[^>]*fill="url\(#da\)"/g)!.length, `cao ${cao}`).toBeGreaterThanOrEqual(3);
    expect(s, `cao ${cao}`).not.toMatch(/<path[^>]*fill="#ffffff"/);
  }
  // Lỗ camera trống, gần mép 2 mm: vẫn hở.
  expect(svgDemo([than, h('cam', { loai: 'cn', x: 2, y: 20, w: 20, h: 20, r: 4 })], k).svg).toMatch(/<path[^>]*fill="#ffffff"/);
});
