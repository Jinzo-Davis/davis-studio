import { expect, test } from 'vitest';
import { ghepHinh, sangPaper, vienNgoai } from '../ghep';
import { demTrung, cach2, dienTich, khungDang, khungDuong, tamLo, thanhDuong, type Dang, type DuongCon, type Hinh } from '../hinh-hoc';
import { coGian, raiLo, songSong, vienDaDoi } from '../song-song';

const cn = (x: number, y: number, w: number, h: number, r = 0): Dang => ({ loai: 'cn', x, y, w, h, r });
const tron = (x: number, y: number, w: number, h = w): Dang => ({ loai: 'tron', x, y, w, h });
const D = (d: Dang) => thanhDuong(d);
const S = (ds: DuongCon[]) => Math.abs(ds.map(dienTich).reduce((a, b) => a + b, 0));
const gay = (s: string): DuongCon => {
  const p = s.split(' ').map((q) => { const [x, y] = q.split(',').map(Number); return { x, y }; });
  return { dau: p[0], kin: true, doan: [...p.slice(1), p[0]].map((d) => ({ loai: 'L' as const, d })) };
};
const LOI = new Set(['chữ nhật bo góc', 'chữ nhật', 'tròn', 'bầu dục']);
const mau = (p: DuongCon) => { const q = sangPaper(p); return Array.from({ length: 400 }, (_, i) => q.getPointAt((q.length * i) / 400)); };
const SAO = gay(Array.from({ length: 10 }, (_, i) => { const r = i % 2 ? 12 : 30, a = (i * Math.PI) / 5; return `${r * Math.sin(a)},${-r * Math.cos(a)}`; }).join(' '));
const L_ = gay('0,0 40,0 40,15 15,15 15,40 0,40');

test('ghép, cắt trừ, giao: diện tích đúng', () => {
  const a = D(cn(0, 0, 10, 10)), b = D(cn(5, 0, 10, 10));
  expect(S(ghepHinh('ghep', [a, b]))).toBeCloseTo(150, 6);
  expect(S(ghepHinh('tru', [a, b]))).toBeCloseTo(50, 6);
  expect(khungDuong(ghepHinh('tru', [a, b]))).toEqual({ x: 10, y: 0, w: 5, h: 10 }); // hình chọn sau cùng bị cắt
  expect(S(ghepHinh('giao', [a, b]))).toBeCloseTo(50, 6);
  const lo = ghepHinh('tru', [D(tron(4, 4, 2)), a]);
  expect(lo).toHaveLength(2);
  expect(S(lo)).toBeCloseTo(100 - Math.PI, 2);
  expect(S(ghepHinh('ghep', [a, D(cn(20, 0, 10, 10))]))).toBeCloseTo(200, 6);
  expect(() => ghepHinh('giao', [a, D(cn(20, 0, 5, 5))])).toThrow(/không chồng/);
  expect(() => ghepHinh('tru', [a, a])).toThrow(/không còn/);
  expect(() => ghepHinh('ghep', [a, [{ ...b[0], kin: false }]])).toThrow(/khép kín/);
});

test.each([
  ['chữ nhật bo góc', D(cn(20, 22, 79, 162.3, 9))], ['chữ nhật', D(cn(0, 0, 30, 20))], ['tròn', D(tron(0, 0, 40))],
  ['bầu dục', D(tron(0, 0, 60, 24))], ['chữ L', [L_]], ['sao', [SAO]], ['hình có lỗ', ghepHinh('tru', [D(tron(30, 30, 20)), D(cn(0, 0, 80, 80, 10))])],
  ['hai tròn ghép', ghepHinh('ghep', [D(tron(0, 0, 40)), D(tron(25, 0, 40))])],
])('song song %s: mọi điểm cách đúng khoảng', (ten, goc) => {
  const nen = goc.map(sangPaper);
  for (const mm of [-0.5, -3, -5, 0.5, 3, 8]) {
    const kq = songSong(goc, mm);
    let gan = Infinity;
    for (const p of kq) {
      expect(p.kin).toBe(true);
      for (const q of mau(p)) {
        const d = Math.min(...nen.map((g) => cach2(q, g.getNearestPoint([q.x, q.y] as never))));
        gan = Math.min(gan, d);
        expect(d).toBeGreaterThan(Math.abs(mm) - 0.02);
        if (mm < 0 && LOI.has(ten)) expect(d).toBeLessThan(Math.abs(mm) + 0.02); // hình không góc lõm: cách đều tuyệt đối
      }
    }
    expect(gan).toBeLessThan(Math.abs(mm) + 0.02);
    expect(mm > 0 ? S(kq) > S(goc) : S(kq) < S(goc)).toBe(true);
  }
});

test('song song: số tính tay', () => {
  expect(S(songSong(D(cn(0, 0, 30, 20)), 5))).toBeCloseTo(40 * 30, 4);
  expect(S(songSong(D(cn(0, 0, 30, 20)), -5))).toBeCloseTo(20 * 10, 4);
  expect(khungDuong(songSong(D(cn(20, 22, 79, 162.3, 9)), -3))).toMatchObject({ x: 23, y: 25, w: expect.closeTo(73, 3), h: expect.closeTo(156.3, 3) });
  expect(S(songSong(D(cn(0, 0, 30, 30, 9)), -9))).toBeCloseTo(144, 1); // góc bo co về đúng 0
  expect(S(songSong(D(cn(0, 0, 30, 30, 5)), -9))).toBeCloseTo(144, 1); // góc bo nhỏ hơn khoảng dời
  expect(() => songSong(D(cn(0, 0, 30, 20)), -10.5)).toThrow(/quá lớn/);
  const ta = gay('0,0 40,0 40,20 24,20 24,9 16,9 16,20 0,20'); // eo giữa 9 mm: dời 5 mm tách làm hai
  expect(songSong([ta], -5)).toHaveLength(2);
  const ho: DuongCon = { dau: { x: 0, y: 0 }, kin: false, doan: [{ loai: 'L', d: { x: 20, y: 0 } }, { loai: 'L', d: { x: 20, y: 20 } }] };
  for (const mm of [3, -3]) { const k = songSong([ho], mm); expect(k).toHaveLength(1); expect(k[0].kin).toBe(false); }
});

test('rải lỗ: chia đều, khớp đầu cuối', () => {
  const g = D(cn(20, 22, 79, 162.3, 9)), lo = raiLo(g, 0.5, 3.25, 3), { tam, buoc } = tamLo(lo);
  const chuVi = 2 * (73 - 12 + 156.3 - 12) + 2 * Math.PI * 6;
  expect(tam).toHaveLength(Math.round(chuVi / 3.25));
  expect(tam).toHaveLength(138); // đúng số trong bản phác đã duyệt
  expect(buoc[0]).toBeCloseTo(chuVi / 138, 3);
  const kc = tam.map((p, i) => cach2(p, tam[(i + 1) % tam.length]));
  expect(Math.max(...kc)).toBeLessThan(buoc[0] + 1e-3);
  expect(Math.min(...kc)).toBeGreaterThan(buoc[0] - 0.05); // trên cung, dây cung ngắn hơn cung một chút
  const ho = tamLo(raiLo([{ dau: { x: 0, y: 0 }, kin: false, doan: [{ loai: 'L', d: { x: 10, y: 0 } }] }], 1, 3, 0));
  expect(ho.tam.map((p) => p.x)).toEqual([0, expect.closeTo(10 / 3), expect.closeTo(20 / 3), 10]);
  expect(khungDang(lo).x).toBeCloseTo(22.75, 3);
});

test('co giãn cả nhóm: lỗ vẫn cách viền đúng mm và bám viền mới', () => {
  const v: Hinh = { id: 'v', ten: 'v', mau: 'do', dang: cn(0, 0, 80, 160, 9) };
  const l: Hinh = { id: 'l', ten: 'l', mau: 'den', dang: raiLo(D(v.dang), 0.5, 3.25, 3, 'v') };
  const [v2, l2] = coGian([v, l], () => true, { x: 0, y: 0, w: 80, h: 160 }, { x: 0, y: 0, w: 100, h: 160 });
  expect(vienDaDoi(l2, [v2, l2])).toBeNull();
  expect(l2.dang).toMatchObject({ dia: 0.5, cach: 3 });
  expect(khungDang(l2.dang).w).toBeCloseTo(94.5, 2);
  expect(vienDaDoi(l, [v2, l])?.id).toBe('v');
});

test('song song: 300 hình ngẫu nhiên không hình nào sai', () => {
  let hat = 7;
  const rnd = () => (hat = (hat * 16807) % 2147483647) / 2147483647;
  let xong = 0, het = 0;
  const hong: string[] = [];
  const [tu, den] = (process.env.SO_HINH ?? '0-300').split('-').map(Number);
  for (let i = 0; i < den; i++) {
    const n = 4 + Math.floor(rnd() * 7), cong = i % 2;
    const q = Array.from({ length: n }, (_, j) => { const a = ((j + rnd() * 0.6) / n) * 2 * Math.PI, r = 15 + rnd() * 35; return { x: r * Math.cos(a), y: r * Math.sin(a), a, r }; });
    const goc: DuongCon = { dau: q[0], kin: true, doan: q.map((c, j) => {
      const d = q[(j + 1) % n], k = 0.3 * Math.min(c.r, d.r) * (6 / n);
      return cong ? { loai: 'C', a: { x: c.x - k * Math.sin(c.a), y: c.y + k * Math.cos(c.a) }, b: { x: d.x + k * Math.sin(d.a), y: d.y - k * Math.cos(d.a) }, d } : { loai: 'L', d };
    }) };
    if (sangPaper(goc).getIntersections().length) continue;
    const mm = (rnd() < 0.5 ? -1 : 1) * (0.5 + rnd() * 6), nen = sangPaper(goc);
    if (i < tu) continue;
    try {
      const kq = songSong([goc], mm), kp = kq.map(sangPaper);
      // Điểm bất kỳ: khoảng cách thật tới viền quyết định nó phải nằm trong hay ngoài kết quả.
      for (let x = -60; x <= 60; x += 6) for (let y = -60; y <= 60; y += 6) {
        const z = { x: x + 0.37, y: y + 0.53 }, P = [z.x, z.y] as never, gan = nen.getNearestPoint(P);
        if (q.some((c) => cach2(c, gan) < 1e-3)) continue; // góc được kéo nhọn như Corel, xa hơn mm một chút
        const d = cach2(z, gan) * (nen.contains(P) ? -1 : 1);
        if (Math.abs(d - mm) > 0.03 && kp.filter((k) => k.contains(P)).length % 2 !== +(d < mm)) { hong.push(`${i}: ${mm} thừa hoặc thiếu phần hình`); x = 99; break; }
      }
      for (const p of kq) for (const z of mau(p)) {
        const d = cach2(z, nen.getNearestPoint([z.x, z.y] as never));
        if (d < Math.abs(mm) - 0.02 || nen.contains([z.x, z.y] as never) !== mm < 0) { hong.push(`${i}: ${mm} lệch ${d}`); break; }
      }
      xong++;
    } catch (e) { if (/quá lớn/.test(String(e))) het++; else hong.push(`${i}: ${mm} ${e}`); }
  }
  expect(hong).toEqual([]);
  expect(xong).toBeGreaterThan(het * 10);
}, 60000);

test('báo nét trùng sau khi cắt trừ', () => {
  const h = (id: string, duong: DuongCon[]): Hinh => ({ id, ten: id, mau: 'do', dang: { loai: 'duong', duong } });
  const v = D(cn(0, 0, 80, 160, 9)), lo = [...D(cn(10, 10, 20, 30, 4))];
  expect(demTrung([h('v', v), h('lo', lo)])).toBe(0);
  expect(demTrung([h('v', ghepHinh('tru', [lo, v])), h('lo', lo)])).toBe(1);
});

test('viền bao: ôm ngoài, bỏ lỗ bên trong, hình rời thì ra nhiều viền', () => {
  const a = D(cn(0, 0, 10, 10)), tong = (ds: DuongCon[]) => ds.reduce((t, p) => t + Math.abs(dienTich(p)), 0);
  const v = vienNgoai([ghepHinh('tru', [D(tron(4, 4, 2)), a]), D(cn(8, 0, 7, 10))]);
  expect(v.length).toBe(1); expect(tong(v)).toBeCloseTo(150, 6);
  expect(vienNgoai([a, D(cn(20, 0, 10, 10))]).length).toBe(2);
  expect(ghepHinh('tru', [a, a], true)).toEqual([]);
});
