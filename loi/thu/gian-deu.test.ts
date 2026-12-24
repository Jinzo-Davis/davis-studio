import { expect, test } from 'vitest';
import { gianDeu } from '../gian-deu';

const k = (x: number, w: number, y = 0, h = w) => ({ x, y, w, h });
test('giãn đều theo tâm: đầu cuối đứng yên, không phụ thuộc thứ tự chọn', () => {
  const ds = [k(30, 2), k(0, 2), k(3, 2), k(11, 2)], { dich, cach } = gianDeu(ds, 'n', 'tam');
  expect(cach).toBeCloseTo(10, 9);
  expect(ds.map((q, i) => q.x + dich[i])).toEqual([30, 0, 10, 20]);
});
test('khe hở đều với hình khác cỡ; theo mép; theo chiều dọc', () => {
  const ds = [k(0, 10), k(12, 4), k(20, 20), k(60, 10)], a = gianDeu(ds, 'n', 'khe'), x = ds.map((q, i) => q.x + a.dich[i]);
  expect(a.cach).toBeCloseTo(26 / 3, 9);
  for (let i = 1; i < 4; i++) expect(x[i] - x[i - 1] - ds[i - 1].w).toBeCloseTo(26 / 3, 9);
  expect([x[0], x[3]]).toEqual([0, 60]);
  const m = gianDeu(ds, 'n', 'cuoi'); expect(ds.map((q, i) => q.x + q.w + m.dich[i])).toEqual([10, 30, 50, 70]);
  expect(gianDeu([k(0, 1, 0), k(5, 1, 1), k(0, 1, 8)], 'd', 'tam').dich).toEqual([0, 3, 0]);
});
