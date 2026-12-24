// Bảng chọn font: xem trước bằng chính chữ đang gõ.
import type { DangChu } from '../../loi/hinh-hoc';
import { chuoiD, khungDuong } from '../../loi/hinh-hoc';
import { $, bao, hoi, hoiForm, thoat } from './chung';
import { kieuGan, layFont, LOAI_FONT, moiFont, timFont, type FontMeta } from './kho-font';

const docGhim = (): string[] => { try { return JSON.parse(localStorage.getItem('ds-ghim') ?? '[]'); } catch { return []; } };
/** Kho xưởng: chỉ có khi đã đăng nhập. */
export const khoXuong: { them?: () => void; xoa?: (f: FontMeta) => Promise<void>; loi?: string } = {};

export async function veMau(id: string, ten: string, chu: string): Promise<string> {
  const [p, { dungChu }] = await Promise.all([layFont(id, ten), import('../../loi/chu')]);
  return mau(p, dungChu, chu);
}
export function mau(p: Awaited<ReturnType<typeof layFont>>, dungChu: typeof import('../../loi/chu').dungChu, nd: string): string {
  const d: DangChu = { loai: 'chu', nd: nd.slice(0, 30), font: { id: '', ten: '' }, co: 20, can: 'trai', gian: 0, dong: 1.6, xep: { kieu: 'thang' }, mt: [1, 0, 0, 1, 0, 0], duong: [] };
  const q = dungChu(p, d), k = khungDuong(q.duong);
  const thieu = q.thieu.length ? `<span class="thieu">Thiếu: ${thoat(q.thieu.join(' '))}</span>` : '';
  if (!k) return thieu;
  // Cùng một cỡ cho mọi font; chữ dài thì thu lại cho vừa.
  const y = Math.min(-32, k.y), h = Math.max(44, k.y + k.h - y);
  return `<svg aria-hidden="true" preserveAspectRatio="xMinYMid meet" viewBox="${k.x} ${y} ${k.w} ${h}"><path d="${chuoiD(q.duong)}" fill="#1b1e21"/></svg>${thieu}`;
}

export async function chonFont(dangDung: string, nd: string): Promise<FontMeta | null> {
  const goc = timFont(dangDung), chu = nd || 'Nguyễn Văn Ánh';
  let tim = '', loai = '', duDau = false, chon: FontMeta | null = null, sau: (() => void) | null = null; // việc làm sau khi hộp này đã đóng hẳn
  const xong = hoiForm('Chọn font', `<div class="kho-font"><div class="hang loc"><input type="search" id="ftim" placeholder="Tìm tên font" aria-label="Tìm tên font" autocomplete="off"><select id="floai" aria-label="Lọc theo kiểu"><option value="">Tất cả kiểu</option>${Object.entries(LOAI_FONT).map(([k, t]) => `<option value="${k}">${t}</option>`).join('')}</select>
<label class="tich"><input type="checkbox" id="fdau"><span>Đủ dấu tiếng Việt</span></label>${khoXuong.them ? '<button type="button" class="nut" id="fthem">Thêm font</button>' : ''}</div>${khoXuong.loi ? `<p class="canh">${thoat(khoXuong.loi)}</p>` : ''}<ul class="fds"></ul></div>`, ['Đóng']);
  const d = $<HTMLDialogElement>('#hoi'), ul = d.querySelector('ul')!;
  // Vẽ mẫu lần lượt, chỉ những dòng đang nhìn thấy.
  let hang: HTMLElement[] = [], chay = false;
  const xem = new IntersectionObserver((ds) => { for (const e of ds) if (e.isIntersecting) { xem.unobserve(e.target); hang.push(e.target as HTMLElement); } void ve(); }, { root: ul, rootMargin: '120px' });
  async function ve() {
    if (chay) return;
    chay = true;
    while (hang.length && d.open) {
      const e = hang.shift()!;
      if (!e.isConnected) continue;
      try { e.innerHTML = await veMau(e.dataset.mau!, e.dataset.ten!, chu); } catch (x) { e.innerHTML = `<span class="thieu">${thoat((x as Error).message)}</span>`; }
      await new Promise((r) => setTimeout(r));
    }
    chay = false;
  }
  function veDs() {
    const ghim = docGhim(), ho = [...new Set(moiFont().map((f) => f.ho))].map((h) => kieuGan(h, goc?.dam ?? false, goc?.nghieng ?? false)!)
      .filter((f) => f.ho.toLowerCase().includes(tim) && (!loai || f.loai === loai) && (!duDau || f.duDau));
    ho.sort((a, b) => Number(ghim.includes(b.ho)) - Number(ghim.includes(a.ho)));
    hang = [];
    ul.innerHTML = ho.map((f) => `<li${f.ho === goc?.ho ? ' class="dang"' : ''}><button type="button" class="fchon" data-id="${thoat(f.id)}"><span class="ften">${thoat(f.ho)}<small>${LOAI_FONT[f.loai] ?? ''}${f.duDau ? '' : ', không đủ dấu'}</small></span><span class="fmau" data-mau="${thoat(f.id)}" data-ten="${thoat(f.ho)}"></span></button><button type="button" class="nut" data-ghim="${thoat(f.ho)}" aria-pressed="${ghim.includes(f.ho)}">${ghim.includes(f.ho) ? 'Bỏ ghim' : 'Ghim'}</button>${khoXuong.xoa && f.loai === 'xuong' ? `<button type="button" class="nut" data-xoa="${thoat(f.id)}">Xóa</button>` : ''}</li>`).join('') || '<li class="mo">Không có font nào khớp.</li>';
    ul.querySelectorAll('.fmau').forEach((e) => xem.observe(e));
  }
  ul.onclick = (ev) => {
    const b = (ev.target as Element).closest('button');
    if (b?.dataset.id) { chon = timFont(b.dataset.id) ?? null; d.close('0'); }
    if (b?.dataset.ghim) { const g = docGhim(), h = b.dataset.ghim; localStorage.setItem('ds-ghim', JSON.stringify(g.includes(h) ? g.filter((x) => x !== h) : [...g, h])); veDs(); }
    if (b?.dataset.xoa) { const f = timFont(b.dataset.xoa)!; sau = () => void hoiXoa(f); d.close(); }
  };
  $<HTMLInputElement>('#ftim').oninput = (e) => { tim = (e.target as HTMLInputElement).value.trim().toLowerCase(); veDs(); };
  $<HTMLSelectElement>('#floai').onchange = (e) => { loai = (e.target as HTMLSelectElement).value; veDs(); };
  $<HTMLInputElement>('#fdau').onchange = (e) => { duDau = (e.target as HTMLInputElement).checked; veDs(); };
  document.getElementById('fthem')?.addEventListener('click', () => { sau = khoXuong.them!; d.close(); });
  veDs();
  $('#ftim').focus();
  await xong;
  xem.disconnect();
  (sau as (() => void) | null)?.();
  return chon;
}
async function hoiXoa(f: FontMeta) {
  if (await hoi('Xóa font khỏi kho?', `Mọi người sẽ không dùng được ${f.ho}${f.dam ? ' Đậm' : ''}${f.nghieng ? ' Nghiêng' : ''} nữa. Bản vẽ cũ vẫn hiện và xuất đúng.`, ['Xóa font', 'Giữ lại']) !== 0) return;
  try { await khoXuong.xoa!(f); bao(`Đã xóa ${f.ho} khỏi kho.`); } catch (e) { bao((e as Error).message); }
}
