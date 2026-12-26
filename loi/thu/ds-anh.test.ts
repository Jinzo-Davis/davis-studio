import { describe, expect, it } from 'vitest';
import { anhHoThem, docDsAnh, ghiDsAnh, type AnhNen } from '../ds-anh';

const u = (n: number) => `00000000-0000-0000-0000-${String(n).padStart(12, '0')}`;
const a = (n: number, o: Partial<AnhNen> = {}): AnhNen => ({ id: u(n), goc: u(n + 50), ten: 'Ảnh "1" <b>', x: 1.5, y: -2, w: 40, h: 80, quay: 30, mo: 1, ...o });

describe('danh sách ảnh đi theo file', () => {
  it('ghi rồi đọc ra đúng như cũ', () => {
    const ds = [a(1), a(2, { lat: true, khoa: true, nhom: 'n1', cat: { x: 0, y: 0.25, w: 0.5, h: 0.5 }, vien: [{ dau: { x: 0, y: 0 }, kin: true, doan: [{ loai: 'L', d: { x: 1, y: 0 } }, { loai: 'C', a: { x: 1, y: 1 }, b: { x: 0, y: 1 }, d: { x: 0, y: 0 } }] }] })];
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
