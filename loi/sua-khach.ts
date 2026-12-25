// Phần khách chỉnh trên Studio: lưu riêng thành danh sách thay đổi, không ghi đè bản demo gốc.
// Studio và DS File cùng dùng file này nên hai bên thấy giống nhau.
import { bienChu, doi, khungCua, laChi, nhanDuong, nhanMaTran, thanhDuong, type DangChu, type Hinh, type MaTran } from './hinh-hoc';

export interface FontKhach { id: string; ten: string }
/** `k`: nhóm hoặc id của hình khắc. `tam`: khách đổi chữ nhưng font là của xưởng nên chỉ xem được bằng font tạm. */
export interface DoiKhac { k: string; dx: number; dy: number; ti: number; xoay: number; bo?: boolean; nd?: string; font?: FontKhach; tam?: boolean }
export interface ChuThem { nd: string; font: FontKhach; co: number; x: number; y: number; xoay: number }
export interface SuaKhach { doi: DoiKhac[]; them: ChuThem[] }
export const suaRong = (): SuaKhach => ({ doi: [], them: [] });
export const KHOA_THEM = 'khach-them-';

const laKhac = (h: Hinh) => !h.an && !(h.dien && h.dang.loai !== 'chu') && h.xem !== 'font' && !laChi(h) && (h.mau === 'xanh' || h.dang.loai === 'chu') && !(h.dang.loai === 'chu' && h.dang.ghiChu);
/** Các phần khắc khách được chỉnh. Nhóm có một hình bị khóa hoặc có đường cắt thì khách không đụng được. */
export function cumKhac(ds: Hinh[]): Map<string, Hinh[]> {
  const m = new Map<string, Hinh[]>(), cam = new Set<string>();
  for (const h of ds) {
    const k = h.nhom ?? h.id;
    if (h.khoa || !laKhac(h)) { if (!h.an) cam.add(k); continue; }
    m.set(k, [...(m.get(k) ?? []), h]);
  }
  for (const k of cam) m.delete(k);
  return m;
}
const quanh = (x: number, y: number, ti: number, xoay: number, dx: number, dy: number): MaTran => {
  const g = (xoay * Math.PI) / 180, c = Math.cos(g) * ti, s = Math.sin(g) * ti;
  return nhanMaTran([1, 0, 0, 1, x + dx, y + dy], nhanMaTran([c, s, -s, c, 0, 0], [1, 0, 0, 1, -x, -y]));
};
/** Bản vẽ sau khi áp phần khách chỉnh. `dung` tính lại nét chữ theo font. Khóa không còn trong bản vẽ thì bỏ qua. */
export async function apSua(ds: Hinh[], s: SuaKhach, dung: (d: DangChu) => Promise<DangChu>): Promise<Hinh[]> {
  const cum = cumKhac(ds), moi = new Map<string, Hinh | null>();
  for (const t of s.doi) {
    const c = cum.get(t.k), k = c && khungCua(c);
    if (!c || !k) continue;
    for (const h of c) {
      if (t.bo) { moi.set(h.id, null); continue; }
      let d = h.dang;
      if (d.loai === 'chu' && c.length === 1 && (t.nd !== undefined || t.font)) d = await dung({ ...d, nd: t.nd ?? d.nd, font: t.font ?? d.font });
      const m = quanh(k.x + k.w / 2, k.y + k.h / 2, t.ti, t.xoay, t.dx, t.dy);
      if (t.ti === 1 && !t.xoay) d = t.dx || t.dy ? doi(d, t.dx, t.dy) : d;
      else d = d.loai === 'chu' ? bienChu(d, m) : { loai: 'duong', duong: nhanDuong(thanhDuong(d), m) };
      moi.set(h.id, { ...h, dang: d });
    }
  }
  const ra = ds.flatMap((h) => { const m = moi.get(h.id); return m === null ? [] : [m ?? h]; });
  for (const [i, t] of s.them.entries()) {
    const g = (t.xoay * Math.PI) / 180, c = Math.cos(g), n = Math.sin(g);
    ra.push({ id: KHOA_THEM + i, ten: `Khách thêm: ${t.nd.split('\n')[0].slice(0, 40)}`, mau: 'xanh', dang: await dung({ loai: 'chu', nd: t.nd, font: t.font, co: t.co, can: 'giua', gian: 0, dong: 1.6, xep: { kieu: 'thang' }, mt: [c, n, -n, c, t.x, t.y], duong: [] }) });
  }
  return ra;
}
