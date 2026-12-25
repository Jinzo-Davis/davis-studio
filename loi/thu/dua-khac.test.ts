// @vitest-environment jsdom
import { expect, test } from 'vitest';
import { duaKhac, dauKhac, TU_DEMO } from '../dua-khac';
import { khungCua, nhanDuong, thanhDuong, type Dang, type DuongCon, type Hinh, type MaTran } from '../hinh-hoc';
import { docD } from '../nhap-svg';
import { docSvg, ghiSvg } from '../svg';

const h = (id: string, dang: Dang, o: Partial<Hinh> = {}): Hinh => ({ id, ten: id, mau: 'do', dang, ...o });
const cn = (x: number, y: number, w: number, c: number, r = 0): Dang => ({ loai: 'cn', x, y, w, h: c, r });
const duong = (s: string): Dang => ({ loai: 'duong', duong: docD(s) });
const bien = (d: Dang, m: MaTran): Dang => ({ loai: 'duong', duong: nhanDuong(thanhDuong(d), m) });
// Ngăn ví như file thật: demo nằm ngang, miệng lượn sóng bên phải; miếng cắt đứng, có thêm phần gập.
const song = 'M0 10 L0 59 A10 10 0 0 0 10 69 L90 69 A7 7 0 0 0 97 62 L97 55 C97 47 87 46 87 34.5 C87 23 97 22 97 14 L97 7 A7 7 0 0 0 90 0 L10 0 A10 10 0 0 0 0 10Z';
const catNgan = 'M10 0 A10 10 0 0 0 0 10 L0 125 A7 7 0 0 0 7 132 L90 132 A7 7 0 0 0 97 125 L97 72 L97 55 C97 47 87 46 87 34.5 C87 23 97 22 97 14 L97 7 A7 7 0 0 0 90 0Z';
const quay: MaTran = [0, -1, 1, 0, 300, 400];
const demo = [
  h('than', cn(0, 0, 260, 75, 10)), h('ngan', duong(song)), h('khe', cn(28, 28, 38, 15, 7.5)),
  h('ten', cn(25, 50, 40, 8), { mau: 'xanh' }), h('ngoai', cn(0, 120, 20, 5), { mau: 'xanh', ten: 'Mặt trong' }),
];
const cat = [h('c1', bien(duong(catNgan), quay)), h('k1', bien(cn(28, 28, 38, 15, 7.5), quay)), h('c2', cn(500, 0, 30, 30, 15)), h('c3', cn(0, 0, 60, 200, 3))];

test('phần khắc vào đúng miếng cắt đã xoay 90 độ', () => {
  const r = duaKhac(demo, cat), moi = r.hinh.filter((x) => x.id.startsWith(TU_DEMO));
  expect([r.khop, r.mieng, r.chua, r.ngoai]).toEqual([1, 1, [], ['Mặt trong']]);
  expect(moi.length).toBe(1);
  const k = khungCua(moi)!, dung = khungCua([h('x', bien(cn(25, 50, 40, 8), quay))])!;
  for (const c of ['x', 'y', 'w', 'h'] as const) expect(k[c]).toBeCloseTo(dung[c], 0);
  expect(moi[0].mau).toBe('xanh');
});
test('hai bộ giống nhau thì vào cả hai; miếng lót không có lỗ khâu thì bỏ qua; làm lại không bị chồng', () => {
  const tim: DuongCon[] = thanhDuong(cn(3, 3, 254, 69, 7)), lo = (x: number, y: number): Dang => { const d = nhanDuong(tim, [1, 0, 0, 1, x, y]); return { loai: 'lo', goc: d, tim: d, dia: 0.8, buoc: 3, cach: 0 } as Dang; };
  const d = [h('than', cn(0, 0, 260, 75, 10)), h('l', lo(0, 0)), h('ten', cn(30, 20, 40, 8), { mau: 'xanh' }), h('logo', cn(240, 27, 10, 21), { mau: 'xanh' })];
  const c = [h('a', cn(0, 200, 260, 75, 10)), h('la', lo(0, 200)), h('b', cn(0, 400, 260, 75, 10)), h('lb', lo(0, 400)), h('lot', cn(300, 200, 260, 75, 10)), h('logoa', cn(240, 227, 10, 21), { mau: 'xanh' })];
  const r = duaKhac(d, c);
  expect([r.khop, r.mieng, r.moi.length]).toEqual([2, 2, 3]);
  expect(duaKhac(d, docSvg(ghiSvg(r.hinh))).hinh.length).toBe(r.hinh.length);
  const doi = d.map((x) => (x.id === 'ten' ? { ...x, dang: cn(50, 20, 40, 8) } : x));
  expect(dauKhac(doi)).not.toBe(dauKhac(d)); expect(dauKhac(docSvg(ghiSvg(d)))).toBe(dauKhac(d));
});
test('không có miếng nào giống thì để cạnh file cắt, miếng soi gương không tự đặt', () => {
  const r = duaKhac(demo, [h('z', cn(0, 0, 200, 200))]);
  expect([r.khop, r.chua.length, r.moi.length]).toEqual([0, 1, 1]); expect(khungCua(r.hinh.slice(-1))!.y).toBe(215);
  const g: MaTran = [-1, 0, 0, 1, 600, 0];
  expect(duaKhac(demo, [h('g', bien(duong(catNgan), g)), h('gk', bien(cn(28, 28, 38, 15, 7.5), g))]).khop).toBe(0);
});
test('logo trong khung tem nhỏ vào miếng da chứa nó, chữ trên ngăn ví thì không nhảy sang thân ví', () => {
  const d = [...demo, h('tem', cn(230, 20, 12, 22, 1)), h('logo', cn(232, 23, 7, 15), { mau: 'xanh' })], than = h('t', cn(0, 300, 260, 75, 10));
  const r = duaKhac(d, [than]);
  expect([r.khop, r.chua]).toEqual([1, ['ten']]);
  const k = khungCua(r.hinh.filter((x) => x.id === r.moi[0]))!;
  expect([k.x, k.y].map(Math.round)).toEqual([232, 323]);
});
