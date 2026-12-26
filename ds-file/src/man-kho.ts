// Kho thiết kế chung: cây thư mục, tìm, mở bản sao, sửa file gốc, bản cũ, thùng rác, đưa file vào.
import { dauKhu, dauMan } from './dau';
import { docDau } from '../../loi/chuyen-kho';
import { khongDau } from '../../loi/hinh-hoc';
import { docGiong, docSvg, ghiSvg, type Giong } from '../../loi/svg';
import { baoAnhLoi, bv, daLuuKho, daSuaNet, luuAnhTheo, giuBan, moCuaKho, moNhapNgoai, noiKho, type CuaKho } from './ban-ve';
import { $, bao, gioNgay, hoi, hoiForm, thoat } from './chung';
import { dayAnhCdr } from './anh-cdr';
import { toi } from './dang-nhap';
import { anhCat } from './man-kho-cat';
import { hoiThayFont } from './man-thay-font';
import * as kho from './may-chu-kho';
import { khoDoc, khoGhi } from './tep';

type Tk = kho.Tk;
type ThuMuc = kho.ThuMuc;
const gon = (s: string) => khongDau(s).toLowerCase().replace(/[^a-z0-9]+/g, '');
const soTen = new Intl.Collator('vi', { numeric: true, sensitivity: 'base' });
const theoTen = (a: { ten: string }, b: { ten: string }) => soTen.compare(a.ten, b.ten);
const nhacQuyen = (s: string) => (toi?.quanTri && /quyền/.test(s) ? 'Kho thiết kế chưa mở: chưa dán quy tắc mới vào Firebase (xem docs/DS-FILE-THU-KHO-THIET-KE.md).' : s);
/** Việc cần xem lại, trừ phần chữ: chữ và font thiếu được nhắc lúc mở file, không nhắc trong kho. */
export const boChu = (s: string) => s.split('; ').filter((x) => x && !/^(thiếu font |\d+ chữ dựng lại$)/.test(x)).join('; ');
/** Ghi chú của file còn thiếu ảnh chèn trong .cdr. Đưa ảnh lên xong thì bỏ, nên đứt giữa chừng vẫn biết file nào thiếu. */
export const choLay = (xem: string, n = 0) => (n ? [xem, `chưa lấy ${n} ảnh`].filter(Boolean).join('; ') : xem);
export const thieuAnh = (xem: string) => /(^|; )(bỏ|chưa lấy) \d+ ảnh(;|$)/.test(xem);
const canXem = (t: Tk) => (t.xem ? boChu(t.xem) : '');
const coHinh = () => bv.hinh.some((h) => !h.an) || (bao('Bản vẽ chưa có hình nào.'), false);

// ---- Danh sách nhớ trong máy, mỗi lần chỉ hỏi máy chủ phần vừa đổi
export let tep: Tk[] | null = null, muc: ThuMuc[] = [];
let dangTai: Promise<void> | null = null;
async function napNho() {
  if (tep) return;
  [tep, muc] = await Promise.all([khoDoc<Tk[]>('dsTk').then((x) => x ?? []), khoDoc<ThuMuc[]>('dsTm').then((x) => x ?? [])]).catch(() => [[], []] as [Tk[], ThuMuc[]]);
}
export const lamMoi = (dem?: (n: number) => void) => (dangTai ??= (async () => {
  await napNho();
  const [t, m] = await Promise.all([kho.dsTk(tep!, dem), kho.dsThuMuc(muc)]), khac = (a: { id: string; luc: number }[], b: { id: string; luc: number }[]) => { const c = new Map(b.map((x) => [x.id, x.luc])); return a.length !== b.length || a.some((x) => c.get(x.id) !== x.luc); };
  const ghiT = khac(t, tep!), ghiM = khac(m, muc);
  tep = t; muc = m;
  if (ghiT) await khoGhi('dsTk', t).catch(() => {});
  if (ghiM) await khoGhi('dsTm', m).catch(() => {});
})().finally(() => { dangTai = null; }));

// ---- Cây thư mục
interface Cay { con: Map<string, ThuMuc[]>; ten: Map<string, ThuMuc> }
const laGoc = (id: string): id is keyof typeof kho.GOC => id in kho.GOC;
export function dungCay(): Cay {
  const ten = new Map(muc.filter((m) => !m.xoa).map((m) => [m.id, m])), con = new Map<string, ThuMuc[]>();
  // Thư mục cha đã bị xóa, hoặc hai người chuyển chéo nhau thành vòng: đưa ra gốc để không thư mục nào bị khuất.
  const lac = (m: ThuMuc) => { const qua = new Set<string>(); for (let x: ThuMuc | undefined = m; x; x = ten.get(x.cha)) { if (qua.has(x.id)) return true; qua.add(x.id); if (laGoc(x.cha)) return false; } return true; };
  for (const m of ten.values()) if (!laGoc(m.cha) && (!ten.has(m.cha) || lac(m))) ten.set(m.id, { ...m, cha: 'mau' });
  for (const m of ten.values()) con.set(m.cha, [...(con.get(m.cha) ?? []), m]);
  for (const ds of con.values()) ds.sort(theoTen);
  return { con, ten };
}
const tenMuc = (c: Cay, id: string) => (laGoc(id) ? kho.GOC[id] : c.ten.get(id)?.ten ?? kho.GOC.mau);
/** Từ gốc tới thư mục. */
function duongToi(c: Cay, id: string): string[] {
  const ra: string[] = [];
  for (let x = laGoc(id) || c.ten.has(id) ? id : 'mau'; ; x = c.ten.get(x)!.cha) { ra.unshift(x); if (laGoc(x)) return ra; }
}
export const chuDuong = (c: Cay, id: string) => duongToi(c, id).map((x) => tenMuc(c, x)).join(' / ');
const nhanh = (c: Cay, id: string): string[] => [id, ...(c.con.get(id) ?? []).flatMap((m) => nhanh(c, m.id))];
const cuaMuc = (c: Cay, t: Tk) => (laGoc(t.tm) || c.ten.has(t.tm) ? t.tm : 'mau');
function chonMuc(c: Cay, dang: string, tru = new Set<string>()): string {
  const d = (id: string, sau: number): string => (tru.has(id) ? '' : `<option value="${id}"${id === dang ? ' selected' : ''}>${'&nbsp;'.repeat(sau * 4)}${thoat(tenMuc(c, id))}</option>${(c.con.get(id) ?? []).map((m) => d(m.id, sau + 1)).join('')}`);
  return d('mau', 0) + d('don', 0);
}
const trungTen = (c: Cay, tm: string, ten: string, tru = '') => tep!.find((t) => !t.xoa && t.id !== tru && cuaMuc(c, t) === tm && gon(t.ten) === gon(ten));

// ---- Lưu
export const noiDung = async (hinh: typeof bv.hinh, giong: Giong): Promise<kho.NoiDungTk> => ({ svg: ghiSvg(hinh, giong), anh: await anhCat(hinh) });
const khongLuu = (e: unknown) => hoi('Chưa lưu được vào kho', `${nhacQuyen((e as Error).message)} Bản vẽ vẫn còn nguyên trên màn hình.`, ['Đã hiểu']);
noiKho.xuat = (ghi) => {
  const k = bv.kho ?? bv.tuKho;
  if (k) void kho.ghiXuat(k.id, k.ten, ghi, toi!).catch(() => {});
};
noiKho.luu = async () => {
  const k = bv.kho!, { hinh, giong } = bv, chiAnh = !daSuaNet();
  if (!coHinh()) return false;
  try {
    const nd = await noiDung(hinh, giong);
    for (let tu = k.ban; ;) {
      bao('Đang lưu vào kho…');
      try {
        // Chỉ đổi ảnh thì không tạo bản mới, để bản trước vẫn còn nguyên.
        const ban = chiAnh ? tu : await kho.luuTk(k.id, tu, nd, toi!), a = await luuAnhTheo({ kho: k }, k.ten);
        daLuuKho({ ...k, ban }, hinh, giong, a);
        bao(`Đã lưu đè "${k.ten}" trong kho.${a.nhac}`);
        await baoAnhLoi(a);
        return true;
      } catch (e) {
        if (!(e instanceof kho.LechBan)) throw e;
        const n = e.nay, con = n && !n.xoa;
        const c = await hoi(con ? 'File này vừa có người khác sửa' : 'File này không còn trong kho', con ? `${n.tenSua} đã lưu file này lúc ${gioNgay(n.suaLuc)}, sau khi mình mở. Nên lưu thành file mới để không mất phần của ai.` : n?.xoa === 'rac' ? `${n.tenXoa} đã bỏ file này vào thùng rác.` : 'File này đã bị xóa hẳn.', con ? ['Lưu thành file mới', 'Ghi đè', 'Hủy'] : ['Lưu thành file mới', 'Hủy']);
        if (con && c === 1) { tu = n.ban; continue; }
        if (c !== 0) return false;
        const ten = `${k.ten} (${toi!.ten})`.slice(0, 200);
        const moi: CuaKho = { ...(await kho.themTk({ ten, tm: n?.tm ?? 'mau' }, nd, toi!)), ten, cua: true }, a = await luuAnhTheo({ kho: moi }, ten, true);
        daLuuKho(moi, hinh, giong, a);
        bao(`Đã lưu thành file mới "${ten}", cùng thư mục với file cũ.${a.nhac}`);
        await baoAnhLoi(a);
        return true;
      }
    }
  } catch (e) { await khongLuu(e); return false; }
};
let mucGan = 'mau';
noiKho.duocNas = () => !!toi?.quanLy;
noiKho.duocDe = (k) => !!toi?.quanLy || !!k.cua;
noiKho.moi = async (): Promise<boolean> => {
  if (!coHinh()) return false;
  const { hinh, giong } = bv;
  let ten = bv.ten, tm = mucGan, nhac = '';
  try { await lamMoi(); } catch (e) { await khongLuu(e); return false; }
  for (;;) {
    const c = dungCay();
    const g = await hoiForm('Lưu vào Kho thiết kế', `<label class="o">Tên file<input type="text" id="kten" maxlength="200" autocomplete="off" value="${thoat(ten)}"></label><label class="o">Thư mục<select id="ktm">${chonMuc(c, tm)}</select></label>${nhac ? `<p class="canh" role="alert">${thoat(nhac)}</p>` : ''}`, ['Lưu vào kho', 'Hủy']);
    if (g !== 0) return false;
    ten = $<HTMLInputElement>('#kten').value.trim(); tm = $<HTMLSelectElement>('#ktm').value;
    if (!ten) { nhac = 'Nhập tên file.'; continue; }
    const cu = trungTen(c, tm, ten);
    let de = false;
    if (cu) {
      const duocDe = toi!.quanLy || cu.sua === toi!.uid;
      const h = await hoi('Thư mục này đã có file cùng tên', `"${cu.ten}", ${cu.tenSua} lưu lúc ${gioNgay(cu.suaLuc)}. ${duocDe ? 'Lưu đè thì vẫn lấy lại được bản trước.' : 'Đặt tên khác để giữ file đó nguyên.'}`, duocDe ? ['Đặt tên khác', 'Lưu đè file đó', 'Hủy'] : ['Đặt tên khác', 'Hủy']);
      if (h === 0) { nhac = 'Đặt tên khác cho file này.'; continue; }
      if (h !== 1 || !duocDe) return false;
      de = true;
    }
    try {
      bao('Đang lưu vào kho…');
      const nd = await noiDung(hinh, giong), k: CuaKho = de ? { id: cu!.id, ten: cu!.ten, cua: true, ban: await kho.luuTk(cu!.id, cu!.ban, nd, toi!) } : { ...(await kho.themTk({ ten, tm }, nd, toi!)), ten, cua: true };
      const a = await luuAnhTheo({ kho: k }, k.ten, !de);
      mucGan = tm;
      daLuuKho(k, hinh, giong, a);
      bao(`Đã lưu "${k.ten}" vào ${chuDuong(c, tm)}.${bv.don || bv.demo ? '' : ' Sửa tiếp thì bấm Ctrl+S là lưu vào file này.'}${a.nhac}`);
      await baoAnhLoi(a);
      return true;
    } catch (e) {
      nhac = e instanceof kho.LechBan ? 'File đó vừa có người khác đổi. Bấm lưu lại để xem bản mới nhất.' : `Chưa lưu được. ${nhacQuyen((e as Error).message)}`;
      if (e instanceof kho.LechBan) await lamMoi().catch(() => {});
    }
  }
};
export const luuVaoKho = () => giuBan(noiKho.moi);

// ---- Ảnh nhỏ: mỗi bản một ảnh không đổi, nhớ luôn trong máy
async function anhCua(t: { id: string; ban: string }): Promise<Blob | null> {
  const k = `tkanh:${t.ban}`, cu = await khoDoc<Uint8Array<ArrayBuffer>>(k).catch(() => undefined);
  if (cu) return new Blob([cu]);
  const b = await kho.anhBan(t.id, t.ban);
  if (!b) return null;
  await khoGhi(k, b).catch(() => {});
  return new Blob([b]);
}

/** Bản trước lần sửa gần nhất: xem, hoặc lấy lại. */
export async function manBanKho(t: { id: string; ten: string }, quayLai: () => void, veLai: () => void) {
  $('#app').innerHTML = `${dauMan('Bản trước', '', 'Kho thiết kế')}
<div class="than"><main class="mo-file"><div class="hang"><h1>Bản trước: ${thoat(t.ten)}</h1></div><p class="mo">App giữ một bản trước lần sửa gần nhất. Một người lưu nhiều lần trong ngày vẫn tính là một lần sửa.</p><p class="canh" id="dloi" hidden></p><div id="nd"><p class="mo">Đang tải…</p></div></main></div>`;
  $('#ve').onclick = quayLai;
  const nd = $('#nd'), loi = (s: string) => { if (nd.isConnected) { $('#dloi').textContent = s; $('#dloi').hidden = !s; } };
  let ban = false, anh: string[] = [];
  const lam = async (f: () => Promise<unknown>) => { if (ban) return; ban = true; loi(''); try { await f(); } catch (e) { loi(nhacQuyen((e as Error).message)); } finally { ban = false; } };
  async function tai() {
    const { nay, ds } = await kho.haiBan(t.id);
    if (!nd.isConnected) return;
    anh.forEach(URL.revokeObjectURL);
    anh = ds.map((b) => URL.createObjectURL(new Blob([b.anh])));
    nd.innerHTML = ds.length ? `<div class="luoi-the">${ds.map((b, i) => `<div class="the demo"><div class="mo1"><span class="hinh"><img alt="" src="${anh[i]}"></span><span class="chu"><b>${gioNgay(b.luc)}</b><span class="mo nho">${thoat(b.tenSua)}${b.id === nay?.ban ? ', <b class="ngang">bản đang dùng</b>' : ''}</span></span></div><div class="viec"><button class="nut" data-xem="${i}">Mở ra xem</button>${b.id === nay?.ban || nay?.xoa ? '' : `<button class="nut" data-kp="${i}">Lấy lại bản này</button>`}</div></div>`).join('')}</div>${ds.length < 2 ? '<p class="mo">File này chưa bị lưu đè lần nào.</p>' : ''}` : '<div class="trong"><p>File này không còn trong kho.</p></div>';
    nd.querySelectorAll<HTMLElement>('[data-xem]').forEach((e) => { e.onclick = () => void lam(async () => {
      const b = ds[+e.dataset.xem!], gio = gioNgay(b.luc), svg = await kho.moTk(t, b.id, toi!, `Bản lưu lúc ${gio}`);
      if (await moNhapNgoai(`${t.ten} (bản ${gio.replace(':', 'h')})`, docSvg(svg), docGiong(svg), true, { id: t.id, ten: t.ten, ban: b.id })) { veLai(); bao('Đây là bản để xem. File trong kho không đổi.'); }
    }); });
    nd.querySelectorAll<HTMLElement>('[data-kp]').forEach((e) => { e.onclick = () => void lam(async () => {
      const b = ds[+e.dataset.kp!], gio = gioNgay(b.luc);
      if ((await hoi('Lấy lại bản này?', `Bản lưu lúc ${gio} của ${b.tenSua} sẽ thành bản đang dùng của "${t.ten}". Bản hiện nay thành bản trước.`, ['Lấy lại', 'Hủy'])) !== 0) return;
      await kho.dungBanCu(t.id, b.id, `Lấy lại bản lưu lúc ${gio}`, toi!);
      bao(`Đã lấy lại bản lưu lúc ${gio}.`);
      await tai();
    }); });
  }
  await lam(tai);
  if (nd.isConnected && !$('#dloi').hidden) nd.innerHTML = '';
}

// ---- Màn chính
const MOI_LAN = 60, TOI_DA_VAO = 100;
/** Nhớ chỗ đang đứng để quay lại không phải tìm lại từ đầu. */
let dangO = 'mau', chuTim = '', moRong = new Set<string>(['mau', 'don']);
type Che = 'muc' | 'rac' | 'xem';
let che: Che = 'muc';
/** Bốn kiểu hiện như Finder, nhớ theo máy. */
type Kieu = 'bt' | 'ds' | 'cot' | 'tv';
type XepTheo = 'ten' | 'ai' | 'luc';
const KIEU: Record<Kieu, [string, string]> = { bt: ['Biểu tượng', 'M4 4h6v6H4zM14 4h6v6h-6zM4 14h6v6H4zM14 14h6v6h-6z'], ds: ['Danh sách', 'M4 6h16M4 12h16M4 18h16'], cot: ['Cột', 'M4 4h16v16H4zM9.3 4v16M14.6 4v16'], tv: ['Thư viện', 'M4 4h16v10H4zM4 18h3M10.5 18h3M17 18h3'] };
const XEP: Record<string, string> = { 'ten+': 'Tên A đến Z', 'ten-': 'Tên Z đến A', 'luc-': 'Mới nhất trước', 'luc+': 'Cũ nhất trước', 'ai+': 'Người sửa' };
let kieu: Kieu = 'bt', xep: { k: XepTheo; xuoi: boolean } = { k: 'ten', xuoi: true }, chon = '';
try { const k = JSON.parse(localStorage.getItem('ds-kho-kieu') ?? '{}'); if (k.kieu in KIEU) kieu = k.kieu; if (`${k.k}${k.xuoi ? '+' : '-'}` in XEP) xep = { k: k.k, xuoi: k.xuoi }; } catch { /* dùng kiểu mặc định */ }
const nhoKieu = () => { try { localStorage.setItem('ds-kho-kieu', JSON.stringify({ kieu, ...xep })); } catch { /* máy không cho nhớ */ } };
const theoXep = (a: Tk, b: Tk) => (xep.k === 'luc' ? (a.xoa ? a.xoaLuc - b.xoaLuc : a.suaLuc - b.suaLuc) : xep.k === 'ai' ? soTen.compare(a.xoa ? a.tenXoa : a.tenSua, b.xoa ? b.tenXoa : b.tenSua) : 0) * (xep.xuoi ? 1 : -1) || theoTen(a, b) * (xep.k === 'ten' && !xep.xuoi ? -1 : 1);

const QUA_HAN = 36 * 3600_000;
/** Dòng báo cho chủ xưởng và admin. */
function chuSaoLuu(x: { tot: number; luc: number; so: number; xoa: number; loi: string; nhac: string }): { chu: string; xau: boolean } {
  const tot = x.tot ? `Bản sao gần nhất: ${gioNgay(x.tot)}.` : 'Chưa có bản sao nào.';
  if (x.loi) return { chu: `Sao lưu về NAS bị lỗi lúc ${gioNgay(x.luc)}: ${x.loi} ${tot}`, xau: true };
  if (Date.now() - x.tot > QUA_HAN) return { chu: `Đã quá 36 giờ chưa sao lưu về NAS. ${tot} Kiểm tra NAS có bật và có mạng không.`, xau: true };
  if (x.xoa > 200 && x.xoa > x.so * 0.05) return { chu: `Đêm qua có ${x.xoa.toLocaleString('vi-VN')} mục bị xóa khỏi app, nhiều hơn bình thường. Bản sao cũ trên NAS vẫn còn đủ. ${tot}`, xau: true };
  return { chu: `Đã sao lưu về NAS lúc ${gioNgay(x.tot)}.${x.nhac ? ` ${x.nhac}` : ''}`, xau: !!x.nhac };
}

export async function manKho(veLai: () => void) {
  $('#app').innerHTML = `${dauKhu('khotk', `${toi!.quanTri ? '<button id="nky">Nhật ký</button>' : ''}${toi!.quanLy ? '<button id="chuyen">Chuyển từ thư mục</button><button id="vao" class="chinh">Đưa file vào kho</button>' : ''}`)}
<div class="than"><nav class="muc cay" aria-label="Thư mục trong kho"></nav><main class="mo-file kho-tk"><div class="hang"><h1 id="td"></h1><input type="search" id="tim" placeholder="Tìm tên hoặc mã trong cả kho" aria-label="Tìm tên hoặc mã trong cả kho" value="${thoat(chuTim)}"></div><div class="hang"><div class="nhom" id="vmuc"></div><div class="hien"><label>Xếp <select id="xep">${Object.entries(XEP).map(([k, s]) => `<option value="${k}">${s}</option>`).join('')}</select></label><div class="kieu-hien" role="group" aria-label="Kiểu hiện">${(Object.keys(KIEU) as Kieu[]).map((k) => `<button data-kieu="${k}" title="${KIEU[k][0]}"><svg viewBox="0 0 24 24" aria-hidden="true"><path d="${KIEU[k][1]}"/></svg><span>${KIEU[k][0]}</span></button>`).join('')}</div></div></div><p class="canh" id="dloi" hidden></p><p id="slu" hidden></p><p class="mo" id="dem" role="status">Đang tải…</p><div id="nd"></div></main></div>`;
  $('#ve').onclick = veLai;
  const nd = $('#nd'), con = () => nd.isConnected, loi = (s: string) => { if (con()) { $('#dloi').textContent = s; $('#dloi').hidden = !s; } };
  const lai = () => void manKho(veLai);
  if (toi!.quanLy) void kho.tinhSaoLuu().then((x) => { if (!x || !con()) return; const c = chuSaoLuu(x); $('#slu').textContent = c.chu; $('#slu').className = c.xau ? 'canh' : 'mo'; $('#slu').hidden = false; }, () => { /* chưa dán quy tắc, hoặc mất mạng */ });
  let cay = dungCay(), loc: Tk[] = [], hien = 0, ban = false, anh: string[] = [];
  const lam = async (f: () => Promise<unknown>) => { if (ban) return; ban = true; loi(''); try { await f(); } catch (e) { loi(nhacQuyen((e as Error).message)); } finally { ban = false; } };
  /** Làm xong một việc thì lấy phần vừa đổi rồi vẽ lại. Việc đã xong mà mất mạng lúc này thì vẫn là đã xong. */
  const xong = async (s: string) => { await lamMoi().catch(() => {}); ve(); bao(s); };

  const nhin = new IntersectionObserver((ds) => { for (const e of ds) if (e.isIntersecting) { nhin.unobserve(e.target); void (async () => {
    const i = e.target as HTMLImageElement, b = await anhCua({ id: i.dataset.anh!, ban: i.dataset.ban! }).catch(() => null);
    if (b && i.isConnected) anh.push((i.src = URL.createObjectURL(b)));
  })(); } }, { root: $('.kho-tk'), rootMargin: '300px' });
  const het = new IntersectionObserver((ds) => { if (ds.some((e) => e.isIntersecting)) them(); }, { root: $('.kho-tk'), rootMargin: '600px' });

  const nutViec = (t: Tk) => (t.xoa ? `<button class="nut" data-v="lay">Lấy lại</button>${toi!.quanTri ? '<button class="nut" data-v="han">Xóa hẳn</button>' : ''}` : '<button class="nut" data-v="mo">Mở</button><button class="nut" data-v="khac">Khác</button>');
  const img = (t: Tk) => `<img alt="" data-anh="${t.id}" data-ban="${t.ban}">`;
  const aiLuc = (t: Tk) => (t.xoa ? `${thoat(t.tenXoa)} bỏ lúc ${gioNgay(t.xoaLuc)}` : `${thoat(t.tenSua)}, ${gioNgay(t.suaLuc)}`);
  const nhac = (t: Tk) => (canXem(t) && !t.xoa ? `<span class="can-xem">Cần xem lại: ${thoat(canXem(t))}</span>` : '');
  const hienMuc = () => !!chuTim || che !== 'muc', muc1 = (t: Tk) => thoat(chuDuong(cay, cuaMuc(cay, t)));
  const muc2 = (t: Tk) => `<button data-v="chon" data-id="${t.id}" title="${thoat(t.ten)}" aria-pressed="${t.id === chon}">`;
  /** Một file, theo kiểu hiện đang chọn. */
  const VE1: Record<Kieu, (t: Tk) => string> = {
    bt: (t) => `<div class="the demo" data-id="${t.id}"><${t.xoa ? 'div' : 'button data-v="mo" title="Mở"'} class="mo1"><span class="hinh">${img(t)}</span><span class="chu"><b>${thoat(t.ten)}</b><span class="mo nho">${aiLuc(t)}</span>${hienMuc() ? `<br><span class="mo nho">${muc1(t)}</span>` : ''}${nhac(t)}</span></${t.xoa ? 'div' : 'button'}><div class="viec">${nutViec(t)}</div></div>`,
    ds: (t) => `<tr data-id="${t.id}"><td><${t.xoa ? 'span' : 'button data-v="mo" title="Mở"'} class="ten-ds"><span class="hinh">${img(t)}</span><span><b>${thoat(t.ten)}</b>${nhac(t)}</span></${t.xoa ? 'span' : 'button'}></td>${hienMuc() ? `<td class="mo">${muc1(t)}</td>` : ''}<td>${thoat(t.xoa ? t.tenXoa : t.tenSua)}</td><td>${gioNgay(t.xoa ? t.xoaLuc : t.suaLuc)}</td><td><div class="viec">${nutViec(t)}</div></td></tr>`,
    cot: (t) => `<li>${muc2(t)}<span>${thoat(t.ten)}</span></button></li>`,
    tv: (t) => `<li>${muc2(t)}<span class="hinh">${img(t)}</span><span>${thoat(t.ten)}</span></button></li>`,
  };
  /** Dựng khung cho kiểu đang chọn. `hop` là chỗ thêm từng file, `duoi` là phần tử mà điểm cuối đứng ngay sau. */
  let hop: Element = nd, duoi: Element = nd;
  const cuoi = document.createElement('div');
  function dungKhung() {
    nd.className = `kho-${kieu}${kieu === 'bt' ? ' luoi-the' : ''}`;
    $('.than').classList.toggle('khong-cay', kieu === 'cot');
    hop = duoi = nd;
    if (kieu === 'bt') { nd.innerHTML = ''; return; }
    if (kieu === 'ds') {
      const dau = (k: XepTheo, ten: string) => `<th aria-sort="${xep.k === k ? (xep.xuoi ? 'ascending' : 'descending') : 'none'}"><button data-xep="${k}">${ten}${xep.k === k ? (xep.xuoi ? ' ▲' : ' ▼') : ''}</button></th>`;
      nd.innerHTML = loc.length ? `<table class="nv"><thead><tr>${dau('ten', 'Tên')}${hienMuc() ? '<th>Thư mục</th>' : ''}${dau('ai', che === 'rac' ? 'Người bỏ' : 'Người sửa')}${dau('luc', che === 'rac' ? 'Bỏ lúc' : 'Sửa lúc')}<th></th></tr></thead><tbody></tbody></table>` : '';
      hop = nd.querySelector('tbody') ?? nd; duoi = nd.firstElementChild ?? nd;
    } else if (kieu === 'tv') {
      nd.innerHTML = loc.length ? '<div class="xem-to"></div><div class="dai-tv"><ul></ul></div>' : '';
      hop = duoi = nd.querySelector('ul') ?? nd;
    } else {
      const mucCot = (ds: string[], dang?: string) => ds.map((id) => `<li><button data-muc="${id}" aria-pressed="${id === dang}"><span>${thoat(tenMuc(cay, id))}</span><i aria-hidden="true">▸</i></button></li>`).join('');
      const cheCot = (c: Che, ten: string) => `<li><button data-che="${c}" aria-pressed="${che === c && !chuTim}"><span>${ten}</span><i aria-hidden="true">▸</i></button></li>`;
      const duong = che === 'muc' && !chuTim.trim() ? duongToi(cay, dangO) : [], cot = [`<ul>${mucCot(['mau', 'don'], duong[0])}${cheCot('xem', 'Cần xem lại')}${cheCot('rac', 'Thùng rác')}</ul>`];
      duong.forEach((id, i) => {
        const cuoiCung = i === duong.length - 1, tep1 = cuoiCung ? [] : tep!.filter((t) => !t.xoa && cuaMuc(cay, t) === id).sort(theoXep);
        cot.push(`<ul>${mucCot((cay.con.get(id) ?? []).map((m) => m.id), duong[i + 1])}${tep1.slice(0, 300).map(VE1.cot).join('')}${tep1.length > 300 ? `<li class="mo nho">Còn ${tep1.length - 300} file, bấm vào thư mục để xem hết</li>` : ''}</ul>`);
      });
      if (!duong.length) cot.push('<ul></ul>');
      nd.innerHTML = cot.map((c) => `<div class="cot1">${c}</div>`).join('') + '<div class="xem-to"></div>';
      hop = duoi = nd.querySelectorAll('.cot1 > ul')[cot.length - 1];
    }
    duoi.after(cuoi);
  }
  const ganAnh = (e: ParentNode) => e.querySelectorAll('img[data-anh]:not([src])').forEach((i) => nhin.observe(i));
  function them() {
    if (!con() || hien >= loc.length) return;
    const ds = loc.slice(hien, hien + MOI_LAN), truoc = hop.childElementCount;
    hien += ds.length;
    hop.insertAdjacentHTML('beforeend', ds.map(VE1[kieu]).join(''));
    for (let i = truoc; i < hop.childElementCount; i++) ganAnh(hop.children[i]);
    // Màn hình cao còn chỗ trống thì gọi lại, vì điểm cuối vẫn đang nằm trong tầm nhìn.
    het.unobserve(cuoi); if (hien < loc.length) het.observe(cuoi);
  }
  /** Khung xem lớn của kiểu Cột và Thư viện. */
  function veTo() {
    const o = nd.querySelector('.xem-to'), t = tep!.find((x) => x.id === chon && x.xoa !== 'han');
    nd.querySelectorAll<HTMLElement>('[data-v=chon]').forEach((b) => b.setAttribute('aria-pressed', String(b.dataset.id === chon)));
    if (!o) return;
    o.innerHTML = t ? `<div data-id="${t.id}"><div class="hinh">${img(t)}</div><div class="tin"><h2>${thoat(t.ten)}</h2><p class="mo">${muc1(t)}. ${aiLuc(t)}</p>${nhac(t)}<div class="viec">${nutViec(t)}</div></div></div>` : '<p class="mo">Bấm một file để xem.</p>';
    ganAnh(o);
  }
  function veCay() {
    const dem = new Map<string, number>(), song = tep!.filter((t) => !t.xoa);
    for (const t of song) dem.set(cuaMuc(cay, t), (dem.get(cuaMuc(cay, t)) ?? 0) + 1);
    const tong = (id: string): number => (dem.get(id) ?? 0) + (cay.con.get(id) ?? []).reduce((a, m) => a + tong(m.id), 0);
    const dong = (id: string): string => { const c = cay.con.get(id) ?? [], mo = moRong.has(id); return `<li><div class="dong-cay"><button class="gap" data-gap="${id}"${c.length ? ` aria-expanded="${mo}" aria-label="${mo ? 'Thu lại' : 'Mở ra'} ${thoat(tenMuc(cay, id))}"` : ' disabled aria-hidden="true"'}>${c.length ? (mo ? '▾' : '▸') : ''}</button><button class="ten-muc" data-muc="${id}" aria-pressed="${che === 'muc' && !chuTim && id === dangO}"><span>${thoat(tenMuc(cay, id))}</span><em>${tong(id) || ''}</em></button></div>${c.length && mo ? `<ul>${c.map((m) => dong(m.id)).join('')}</ul>` : ''}</li>`; };
    const rac = tep!.filter((t) => t.xoa === 'rac').length, xem = song.filter(canXem).length;
    $('.cay').innerHTML = `<ul>${dong('mau')}${dong('don')}</ul><ul class="duoi-cay">${xem || che === 'xem' ? `<li><button class="ten-muc" data-che="xem" aria-pressed="${che === 'xem' && !chuTim}"><span>Cần xem lại</span><em>${xem}</em></button></li>` : ''}<li><button class="ten-muc" data-che="rac" aria-pressed="${che === 'rac'}"><span>Thùng rác</span><em>${rac || ''}</em></button></li></ul>`;
  }
  function ve() {
    if (!con()) return;
    cay = dungCay();
    if (!laGoc(dangO) && !cay.ten.has(dangO)) dangO = 'mau';
    const q = chuTim.trim().split(/\s+/).map(gon).filter(Boolean), rac = che === 'rac';
    loc = tep!.filter((t) => t.xoa === (rac ? 'rac' : '') && (q.length ? q.every((x) => tenGon(t).includes(x)) : che === 'muc' ? cuaMuc(cay, t) === dangO : rac || !!canXem(t)));
    loc.sort(theoXep);
    if (kieu === 'tv' && !loc.some((t) => t.id === chon)) chon = loc[0]?.id ?? '';
    anh.forEach(URL.revokeObjectURL); anh = [];
    nhin.disconnect(); het.disconnect();
    hien = 0;
    dungKhung();
    veCay();
    $<HTMLSelectElement>('#xep').value = xep.k + (xep.xuoi ? '+' : '-');
    document.querySelectorAll<HTMLElement>('[data-kieu]').forEach((b) => b.setAttribute('aria-pressed', String(b.dataset.kieu === kieu)));
    $('#td').textContent = rac ? 'Thùng rác' : q.length ? 'Kết quả tìm' : che === 'xem' ? 'Cần xem lại' : tenMuc(cay, dangO);
    const trongMuc = che === 'muc' && !q.length;
    $('#vmuc').hidden = !trongMuc;
    $('#vmuc').innerHTML = `<span class="duong">${duongToi(cay, dangO).map((id) => `<button data-muc="${id}">${thoat(tenMuc(cay, id))}</button>`).join('<i aria-hidden="true">/</i>')}</span><button class="nut" data-tm="moi">Thư mục mới</button>${toi!.quanLy && !laGoc(dangO) ? '<button class="nut" data-tm="sua">Đổi tên, chuyển thư mục</button><button class="nut" data-tm="xoa">Xóa thư mục</button>' : ''}`;
    $('#dem').textContent = loc.length ? `${loc.length} file` : q.length ? 'Không có file nào khớp.' : rac ? 'Thùng rác trống.' : che === 'xem' ? 'Không còn file nào cần xem lại.' : cay.con.get(dangO)?.length ? 'Thư mục này chỉ có thư mục con.' : 'Thư mục này chưa có file nào.';
    them();
    veTo();
    if (kieu === 'cot') nd.scrollLeft = nd.scrollWidth;
  }
  const di = (id: string) => { che = 'muc'; dangO = mucGan = id; chon = ''; chuTim = $<HTMLInputElement>('#tim').value = ''; for (const x of duongToi(cay, id)) moRong.add(x); ve(); $('.kho-tk').scrollTop = 0; };

  const app = $('.than');
  app.onclick = (e) => {
    const b = (e.target as Element).closest<HTMLElement>('button');
    if (!b) return;
    const d = b.dataset, t = d.v && tep!.find((x) => x.id === b.closest<HTMLElement>('[data-id]')!.dataset.id);
    if (d.v === 'chon') { chon = d.id!; return veTo(); }
    if (d.kieu) { kieu = d.kieu as Kieu; nhoKieu(); return ve(); }
    if (d.xep) { xep = { k: d.xep as XepTheo, xuoi: xep.k === d.xep ? !xep.xuoi : d.xep !== 'luc' }; nhoKieu(); return ve(); }
    if (d.gap) { if (!moRong.delete(d.gap)) moRong.add(d.gap); veCay(); } else if (d.muc) di(d.muc);
    else if (d.che) { che = d.che as Che; chuTim = $<HTMLInputElement>('#tim').value = ''; ve(); }
    else if (d.tm) void lam(() => viecMuc(d.tm!));
    else if (t) void lam(() => viecTep(t, d.v!));
  };
  $<HTMLSelectElement>('#xep').onchange = (e) => { const s = (e.target as HTMLSelectElement).value; xep = { k: s.slice(0, -1) as XepTheo, xuoi: s.endsWith('+') }; nhoKieu(); ve(); };
  nd.ondblclick = (e) => { const t = tep!.find((x) => x.id === (e.target as Element).closest<HTMLElement>('[data-v=chon]')?.dataset.id); if (t && !t.xoa) void lam(() => viecTep(t, 'mo')); };
  // Mũi tên: đi sang file kế, như trong Finder.
  nd.onkeydown = (e) => {
    const o = (e.target as Element).closest<HTMLElement>('[data-v=chon]'), buoc = ({ tv: { ArrowLeft: -1, ArrowRight: 1 }, cot: { ArrowUp: -1, ArrowDown: 1 } } as Record<string, Record<string, number>>)[kieu]?.[e.key];
    if (!o || !buoc) return;
    e.preventDefault();
    const k = (buoc > 0 ? o.parentElement!.nextElementSibling : o.parentElement!.previousElementSibling)?.querySelector<HTMLElement>('[data-v=chon]');
    if (k) { k.focus(); chon = k.dataset.id!; veTo(); }
  };
  async function hoiMuc(tieu: string, ten: string, cha: string, tru: Set<string>, id: string): Promise<{ ten: string; cha: string } | null> {
    for (let nhac = ''; ;) {
      const g = await hoiForm(tieu, `<label class="o">Tên thư mục<input type="text" id="mten" maxlength="100" autocomplete="off" value="${thoat(ten)}"></label><label class="o">Nằm trong<select id="mcha">${chonMuc(cay, cha, tru)}</select></label>${nhac ? `<p class="canh" role="alert">${thoat(nhac)}</p>` : ''}`, ['Lưu', 'Hủy']);
      if (g !== 0) return null;
      ten = $<HTMLInputElement>('#mten').value.trim(); cha = $<HTMLSelectElement>('#mcha').value;
      if (!ten) nhac = 'Nhập tên thư mục.';
      else if ((cay.con.get(cha) ?? []).some((m) => m.id !== id && gon(m.ten) === gon(ten) && gon(ten))) nhac = 'Chỗ này đã có thư mục cùng tên.';
      else return { ten, cha };
    }
  }
  async function viecMuc(v: string) {
    if (v === 'moi') {
      const m = await hoiMuc('Thư mục mới', '', dangO, new Set(), '');
      if (!m) return;
      const id = crypto.randomUUID();
      await kho.ghiThuMuc(id, m.ten, m.cha, false, toi!, `Tạo trong ${chuDuong(cay, m.cha)}`);
      await lamMoi().catch(() => {});
      cay = dungCay();
      di(cay.ten.has(id) ? id : m.cha);
      return bao(`Đã tạo thư mục "${m.ten}".`);
    }
    const nay = cay.ten.get(dangO)!, trong = new Set(nhanh(cay, dangO));
    if (v === 'sua') {
      const m = await hoiMuc('Đổi tên, chuyển thư mục', nay.ten, nay.cha, trong, nay.id);
      if (!m || (m.ten === nay.ten && m.cha === nay.cha)) return;
      await kho.ghiThuMuc(nay.id, m.ten, m.cha, false, toi!, `Từ ${chuDuong(cay, nay.id)} sang ${chuDuong(cay, m.cha)} / ${m.ten}`);
      return xong('Đã đổi thư mục.');
    }
    await lamMoi();
    cay = dungCay();
    const muc1 = nhanh(cay, nay.id), con1 = new Set(muc1), ds = tep!.filter((t) => !t.xoa && con1.has(cuaMuc(cay, t))), noi = chuDuong(cay, nay.id), daSua = ds.filter((t) => { const d = docDau(t.goc ?? ''); return !d || d.ban !== t.ban; }).length;
    if (ds.length) {
      const c = await hoiForm(`Bỏ cả thư mục "${nay.ten}"?`, `<p>Thư mục: <b>${thoat(noi)}</b></p><p><b>${ds.length} file</b>${muc1.length > 1 ? ` trong thư mục này và ${muc1.length - 1} thư mục con` : ''} sẽ vào Thùng rác, lấy lại được từng file. File trên NAS không bị đụng tới.</p>${daSua ? `<p class="canh">Trong đó ${daSua} file đã được tạo hoặc sửa trong App, trên NAS không có bản này.</p>` : ''}`, ['Giữ lại', `Bỏ ${ds.length} file vào thùng rác`]);
      if (c !== 1) return;
      const giu = (e: BeforeUnloadEvent) => e.preventDefault(), hang = [...ds];
      let xong1 = 0, hong: Error | null = null;
      addEventListener('beforeunload', giu);
      try {
        await Promise.all(Array.from({ length: 6 }, async () => {
          for (let t; !hong && (t = hang.shift());) try { await kho.boRac(t.id, toi!); bao(`Đang bỏ vào thùng rác: ${++xong1}/${ds.length} file. Đừng đóng trang.`); } catch (e) { hong ??= e as Error; }
        }));
      } finally { removeEventListener('beforeunload', giu); }
      if (hong) { await lamMoi().catch(() => {}); if (con()) ve(); throw new Error(`Đã bỏ ${xong1}/${ds.length} file thì dừng: ${(hong as Error).message} Bấm Xóa thư mục lần nữa để làm tiếp.`); }
    } else if ((await hoi('Xóa thư mục trống?', `Thư mục "${noi}" không còn file nào.`, ['Xóa thư mục', 'Hủy'])) !== 0) return;
    // Thư mục con trước, thư mục cha sau: đứt giữa chừng thì không có thư mục nào bị lạc.
    for (const id of [...muc1].reverse()) { const m = cay.ten.get(id)!; await kho.ghiThuMuc(id, m.ten, m.cha, true, toi!, `Xóa, trước nằm trong ${chuDuong(cay, m.cha)}`); }
    dangO = laGoc(nay.cha) || cay.ten.has(nay.cha) ? nay.cha : 'mau';
    return xong(ds.length ? `Đã xóa thư mục, ${ds.length} file nằm trong Thùng rác.` : 'Đã xóa thư mục.');
  }
  async function viecTep(t: Tk, v: string): Promise<unknown> {
    if (v === 'mo') {
      bao('Đang mở…');
      // Hỏi bản mới nhất: danh sách trên màn hình có thể đã cũ vài phút.
      const nay = await kho.docTk(t.id);
      if (!nay || nay.xoa) { await lamMoi().catch(() => {}); ve(); throw new Error('File này không còn trong kho.'); }
      const svg = await kho.moTk(nay, nay.ban, toi!);
      if (!(await moCuaKho(svg, { id: nay.id, ten: nay.ten, ban: nay.ban, cua: nay.sua === toi!.uid }))) return;
      veLai();
      bao(`Đã mở "${nay.ten}". Làm cho khách thì bấm Lưu, chọn Lưu vào đơn demo.`);
      return hoiThayFont();
    }
    if (v === 'khac') {
      const cho = hoiForm(t.ten, `<p class="mo nho">${thoat(chuDuong(cay, cuaMuc(cay, t)))}. ${thoat(t.tenSua)} lưu lúc ${gioNgay(t.suaLuc)}.${t.nguon ? ` Từ file ${thoat(t.nguon)}.` : ''}</p>${canXem(t) ? `<p class="canh">Cần xem lại: ${thoat(canXem(t))}</p>` : ''}<ul class="ds">${[['ban', 'Lấy lại bản trước'], ['ten', 'Đổi tên, chuyển thư mục'], ...(canXem(t) ? [['daxem', 'Đã xem lại, bỏ dấu nhắc']] : []), ['rac', 'Bỏ vào thùng rác']].map(([k, s]) => `<li><button data-k="${k}">${s}</button></li>`).join('')}</ul>`, ['Đóng']);
      let k = '';
      document.querySelectorAll<HTMLElement>('#hoi [data-k]').forEach((b) => { b.onclick = () => { k = b.dataset.k!; $<HTMLDialogElement>('#hoi').close(''); }; });
      await cho;
      return k && viecTep(t, k);
    }
    if (v === 'ban') return manBanKho(t, lai, veLai);
    if (v === 'daxem') { await kho.daXemTk(t.id, toi!); return xong(`Đã bỏ dấu nhắc trên "${t.ten}".`); }
    if (v === 'ten') {
      let ten = t.ten, tm = cuaMuc(cay, t);
      for (let nhac = ''; ;) {
        const g = await hoiForm('Đổi tên, chuyển thư mục', `<label class="o">Tên file<input type="text" id="kten" maxlength="200" autocomplete="off" value="${thoat(ten)}"></label><label class="o">Thư mục<select id="ktm">${chonMuc(cay, tm)}</select></label>${nhac ? `<p class="canh" role="alert">${thoat(nhac)}</p>` : ''}`, ['Lưu', 'Hủy']);
        if (g !== 0) return;
        ten = $<HTMLInputElement>('#kten').value.trim(); tm = $<HTMLSelectElement>('#ktm').value;
        if (!ten) nhac = 'Nhập tên file.'; else if (trungTen(cay, tm, ten, t.id)) nhac = 'Thư mục đó đã có file cùng tên. Đặt tên khác.'; else break;
      }
      if (ten === t.ten && tm === t.tm) return;
      await kho.suaTinTk(t.id, { ten, tm }, `Từ ${chuDuong(cay, cuaMuc(cay, t))} / ${t.ten} sang ${chuDuong(cay, tm)} / ${ten}`, toi!);
      return xong('Đã đổi.');
    }
    if (v === 'rac') {
      if ((await hoi('Bỏ vào thùng rác?', `"${t.ten}" sẽ không còn trong kho. Lấy lại được từ Thùng rác.`, ['Bỏ vào thùng rác', 'Hủy'])) !== 0) return;
      await kho.boRac(t.id, toi!);
      return xong(`Đã bỏ "${t.ten}" vào thùng rác.`);
    }
    if (v === 'lay') { await kho.layRac(t.id, toi!); return xong(`Đã lấy lại "${t.ten}" về ${chuDuong(cay, cuaMuc(cay, t))}.`); }
    if (v === 'han') {
      if ((await hoi('Xóa hẳn file này?', `"${t.ten}" và mọi bản cũ sẽ mất vĩnh viễn, không lấy lại được.`, ['Giữ lại', 'Xóa hẳn'])) !== 1) return;
      await kho.xoaHan(t, toi!);
      return xong(`Đã xóa hẳn "${t.ten}".`);
    }
  }
  $<HTMLInputElement>('#tim').oninput = (e) => { chuTim = (e.target as HTMLInputElement).value; if (che === 'xem') che = 'muc'; ve(); };
  $('#nky')?.addEventListener('click', () => void import('./man-nhat-ky').then((m) => m.manNhatKy(lai)));
  $('#chuyen')?.addEventListener('click', () => void import('./man-chuyen-kho').then((m) => m.manChuyenKho(lai)));
  $('#vao')?.addEventListener('click', () => {
    const o = Object.assign(document.createElement('input'), { type: 'file', multiple: true, accept: '.cdr,.svg,.dxf' });
    o.onchange = () => { if (o.files?.length) void manVao([...o.files], che === 'muc' ? dangO : mucGan, lai); };
    o.click();
  });

  await napNho();
  if (!con()) return;
  if (tep!.length || muc.length) ve();
  try { await lamMoi((n) => { if (con() && !loc.length) $('#dem').textContent = `Đang tải danh sách lần đầu: ${n} file…`; }); if (con()) ve(); } catch (e) {
    if (!con()) return;
    ve();
    loi(nhacQuyen((e as Error).message) + (tep!.length ? ' Đang hiện danh sách đã nhớ trong máy này.' : ''));
  }
}
const nhoGon = new WeakMap<Tk, string>(), tenGon = (t: Tk) => { let s = nhoGon.get(t); if (s === undefined) nhoGon.set(t, (s = gon(t.ten + ' ' + t.nguon))); return s; };

// ---- Đưa nhiều file vào một thư mục
async function manVao(ds: File[], tm: string, lai: () => void) {
  ds = ds.filter((f) => /\.(cdr|svg|dxf)$/i.test(f.name)).sort((a, b) => soTen.compare(a.name, b.name));
  if (!ds.length) return bao('Chỉ đưa vào được file .cdr, .svg, .dxf.');
  if (ds.length > TOI_DA_VAO) return void (await hoi('Nhiều file quá', `Mỗi lần đưa vào tối đa ${TOI_DA_VAO} file, đang chọn ${ds.length} file.`, ['Đã hiểu']));
  try { await lamMoi(); } catch (e) { return void (await hoi('Chưa đưa vào kho được', nhacQuyen((e as Error).message), ['Đã hiểu'])); }
  const cay = dungCay(), bo = (s: string) => s.replace(/\.(cdr|svg|dxf)$/i, '');
  if ((await hoiForm(`Đưa ${ds.length} file vào kho`, `<label class="o">Vào thư mục<select id="ktm">${chonMuc(cay, tm)}</select></label><p class="mo nho">File gốc trên máy giữ nguyên. Ảnh chèn trong file .cdr cũng vào kho.</p>`, ['Đưa vào kho', 'Hủy'])) !== 0) return;
  tm = mucGan = $<HTMLSelectElement>('#ktm').value;
  const trung = ds.filter((f) => trungTen(cay, tm, bo(f.name)));
  let boQua = false;
  if (trung.length) {
    const c = await hoi(`${trung.length} file trùng tên`, `Thư mục này đã có: ${trung.slice(0, 5).map((f) => bo(f.name)).join(', ')}${trung.length > 5 ? '…' : ''}. File đang có trong kho không bị đổi.`, ['Bỏ qua file trùng', 'Thêm với tên có số (2)', 'Hủy']);
    if (c !== 0 && c !== 1) return;
    boQua = c === 0;
  }
  type Loai = 'loi' | 'xem' | 'tot' | 'qua';
  const TEN: Record<Loai, string> = { loi: 'Không đưa vào được', xem: 'Đã vào kho, cần xem lại', tot: 'Đã vào kho', qua: 'Trùng tên, bỏ qua' };
  const kq: { ten: string; loai: Loai; chu: string }[] = [], co = new Set(tep!.filter((t) => !t.xoa && cuaMuc(cay, t) === tm).map((t) => gon(t.ten)));
  let dung = false, chay = true, xong = 0;
  $('#app').innerHTML = `${dauMan('Đưa file vào kho', '', 'Kho thiết kế')}<div class="than"><main class="mo-file dua-vao"><h1>Đưa file vào ${thoat(chuDuong(cay, tm))}</h1><div id="nd"></div></main></div>`;
  const nd = $('#nd'), giu = (e: BeforeUnloadEvent) => { if (chay) e.preventDefault(); };
  addEventListener('beforeunload', giu);
  $('#ve').onclick = () => { dung = true; dangO = tm; che = 'muc'; chuTim = ''; lai(); };
  const ve = (dang = '') => {
    if (!nd.isConnected) return;
    const dem = (l: Loai) => kq.filter((d) => d.loai === l);
    nd.innerHTML = (chay ? `<progress max="${ds.length}" value="${xong}"></progress><p role="status">${xong}/${ds.length} file. ${thoat(dang)}</p><button class="nut" id="dung"${dung ? ' disabled' : ''}>${dung ? 'Đang dừng…' : 'Dừng'}</button>` : `<p role="status">${xong < ds.length ? `Đã dừng sau ${xong}/${ds.length} file. Chọn lại các file còn thiếu để làm tiếp.` : `Đã xong ${ds.length} file.`}</p>`)
      + (kq.length ? `<p><b>${(Object.keys(TEN) as Loai[]).filter((l) => dem(l).length).map((l) => `${TEN[l]}: ${dem(l).length}`).join(' · ')}</b></p>` : '')
      + (chay ? '' : (Object.keys(TEN) as Loai[]).filter((l) => dem(l).length).map((l) => `<h2>${TEN[l]} (${dem(l).length})</h2><ul class="kq-kho">${dem(l).map((d) => `<li><b>${thoat(d.ten)}</b>${d.chu ? `<span class="mo nho">${thoat(d.chu)}</span>` : ''}</li>`).join('')}</ul>`).join(''));
    document.getElementById('dung')?.addEventListener('click', () => { dung = true; ve(dang); });
  };
  try {
    const { docHetTep } = await import('./doi-tep');
    for (const f of ds) {
      if (dung) break;
      ve(f.name);
      if (boQua && trung.includes(f)) { kq.push({ ten: f.name, loai: 'qua', chu: '' }); xong++; continue; }
      let da = 0, thieu = '';
      try {
        const { ban, nho } = await docHetTep(f), xem = boChu([...nho].join('; '));
        for (const b of ban) {
          const goc = (bo(f.name) + b.duoi).slice(0, 190);
          let ten = goc;
          for (let i = 2; co.has(gon(ten)); i++) ten = `${goc} (${i})`;
          const n = b.anh?.length, { id } = await kho.themTk({ ten, tm, xem: choLay(xem, n), nguon: f.name }, await noiDung(b.hinh, b.giong ?? { d: [], n: [] }), toi!);
          co.add(gon(ten)); da++;
          if (n) try { await dayAnhCdr(id, ten, b.anh!, '', toi!); await kho.datXemTk(id, xem, toi!); } catch (e) { thieu += `chưa lấy được ${n} ảnh trong file: ${(e as Error).message} `; }
        }
        kq.push({ ten: f.name, loai: xem || thieu ? 'xem' : 'tot', chu: [xem, thieu.trim(), ban.length > 1 ? `${ban.length} trang, mỗi trang một file` : ''].filter(Boolean).join('; ') });
      } catch (e) { kq.push({ ten: f.name, loai: 'loi', chu: nhacQuyen((e as Error).message) + (da ? ` Đã vào được ${da} trang đầu.` : '') }); }
      xong++;
    }
  } catch (e) { kq.push({ ten: 'App', loai: 'loi', chu: (e as Error).message }); }
  chay = false;
  removeEventListener('beforeunload', giu);
  if (!nd.isConnected) { if (xong < ds.length) bao(`Đã dừng sau ${xong}/${ds.length} file.`); return; }
  ve();
}
