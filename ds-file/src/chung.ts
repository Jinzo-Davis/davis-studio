import { chuoiD, khungCua, laChi, nho, thanhDuong, type Hinh } from '../../loi/hinh-hoc';
import { khongCat, MAU_CHI } from '../../loi/anh-demo';
import { mauCua } from '../../loi/mau';

export const $ = <T extends Element = HTMLElement>(s: string) => document.querySelector<T>(s)!;
export const thoat = (s: string) => s.replace(/[&<>"']/g, (c) => `&#${c.charCodeAt(0)};`);
export const soVn = (n: number, le = 2) => (+n.toFixed(le) + 0).toLocaleString('vi-VN', { useGrouping: false, maximumFractionDigits: le });
/** Đọc số kiểu Việt Nam (phẩy) hoặc kiểu máy (chấm). Sai thì trả NaN. */
export const docSo = (s: string) => (/^\s*-?\d*[.,]?\d+\s*$/.test(s) ? Number(s.trim().replace(',', '.')) : NaN);

const dHinh = nho((d: Hinh['dang']) => chuoiD(thanhDuong(d)));
/** Phần tô: chỉ các đường khép kín, hình gộp thì chỗ chồng nhau để rỗng. */
const dTo = nho((d: Hinh['dang']) => chuoiD(thanhDuong(d).filter((p) => p.kin)));
export const veHinh = (h: Hinh, mau = mauCua(h.mau).hex) =>
  (laChi(h) ? `<path d="${dHinh(h.dang)}" fill="${mauCua(h.to ?? MAU_CHI).hex}" stroke="${mau === mauCua(h.mau).hex ? '#6b7178' : mau}" stroke-width="1" vector-effect="non-scaling-stroke"/>` : (h.to && !khongCat(h) ? `<path class="to" d="${dTo(h.dang)}" fill="${mauCua(h.to).hex}" fill-rule="evenodd"/>` : '') + `<path d="${dHinh(h.dang)}" fill="none" stroke="${khongCat(h) ? '#8a6d1f' : mau}"${khongCat(h) ? ' stroke-dasharray="6 4"' : ''} stroke-width="${h.dang.loai === 'lo' ? 1 : 1.5}" vector-effect="non-scaling-stroke"/>`);

export function anhXem(tat: Hinh[], nhan: string): string {
  const ds = tat.filter((h) => !h.an), k = khungCua(ds);
  if (!k) return '<span class="mo">Bản vẽ trống</span>';
  const le = Math.max(k.w, k.h) * 0.03;
  return `<svg role="img" aria-label="${thoat(nhan)}" viewBox="${k.x - le} ${k.y - le} ${k.w + 2 * le} ${k.h + 2 * le}">${ds.map((h) => veHinh(h)).join('')}</svg>`;
}

let hen = 0;
export function bao(chu: string) {
  $('#bao').textContent = chu;
  clearTimeout(hen);
  hen = window.setTimeout(() => { $('#bao').textContent = ''; }, 6000);
}

/** Hộp hỏi. Trả về vị trí nút đã bấm (nút đầu là nút chính), hoặc -1 nếu đóng. */
/** Giờ và ngày, như 10:30 25-12. */
export const gioNgay = (l: number) => new Date(l).toLocaleString('vi-VN', { hour: '2-digit', minute: '2-digit', day: '2-digit', month: '2-digit' });
export const CHUA_GIU = ' Chưa giữ được bản cũ: quản trị cần dán quy tắc Firebase mới.';
export const hoi = (tieuDe: string, noiDung: string, nut: string[]) => hoiForm(tieuDe, `<p>${thoat(noiDung)}</p>`, nut);
/** Như `hoi` nhưng nội dung là HTML đã được thoát ký tự. */
export function hoiForm(tieuDe: string, html: string, nut: string[]): Promise<number> {
  const d = $<HTMLDialogElement>('#hoi');
  d.innerHTML = `<h2>${thoat(tieuDe)}</h2>${html}<form method="dialog" class="nhom">${
    nut.map((n, i) => `<button class="nut${i ? '' : ' chinh'}" value="${i}"${i ? '' : ' autofocus'}>${thoat(n)}</button>`).reverse().join('')}</form>`;
  d.returnValue = '';
  d.showModal();
  return new Promise((xong) => { d.onclose = () => xong(d.returnValue === '' ? -1 : +d.returnValue); });
}
