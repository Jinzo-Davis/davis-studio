// @vitest-environment jsdom
import { readFileSync } from 'node:fs';
import { expect, test } from 'vitest';
import { xuatAi8 } from '../ai8';
import { xuatDxf } from '../dxf';
import { chiaNho, doiKhung, khongDau, khungCua, thanhDuong, type Dang, type Hinh } from '../hinh-hoc';
import type { MauId } from '../mau';
import { docSvg, ghiSvg } from '../svg';

const h = (mau: MauId, dang: Dang, ten = 'Hình'): Hinh => ({ id: ten + mau + dang.x, ten, mau, dang });
const DS = [
  h('do', { loai: 'cn', x: 20, y: 22, w: 79, h: 162.3, r: 9 }),
  h('den', { loai: 'tron', x: 28, y: 30, w: 0.5, h: 0.5 }),
  h('xanh', { loai: 'tron', x: 40, y: 60, w: 30, h: 20 }),
  h('hong', { loai: 'cn', x: 112, y: 25, w: 73, h: 156.3, r: 0 }),
  h('den', { loai: 'cn', x: 30, y: 100, w: 60, h: 10, r: 99 }),
];

test('AI8 giống bản convert.py đã cắt thử', () => {
  const tach = (s: string) => s.split(/\s+/);
  const a = tach(xuatAi8(DS, 'Bao Minh Quân'));
  const b = tach(readFileSync('loi/thu/mau-convert.ai', 'latin1'));
  expect(a.length).toBe(b.length);
  a.forEach((t, i) => {
    if (/^-?\d+\.\d+$/.test(b[i])) expect(Math.abs(+t - +b[i]), `từ thứ ${i}`).toBeLessThan(2e-4);
    else expect(t).toBe(b[i]);
  });
});

test('AI8: tiêu đề tiếng Việt chỉ còn ASCII, không phá ngoặc', () => {
  const o = xuatAi8(DS, 'Bao (Nguyễn Đức ượ\\)');
  expect(o).toMatch(/^[\x00-\x7f]*$/);
  expect(o).toContain('%%Title: (Bao  Nguyen Duc uo  )\n');
  expect(khongDau('Đỗ Mỹ Phượng')).toBe('Do My Phuong');
});

test('SVG lưu rồi mở lại không đổi', () => {
  const ds = [...DS, h('do', { loai: 'cn', x: -5.123456, y: 1 / 3, w: 10, h: 7, r: 1.5 }, 'Tên "lạ" <&>')];
  const sau = docSvg(ghiSvg(ds));
  expect(sau.map(({ id: _, ...r }) => r)).toEqual(ds.map(({ id: _, ...r }) => r));
  expect(ghiSvg(sau)).toBe(ghiSvg(ds));
  expect(ghiSvg(ds)).toContain('width="190.1235mm"');
  expect(docSvg(ghiSvg([]))).toEqual([]);
});

test('SVG lạ hoặc bị sửa ngoài: báo lỗi chứ không bỏ qua', () => {
  const s = ghiSvg(DS);
  expect(() => docSvg('<svg xmlns="http://www.w3.org/2000/svg"><rect/></svg>')).toThrow(/phần mềm khác tạo/);
  expect(() => docSvg('xin chào')).toThrow(/hỏng/);
  expect(() => docSvg(s.slice(0, -30))).toThrow();
  expect(() => docSvg(s.replace('</svg>', '<rect width="3" height="3"/></svg>'))).toThrow(/bị sửa/);
  expect(() => docSvg(s.replace(' d="M29', ' d="M28'))).toThrow(/bị sửa/);
  expect(() => docSvg(s.replace('data-ds-file="1"', 'data-ds-file="2"'))).toThrow(/mới hơn/);
});

test('DXF: lỗ tròn là CIRCLE, đúng mm và lớp', () => {
  const o = xuatDxf(DS);
  expect(o.match(/\r\nCIRCLE\r\n/g)).toHaveLength(1);
  expect(o.match(/\r\nPOLYLINE\r\n/g)).toHaveLength(4);
  expect(o).toContain('CIRCLE\r\n8\r\nDEN\r\n62\r\n7\r\n10\r\n8.250000\r\n20\r\n154.050000\r\n30\r\n0.000000\r\n40\r\n0.250000');
});

test('đổi khung giữ góc bo, chia nhỏ không quá 0,2 mm trên cung', () => {
  const k = khungCua([DS[0]])!;
  expect(doiKhung(DS[0].dang, k, { x: 0, y: 0, w: 40, h: 80 })).toEqual({ loai: 'cn', x: 0, y: 0, w: 40, h: 80, r: 9 });
  const p = chiaNho(thanhDuong({ loai: 'tron', x: 0, y: 0, w: 20, h: 20 }));
  p.slice(1).forEach((z, i) => expect(Math.hypot(z.x - p[i].x, z.y - p[i].y)).toBeLessThan(0.21));
  p.forEach((z) => expect(Math.abs(Math.hypot(z.x - 10, z.y - 10) - 10)).toBeLessThan(0.005));
});

test('bản vẽ trống thì không xuất', () => {
  expect(() => xuatAi8([], 'a')).toThrow(/chưa có hình/);
  expect(() => xuatDxf([])).toThrow(/chưa có hình/);
});
