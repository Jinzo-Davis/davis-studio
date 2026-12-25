import { describe, expect, it } from 'vitest';
import { dpiAnh } from '../co-anh';

const png = (px: number, dv = 1) => { const v = new DataView(new ArrayBuffer(80)); v.setUint32(0, 0x89504e47); v.setUint32(4, 0x0d0a1a0a); v.setUint32(8, 13); v.setUint32(12, 0x49484452); v.setUint32(33, 9); v.setUint32(37, 0x70485973); v.setUint32(41, px); v.setUint32(45, px); v.setUint8(49, dv); v.setUint32(54, 0); v.setUint32(58, 0x49444154); return v.buffer; };
const jfif = [0xff, 0xe0, 0, 16, 0x4a, 0x46, 0x49, 0x46, 0, 1, 1, 1, 1, 0x2c, 1, 0x2c, 0, 0]; // 300 dpi
function exif(chup: boolean, dpi: number) {
  const t = new DataView(new ArrayBuffer(100)), the = (o: number, m: number, k: number, n: number, g: number) => { t.setUint16(o, m); t.setUint16(o + 2, k); t.setUint32(o + 4, n); if (k === 3) t.setUint16(o + 8, g); else t.setUint32(o + 8, g); };
  t.setUint16(0, 0x4d4d); t.setUint16(2, 42); t.setUint32(4, 8); t.setUint16(8, 4);
  the(10, 0x11a, 5, 1, 80); the(22, 0x11b, 5, 1, 80); the(34, 0x128, 3, 1, 2); the(46, 0x8769, 4, 1, 62);
  t.setUint16(62, 1); the(64, chup ? 0x829a : 0xa001, 4, 1, 1); t.setUint32(80, dpi); t.setUint32(84, 1);
  return [0xff, 0xe1, 0, 108, 0x45, 0x78, 0x69, 0x66, 0, 0, ...new Uint8Array(t.buffer)];
}
const jpg = (...doan: number[][]) => new Uint8Array([0xff, 0xd8, ...doan.flat(), 0xff, 0xda, 0, 2, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0]).buffer;

describe('độ phân giải của ảnh', () => {
  it('đọc PNG, JPG của máy scan', () => {
    expect(dpiAnh(png(11811))).toBe(300);
    expect(dpiAnh(jpg(jfif))).toBe(300);
    expect(dpiAnh(jpg(exif(false, 600)))).toBe(600);
  });
  it('không tin ảnh chụp, ảnh màn hình và file không ghi', () => {
    expect(dpiAnh(jpg(jfif, exif(true, 300)))).toBeNull();
    expect(dpiAnh(png(3780))).toBeNull(); // 96
    expect(dpiAnh(png(11811, 0))).toBeNull();
    expect(dpiAnh(jpg())).toBeNull();
    expect(dpiAnh(new ArrayBuffer(3))).toBeNull();
    expect(dpiAnh(new Uint8Array(40).fill(0xff).buffer)).toBeNull();
  });
});
