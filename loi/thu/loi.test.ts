// @vitest-environment jsdom
import { readFileSync } from 'node:fs';
import { expect, test } from 'vitest';
import { xuatAi8 } from '../ai8';
import { xuatDxf } from '../dxf';
import { chiaNho, chuoiD, doiCho, khongDau, khungDang, khungDuong, thanhDuong, type Dang, type DuongCon, type Hinh } from '../hinh-hoc';
import type { MauId } from '../mau';
import { doanMau, noiDoan, thanhHinh } from '../nhap';
import { nhapDxf } from '../nhap-dxf';
import { docD, nhapSvg } from '../nhap-svg';
import { raiLo } from '../song-song';
import { docSvg, ghiSvg } from '../svg';
import { sangPaper } from '../ghep';

let stt = 0;
const h = (mau: MauId, dang: Dang, ten = 'Hình'): Hinh => ({ id: `${ten}${mau}${JSON.stringify(dang).length}${stt++}`, ten, mau, dang });
const DS = [
  h('do', { loai: 'cn', x: 20, y: 22, w: 79, h: 162.3, r: 9 }),
  h('den', { loai: 'tron', x: 28, y: 30, w: 0.5, h: 0.5 }),
  h('xanh', { loai: 'tron', x: 40, y: 60, w: 30, h: 20 }),
  h('hong', { loai: 'cn', x: 112, y: 25, w: 73, h: 156.3, r: 0 }),
  h('den', { loai: 'cn', x: 30, y: 100, w: 60, h: 10, r: 99 }),
  h('xanh', { loai: 'duong', duong: [...thanhDuong({ loai: 'cn', x: 60, y: 120, w: 30, h: 30, r: 0 }), ...thanhDuong({ loai: 'tron', x: 65, y: 125, w: 10, h: 10 })] }),
  h('den', raiLo([{ dau: { x: 100, y: 10 }, kin: false, doan: [{ loai: 'L', d: { x: 110, y: 10 } }] }], 0.5, 5, 0, 'v')),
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
  Object.assign(ds[0], { nhom: 'Mặt sau', khoa: true });
  Object.assign(ds[1], { an: true });
  const sau = docSvg(ghiSvg(ds));
  expect(ghiSvg(docSvg(ghiSvg(sau)))).toBe(ghiSvg(sau));
  expect(sau.map(({ dang: _, ...r }) => r)).toEqual(ds.map(({ dang: _, ...r }) => r));
  sau.forEach((q, i) => expect(chuoiD(thanhDuong(q.dang))).toBe(chuoiD(thanhDuong(ds[i].dang))));
  expect(sau[6].dang).toMatchObject({ loai: 'lo', dia: 0.5, buoc: 5, cach: 0, nguon: 'v' });
  expect(docSvg(ghiSvg([]))).toEqual([]);
});

test('SVG lạ hoặc bị sửa ngoài: báo lỗi chứ không bỏ qua', () => {
  const s = ghiSvg(DS);
  expect(() => docSvg('<svg xmlns="http://www.w3.org/2000/svg"><rect/></svg>')).toThrow(/phần mềm khác tạo/);
  expect(() => docSvg('xin chào')).toThrow(/hỏng/);
  expect(() => docSvg(s.slice(0, -30))).toThrow();
  expect(() => docSvg(s.replace('</svg>', '<rect width="3" height="3"/></svg>'))).toThrow(/bị sửa/);
  expect(() => docSvg(s.replace(' d="M29 ', ' d="M28 '))).toThrow(/bị sửa/);
  expect(() => docSvg(s.replace('data-ds-file="2"', 'data-ds-file="4"'))).toThrow(/mới hơn/);
});

test('DXF: lỗ tròn là CIRCLE, đúng mm và lớp', () => {
  const o = xuatDxf(DS);
  expect(o.match(/\r\nCIRCLE\r\n/g)).toHaveLength(4);
  expect(o.match(/\r\nPOLYLINE\r\n/g)).toHaveLength(6);
  expect(o).toContain('CIRCLE\r\n8\r\nDEN\r\n62\r\n7\r\n10\r\n8.250000\r\n20\r\n154.050000\r\n30\r\n0.000000\r\n40\r\n0.250000');
});

test('chia nhỏ không quá 0,2 mm trên cung', () => {
  const p = chiaNho(thanhDuong({ loai: 'tron', x: 0, y: 0, w: 20, h: 20 })[0]);
  p.slice(1).forEach((z, i) => expect(Math.hypot(z.x - p[i].x, z.y - p[i].y)).toBeLessThan(0.21));
  p.forEach((z) => expect(Math.abs(Math.hypot(z.x - 10, z.y - 10) - 10)).toBeLessThan(0.005));
});

test('bản vẽ trống thì không xuất', () => {
  expect(() => xuatAi8([], 'a')).toThrow(/chưa có hình/);
  expect(() => xuatDxf([])).toThrow(/chưa có hình/);
});

test('mở được file .svg lưu ở chặng 1', () => {
  const v1 = `<?xml version="1.0" encoding="UTF-8"?>\n<svg xmlns="http://www.w3.org/2000/svg" width="10mm" height="6mm" viewBox="1 2 10 6" data-ds-file="1">\n<path data-ds-ten="Chữ nhật 1" data-ds-mau="do" data-ds-hinh="{&#34;loai&#34;:&#34;cn&#34;,&#34;x&#34;:1,&#34;y&#34;:2,&#34;w&#34;:10,&#34;h&#34;:6,&#34;r&#34;:0}" d="M1 2L11 2L11 8L1 8L1 2Z" fill="none" stroke="#e30016" stroke-width="0.0762"/>\n</svg>\n`;
  expect(docSvg(v1)[0]).toMatchObject({ ten: 'Chữ nhật 1', mau: 'do', dang: { loai: 'cn', x: 1, y: 2, w: 10, h: 6, r: 0 } });
});

const M = JSON.parse(readFileSync('loi/thu/mau-nhap.json', 'utf8'));
const doDai = (ds: DuongCon[]) => ds.map((p) => sangPaper(p).length).reduce((a, b) => a + b, 0);
const gan = (ds: DuongCon[], c: { dai: number; khung: number[] }, ten: string) => {
  const k = khungDuong(ds)!;
  expect(Math.abs(doDai(ds) - c.dai), `${ten} dài`).toBeLessThan(0.01 + c.dai * 3e-4);
  [k.x, k.y, k.x + k.w, k.y + k.h].forEach((v, i) => expect(Math.abs(v - c.khung[i]), `${ten} khung ${i}`).toBeLessThan(0.01));
};
test('nhập .dxf: từng hình khớp ezdxf', () => {
  const kq = nhapDxf(readFileSync('loi/thu/mau-nhap.dxf', 'utf8'));
  expect(kq.donVi).toBeUndefined();
  expect(kq.bo).toEqual({ 'chữ': 1, 'hình ở lớp đang tắt': 1 });
  expect(kq.hinh).toHaveLength(M.dxf.length);
  kq.hinh.forEach((q, i) => gan(q.duong, M.dxf[i], `dxf ${i}`));
  expect(kq.hinh.map((q) => q.mau)).toEqual(['#ff0000', '#000000', ...Array(6).fill('#ff0000'), '#ff00ff', '#00ff00', '#ff0000']);
});
test('nhập .dxf do DS File xuất: đúng kích thước', () => {
  const [a] = thanhHinh(nhapDxf(xuatDxf(DS.slice(0, 2))), 1, doanMau).filter((q) => q.mau === 'do');
  expect(khungDang(a.dang)).toMatchObject({ w: expect.closeTo(79, 4), h: expect.closeTo(162.3, 4) });
});
test('đọc lệnh path: khớp svgpathtools', () => { for (const c of M.d) gan(docD(c.d), c, c.d); });

test('nhập .svg kiểu Corel: mm, class, transform, chữ', () => {
  const kq = nhapSvg(`<svg xmlns="http://www.w3.org/2000/svg" width="100mm" height="50mm" viewBox="0 0 10000 5000"><defs><style>.fil0 {fill:none} .str0,.x {stroke:#E31E24;stroke-width:7.62}</style></defs>
<g transform="translate(1000 500)"><rect class="fil0 str0" x="0" y="0" width="7900" height="1623"/><circle transform="scale(2)" r="25" style="fill:none;stroke:rgb(0,0,0)"/></g>
<path fill="none" stroke="#123456" d="M0 0L100 0"/><text x="3">Minh</text><g style="display:none"><path d="M0 0L1 1"/></g></svg>`);
  expect(kq.donVi).toBeUndefined();
  expect(kq.bo).toEqual({ 'chữ chưa chuyển thành đường cong': 1, 'hình đang ẩn': 1 });
  expect(khungDuong(kq.hinh[0].duong)).toEqual({ x: 10, y: 5, w: expect.closeTo(79), h: expect.closeTo(16.23) });
  expect(kq.hinh.map((q) => doanMau(q.mau))).toEqual(['do', 'den', null]);
  const ds = thanhHinh(kq, 1, (m) => doanMau(m));
  expect(ds).toHaveLength(2);
  expect(ds[1].dang).toMatchObject({ loai: 'tron', w: expect.closeTo(1, 3) });
  expect(nhapSvg('<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 100 100"><path d="M0 0L72 0"/></svg>').donVi).toHaveLength(3);
});

test('nối đoạn rời thành đường kín, kể cả đoạn ngược chiều', () => {
  const l = (a: number, b: number, c: number, d: number): DuongCon => ({ dau: { x: a, y: b }, kin: false, doan: [{ loai: 'L', d: { x: c, y: d } }] });
  const o = noiDoan([l(0, 0, 10, 0), l(10, 10, 10.004, 0), l(10, 10, 0, 10), l(0, 0, 0, 10), l(50, 50, 60, 50)]);
  expect(o.map((p) => [p.kin, p.doan.length])).toEqual([[true, 4], [false, 1]]);
  expect(o[0].doan[3].d).toEqual(o[0].dau);
  expect(noiDoan([l(0, 0, 5, 0), l(5, 0, 5, 5), l(5, 0, 9, 0)])).toHaveLength(3); // ngã ba: không đoán
});

test('xoay, lật giữ đúng loại hình', () => {
  const cn: Dang = { loai: 'cn', x: 0, y: 0, w: 10, h: 4, r: 1 };
  expect(doiCho(cn, [0, 1, -1, 0, 0, 0])).toEqual({ loai: 'cn', x: -4, y: 0, w: 4, h: 10, r: 1 });
  expect(doiCho(cn, [-1, 0, 0, 1, 10, 0])).toEqual(cn);
  const s = Math.SQRT1_2, x = doiCho(cn, [s, s, -s, s, 0, 0]);
  expect(x.loai).toBe('duong');
  expect(doDai(thanhDuong(x))).toBeCloseTo(doDai(thanhDuong(cn)), 6);
});

test('dải màu: CMYK, lớp và số màu không trùng nhau; ghi, đọc, xuất đủ', async () => {
  const { chuanMau, DAI_MAU, MAU_IDS, mauCua } = await import('../mau');
  const tat = [...MAU_IDS, ...DAI_MAU.map((d) => d.id)];
  for (const k of ['cmyk', 'lop', 'aci', 'hex', 'ten'] as const) expect(new Set(tat.map((m) => String(mauCua(m)[k]))).size, k).toBe(tat.length);
  expect(['#ff0000', '#000000', '#00ff00', '#ff00ff', '#00ffff', '#123456'].map(chuanMau)).toEqual(['do', 'den', 'xanh', 'hong', '#00a0e3', '#123456']);
  const ds = [...tat, '#123456' as const, '#654321' as const].map((m, i) => h(m, { loai: 'cn', x: i * 10, y: 0, w: 5, h: 5, r: 0 }, `H${i}`));
  const svg = ghiSvg(ds);
  expect(svg).toContain('data-ds-file="3"');
  expect(docSvg(svg).map((q) => q.mau)).toEqual(ds.map((q) => q.mau));
  expect(() => docSvg(svg.replace('data-ds-mau="#123456"', 'data-ds-mau="#12"'))).toThrow();
  const net = [...xuatAi8(ds, 'x').matchAll(/^(\S+ \S+ \S+ \S+) K$/gm)].map((q) => q[1]);
  expect(net.length).toBe(ds.length); expect(new Set(net).size).toBe(ds.length);
  const lop = [...xuatDxf(ds).matchAll(/POLYLINE\r\n8\r\n(\S+)\r\n62\r\n(\d+)/g)];
  expect(new Set(lop.map((q) => q[1])).size).toBe(ds.length); expect(new Set(lop.map((q) => q[2])).size).toBe(ds.length);
});

test('màu tô: lưu và mở lại đủ, không làm đổi file xuất cho máy', () => {
  const d: Dang = { loai: 'cn', x: 0, y: 0, w: 5, h: 5, r: 0 }, tron = h('do', d), to: Hinh = { ...tron, to: '#ef7f1a' };
  const svg = ghiSvg([to]);
  expect(svg).toContain('data-ds-file="3"'); expect(svg).toContain('fill="#ef7f1a"');
  expect(docSvg(svg)).toEqual([to]);
  expect(ghiSvg([tron])).toContain('data-ds-file="2"');
  expect(xuatAi8([to], 'x')).toBe(xuatAi8([tron], 'x')); expect(xuatDxf([to])).toBe(xuatDxf([tron]));
});
