// Ảnh gửi khách: tô màu da và nét khắc, lưu PNG hoặc chép để dán thẳng vào Zalo.
import { doSang, khongCat, sangToi, svgDemo, type KieuAnh } from '../../loi/anh-demo';
import type { Hinh } from '../../loi/hinh-hoc';
import { bv, dangChon, tenXuat } from './ban-ve';
import { $, bao, hoiForm, thoat } from './chung';
import { chuaDien } from './dien';
import { daHuy, luuAnh } from './tep';

const DA: [string, string][] = [['#1f1d1c', 'Đen'], ['#4a2f22', 'Nâu đậm'], ['#8a5530', 'Nâu bò'], ['#c08a52', 'Vàng bò'], ['#6e1f28', 'Đỏ đô'], ['#1f2f4d', 'Xanh navy'], ['#3f4f3a', 'Xanh rêu'], ['#7b7d80', 'Xám'], ['#e6ddcf', 'Kem']];
const nenKhac = (da: string) => (doSang(da) < 0.25 ? sangToi(da, 0.55) : sangToi(da, -0.6));
export const kieuGoc = (): KieuAnh => ({ da: '#8a5530', khac: nenKhac('#8a5530'), nen: '#ffffff', toKin: true });

export async function thanhAnh(ds: Hinh[], kieu: KieuAnh, canh: number, loai = 'image/png', chatLuong?: number): Promise<Blob> {
  const { svg, w, h } = svgDemo(ds, kieu, canh), url = URL.createObjectURL(new Blob([svg], { type: 'image/svg+xml' }));
  try {
    const i = new Image();
    i.src = url;
    await i.decode();
    const c = document.createElement('canvas');
    c.width = w; c.height = h;
    c.getContext('2d')!.drawImage(i, 0, 0, w, h);
    return await new Promise((xong, loi) => c.toBlob((b) => (b ? xong(b) : loi(new Error('Không tạo được ảnh.'))), loai, chatLuong));
  } finally { URL.revokeObjectURL(url); }
}

export async function anhKhach() {
  const tat = bv.hinh.filter((h) => !h.an && !khongCat(h)), chon = dangChon().filter((h) => !h.an && !khongCat(h));
  if (!tat.length) return bao('Bản vẽ chưa có hình nào.');
  let kieu = kieuGoc(), tuKhac = false;
  try { const k = JSON.parse(localStorage.getItem('ds-anh') ?? '{}'); if (/^#[0-9a-f]{6}$/.test(k.da)) kieu = { ...kieu, da: k.da, khac: nenKhac(k.da) }; } catch { /* dùng mặc định */ }
  const trong = chuaDien().length;
  const xong = hoiForm('Ảnh gửi khách', `<div class="anh-khach"><div id="axem"></div><div class="ben"><b>Màu da</b><div class="da">${DA.map(([m, t]) => `<button type="button" data-da="${m}" style="background:${m}" title="${t}" aria-label="${t}"></button>`).join('')}</div>
<label class="hang">Màu khác<input type="color" id="ada"></label><label class="hang">Màu nét khắc<input type="color" id="akhac"></label><label class="tich"><input type="checkbox" id="akin" checked><span>Tô kín hình khắc</span></label>
${chon.length ? `<label class="tich"><input type="checkbox" id="achon"><span>Chỉ ${chon.length} hình đang chọn</span></label>` : ''}${tat.some((h) => h.to) ? '<p class="mo nho">Hình đã tô màu thì giữ màu tô đó.</p>' : ''}${trong ? `<p class="canh">Còn ${trong} chỗ điền hình chưa có hình.</p>` : ''}
<button type="button" class="nut chinh" id="achep">Chép ảnh</button><button type="button" class="nut" id="aluu">Lưu ảnh PNG</button><p class="mo nho" id="akq" role="status">Chép ảnh rồi dán thẳng vào Zalo, Messenger.</p></div></div>`, ['Đóng']);
  const d = $<HTMLDialogElement>('#hoi'), o = (s: string) => $<HTMLInputElement>(s), kq = (s: string) => { if (d.open) $('#akq').textContent = s; };
  const ds = () => (document.querySelector<HTMLInputElement>('#achon')?.checked ? chon : tat);
  const ve = () => {
    o('#ada').value = kieu.da; o('#akhac').value = kieu.khac;
    d.querySelectorAll<HTMLElement>('[data-da]').forEach((b) => b.setAttribute('aria-pressed', String(b.dataset.da === kieu.da)));
    try { $('#axem').innerHTML = svgDemo(ds(), kieu, 900).svg; } catch (e) { $('#axem').innerHTML = `<p class="canh">${thoat((e as Error).message)}</p>`; }
  };
  const datDa = (da: string) => { kieu = { ...kieu, da, khac: tuKhac ? kieu.khac : nenKhac(da) }; localStorage.setItem('ds-anh', JSON.stringify({ da })); ve(); };
  d.querySelectorAll<HTMLElement>('[data-da]').forEach((b) => { b.onclick = () => datDa(b.dataset.da!); });
  o('#ada').oninput = () => datDa(o('#ada').value);
  o('#akhac').oninput = () => { tuKhac = true; kieu = { ...kieu, khac: o('#akhac').value }; ve(); };
  o('#akin').onchange = () => { kieu = { ...kieu, toKin: o('#akin').checked }; ve(); };
  document.querySelector<HTMLInputElement>('#achon')?.addEventListener('change', ve);
  $('#achep').onclick = async () => {
    // Đưa thẳng lời hứa vào bảng tạm: Safari chỉ cho chép ngay trong lúc bấm.
    try { await navigator.clipboard.write([new ClipboardItem({ 'image/png': thanhAnh(ds(), kieu, 2000) })]); kq('Đã chép ảnh. Mở Zalo rồi dán.'); } catch { kq('Trình duyệt không cho chép ảnh. Bấm Lưu ảnh PNG.'); }
  };
  $('#aluu').onclick = async () => {
    // Hỏi chỗ lưu phải ngay sau lần bấm, ảnh dựng rất nhanh nên vẫn kịp.
    try { await luuAnh(`${tenXuat()}.png`, await thanhAnh(ds(), kieu, 2000)); kq('Đã lưu ảnh.'); } catch (e) { if (!daHuy(e)) kq((e as Error).message); }
  };
  ve();
  await xong;
}
