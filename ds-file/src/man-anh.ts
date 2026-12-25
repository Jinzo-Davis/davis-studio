// Ảnh gửi khách: tô màu da và nét khắc, lưu PNG hoặc chép để dán thẳng vào Zalo.
import { doSang, giuCho, sangToi, svgDemo, type KieuAnh } from '../../loi/anh-demo';
import type { Hinh } from '../../loi/hinh-hoc';
import { bv, dangChon, hinhDemo, tenXuat } from './ban-ve';
import { $, bao, hoiForm, thoat } from './chung';
import { chuaDien } from './dien';
import { danhDau, doiMauDon } from './man-don';
import { docDon, dsMauDa } from './may-chu';
import { kieuDa, timMauDa, type MauDa } from '../../loi/mau-da';
import { daHuy, luuAnh } from './tep';

const XAM = '#e4e5e7', KHAC_XAM = '#1b1b1b';
const DA: [string, string][] = [[XAM, 'Xám demo'], ['#1f1d1c', 'Đen'], ['#4a2f22', 'Nâu đậm'], ['#8a5530', 'Nâu bò'], ['#c08a52', 'Vàng bò'], ['#6e1f28', 'Đỏ đô'], ['#1f2f4d', 'Xanh navy'], ['#3f4f3a', 'Xanh rêu'], ['#7b7d80', 'Xám'], ['#e6ddcf', 'Kem']];
const nenKhac = (da: string) => (da === XAM ? KHAC_XAM : doSang(da) < 0.25 ? sangToi(da, 0.55) : sangToi(da, -0.6));
export const kieuGoc = (): KieuAnh => ({ da: '#8a5530', khac: nenKhac('#8a5530'), nen: '#ffffff', toKin: true });

/** Kiểu ảnh demo của xưởng: sản phẩm tô xám, nét khắc đen. */
export const kieuDemo = (): KieuAnh => ({ da: XAM, khac: KHAC_XAM, nen: '#ffffff', toKin: true });

export interface ChuAnh { tren: string; mau: string; luuY: boolean }
/** Câu lưu ý dưới ảnh; phần đánh dấu true in màu đỏ. */
const LUU_Y: [string, boolean][][] = [
  [['Quý khách vui lòng ', false], ['kiểm tra kĩ', true], [' và ', false], ['xác nhận', true], [' nội dung demo.', false]],
  [['Mọi sai sót sau khi ', false], ['đã xác nhận demo', true], [' Davis xin phép ', false], ['không chịu trách nhiệm', true], ['.', false]],
];
/** Ảnh sản phẩm kèm tên ở trên, màu da và câu lưu ý ở dưới. */
export async function anhCoChu(ds: Hinh[], kieu: KieuAnh, chu: ChuAnh, canh: number): Promise<HTMLCanvasElement> {
  const { svg, w, h } = svgDemo(ds, kieu, canh), url = URL.createObjectURL(new Blob([svg], { type: 'image/svg+xml' }));
  try {
    const i = new Image();
    i.src = url;
    await i.decode();
    const W = Math.max(w, chu.luuY ? canh * 0.9 : chu.tren || chu.mau ? canh * 0.6 : 0), c = document.createElement('canvas'), g = c.getContext('2d')!, ho = getComputedStyle(document.body).fontFamily;
    const font = (co: number) => `400 ${co}px ${ho}`, to = canh * 0.04, nho = canh * 0.0245;
    // Chữ dài thì thu cỡ cho vừa bề ngang ảnh.
    const vua = (s: string, co: number) => { g.font = font(co); const r = g.measureText(s).width; return r > W * 0.94 ? (co * W * 0.94) / r : co; };
    const tren = chu.tren ? to * 1.9 : 0, mau = chu.mau ? to * 1.7 : 0, duoi = chu.luuY ? nho * 4.2 : 0;
    c.width = Math.round(W); c.height = Math.round(h + tren + mau + duoi);
    g.fillStyle = kieu.nen; g.fillRect(0, 0, c.width, c.height);
    g.drawImage(i, (c.width - w) / 2, tren, w, h);
    g.textBaseline = 'middle';
    const giua = (s: string, y: number) => { g.font = font(vua(s, to)); g.textAlign = 'center'; g.fillStyle = '#1b1b1b'; g.fillText(s, c.width / 2, y); };
    if (chu.tren) giua(chu.tren, tren * 0.65);
    if (chu.mau) giua(chu.mau, tren + h + mau * 0.35);
    if (chu.luuY) LUU_Y.forEach((dong, k) => {
      const co = vua(dong.map((d) => d[0]).join(''), nho);
      g.font = font(co); g.textAlign = 'left';
      let x = (c.width - dong.reduce((a, d) => a + g.measureText(d[0]).width, 0)) / 2;
      for (const [s, dam] of dong) { g.fillStyle = dam ? '#e30613' : '#1b1b1b'; g.fillText(s, x, tren + h + mau + nho * (1 + k * 1.6)); x += g.measureText(s).width; }
    });
    return c;
  } finally { URL.revokeObjectURL(url); }
}
const thanhPng = (c: HTMLCanvasElement) => new Promise<Blob>((xong, loi) => c.toBlob((b) => (b ? xong(b) : loi(new Error('Không tạo được ảnh.'))), 'image/png'));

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
  // Bản vẽ của đơn có cả phần cắt: ảnh chỉ lấy phần demo.
  const cuaKhach = hinhDemo(), lay = (h: Hinh) => !h.an && !giuCho(h) && (!cuaKhach?.size || cuaKhach.has(h.id)), tat = bv.hinh.filter(lay), chon = dangChon().filter(lay);
  if (!tat.length) return bao('Bản vẽ chưa có hình nào.');
  let kieu = kieuDemo(), tuKhac = false, chu: ChuAnh = { tren: '', mau: '', luuY: true };
  const don = bv.don?.phan === 'cat' ? undefined : bv.don;
  try { const k = JSON.parse(localStorage.getItem('ds-anh') ?? '{}'); if (typeof k.luuY === 'boolean') chu.luuY = k.luuY; if (/^#[0-9a-f]{6}$/.test(k.da)) kieu = { ...kieu, da: k.da, khac: nenKhac(k.da) }; } catch { /* dùng mặc định */ }
  const trong = chuaDien().length;
  const xong = hoiForm('Ảnh gửi khách', `<div class="anh-khach"><div id="axem"></div><div class="ben">${chon.length && chon.length < tat.length ? `<label class="tich"><input type="checkbox" id="achon"${chon.length > 1 ? ' checked' : ''}><span>Chỉ lấy ${chon.length} hình đang chọn, bỏ ${tat.length - chon.length} hình còn lại</span></label>` : chon.length || don ? '' : '<p class="mo nho">Bản vẽ có cả file cắt thì quét chọn vùng demo trước, ảnh chỉ lấy vùng đó.</p>'}<label class="o">Tên sản phẩm phía trên<input type="text" id="atren" maxlength="80" placeholder="Ví dụ: A3 - Galaxy Z Fold 8"></label><label class="o">Tên màu da phía dưới<input type="text" id="amau" maxlength="60" placeholder="Ví dụ: Xanh bóng đêm"></label><label class="tich"><input type="checkbox" id="aluuy"${chu.luuY ? ' checked' : ''}><span>Câu lưu ý xác nhận demo</span></label><b>Màu da thật trên Studio</b><div class="da-that" id="athat"><p class="mo nho">Đang tải màu da…</p></div><b>Màu tô phẳng</b><div class="da">${DA.map(([m, t]) => `<button type="button" data-da="${m}" style="background:${m}" title="${t}" aria-label="${t}"></button>`).join('')}</div>
<label class="hang">Màu khác<input type="color" id="ada"></label><label class="hang">Màu nét khắc<input type="color" id="akhac"></label><label class="tich"><input type="checkbox" id="akin" checked><span>Tô kín hình khắc</span></label>
${tat.some((h) => h.to) ? '<p class="mo nho">Hình đã tô màu thì giữ màu tô đó.</p>' : ''}${trong ? `<p class="canh">Còn ${trong} chỗ điền hình chưa có hình.</p>` : ''}
<div class="viec-anh"><button type="button" class="nut chinh" id="achep">Chép ảnh</button><button type="button" class="nut" id="aluu">Lưu ảnh PNG</button>${don ? '<button type="button" class="nut" id="adagui">Đánh dấu đã gửi khách</button>' : ''}<p class="mo nho" id="akq" role="status">Chép ảnh rồi dán thẳng vào Zalo, Messenger.</p></div></div></div>`, ['Đóng']);
  const d = $<HTMLDialogElement>('#hoi'), o = (s: string) => $<HTMLInputElement>(s), kq = (s: string) => { if (d.open) $('#akq').textContent = s; };
  const ds = () => (document.querySelector<HTMLInputElement>('#achon')?.checked ? chon : tat);
  const png = async () => thanhPng(await anhCoChu(ds(), kieu, chu, 2000)), nhoLai = () => { try { localStorage.setItem('ds-anh', JSON.stringify({ da: kieu.da, luuY: chu.luuY })); } catch { /* máy không cho nhớ */ } };
  let luot = 0, that = '', dsDa: MauDa[] = [], tuGo = false, daBam = false, mauDon = '', canLuu = '', luuMau: Promise<unknown> = Promise.resolve();
  const SAN = 'Chép ảnh rồi dán thẳng vào Zalo, Messenger.';
  const datTen = (ten: string) => { if (!tuGo) { chu = { ...chu, mau: ten }; o('#amau').value = ten; } };
  /** Đổi màu da của đơn theo màu vừa bấm. Bấm nhiều màu liên tiếp thì chỉ lưu màu cuối. */
  const doiDon = (ten: string) => {
    canLuu = ten;
    luuMau = luuMau.then(async () => {
      if (canLuu !== ten) return;
      try { await doiMauDon(ten); mauDon = ten; if (canLuu === ten) kq(`Đã đổi màu da của đơn sang ${ten}. Khách vào Xem demo sẽ thấy màu này.`); } catch (e) { if (canLuu === ten) kq((e as Error).message); }
    });
  };
  const phuDa = async (m: MauDa, bam: boolean) => {
    const l = ++luot;
    if (bam) daBam = true;
    that = m.id; veDa(); kq('Đang phủ màu da…'); datTen(m.ten);
    if (bam && don) doiDon(m.ten);
    try {
      const k = await kieuDa(m);
      if (l !== luot || !d.open) return;
      kieu = { ...k, toKin: kieu.toKin, ...(tuKhac ? { khac: kieu.khac } : {}) }; ve();
      if (!bam || !don) kq(SAN);
    } catch { if (l === luot) { that = ''; veDa(); kq('Không tải được ảnh da này. Kiểm tra mạng rồi thử lại.'); } }
  };
  const veDa = () => {
    $('#athat').innerHTML = dsDa.length ? dsDa.map((m) => `<button type="button" data-that="${thoat(m.id)}" title="${thoat(m.ten)}" aria-label="Da ${thoat(m.ten)}" aria-pressed="${m.id === that}" style="background-color:${m.hex}"></button>`).join('') : '<p class="mo nho">Chưa tải được màu da trên Studio.</p>';
    $('#athat').querySelectorAll<HTMLElement>('[data-that]').forEach((b) => {
      const m = dsDa.find((x) => x.id === b.dataset.that)!;
      if (m.img) b.style.backgroundImage = `url("${m.img.replace(/["\\\n]/g, '')}")`;
      b.onclick = () => void phuDa(m, true);
    });
  };
  dsMauDa().then((x) => { dsDa = x; if (d.open) veDa(); }, () => { if (d.open) veDa(); });
  const ve = () => {
    o('#ada').value = kieu.da; o('#akhac').value = kieu.khac;
    d.querySelectorAll<HTMLElement>('[data-da]').forEach((b) => b.setAttribute('aria-pressed', String(!that && b.dataset.da === kieu.da)));
    const l = ++luot;
    anhCoChu(ds(), kieu, chu, 1100).then((c) => { if (l === luot && d.open) $('#axem').replaceChildren(c); }, (e) => { if (l === luot && d.open) $('#axem').innerHTML = `<p class="canh">${thoat((e as Error).message)}</p>`; });
  };
  const datDa = (da: string) => { daBam = true; canLuu = ''; if (that) { that = ''; veDa(); } if (don) kq(`Màu tô phẳng chỉ đổi trên ảnh này. ${mauDon ? `Khách vào Xem demo vẫn thấy màu ${mauDon}` : 'Đơn chưa có màu da'}, muốn đổi thì chọn ở "Màu da thật".`); kieu = { ...kieu, anhDa: undefined, da, khac: tuKhac ? kieu.khac : nenKhac(da) }; nhoLai(); ve(); };
  d.querySelectorAll<HTMLElement>('[data-da]').forEach((b) => { b.onclick = () => datDa(b.dataset.da!); });
  o('#ada').oninput = () => datDa(o('#ada').value);
  o('#akhac').oninput = () => { tuKhac = true; kieu = { ...kieu, khac: o('#akhac').value }; ve(); };
  o('#akin').onchange = () => { kieu = { ...kieu, toKin: o('#akin').checked }; ve(); };
  document.querySelector<HTMLInputElement>('#achon')?.addEventListener('change', ve);
  $('#achep').onclick = async () => {
    // Đưa thẳng lời hứa vào bảng tạm: Safari chỉ cho chép ngay trong lúc bấm.
    try { await navigator.clipboard.write([new ClipboardItem({ 'image/png': png() })]); kq('Đã chép ảnh. Mở Zalo rồi dán.'); } catch { kq('Trình duyệt không cho chép ảnh. Bấm Lưu ảnh PNG.'); }
  };
  $('#aluu').onclick = async () => {
    // Hỏi chỗ lưu phải ngay sau lần bấm, ảnh dựng rất nhanh nên vẫn kịp.
    try { await luuAnh(`${tenXuat()}.png`, await png()); kq('Đã lưu ảnh.'); } catch (e) { if (!daHuy(e)) kq((e as Error).message); }
  };
  o('#atren').oninput = () => { chu = { ...chu, tren: o('#atren').value.trim() }; ve(); };
  o('#amau').oninput = () => { tuGo = true; chu = { ...chu, mau: o('#amau').value.trim() }; ve(); };
  o('#aluuy').onchange = () => { chu = { ...chu, luuY: o('#aluuy').checked }; nhoLai(); ve(); };
  let gui = false;
  document.querySelector<HTMLElement>('#adagui')?.addEventListener('click', () => { gui = true; d.close(); });
  // Mở lên là đúng màu đang ghi trong đơn, giống cái khách thấy.
  if (don) void docDon(don.ma).then(async (n) => {
    if (!n || n === 'khac') return;
    mauDon ||= n.mauDa;
    const m = timMauDa(await dsMauDa().catch(() => []), n.mauDa);
    if (!d.open || daBam) return;
    datTen(n.mauDa);
    if (m) await phuDa(m, false); else ve();
  }, () => {});
  ve();
  await xong;
  await luuMau;
  if (gui) await danhDau('dagui');
}
