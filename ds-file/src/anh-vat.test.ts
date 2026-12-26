import { describe, expect, it } from 'vitest';
import { doiCho, khungCua, mtXoay, xoayHinh, type MaTran } from '../../loi/hinh-hoc';
import { coGian } from '../../loi/song-song';
import { biMeo, tuVat, vatAnh, type Vat } from './anh-vat';
import type { AnhNen } from './kho-anh';

const goc: AnhNen = { id: 'a', goc: 'g', ten: 'Ảnh', x: 10, y: 20, w: 40, h: 80, quay: 0, mo: 1 };
const gan = (a: AnhNen, b: Partial<AnhNen>) => { for (const [k, v] of Object.entries(b)) if (typeof v === 'number') expect(a[k as 'x'], k).toBeCloseTo(v, 6); else expect(a[k as 'lat'], k).toBe(v); };
const doi = (a: AnhNen, m: MaTran) => { const v = vatAnh(a); return tuVat({ ...v, dang: doiCho(v.dang, m) }); };
const lat = (k: { x: number; w: number }): MaTran => [-1, 0, 0, 1, 2 * (k.x + k.w / 2), 0];

describe('ảnh như một đối tượng', () => {
  it('không đổi gì thì trả đúng ảnh cũ', () => { expect(tuVat(vatAnh(goc))).toBe(goc); });
  it('khung của ảnh', () => { const k = khungCua([vatAnh(goc)])!; expect([k.x, k.y, k.w, k.h].map((v) => Math.round(v * 1e6) / 1e6)).toEqual([10, 20, 40, 80]); });
  it('dời giữ nguyên cỡ và góc', () => { const a = { ...goc, quay: 33 }, b = doi(a, [1, 0, 0, 1, 5, -3]); expect([b.w, b.h, b.quay]).toEqual([40, 80, 33]); gan(b, { x: 15, y: 17 }); });
  it('xoay cùng chiều với hình', () => {
    const v = vatAnh({ ...goc, quay: 350 }), t = { x: 30, y: 60 };
    gan(tuVat(xoayHinh(v, 30, mtXoay(30, t)) as Vat), { quay: 20, x: 10, y: 20, w: 40, h: 80 });
  });
  it('co giãn riêng từng cạnh', () => {
    const v = vatAnh(goc), cu = khungCua([v])!, [m] = coGian([v], () => true, cu, { x: 10, y: 20, w: 60, h: 70 }) as Vat[];
    expect(biMeo(m)).toBe(false);
    gan(tuVat(m), { x: 10, y: 20, w: 60, h: 70, quay: 0, lat: undefined });
  });
  it('ảnh nghiêng kéo một cạnh thì báo là gần đúng, giữ tỉ lệ thì đúng', () => {
    const v = vatAnh({ ...goc, quay: 30 }), cu = khungCua([v])!;
    expect(biMeo((coGian([v], () => true, cu, { ...cu, w: cu.w * 2 }) as Vat[])[0])).toBe(true);
    const [m] = coGian([v], () => true, cu, { ...cu, w: cu.w * 2, h: cu.h * 2 }) as Vat[];
    expect(biMeo(m)).toBe(false);
    gan(tuVat(m), { w: 80, h: 160, quay: 30 });
  });
  it('lật hai lần về như cũ, kể cả khi đang nghiêng', () => {
    for (const quay of [0, 30, 90, 200]) {
      const a = { ...goc, quay }, m = lat(khungCua([vatAnh(a)])!), mot = doi(a, m), hai = doi(mot, m);
      gan(mot, { lat: true, w: 40, h: 80, quay: (360 - quay) % 360 });
      gan(hai, { lat: undefined, x: 10, y: 20, w: 40, h: 80, quay });
    }
  });
});
