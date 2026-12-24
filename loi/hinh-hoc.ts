// Hình học của bản vẽ. Đơn vị mm, trục Y hướng xuống.
import type { MauId } from './mau';

export interface Diem { x: number; y: number }
export type Doan = { loai: 'L'; d: Diem } | { loai: 'C'; a: Diem; b: Diem; d: Diem };
export interface DuongCon { dau: Diem; doan: Doan[]; kin: boolean }
export interface Khung { x: number; y: number; w: number; h: number }

export type Dang =
  | { loai: 'cn'; x: number; y: number; w: number; h: number; r: number }
  | { loai: 'tron'; x: number; y: number; w: number; h: number };

export interface Hinh { id: string; ten: string; mau: MauId; dang: Dang }

export const PT_MM = 25.4 / 72;
const KAPPA = 0.5522847498307936;

export const boGoc = (d: { w: number; h: number; r: number }) => Math.max(0, Math.min(d.r, d.w / 2, d.h / 2));

export function thanhDuong(d: Dang): DuongCon {
  const { x, y, w, h } = d;
  const [rx, ry] = d.loai === 'tron' ? [w / 2, h / 2] : [boGoc(d), boGoc(d)];
  const p = (px: number, py: number): Diem => ({ x: px, y: py });
  const dau = p(x + rx, y);
  const doan: Doan[] = [];
  let cur = dau;
  const L = (q: Diem) => {
    if (Math.hypot(q.x - cur.x, q.y - cur.y) > 1e-9) { doan.push({ loai: 'L', d: q }); cur = q; }
  };
  const C = (a: Diem, b: Diem, q: Diem) => { if (rx > 0) { doan.push({ loai: 'C', a, b, d: q }); cur = q; } };
  const kx = rx * (1 - KAPPA), ky = ry * (1 - KAPPA), X = x + w, Y = y + h;
  L(p(X - rx, y)); C(p(X - kx, y), p(X, y + ky), p(X, y + ry));
  L(p(X, Y - ry)); C(p(X, Y - ky), p(X - kx, Y), p(X - rx, Y));
  L(p(x + rx, Y)); C(p(x + kx, Y), p(x, Y - ky), p(x, Y - ry));
  L(p(x, y + ry)); C(p(x, y + ky), p(x + kx, y), dau);
  return { dau, doan, kin: true };
}

export function khungCua(ds: Hinh[]): Khung | null {
  if (!ds.length) return null;
  const x = Math.min(...ds.map((h) => h.dang.x)), y = Math.min(...ds.map((h) => h.dang.y));
  const X = Math.max(...ds.map((h) => h.dang.x + h.dang.w)), Y = Math.max(...ds.map((h) => h.dang.y + h.dang.h));
  return { x, y, w: X - x, h: Y - y };
}

/** Đưa hình từ khung cũ sang khung mới. Góc bo giữ nguyên theo mm. */
export function doiKhung(d: Dang, cu: Khung, moi: Khung): Dang {
  const sx = moi.w / cu.w, sy = moi.h / cu.h;
  return { ...d, x: moi.x + (d.x - cu.x) * sx, y: moi.y + (d.y - cu.y) * sy, w: d.w * sx, h: d.h * sy };
}

const so = (n: number) => String(+n.toFixed(4) + 0);

export function chuoiD(p: DuongCon): string {
  const q = (z: Diem) => `${so(z.x)} ${so(z.y)}`;
  return `M${q(p.dau)}` + p.doan.map((s) => (s.loai === 'L' ? `L${q(s.d)}` : `C${q(s.a)} ${q(s.b)} ${q(s.d)}`)).join('') + (p.kin ? 'Z' : '');
}

/** Chia đường cong thành các đoạn thẳng, mỗi đoạn không quá `buoc` mm. */
export function chiaNho(p: DuongCon, buoc = 0.2): Diem[] {
  const ra = [p.dau];
  let c = p.dau;
  for (const s of p.doan) {
    if (s.loai === 'C') {
      const { a, b, d } = s, c0 = c;
      // Đa giác điều khiển luôn dài hơn hoặc bằng đường cong.
      const dai = Math.hypot(a.x - c.x, a.y - c.y) + Math.hypot(b.x - a.x, b.y - a.y) + Math.hypot(d.x - b.x, d.y - b.y);
      const n = Math.max(4, Math.ceil(dai / buoc));
      for (let i = 1; i < n; i++) {
        const t = i / n, u = 1 - t;
        const f = (k: 'x' | 'y') => u * u * u * c0[k] + 3 * u * u * t * a[k] + 3 * u * t * t * b[k] + t * t * t * d[k];
        ra.push({ x: f('x'), y: f('y') });
      }
    }
    ra.push(s.d);
    c = s.d;
  }
  return ra;
}

/** Bỏ dấu tiếng Việt và ký tự lạ: dùng cho tên file xuất và tiêu đề trong .ai. */
export const khongDau = (s: string) =>
  s.normalize('NFD').replace(/[\u0300-\u036f]/g, '').replace(/đ/g, 'd').replace(/Đ/g, 'D').replace(/[^\x20-\x7e]/g, '').trim();
