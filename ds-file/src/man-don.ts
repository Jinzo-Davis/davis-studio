// Chờ chốt demo: đơn khách đang thiết kế, theo dõi tới khi khách chốt và gửi file cắt.
import { khongDau, khungCua, type Hinh } from '../../loi/hinh-hoc';
import { docGiong, docSvg, ghiSvg } from '../../loi/svg';
import { coKhac, dauKhac, duaKhac, TU_DEMO } from '../../loi/dua-khac';
import { timMauDa } from '../../loi/mau-da';
import { apSua, KHOA_THEM } from '../../loi/sua-khach';
import { dung } from './cong-cu/chu';
import { vuaKhung } from './khung-ve';
import { bv, daLuuDon, daSua, datLucDon, giuBan, luu, maBan, moCuaDon, noiDon, sotLai, sua, lam as veLaiBan } from './ban-ve';
import { CHUA_GIU, $, bao, hoi, hoiForm, thoat } from './chung';
import { toi } from './dang-nhap';
import { kieuDemo } from './man-anh';
import { manAnhNet } from './man-anh-net';
import { anhNho } from './man-demo';
import * as mc from './may-chu';
import { moTepNay } from './nhap-ngoai';
import { chonMo, daHuy } from './tep';

export const TT: Record<mc.TrangThai, string> = { thietke: 'Đang thiết kế', dagui: 'Đã gửi khách', cansua: 'Khách cần sửa', dachot: 'Khách đã chốt', dacat: 'Đã gửi file cắt' };
const PHAN: Record<mc.PhanDon, string> = { demo: 'Demo', cat: 'File cắt' };
const gon = (s: string) => khongDau(s).toLowerCase().replace(/[^a-z0-9]+/g, '');
export const chuanMa = (s: string) => khongDau(s).toUpperCase().replace(/[^A-Z0-9-]+/g, '').replace(/^-+/, '');
export const chuanSdt = (s: string) => s.replace(/^\s*(\+|00)84/, '0').replace(/[^0-9]/g, '');
const nhacQuyen = (s: string) => (toi?.quanTri && /quyền/.test(s) ? 'Khu đơn demo chưa mở: chưa dán quy tắc mới vào Firebase (xem docs/DS-FILE-FIREBASE.md).' : s);
export const tenDon = (d: { ma: string; khach: string }, phan: mc.PhanDon) => `${d.ma} ${d.khach}`.trim() + (phan === 'cat' ? ' - file cat' : '');
const ngay = (l: number) => { const d = new Date(l), n = new Date(); return d.toDateString() === n.toDateString() ? d.toLocaleTimeString('vi-VN', { hour: '2-digit', minute: '2-digit' }) : d.toLocaleDateString('vi-VN', { day: '2-digit', month: '2-digit' }); };
export const anhCua = async (ds: Hinh[]) => new Uint8Array(await (await anhNho(ds, kieuDemo())).arrayBuffer());
/** Bản demo kèm phần khách đã chỉnh trên Studio (nếu có). */
async function docDemo(d: mc.Don): Promise<{ hinh: Hinh[]; chu: string }> {
  const [chu, sua] = await Promise.all([mc.taiDon(d.ma, 'demo'), d.web?.coSua ? mc.docSuaKhach(d.ma) : null]), goc = docSvg(chu);
  if (!sua) return { hinh: goc, chu };
  // Chữ khách thêm được cấp mã mới, để lần sau khách thêm nữa không bị trùng mã.
  const hinh = (await apSua(goc, sua, async (t) => { try { return await dung(t); } catch (e) { throw Object.assign(new Error(`Chưa dựng được chữ khách sửa ("${t.nd}"): ${(e as Error).message}`), { name: 'DS' }); } })).map((h) => (h.id.startsWith(KHOA_THEM) ? { ...h, id: crypto.randomUUID() } : h));
  return { hinh, chu: ghiSvg(hinh, docGiong(chu)) };
}
async function xemYeuCau(d: mc.Don, veLai: () => void) {
  const [ls, anh] = await Promise.all([mc.lichSuDon(d.ma), d.web?.coAnh ? mc.docAnhKhach(d.ma) : null]), url = anh ? URL.createObjectURL(new Blob([anh])) : '';
  const luc = (l: number) => new Date(l).toLocaleString('vi-VN', { hour: '2-digit', minute: '2-digit', day: '2-digit', month: '2-digit', year: 'numeric' });
  const c = await hoiForm(`Khách làm trên Studio, đơn ${thoat(d.ma)}`, `${url ? `<div class="anh-khach-gui"><img src="${url}" alt="Ảnh khách gửi kèm"><a class="nut" href="${url}" download="${d.ma}-khach-gui.jpg">Lưu ảnh khách gửi</a></div>` : ''}${ls.map((x) => `<div class="lan-khach"><b>${x.viec === 'chot' ? 'Xác nhận demo' : 'Yêu cầu sửa'}, ${luc(x.luc)}</b>${x.mauDa ? `<p>Màu da: ${thoat(x.mauDa)}</p>` : ''}<p>${thoat(x.ghiChu) || (x.coSua ? '' : 'Giữ nguyên bản Davis gửi.')}</p>${x.coSua ? '<p class="mo nho">Khách có chỉnh trực tiếp trên demo. Bấm "Mở demo" để thấy bản đã chỉnh.</p>' : ''}${x.coAnh ? '<p class="mo nho">Có gửi kèm ảnh.</p>' : ''}</div>`).join('') || '<p class="mo">Khách chưa gửi gì trên Studio.</p>'}`, anh ? ['Đóng', 'Làm nét khắc từ ảnh này'] : ['Đóng']);
  if (url) URL.revokeObjectURL(url);
  if (c === 1 && anh) await manAnhNet(veLai, { anh: new Blob([anh]), ten: `Ảnh khách đơn ${d.ma}` });
}
/** Đưa phần khắc của bản demo vào file cắt đang mở, đúng miếng, đúng chỗ. */
export const duaKhacVao = (moKhu?: () => void) => giuBan(() => duaKhacVao1(moKhu));
async function duaKhacVao1(moKhu?: () => void) {
  const d = bv.don, ban = maBan();
  if (d?.phan !== 'cat') {
    const o = d ? `ở đơn ${d.ma}` : 'ở đơn khách đã chốt';
    if ((await hoi('Chép tên, số, logo từ demo sang file cắt', `Khách chốt demo xong, mục này chép tên, số, logo trong demo sang đúng miếng da của file cắt, khỏi chép tay. Cần mở file cắt trước: vào "Chờ chốt demo", bấm "Mở file cắt" hoặc "Làm file cắt" ${o}.`, ['Mở Chờ chốt demo', 'Đóng'])) === 0) moKhu?.();
    return;
  }
  try {
    const nay = await mc.docDon(d.ma);
    if (!nay || nay === 'khac') return bao('Đơn này đã bị xóa hoặc đã chuyển cho người khác.');
    const demo = (await docDemo(nay)).hinh;
    if (ban !== maBan()) return;
    if (!coKhac(demo)) return bao('Bản demo chưa có phần khắc nào (chữ, hoặc hình màu xanh lá).');
    const r = duaKhac(demo, bv.hinh), chuaChot = nay.tt === 'dachot' || nay.tt === 'dacat' ? '' : ' Khách chưa chốt demo, phần khắc còn có thể đổi.';
    sua(r.hinh);
    bv.chon = new Set(r.moi);
    veLaiBan();
    const k = khungCua(r.hinh.filter((h) => bv.chon.has(h.id)));
    if (k) vuaKhung({ x: k.x - 25, y: k.y - 25, w: k.w + 50, h: k.h + 50 });
    const ke = (a: string[]) => a.slice(0, 4).map((s) => `"${s}"`).join(', ') + (a.length > 4 ? '…' : '');
    await hoi(r.moi.length ? 'Đã chép phần khắc sang file cắt' : 'Không có gì để thêm', [
      r.khop && r.moi.length > r.chua.length && `${r.khop} phần khắc đã vào ${r.mieng} miếng cắt cùng dáng.`,
      r.khop && !r.moi.length && 'Phần khắc của demo đã có sẵn đúng chỗ trong file cắt.',
      r.chua.length && `Chưa tìm được miếng cắt cho ${ke(r.chua)}, đã để ngay dưới file cắt, kéo vào chỗ cần khắc.`,
      r.ngoai.length && `Không đưa ${ke(r.ngoai)} vì nằm ngoài sản phẩm.`,
      r.moi.length && 'Các phần vừa đưa vào đang được chọn. Kiểm tra vị trí rồi bấm Lưu.', chuaChot,
    ].filter(Boolean).join(' '), ['Đã hiểu']);
  } catch (e) { bao((e as Error).message); }
}
const coHinh = (ds: Hinh[]) => ds.some((h) => !h.an);

/** Hộp nhập thông tin đơn. Trả null nếu hủy. */
async function hoiTin(tieuDe: string, nut: string, cu: Partial<mc.TinDon> & { ma?: string }, suaMa: boolean, xong: (ma: string, t: mc.TinDon, chiChon: boolean) => Promise<string | void>, chon?: { so: number; con: number; sot: number }): Promise<boolean> {
  let chiChon = !!chon && chon.so > 1, ma = cu.ma ?? '', t: mc.TinDon = { khach: cu.khach ?? '', sdt: cu.sdt ?? '', mauDa: cu.mauDa ?? '', ghiChu: cu.ghiChu ?? '' }, nhac = '';
  const mau = await mc.dsMauDa().catch(() => []);
  for (;;) {
    const c = await hoiForm(tieuDe, `${chon ? (chon.so && chon.con ? `<label class="tich"><input type="checkbox" id="ddchon"${chiChon ? ' checked' : ''}><span>Demo chỉ gồm ${chon.so} hình đang chọn. ${chon.con} hình còn lại lưu thành file cắt của đơn, khách không thấy.</span></label>${chon.sot ? `<p class="canh">Có ${chon.sot} hình nằm trong vùng demo mà chưa được chọn. Kiểm tra lại vùng quét.</p>` : ''}` : '<p class="mo nho">Cả bản vẽ sẽ là demo cho khách xem. Bản vẽ có cả file cắt thì bấm Hủy, quét chọn vùng demo rồi tạo đơn lại.</p>') : ''}<div class="o2">${suaMa ? `<label class="o">Mã đơn<input type="text" id="ddma" maxlength="40" autocomplete="off" value="${thoat(ma)}"></label>` : `<div class="o">Mã đơn<b>${thoat(ma)}</b></div>`}<label class="o">Số điện thoại khách<input type="tel" id="ddsdt" maxlength="20" autocomplete="off" value="${thoat(t.sdt)}"></label></div>
<label class="o">Tên khách<input type="text" id="ddkh" maxlength="100" autocomplete="off" value="${thoat(t.khach)}"></label><label class="o">Màu da<input type="text" id="ddda" maxlength="60" autocomplete="off" list="dsda" value="${thoat(t.mauDa)}"></label><datalist id="dsda">${mau.map((m) => `<option value="${thoat(m.ten)}">`).join('')}</datalist>
<label class="o">Ghi chú, yêu cầu của khách<textarea id="ddgc" rows="3" maxlength="500">${thoat(t.ghiChu)}</textarea></label>${nhac ? `<p class="canh" role="alert">${thoat(nhac)}</p>` : ''}`, [nut, 'Hủy']);
    if (c !== 0) return false;
    const v = (s: string) => $<HTMLInputElement>(s).value.trim();
    if (suaMa) ma = chuanMa(v('#ddma'));
    chiChon = !!document.querySelector<HTMLInputElement>('#ddchon')?.checked;
    t = { khach: v('#ddkh'), sdt: chuanSdt(v('#ddsdt')), mauDa: timMauDa(mau, v('#ddda'))?.ten ?? v('#ddda'), ghiChu: v('#ddgc') };
    if (ma.length < 2) { nhac = 'Nhập mã đơn, gồm chữ, số và dấu gạch ngang.'; continue; }
    if (t.sdt.length < 9 || t.sdt.length > 15) { nhac = 'Số điện thoại chưa đúng. Khách sẽ dùng số này để xem demo.'; continue; }
    try { const l = await xong(ma, t, chiChon); if (!l) return true; nhac = l; } catch (e) { nhac = nhacQuyen((e as Error).message); }
  }
}
/** Tạo đơn mới từ bản đang vẽ. */
export const taoDon = () => giuBan(taoDon1);
async function taoDon1(): Promise<boolean> {
  const { hinh, giong } = bv;
  if (!coHinh(hinh)) { bao('Vẽ hoặc mở mẫu demo trước, rồi tạo đơn.'); return false; }
  const hien = hinh.filter((h) => !h.an), chon = hien.filter((h) => bv.chon.has(h.id));
  return hoiTin('Tạo đơn demo', 'Tạo đơn', {}, true, async (ma, t, chiChon) => {
    const demo = chiChon ? chon : hinh, id = new Set(demo.map((h) => h.id)), con = chiChon ? hinh.filter((h) => !id.has(h.id)) : [];
    const co = await mc.docDon(ma);
    if (co) return co === 'khac' ? `Mã đơn ${ma} đã có, người khác đang phụ trách.` : `Mã đơn ${ma} đã có trong khu chờ chốt. Đơn có nhiều món thì thêm đuôi, ví dụ ${ma}-2.`;
    await mc.taoDon(ma, t, await anhCua(demo), ghiSvg(demo, giong), toi!);
    let loiCat = '';
    if (con.length) try { await mc.ghiBanVe(ma, 'cat', ghiSvg(con, giong), null, toi!); } catch (e) { loiCat = (e as Error).message; }
    // Phần cắt chưa lưu được thì giữ nguyên bản vẽ đầy đủ trên màn hình, không để mất.
    if (con.length && loiCat) return void hoi('Đã tạo đơn, chưa lưu được file cắt', `${loiCat} Bản vẽ vẫn còn đủ trên màn hình. Mở "Chờ chốt demo", bấm "Làm file cắt" ở đơn ${ma} để lưu lại.`, ['Đã hiểu']);
    if (con.length) sua(demo);
    const d = await mc.docDon(ma);
    daLuuDon({ ma, phan: 'demo', luc: d && d !== 'khac' ? d.luc : 0 }, tenDon({ ma, khach: t.khach }, 'demo'), bv.hinh, giong);
    bao(con.length ? `Đã tạo đơn ${ma}: demo ${demo.length} hình, file cắt ${con.length} hình. Khách chỉ thấy phần demo.` : `Đã tạo đơn ${ma}. Từ giờ bấm Lưu là lưu vào đơn này.`);
  }, { so: chon.length, con: hien.length - chon.length, sot: chon.length > 1 ? sotLai(chon).length : 0 });
}

noiDon.luu = async () => {
  const d = bv.don!, { hinh, giong, ten } = bv;
  if (!coHinh(hinh)) { bao('Bản vẽ đang trống nên chưa lưu vào đơn.'); return false; }
  try {
    const nay = await mc.docDon(d.ma);
    if (nay === null || nay === 'khac') {
      await hoi('Chưa lưu được', nay ? `Đơn ${d.ma} đã chuyển cho người khác. Bấm "Lưu bản mới" nếu muốn giữ một bản trên máy.` : `Đơn ${d.ma} đã bị xóa. Bấm "Lưu bản mới" để giữ một bản trên máy.`, ['Đóng']);
      return false;
    }
    if (d.phan === 'demo' && nay.web?.coSua && nay.luc !== d.luc) {
      if ((await hoi('Khách vừa chỉnh demo này', `Bản đang mở chưa có phần khách chỉnh trên Studio lúc ${ngay(nay.web.luc)}. Nên vào "Chờ chốt demo", mở lại demo rồi sửa tiếp.`, ['Hủy, tôi sẽ mở lại', 'Vẫn lưu, bỏ phần khách chỉnh'])) !== 1) return false;
    }
    if (d.phan === 'demo' && (nay.tt === 'dachot' || nay.tt === 'dacat')) {
      if ((await hoi('Khách đã chốt demo này', 'Bản demo đang khóa để giữ đúng nội dung khách đã chốt. Muốn sửa thì chuyển đơn về "Khách cần sửa" và gửi khách xem lại.', ['Chuyển về Khách cần sửa và lưu', 'Hủy'])) !== 0) return false;
      await mc.datTrangThai(d.ma, 'cansua', toi!);
    } else if (nay.luc !== d.luc && nay.tenSua !== toi!.ten && (await hoi('Đơn đã có người khác sửa', `${nay.tenSua} sửa đơn này lúc ${ngay(nay.luc)}. Ghi đè bản vẽ bằng bản của anh chị?`, ['Ghi đè', 'Hủy'])) !== 0) return false;
    const giu = await mc.ghiBanVe(d.ma, d.phan, ghiSvg(hinh, giong), d.phan === 'demo' ? await anhCua(hinh) : null, toi!);
    const sau = await mc.docDon(d.ma);
    daLuuDon({ ...d, luc: sau && sau !== 'khac' ? sau.luc : 0 }, ten, hinh, giong);
    bao(`Đã lưu vào đơn ${d.ma} (${PHAN[d.phan].toLowerCase()}).${giu ? '' : CHUA_GIU}`);
    return true;
  } catch (e) { await hoi('Chưa lưu được', `${nhacQuyen((e as Error).message)} Bản vẽ vẫn còn nguyên trên màn hình.`, ['Đóng']); return false; }
};

/** Khách đã chỉnh mà chưa ai mở ra lưu thì chưa được gửi lại, vì phần khách chỉnh sẽ mất. */
async function sanGui(ma: string): Promise<boolean> {
  const n = await mc.docDon(ma);
  if (!n || n === 'khac' || !n.web?.coSua) return true;
  await hoi('Phần khách chỉnh chưa được lưu', `Khách đã chỉnh demo đơn ${ma} trên Studio. Bấm "Mở demo", kiểm tra rồi bấm Lưu, sau đó mới đánh dấu đã gửi khách.`, ['Đã hiểu']);
  return false;
}
/** Chọn da thật trong ảnh gửi khách thì đơn đang mở đổi màu theo. */
export async function doiMauDon(mau: string) {
  const d = bv.don, ban = maBan();
  if (!d) return;
  const truoc = await mc.doiMauDa(d.ma, mau, toi!);
  // Đơn đã bị người khác hoặc khách sửa trước đó thì giữ mốc cũ, để lúc lưu vẫn còn lời nhắc.
  if (truoc !== d.luc) return;
  const s = await mc.docDon(d.ma);
  if (s && s !== 'khac') datLucDon(ban, s.luc);
}
/** Sau khi gửi ảnh cho khách hoặc xuất file cắt: đổi trạng thái đơn đang mở. */
export const danhDau = (tt: mc.TrangThai) => giuBan(() => danhDau1(tt));
async function danhDau1(tt: mc.TrangThai): Promise<boolean> {
  const d = bv.don, ban = maBan();
  if (!d || (daSua() && !(await luu()))) return false;
  try { if ((tt === 'dagui' || tt === 'thietke') && !(await sanGui(d.ma))) return false; await mc.datTrangThai(d.ma, tt, toi!); const s = await mc.docDon(d.ma); if (s && s !== 'khac') datLucDon(ban, s.luc); bao(`Đơn ${d.ma}: ${TT[tt]}.`); return true; } catch (e) { bao((e as Error).message); return false; }
}
export const sauXuat = () => giuBan(sauXuat1);
async function sauXuat1() {
  const d = bv.don;
  if (!d) return;
  if (d.phan === 'demo') return void hoi('Đây là bản demo', 'File vừa xuất lấy từ bản demo, không phải file cắt trải phẳng. Mở "File cắt" của đơn này để xuất cho xưởng.', ['Đã hiểu']);
  const n = await mc.docDon(d.ma).catch(() => null);
  if (!n || n === 'khac' || n.tt === 'dacat') return;
  if (n.tt !== 'dachot') return void hoi('Khách chưa chốt demo', `Đơn ${d.ma} đang ở "${TT[n.tt]}". Chờ khách chốt rồi hãy đưa file này cho xưởng cắt.`, ['Đã hiểu']);
  if ((await hoi('Đã gửi file cắt cho xưởng?', `Đơn ${d.ma} sẽ rời khu chờ chốt. Vẫn tìm lại được ở mục "Đã gửi file cắt".`, ['Đã gửi', 'Chưa'])) === 0) await danhDau('dacat');
}

// Nhắc khi khách vừa chốt hoặc yêu cầu sửa: đếm lại mỗi 2 phút lúc đang mở app.
let canLam = -1, dangDem = false;
export const nhanDon = () => `Chờ chốt demo${canLam > 0 ? ` <b class="so" title="Đơn khách đã chốt hoặc cần sửa">${canLam}</b>` : ''}`;
export async function demLai() {
  if (!toi || dangDem || document.hidden || !navigator.onLine) return;
  dangDem = true;
  try {
    const n = await mc.demCanLam(toi), cu = canLam;
    canLam = n;
    const b = document.querySelector('#don');
    if (b) b.innerHTML = nhanDon();
    if (cu >= 0 && n > cu) bao(`${n - cu} đơn khách vừa chốt hoặc yêu cầu sửa. Mở "Chờ chốt demo" để xem.`);
  } catch { /* chưa dán quy tắc hoặc mất mạng: lần sau đếm lại */ } finally { dangDem = false; }
}
setInterval(() => void demLai(), 120_000);

export async function manDon(veLai: () => void) {
  const thangNay = () => { const d = new Date(); return `${d.getFullYear()}-${String(d.getMonth() + 1).padStart(2, '0')}`; };
  $('#app').innerHTML = `<header class="dau"><strong>DS File</strong><div class="ten"><span>Chờ chốt demo</span></div><button id="ve">Quay lại bản vẽ</button><button id="dtao" class="chinh">Tạo đơn từ bản đang vẽ</button></header>
<div class="than"><main class="mo-file don"><div class="hang"><h1>Chờ chốt demo</h1><input type="search" id="tim" placeholder="Tìm mã đơn, tên, số điện thoại" aria-label="Tìm đơn"></div>
<div class="day loc-tt" role="group" aria-label="Lọc theo trạng thái"></div>
<div class="hang loc2"><label class="ngang" id="othang" hidden>Tháng <input type="month" id="thang" value="${thangNay()}"></label>${toi!.quanLy ? '<label class="ngang">Người thiết kế <select id="nguoi"><option value="">Tất cả</option></select></label>' : ''}<span id="chuyen" class="ngang" hidden><b id="sochon"></b> <label class="ngang">chuyển cho <select id="cho"></select></label><button class="nut chinh" id="chuyenok">Chuyển đơn</button></span></div>
<p class="canh" id="dloi" role="alert" hidden></p><div id="nd"><p class="mo">Đang tải…</p></div></main></div>`;
  $('#ve').onclick = veLai;
  $('#dtao').onclick = async () => { if (await taoDon()) await tai(); };
  const nd = $('#nd'), tim = $<HTMLInputElement>('#tim'), nguoi = document.querySelector<HTMLSelectElement>('#nguoi'), loi = (s: string) => { if (nd.isConnected) { $('#dloi').textContent = s; $('#dloi').hidden = !s; } };
  let ds: mc.Don[] = [], nv: mc.NhanVien[] = [], loc: mc.TrangThai | '' = '', chon = new Set<string>(), anh: string[] = [], ban = false, luot = 0;

  function ve() {
    if (!nd.isConnected) return;
    const ai = nguoi?.value ?? '', cuaAi = ds.filter((d) => !ai || d.giao === ai), q = tim.value.trim().split(/\s+/).map(gon).filter(Boolean);
    $('.loc-tt').innerHTML = (['', 'thietke', 'dagui', 'cansua', 'dachot', 'dacat'] as const).map((t) => `<button class="nut" data-tt="${t}" aria-pressed="${loc === t}">${t ? TT[t] : 'Tất cả đang chờ'}${loc === 'dacat' || t === 'dacat' ? '' : ` <b>${cuaAi.filter((d) => !t || d.tt === t).length}</b>`}</button>`).join('');
    $('.loc-tt').querySelectorAll<HTMLElement>('[data-tt]').forEach((b) => { b.onclick = () => { const cu = loc; loc = b.dataset.tt as typeof loc; chon.clear(); $('#othang').hidden = loc !== 'dacat'; if ((cu === 'dacat') !== (loc === 'dacat')) void tai(); else ve(); }; });
    const hien = cuaAi.filter((d) => (!loc || d.tt === loc) && q.every((t) => gon(d.ma + d.khach + d.sdt + d.mauDa).includes(t))).sort((a, b) => b.luc - a.luc);
    const co = new Set(hien.map((d) => d.ma)), ql = toi!.quanLy;
    chon = new Set([...chon].filter((m) => co.has(m)));
    anh.forEach(URL.revokeObjectURL);
    anh = hien.map((d) => URL.createObjectURL(new Blob([d.anh])));
    nd.innerHTML = hien.length ? `<table class="nv don-bang"><thead><tr>${ql ? '<th><input type="checkbox" id="het" aria-label="Chọn tất cả đơn đang hiện"></th>' : ''}<th>Demo</th><th>Đơn</th><th>Màu da, ghi chú</th>${ql ? '<th>Người thiết kế</th>' : ''}<th>Trạng thái</th><th></th></tr></thead><tbody>${hien.map((d, i) => `<tr data-ma="${d.ma}">${ql ? `<td><input type="checkbox" data-chon aria-label="Chọn đơn ${d.ma}"></td>` : ''}
<td><button class="anh-don" data-mo="demo" aria-label="Mở demo ${d.ma}"><img src="${anh[i]}" alt=""></button></td><td><b>${d.ma}</b><br>${thoat(d.khach || 'Không ghi tên')}<br><span class="mo">${thoat(d.sdt)}</span></td><td>${thoat(d.mauDa)}<br><span class="mo nho">${thoat(d.ghiChu)}</span></td>${ql ? `<td>${thoat(d.tenGiao)}</td>` : ''}
<td><select data-doi class="tt-${d.tt}" aria-label="Trạng thái đơn ${d.ma}">${Object.entries(TT).map(([k, t]) => `<option value="${k}"${k === d.tt ? ' selected' : ''}>${t}</option>`).join('')}</select><br><span class="mo nho">${ngay(d.luc)}, ${thoat(d.tenSua)}</span>${d.web ? `<br><b class="khach-lam">${d.web.viec === 'chot' ? 'Khách tự chốt' : 'Khách gửi yêu cầu'} ${ngay(d.web.luc)}</b>` : ''}</td>
<td><button class="nut" data-mo="demo">Mở demo</button> <button class="nut" data-mo="cat">${d.coCat ? 'Mở file cắt' : 'Làm file cắt'}</button> ${d.web ? '<button class="nut chinh" data-khach>Xem khách gửi</button> ' : ''}<button class="nut" data-cu>Bản cũ</button> <button class="nut" data-tin>Thông tin</button>${ql ? ' <button class="nut" data-xoa>Xóa</button>' : ''}</td></tr>`).join('')}</tbody></table>`
      : `<div class="trong"><p>${q.length ? 'Không có đơn nào khớp.' : loc === 'dacat' ? 'Tháng này chưa có đơn nào.' : ds.length ? 'Không có đơn nào ở mục này.' : 'Chưa có đơn nào đang chờ. Mở một mẫu demo, sửa theo yêu cầu của khách, rồi bấm "Tạo đơn từ bản đang vẽ".'}</p></div>`;
    const demChon = () => { if (!ql) return; $('#chuyen').hidden = !chon.size; $('#sochon').textContent = `${chon.size} đơn đang chọn,`; $<HTMLInputElement>('#het') && ($<HTMLInputElement>('#het').checked = chon.size === hien.length); };
    nd.querySelectorAll<HTMLElement>('tr[data-ma]').forEach((r) => {
      const d = hien.find((x) => x.ma === r.dataset.ma)!, c = r.querySelector<HTMLInputElement>('[data-chon]');
      if (c) { c.checked = chon.has(d.ma); c.onchange = () => { if (c.checked) chon.add(d.ma); else chon.delete(d.ma); demChon(); }; }
      r.querySelectorAll<HTMLElement>('[data-mo]').forEach((b) => { b.onclick = () => lam(() => mo(d, b.dataset.mo as mc.PhanDon)); });
      r.querySelector<HTMLElement>('[data-khach]')?.addEventListener('click', () => void lam(() => xemYeuCau(d, veLai)));
      r.querySelector<HTMLElement>('[data-cu]')!.onclick = () => lam(async () => (await import('./man-ban-cu')).manBanCu({ kho: 'dsDon', id: d.ma }, () => void manDon(veLai), veLai));
      r.querySelector<HTMLElement>('[data-tin]')!.onclick = () => lam(async () => { if (await hoiTin('Thông tin đơn', 'Lưu', d, false, async (ma, t) => { await mc.suaTinDon(ma, t, toi!); })) await tai(); });
      r.querySelector<HTMLSelectElement>('[data-doi]')!.onchange = async (e) => {
        const tt = (e.target as HTMLSelectElement).value as mc.TrangThai;
        // Việc trước chưa xong thì chờ, không được lặng lẽ bỏ qua lần đổi này.
        while (ban) await new Promise((x) => setTimeout(x, 40));
        await lam(async () => {
        if (tt === 'dacat' && !d.coCat && (await hoi('Đơn chưa có file cắt', `Đơn ${d.ma} chưa lưu file cắt trong app. Vẫn chuyển sang "Đã gửi file cắt"?`, ['Vẫn chuyển', 'Không'])) !== 0) return ve();
        if ((tt === 'dagui' || tt === 'thietke') && !(await sanGui(d.ma))) return ve();
        await mc.datTrangThai(d.ma, tt, toi!); await tai();
        });
      };
      const x = r.querySelector<HTMLElement>('[data-xoa]');
      if (x) x.onclick = () => lam(async () => { if ((await hoi('Xóa đơn?', `Đơn ${d.ma} ${d.khach} cùng bản demo và file cắt sẽ mất hẳn, không lấy lại được.`, ['Xóa đơn', 'Giữ lại'])) === 0) { await mc.xoaDon(d.ma); await tai(); } });
    });
    const het = document.querySelector<HTMLInputElement>('#het');
    if (het) het.onchange = () => { chon = new Set(het.checked ? hien.map((d) => d.ma) : []); nd.querySelectorAll<HTMLInputElement>('[data-chon]').forEach((c) => { c.checked = het.checked; }); demChon(); };
    demChon();
  }
  async function lam(f: () => Promise<unknown> | unknown) {
    if (ban) return;
    ban = true; loi('');
    try { await f(); } catch (e) { loi(nhacQuyen((e as Error).message)); ve(); } finally { ban = false; }
  }
  async function luuLamCat(d: mc.Don) {
    await giuBan(async () => {
      const { hinh, giong } = bv;
      if (!coHinh(hinh)) throw new Error('File này không có hình nào.');
      await mc.ghiBanVe(d.ma, 'cat', ghiSvg(hinh, giong), null, toi!);
      const s = await mc.docDon(d.ma);
      daLuuDon({ ma: d.ma, phan: 'cat', luc: s && s !== 'khac' ? s.luc : 0 }, tenDon(d, 'cat'), hinh, giong);
    });
    veLai();
    bao(`Đã lưu làm file cắt của đơn ${d.ma}. File gốc trên máy giữ nguyên.`);
    await nhacKhac(d);
  }
  async function mo(d: mc.Don, phan: mc.PhanDon) {
    const don = { ma: d.ma, phan, luc: d.luc };
    if (phan === 'demo' || d.coCat) {
      if (await moCuaDon(tenDon(d, phan), phan === 'demo' ? (await docDemo(d)).chu : await mc.taiDon(d.ma, phan), don, phan === 'cat' || !d.web?.coSua)) { veLai(); if (phan === 'demo' && (d.tt === 'dachot' || d.tt === 'dacat')) bao('Khách đã chốt bản này. Muốn sửa thì chuyển đơn về "Khách cần sửa".'); else if (phan === 'demo' && d.web?.coSua) bao('Đang hiện bản khách đã chỉnh. Kiểm tra rồi bấm Lưu.');
        else if (phan === 'cat' && (d.tt === 'dachot' || d.tt === 'dacat')) await nhacKhac(d); }
      return;
    }
    const dangCo = coHinh(bv.hinh) && !bv.don;
    const c = await hoi('Đơn này chưa có file cắt', `Chọn file cắt của mẫu này (.cdr, .svg hoặc .dxf). App lưu một bản vào đơn ${d.ma} rồi chép tên, số, logo từ demo sang.`, ['Chọn file cắt trên máy hoặc NAS', ...(dangCo ? ['Dùng bản đang vẽ làm file cắt'] : []), 'Hủy']);
    if (c === 0) {
      try {
        const f = await chonMo();
        if (f && (await moTepNay(f))) await luuLamCat(d);
      } catch (e) { if (!daHuy(e)) throw e; }
    } else if (dangCo && c === 1) await luuLamCat(d);
  }
  /** Khách đã chốt: phần khắc chưa có trong file cắt, hoặc demo đã đổi từ lần đưa trước, thì nhắc. */
  async function nhacKhac(d: mc.Don) {
    const demo = (await docDemo(d).catch(() => null))?.hinh, cu = bv.hinh.filter((h) => h.id.startsWith(TU_DEMO));
    if (!demo || !coKhac(demo) || cu.some((h) => h.id.startsWith(`${TU_DEMO}${dauKhac(demo)}-`))) return;
    if ((await hoi(cu.length ? 'Phần khắc trong demo đã đổi' : 'Chép phần khắc từ demo sang file cắt?', cu.length ? 'Phần khắc đang có trong file cắt là của bản demo trước. Thay bằng phần khắc khách đã chốt?' : `${d.tt === 'dachot' || d.tt === 'dacat' ? 'Khách đã chốt demo.' : 'Khách chưa chốt demo, phần khắc còn có thể đổi.'} App tìm miếng cắt cùng dáng và đặt tên, số, logo vào đúng chỗ như trong demo.`, [cu.length ? 'Thay bằng bản đã chốt' : 'Chép sang', 'Để sau'])) === 0) await duaKhacVao();
  }
  async function tai() {
    const l = ++luot, th = loc === 'dacat' ? $<HTMLInputElement>('#thang').value || thangNay() : '';
    try {
      const [moi, nv1] = await Promise.all([mc.dsDon(toi!, th), toi!.quanLy && !nv.length ? mc.dsNhanVien(toi!) : nv]);
      if (l !== luot || !nd.isConnected) return;
      ds = moi; nv = nv1; loi(''); void demLai();
      if (nguoi && $<HTMLSelectElement>('#cho').options.length === 0) {
        nguoi.insertAdjacentHTML('beforeend', nv.map((n) => `<option value="${thoat(n.uid)}">${thoat(n.ten)}${n.mo ? '' : ' (đã khóa)'}</option>`).join(''));
        $('#cho').innerHTML = nv.filter((n) => n.mo).map((n) => `<option value="${thoat(n.uid)}">${thoat(n.ten)}</option>`).join('');
      }
      ve();
    } catch (e) { if (l === luot && nd.isConnected) { nd.innerHTML = ''; loi(nhacQuyen((e as Error).message)); } }
  }
  tim.oninput = ve;
  if (nguoi) nguoi.onchange = ve;
  $('#thang').onchange = () => void tai();
  $('#chuyenok').onclick = () => lam(async () => {
    const n = nv.find((q) => q.uid === $<HTMLSelectElement>('#cho').value);
    if (!n || (await hoi('Chuyển đơn?', `${chon.size} đơn sẽ do ${n.ten} làm tiếp. Người đang giữ sẽ không thấy các đơn này nữa.`, ['Chuyển', 'Không'])) !== 0) return;
    const so = chon.size;
    await mc.chuyenDon([...chon], n, toi!);
    chon.clear();
    bao(`Đã chuyển ${so} đơn cho ${n.ten}.`);
    await tai();
  });
  await tai();
}
