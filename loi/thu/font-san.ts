// Thử mọi font có sẵn, chia 4 phần cho chạy song song (font-san-1…4.test.ts).
import { readFileSync } from 'node:fs';
import { expect, test } from 'vitest';
import FONT from '../../ds-file/src/font-san.json';
import { CHU_VIET } from '../bang-ma';
import { dungChu, PhongChu } from '../chu';
import { khungDuong, type DangChu } from '../hinh-hoc';

export const thuFont = (phan: number) => test(`font có sẵn, phần ${phan}/4: chiều cao đúng mm, đủ chữ có dấu`, () => {
  const ds = FONT.filter((_, i) => i % 4 === phan - 1);
  expect(ds.length).toBeGreaterThan(15);
  const chu = (nd: string): DangChu => ({ loai: 'chu', nd, font: { id: 'x', ten: 'x' }, co: 10, can: 'trai', gian: 0, dong: 1.6, xep: { kieu: 'thang' }, mt: [1, 0, 0, 1, 0, 0], duong: [] });
  for (const f of ds) {
    const p = new PhongChu(new Uint8Array(readFileSync(`ds-file/public/font/${f.tep}`)), { wght: f.wght });
    expect(khungDuong(dungChu(p, chu('H')).duong)!.h, f.id).toBeCloseTo(10, 3);
    expect(p.duDau(CHU_VIET), f.id).toBe(f.duDau);
    if (f.duDau) expect(dungChu(p, chu(CHU_VIET.join(''))).thieu, f.id).toEqual([]);
  }
}, 120000);
