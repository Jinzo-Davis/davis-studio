import { readFileSync } from 'node:fs';
import { JSDOM } from 'jsdom';
import { expect, test } from 'vitest';
import FONT from '../../ds-file/src/font-san.json';
import { CHU_VIET, maCu } from '../bang-ma';
import { dungChu, PhongChu, truotChu } from '../chu';
import { sangPaper } from '../ghep';
import { cach2, bienChu, daoChieu, khungDuong, mtXoay, nhanDuong, thanhDuong, xoayHinh, type Hinh, type DangChu, type DuongCon } from '../hinh-hoc';
import { coGian, vienDaDoi } from '../song-song';
import { docSvg, ghiSvg } from '../svg';

// Không dùng môi trường jsdom: HarfBuzz sẽ tưởng là trình duyệt và tải .wasm qua mạng.
globalThis.DOMParser = new JSDOM().window.DOMParser;
const mo = (id: string) => { const f = FONT.find((q) => q.id === id)!; return new PhongChu(new Uint8Array(readFileSync(`ds-file/public/font/${f.tep}`)), { wght: f.wght }); };
const chu = (nd: string, o: Partial<DangChu> = {}): DangChu => ({ loai: 'chu', nd, font: { id: 'x', ten: 'x' }, co: 10, can: 'trai', gian: 0, dong: 1.6, xep: { kieu: 'thang' }, mt: [1, 0, 0, 1, 0, 0], duong: [], ...o });
const S = (ds: DuongCon[]) => ds.reduce((a, p) => a + sangPaper(p).area, 0);

test('báo đúng ký tự font không có', () => {
  expect(dungChu(mo('gf-archivoblack-400'), chu('Hữu Đạt')).thieu).toContain('ữ');
});

// chuan-chu.json: khung và diện tích do HarfBuzz bản Python + Skia tính riêng.
const C = JSON.parse(readFileSync('loi/thu/chuan-chu.json', 'utf8')) as { id: string; nd: string; khung: number[]; dt: number }[];
test('nét chữ và hàn nét khớp HarfBuzz + Skia', () => {
  const hong: string[] = [];
  for (const c of C) {
    const d = dungChu(mo(c.id), chu(c.nd)).duong, k = khungDuong(d)!;
    const l = Math.max(...[k.x, k.y, k.x + k.w, k.y + k.h].map((v, i) => Math.abs(v - c.khung[i]))), t = Math.abs(Math.abs(S(d)) - c.dt) / c.dt;
    if (l > 0.01 || t > 0.002) hong.push(`${c.id} "${c.nd}" khung ${l.toFixed(4)} diện tích ${(t * 100).toFixed(2)}%`);
  }
  expect(hong).toEqual([]);
}, 60000);

test('cung tròn, sóng, theo đường', () => {
  const f = mo('gf-montserrat-400');
  for (const phia of ['tren', 'duoi'] as const) {
    // Chân các chữ I nằm trên vòng tròn bán kính 30.
    const o = { x: 0, y: phia === 'tren' ? 30 : -30 }, d = dungChu(f, chu('IIIIIIII', { can: 'giua', xep: { kieu: 'tron', r: 30, phia } })).duong;
    expect(d).toHaveLength(8);
    for (const p of d) {
      const r = [p.dau, ...p.doan.map((s) => s.d)].map((z) => cach2(z, o));
      expect(phia === 'tren' ? Math.min(...r) : Math.max(...r)).toBeCloseTo(30, 0);
    }
    const k = khungDuong(d)!;
    expect(k.x + k.w / 2).toBeCloseTo(0, 1);
  }
  expect(dungChu(f, chu('Dài quá mức cho phép', { xep: { kieu: 'tron', r: 5, phia: 'tren' } })).tran).toBe(true);
  const ngang: DuongCon = { dau: { x: 5, y: 50 }, kin: false, doan: [{ loai: 'L', d: { x: 205, y: 50 } }] };
  const a = khungDuong(dungChu(f, chu('Minh', { xep: { kieu: 'duong', duong: ngang, nguon: 'd', cach: 2, lech: 0 } })).duong)!, b = khungDuong(dungChu(f, chu('Minh')).duong)!;
  expect(a.x).toBeCloseTo(b.x + 5, 3); expect(a.y).toBeCloseTo(b.y + 48, 3); expect(a.w).toBeCloseTo(b.w, 3);
  // Hình kín: chữ ngoài ở đỉnh, chữ trong ở đáy, cả hai đứng thẳng, dù đường vẽ xuôi hay ngược.
  for (const goc of [thanhDuong({ loai: 'cn', x: 10, y: 20, w: 80, h: 50, r: 8 })[0], daoChieu(thanhDuong({ loai: 'cn', x: 10, y: 20, w: 80, h: 50, r: 8 })[0])]) for (const dao of [false, true]) {
    const k = khungDuong(dungChu(f, chu('HAH', { can: 'giua', xep: { kieu: 'duong', duong: goc, nguon: 'd', cach: 1, lech: 0, dao } })).duong)!, t0 = khungDuong(dungChu(f, chu('HAH')).duong)!;
    expect(k.w).toBeCloseTo(t0.w, 3); expect(k.x + k.w / 2).toBeCloseTo(50, 1); expect(k.y + k.h).toBeCloseTo(dao ? 69 : 19, 3);
  }
  // Giữa chân các chữ I nằm trên đường sóng, khoảng cách đo dọc theo sóng bằng khoảng cách khi xếp thẳng.
  const song = (u: number) => -4 * Math.sin((2 * Math.PI * u) / 60);
  const chan = dungChu(f, chu('I'.repeat(20), { can: 'giua', xep: { kieu: 'song', cao: 8, dai: 60 } })).duong.map((p) => {
    const q = [p.dau, ...p.doan.map((s) => s.d)], n = q.filter((a, i) => i === 0 || cach2(a, q[0]) > 1e-6), g = n.sort((a, b) => b.y - a.y).slice(0, 2);
    return { x: (g[0].x + g[1].x) / 2, y: (g[0].y + g[1].y) / 2 };
  }).sort((a, b) => a.x - b.x);
  expect(chan).toHaveLength(20);
  for (const c of chan) expect(Math.abs(c.y - song(c.x))).toBeLessThan(0.02);
  const doc = chan.slice(1).map((c, i) => { let l = 0; const a = chan[i].x, h = (c.x - a) / 200; for (let j = 0; j < 200; j++) l += Math.hypot(h, song(a + h * (j + 1)) - song(a + h * j)); return l; });
  expect(Math.max(...doc) - Math.min(...doc)).toBeLessThan(0.02);
});

test('co giãn, xoay chữ: số mm theo kịp, dựng lại ra đúng nét cũ', () => {
  const f = mo('gf-lora-400');
  for (const xep of [{ kieu: 'thang' }, { kieu: 'tron', r: 40, phia: 'tren' }, { kieu: 'song', cao: 5, dai: 50 }] as DangChu['xep'][]) {
    let d = chu('Quỳnh\nAnh', { can: 'giua', gian: 0.5, xep });
    d = { ...d, duong: dungChu(f, d).duong };
    const x = bienChu(bienChu(d, [2, 0, 0, 2, 7, 3]), [0, 1, -1, 0, 0, 0]);
    expect(x.co).toBeCloseTo(20, 9);
    const k = khungDuong(x.duong)!, m = khungDuong(dungChu(f, x).duong)!;
    for (const z of ['x', 'y', 'w', 'h'] as const) expect(m[z]).toBeCloseTo(k[z], 2);
  }
});

test('bảng mã cũ', () => {
  // Bảng TCVN3 đã đối chiếu với iconv (TCVN5712-1).
  expect([...'Nguyễn Hữu Đức'].map((c) => maCu(c, 'tcvn3')).join('')).toBe('NguyÔn H÷u §øc');
  expect([...'Nguyễn Hữu Đức'].map((c) => maCu(c, 'vni')).join('')).toBe('Nguyeãn Höõu Ñöùc');
  expect(new Set(CHU_VIET.map((c) => maCu(c, 'vni'))).size).toBe(CHU_VIET.length);
  expect(CHU_VIET).toHaveLength(134);
  expect(CHU_VIET.filter((c) => c === c.toLowerCase() && !maCu(c, 'tcvn3'))).toEqual([]);
});
test('font .Vn: chữ hoa có dấu mượn font đuôi H, thiếu thì báo', () => {
  const byte = new Uint8Array(readFileSync('ds-file/public/font/bevietnampro.ttf'));
  const f = new PhongChu(byte, { bang: 'tcvn3' });
  expect(dungChu(f, chu('Ánh')).thieu).toEqual(['Á']);
  f.hoa = new PhongChu(byte, { bang: 'tcvn3' });
  expect(dungChu(f, chu('Ánh')).thieu).toEqual([]);
  // ư là mã 0xAD (gạch nối mềm): phải vẽ (font thử vẽ dấu gạch ở mã này) chứ không bị giấu.
  expect(dungChu(f, chu('ư')).duong).toHaveLength(1);
});

test('lưu, mở lại chữ; biết đường nền đã đổi', () => {
  const f = mo('gf-lora-400'), nen: DuongCon = thanhDuong({ loai: 'tron', x: 10, y: 10, w: 60, h: 60 })[0];
  let d = chu('Tên "lạ" <&>', { can: 'giua', ghiChu: true, xep: { kieu: 'duong', duong: nen, nguon: 'v', cach: 1, lech: 0 } });
  d = { ...d, duong: dungChu(f, d).duong };
  const ds = [{ id: 'v', ten: 'v', mau: 'do' as const, dang: { loai: 'tron' as const, x: 10, y: 10, w: 60, h: 60 } }, { id: 'c', ten: 'c', mau: 'xanh' as const, dang: d }];
  const t = ghiSvg(coGian(ds, () => true, { x: 0, y: 0, w: 100, h: 100 }, { x: 3, y: 4, w: 150, h: 150 }));
  expect(t).toContain('data-ds-file="3"');
  const s = docSvg(t);
  expect(s[1].dang).toMatchObject({ loai: 'chu', nd: 'Tên "lạ" <&>', co: 15, ghiChu: true });
  expect(vienDaDoi(s[1], s)).toBeNull();
  expect(vienDaDoi(s[1], [{ ...s[0], dang: { loai: 'tron', x: 0, y: 0, w: 60, h: 60 } }, s[1]])?.id).toBe('v');
});

test('nét khác chiều nhau theo độ lồng: tô kiểu nào cũng ra đúng lỗ rỗng', () => {
  const d = dungChu(mo('gf-dancingscript-400'), chu('Bảo Đặng 068')).duong, o = d.map((p) => ({ k: khungDuong([p])!, a: S([p]) }));
  const trong = (a: typeof o[0], b: typeof o[0]) => a !== b && a.k.x > b.k.x && a.k.y > b.k.y && a.k.x + a.k.w < b.k.x + b.k.w && a.k.y + a.k.h < b.k.y + b.k.h;
  expect(o.some((a) => a.a < 0) && o.some((a) => a.a > 0)).toBe(true);
  for (const a of o) if (a.a < 0) expect(o.some((b) => b.a > 0 && trong(a, b))).toBe(true);
});

test('con trỏ gõ chữ: mỗi ký tự một chỗ, khớp mép chữ, đúng cả khi căn giữa và nhiều dòng', async () => {
  const { viTriCon } = await import('../chu'), { readFileSync } = await import('node:fs');
  const p = new PhongChu(new Uint8Array(readFileSync('ds-file/public/font/liberationsans.ttf')));
  const d: DangChu = { loai: 'chu', nd: 'Ánh H\nHH', font: { id: 'x', ten: 'x' }, co: 10, can: 'giua', gian: 0, dong: 1.6, xep: { kieu: 'thang' }, mt: [1, 0, 0, 1, 50, 20], duong: [] };
  const c = viTriCon(p, d);
  expect(c.map((r) => r.map((q) => q.i))).toEqual([[0, 1, 2, 3, 4, 5], [6, 7, 8]]);
  for (const r of c) expect((r[0].duoi.x + r[r.length - 1].duoi.x) / 2).toBeCloseTo(50, 6);
  expect(c[1][0].duoi.y - c[0][0].duoi.y).toBeCloseTo(16, 6);
  expect(viTriCon(p, { ...d, nd: '' })).toHaveLength(1);
});

test('trượt chữ theo đường, xoay hình', () => {
  const f = mo('gf-montserrat-400'), tron = thanhDuong({ loai: 'tron', x: 0, y: 0, w: 80, h: 80 })[0];
  for (const dao of [false, true]) {
    let d = chu('HAH', { can: 'giua', xep: { kieu: 'duong', duong: tron, nguon: 'd', cach: 2, lech: 0, dao }, mt: mtXoay(30, { x: 5, y: 5 }) });
    // Kéo tới đâu thì điểm giữ tới đúng đó trên đường, kể cả khi chữ đã xoay.
    for (const g of [0.3, 2, 4, 5.9]) {
      const toi = nhanDuong([{ dau: { x: 40 + 40 * Math.cos(g), y: 40 + 40 * Math.sin(g) }, doan: [], kin: false }], d.mt)[0].dau, t = truotChu(d, toi)!;
      expect(cach2(t.neo, toi)).toBeLessThan(0.05);
      expect(Math.abs(t.lech)).toBeLessThanOrEqual(Math.PI * 40 + 0.1);
      d = { ...d, xep: { ...d.xep, lech: t.lech } as DangChu['xep'] };
      const k = khungDuong(dungChu(f, d).duong)!;
      expect(cach2({ x: k.x + k.w / 2, y: k.y + k.h / 2 }, toi)).toBeLessThan(12);
    }
  }
  // Xoay ngược chiều kim đồng hồ, cộng dồn góc, bốn lần 90 độ về đúng chỗ cũ và vẫn là chữ nhật.
  const goc: Hinh = { id: 'a', ten: 'a', mau: 'do', dang: { loai: 'cn', x: 10, y: 20, w: 60, h: 30, r: 3 } }, t = { x: 10, y: 20 };
  let h = xoayHinh(goc, 90, mtXoay(90, t));
  expect(h.dang).toMatchObject({ loai: 'cn', w: 30, h: 60 }); expect((h.dang as { y: number }).y).toBeCloseTo(-40, 9);
  expect(h.quay).toBe(90);
  expect(docSvg(ghiSvg([h]))[0].quay).toBe(90);
  for (let i = 0; i < 3; i++) h = xoayHinh(h, 90, mtXoay(90, t));
  expect(h.quay).toBeUndefined();
  for (const k of ['x', 'y', 'w', 'h'] as const) expect((h.dang as Record<string, any>)[k]).toBeCloseTo((goc.dang as Record<string, any>)[k], 9);
});
