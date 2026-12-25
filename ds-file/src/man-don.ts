// Chờ chốt demo: đơn khách đang thiết kế, theo dõi tới khi khách chốt và gửi file cắt.
import { khongDau, type Hinh } from '../../loi/hinh-hoc';
import { docGiong, docSvg, ghiSvg, type Giong } from '../../loi/svg';
import { ghepDon, nhoTam } from '../../loi/chia-don';
import { timMauDa } from '../../loi/mau-da';
import { apSua, KHOA_THEM } from '../../loi/sua-khach';
import { dung } from './cong-cu/chu';
import { bv, daLuuDon, daSua, datLucDon, giuBan, hinhDemo, luu, maBan, moCuaDon, noiDon, sotLai, lam as veLaiBan, type CuaDon } from './ban-ve';
import { $, bao, hoi, hoiForm, thoat } from './chung';
import { toi } from './dang-nhap';
import { kieuDemo } from './man-anh';
import { manAnhNet } from './man-anh-net';
import { anhNho } from './man-demo';
import * as mc from './may-chu';

export const TT: Record<mc.TrangThai, string> = { thietke: 'Đang thiết kế', dagui: 'Đã gửi khách', cansua: 'Khách cần sửa', dachot: 'Khách đã chốt', dacat: 'Đã gửi file cắt' };
const gon = (s: string) => khongDau(s).toLowerCase().replace(/[^a-z0-9]+/g, '');
export const chuanMa = (s: string) => khongDau(s).toUpperCase().replace(/[^A-Z0-9-]+/g, '').replace(/^-+/, '');
export const chuanSdt = (s: string) => s.replace(/^\s*(\+|00)84/, '0').replace(/[^0-9]/g, '');
const nhacQuyen = (s: string) => (toi?.quanTri && /quyền/.test(s) ? 'Khu đơn demo chưa mở: chưa dán quy tắc mới vào Firebase (xem docs/DS-FILE-FIREBASE.md).' : s);
const tenDon = (d: { ma: string; khach: string }) => `${d.ma} ${d.khach}`.trim();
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
  const c = await hoiForm(`Khách làm trên Studio, đơn ${thoat(d.ma)}`, `${url ? `<div class="anh-khach-gui"><img src="${url}" alt="Ảnh khách gửi kèm"><a class="nut" href="${url}" download="${d.ma}-khach-gui.jpg">Lưu ảnh khách gửi</a></div>` : ''}${ls.map((x) => `<div class="lan-khach"><b>${x.viec === 'chot' ? 'Xác nhận demo' : 'Yêu cầu sửa'}, ${luc(x.luc)}</b>${x.mauDa ? `<p>Màu da: ${thoat(x.mauDa)}</p>` : ''}<p>${thoat(x.ghiChu) || (x.coSua ? '' : 'Giữ nguyên bản Davis gửi.')}</p>${x.coSua ? '<p class="mo nho">Khách có chỉnh trực tiếp trên demo. Bấm "Mở bản vẽ" để thấy bản đã chỉnh.</p>' : ''}${x.coAnh ? '<p class="mo nho">Có gửi kèm ảnh.</p>' : ''}</div>`).join('') || '<p class="mo">Khách chưa gửi gì trên Studio.</p>'}`, anh ? ['Đóng', 'Làm nét khắc từ ảnh này'] : ['Đóng']);
  if (url) URL.revokeObjectURL(url);
  if (c === 1 && anh) await manAnhNet(veLai, { anh: new Blob([anh]), ten: `Ảnh khách đơn ${d.ma}` });
}
/** Dấu nội dung của một phần bản vẽ, để biết từ lúc mở có đổi gì không. */
const dauCua = (svg: string) => { let a = 5381, b = 52711; for (let i = 0; i < svg.length; i++) { const c = svg.charCodeAt(i); a = Math.imul(a, 33) ^ c; b = Math.imul(b, 31) + c | 0; } return `${svg.length}.${a >>> 0}.${b >>> 0}`; };
/** Đường gióng chỉ nằm ở phần cắt, để kéo gióng không bị tính là sửa bản khách đã chốt. */
const KHONG_GIONG = { d: [], n: [] };
const donTu = (d: Pick<CuaDon, 'ma' | 'luc' | 'web'>, demo: Hinh[], cat: Hinh[], giong: Giong): CuaDon => ({ ma: d.ma, luc: d.luc, web: d.web, demo: nhoTam(demo), cat: cat.map((h) => h.id), dau: { demo: dauCua(ghiSvg(demo, KHONG_GIONG)), cat: cat.length ? dauCua(ghiSvg(cat, giong)) : '' } });
/** Mở bản vẽ của đơn: demo và phần cắt chung một bản. */
export async function moBanVe(d: mc.Don): Promise<boolean> {
  const [demo, svgCat] = await Promise.all([docDemo(d), d.coCat ? mc.taiDon(d.ma, 'cat') : null]), giong = docGiong(svgCat ?? demo.chu);
  const g = ghepDon(demo.hinh, svgCat ? docSvg(svgCat) : []), khoa = d.tt === 'dachot' || d.tt === 'dacat';
  // Lấy dấu trên đúng những gì sẽ hiện ra, để chưa sửa gì thì không bị coi là đã đổi.
  const chu = ghiSvg(g.hinh, giong), hien = docSvg(chu), laCat = new Set(g.cat.map((h) => h.id));
  return moCuaDon(tenDon(d), chu, donTu({ ma: d.ma, luc: d.luc, web: d.web?.coSua ? d.web.luc : undefined }, hien.filter((h) => !laCat.has(h.id)), hien.filter((h) => laCat.has(h.id)), giong), khoa || !d.web?.coSua);
}
/** Quét chọn vùng khách cần xem rồi đặt lại, phòng khi app nhận nhầm. */
export function datVungDemo() {
  const d = bv.don, chon = bv.hinh.filter((h) => bv.chon.has(h.id));
  if (!d || d.phan) return void hoi('Đặt lại vùng demo của đơn', 'Mục này dùng cho bản vẽ của đơn. Bản chưa có đơn thì quét chọn vùng demo rồi bấm Tạo đơn demo.', ['Đã hiểu']);
  if (!coHinh(chon)) return void hoi('Đặt lại vùng demo của đơn', 'Quét chọn các hình khách cần xem, rồi bấm lại mục này. Hình không chọn thì khách không thấy.', ['Đã hiểu']);
  const id = new Set(chon.map((h) => h.id));
  bv.don = { ...d, demo: nhoTam(chon), cat: bv.hinh.filter((h) => !id.has(h.id)).map((h) => h.id) };
  veLaiBan();
  bao(`Phần demo giờ có ${chon.length} hình. Bấm Lưu để khách thấy đúng phần này.`);
}
const coHinh = (ds: Hinh[]) => ds.some((h) => !h.an);

/** Hộp nhập thông tin đơn. Trả null nếu hủy. */
async function hoiTin(tieuDe: string, nut: string, cu: Partial<mc.TinDon> & { ma?: string }, suaMa: boolean, xong: (ma: string, t: mc.TinDon, chiChon: boolean) => Promise<string | void>, chon?: { so: number; con: number; sot: number }): Promise<boolean> {
  let chiChon = !!chon && chon.so > 1, ma = cu.ma ?? '', t: mc.TinDon = { khach: cu.khach ?? '', sdt: cu.sdt ?? '', mauDa: cu.mauDa ?? '', ghiChu: cu.ghiChu ?? '', kho: cu.kho ?? (suaMa && toi!.kho.length === 1 ? toi!.kho[0] : '') }, nhac = '';
  const mau = await mc.dsMauDa().catch(() => []);
  for (;;) {
    const c = await hoiForm(tieuDe, `${chon ? (chon.so && chon.con ? `<label class="tich"><input type="checkbox" id="ddchon"${chiChon ? ' checked' : ''}><span>Demo chỉ gồm ${chon.so} hình đang chọn. ${chon.con} hình còn lại là phần cắt, vẫn nằm trong đơn, khách không thấy.</span></label>${chon.sot ? `<p class="canh">Có ${chon.sot} hình nằm trong vùng demo mà chưa được chọn. Kiểm tra lại vùng quét.</p>` : ''}` : '<p class="mo nho">Cả bản vẽ sẽ là demo cho khách xem. Bản vẽ có cả file cắt thì bấm Hủy, quét chọn vùng demo rồi tạo đơn lại.</p>') : ''}<div class="o2">${suaMa ? `<label class="o">Mã đơn<input type="text" id="ddma" maxlength="40" autocomplete="off" value="${thoat(ma)}"></label>` : `<div class="o">Mã đơn<b>${thoat(ma)}</b></div>`}${toi!.quanLy ? `<label class="o">Số điện thoại khách<input type="tel" id="ddsdt" maxlength="20" autocomplete="off" value="${thoat(t.sdt)}"></label>` : ''}</div>
<label class="o">Tên khách<input type="text" id="ddkh" maxlength="100" autocomplete="off" value="${thoat(t.khach)}"></label><label class="o">Màu da<input type="text" id="ddda" maxlength="60" autocomplete="off" list="dsda" value="${thoat(t.mauDa)}"></label><datalist id="dsda">${mau.map((m) => `<option value="${thoat(m.ten)}">`).join('')}</datalist>
<label class="o">Kho cắt<select id="ddkho"><option value="">Chưa chọn</option>${mc.KHO_IDS.map((k) => `<option value="${k}"${k === t.kho ? ' selected' : ''}>${mc.KHO[k]}</option>`).join('')}</select></label>
<label class="o">Ghi chú, yêu cầu của khách<textarea id="ddgc" rows="3" maxlength="500">${thoat(t.ghiChu)}</textarea></label>${nhac ? `<p class="canh" role="alert">${thoat(nhac)}</p>` : ''}`, [nut, 'Hủy']);
    if (c !== 0) return false;
    const v = (s: string) => $<HTMLInputElement>(s).value.trim();
    if (suaMa) ma = chuanMa(v('#ddma'));
    chiChon = !!document.querySelector<HTMLInputElement>('#ddchon')?.checked;
    t = { khach: v('#ddkh'), sdt: toi!.quanLy ? chuanSdt(v('#ddsdt')) : t.sdt, mauDa: timMauDa(mau, v('#ddda'))?.ten ?? v('#ddda'), ghiChu: v('#ddgc'), kho: v('#ddkho') as mc.Kho | '' };
    if (ma.length < 2) { nhac = 'Nhập mã đơn, gồm chữ, số và dấu gạch ngang.'; continue; }
    if (toi!.quanLy && t.sdt && (t.sdt.length < 9 || t.sdt.length > 15)) { nhac = 'Số điện thoại chưa đúng. Chưa có số thì để trống, nhập sau.'; continue; }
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
    const d = await mc.docDon(ma), don = donTu({ ma, luc: d && d !== 'khac' ? d.luc : 0 }, demo, con, giong);
    // Phần cắt chưa lưu được thì để trống dấu: lần bấm Lưu tới sẽ ghi lại.
    daLuuDon(loiCat ? { ...don, dau: { ...don.dau!, cat: '' } } : don, tenDon({ ma, khach: t.khach }), hinh, giong);
    if (loiCat) return void hoi('Đã tạo đơn, chưa lưu được phần cắt', `${loiCat} Bản vẽ vẫn còn đủ trên màn hình. Bấm Lưu để lưu lại.`, ['Đã hiểu']);
    bao(con.length ? `Đã tạo đơn ${ma}. Khách chỉ thấy ${demo.length} hình trong phần demo.` : `Đã tạo đơn ${ma}. Từ giờ bấm Lưu là lưu vào đơn này.`);
  }, { so: chon.length, con: hien.length - chon.length, sot: chon.length > 1 ? sotLai(chon).length : 0 });
}

const LUU_MOI = () => (toi!.quanLy ? 'Lưu vào…' : 'Lưu thành file mới');
noiDon.luu = async () => {
  const d = bv.don!, { hinh, giong, ten } = bv;
  if (!coHinh(hinh)) { bao('Bản vẽ đang trống nên chưa lưu vào đơn.'); return false; }
  try {
    const nay = await mc.docDon(d.ma);
    if (nay === null || nay === 'khac') {
      await hoi('Chưa lưu được', nay ? `Đơn ${d.ma} đã chuyển cho người khác. Bấm "${LUU_MOI()}" nếu muốn giữ một bản riêng.` : `Đơn ${d.ma} đã bị xóa. Bấm "${LUU_MOI()}" để giữ một bản riêng.`, ['Đóng']);
      return false;
    }
    const cuaKhach = hinhDemo()!, hd = hinh.filter((h) => cuaKhach.has(h.id)), hc = hinh.filter((h) => !cuaKhach.has(h.id)), sauLuu = donTu({ ma: d.ma, luc: 0 }, hd, hc, giong), dau = sauLuu.dau!;
    const khoa = nay.tt === 'dachot' || nay.tt === 'dacat', suaMoi = nay.web?.coSua ? nay.web.luc : undefined;
    let ghiDemo = d.phan !== 'cat' && (dau.demo !== d.dau?.demo || (!khoa && suaMoi !== undefined)), giuDemo = false;
    const ghiCat = d.phan !== 'demo' && dau.cat !== (d.dau?.cat ?? '');
    if (ghiDemo && khoa) {
      const c = await hoi('Phần demo khác bản khách đã chốt', 'Demo khách đã chốt được khóa để giữ đúng nội dung. Lưu riêng phần cắt thì bản đã chốt vẫn nguyên.', ['Chỉ lưu phần cắt', 'Chuyển về Khách cần sửa và lưu hết', 'Hủy']);
      if (c === 0) { ghiDemo = false; giuDemo = true; } else if (c !== 1) return false;
      else if (coHinh(hd)) await mc.datTrangThai(d.ma, 'cansua', toi!);
    }
    if (ghiDemo && !coHinh(hd)) { await hoi('Chưa có phần demo cho khách', 'Không còn hình nào thuộc phần demo. Quét chọn các hình khách cần xem, vào Demo, bấm "Đặt lại vùng demo của đơn", rồi lưu lại.', ['Đã hiểu']); return false; }
    if (ghiDemo && suaMoi !== undefined && suaMoi !== d.web) {
      if ((await hoi('Khách vừa chỉnh demo này', `Bản đang mở chưa có phần khách chỉnh trên Studio lúc ${ngay(suaMoi)}. Nên vào "Chờ chốt demo", mở lại bản vẽ rồi sửa tiếp.`, ['Hủy, tôi sẽ mở lại', 'Vẫn lưu, bỏ phần khách chỉnh'])) !== 1) return false;
    } else if (nay.luc !== d.luc && nay.tenSua !== toi!.ten && nay.tenSua !== 'Khách' && (await hoi('Đơn đã có người khác sửa', `${nay.tenSua} sửa đơn này lúc ${ngay(nay.luc)}. Ghi đè bản vẽ bằng bản của anh chị?`, ['Ghi đè', 'Hủy'])) !== 0) return false;
    // Ghi phần cắt trước: hình vừa kéo từ demo xuống mà mất mạng giữa chừng thì không bị mất.
    if (ghiCat) await mc.ghiBanVe(d.ma, 'cat', ghiSvg(hc, giong), null, toi!);
    if (ghiDemo) await mc.ghiBanVe(d.ma, 'demo', ghiSvg(hd, KHONG_GIONG), await anhCua(hd), toi!);
    const sau = await mc.docDon(d.ma), luc = sau && sau !== 'khac' ? sau.luc : 0;
    daLuuDon(d.phan ? { ...d, luc } : { ...sauLuu, luc, web: ghiDemo ? undefined : d.web, ...(giuDemo ? { dau: { ...dau, demo: d.dau?.demo ?? '' } } : {}) }, ten, hinh, giong);
    bao(giuDemo ? `Đã lưu phần cắt của đơn ${d.ma}. Demo khách đã chốt giữ nguyên.` : `Đã lưu vào đơn ${d.ma}.`);
    return true;
  } catch (e) { await hoi('Chưa lưu được', `${nhacQuyen((e as Error).message)} Bản vẽ vẫn còn nguyên trên màn hình.`, ['Đóng']); return false; }
};

/** Đơn vừa xét chưa có số điện thoại, nên khách chưa vào xem demo trên Studio được. */
let thieuSo = false;
const nhacSo = (tt: mc.TrangThai) => (tt === 'dagui' && thieuSo ? ` Đơn chưa có số điện thoại nên khách chưa xem được trên Studio. ${toi!.quanLy ? 'Bấm Thông tin để nhập.' : 'Nhờ admin nhập giúp.'}` : '');
/** Khách đã chỉnh mà chưa ai mở ra lưu thì chưa được gửi lại, vì phần khách chỉnh sẽ mất. */
async function sanGui(ma: string): Promise<boolean> {
  const n = await mc.docDon(ma);
  if (!n || n === 'khac') return true;
  thieuSo = !n.sdt;
  if (!n.web?.coSua) return true;
  await hoi('Phần khách chỉnh chưa được lưu', `Khách đã chỉnh demo đơn ${ma} trên Studio. Bấm "Mở bản vẽ", kiểm tra rồi bấm Lưu, sau đó mới đánh dấu đã gửi khách.`, ['Đã hiểu']);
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
  try { if ((tt === 'dagui' || tt === 'thietke') && !(await sanGui(d.ma))) return false; await mc.datTrangThai(d.ma, tt, toi!); const s = await mc.docDon(d.ma); if (s && s !== 'khac') datLucDon(ban, s.luc); bao(`Đơn ${d.ma}: ${TT[tt]}.${nhacSo(tt)}`); return true; } catch (e) { bao((e as Error).message); return false; }
}
export const sauXuat = () => giuBan(sauXuat1);
async function sauXuat1() {
  const d = bv.don;
  if (!d) return;
  const n = await mc.docDon(d.ma).catch(() => null);
  if (!n || n === 'khac' || n.tt === 'dacat') return;
  if (n.tt !== 'dachot') return void hoi('Khách chưa chốt demo', `Đơn ${d.ma} đang ở "${TT[n.tt]}". Chờ khách chốt rồi hãy đưa file này cho xưởng cắt.`, ['Đã hiểu']);
  if ((await hoi('Đã gửi file cắt cho xưởng?', `Đơn ${d.ma} sẽ rời khu chờ chốt. Vẫn tìm lại được ở mục "Đã gửi file cắt".`, ['Đã gửi', 'Chưa'])) === 0) await danhDau('dacat');
}

// Nhắc khi khách vừa chốt hoặc yêu cầu sửa: đếm lại mỗi 2 phút lúc đang mở app.
let canLam = -1, dangDem = false;
export const nhanDon = () => `Chờ chốt demo${canLam > 0 ? ` <b class="so" title="Đơn khách đã chốt hoặc cần sửa">${canLam}</b>` : ''}`;
export async function demLai() {
  if (!toi?.thietKe || dangDem || document.hidden || !navigator.onLine) return;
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
<div class="than"><main class="mo-file don"><div class="hang"><h1>Chờ chốt demo</h1><input type="search" id="tim" placeholder="${toi!.quanLy ? 'Tìm mã đơn, tên, số điện thoại' : 'Tìm mã đơn, tên khách'}" aria-label="Tìm đơn"></div>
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
    const hien = cuaAi.filter((d) => (!loc || d.tt === loc) && q.every((t) => gon(d.ma + d.khach + (toi!.quanLy ? d.sdt : '') + d.mauDa).includes(t))).sort((a, b) => b.luc - a.luc);
    const co = new Set(hien.map((d) => d.ma)), ql = toi!.quanLy;
    chon = new Set([...chon].filter((m) => co.has(m)));
    anh.forEach(URL.revokeObjectURL);
    anh = hien.map((d) => URL.createObjectURL(new Blob([d.anh])));
    nd.innerHTML = hien.length ? `<table class="nv don-bang"><thead><tr>${ql ? '<th><input type="checkbox" id="het" aria-label="Chọn tất cả đơn đang hiện"></th>' : ''}<th>Demo</th><th>Đơn</th><th>Màu da, ghi chú</th>${ql ? '<th>Người thiết kế</th>' : ''}<th>Trạng thái</th><th></th></tr></thead><tbody>${hien.map((d, i) => `<tr data-ma="${d.ma}">${ql ? `<td><input type="checkbox" data-chon aria-label="Chọn đơn ${d.ma}"></td>` : ''}
<td><button class="anh-don" data-mo aria-label="Mở bản vẽ đơn ${d.ma}"><img src="${anh[i]}" alt=""></button></td><td><b>${d.ma}</b><br>${thoat(d.khach || 'Không ghi tên')}${!ql ? '' : d.sdt ? `<br><span class="mo">${thoat(d.sdt)}</span>` : '<br><button class="thieu-so" data-tin>Nhập số điện thoại</button>'}</td><td>${thoat(d.mauDa)}${d.kho ? `<br>Cắt ở ${mc.KHO[d.kho]}` : ''}<br><span class="mo nho">${thoat(d.ghiChu)}</span></td>${ql ? `<td>${thoat(d.tenGiao)}<br><button class="nut" data-giao>Chuyển người</button></td>` : ''}
<td><select data-doi class="tt-${d.tt}" aria-label="Trạng thái đơn ${d.ma}">${Object.entries(TT).map(([k, t]) => `<option value="${k}"${k === d.tt ? ' selected' : ''}>${t}</option>`).join('')}</select><br><span class="mo nho">${ngay(d.luc)}, ${thoat(d.tenSua)}</span>${d.web ? `<br><b class="khach-lam">${d.web.viec === 'chot' ? 'Khách tự chốt' : 'Khách gửi yêu cầu'} ${ngay(d.web.luc)}</b>` : ''}</td>
<td><button class="nut" data-mo>Mở bản vẽ</button> ${d.web ? '<button class="nut chinh" data-khach>Xem khách gửi</button> ' : ''}<button class="nut" data-tin>Thông tin</button>${ql ? ' <button class="nut" data-cu>Bản trước</button> <button class="nut" data-xoa>Xóa</button>' : ''}</td></tr>`).join('')}</tbody></table>`
      : `<div class="trong"><p>${q.length ? 'Không có đơn nào khớp.' : loc === 'dacat' ? 'Tháng này chưa có đơn nào.' : ds.length ? 'Không có đơn nào ở mục này.' : 'Chưa có đơn nào đang chờ. Mở một mẫu demo, sửa theo yêu cầu của khách, rồi bấm "Tạo đơn từ bản đang vẽ".'}</p></div>`;
    const demChon = () => { if (!ql) return; $('#chuyen').hidden = !chon.size; $('#sochon').textContent = `${chon.size} đơn đang chọn,`; $<HTMLInputElement>('#het') && ($<HTMLInputElement>('#het').checked = chon.size === hien.length); };
    nd.querySelectorAll<HTMLElement>('tr[data-ma]').forEach((r) => {
      const d = hien.find((x) => x.ma === r.dataset.ma)!, c = r.querySelector<HTMLInputElement>('[data-chon]');
      if (c) { c.checked = chon.has(d.ma); c.onchange = () => { if (c.checked) chon.add(d.ma); else chon.delete(d.ma); demChon(); }; }
      r.querySelectorAll<HTMLElement>('[data-mo]').forEach((b) => { b.onclick = () => lam(() => mo(d)); });
      r.querySelector<HTMLElement>('[data-khach]')?.addEventListener('click', () => void lam(() => xemYeuCau(d, veLai)));
      r.querySelector<HTMLElement>('[data-cu]')?.addEventListener('click', () => void lam(async () => (await import('./man-ban-cu')).manBanCu({ kho: 'dsDon', id: d.ma }, () => void manDon(veLai), veLai)));
      r.querySelector<HTMLElement>('[data-giao]')?.addEventListener('click', () => void lam(() => chuyenMot(d)));
      r.querySelectorAll<HTMLElement>('[data-tin]').forEach((b) => { b.onclick = () => lam(async () => { if (await hoiTin('Thông tin đơn', 'Lưu', d, false, async (ma, t) => { await mc.suaTinDon(ma, t, toi!); })) await tai(); }); });
      r.querySelector<HTMLSelectElement>('[data-doi]')!.onchange = async (e) => {
        const tt = (e.target as HTMLSelectElement).value as mc.TrangThai;
        // Việc trước chưa xong thì chờ, không được lặng lẽ bỏ qua lần đổi này.
        while (ban) await new Promise((x) => setTimeout(x, 40));
        await lam(async () => {
        if ((tt === 'dagui' || tt === 'thietke') && !(await sanGui(d.ma))) return ve();
        await mc.datTrangThai(d.ma, tt, toi!); await tai();
        if (nhacSo(tt)) bao(nhacSo(tt).trim());
        });
      };
      const x = r.querySelector<HTMLElement>('[data-xoa]');
      if (x) x.onclick = () => lam(async () => { if ((await hoi('Xóa đơn?', `Đơn ${d.ma} ${d.khach} cùng bản vẽ demo và phần cắt sẽ mất hẳn, không lấy lại được.`, ['Xóa đơn', 'Giữ lại'])) === 0) { await mc.xoaDon(d.ma); await tai(); } });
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
  /** Giao đơn cho người khác làm tiếp, ví dụ khi người đang làm nghỉ. */
  async function chuyenMot(d: mc.Don) {
    const ds2 = nv.filter((n) => n.mo && n.thietKe && n.uid !== d.giao);
    if (!ds2.length) return void (await hoi('Chưa có ai để chuyển', 'Vào Nhân viên, thêm người có quyền Thiết kế trước.', ['Đã hiểu']));
    if ((await hoiForm(`Chuyển đơn ${d.ma}`, `<label class="o">${thoat(d.tenGiao)} đang làm. Chuyển cho<select id="giaocho">${ds2.map((n) => `<option value="${thoat(n.uid)}">${thoat(n.ten)}</option>`).join('')}</select></label><p class="mo nho">Bản vẽ, ghi chú và yêu cầu của khách đi theo đơn. ${thoat(d.tenGiao)} sẽ không thấy đơn này nữa. Phần đang vẽ mà chưa bấm Lưu thì không theo sang.</p>`, ['Chuyển đơn', 'Hủy'])) !== 0) return;
    const n = ds2.find((q) => q.uid === $<HTMLSelectElement>('#giaocho').value)!;
    await mc.chuyenDon([d.ma], n, toi!);
    await tai();
    bao(`Đã chuyển đơn ${d.ma} cho ${n.ten}.`);
  }
  async function mo(d: mc.Don) {
    if (!(await moBanVe(d))) return;
    veLai();
    if (d.tt === 'dachot' || d.tt === 'dacat') bao('Khách đã chốt demo. Chép phần khắc xuống phần cắt, quét chọn cụm cần cắt rồi xuất.');
    else if (d.web?.coSua) bao('Đang hiện bản khách đã chỉnh. Kiểm tra rồi bấm Lưu.');
  }
  async function tai() {
    const l = ++luot, th = loc === 'dacat' ? $<HTMLInputElement>('#thang').value || thangNay() : '';
    try {
      const [moi, nv1] = await Promise.all([mc.dsDon(toi!, th), toi!.quanLy && !nv.length ? mc.dsNhanVien(toi!) : nv]);
      if (l !== luot || !nd.isConnected) return;
      ds = moi; nv = nv1; loi(''); void demLai();
      if (nguoi && $<HTMLSelectElement>('#cho').options.length === 0) {
        nguoi.insertAdjacentHTML('beforeend', nv.map((n) => `<option value="${thoat(n.uid)}">${thoat(n.ten)}${n.mo ? '' : ' (đã khóa)'}</option>`).join(''));
        $('#cho').innerHTML = nv.filter((n) => n.mo && n.thietKe).map((n) => `<option value="${thoat(n.uid)}">${thoat(n.ten)}</option>`).join('');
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
