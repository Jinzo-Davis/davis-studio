// Ổ khóa cạnh ô Rộng, Cao như Corel, dùng chung cho mọi đối tượng. Mặc định mở.
let khoa = false;
try { khoa = localStorage.getItem('ds-khoa-ti-le') === '1'; } catch { /* máy không cho nhớ */ }
export const khoaTiLe = () => khoa;

/** Cỡ mới khi nhập một cạnh. Đang khóa thì cạnh kia tự theo. */
export function coMoi(k: { w: number; h: number }, o: 'w' | 'h', v: number): { w: number; h: number } {
  const kia = o === 'w' ? 'h' : 'w';
  return { w: k.w, h: k.h, [o]: v, ...(khoa && k[o] > 1e-6 ? { [kia]: (k[kia] * v) / k[o] } : {}) } as { w: number; h: number };
}
export const htmlKhoaTiLe = (tat = false) => `<button class="nut tile" data-tile data-giu="tile" aria-pressed="${khoa}" aria-label="Khóa tỉ lệ rộng và cao" title="${khoa ? 'Đang khóa: nhập một cạnh, cạnh kia tự theo. Bấm để mở.' : 'Đang mở: nhập riêng từng cạnh. Bấm để khóa.'}"${tat ? ' disabled' : ''}><svg viewBox="0 0 24 24" aria-hidden="true"><path d="M6 11h12v9H6z"/><path d="${khoa ? 'M9 11V8a3 3 0 0 1 6 0v3' : 'M9 11V7a3 3 0 0 1 5.8-1'}"/></svg></button>`;
export const nhacTiLe = () => `<p class="mo nho">${khoa ? 'Ổ khóa đang đóng: nhập một cạnh, cạnh kia tự theo.' : 'Ổ khóa đang mở: nhập riêng từng cạnh.'}</p>`;
export function ganKhoaTiLe(cot: HTMLElement, xong: () => void) {
  const b = cot.querySelector<HTMLElement>('[data-tile]');
  if (b) b.onclick = () => { khoa = !khoa; try { localStorage.setItem('ds-khoa-ti-le', khoa ? '1' : '0'); } catch { /* máy không cho nhớ */ } xong(); };
}
