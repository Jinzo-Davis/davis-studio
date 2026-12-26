import { doi } from '../../loi/hinh-hoc';
import type { MocGian, Truc } from '../../loi/gian-deu';
import { khongCat } from '../../loi/anh-demo';
import { batCo, dongBang, lamMoiCot, moBang, veCot } from './bang';
import { chuCanXem, boNhom, bv, canHang, chep, tachRoi, gopLai, coSau, coTruoc, dan, danBang, dangChon, coSua, chuyenTab, daSua, doiSangDuong, donCu, dongTab, dsTab, duocThoat, duongHo, ghiNgay, giuBan, gian, hoanTac, khiDoi, lam, lamLai, luu, moNhap, nhanBan, nhapLuc, nhomLai, noiMan, quayQuanhTam, sua, suaChon, suaDuoc, taoMoi, tenBan, themTab, xoa, type Can } from './ban-ve';
import { $, bao, hoi, thoat } from './chung';
import './cong-cu/chon';
import './cong-cu/chu';
import { dangGo, xongGo } from './cong-cu/go-chu';
import { doiDoan, doiNut, themDiem, tachGoc, ttNut, xoaNut } from './cong-cu/nut';
import './cong-cu/ve-hinh';
import { boBat, congCu, datPhimCach, chonMot, ganKhung, mm, nhin, phong, tam, ve, veKhung, vuaKhung, xoaGiong, type TenCongCu } from './khung-ve';
import { ALT, bangPhim, CTRL, phimCua } from './phim';
import { khungCua } from '../../loi/hinh-hoc';
import { doiKho, ganMenuToi, menuToi, toi, vao } from './dang-nhap';
import { manNhanVien } from './man-nhan-vien';
import { anhKhach } from './man-anh';
import { laAnh, manAnhNet } from './man-anh-net';
import { luuDemo, manDemo } from './man-demo';
import { demLai, datVungDemo, manDon, taoDon } from './man-don';
import { manKhoCat } from './man-kho-cat';
import { luuVaoKho, manKho } from './man-kho';
import { dauKhu } from './dau';
import { hoiCu, manMo } from './man-mo';
import { coThieuFont, hoiThayFont } from './man-thay-font';
import { manXuat } from './man-xuat';
import { doiTang, phoi } from './phoi-hinh';
import { anhKem, boKem, chonAnh, dangDo, dichKem, nhacDo, nhichAnh, noiNet, themAnh, thoiDo, xoaAnh } from './anh-nen';
import { moTepNay } from './nhap-ngoai';
import { chonMo, daHuy, docTep, type TepMo } from './tep';

const app = $('#app');
const CONG_CU: [TenCongCu, string, string, string][] = [
  ['chon', 'Chọn và di chuyển', 'V', 'M5 3l14 8-6 2-3 6z'],
  ['nut', 'Shape: bo góc, chỉnh điểm nút', 'F10', 'M5 5h4v4H5zM15 15h4v4h-4zM9 7c6 0 8 3 8 8'],
  ['but', 'Bút vẽ đường cong', 'F5', 'M4 20l2-7L16 3l5 5-10 10zM6 13l5 5'],
  ['cn', 'Chữ nhật bo góc', 'F6', 'M8 5h8a4 4 0 0 1 4 4v6a4 4 0 0 1-4 4H8a4 4 0 0 1-4-4V9a4 4 0 0 1 4-4z'],
  ['tron', 'Hình tròn', 'F7', 'M12 4a8 8 0 1 0 0 16 8 8 0 0 0 0-16z'],
  ['dagiac', 'Đa giác', 'Y', 'M12 3l8.5 6.2-3.2 10H6.7l-3.2-10z'],
  ['chu', 'Chữ', 'F8', 'M5 6V4h14v2M12 4v16M9 20h6'],
  ['do', 'Đo khoảng cách', 'D', 'M3 16L16 3l5 5L8 21zM7 12l2 2M11 8l2 2'],
];
const GIUP: Record<TenCongCu, string> = {
  chon: 'Giữ phím cách và kéo: dời trang. Shift và kéo nút góc: to nhỏ đều 4 phía. Bấm lại hình: xoay. Đang kéo, chuột phải: nhân bản.',
  nut: 'Kéo nét để uốn cong. Bấm đúp lên nét: thêm điểm. Bấm đúp vào điểm: xóa điểm. Kéo ở chỗ trống: chọn nhiều điểm. Chữ nhật: kéo góc để bo tròn.',
  but: 'Bấm: đoạn thẳng. Bấm giữ và kéo: đường cong. Bấm điểm đầu: khép kín. Enter: kết thúc đường hở.',
  cn: 'Kéo để vẽ. Giữ Shift: hình vuông.', tron: 'Kéo để vẽ. Giữ Shift: tròn đều.', dagiac: 'Nhập số cạnh rồi kéo để vẽ. Giữ Shift: đều hai chiều.', chu: 'Bấm chỗ cần đặt chữ rồi gõ luôn. Sửa lại thì bấm đúp vào chữ.', do: 'Kéo từ điểm này tới điểm kia. Giữ Shift: đo ngang hoặc dọc.',
};
let oVe = false;

const LENH: [string, string, string, () => void][] = [
  ['ghep', 'Ghép', 'M4 4h10v6h6v10H10v-6H4z', () => phoi('ghep')],
  ['tru', 'Cắt trừ', 'M4 4h10v6h-4v4H4zM14 10h6v10H10v-6', () => phoi('tru')],
  ['giao', 'Giao nhau', 'M4 4h10v10H4zM10 10h10v10H10z', () => phoi('giao')],
  ['song', 'Contour', 'M4 4h16v16H4zM8 8h8v8H8z', () => moBang('song')],
  ['lo', 'Rải lỗ', 'M5 5h.01M12 5h.01M19 5h.01M19 12h.01M19 19h.01M12 19h.01M5 19h.01M5 12h.01', () => moBang('lo')],
  ['', '', '', () => {}],
  ['nhom', 'Nhóm', 'M4 8V4h4M16 4h4v4M20 16v4h-4M8 20H4v-4M8 8h5v5H8zM11 11h5v5h-5z', nhomLai],
  ['bonhom', 'Bỏ nhóm', 'M4 4h7v7H4zM13 13h7v7h-7z', boNhom],
  ['khoa', 'Khóa', 'M6 11h12v9H6zM9 11V8a3 3 0 0 1 6 0v3', () => batCo(dangChon(), 'khoa')],
  ['', '', '', () => {}],
  ['can', 'Căn, giãn đều', 'M4 3v18M8 6h12v4H8zM8 14h7v4H8z', () => {}],
  ['latn', 'Lật ngang', 'M12 3v18M9 7l-6 10h6zM15 7l6 10h-6z', () => quayQuanhTam(-1, 0, 0, 1)],
  ['latd', 'Lật dọc', 'M3 12h18M7 9L17 3v6zM7 15l10 6v-6z', () => quayQuanhTam(1, 0, 0, -1)],
  ['ban', 'Nhân bản', 'M8 8h12v12H8zM16 8V4H4v12h4', nhanBan],
];
const CAN: [Can, string, string][] = [['trai', 'Mép trái', 'L'], ['giuaN', 'Thẳng tâm theo chiều dọc', 'C'], ['phai', 'Mép phải', 'R'], ['tren', 'Mép trên', 'T'], ['giuaD', 'Thẳng tâm theo chiều ngang', 'E'], ['duoi', 'Mép dưới', 'B']];
const GIAN: [Truc, MocGian, string, string][] = [['n', 'tam', 'Hàng ngang, tâm cách đều', 'E'], ['d', 'tam', 'Hàng dọc, tâm cách đều', 'C'], ['n', 'khe', 'Hàng ngang, khe hở đều', 'P'], ['d', 'khe', 'Hàng dọc, khe hở đều', 'A']];
/** Phím giãn đều của Corel: Shift kèm chữ. */
const PHIM_GIAN: Record<string, [Truc, MocGian]> = { ...Object.fromEntries(GIAN.map(([t, m, , k]) => [k.toLowerCase(), [t, m]])), l: ['n', 'dau'], r: ['n', 'cuoi'], t: ['d', 'dau'], b: ['d', 'cuoi'] };
const PHIM_LENH: Record<string, string> = { nhom: `${CTRL}+G`, bonhom: `${CTRL}+U`, ban: `${CTRL}+D`, song: `${CTRL}+F9` };
const hinhVe = (d: string) => `<svg viewBox="0 0 24 24" aria-hidden="true"><path d="${d}"/></svg>`;

function manVe() {
  oVe = true;
  lamMoiCot();
  // Nhân viên chỉ làm việc với Kho thiết kế: không mở và không lưu ra máy.
  const ql = toi!.quanLy;
  app.innerHTML = `${dauKhu('ve', `<span class="cap"><button id="ht" title="Hoàn tác (${CTRL}+Z)" aria-label="Hoàn tác">${hinhVe('M9 7L4 12l5 5M4 12h10a6 6 0 0 1 6 6')}</button><button id="ll" title="Làm lại (${CTRL}+Shift+Z)" aria-label="Làm lại">${hinhVe('M15 7l5 5-5 5M20 12H10a6 6 0 0 0-6 6')}</button></span>${ql ? '<button id="mo">Mở</button>' : ''}<details class="menu tren"><summary>Demo</summary><div><button id="dtao">Tạo đơn demo</button><button id="dmo">Thư viện demo</button><button id="dluu">Lưu vào thư viện</button><button id="danh">Ảnh gửi khách</button><button id="dvung">Đặt lại vùng demo của đơn</button></div></details><details class="menu tren" id="oluu"><summary id="luu" title="${CTRL}+S: lưu ngay vào chỗ đang làm">Lưu</summary><div></div></details><button id="xuat" class="chinh">Xuất cho RDWorks</button>${menuToi(ql ? '' : '<button id="tuluu">Bản tự lưu trong máy</button>')}`, '<span id="ten"></span><span id="tt" class="nho"></span>')}
<div class="tabs"><div class="day-tab" role="tablist" aria-label="Các bản vẽ đang mở"></div><button id="tab" title="Mở thêm bản vẽ mới" aria-label="Tab mới">+</button><a id="cuaso" href="${location.pathname}" target="_blank" title="Mở thêm một cửa sổ DS File, để xem hai bản cạnh nhau">Mở cửa sổ khác</a></div>
<div class="thanh lenh"><div id="cucong" hidden></div><div id="dslenh">${LENH.map(([id, ten, d]) => (!id ? '<span class="vach"></span>' : id === 'can' ? `<details class="menu"><summary class="nut">${hinhVe(d)}${ten}</summary><div>${CAN.map(([c, t, k]) => `<button data-can="${c}">${t}<kbd>${k}</kbd></button>`).join('')}<b class="nho">Giãn đều</b>${GIAN.map(([r, m, t, k]) => `<button data-gian="${r},${m}">${t}<kbd>Shift+${k}</kbd></button>`).join('')}</div></details>` : `<button class="nut" data-lenh="${id}"${PHIM_LENH[id] ? ` title="${ten} (${PHIM_LENH[id]})"` : ''}>${hinhVe(d)}<span>${ten}</span></button>`)).join('')}</div></div>
<div class="than"><nav class="congcu" aria-label="Công cụ vẽ">${CONG_CU.map(([id, ten, phim, d]) => `<button data-cc="${id}" title="${ten} (${phim})" aria-label="${ten}">${hinhVe(d)}</button>`).join('')}<button id="anhnet" title="Ảnh thành nét khắc: tách nét từ logo, bản vẽ phác">${hinhVe('M4 5h16v14H4zM4 16l5-5 4 4 3-3 4 4M15 9h.01')}<span>Từ ảnh</span></button></nav>
<main id="khung"></main><aside class="cot" aria-label="Thuộc tính"></aside></div>
<div class="thanh day-ve"><div id="ngu"></div><button class="nut" id="luoi">Lưới 10 mm</button><button class="nut" id="bat">Bắt điểm</button><button class="nut" id="phim">Phím tắt</button><span class="vach"></span><button class="nut" id="nho" aria-label="Thu nhỏ">−</button><button class="nut" id="vua">Vừa màn hình</button><button class="nut" id="to" aria-label="Phóng to">+</button></div>`;
  const bam: Record<string, () => void> = {
    ht: hoanTac, ll: lamLai, mo: () => { roi(); void manMo({ veLai: manVe, moTep, moi }); }, luu: dungLuu,
    xuat: () => { if (!bv.hinh.some((h) => !h.an && !khongCat(h))) return bao('Bản vẽ chưa có hình nào để xuất.'); roi(); manXuat(manVe); },
    don: () => { roi(); void manDon(manVe); }, kho: () => { roi(); void manKhoCat(manVe); }, khotk: () => { roi(); void manKho(manVe); }, dtao: () => void taoDon(),
    dmo: () => { roi(); void manDemo(manVe); }, dluu: () => void luuDemo(), danh: () => void giuBan(anhKhach), dvung: datVungDemo, anhnet: () => { roi(); void manAnhNet(manVe); },
    tab: () => { themTab(); },
    phim: bangPhim, to: () => phong(1.25), nho: () => phong(0.8), vua: () => vuaKhung(), luoi: () => { ve.luoi = !ve.luoi; lam(); }, bat: () => { ve.bat = !ve.bat; lam(); },
  };
  bam.tuluu = async () => { document.querySelector<HTMLDetailsElement>('.toi')!.open = false; try { if (await hoiCu()) manVe(); } catch (e) { await hoi('Không mở được bản này', (e as Error).message, ['Đóng']); } };
  for (const [id, f] of Object.entries(bam)) { const b = document.getElementById(id); if (b) b.onclick = f; }
  document.querySelectorAll<HTMLElement>('[data-lenh]').forEach((b) => { b.onclick = LENH.find((l) => l[0] === b.dataset.lenh)![3]; });
  document.querySelectorAll<HTMLElement>('[data-can]').forEach((b) => { b.onclick = () => { b.closest('details')!.open = false; canHang(b.dataset.can as Can); }; });
  document.querySelectorAll<HTMLElement>('.lenh [data-gian]').forEach((b) => { b.onclick = () => { b.closest('details')!.open = false; const [r, m] = b.dataset.gian!.split(',') as [Truc, MocGian]; gian(r, m); }; });
  document.querySelectorAll<HTMLElement>('[data-cc]').forEach((b) => { b.onclick = () => datCongCu(b.dataset.cc as TenCongCu); });
  ganTab();
  ganMenuToi(duocThoat, () => { roi(); void manNhanVien(manVe); });
  ganKhung();
  capNhat();
  vuaKhung();
}
/** Các chỗ lưu được của bản đang vẽ. Dòng có phím tắt là chỗ Ctrl+S sẽ lưu vào. */
function dungLuu() {
  const { don, kho, demo, tep, tuMau } = bv, ql = toi!.quanLy, dang = don ? 'ldon' : kho ? (ql || kho.cua ? 'lvkho' : '') : demo ? 'lmau' : tuMau ? '' : ql && tep ? 'lm' : 'lkho';
  const ds: [string, string, string, () => unknown][] = [];
  if (!don && demo) ds.push(['lmau', 'Lưu đè mẫu demo', [demo.ma, demo.ten].filter(Boolean).join(' '), () => luu()]);
  ds.push(['ldon', 'Lưu vào đơn demo', don ? `Đơn ${don.ma}` : 'Tạo đơn mới từ bản này', () => (don ? luu() : taoDon())]);
  if (ql || (!don && kho?.cua)) ds.push(['lvkho', 'Lưu vào Kho thiết kế', !don && kho ? `Lưu đè "${kho.ten}"` : 'Đặt tên, chọn thư mục', () => (!don && kho ? luu() : luuVaoKho())]);
  if (ql) ds.push(['lm', 'Lưu vào máy tính', dang === 'lm' ? `Lưu đè "${tep!.name}"` : 'Chọn chỗ lưu file .svg', () => luu(dang !== 'lm')]);
  ds.push(['lkho', 'Lưu thành file mới', 'File riêng trong Kho thiết kế', luuVaoKho]);
  if (!don && !kho && !demo && !tep && tuMau) ds.push(['lmau', 'Lưu đè mẫu demo', [tuMau.ma, tuMau.ten].filter(Boolean).join(' '), () => luu()]);
  const o = $('#oluu > div');
  o.innerHTML = ds.map(([id, ten, phu]) => `<button id="${id}"><span>${ten}${id === dang ? `<kbd>${CTRL}+S</kbd>` : ''}</span><small>${thoat(phu)}</small></button>`).join('');
  for (const [id, , , f] of ds) $(`#${id}`).onclick = () => { $<HTMLDetailsElement>('#oluu').open = false; void f(); };
}
/** Đổi khu từ thanh trên cùng khi đang ở màn khác: về bản vẽ rồi mở khu đó. */
addEventListener('click', (e) => {
  const khu = (e.target as Element).closest<HTMLElement>('[data-di]')?.dataset.di;
  if (!khu) return;
  $('#ve').click();
  if (oVe) document.getElementById(khu)?.click();
});
noiNet.mo = (anh, a) => { roi(); void manAnhNet(manVe, { anh, ten: a.ten, cho: a }); };
function roi() { chonMot.f = null; thoiDo(); xongGo(); congCu[ve.congCu].bo?.(); tam.hinh = tam.xem = null; ve.congCu = 'chon'; oVe = false; }
function datCongCu(c: TenCongCu) { chonMot.f = null; thoiDo(); if (c !== 'chon') chonAnh(''); xongGo(); if (c !== ve.congCu) { congCu[ve.congCu].bo?.(); boBat(); } ve.congCu = c; if (c !== 'chon') ccTruoc = c; lam(); }

/** Dòng dưới tên file: đã lưu chưa, bản nháp tự lưu lúc nào. */
function veTrangThai(s = daSua()) {
  const n = nhapLuc(), e = $('#tt');
  e.textContent = !s ? (bv.luc ? `Đã lưu ${bv.luc}` : bv.goc === null ? 'Bản vẽ mới' : 'Chưa sửa gì') : n === 'loi' ? 'Chưa lưu. Máy không tự lưu nháp được!' : n ? `Chưa lưu, nháp tự lưu ${new Date(n).toLocaleTimeString('vi-VN', { hour: '2-digit', minute: '2-digit' })}` : 'Chưa lưu';
  e.title = !s ? '' : n === 'loi' ? 'Bấm Lưu ngay để khỏi mất bản vẽ.' : 'Bản nháp nằm trong máy này. Mất điện hay lỡ đóng trình duyệt thì mở lại app sẽ thấy.';
}
const vach = () => $('.day-tab');
/** Sửa tại chỗ chứ không dựng lại, để cú bấm vào tab không bị mất khi tên hoặc dấu chưa lưu vừa đổi. */
function veTab(s = daSua()) {
  const ds = dsTab(s), d = vach();
  if ([...d.children].map((e) => (e as HTMLElement).dataset.tab).join() !== ds.map((t) => t.id).join()) {
    d.innerHTML = ds.map((t) => `<div class="tab1" role="presentation" data-tab="${t.id}"><button class="chon-tab" role="tab"><i aria-hidden="true"></i><span></span></button><button class="dong-tab">×</button></div>`).join('');
  }
  ds.forEach((t, i) => {
    const e = d.children[i] as HTMLElement, [chon, dong] = e.querySelectorAll('button');
    if (chon.getAttribute('aria-selected') !== String(t.dang)) { chon.setAttribute('aria-selected', String(t.dang)); if (t.dang) e.scrollIntoView({ block: 'nearest', inline: 'nearest' }); }
    e.classList.toggle('sua', t.sua);
    chon.title = `${t.ten}${t.sua ? ' (chưa lưu)' : ''}${i < 9 ? `, ${ALT}+${i + 1}` : ''}`;
    chon.lastElementChild!.textContent = t.ten;
    dong.setAttribute('aria-label', `Đóng ${t.ten}${t.sua ? ', chưa lưu' : ''}`);
  });
}
function ganTab() {
  const cua = (e: Event) => (e.target as Element).closest<HTMLElement>('[data-tab]')?.dataset.tab;
  vach().onclick = (e) => { const id = cua(e); if (id) { if ((e.target as Element).closest('.dong-tab')) void dongTab(id); else chuyenTab(id); } };
  vach().onauxclick = (e) => { const id = cua(e); if (id && e.button === 1) { e.preventDefault(); void dongTab(id); } };
  vach().onmousedown = (e) => { if (e.button === 1) e.preventDefault(); };
  vach().onwheel = (e) => { vach().scrollLeft += e.deltaY || e.deltaX; };
}
noiMan.roi = () => { chonMot.f = null; chonAnh(''); (document.activeElement as HTMLElement | null)?.blur?.(); xongGo(); congCu[ve.congCu].bo?.(); boBat(); dongBang(); tam.hinh = tam.xem = null; ve.congCu = 'chon'; };
noiMan.layNhin = () => ({ ...nhin });
noiMan.datNhin = (n) => { if (n) Object.assign(nhin, n); else if (oVe) vuaKhung(); };
noiMan.nhap = () => { if (oVe) veTrangThai(); };

function capNhat() {
  const s = daSua();
  document.title = `${s ? '• ' : ''}${bv.ten} - DS File`;
  if (!oVe) return;
  $('#ten').textContent = tenBan();
  veTrangThai(s);
  veTab(s);
  $<HTMLButtonElement>('#ht').disabled = !coTruoc();
  $<HTMLButtonElement>('#ll').disabled = !coSau();
  $('#luoi').setAttribute('aria-pressed', String(ve.luoi));
  $('#bat').title = `Bắt điểm (${ALT}+Z)`;
  $('#bat').setAttribute('aria-pressed', String(ve.bat));
  document.querySelectorAll<HTMLElement>('[data-cc]').forEach((b) => b.setAttribute('aria-pressed', String(b.dataset.cc === ve.congCu)));
  const ds = dangChon(), tat = (id: string, t: boolean) => { $<HTMLButtonElement>(`[data-lenh=${id}]`).disabled = t; };
  tat('nhom', ds.length < 2);
  tat('bonhom', !ds.some((h) => h.nhom || h.dang.loai === 'lo'));
  for (const id of ['khoa', 'latn', 'latd', 'ban']) tat(id, !ds.length);
  $('[data-lenh=khoa] span').textContent = ds.length && ds.every((h) => h.khoa) ? 'Mở khóa' : 'Khóa';
  nguCanh();
  veCot();
  veKhung();
}

/** Dòng dưới hàng nút: cảnh báo đường hở, tuỳ chọn của công cụ đang dùng. */
let khoaNgu = '';
function nguCanh() {
  const ho = duongHo(), xem = chuCanXem(), n = ve.congCu === 'nut' ? ttNut() : null, giup = chonMot.f ? chonMot.nhac : dangDo() ? nhacDo() : dangGo() ? 'Gõ thẳng trên bản vẽ. Enter: xuống dòng. Esc hoặc bấm ra ngoài: xong.' : GIUP[ve.congCu], e = $('#ngu'), khoa = JSON.stringify([ve.congCu, n, giup, ho.map((o) => o.h.id + o.h.ten), xem.map((h) => h.id + h.xem)]);
  if (khoa === khoaNgu && e.childElementCount) return;
  khoaNgu = khoa;
  const ten = [...new Set(ho.map((o) => o.h.ten))];
  e.innerHTML = (ho.length ? `<span class="ho" role="status">${ho.length} chỗ hở dưới 1 mm: ${thoat(ten.slice(0, 2).join(', '))}${ten.length > 2 ? '…' : ''}</span><button class="nut" id="xemho">Xem</button>` : '')
    + (xem.length ? `<span class="ho" role="status">${xem.length} chữ từ file .cdr cần xem lại</span>${coThieuFont() ? '<button class="nut" id="thayfont">Thay font thiếu</button>' : ''}<button class="nut" id="xemchu">Xem</button>${xem.length > 1 && xem.some((h) => h.xem === 'lech') ? '<button class="nut" id="xemhet">Đã xem hết</button>' : ''}` : '')
    + `<span class="mo nho giup" title="${giup}">${giup}</span>`;
  // Tuỳ chọn của công cụ đang dùng thay chỗ hàng lệnh, để bản vẽ không bị đẩy lệch.
  const cc = $('#cucong');
  cc.innerHTML = (ve.congCu === 'dagiac' ? `<label class="ngang">Số cạnh <input type="text" inputmode="numeric" id="canh" value="${ve.canh}"></label>` : '')
    + (n?.cn ? '<button class="nut" id="ntach">Chỉnh từng điểm</button>' : n ? ([['nthem', 'Thêm điểm', n.doan], ['nxoa', 'Xóa điểm', n.nut], ['ncong', 'Uốn cong', n.doan], ['nthang', 'Làm thẳng', n.doan], ['nnhon', 'Góc nhọn', n.nut], ['nmem', 'Cong mềm', n.nut]] as const).map(([id, t, co]) => `<button class="nut" id="${id}"${co ? '' : ' disabled'}>${t}</button>`).join('') : '');
  cc.hidden = !cc.childElementCount;
  $('#dslenh').hidden = !cc.hidden;
  const gan = (id: string, f: () => void) => { const b = document.getElementById(id); if (b) b.onclick = f; };
  let i = 0;
  gan('xemho', () => { const ds = duongHo(), o = ds[i++ % ds.length]; bv.chon = new Set([o.h.id]); ve.congCu = 'chon'; lam(); const c = o.p.dau, d = o.p.doan[o.p.doan.length - 1].d, r = Math.max(o.mm, 8); vuaKhung({ x: (c.x + d.x) / 2 - r, y: (c.y + d.y) / 2 - r, w: 2 * r, h: 2 * r }); });
  gan('thayfont', () => void hoiThayFont());
  gan('xemchu', () => { const ds = chuCanXem(), h = ds[(ds.findIndex((q) => bv.chon.has(q.id)) + 1) % ds.length]; bv.chon = new Set([h.id]); ve.congCu = 'chon'; lam(); const k = khungCua([h])!, r = Math.max(k.w, k.h) * 0.6; vuaKhung({ x: k.x - r, y: k.y - r, w: k.w + 2 * r, h: k.h + 2 * r }); });
  gan('xemhet', () => sua(bv.hinh.map((h) => (h.xem === 'lech' && !h.an ? { ...h, xem: undefined } : h))));
  gan('nnhon', () => doiNut('nhon'));
  gan('nmem', () => doiNut('mem'));
  gan('nxoa', xoaNut);
  gan('nthem', themDiem);
  gan('ncong', () => doiDoan('cong'));
  gan('nthang', () => doiDoan('thang'));
  gan('ntach', tachGoc);
  const c = document.getElementById('canh') as HTMLInputElement | null;
  if (c) c.onchange = () => { const v = parseInt(c.value); if (v >= 3 && v <= 60) ve.canh = v; else bao('Số cạnh từ 3 đến 60.'); c.value = String(ve.canh); };
}

async function moTep(cho?: TepMo) {
  if (!toi!.quanLy) return bao('File .cdr, .svg, .dxf do admin đưa vào Kho thiết kế. Cần file có sẵn thì mở trong kho.');
  try {
    const f = cho ?? (await chonMo());
    if (!f) return;
    if (await moTepNay(f)) manVe();
  } catch (e) {
    if (!daHuy(e)) await hoi('Không mở được file', (e as Error).message, ['Đóng']);
  }
}
async function moi() { if (await taoMoi()) manVe(); }

const PHIM: Record<string, TenCongCu> = { v: 'chon', f10: 'nut', a: 'nut', f5: 'but', s: 'but', f6: 'cn', m: 'cn', f7: 'tron', o: 'tron', y: 'dagiac', f8: 'chu', x: 'chu', d: 'do' };
const PHIM_CAN: Record<string, Can> = Object.fromEntries(CAN.map(([c, , k]) => [k.toLowerCase(), c]));
const vuaChon = () => { const k = khungCua(dangChon()); if (k) vuaKhung(k); };
const PHIM_CTRL: Record<string, () => void> = {
  g: nhomLai, u: boNhom, d: nhanBan, c: chep, y: lamLai, k: tachRoi, l: gopLai, e: () => $('#xuat').click(), i: () => void moTep(), f9: () => moBang('song'),
  x: () => { chep(); xoa(); },
  ']': () => doiTang('len'), '[': () => doiTang('xuong'),
  q: () => suaChon(doiSangDuong),
  a: () => { bv.chon = new Set(bv.hinh.filter((h) => !h.an && !h.khoa).map((h) => h.id)); lam(); },
};
const PHIM_DON: Record<string, () => void> = {
  f4: () => vuaKhung(), f3: () => phong(0.5), f2: () => phong(2), '+': () => dan(dangChon(), 0), '?': bangPhim, f1: bangPhim,
};
let ccTruoc: TenCongCu = 'cn', daKeoTrang = false;
addEventListener('pointerdown', () => { daKeoTrang = true; }, true);
addEventListener('keydown', (e) => {
  if ($<HTMLDialogElement>('#hoi').open || !toi?.thietKe) return;
  const lenh = e.ctrlKey || e.metaKey, phim = phimCua(e), dich = e.target as Element;
  if (lenh && phim === 's') { e.preventDefault(); (document.activeElement as HTMLElement | null)?.blur(); void luu(e.shiftKey); return; }
  if (lenh && phim === 'o') { e.preventDefault(); xongGo(); void moTep(); return; }
  if (!oVe || dich.matches?.('input, select, textarea')) return;
  if (tam.hinh) { if (phim === '+') congCu[ve.congCu].nhan?.(); return e.preventDefault(); } // đang kéo dở thì không nhận lệnh khác
  const tren = !!dich.matches?.('button, summary');
  if (!lenh && !tren && congCu[ve.congCu].phim?.(phim, e)) return e.preventDefault();
  const nhich: Record<string, [number, number]> = { arrowleft: [-1, 0], arrowright: [1, 0], arrowup: [0, -1], arrowdown: [0, 1] };
  if (lenh && phim === 'z') (e.shiftKey ? lamLai : hoanTac)();
  else if (lenh && phim === 'v' && !e.altKey && !e.shiftKey) return choDan(); // để trình duyệt báo có ảnh hay không
  else if (lenh) { if (e.altKey || e.shiftKey || !PHIM_CTRL[phim]) return; PHIM_CTRL[phim](); }
  else if (e.altKey) { if (/^Digit[1-9]$/.test(e.code)) { const t = dsTab()[+e.code[5] - 1]; if (t) chuyenTab(t.id); return e.preventDefault(); } if (phim !== 'z') return; $('#bat').click(); }
  else if (phim === 'delete' || phim === 'backspace') { if (!xoaAnh() && !xoaGiong()) { if (!anhKem()) xoa(); else if (suaDuoc()) sua(bv.hinh.filter((h) => !bv.chon.has(h.id)), bv.giong, '', boKem()); } }
  else if (phim === 'escape' && chonMot.f) { chonMot.f = null; lam(); }
  else if (phim === 'escape' && dangDo()) { thoiDo(); lam(); }
  else if (phim === 'escape') { bv.chon.clear(); chonAnh(''); datCongCu('chon'); }
  else if (e.shiftKey && phim === 'f2') vuaChon();
  else if (e.shiftKey && (phim === 'pageup' || phim === 'pagedown')) doiTang(phim === 'pageup' ? 'dau' : 'cuoi');
  else if (PHIM_DON[phim]) PHIM_DON[phim]();
  else if (e.shiftKey && PHIM_GIAN[phim]) { if (bv.chon.size) gian(...PHIM_GIAN[phim]); }
  else if (PHIM_CAN[phim] && !e.shiftKey) { if (bv.chon.size) canHang(PHIM_CAN[phim]); }
  else if (PHIM[phim] && !e.shiftKey) datCongCu(PHIM[phim]);
  else if (phim === ' ' && !tren) { if (!e.repeat) daKeoTrang = false; datPhimCach(true); }
  else if (nhich[phim]) { const [x, y] = nhich[phim], s = e.shiftKey ? 1 : 0.1; if (!nhichAnh(x * s, y * s) && bv.chon.size && suaDuoc()) sua(bv.hinh.map((h) => !bv.chon.has(h.id) ? h : { ...h, dang: doi(h.dang, x * s, y * s) }), bv.giong, '', dichKem(x * s, y * s)); }
  else return;
  e.preventDefault();
});
// Ctrl+V: trong bộ nhớ tạm có ảnh thì đặt ảnh lên bản vẽ, không thì dán hình đã chép trong app.
let henDan = 0;
function choDan() { clearTimeout(henDan); henDan = window.setTimeout(() => void danBang(), 200); } // trình duyệt không báo gì thì vẫn dán hình
addEventListener('paste', (e) => {
  if (!oVe || $<HTMLDialogElement>('#hoi').open || tam.hinh || dangGo() || (e.target as Element).matches?.('input, select, textarea')) return;
  const anh = [...(e.clipboardData?.files ?? [])].filter(laAnh), dangCho = henDan;
  clearTimeout(henDan); henDan = 0;
  e.preventDefault();
  if (anh.length) { datCongCu('chon'); void themAnh(anh); } else if (dangCho || e.isTrusted) void danBang();
});
addEventListener('keyup', (e) => {
  if (e.key !== ' ' || !oVe) return;
  datPhimCach(false);
  // Chạm phím cách (không kéo trang): đổi qua lại giữa Chọn và công cụ vừa dùng, như Corel.
  if (!daKeoTrang && !(e.target as Element).matches?.('input, select, textarea, button, summary')) { daKeoTrang = true; datCongCu(ve.congCu === 'chon' ? ccTruoc : 'chon'); }
});
// Kéo thả file từ máy vào bản vẽ. Thả chỗ nào cũng không để trình duyệt mở file thay cho app.
addEventListener('dragover', (e) => { if (e.dataTransfer?.types.includes('Files')) e.preventDefault(); });
addEventListener('drop', async (e) => {
  if (e.defaultPrevented || !e.dataTransfer?.types.includes('Files')) return;
  e.preventDefault();
  if (!oVe || $<HTMLDialogElement>('#hoi').open || tam.hinh) return;
  const f = e.dataTransfer.files[0], muc = [...e.dataTransfer.items].find((i) => i.kind === 'file') as (DataTransferItem & { getAsFileSystemHandle?(): Promise<FileSystemHandle | null> }) | undefined;
  const xin = muc?.getAsFileSystemHandle?.().catch(() => null); // phải xin ngay trong lúc thả
  const anh = [...e.dataTransfer.files].filter(laAnh), o = $('#khung').getBoundingClientRect(), trong = e.clientX > o.left && e.clientX < o.right && e.clientY > o.top && e.clientY < o.bottom;
  if (anh.length) { datCongCu('chon'); return void themAnh(anh, trong ? mm({ x: e.clientX - o.left, y: e.clientY - o.top }) : undefined); }
  if (!f || !/\.(svg|dxf|cdr)$/i.test(f.name)) return bao('Chỉ mở được file .svg, .dxf, .cdr hoặc ảnh.');
  if (e.dataTransfer.files.length > 1) bao(`Mỗi lần mở một file, đang mở ${f.name}.`);
  const h = await xin;
  try { await moTep(await docTep(f, h?.kind === 'file' ? (h as FileSystemFileHandle) : undefined)); } catch (x) { bao((x as Error).message); }
});
addEventListener('blur', () => { if (oVe) datPhimCach(false); });
addEventListener('beforeunload', (e) => { ghiNgay(); if (coSua()) e.preventDefault(); });
addEventListener('visibilitychange', () => { if (document.hidden) ghiNgay(); });
addEventListener('pagehide', ghiNgay);
addEventListener('click', (e) => { document.querySelectorAll<HTMLDetailsElement>('.menu[open]').forEach((m) => { if (!m.contains(e.target as Node) || (e.target as Element).closest('.tren > div')) m.open = false; }); });

/** Nhớ đủ app trong máy để mở lại được khi mất mạng. Phần dàn chữ tải sẵn lúc rảnh. */
async function nhoApp() {
  const lanDau = !navigator.serviceWorker?.controller;
  if (navigator.serviceWorker) { await navigator.serviceWorker.register('/ds-file/sw.js', { scope: '/ds-file' }); await navigator.serviceWorker.ready; }
  await import('../../loi/chu');
  if (lanDau) for (const u of ['/ds-file', ...performance.getEntriesByType('resource').map((r) => r.name).filter((n) => n.startsWith(`${location.origin}/ds-file/assets/`))]) await fetch(u);
}
if (import.meta.env.PROD) void nhoApp().catch(() => {});
await vao();
if (toi!.thietKe) {
  doiKho.f = () => { const b = document.querySelector<HTMLElement>('#kho'); if (b) b.hidden = !toi!.kho.length; };
  khiDoi(capNhat);
  manVe();
  void demLai();
  const dolai = await moNhap();
  vuaKhung();
  if (dolai) bao(`Đã mở lại ${dolai} bản chưa lưu.`);
  void donCu().catch(() => {});
} else {
  doiKho.f = () => void manKhoCat();
  await manKhoCat();
}
// Xin Chrome đừng tự dọn bản nháp khi máy gần đầy ổ.
if (window.showOpenFilePicker) void navigator.storage?.persist?.().catch(() => {});
