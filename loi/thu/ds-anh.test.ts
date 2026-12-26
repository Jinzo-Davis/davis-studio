import { describe, expect, it } from 'vitest';
import { gopVat, tachVat } from '../../ds-file/src/anh-vat';
import type { Hinh } from '../hinh-hoc';
import { anhHoThem, dichLop, docDsAnh, ghiDsAnh, type AnhNen } from '../ds-anh';

const u = (n: number) => `00000000-0000-0000-0000-${String(n).padStart(12, '0')}`;
const a = (n: number, o: Partial<AnhNen> = {}): AnhNen => ({ id: u(n), goc: u(n + 50), ten: 'Ảnh "1" <b>', x: 1.5, y: -2, w: 40, h: 80, quay: 30, mo: 1, ...o });

describe('danh sách ảnh đi theo file', () => {
  it('ghi rồi đọc ra đúng như cũ', () => {
    const ds = [a(1, { lop: 3 }), a(2, { lat: true, khoa: true, nhom: 'n1', cat: { x: 0, y: 0.25, w: 0.5, h: 0.5 }, vien: [{ dau: { x: 0, y: 0 }, kin: true, doan: [{ loai: 'L', d: { x: 1, y: 0 } }, { loai: 'C', a: { x: 1, y: 1 }, b: { x: 0, y: 1 }, d: { x: 0, y: 0 } }] }] })];
    expect(docDsAnh(ghiDsAnh(ds))).toEqual(ds);
  });
  it('ảnh hỏng thì bỏ riêng ảnh đó', () => {
    expect(docDsAnh(JSON.stringify([a(1), { ...a(2), w: 'x' }, { ...a(3), goc: '"><img onerror=1>' }, null, a(4)])).map((q) => q.id)).toEqual([u(1), u(4)]);
    expect(docDsAnh('hỏng')).toEqual([]);
    expect(docDsAnh('{}')).toEqual([]);
  });
  it('giữ ảnh người khác vừa thêm, không trả lại ảnh mình đã xóa', () => {
    expect(anhHoThem([a(1)], [a(1), a(2), a(3)], [u(1), u(2)]).map((q) => q.id)).toEqual([u(3)]);
  });
});

describe('lớp của ảnh', () => {
  const h = (s: string) => [...s].map((id) => ({ id })), anh = (id: string, lop?: number) => ({ id, lop }) as AnhNen, l = (ds: AnhNen[]) => ds.map((x) => x.lop ?? 0);
  it('giữ chỗ giữa các hình khi thêm, xóa, tách hình', () => {
    const ds = [anh('1'), anh('2', 1), anh('3', 3)], cu = h('abc');
    expect(dichLop(ds, cu, cu)).toBe(ds);
    expect(dichLop(ds, cu, h('abcd'))).toBe(ds);
    expect(l(dichLop(ds, cu, h('bc')))).toEqual([0, 0, 2]);
    expect(l(dichLop(ds, cu, h('ab')))).toEqual([0, 1, 2]);
    expect(l(dichLop(ds, cu, h('xybc')))).toEqual([0, 2, 4]);
    expect(l(dichLop(ds, cu, []))).toEqual([0, 0, 0]);
    expect(l(dichLop([anh('1', 9)], cu, h('abcd')))).toEqual([3]);
  });
  it('gộp chung với hình rồi tách ra vẫn đúng lớp', () => {
    const v = (id: string) => ({ id, ten: id, mau: 'do', dang: { loai: 'cn', x: 0, y: 0, w: 1, h: 1, r: 0 } }) as unknown as Hinh, anh = [a(1, { id: 'm', lop: 1 }), a(2, { id: 'n' })], hinh = [v('a'), v('b')];
    const g = gopVat(hinh, anh);
    expect(g.map((q) => q.id)).toEqual(['n', 'a', 'm', 'b']);
    expect(tachVat(g).hinh).toEqual(hinh);
    expect(tachVat(g).anh).toEqual([anh[1], anh[0]]);
    expect(tachVat([g[2], g[1], g[0], g[3]]).anh.map((x) => [x.id, x.lop ?? 0])).toEqual([['m', 0], ['n', 1]]);
  });
});
