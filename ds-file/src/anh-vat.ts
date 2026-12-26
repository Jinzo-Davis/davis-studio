// Ảnh trên bản vẽ được coi như một đối tượng: đổi sang dạng hình để dùng chung mọi lệnh sắp xếp, rồi đổi ngược lại.
// Dạng hình này chỉ dùng để tính, không bao giờ nằm trong bv.hinh nên không vào file cắt.
import { mtXoay, nho, type Diem, type Hinh } from '../../loi/hinh-hoc';
import { datLop, theoLop, type AnhNen } from '../../loi/ds-anh';

export type Vat = Hinh & { cuaAnh?: AnhNen };
const xoay = (p: Diem, do_: number, t: Diem): Diem => { const [a, b, c, d, e, f] = mtXoay(do_, t); return { x: a * p.x + c * p.y + e, y: b * p.x + d * p.y + f }; };

/** Bốn góc theo ảnh gốc: trên trái, trên phải, dưới phải, dưới trái. Ảnh lật thì hai bên đổi chỗ. */
export const vatAnh = nho((a: AnhNen): Vat => {
  const t = { x: a.x + a.w / 2, y: a.y + a.h / 2 }, [p, ...q] = ([[0, 0], [1, 0], [1, 1], [0, 1]] as const).map(([u, v]) => xoay({ x: a.x + a.w * (a.lat ? 1 - u : u), y: a.y + a.h * v }, a.quay, t));
  return { id: a.id, ten: a.ten, mau: 'do', dang: { loai: 'duong', duong: [{ dau: p, kin: true, doan: [...q, p].map((d) => ({ loai: 'L', d })) }] }, quay: a.quay || undefined, nhom: a.nhom, khoa: a.khoa, an: a.an, cuaAnh: a };
});
export function tuVat(v: Vat): AnhNen {
  const a = v.cuaAnh!, goc = vatAnh(a);
  if (v === goc) return a;
  const ra: AnhNen = { ...a, id: v.id, ten: v.ten, nhom: v.nhom, khoa: v.khoa, an: v.an };
  if (v.dang === goc.dang || v.dang.loai !== 'duong') return ra;
  const p = v.dang.duong[0], [B, C, D] = p.doan.map((s) => s.d), A = p.dau;
  let u = { x: B.x - A.x, y: B.y - A.y };
  const d = { x: D.x - A.x, y: D.y - A.y }, lat = u.x * d.y - u.y * d.x < 0;
  if (lat) u = { x: -u.x, y: -u.y };
  // Không đổi cỡ, không xoay thì giữ đúng số cũ.
  const giu = (moi: number, cu: number) => (Math.abs(moi - cu) < 1e-6 ? cu : moi), lech = ((-(Math.atan2(u.y, u.x) * 180) / Math.PI - a.quay) % 360 + 540) % 360 - 180;
  const w = giu(Math.max(0.05, Math.hypot(u.x, u.y)), a.w), h = giu(Math.max(0.05, Math.hypot(d.x, d.y)), a.h), quay = Math.abs(lech) < 1e-6 ? a.quay : (a.quay + lech + 720) % 360;
  return { ...ra, w, h, quay, lat: lat || undefined, x: (A.x + C.x) / 2 - w / 2, y: (A.y + C.y) / 2 - h / 2, that: w === a.w && h === a.h ? a.that : undefined };
}
/** Hình và ảnh trong một danh sách chung, từ dưới lên trên. */
export function gopVat(hinh: Hinh[], anh: AnhNen[]): Vat[] {
  const ra: Vat[] = [];
  let i = 0;
  for (const a of theoLop(anh)) { while (i < hinh.length && i < (a.lop ?? 0)) ra.push(hinh[i++]); ra.push(vatAnh(a)); }
  return ra.concat(hinh.slice(i));
}
/** Ngược lại với gopVat: chỗ của ảnh trong danh sách thành lớp của ảnh. */
export function tachVat(ds: Vat[]): { hinh: Hinh[]; anh: AnhNen[] } {
  const hinh: Hinh[] = [], anh: AnhNen[] = [];
  for (const v of ds) if (v.cuaAnh) anh.push(datLop(tuVat(v), hinh.length)); else hinh.push(v);
  return { hinh, anh };
}
/** Ảnh đang nghiêng mà kéo riêng một cạnh thì thành hình bình hành; ảnh không méo được như vậy nên chỉ gần đúng. */
export function biMeo(v: Vat): boolean {
  if (!v.cuaAnh || v.dang.loai !== 'duong') return false;
  const p = v.dang.duong[0], A = p.dau, B = p.doan[0].d, D = p.doan[2].d, u = [B.x - A.x, B.y - A.y], d = [D.x - A.x, D.y - A.y];
  return Math.abs(u[0] * d[0] + u[1] * d[1]) > 0.01 * Math.hypot(u[0], u[1]) * Math.hypot(d[0], d[1]);
}
