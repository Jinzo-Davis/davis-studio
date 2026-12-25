import { expect, test } from 'vitest';
import type { Hinh } from '../hinh-hoc';
import { xepLop, type XepLop } from '../xep-lop';

const h = (id: string, x: number, nhom?: string): Hinh => ({ id, ten: id, mau: 'do', dang: { loai: 'cn', x, y: 0, w: 10, h: 10, r: 0 }, ...(nhom ? { nhom } : {}) });
const x = (ds: Hinh[], chon: string, k: XepLop) => xepLop(ds, (q) => chon.includes(q.id), k).map((q) => q.id).join('');
const chong = [h('a', 0), h('b', 2), h('c', 4), h('d', 6)];

test('trên cùng, dưới cùng, từng lớp; giữ thứ tự của các hình đang chọn', () => {
  expect(x(chong, 'b', 'dau')).toBe('acdb'); expect(x(chong, 'c', 'cuoi')).toBe('cabd');
  expect(x(chong, 'b', 'len')).toBe('acbd'); expect(x(chong, 'c', 'xuong')).toBe('acbd');
  expect(x(chong, 'ab', 'len')).toBe('cabd'); expect(x(chong, 'bd', 'dau')).toBe('acbd'); expect(x(chong, 'bd', 'xuong')).toBe('badc');
  expect(x(chong, 'd', 'len')).toBe('abcd'); expect(x(chong, 'a', 'xuong')).toBe('abcd'); expect(x(chong, 'abcd', 'len')).toBe('abcd'); expect(x(chong, '', 'dau')).toBe('abcd');
});
test('một lớp là vượt qua hình đang chồng, bỏ qua hình nằm chỗ khác', () => {
  expect(x([h('a', 0), h('b', 100), h('c', 200), h('d', 5)], 'a', 'len')).toBe('bcda');
  expect(x([h('a', 0), h('b', 100), h('c', 200)], 'a', 'len')).toBe('bac');
});
test('nhóm đi liền một khối; chọn riêng hình trong nhóm thì xếp trong nhóm', () => {
  const ds = [h('a', 0), h('m', 1, 'N'), h('n', 2, 'N'), h('p', 3, 'N'), h('d', 4)];
  expect(x(ds, 'a', 'len')).toBe('mnpad'); expect(x(ds, 'mnp', 'len')).toBe('admnp');
  expect(x(ds, 'm', 'dau')).toBe('anpmd'); expect(x(ds, 'p', 'xuong')).toBe('ampnd');
});
