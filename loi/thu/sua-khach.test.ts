import { expect, test } from 'vitest';
import { khungCua, type DangChu, type Hinh } from '../hinh-hoc';
import { mauKhac, timMauDa } from '../mau-da';
import { apSua, cumKhac, suaRong } from '../sua-khach';

const o = (x: number, y: number, w: number, h: number) => ({ loai: 'cn' as const, x, y, w, h, r: 0 });
const h = (id: string, p: Partial<Hinh> = {}): Hinh => ({ id, ten: id, mau: 'xanh', dang: o(0, 0, 10, 10), ...p });
const chu = (p: Partial<DangChu> = {}): DangChu => ({ loai: 'chu', nd: 'A', font: { id: 'f', ten: 'F' }, co: 5, can: 'giua', gian: 0, dong: 1.6, xep: { kieu: 'thang' }, mt: [1, 0, 0, 1, 0, 0], duong: [{ dau: { x: 0, y: 0 }, doan: [{ loai: 'L', d: { x: 4, y: 0 } }, { loai: 'L', d: { x: 0, y: 4 } }, { loai: 'L', d: { x: 0, y: 0 } }], kin: true }], ...p });
const dung = async (d: DangChu) => d;

test('khách không đụng được đường cắt, logo khóa, ghi chú, hình ẩn', async () => {
  const ds = [h('cat', { mau: 'den' }), h('logo', { khoa: true }), h('gc', { mau: 'den', dang: chu({ ghiChu: true }) }), h('an', { an: true }), h('khac'), h('n1', { nhom: 'g' }), h('n2', { nhom: 'g', mau: 'den' })];
  expect([...cumKhac(ds).keys()]).toEqual(['khac']);
  const ra = await apSua(ds, { doi: ds.map((x) => ({ k: x.nhom ?? x.id, dx: 5, dy: 0, ti: 1, xoay: 0, bo: x.id === 'logo' })), them: [] }, dung);
  expect(ra.map((x, i) => x === ds[i])).toEqual([true, true, true, true, false, true, true]);
});
test('dời, phóng, xoay quanh tâm; bỏ; mã lạ thì bỏ qua', async () => {
  const ds = [h('a', { dang: o(10, 10, 10, 20) }), h('b')], d = (p: object) => ({ doi: [{ k: 'a', dx: 0, dy: 0, ti: 1, xoay: 0, ...p }], them: [] });
  const k = async (p: object) => { const q = khungCua([(await apSua(ds, d(p), dung))[0]])!; return [q.x, q.y, q.w, q.h].map((v) => +v.toFixed(3)); };
  expect(await k({ dx: 3, dy: -2 })).toEqual([13, 8, 10, 20]);
  expect(await k({ ti: 2 })).toEqual([5, 0, 20, 40]);
  expect(await k({ xoay: 90 })).toEqual([5, 15, 20, 10]);
  expect((await apSua(ds, d({ bo: true }), dung)).map((x) => x.id)).toEqual(['b']);
  expect(await apSua(ds, { doi: [{ k: 'khong-co', dx: 1, dy: 1, ti: 1, xoay: 0 }], them: [] }, dung)).toEqual(ds);
  expect(await apSua(ds, suaRong(), dung)).toEqual(ds);
});
test('đổi chữ giữ font và cỡ, thêm chữ là phần khắc', async () => {
  const [a, b] = await apSua([h('a', { dang: chu() })], { doi: [{ k: 'a', dx: 0, dy: 0, ti: 1, xoay: 0, nd: 'Mới' }], them: [{ nd: 'Thêm', font: { id: 'g', ten: 'G' }, co: 6, x: 1, y: 2, xoay: 0 }] }, dung);
  expect(a.dang).toMatchObject({ nd: 'Mới', font: { id: 'f' }, co: 5 });
  expect(b).toMatchObject({ mau: 'xanh', dang: { nd: 'Thêm', co: 6 } });
});
test('tìm màu da theo tên, màu nét khắc sáng trên da tối', () => {
  const ds = [{ id: '1', ten: 'Xanh bóng đêm', hex: '#101820', img: '' }];
  expect(timMauDa(ds, 'da XANH bóng  đêm')?.id).toBe('1');
  expect(timMauDa(ds, '')).toBeUndefined();
  expect(parseInt(mauKhac('#101820').slice(1, 3), 16)).toBeGreaterThan(0x60);
  expect(parseInt(mauKhac('#dcd6c8').slice(1, 3), 16)).toBeLessThan(0x60);
});
