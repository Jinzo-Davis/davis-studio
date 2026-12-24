import { chuoiD, khungCua, thanhDuong, type Hinh } from '../../loi/hinh-hoc';
import { MAU } from '../../loi/mau';

export const $ = <T extends Element = HTMLElement>(s: string) => document.querySelector<T>(s)!;
export const thoat = (s: string) => s.replace(/[&<>"']/g, (c) => `&#${c.charCodeAt(0)};`);
export const soVn = (n: number, le = 2) => (+n.toFixed(le) + 0).toLocaleString('vi-VN', { useGrouping: false, maximumFractionDigits: le });
/** Đọc số kiểu Việt Nam (phẩy) hoặc kiểu máy (chấm). Sai thì trả NaN. */
export const docSo = (s: string) => (/^\s*-?\d*[.,]?\d+\s*$/.test(s) ? Number(s.trim().replace(',', '.')) : NaN);

export const veHinh = (h: Hinh) =>
  `<path d="${chuoiD(thanhDuong(h.dang))}" fill="none" stroke="${MAU[h.mau].hex}" stroke-width="1.5" vector-effect="non-scaling-stroke"/>`;

export function anhXem(ds: Hinh[], nhan: string): string {
  const k = khungCua(ds);
  if (!k) return '<span class="mo">Bản vẽ trống</span>';
  const le = Math.max(k.w, k.h) * 0.03;
  return `<svg role="img" aria-label="${thoat(nhan)}" viewBox="${k.x - le} ${k.y - le} ${k.w + 2 * le} ${k.h + 2 * le}">${ds.map(veHinh).join('')}</svg>`;
}

let hen = 0;
export function bao(chu: string) {
  $('#bao').textContent = chu;
  clearTimeout(hen);
  hen = window.setTimeout(() => { $('#bao').textContent = ''; }, 6000);
}

/** Hộp hỏi. Trả về vị trí nút đã bấm (nút đầu là nút chính), hoặc -1 nếu đóng. */
export function hoi(tieuDe: string, noiDung: string, nut: string[]): Promise<number> {
  const d = $<HTMLDialogElement>('#hoi');
  d.innerHTML = `<h2>${thoat(tieuDe)}</h2><p>${thoat(noiDung)}</p><form method="dialog" class="nhom">${
    nut.map((n, i) => `<button class="nut${i ? '' : ' chinh'}" value="${i}"${i ? '' : ' autofocus'}>${thoat(n)}</button>`).reverse().join('')}</form>`;
  d.returnValue = '';
  d.showModal();
  return new Promise((xong) => { d.onclose = () => xong(d.returnValue === '' ? -1 : +d.returnValue); });
}
