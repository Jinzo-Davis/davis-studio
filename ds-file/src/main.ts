import { ghepHinh } from '../../loi/ghep';
import { doi, thanhDuong, type Hinh } from '../../loi/hinh-hoc';
import { FileNgoai } from '../../loi/svg';
import { batCo, lamMoiCot, moBang, veCot } from './bang';
import { boNhom, bv, canHang, chep, coSau, coTruoc, dan, dangChon, daSua, doiSangDuong, duongHo, hoanTac, khiDoi, lam, lamLai, luu, moChu, moNhap, nhanBan, nhomLai, noiKinHet, quayQuanhTam, sua, suaChon, suaDuoc, taoMoi, tenMoi, thu, xoa, type Can } from './ban-ve';
import { $, bao, hoi, thoat } from './chung';
import './cong-cu/chon';
import { doiNut, soNutChon, xoaNut } from './cong-cu/nut';
import './cong-cu/ve-hinh';
import { boBat, congCu, datPhimCach, ganKhung, phong, tam, ve, veKhung, vuaKhung, type TenCongCu } from './khung-ve';
import { manMo } from './man-mo';
import { manXuat } from './man-xuat';
import { nhapNgoai } from './nhap-ngoai';
import { chonMo, daHuy } from './tep';

const app = $('#app');
const CONG_CU: [TenCongCu, string, string, string][] = [
  ['chon', 'Chọn và di chuyển', 'V', 'M5 3l14 8-6 2-3 6z'],
  ['nut', 'Chỉnh điểm nút', 'F10', 'M5 5h4v4H5zM15 15h4v4h-4zM9 7c6 0 8 3 8 8'],
  ['but', 'Bút vẽ đường cong', 'F5', 'M4 20l2-7L16 3l5 5-10 10zM6 13l5 5'],
  ['cn', 'Chữ nhật bo góc', 'F6', 'M8 5h8a4 4 0 0 1 4 4v6a4 4 0 0 1-4 4H8a4 4 0 0 1-4-4V9a4 4 0 0 1 4-4z'],
  ['tron', 'Hình tròn', 'F7', 'M12 4a8 8 0 1 0 0 16 8 8 0 0 0 0-16z'],
  ['dagiac', 'Đa giác', 'Y', 'M12 3l8.5 6.2-3.2 10H6.7l-3.2-10z'],
  ['do', 'Đo khoảng cách', 'D', 'M3 16L16 3l5 5L8 21zM7 12l2 2M11 8l2 2'],
];
const GIUP: Record<TenCongCu, string> = {
  chon: 'Lăn chuột: phóng to. Giữ phím cách và kéo: di chuyển trang. Giữ Ctrl và bấm: chọn một hình trong nhóm.',
  nut: 'Bấm hình để hiện điểm nút. Bấm đúp lên nét: thêm điểm. Phím Delete: xóa điểm. Giữ Alt khi kéo tay cong: tách hai bên.',
  but: 'Bấm: đoạn thẳng. Bấm giữ và kéo: đường cong. Bấm điểm đầu: khép kín. Enter: kết thúc đường hở.',
  cn: 'Kéo để vẽ. Giữ Shift: hình vuông.', tron: 'Kéo để vẽ. Giữ Shift: tròn đều.', dagiac: 'Nhập số cạnh rồi kéo để vẽ. Giữ Shift: đều hai chiều.', do: 'Kéo từ điểm này tới điểm kia. Giữ Shift: đo ngang hoặc dọc.',
};
let oVe = false;

const LENH: [string, string, string, () => void][] = [
  ['ghep', 'Ghép', 'M4 4h10v6h6v10H10v-6H4z', () => ghep('ghep')],
  ['tru', 'Cắt trừ', 'M4 4h10v6h-4v4H4zM14 10h6v10H10v-6', () => ghep('tru')],
  ['giao', 'Giao nhau', 'M4 4h10v10H4zM10 10h10v10H10z', () => ghep('giao')],
  ['song', 'Song song', 'M4 4h16v16H4zM8 8h8v8H8z', () => moBang('song')],
  ['lo', 'Rải lỗ', 'M5 5h.01M12 5h.01M19 5h.01M19 12h.01M19 19h.01M12 19h.01M5 19h.01M5 12h.01', () => moBang('lo')],
  ['', '', '', () => {}],
  ['nhom', 'Nhóm', 'M4 8V4h4M16 4h4v4M20 16v4h-4M8 20H4v-4M8 8h5v5H8zM11 11h5v5h-5z', nhomLai],
  ['bonhom', 'Bỏ nhóm', 'M4 4h7v7H4zM13 13h7v7h-7z', boNhom],
  ['khoa', 'Khóa', 'M6 11h12v9H6zM9 11V8a3 3 0 0 1 6 0v3', () => batCo(dangChon(), 'khoa')],
  ['', '', '', () => {}],
  ['can', 'Căn hàng', 'M4 3v18M8 6h12v4H8zM8 14h7v4H8z', () => {}],
  ['latn', 'Lật ngang', 'M12 3v18M9 7l-6 10h6zM15 7l6 10h-6z', () => quayQuanhTam(-1, 0, 0, 1)],
  ['latd', 'Lật dọc', 'M3 12h18M7 9L17 3v6zM7 15l10 6v-6z', () => quayQuanhTam(1, 0, 0, -1)],
  ['ban', 'Nhân bản', 'M8 8h12v12H8zM16 8V4H4v12h4', nhanBan],
];
const CAN: [Can, string][] = [['trai', 'Mép trái'], ['giuaN', 'Giữa theo chiều ngang'], ['phai', 'Mép phải'], ['tren', 'Mép trên'], ['giuaD', 'Giữa theo chiều dọc'], ['duoi', 'Mép dưới']];
const hinhVe = (d: string) => `<svg viewBox="0 0 24 24" aria-hidden="true"><path d="${d}"/></svg>`;

function ghep(kieu: 'ghep' | 'tru' | 'giao') {
  const ds = dangChon();
  if (ds.length < 2) return bao(kieu === 'tru' ? 'Chọn hình dùng để cắt trước, rồi giữ Shift chọn hình bị cắt sau cùng.' : 'Chọn ít nhất hai hình.');
  if (!suaDuoc()) return;
  if (ds.some((h) => h.dang.loai === 'lo')) return bao('Dãy lỗ khâu không ghép được. Bỏ chọn dãy lỗ rồi làm lại.');
  const duong = thu(() => ghepHinh(kieu, ds.map((h) => thanhDuong(h.dang))));
  if (!duong) return;
  const cuoi = ds[ds.length - 1];
  // Giữ id của hình chọn sau cùng để dãy lỗ vẫn biết viền gốc của nó.
  const moi: Hinh = { ...cuoi, ten: kieu === 'tru' ? cuoi.ten : tenMoi(kieu === 'ghep' ? 'Hình ghép' : 'Phần giao'), dang: { loai: 'duong', duong } };
  const bo = new Set(kieu === 'tru' ? [] : ds.map((h) => h.id));
  bv.chon = new Set([cuoi.id]);
  sua(bv.hinh.flatMap((h) => (h.id === cuoi.id ? [moi] : bo.has(h.id) ? [] : [h])));
}

function manVe() {
  oVe = true;
  lamMoiCot();
  app.innerHTML = `<header class="dau"><strong>DS File</strong><div class="ten"><span id="ten"></span><span id="tt" class="nho"></span></div>
<button id="ht">Hoàn tác</button><button id="ll">Làm lại</button><button id="mo">Mở</button><button id="luu">Lưu</button><button id="lm">Lưu bản mới</button><button id="xuat" class="chinh">Xuất cho RDWorks</button></header>
<div class="thanh lenh">${LENH.map(([id, ten, d]) => (!id ? '<span class="vach"></span>' : id === 'can' ? `<details class="menu"><summary class="nut">${hinhVe(d)}${ten}</summary><div>${CAN.map(([c, t]) => `<button data-can="${c}">${t}</button>`).join('')}</div></details>` : `<button class="nut" data-lenh="${id}">${hinhVe(d)}<span>${ten}</span></button>`)).join('')}</div>
<div class="thanh"><div id="ngu"></div><button class="nut" id="nho" aria-label="Thu nhỏ">−</button><button class="nut" id="to" aria-label="Phóng to">+</button><button class="nut" id="vua">Vừa màn hình</button><button class="nut" id="luoi">Lưới 10 mm</button><button class="nut" id="bat">Bắt điểm</button></div>
<div class="than"><nav class="congcu" aria-label="Công cụ vẽ">${CONG_CU.map(([id, ten, phim, d]) => `<button data-cc="${id}" title="${ten} (${phim})" aria-label="${ten}">${hinhVe(d)}</button>`).join('')}</nav>
<main id="khung"></main><aside class="cot" aria-label="Thuộc tính"></aside></div>`;
  const bam: Record<string, () => void> = {
    ht: hoanTac, ll: lamLai, mo: () => { roi(); void manMo({ veLai: manVe, moTep, moi }); }, luu: () => void luu(), lm: () => void luu(true),
    xuat: () => { if (!bv.hinh.some((h) => !h.an)) return bao('Bản vẽ chưa có hình nào để xuất.'); roi(); manXuat(manVe); },
    to: () => phong(1.25), nho: () => phong(0.8), vua: () => vuaKhung(), luoi: () => { ve.luoi = !ve.luoi; lam(); }, bat: () => { ve.bat = !ve.bat; lam(); },
  };
  for (const [id, f] of Object.entries(bam)) $('#' + id).onclick = f;
  document.querySelectorAll<HTMLElement>('[data-lenh]').forEach((b) => { b.onclick = LENH.find((l) => l[0] === b.dataset.lenh)![3]; });
  document.querySelectorAll<HTMLElement>('[data-can]').forEach((b) => { b.onclick = () => { b.closest('details')!.open = false; canHang(b.dataset.can as Can); }; });
  document.querySelectorAll<HTMLElement>('[data-cc]').forEach((b) => { b.onclick = () => datCongCu(b.dataset.cc as TenCongCu); });
  ganKhung();
  capNhat();
  vuaKhung();
}
function roi() { congCu[ve.congCu].bo?.(); tam.hinh = tam.xem = null; ve.congCu = 'chon'; oVe = false; }
function datCongCu(c: TenCongCu) { if (c !== ve.congCu) { congCu[ve.congCu].bo?.(); boBat(); } ve.congCu = c; lam(); }

function capNhat() {
  const s = daSua();
  document.title = `${s ? '• ' : ''}${bv.ten} - DS File`;
  if (!oVe) return;
  $('#ten').textContent = bv.ten;
  $('#tt').textContent = s ? 'Chưa lưu' : bv.luc ? `Đã lưu ${bv.luc}` : bv.goc === null ? 'Bản vẽ mới' : 'Chưa sửa gì';
  $<HTMLButtonElement>('#ht').disabled = !coTruoc();
  $<HTMLButtonElement>('#ll').disabled = !coSau();
  $('#luoi').setAttribute('aria-pressed', String(ve.luoi));
  $('#bat').setAttribute('aria-pressed', String(ve.bat));
  document.querySelectorAll<HTMLElement>('[data-cc]').forEach((b) => b.setAttribute('aria-pressed', String(b.dataset.cc === ve.congCu)));
  const ds = dangChon(), tat = (id: string, t: boolean) => { $<HTMLButtonElement>(`[data-lenh=${id}]`).disabled = t; };
  tat('nhom', ds.length < 2);
  tat('bonhom', !ds.some((h) => h.nhom));
  for (const id of ['khoa', 'latn', 'latd', 'ban']) tat(id, !ds.length);
  $('[data-lenh=khoa] span').textContent = ds.length && ds.every((h) => h.khoa) ? 'Mở khóa' : 'Khóa';
  nguCanh();
  veCot();
  veKhung();
}

/** Dòng dưới hàng nút: cảnh báo đường hở, tuỳ chọn của công cụ đang dùng. */
let khoaNgu = '';
function nguCanh() {
  const ho = duongHo(), n = soNutChon(), e = $('#ngu'), khoa = JSON.stringify([ve.congCu, n, ho.map((o) => o.h.id + o.h.ten)]);
  if (khoa === khoaNgu && e.childElementCount) return;
  khoaNgu = khoa;
  const ten = [...new Set(ho.map((o) => o.h.ten))];
  e.innerHTML = (ho.length ? `<span class="ho" role="status">${ho.length} đường chưa khép kín: ${thoat(ten.slice(0, 2).join(', '))}${ten.length > 2 ? '…' : ''}</span><button class="nut" id="xemho">Xem</button><button class="nut" id="noikin">Nối kín</button>` : '')
    + (ve.congCu === 'dagiac' ? `<label class="ngang">Số cạnh <input type="text" inputmode="numeric" id="canh" value="${ve.canh}"></label>` : '')
    + (ve.congCu === 'nut' && n ? '<button class="nut" id="nnhon">Góc nhọn</button><button class="nut" id="nmem">Cong mềm</button><button class="nut" id="nxoa">Xóa điểm</button>' : '')
    + `<span class="mo nho">${GIUP[ve.congCu]}</span>`;
  const gan = (id: string, f: () => void) => { const b = document.getElementById(id); if (b) b.onclick = f; };
  let i = 0;
  gan('xemho', () => { const ds = duongHo(), o = ds[i++ % ds.length]; bv.chon = new Set([o.h.id]); ve.congCu = 'chon'; lam(); const c = o.p.dau, d = o.p.doan[o.p.doan.length - 1].d, r = Math.max(o.mm, 8); vuaKhung({ x: (c.x + d.x) / 2 - r, y: (c.y + d.y) / 2 - r, w: 2 * r, h: 2 * r }); });
  gan('noikin', noiKinHet);
  gan('nnhon', () => doiNut('nhon'));
  gan('nmem', () => doiNut('mem'));
  gan('nxoa', xoaNut);
  const c = document.getElementById('canh') as HTMLInputElement | null;
  if (c) c.onchange = () => { const v = parseInt(c.value); if (v >= 3 && v <= 60) ve.canh = v; else bao('Số cạnh từ 3 đến 60.'); c.value = String(ve.canh); };
}

async function moTep(ten?: string, chu?: string, tep?: FileSystemFileHandle) {
  try {
    const f = ten !== undefined ? { ten, chu: chu!, tep } : await chonMo();
    if (!f) return;
    let xong: boolean;
    try {
      xong = /\.dxf$/i.test(f.ten) ? await nhapNgoai(f.ten, f.chu) : await moChu(f.ten, f.chu, f.tep);
    } catch (e) {
      if (!(e instanceof FileNgoai)) throw e;
      xong = await nhapNgoai(f.ten, f.chu);
    }
    if (xong) manVe();
  } catch (e) {
    if (!daHuy(e)) await hoi('Không mở được file', (e as Error).message, ['Đóng']);
  }
}
async function moi() { if (await taoMoi()) manVe(); }

const PHIM: Record<string, TenCongCu> = { v: 'chon', f10: 'nut', f5: 'but', f6: 'cn', f7: 'tron', y: 'dagiac', d: 'do' };
const PHIM_CTRL: Record<string, () => void> = {
  g: nhomLai, u: boNhom, d: nhanBan, c: chep, v: () => dan(), y: lamLai,
  x: () => { chep(); xoa(); },
  q: () => suaChon(doiSangDuong),
  a: () => { bv.chon = new Set(bv.hinh.filter((h) => !h.an && !h.khoa).map((h) => h.id)); lam(); },
};
addEventListener('keydown', (e) => {
  if ($<HTMLDialogElement>('#hoi').open) return;
  const lenh = e.ctrlKey || e.metaKey, phim = e.key.toLowerCase(), dich = e.target as Element;
  if (lenh && phim === 's') { e.preventDefault(); (document.activeElement as HTMLElement | null)?.blur(); void luu(e.shiftKey); return; }
  if (lenh && phim === 'o') { e.preventDefault(); void moTep(); return; }
  if (!oVe || dich.matches?.('input, select')) return;
  if (tam.hinh) return e.preventDefault(); // đang kéo dở thì không nhận lệnh khác
  if (!lenh && !dich.matches?.('button, summary') && congCu[ve.congCu].phim?.(phim, e)) return e.preventDefault();
  const nhich: Record<string, [number, number]> = { arrowleft: [-1, 0], arrowright: [1, 0], arrowup: [0, -1], arrowdown: [0, 1] };
  if (lenh && phim === 'z') (e.shiftKey ? lamLai : hoanTac)();
  else if (lenh) { if (e.altKey || e.shiftKey || !PHIM_CTRL[phim]) return; PHIM_CTRL[phim](); }
  else if (e.altKey) return;
  else if (phim === 'delete' || phim === 'backspace') xoa();
  else if (phim === 'escape') { bv.chon.clear(); datCongCu('chon'); }
  else if (phim === 'f4') vuaKhung();
  else if (PHIM[phim]) datCongCu(PHIM[phim]);
  else if (phim === ' ' && !dich.matches?.('button, summary')) datPhimCach(true);
  else if (nhich[phim]) { const [x, y] = nhich[phim], s = e.shiftKey ? 1 : 0.1; if (bv.chon.size) suaChon((h) => ({ ...h, dang: doi(h.dang, x * s, y * s) })); }
  else return;
  e.preventDefault();
});
addEventListener('keyup', (e) => { if (e.key === ' ' && oVe) datPhimCach(false); });
addEventListener('blur', () => { if (oVe) datPhimCach(false); });
addEventListener('beforeunload', (e) => { if (daSua()) e.preventDefault(); });
addEventListener('click', (e) => { const m = document.querySelector<HTMLDetailsElement>('.menu[open]'); if (m && !m.contains(e.target as Node)) m.open = false; });

khiDoi(capNhat);
manVe();
await moNhap();
vuaKhung();
