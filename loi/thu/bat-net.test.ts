import { expect, test } from 'vitest';
import { batNet } from '../bat-net';
import { chiaNho, thanhDuong, type Dang, type Diem } from '../hinh-hoc';

const net = (d: Dang) => thanhDuong(d).map((p) => ({ kin: p.kin, diem: chiaNho(p, 0.5) }));
const VIEN = net({ loai: 'cn', x: 10, y: 10, w: 100, h: 60, r: 0 });
const doi = (ds: Diem[], x: number, y: number) => ds.map((p) => ({ x: p.x + x, y: p.y + y }));

test('khối lỗ hình chữ L khớp cả hai cạnh cùng lúc', () => {
  const L = [15, 20, 25, 30].map((x) => ({ x, y: 10 })).concat([15, 20, 25].map((y) => ({ x: 10, y })));
  const r = batNet(doi(L, 0.23, -0.31), VIEN, 0.8)!;
  expect(r.cho.length).toBe(2);
  expect(r.x).toBeCloseTo(-0.23, 6); expect(r.y).toBeCloseTo(0.31, 6);
});
test('một hàng lỗ chỉ khớp theo chiều vuông góc với nét', () => {
  const r = batNet(doi([30, 40, 50].map((x) => ({ x, y: 10 })), 0.4, 0.3), VIEN, 0.8)!;
  expect(r.cho.length).toBe(1); expect(r.x).toBeCloseTo(0, 9); expect(r.y).toBeCloseTo(-0.3, 9);
});
test('đường tròn: tâm lỗ nằm đúng trên nét; xa quá thì không bắt; đầu đường hở không kéo dài', () => {
  const r = batNet([{ x: 21.6, y: 21.1 }], net({ loai: 'tron', x: 0, y: 0, w: 30, h: 30 }), 8)!;
  expect(Math.abs(Math.hypot(r.cho[0].x - 15, r.cho[0].y - 15) - 15)).toBeLessThan(0.01);
  expect(batNet([{ x: 30, y: 30 }], VIEN, 0.8)).toBeNull();
  expect(batNet([{ x: 10.3, y: 0 }], [{ kin: false, diem: [{ x: 0, y: 0 }, { x: 10, y: 0 }] }], 0.8)).toBeNull();
});
