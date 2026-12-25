import { describe, expect, test } from 'vitest';
import { dienTich, khungDuong } from '../hinh-hoc';
import { tachNet, toCo, vienMuc, type AnhTho, type TuyChonNet } from '../tach-net';

/** Vẽ ảnh thử, mỗi điểm lấy 16 mẫu nên mép mềm như ảnh thật. */
function anh(w: number, h: number, mau: (x: number, y: number) => number[]): AnhTho {
  const data = new Uint8ClampedArray(w * h * 4);
  for (let y = 0; y < h; y++) for (let x = 0; x < w; x++) for (let c = 0; c < 4; c++) { let t = 0; for (let k = 0; k < 16; k++) t += mau(x + ((k % 4) + 0.5) / 4, y + ((k >> 2) + 0.5) / 4)[c] ?? 255; data[(y * w + x) * 4 + c] = t / 16; }
  return { w, h, data };
}
const DEN = [0, 0, 0], TRANG = [255, 255, 255], chon: TuyChonNet = { lay: { kieu: 'toi' }, dam: 0.5, min: 0.3, bo: 4, day: 0 };
const dt = (k: ReturnType<typeof tachNet>) => k.duong.map((p) => Math.abs(dienTich(p))).sort((a, b) => b - a);

describe('tách nét', () => {
  test('vành khăn: hai vòng kín, đúng cỡ, ít điểm', () => {
    const k = tachNet(anh(400, 300, (x, y) => { const r = Math.hypot(x - 200, y - 150); return r < 100 && r > 60 ? DEN : TRANG; }), chon), b = khungDuong(k.duong)!;
    expect(k.duong.length).toBe(2);
    expect(k.duong.every((p) => p.kin)).toBe(true);
    for (const [a, q] of [[b.x, 100], [b.y, 50], [b.w, 200], [b.h, 200]]) expect(Math.abs(a - q)).toBeLessThan(1);
    expect(dt(k)[0] / (Math.PI * 1e4)).toBeCloseTo(1, 1);
    expect(k.soDiem).toBeLessThan(30);
  });
  test('hình vuông giữ góc nhọn và cạnh thẳng', () => {
    const k = tachNet(anh(300, 300, (x, y) => (x > 60 && x < 240 && y > 60 && y < 240 ? DEN : TRANG)), { ...chon, min: 0 });
    expect(k.duong.length).toBe(1);
    expect(k.duong[0].doan.map((d) => d.loai)).toEqual(['L', 'L', 'L', 'L']);
    expect(dt(k)[0] / 32400).toBeCloseTo(1, 2);
  });
  test('nét mảnh, nhạt vẫn lấy được; độ đậm thấp thì bỏ', () => {
    const a = anh(500, 200, (x, y) => (Math.abs(y - 100) < 0.8 && x > 50 && x < 450 ? [130, 130, 130] : TRANG));
    const b = khungDuong(tachNet(a, chon).duong);
    expect(b!.w).toBeGreaterThan(390);
    expect(tachNet(a, { ...chon, dam: 0 }).duong.length).toBe(0);
  });
  test('lấy theo màu: chỉ lấy phần đỏ, bỏ phần đen và xanh', () => {
    const a = anh(300, 100, (x, y) => (y > 20 && y < 80 ? (x > 20 && x < 80 ? [220, 20, 20] : x > 120 && x < 180 ? DEN : x > 220 && x < 280 ? [20, 60, 220] : TRANG) : TRANG));
    const b = khungDuong(tachNet(a, { ...chon, lay: { kieu: 'mau', mau: [220, 20, 20], rong: 0.4 } }).duong)!;
    expect(b.x).toBeGreaterThan(18); expect(b.x + b.w).toBeLessThan(82);
    expect(tachNet(a, chon).duong.length).toBe(3);
  });
  test('logo trắng trên nền đen, và phần trong suốt coi như nền', () => {
    const a = anh(200, 200, (x, y) => (Math.hypot(x - 100, y - 100) < 50 ? TRANG : DEN));
    expect(dt(tachNet(a, { ...chon, lay: { kieu: 'mau', mau: [255, 255, 255], rong: 0.4 } }))[0] / (Math.PI * 2500)).toBeCloseTo(1, 1);
    const t = anh(200, 200, (x, y) => (Math.hypot(x - 100, y - 100) < 50 ? DEN : [0, 0, 0, 0]));
    expect(dt(tachNet(t, chon))[0] / (Math.PI * 2500)).toBeCloseTo(1, 1);
  });
  test('bỏ chấm vụn và làm dày nét', () => {
    const a = anh(300, 200, (x, y) => (Math.hypot(x - 250, y - 40) < 3 || (Math.abs(y - 100) < 3 && x > 40 && x < 260) ? DEN : TRANG));
    expect(tachNet(a, chon).duong.length).toBe(2);
    const m = tachNet(a, { ...chon, bo: 100 }), d = tachNet(a, { ...chon, bo: 100, day: 2 });
    expect(m.duong.length).toBe(1);
    expect(khungDuong(d.duong)!.h - khungDuong(m.duong)!.h).toBeGreaterThan(3);
    expect(khungDuong(d.duong)!.h - khungDuong(m.duong)!.h).toBeLessThan(5);
  });
  test('hình chạm mép ảnh vẫn khép kín, ảnh trống và ảnh rất nhỏ không lỗi', () => {
    expect(tachNet(anh(100, 80, () => DEN), chon).duong).toHaveLength(1);
    expect(tachNet(anh(100, 80, () => TRANG), chon).duong).toHaveLength(0);
    expect(() => tachNet(anh(1, 1, () => DEN), chon)).not.toThrow();
    expect(vienMuc(new Float32Array([1, -1, -1, 1]), 2, 2).every((v) => v.length > 2)).toBe(true);
  });
});

describe('cọ', () => {
  test('cọ giữ và bỏ chỉ đổi trong vùng tô', () => {
    const l = new Uint8Array(100 * 100), v = toCo(l, 100, 100, { x: 20, y: 50 }, { x: 80, y: 50 }, 10, true);
    expect(l[50 * 100 + 50]).toBe(255); expect(l[70 * 100 + 50]).toBe(0); expect(v.y).toBeGreaterThanOrEqual(39);
    toCo(l, 100, 100, { x: 50, y: 50 }, { x: 50, y: 50 }, 5, false);
    expect(l[50 * 100 + 50]).toBe(0); expect(l[50 * 100 + 25]).toBe(255);
    expect(toCo(l, 100, 100, { x: -50, y: -50 }, { x: -50, y: -50 }, 5, true).w).toBe(0);
  });
});
