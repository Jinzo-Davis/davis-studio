// Kho file cắt của ba nơi: người thiết kế gửi vào, thợ lấy ra cắt. Thợ chỉ thấy màn này.
import { dauKhu, dauMan } from './dau';
import { khongDau, type Hinh } from '../../loi/hinh-hoc';
import { bv, daSua, datLucDon, giuBan, luu, maBan } from './ban-ve';
import { $, anhXem, bao, gioNgay, hoi, hoiForm, thoat } from './chung';
import { ganMenuToi, menuToi, toi } from './dang-nhap';
import * as mc from './may-chu';

type Duoi = mc.TepCat['duoi'];
const LOAI: Record<Duoi, string> = { ai: 'application/postscript', dxf: 'application/dxf', cdr: 'application/x-coreldraw' };
const gon = (s: string) => khongDau(s).toLowerCase().replace(/[^a-z0-9]+/g, '');
const chuanTen = (s: string) => khongDau(s).replace(/[^A-Za-z0-9 ._-]+/g, '-').replace(/\s+/g, ' ').trim().slice(0, 60);
const thangNay = () => { const d = new Date(); return `${d.getFullYear()}-${String(d.getMonth() + 1).padStart(2, '0')}`; };
const nhacQuyen = (s: string) => (toi?.quanTri && /quyền/.test(s) ? 'Kho cắt chưa mở: chưa dán quy tắc mới vào Firebase (xem docs/DS-FILE-FIREBASE.md).' : s);
/** Kho mình gửi file vào được. */
export const khoGui = () => (toi?.thietKe ? toi.kho : []);

/** Ảnh đường cắt theo đúng màu viền, để thợ nhận ra file. */
export async function anhCat(ds: Hinh[]): Promise<Uint8Array> {
  const svg = anhXem(ds.map((h) => ({ ...h, to: undefined })), ''), vb = /viewBox="\S+ \S+ (\S+) (\S+)"/.exec(svg);
  if (!vb) return new Uint8Array();
  for (const [canh, q] of [[900, 0.85], [640, 0.75], [420, 0.6], [260, 0.5]]) {
    const s = canh / Math.max(+vb[1], +vb[2]), w = Math.max(1, Math.round(+vb[1] * s)), h = Math.max(1, Math.round(+vb[2] * s));
    const url = URL.createObjectURL(new Blob([svg.replaceAll('stroke-width="1"', 'stroke-width="3"').replace('<svg ', `<svg xmlns="http://www.w3.org/2000/svg" width="${w}" height="${h}" `)], { type: 'image/svg+xml' }));
    try {
      const i = new Image();
      i.src = url;
      await i.decode();
      const c = document.createElement('canvas'), g = c.getContext('2d')!;
      c.width = w; c.height = h;
      g.fillStyle = '#fff'; g.fillRect(0, 0, w, h);
      g.drawImage(i, 0, 0, w, h);
      const b = await new Promise<Blob | null>((x) => c.toBlob(x, 'image/webp', q));
      if (b && b.size <= 60000) return new Uint8Array(await b.arrayBuffer());
    } finally { URL.revokeObjectURL(url); }
  }
  return new Uint8Array();
}

export interface TinGui { kho: mc.Kho; ma: string; mauDa: string; soLuong: number; ghiChu: string }
const TT_NGAN = { cho: 'chưa ai lấy', dangcat: 'thợ đã lấy', dacat: 'đã cắt xong', thay: '' };
/** Đã có file cùng mã: hỏi thay file nào. Trả null là đổi ý. */
async function hoiThay(ma: string, ds: mc.TepCat[]): Promise<mc.TepCat[] | null> {
  const con = ds.filter((t) => t.tt === 'cho' || t.tt === 'dangcat').sort((a, b) => b.luc - a.luc), xong = ds.filter((t) => t.tt === 'dacat').sort((a, b) => b.xongLuc - a.xongLuc)[0];
  if (!con.length) {
    if (!xong) return [];
    return (await hoi('Mã này đã cắt xong một lần', `${xong.ten} đã cắt xong ở kho ${mc.KHO[xong.kho]} lúc ${gioNgay(xong.xongLuc)}. Gửi file này là thợ sẽ cắt thêm.`, ['Gửi để cắt thêm', 'Hủy'])) === 0 ? [] : null;
  }
  const c = await hoiForm(`Mã ${thoat(ma)} đang có file trong kho`, `<p>Tích file cũ cần bỏ. Thợ sẽ không lấy được file đó nữa.</p>${con.map((t, i) => `<label class="tich"><input type="checkbox" data-thay="${i}"${con.length === 1 ? ' checked' : ''}><span><b>${thoat(t.ten)}</b>, kho ${mc.KHO[t.kho]}, gửi ${gioNgay(t.luc)}, ${TT_NGAN[t.tt]}${t.tt === 'dangcat' ? ` (${thoat(t.tenLay)})` : ''}</span></label>`).join('')}<p class="mo nho">Đơn cắt nhiều cụm thì bỏ tích, file mới sẽ nằm cạnh file cũ.</p>`, ['Gửi', 'Hủy']);
  if (c !== 0) return null;
  return [...document.querySelectorAll<HTMLInputElement>('#hoi [data-thay]')].filter((o) => o.checked).map((o) => con[+o.dataset.thay!]);
}
/** Gửi một file vào kho. Tên file lấy theo mã đơn, không kèm tên khách. Trả false nếu đổi ý. */
async function gui(t: TinGui, duoi: Duoi, b: Uint8Array<ArrayBuffer>, anh: Uint8Array): Promise<boolean> {
  const cu = await mc.tepCuaMa(t.ma, toi!), thay = await hoiThay(t.ma, cu);
  if (!thay) return false;
  const bo = new Set(thay.map((x) => x.id)), co = new Set(cu.filter((x) => x.tt !== 'thay' && !bo.has(x.id)).map((x) => x.ten.replace(/\.\w+$/, '').toLowerCase())), goc = chuanTen(t.ma) || 'file-cat';
  let ten = goc;
  for (let i = 2; co.has(ten.toLowerCase()); i++) ten = `${goc}-${i}`;
  bao('Đang gửi vào kho cắt…');
  const kq = await mc.guiTep(t.kho, { ...t, ten: `${ten}.${duoi}`, duoi, b, anh }, thay, toi!);
  bao(`Đã gửi ${ten}.${duoi} vào kho ${mc.KHO[t.kho]}.`);
  if (kq.daLay.length) await hoi('Báo thợ bỏ bản cũ', `${kq.daLay.map((x) => `${x.tenLay} đã lấy ${x.ten} lúc ${gioNgay(x.layLuc)}`).join('. ')}. Bản mới có dòng nhắc trong kho, nhưng nên gọi báo ngay để không cắt nhầm.`, ['Đã hiểu']);
  if (kq.daCat.length) await hoi('Bản cũ vừa cắt xong', `${kq.daCat.map((x) => x.ten).join(', ')} đã được cắt trước khi bản mới tới kho.`, ['Đã hiểu']);
  return true;
}

export const oGui = (t: Partial<TinGui>, coMa: boolean) => `${coMa ? `<label class="o">Mã đơn hoặc tên việc<input type="text" id="gma" maxlength="60" autocomplete="off" value="${thoat(t.ma ?? '')}"></label>` : ''}
<div class="o2"><label class="o">Kho cắt<select id="gkho">${khoGui().length > 1 && !(t.kho && khoGui().includes(t.kho)) ? '<option value="">Chọn kho</option>' : ''}${khoGui().map((k) => `<option value="${k}"${k === t.kho ? ' selected' : ''}>${mc.KHO[k]}</option>`).join('')}</select></label><label class="o">Số lượng<input type="text" inputmode="numeric" id="gso" maxlength="4" value="${t.soLuong ?? 1}"></label></div>
<label class="o">Màu da<input type="text" id="gda" maxlength="60" autocomplete="off" value="${thoat(t.mauDa ?? '')}"></label><label class="o">Ghi chú cho thợ<textarea id="ggc" rows="2" maxlength="500">${thoat(t.ghiChu ?? '')}</textarea></label>`;
/** Đọc các ô vừa nhập. Sai thì trả câu nhắc. */
export function docO(ma?: string): TinGui | string {
  const v = (s: string) => $<HTMLInputElement>(s).value.trim(), so = Number(v('#gso')), kho = v('#gkho') as mc.Kho | '', go = ma ?? v('#gma'), m = /^[A-Za-z0-9-]+$/.test(go) ? go.toUpperCase() : go;
  if (!m) return 'Nhập mã đơn hoặc tên việc.';
  if (!kho) return 'Chọn kho cắt.';
  if (!Number.isInteger(so) || so < 1 || so > 9999) return 'Số lượng phải là số nguyên từ 1.';
  return { ma: m, kho, soLuong: so, mauDa: v('#gda'), ghiChu: v('#ggc') };
}

/** Gửi hình đang xuất từ bản vẽ. Bản vẽ của đơn thì lưu đơn trước, gửi xong đổi trạng thái đơn. */
export const guiBanVe = (t: TinGui, duoi: 'ai' | 'dxf', chu: () => string, ds: Hinh[]) => giuBan(async (): Promise<boolean> => {
  const d = bv.don, ban = maBan();
  if (d && daSua() && !(await luu())) return false;
  const n = d ? await mc.docDon(d.ma) : null;
  if (d && (!n || n === 'khac')) throw new Error(n ? `Đơn ${d.ma} đã chuyển cho người khác nên chưa gửi file.` : `Đơn ${d.ma} đã bị xóa nên chưa gửi file.`);
  const don = n && n !== 'khac' ? n : null, chot = don?.tt === 'dachot' || don?.tt === 'dacat';
  if (don && !chot && (await hoi('Khách chưa chốt demo', `Đơn ${don.ma} chưa được khách chốt. Gửi bây giờ thì thợ có thể cắt trước khi khách đồng ý.`, ['Chưa gửi', 'Vẫn gửi'])) !== 1) return false;
  if (don?.tt === 'dacat' && don.kho && don.kho !== t.kho && !toi!.kho.includes(don.kho) && (await hoi('Đơn này từng gửi sang kho khác', `File trước nằm ở kho ${mc.KHO[don.kho]}, tài khoản này không xem được. Nhờ admin kiểm tra để không cắt ở hai nơi.`, ['Chưa gửi', 'Vẫn gửi'])) !== 1) return false;
  if (!(await gui(t, duoi, new TextEncoder().encode(chu()), await anhCat(ds)))) return false;
  if (don) try {
    await mc.donDaGui(don.ma, t.kho, don.tt === 'dachot', toi!);
    const s = await mc.docDon(don.ma);
    if (s && s !== 'khac') datLucDon(ban, s.luc);
  } catch (e) { await hoi('File đã vào kho, đơn chưa đổi trạng thái', `${(e as Error).message} Vào "Chờ chốt demo" đổi đơn ${don.ma} sang "Đã gửi file cắt". Không cần gửi lại file.`, ['Đã hiểu']); }
  return true;
});

/** Đọc nét trong file cũ để có ảnh xem. Không đọc được thì vẫn gửi, chỉ thiếu ảnh. */
async function hinhTrong(duoi: Duoi, f: File): Promise<Hinh[]> {
  if (duoi === 'ai') return [];
  const [{ doanMau, thanhHinh }, { chuanMau }] = await Promise.all([import('../../loi/nhap'), import('../../loi/mau')]);
  const mau = (m: string) => doanMau(m) ?? (m.startsWith('#') ? chuanMau(m) : null);
  if (duoi === 'dxf') return thanhHinh((await import('../../loi/nhap-dxf')).nhapDxf(await f.text()), 1, mau);
  const [{ nhapTrang, trangCoHinh }, { docCdr, timFontCdr }] = await Promise.all([import('../../loi/nhap-cdr'), import('./doc-cdr')]);
  const tr = trangCoHinh(await docCdr(await f.arrayBuffer()))[0];
  return tr ? thanhHinh(await nhapTrang(tr.t, timFontCdr), 1, mau) : [];
}
const chonTep = () => new Promise<File | null>((xong) => {
  const i = document.createElement('input');
  i.type = 'file'; i.accept = '.cdr,.ai,.dxf';
  i.onchange = () => xong(i.files?.[0] ?? null);
  i.oncancel = () => xong(null);
  i.click();
});
async function guiCoSan(kho: mc.Kho): Promise<boolean> {
  const f = await chonTep();
  if (!f) return false;
  const duoi = /\.(cdr|ai|dxf)$/i.exec(f.name)?.[1].toLowerCase() as Duoi | undefined;
  if (!duoi) throw new Error('Chỉ gửi được file .cdr, .ai hoặc .dxf.');
  if (f.size > 10 * 1024 * 1024) throw new Error('File nặng quá 10 MB, chưa gửi vào kho được.');
  if (!f.size) throw new Error('File này trống.');
  const [b, anh] = await Promise.all([f.arrayBuffer().then((x) => new Uint8Array(x)), hinhTrong(duoi, f).then(anhCat).catch(() => new Uint8Array())]);
  let t: Partial<TinGui> = { ma: chuanTen(f.name.replace(/\.\w+$/, '')), kho }, nhac = '';
  for (;;) {
    if ((await hoiForm(`Gửi ${thoat(f.name)}`, `${oGui(t, true)}<p class="mo nho">File vào kho sẽ mang tên theo mã đơn. Đừng ghi tên hay số điện thoại khách.${anh.length ? '' : ' File này không có ảnh xem trước.'}</p>${nhac ? `<p class="canh" role="alert">${thoat(nhac)}</p>` : ''}`, ['Gửi vào kho', 'Hủy'])) !== 0) return false;
    const o = docO();
    if (typeof o !== 'string') return gui(o, duoi, b, anh);
    const v = (s: string) => $<HTMLInputElement>(s).value;
    t = { ma: v('#gma'), kho: (v('#gkho') || undefined) as mc.Kho | undefined, soLuong: +v('#gso') || 1, mauDa: v('#gda'), ghiChu: v('#ggc') };
    nhac = o;
  }
}

type Loc = 'cho' | 'dangcat' | 'dacat';
const LOC: Record<Loc, string> = { cho: 'Chờ cắt', dangcat: 'Đang cắt', dacat: 'Đã cắt' };
let hen = 0;
/** `veLai` trống là tài khoản thợ: không có bản vẽ để quay lại. */
export async function manKhoCat(veLai?: () => void) {
  const kho = toi!.kho, nutGui = khoGui().length ? '<button id="kgui" class="chinh">Gửi file có sẵn</button>' : '';
  $('#app').innerHTML = `${veLai ? dauKhu('kho', nutGui) : dauMan('Kho cắt', nutGui + menuToi(), '')}
<div class="than"><main class="mo-file don"><div class="hang"><h1 id="ktd">Kho cắt</h1><input type="search" id="tim" placeholder="Tìm mã đơn, màu da" aria-label="Tìm file cắt"></div>
${kho.length > 1 ? `<div class="loc-tt" id="kkho" role="group" aria-label="Chọn kho">${kho.map((k) => `<button class="nut" data-kho="${k}">${mc.KHO[k]}</button>`).join('')}</div>` : ''}
<div class="loc-tt" id="kloc" role="group" aria-label="Lọc theo việc"></div><div class="hang loc2" id="othang" hidden><label class="ngang">Tháng <input type="month" id="thang" value="${thangNay()}"></label></div>
<p class="canh" id="dloi" role="alert" hidden></p><div id="nd"><p class="mo">Đang tải…</p></div></main></div>`;
  if (veLai) $('#ve').onclick = veLai; else ganMenuToi(async () => true, () => {});
  const nd = $('#nd'), tim = $<HTMLInputElement>('#tim'), loi = (s: string) => { if (nd.isConnected) { $('#dloi').textContent = s; $('#dloi').hidden = !s; } };
  if (!kho.length) { nd.innerHTML = '<div class="trong"><p>Tài khoản này chưa được vào kho cắt nào. Nhờ chủ xưởng cấp quyền rồi mở lại app.</p></div>'; tim.hidden = true; return; }
  const nho = localStorage.getItem('khoCat') as mc.Kho | null;
  let k: mc.Kho = nho && kho.includes(nho) ? nho : kho[0], loc: Loc = 'cho', con: mc.TepCat[] = [], xong: mc.TepCat[] = [], moc = 0, luot = 0, ban = false, anh: string[] = [];

  function ve() {
    if (!nd.isConnected) return;
    $('#ktd').textContent = `Kho cắt ${mc.KHO[k]}`;
    document.querySelectorAll<HTMLElement>('[data-kho]').forEach((b) => b.setAttribute('aria-pressed', String(b.dataset.kho === k)));
    $('#kloc').innerHTML = (Object.keys(LOC) as Loc[]).map((l) => `<button class="nut" data-loc="${l}" aria-pressed="${l === loc}">${LOC[l]}${l === 'dacat' ? '' : ` <b>${con.filter((t) => t.tt === l).length}</b>`}</button>`).join('');
    $('#kloc').querySelectorAll<HTMLElement>('[data-loc]').forEach((b) => { b.onclick = () => { loc = b.dataset.loc as Loc; $('#othang').hidden = loc !== 'dacat'; if (loc === 'dacat') { xong = []; nd.innerHTML = '<p class="mo">Đang tải…</p>'; void tai(); } else { ve(); void tai(false, true); } }; });
    const q = tim.value.trim().split(/\s+/).map(gon).filter(Boolean);
    // Chờ cắt: gửi trước đứng trên. Đã cắt: vừa xong đứng trên.
    const hien = (loc === 'dacat' ? [...xong].sort((a, b) => b.sua - a.sua) : con.filter((t) => t.tt === loc).sort((a, b) => a.luc - b.luc)).filter((t) => q.every((x) => gon(t.ma + t.mauDa + t.ten).includes(x)));
    anh.forEach(URL.revokeObjectURL);
    anh = hien.map((t) => (t.anh.length ? URL.createObjectURL(new Blob([t.anh])) : ''));
    nd.innerHTML = hien.length ? `<table class="nv don-bang kho-bang"><thead><tr><th>Hình cắt</th><th>Mã đơn</th><th>Cắt gì</th><th>Người gửi, người cắt</th><th></th></tr></thead><tbody>${hien.map((t, i) => `<tr data-tep="${t.id}">
<td>${anh[i] ? `<button class="anh-don" data-to aria-label="Xem lớn hình cắt ${thoat(t.ma)}"><img src="${anh[i]}" alt=""></button>` : '<span class="mo nho">Không có ảnh</span>'}</td>
<td><b class="ma">${thoat(t.ma)}</b><br><span class="mo nho">${thoat(t.ten)}</span></td>
<td>${t.nhac && loc !== 'dacat' ? `<p class="canh">${thoat(t.nhac)}</p>` : ''}<b>${t.soLuong} bộ</b>${t.mauDa ? `, ${thoat(t.mauDa)}` : ''}${t.ghiChu ? `<br>${thoat(t.ghiChu)}` : ''}</td>
<td>${thoat(t.tenGui)} gửi ${gioNgay(t.luc)}${t.tenLay ? `<br>${thoat(t.tenLay)} lấy ${gioNgay(t.layLuc)}` : ''}${t.tt === 'dacat' ? `<br>${thoat(t.tenXong)} cắt xong ${gioNgay(t.xongLuc)}` : ''}</td>
<td>${t.tt === 'thay' ? '<b class="ho">Đã thay bằng bản mới</b>' : t.don ? '<span class="mo">Đã dọn khỏi app, còn trên NAS</span>' : `<button class="nut${t.tt === 'cho' ? ' chinh' : ''}" data-lay>${t.tt === 'cho' ? 'Lấy file' : 'Lấy lại file'}</button>${t.tt === 'dangcat' ? ' <button class="nut chinh" data-xong>Đã cắt xong</button> <button class="nut" data-tra>Trả về chờ cắt</button>' : ''}${t.tt === 'dacat' ? ' <button class="nut" data-lai>Chưa xong, cắt tiếp</button>' : ''}`}${toi!.thietKe ? ' <button class="nut" data-ky>Ai đã lấy</button>' : ''}${toi!.quanLy ? ' <button class="nut" data-xoa>Xóa</button>' : ''}</td></tr>`).join('')}</tbody></table>`
      : `<div class="trong"><p>${q.length ? 'Không có file nào khớp.' : loc === 'cho' ? 'Không còn file nào chờ cắt. File mới sẽ tự hiện ở đây.' : loc === 'dangcat' ? 'Chưa lấy file nào.' : 'Tháng này chưa cắt file nào.'}</p></div>`;
    nd.querySelectorAll<HTMLElement>('tr[data-tep]').forEach((r, i) => {
      const t = hien[i], bam = (s: string, f: () => Promise<unknown>) => r.querySelector<HTMLElement>(s)?.addEventListener('click', () => void lam(f));
      bam('[data-to]', () => hoiForm(thoat(t.ma), `<img class="anh-cat" src="${anh[i]}" alt="Hình cắt ${thoat(t.ma)}">`, ['Đóng']));
      bam('[data-lay]', async () => {
        bao('Đang lấy file…');
        const b = await mc.layTep(t, toi!), a = document.createElement('a');
        a.href = URL.createObjectURL(new Blob([b], { type: LOAI[t.duoi] }));
        a.download = t.ten;
        a.click();
        setTimeout(() => URL.revokeObjectURL(a.href), 60_000);
        bao(`Đã tải ${t.ten} vào thư mục Tải về.${t.tt === 'cho' ? ' File chuyển sang mục Đang cắt.' : ''}`);
        await tai();
      });
      bam('[data-xong]', async () => { await mc.datTepCat(t, 'dacat', toi!); bao(`${t.ma}: đã cắt xong.`); await tai(); });
      bam('[data-tra]', async () => { await mc.datTepCat(t, 'cho', toi!); await tai(); });
      bam('[data-lai]', async () => { await mc.datTepCat(t, 'dangcat', toi!); await tai(); });
      bam('[data-ky]', async () => { const ls = await mc.nhatKyLay(t); await hoiForm(`Ai đã lấy ${thoat(t.ten)}`, ls.length ? ls.map((l) => `<p><b>${thoat(l.ten)}</b>: lần gần nhất ${gioNgay(l.luc)}, tất cả ${l.so} lần</p>`).join('') : '<p>Chưa ai lấy file này.</p>', ['Đóng']); });
      bam('[data-xoa]', async () => { if ((await hoi('Xóa file khỏi kho?', `${t.ten} trong kho ${mc.KHO[k]} sẽ mất hẳn, không lấy lại được. Bản vẽ của đơn vẫn còn.`, ['Xóa file', 'Giữ lại'])) === 0) { await mc.xoaTep(t); await tai(true); } });
    });
  }
  async function lam(f: () => Promise<unknown>) {
    if (ban) return;
    ban = true; loi('');
    try { await f(); } catch (e) { bao(''); loi(nhacQuyen((e as Error).message)); const s = $('#dloi').textContent!; await tai(); loi(s); } finally { ban = false; }
  }
  /** `het`: tải lại từ đầu. `ngam`: tự kiểm tra mỗi phút, chỉ vẽ lại khi có đổi. */
  async function tai(het = false, ngam = false) {
    const l = ++luot, cu = con;
    try {
      const [a, b] = await Promise.all([mc.dsTepCat(k, het || !moc ? undefined : con, moc), loc === 'dacat' && !ngam ? mc.dsTepXong(k, $<HTMLInputElement>('#thang').value || thangNay()) : xong]);
      if (l !== luot || !nd.isConnected) return;
      const coMoi = moc ? a.ds.filter((t) => t.tt === 'cho' && !cu.some((c) => c.id === t.id)).length : 0, doi = a.moc !== moc || a.ds.length !== cu.length;
      con = a.ds; moc = a.moc; xong = b;
      if (!ngam || doi) ve();
      if (ngam) loi('');
      if (ngam && coMoi) bao(`Có ${coMoi} file mới chờ cắt.`);
    } catch (e) { if (l === luot && nd.isConnected) { if (!ngam) nd.innerHTML = ''; loi(nhacQuyen((e as Error).message)); } }
  }
  document.querySelectorAll<HTMLElement>('[data-kho]').forEach((b) => { b.onclick = () => { if (ban) return; k = b.dataset.kho as mc.Kho; localStorage.setItem('khoCat', k); con = xong = []; moc = 0; nd.innerHTML = '<p class="mo">Đang tải…</p>'; loi(''); void tai(); }; });
  document.querySelector<HTMLElement>('#kgui')?.addEventListener('click', () => void lam(async () => { if (await guiCoSan(k)) await tai(); }));
  tim.oninput = ve;
  $('#thang').onchange = () => void tai();
  const kiem = () => { if (!nd.isConnected) { clearInterval(hen); document.removeEventListener('visibilitychange', kiem); return; } if (!document.hidden && !ban && !$<HTMLDialogElement>('#hoi').open && navigator.onLine) void tai(false, true); };
  clearInterval(hen);
  hen = window.setInterval(kiem, 60_000);
  document.addEventListener('visibilitychange', kiem);
  await tai();
}
