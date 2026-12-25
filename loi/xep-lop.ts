// Xếp lớp trên dưới. Trong bản vẽ, hình đứng sau trong danh sách là lớp trên.
import { khungCua, type Hinh, type Khung } from './hinh-hoc';

export type XepLop = 'dau' | 'len' | 'xuong' | 'cuoi';
const cham = (a: Khung, b: Khung) => a.x < b.x + b.w && b.x < a.x + a.w && a.y < b.y + b.h && b.y < a.y + a.h;

/**
 * Lên hoặc xuống một lớp là vượt qua hình gần nhất đang chồng lên hình chọn; không chồng hình nào thì vượt một hình.
 * Nhóm được coi như một hình. Chỉ chọn vài hình trong một nhóm thì xếp lại bên trong nhóm đó.
 */
export function xepLop(ds: Hinh[], chon: (h: Hinh) => boolean, kieu: XepLop): Hinh[] {
  const dang = ds.filter(chon), nhom = dang[0]?.nhom;
  if (!dang.length) return ds;
  if (nhom && dang.every((h) => h.nhom === nhom) && ds.some((h) => h.nhom === nhom && !chon(h))) {
    const trong = xep(ds.filter((h) => h.nhom === nhom).map((h) => [h]), chon, kieu);
    let i = 0;
    return ds.map((h) => (h.nhom === nhom ? trong[i++] : h));
  }
  const khoi: Hinh[][] = [], cua = new Map<string, Hinh[]>();
  for (const h of ds) {
    // Nhóm chỉ được chọn một phần (cùng với hình ngoài nhóm): tách phần chọn và phần còn lại để không kéo theo hình không chọn.
    const k = h.nhom && `${chon(h) ? 1 : 0}${h.nhom}`, c = k && cua.get(k);
    if (c) { c.push(h); continue; }
    const m = [h];
    if (k) cua.set(k, m);
    khoi.push(m);
  }
  return xep(khoi, chon, kieu);
}
function xep(khoi: Hinh[][], chon: (h: Hinh) => boolean, kieu: XepLop): Hinh[] {
  const la = (k: Hinh[]) => chon(k[0]), a = khoi.filter(la), b = khoi.filter((k) => !la(k));
  if (kieu === 'dau' || !b.length) return [...b, ...a].flat();
  if (kieu === 'cuoi') return [...a, ...b].flat();
  const len = kieu === 'len', ra = len ? [...khoi].reverse() : [...khoi]; // đi về phía đầu mảng
  for (let i = 0; i < ra.length; i++) {
    if (!la(ra[i])) continue;
    const k = khungCua(ra[i])!;
    let j = i - 1;
    while (j >= 0 && !la(ra[j]) && !(ra[j].some((h) => !h.an) && cham(k, khungCua(ra[j])!))) j--;
    if (j < 0 || la(ra[j])) { j = i - 1; if (j < 0 || la(ra[j])) continue; }
    ra.splice(j, 0, ...ra.splice(i, 1));
  }
  return (len ? ra.reverse() : ra).flat();
}
