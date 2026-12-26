// Cột bên phải: thuộc tính, màu, song song, rải lỗ, danh sách đối tượng.
import { doi, gocChung, khungCua, laChi, muiChi, tamLo, thanhDuong, type DangLo, type DuongCon, type Hinh } from '../../loi/hinh-hoc';
import { MAU_CHI } from '../../loi/anh-demo';
import { chuanMau, DAI_MAU, laQuyUoc, MAU, MAU_IDS, mauCua, type MauId } from '../../loi/mau';
import { raiLo, songSong, vienDaDoi } from '../../loi/song-song';
import { xoayToi } from './cong-cu/chon';
import { bv, cungNhom, dangChon, datKhung, gian, hoDangChon, khoi, lam, noiKinHet, sua, suaChon, suaDuoc, suaTat, tatCa, tenMoi, vatChon, xoa } from './ban-ve';
import { $, bao, docSo, soVn, thoat } from './chung';
import { capNhatChu, chiChu, ganChu, giaTriChu, htmlChu, khoaChu, suaSoChu, tenHien } from './cong-cu/chu';
import { coMoi, ganKhoaTiLe, htmlKhoaTiLe, khoaTiLe, nhacTiLe } from './khoa-ti-le';
import { ganLop, ganPhoi, htmlLop, htmlPhoi } from './phoi-hinh';
import { capNhatDien, ganDien, htmlAnh, htmlDanhDau, htmlDien, khoaDien } from './dien';
import { tam, veKhung } from './khung-ve';
import type { Vat } from './anh-vat';
import { anhChon, capNhatAnhNen, ganAnhNen, htmlCatAnh, htmlAnhNen, khoaCotAnh } from './anh-nen';

/** Bảng đang mở khi bấm Song song hoặc Rải lỗ. Số để trống: xưởng tự nhập, app không đặt sẵn. */
let bang: null | { loai: 'song' | 'lo'; id: string; mm: string; phia: 'ngoai' | 'trong'; chi: boolean; dai: string; dia: string; buoc: string; cach: string; loi: string } = null;
const gapNhom = new Map<string, boolean>();
let khoaCot = '', chiTruoc = false;
export const lamMoiCot = () => { khoaCot = ''; };

const maChon = () => [...bv.chon].join();
export function moBang(loai: 'song' | 'lo') {
  const ds = dangChon().filter((h) => h.dang.loai !== 'lo');
  if (!ds.length) return bao(loai === 'lo' ? 'Chọn viền cần rải lỗ trước.' : 'Chọn hình cần làm Contour trước.');
  bang = { loai, id: maChon(), mm: '', phia: 'trong', chi: chiTruoc, dai: '', dia: '', buoc: '', cach: '', loi: '' };
  lamMoiCot();
  lam();
  $<HTMLInputElement>('.cot [data-b]')?.focus();
}
export const dongBang = () => { bang = null; tam.xem = null; lamMoiCot(); };

function tinhBang(): { h: Hinh; dang: Hinh['dang'] }[] | null {
  if (!bang) return null;
  bang.loi = '';
  tam.xem = null;
  const goc = dangChon().filter((h) => h.dang.loai !== 'lo'), so = (s: string) => docSo(s);
  if (bang.loai === 'song') {
    if (!bang.mm.trim()) return null;
    const mm = so(bang.mm), phia = bang.phia;
    if (!(mm > 0 && mm <= 500)) { bang.loi = 'Khoảng cách phải là số lớn hơn 0.'; return null; }
    return chay(() => goc.map((h) => ({ h, dang: { loai: 'duong' as const, duong: songSong(thanhDuong(h.dang), phia === 'ngoai' ? mm : -mm) } })));
  }
  const chi = bang.chi;
  if (![bang.dia, bang.buoc, bang.cach, ...(chi ? [bang.dai] : [])].every((s) => s.trim())) return null;
  const [dia, buoc, cach] = [bang.dia, bang.buoc, bang.cach].map(so), dai = chi ? so(bang.dai) : undefined, loi = kiemLo(dia, buoc, cach, dai);
  if (loi) { bang.loi = loi; return null; }
  return chay(() => goc.map((h) => ({ h, dang: raiLo(thanhDuong(h.dang), dia, buoc, cach, h.id, dai) })));
}
function chay<T extends { dang: Hinh['dang'] }[]>(f: () => T): T | null {
  try { const kq = f(); tam.xem = kq.flatMap((k): DuongCon[] => thanhDuong(k.dang)); return kq; } catch (e) { bang!.loi = (e as Error).message; return null; }
}
const kiemLo = (dia: number, buoc: number, cach: number, dai?: number) =>
  dai !== undefined ? (!(dai >= 0.1 && dai <= 50) ? 'Dài mũi phải từ 0,1 đến 50 mm.' : !(dia >= 0.05 && dia <= 20) ? 'Rộng mũi phải từ 0,05 đến 20 mm.' : !(buoc > dai && buoc <= 500) ? 'Bước mũi phải lớn hơn dài mũi, không thì các mũi dính liền nhau.' : !(Math.abs(cach) <= 500) ? 'Cách viền chưa đúng.' : '') :
  !(dia >= 0.05 && dia <= 50) ? 'Đường kính phải từ 0,05 đến 50 mm.' : !(buoc > 0 && buoc <= 500) ? 'Bước lỗ phải lớn hơn 0.'
    : buoc < dia ? 'Bước lỗ nhỏ hơn đường kính: các lỗ sẽ dính nhau.' : !(Math.abs(cach) <= 500) ? 'Cách viền chưa đúng.' : '';
function demLo(ds: DangLo[]): string {
  const t = ds.map((d) => (d.chi !== undefined ? muiChi(d) : tamLo(d))), n = t.reduce((a, q) => a + q.tam.length, 0), b = t.flatMap((q) => q.buoc);
  const [a, z] = [Math.min(...b), Math.max(...b)].map((q) => soVn(q));
  return `<strong>${n} ${ds.every((d) => d.chi !== undefined) ? 'mũi' : 'lỗ'}</strong><span>bước thực tế <b>${a === z ? a : `${a}–${z}`} mm</b></span>`;
}
function apDungBang() {
  const kq = tinhBang();
  if (!bang || !kq) { if (bang && !bang.loi) bang.loi = 'Nhập đủ các ô trước.'; veBang(); return; }
  const lo = bang.loai === 'lo', chi = lo && bang.chi, moi: Hinh[] = [];
  for (const { h, dang } of kq) {
    const ten = tenMoi(chi ? 'Đường chỉ' : lo ? 'Lỗ khâu' : 'Contour'), so = parseInt(ten.match(/\d+$/)![0]) + moi.length;
    moi.push({ id: crypto.randomUUID(), ten: ten.replace(/\d+$/, String(so)), mau: lo ? 'den' : h.mau, ...(chi ? { to: MAU_CHI } : {}), dang, ...(h.nhom ? { nhom: h.nhom } : {}) });
  }
  dongBang();
  bv.chon = new Set(moi.map((h) => h.id));
  // Xếp ngay trên hình gốc để danh sách theo nhóm vẫn liền nhau.
  sua(bv.hinh.flatMap((h) => { const i = kq.findIndex((k) => k.h.id === h.id); return i < 0 ? [h] : [h, moi[i]]; }));
}
function veBang() {
  const e = document.querySelector('#kqb');
  if (!bang || !e) return;
  const kq = tinhBang();
  e.innerHTML = bang.loi ? `<p class="canh">${thoat(bang.loi)}</p>` : kq && bang.loai === 'lo' ? `<p class="dem">${demLo(kq.map((k) => k.dang as DangLo))}</p>` : '';
  veKhung();
}

/** Sửa thông số của dãy lỗ đang chọn. */
function suaLo(o: string, v: number): string {
  const ds = dangChon().filter((h) => h.dang.loai === 'lo');
  const loi = ds.map((h) => { const d = { ...(h.dang as DangLo), [o]: v }; return kiemLo(d.dia, d.buoc, d.cach, d.chi); }).find(Boolean);
  if (loi) return loi;
  try {
    const moi = new Map(ds.map((h) => { const d = { ...(h.dang as DangLo), [o]: v }; return [h.id, o === 'cach' ? raiLo(d.goc, d.dia, d.buoc, d.cach, d.nguon, d.chi) : d]; }));
    if (suaDuoc()) suaChon((h) => (moi.has(h.id) ? { ...h, dang: moi.get(h.id)! } : h));
    return '';
  } catch (e) { return (e as Error).message; }
}
function raiLai() {
  if (!suaDuoc()) return;
  try {
    const moi = new Map<string, Hinh['dang']>();
    for (const h of dangChon()) { const v = vienDaDoi(h, bv.hinh); if (v) { const d = h.dang as DangLo; moi.set(h.id, raiLo(thanhDuong(v.dang), d.dia, d.buoc, d.cach, d.nguon, d.chi)); } }
    suaChon((h) => (moi.has(h.id) ? { ...h, dang: moi.get(h.id)! } : h));
  } catch (e) { bao((e as Error).message); }
}

/** Áp dụng xong mà cột phải dựng lại thì ô cũ bị gỡ và trình duyệt báo đổi lần nữa: bỏ qua lần đó, không thì thành hai bước hoàn tác. */
let dangAp = false;
function apDung(i: HTMLInputElement) {
  if (dangAp) return;
  dangAp = true;
  try { apDung1(i); } finally { dangAp = false; }
}
function apDung1(i: HTMLInputElement) {
  if (i.value === i.dataset.cu) return i.removeAttribute('aria-invalid');
  const sai = (s: string) => { i.setAttribute('aria-invalid', 'true'); bao(s); };
  const o = i.dataset.o!, b = khungCua(vatChon());
  if (o === 'ten') {
    const ten = i.value.trim(), ds = vatChon();
    if (!ten) return sai('Tên không được để trống.');
    const nhom = ds.length > 1 ? ds[0].nhom : undefined;
    if (nhom && tatCa().some((h) => h.nhom === ten)) return sai('Đã có nhóm tên này.');
    suaTat(tatCa().map((h) => (!bv.chon.has(h.id) ? h : nhom ? { ...h, nhom: ten } : { ...h, ten })));
    return;
  }
  const c = suaSoChu(o, docSo(i.value));
  if (c !== null) { if (c) sai(c); else i.dataset.cu = i.value; return; }
  const v = docSo(i.value), kich = o === 'w' || o === 'h';
  if (!Number.isFinite(v) || Math.abs(v) > 5000 || (kich && v < 0.1) || (o === 'r' && v < 0)) return sai(kich ? 'Kích thước phải là số từ 0,1 đến 5000 mm.' : 'Số nhập chưa đúng.');
  if (o === 'xoay') { xoayToi(v); i.value = i.dataset.cu = soVn(gocChung(vatChon())); return; }
  if (o === 'dia' || o === 'chi' || o === 'buoc' || o === 'cach') { const l = suaLo(o, v); if (l) sai(l); return; }
  if (!b) return;
  if (o === 'r') return suaChon((h) => (h.dang.loai === 'cn' ? { ...h, dang: { ...h.dang, r: v } } : h));
  if (o === 'x' || o === 'y') return suaChon((h) => ({ ...h, dang: doi(h.dang, o === 'x' ? v - b.x : 0, o === 'y' ? v - b.y : 0) }));
  const k = coMoi(b, o as 'w' | 'h', v);
  if (!(Math.min(k.w, k.h) >= 0.1 || Math.min(b.w, b.h) < 0.1) || Math.max(k.w, k.h) > 5000) return sai('Cạnh còn lại sẽ quá to hoặc quá nhỏ. Mở ổ khóa để nhập riêng từng cạnh.');
  datKhung({ ...b, ...k });
}

const chungGiaTri = (ds: Hinh[], k: 'dia' | 'chi' | 'buoc' | 'cach') => { const s = new Set(ds.map((h) => (h.dang as DangLo)[k])); return s.size === 1 && [...s][0] !== undefined ? soVn([...s][0]!) : ''; };
function giaTri(ds: Hinh[]): Record<string, string> {
  const b = khungCua(ds), mot = ds.length === 1 ? ds[0].dang : null, lo = ds.length && ds.every((h) => h.dang.loai === 'lo');
  return {
    ...(b ? { x: soVn(b.x), y: soVn(b.y), w: soVn(b.w), h: soVn(b.h) } : {}), xoay: soVn(gocChung(ds)), r: mot?.loai === 'cn' ? soVn(mot.r) : '',
    ...(chiChu(ds) ? giaTriChu(ds) : {}),
    ...(lo ? { dia: chungGiaTri(ds, 'dia'), chi: chungGiaTri(ds, 'chi'), buoc: chungGiaTri(ds, 'buoc'), cach: chungGiaTri(ds, 'cach') } : {}),
  };
}

// Chỉ dựng lại cột khi đổi hình/chọn/màu; đổi số thì sửa tại chỗ để không mất ô đang gõ.
export function veCot() {
  // `ds` chỉ gồm hình, dùng cho màu, chữ, lỗ; `vat` gồm cả ảnh, dùng cho vị trí, cỡ, nhóm.
  const cot = $('.cot'), ds = dangChon(), vat = vatChon(), coAnh = vat.length > ds.length;
  if (bang && bang.id !== maChon()) dongBang();
  const mot = ds.length === 1 && !coAnh ? ds[0] : null, dsChu = coAnh ? [] : ds, lo = !coAnh && ds.length > 0 && ds.every((h) => h.dang.loai === 'lo') && (ds.every(laChi) || !ds.some(laChi)), chi = lo && laChi(ds[0]);
  const nhom = vat.length > 1 && vat[0].nhom && vat.every((h) => h.nhom === vat[0].nhom) && cungNhom(vat[0]).length === vat.length ? vat[0].nhom : null;
  const g = giaTri(vat), khoa = JSON.stringify([bv.mau, khoaTiLe(), bang?.loai, bang?.chi, [...bv.chon], [...gapNhom], khoaChu(dsChu), khoaDien(), khoaCotAnh(), mot?.dien, hoDangChon().length, bv.hinh.map((h) => [h.id, h.ten, h.mau, h.to, h.xem, h.nhom, h.khoa, h.an, h.anh, h.dang.loai])]);
  const veLo = () => { const e = document.querySelector('#kql'); if (e) e.innerHTML = `<p class="dem">${demLo(ds.map((h) => h.dang as DangLo))}</p>${ds.some((h) => vienDaDoi(h, bv.hinh)) ? '<p class="canh">Viền gốc đã đổi sau khi rải lỗ.</p><button class="nut" id="railai">Rải lại theo viền</button>' : ''}`; $('#railai')?.addEventListener('click', raiLai); };
  if (khoa === khoaCot && cot.childElementCount) {
    cot.querySelectorAll<HTMLInputElement>('[data-o]').forEach((i) => { if (i.dataset.o! in g) { i.value = i.dataset.cu = g[i.dataset.o!]; i.removeAttribute('aria-invalid'); } });
    for (const h of bv.hinh) if (h.dang.loai === 'chu') { const e = cot.querySelector(`[data-dong="h:${CSS.escape(h.id)}"] span`); if (e) e.textContent = tenHien(h); }
    veLo();
    capNhatDien(cot);
    capNhatAnhNen(cot);
    capNhatChu(dsChu);
    veBang();
    return;
  }
  khoaCot = khoa;
  const giu = (document.activeElement as HTMLElement | null)?.dataset?.giu, cuon = cot.scrollTop, bi = vat.some((h) => h.khoa);
  const o = (id: string, nhan: string, tat = false) => `<label class="o">${nhan}<input type="text" inputmode="decimal" autocomplete="off" data-o="${id}" data-giu="o-${id}" value="${g[id] ?? ''}"${tat || bi ? ' disabled' : ''}></label>`;
  const b = (id: 'mm' | 'dai' | 'dia' | 'buoc' | 'cach', nhan: string) => `<label class="o">${nhan}<input type="text" inputmode="decimal" autocomplete="off" data-b="${id}" value="${thoat(bang![id])}" placeholder="mm"></label>`;
  let html = `<section><div class="hang"><h2>${mot ? 'Đang chọn' : nhom ? `Nhóm ${vat.length} đối tượng` : vat.length ? `${vat.length} đối tượng` : 'Chưa chọn đối tượng'}</h2>${vat.length ? `<button class="nut" id="xoa"${bi ? ' disabled' : ''}>Xóa</button>` : ''}</div>`;
  if (mot || nhom) html += `<label class="o">Tên<input type="text" data-o="ten" data-giu="o-ten" autocomplete="off" maxlength="60" value="${thoat(nhom ?? mot!.ten)}"></label>`;
  if (chi) html += '<p class="mo nho">Chỉ có trong ảnh demo và trang khách xem, không có trong file cắt. Muốn xóa vài mũi: bấm Bỏ nhóm để tách ra từng mũi.</p>';
  else if (lo) html += '<p class="mo nho">Muốn xóa vài lỗ: bấm Bỏ nhóm để tách dãy ra từng lỗ.</p>';
  html += vat.length ? `<div class="o4">${o('x', 'X')}${o('y', 'Y')}${o('xoay', 'Xoay (°)')}${mot?.dang.loai === 'cn' ? o('r', 'Bo góc') : ''}</div><div class="co-tile">${o('w', 'Rộng', lo)}${htmlKhoaTiLe(lo || bi)}${o('h', 'Cao', lo)}</div>${lo ? '' : nhacTiLe()}${bi ? '<p class="canh">Đang khóa, bấm Mở khóa để sửa.</p>' : ''}`
    : '<p class="mo">Bấm vào một đối tượng để sửa. Kéo trên chỗ trống để quét chọn nhiều đối tượng.</p>';
  if (mot) html += htmlDanhDau(mot, bi);
  html += htmlAnh(ds, bi);
  if (hoDangChon().length) html += `<div class="hang"><span class="mo nho">Đường này để hở.</span><button class="nut" id="noikin" data-giu="noikin"${bi ? ' disabled' : ''}>Nối kín</button></div>`;
  html += '</section>' + (vat.length ? '' : htmlDien()) + (khoi().length > 2 ? `<section><h2>Giãn đều</h2><div class="o2"><button class="nut" data-gian="n" data-giu="g-n" title="Shift+E"${bi ? ' disabled' : ''}>Hàng ngang</button><button class="nut" data-gian="d" data-giu="g-d" title="Shift+C"${bi ? ' disabled' : ''}>Hàng dọc</button></div><p class="mo nho">Cái đầu và cái cuối đứng yên.</p></section>` : '') + htmlLop(vat, bi) + htmlPhoi(ds, bi) + htmlChu(dsChu, bi, o);
  if (bang) html += `<section class="noi"><h2>${bang.loai === 'lo' ? (bang.chi ? 'Rải mũi chỉ demo' : 'Rải lỗ khâu') : 'Contour (đường song song)'}</h2>${bang.loai === 'lo'
    ? `<div class="o2 kieu-lo" role="group" aria-label="Kiểu"><button class="mau" data-kieulo="" data-giu="kl-0" aria-pressed="${!bang.chi}"><span><b>Lỗ tròn</b><span>Laser cắt để khâu</span></span></button><button class="mau" data-kieulo="1" data-giu="kl-1" aria-pressed="${bang.chi}"><span><b>Mũi chỉ</b><span>Chữ nhật, chỉ để demo</span></span></button></div><div class="${bang.chi ? 'o4' : 'o3'}">${bang.chi ? b('dai', 'Dài mũi') + b('dia', 'Rộng mũi') + b('buoc', 'Bước mũi') : b('dia', 'Đường kính') + b('buoc', 'Bước lỗ')}${b('cach', 'Cách viền')}</div><p class="mo nho">Cách viền tính vào phía trong. Số âm là ra ngoài, 0 là ngay trên nét.${bang.chi ? ' Bước mũi tính từ giữa mũi này tới giữa mũi kế.' : ''}</p>`
    : `<div class="o2">${b('mm', 'Khoảng cách')}<label class="o">Phía<select data-bp><option value="trong">Vào trong</option><option value="ngoai"${bang.phia === 'ngoai' ? ' selected' : ''}>Ra ngoài</option></select></label></div>`}
<div id="kqb"></div><div class="o2"><button class="nut" id="huyb">Hủy</button><button class="nut chinh" id="apb">Áp dụng</button></div></section>`;
  else if (lo) html += `<section><h2>${chi ? 'Đường chỉ demo' : 'Lỗ khâu'}</h2><div class="${chi ? 'o4' : 'o3'}">${chi ? o('chi', 'Dài mũi') + o('dia', 'Rộng mũi') + o('buoc', 'Bước mũi') : o('dia', 'Đường kính') + o('buoc', 'Bước lỗ')}${o('cach', 'Cách viền')}</div><div id="kql"></div></section>`;
  if (chi) html += `<section><h2>Màu chỉ</h2>${daiMau(ds, bi)}</section>`;
  else if (ds.length || !vat.length) html += `<section><h2>${ds.length ? 'Màu viền, máy chạy theo màu này' : 'Màu cho hình vẽ tiếp theo'}</h2><div class="o2">${MAU_IDS.map((m) => `<button class="mau" data-mau="${m}" data-giu="m-${m}" aria-pressed="${ds.length ? ds.every((h) => h.mau === m) : bv.mau === m}"${bi ? ' disabled' : ''}><i class="o-mau" style="background:${MAU[m].hex}"></i><span><b>${MAU[m].ten}</b><span>${MAU[m].dung}</span></span></button>`).join('')}</div>${daiMau(ds, bi)}</section>`;
  const anh = anhChon();
  if (anh) html = htmlAnhNen(anh) + htmlLop(vat, bi); else html = htmlCatAnh() + html;
  html += `<section><div class="hang"><h2>Đối tượng</h2><span class="mo nho">Giữ Shift để chọn nhiều</span></div>${danhSach()}</section>`;
  cot.innerHTML = html;
  cot.scrollTop = cuon;
  if (giu) cot.querySelector<HTMLElement>(`[data-giu="${giu}"]`)?.focus({ preventScroll: true });
  if (lo) veLo();
  veBang();
  gan(cot);
  ganDien(cot);
  ganAnhNen(cot);
  ganKhoaTiLe(cot, lam);
  cot.querySelector('#noikin')?.addEventListener('click', noiKinHet);
  ganPhoi(cot);
  ganLop(cot);
  ganChu(cot, () => { lamMoiCot(); lam(); });
  capNhatChu(dsChu);
}

/** Dải màu như Corel: chuột trái tô cả khối, chuột phải đổi màu viền. */
function daiMau(ds: Hinh[], bi: boolean): string {
  const mot = <T>(v: T[]): T | null => (new Set(v).size === 1 ? v[0] : null), vien = ds.length ? mot(ds.map((h) => h.mau)) : bv.mau, to = mot(ds.map((h) => h.to)), t = bi ? ' disabled' : '';
  const o = (id: MauId) => { const { ten, hex } = mauCua(id); return `<button data-dai="${id}" data-giu="t-${id}" style="background:${hex}" title="${ten}. Chuột trái: tô. Chuột phải: viền." aria-label="Tô màu ${ten}" aria-pressed="${to === id}"${vien === id ? ' class="vien"' : ''}${t}></button>`; };
  const ngoai = vien && !laQuyUoc(vien) ? mauCua(vien) : null, coTo = ds.some((h) => h.to);
  if (ds.length && ds.every(laChi)) return `<div class="dai" role="group" aria-label="Màu chỉ">${[MAU_CHI, ...MAU_IDS, ...DAI_MAU.map((d) => d.id)].map(o).join('')}<label title="Màu tự chọn"><input type="color" data-tuchon aria-label="Màu tự chọn" value="${mauCua(to ?? MAU_CHI).hex}"${t}></label></div>`;
  return `<h2 class="cach">Dải màu</h2><p class="mo nho">Chuột trái: tô cả khối. Chuột phải: đổi màu viền.</p>
<div class="dai" role="group" aria-label="Dải màu"><button class="khong" data-dai="" data-giu="t-khong" title="Bỏ tô" aria-label="Bỏ tô"${t}></button>${[...MAU_IDS, ...DAI_MAU.map((d) => d.id)].map(o).join('')}<label title="Màu tự chọn"><input type="color" data-tuchon aria-label="Màu tự chọn" value="${mauCua(to ?? vien ?? 'do').hex}"${t}></label></div>
${ds.length ? `<p class="nho">Tô: <b>${coTo ? (to ? mauCua(to).ten : 'nhiều màu') : 'không'}</b>. Viền: <b>${vien ? thoat(mauCua(vien).ten) : 'nhiều màu'}</b>.${coTo ? ' <span class="mo">Màu tô không đưa vào file cắt.</span>' : ''}</p>` : ''}${ngoai ? `<p class="mo nho">Viền ${thoat(ngoai.ten)} ngoài quy ước, thợ phải tự đặt công suất và tốc độ trên RDWorks.</p>` : ''}`;
}
/** `to`: tô cả khối; null là bỏ tô. */
function toKhoi(m: MauId | null) {
  const ds = dangChon();
  if (!ds.length) return bao('Chọn hình trước, rồi bấm màu để tô.');
  if (m && ds.every((h) => !thanhDuong(h.dang).some((p) => p.kin))) return bao('Đường hở không tô được. Nối kín trước rồi tô.');
  suaChon((h) => ({ ...h, to: m ?? (laChi(h) ? MAU_CHI : undefined) }));
}
function datVien(m: MauId) {
  if (m === '#ffffff') return bao('Viền trắng sẽ không thấy trên bản vẽ. Chọn màu khác.');
  if (!dangChon().length || !dangChon().every(laChi)) bv.mau = m;
  if (dangChon().length) suaChon((h) => (laChi(h) ? { ...h, to: m } : { ...h, mau: m })); else lam();
}
function danhSach(): string {
  if (!bv.hinh.length && !bv.anh.length) return '<p class="mo">Chưa có đối tượng nào.</p>';
  const dong = (ma: string, ten: string, ds: Vat[], g: boolean, con: boolean) => {
    const L = ds.every((h) => h.khoa), A = ds.every((h) => h.an), mo = g && moNhom(ma, ds);
    const la = !g && !!ds[0].cuaAnh;
    return `<li class="${con ? 'con' : ''}${la ? ' anh1' : ''}${A ? ' an' : ''}">${g ? `<button class="gap" data-gap="${thoat(ma)}" aria-expanded="${mo}" aria-label="${mo ? 'Thu gọn' : 'Mở'} ${thoat(ten)}">${mo ? '▾' : '▸'}</button>` : ''}<button class="ten1" data-dong="${thoat(ma)}" data-giu="d-${thoat(ma)}" aria-pressed="${ds.every((h) => bv.chon.has(h.id))}">${g || la ? '' : `<i style="background:${mauCua(laChi(ds[0]) ? ds[0].to ?? MAU_CHI : ds[0].mau).hex}"></i>`}<span>${thoat(ten)}${g ? ` (${ds.length})` : ''}</span>${!g && (laChi(ds[0]) || (ds[0].dang.loai === 'chu' && ds[0].dang.ghiChu)) ? '<em>Không cắt</em>' : la ? '<em>Ảnh</em>' : ''}</button><button class="phu${L ? ' bat' : ''}" data-khoa="${thoat(ma)}" data-giu="k-${thoat(ma)}" aria-label="${L ? 'Mở khóa' : 'Khóa'} ${thoat(ten)}">${L ? 'Đã khóa' : 'Khóa'}</button><button class="phu" data-an="${thoat(ma)}" data-giu="a-${thoat(ma)}" aria-label="${A ? 'Hiện' : 'Ẩn'} ${thoat(ten)}">${A ? 'Hiện' : 'Ẩn'}</button></li>`;
  };
  const ra: string[] = [], da = new Set<string>();
  for (const h of tatCa().reverse()) {
    if (!h.nhom) { ra.push(dong(`h:${h.id}`, tenHien(h), [h], false, false)); continue; }
    if (da.has(h.nhom)) continue;
    da.add(h.nhom);
    const ds = cungNhom(h).reverse(), ma = `n:${h.nhom}`;
    ra.push(dong(ma, h.nhom, ds, true, false));
    if (moNhom(ma, ds)) ra.push(...ds.map((q) => dong(`h:${q.id}`, tenHien(q), [q], false, true)));
  }
  return `<ul class="ds">${ra.join('')}</ul>`;
}
/** Nhóm nhiều hình (như lỗ nhập từ file cũ) thì thu gọn sẵn. */
const moNhom = (ma: string, ds: Hinh[]) => gapNhom.get(ma) ?? ds.length <= 12;
const cua = (ma: string) => tatCa().filter((h) => (ma[0] === 'n' ? h.nhom === ma.slice(2) : h.id === ma.slice(2)));
export function batCo(ds: Hinh[], co: 'khoa' | 'an') {
  if (!ds.length) return;
  const id = new Set(ds.map((h) => h.id)), v = ds.every((h) => h[co]) ? undefined : true;
  if (co === 'an' && v) id.forEach((i) => bv.chon.delete(i));
  suaTat(tatCa().map((h) => (id.has(h.id) ? { ...h, [co]: v } : h)));
}

function gan(cot: HTMLElement) {
  const moi = (s: string, f: (e: HTMLElement, ev: MouseEvent) => void) => cot.querySelectorAll<HTMLElement>(s).forEach((n) => { n.onclick = (ev) => f(n, ev); });
  moi('#xoa', xoa);
  moi('[data-gian]', (n) => gian(n.dataset.gian as 'n' | 'd', 'tam'));
  moi('#huyb', () => { dongBang(); lam(); });
  moi('#apb', apDungBang);
  moi('[data-mau]', (n) => datVien(n.dataset.mau as MauId));
  cot.querySelectorAll<HTMLElement>('[data-mau]').forEach((n) => { n.oncontextmenu = (e) => { e.preventDefault(); n.click(); }; });
  cot.querySelectorAll<HTMLButtonElement>('[data-dai]').forEach((n) => {
    const m = (n.dataset.dai || null) as MauId | null;
    n.onclick = () => toKhoi(m);
    n.oncontextmenu = (e) => { e.preventDefault(); if (m) datVien(m); };
  });
  const tu = cot.querySelector<HTMLInputElement>('[data-tuchon]');
  let choVien = false;
  if (tu) {
    tu.onclick = (e) => { if (e.isTrusted) choVien = false; };
    tu.oncontextmenu = (e) => { e.preventDefault(); choVien = true; try { tu.showPicker(); } catch { tu.click(); } };
    tu.onchange = () => { const m = chuanMau(tu.value); if (choVien) datVien(m); else toKhoi(m); };
  }
  moi('[data-gap]', (n) => { gapNhom.set(n.dataset.gap!, n.getAttribute('aria-expanded') !== 'true'); lam(); });
  moi('[data-khoa]', (n) => batCo(cua(n.dataset.khoa!), 'khoa'));
  moi('[data-an]', (n) => batCo(cua(n.dataset.an!), 'an'));
  moi('[data-dong]', (n, e) => {
    const ds = cua(n.dataset.dong!);
    if (e.shiftKey) { const co = ds.every((h) => bv.chon.has(h.id)); ds.forEach((h) => { bv.chon.delete(h.id); if (!co) bv.chon.add(h.id); }); } else bv.chon = new Set(ds.map((h) => h.id));
    lam();
  });
  cot.querySelectorAll<HTMLInputElement>('[data-o]').forEach((i) => {
    i.dataset.cu = i.value;
    i.onfocus = () => i.select();
    i.onkeydown = (e) => { if (e.key === 'Enter') { apDung(i); i.select(); } if (e.key === 'Escape') { i.value = i.dataset.cu!; i.removeAttribute('aria-invalid'); } };
    i.onchange = () => apDung(i);
  });
  cot.querySelectorAll<HTMLInputElement>('[data-b]').forEach((i) => {
    i.oninput = () => { if (bang) { bang[i.dataset.b as 'mm'] = i.value; veBang(); } };
    i.onkeydown = (e) => { if (e.key === 'Enter') apDungBang(); if (e.key === 'Escape') { dongBang(); lam(); } };
  });
  cot.querySelectorAll<HTMLElement>('[data-kieulo]').forEach((k) => { k.onclick = () => { if (!bang || bang.chi === !!k.dataset.kieulo) return; bang.chi = chiTruoc = !!k.dataset.kieulo; bang.loi = ''; veCot(); $<HTMLInputElement>('.cot [data-b]')?.focus(); }; });
  const p = cot.querySelector<HTMLSelectElement>('[data-bp]');
  if (p) p.onchange = () => { if (bang) { bang.phia = p.value as 'trong'; veBang(); } };
}
