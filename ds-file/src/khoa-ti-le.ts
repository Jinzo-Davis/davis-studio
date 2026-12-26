// Ổ khóa cạnh ô Rộng, Cao như Corel. Hình và ảnh nhớ riêng: hình mặc định mở, ảnh mặc định khóa.
type Loai = 'hinh' | 'anh';
const nho: Record<Loai, boolean> = { hinh: false, anh: true };
try { const k = JSON.parse(localStorage.getItem('ds-ti-le') ?? '{}'); for (const l of ['hinh', 'anh'] as const) if (typeof k?.[l] === 'boolean') nho[l] = k[l]; } catch { /* máy không cho nhớ */ }
export const khoaTiLe = (l: Loai) => nho[l];
export const maKhoaTiLe = () => `${nho.hinh}${nho.anh}`;

/** Cỡ mới khi nhập một cạnh. Đang khóa thì cạnh kia tự theo. */
export function coMoi(l: Loai, k: { w: number; h: number }, o: 'w' | 'h', v: number): { w: number; h: number } {
  const kia = o === 'w' ? 'h' : 'w';
  return { ...k, [o]: v, ...(nho[l] && k[o] > 1e-6 ? { [kia]: (k[kia] * v) / k[o] } : {}) } as { w: number; h: number };
}
export const htmlKhoaTiLe = (l: Loai, tat = false) => `<button class="nut tile" data-tile="${l}" data-giu="tile" aria-pressed="${nho[l]}" aria-label="Khóa tỉ lệ rộng và cao" title="${nho[l] ? 'Đang khóa: nhập một cạnh, cạnh kia tự theo. Bấm để mở.' : 'Đang mở: nhập riêng từng cạnh. Bấm để khóa.'}"${tat ? ' disabled' : ''}><svg viewBox="0 0 24 24" aria-hidden="true"><path d="M6 11h12v9H6z"/><path d="${nho[l] ? 'M9 11V8a3 3 0 0 1 6 0v3' : 'M9 11V7a3 3 0 0 1 5.8-1'}"/></svg></button>`;
export const nhacTiLe = (l: Loai) => `<p class="mo nho">${nho[l] ? 'Ổ khóa đang đóng: nhập một cạnh, cạnh kia tự theo.' : 'Ổ khóa đang mở: nhập riêng từng cạnh.'}</p>`;
export function ganKhoaTiLe(cot: HTMLElement, xong: () => void) {
  cot.querySelectorAll<HTMLElement>('[data-tile]').forEach((b) => {
    b.onclick = () => { const l = b.dataset.tile as Loai; nho[l] = !nho[l]; try { localStorage.setItem('ds-ti-le', JSON.stringify(nho)); } catch { /* máy không cho nhớ */ } xong(); };
  });
}
