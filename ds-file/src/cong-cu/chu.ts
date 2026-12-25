// Công cụ Chữ và phần chữ ở cột bên phải.
import { doiCho, khungDuong, thanhDuong, type DangChu, type Diem, type Hinh, type MaTran, type XepChu } from '../../../loi/hinh-hoc';
import { vienDaDoi } from '../../../loi/song-song';
import { bv, giuBan, dangChon, lam, ngatGop, sua, suaDuoc, them } from '../ban-ve';
import { bao, soVn, thoat } from '../chung';
import { fontDaCo, kieuGan, layFont, moiFont, THAY_ARIAL, timFont, timTheoTen } from '../kho-font';
import { batDiem, chonMot, congCu, trung, ve, veKhung } from '../khung-ve';
import { chonFont } from '../man-font';
import { moGo } from './go-chu';

const DONG_VI: MaTran = [1, 0, 0, 1, 0, 0], NHAC = 'Nội dung chữ';
type Kieu = Pick<DangChu, 'font' | 'co' | 'can' | 'gian' | 'dong'>;
/** Kiểu chữ dùng lần trước trên máy này. */
function kieuCu(): Kieu {
  const goc: Kieu = { font: { id: 'gf-bevietnampro-400', ten: 'Be Vietnam Pro' }, co: 5, can: 'trai', gian: 0, dong: 1.6 };
  try { const k = JSON.parse(localStorage.getItem('ds-chu') ?? '{}'); return timFont(k.font?.id) && k.co > 0 && k.dong > 0 ? { ...goc, ...k } : goc; } catch { return goc; }
}
const nhoKieu = ({ font, co, gian, dong }: DangChu) => { try { localStorage.setItem('ds-chu', JSON.stringify({ font, co, gian, dong })); } catch { /* máy không cho nhớ */ } };

const laChu = (h: Hinh): h is Hinh & { dang: DangChu } => h.dang.loai === 'chu';
export const tenHien = (h: Hinh) => (laChu(h) && /^Chữ \d+$/.test(h.ten) ? h.dang.nd.trim().split('\n')[0].slice(0, 40) || h.ten : h.ten);
export const chiChu = (ds: Hinh[]) => ds.length > 0 && ds.every(laChu);

/** Tính lại nét chữ bằng đúng font trong kho. */
export async function dung(d: DangChu): Promise<DangChu> {
  const p = fontDaCo(d.font.id) ?? (await layFont(d.font.id, d.font.ten)), { dungChu } = await import('../../../loi/chu');
  return ghep(d, dungChu(p, d));
}
let tinh: typeof import('../../../loi/chu') | null = null;
function ghep(d: DangChu, q: { duong: DangChu['duong']; thieu: string[]; tran: boolean }): DangChu {
  if (!q.duong.length) throw new Error(q.thieu.length ? `Font ${d.font.ten} không có chữ nào trong nội dung này.` : 'Nội dung chữ đang trống.');
  return { ...d, duong: q.duong, thieu: q.thieu.join(' ') || undefined, tran: q.tran || undefined };
}
let dangCho = 0, hang = Promise.resolve();
/** Sửa chữ đang chọn. `gop`: các lần sửa liền nhau cùng khóa tính là một bước hoàn tác. `giuTam`: giữ chữ ở chỗ cũ. */
export async function suaChu(f: (d: DangChu) => DangChu, gop = '', giuTam = false, dien?: Hinh[]): Promise<void> {
  // Điền nhanh thì sửa được cả chữ đang khóa trong mẫu.
  const ds = (dien ?? dangChon()).filter(laChu), id = new Set(ds.map((h) => h.id));
  if (!ds.length || (!dien && !suaDuoc(ds))) return;
  let xong: (() => void) | undefined;
  try {
    // Còn lần sửa trước đang chờ tải thì xếp hàng, để lần gõ cũ không đè lên lần gõ mới.
    const can = [...new Set(ds.map((h) => f(h.dang).font))], choTai = !tinh || can.some((c) => !fontDaCo(c.id));
    if (dangCho || choTai) {
      const truoc = hang;
      dangCho++;
      const h2 = new Promise<void>((r) => { xong = r; });
      hang = h2;
      void giuBan(() => h2);
      await truoc;
    }
    if (!tinh || can.some((c) => !fontDaCo(c.id))) {
      const cho = setTimeout(() => bao('Đang tải font…'), 300);
      try { [tinh] = await Promise.all([import('../../../loi/chu'), ...can.map((c) => layFont(c.id, c.ten))]); } finally { clearTimeout(cho); }
    }
    let doi = false;
    // Đọc lại bản vẽ: trong lúc chờ tải font có thể đã sửa thêm.
    const moi = bv.hinh.map((h) => {
      if (!id.has(h.id) || !laChu(h) || (h.khoa && !dien)) return h;
      const t = f(h.dang), a = khungDuong(h.dang.duong);
      let d = ghep(t, tinh!.dungChu(fontDaCo(t.font.id)!, t));
      const b = khungDuong(d.duong);
      if (giuTam && a && b) d = doiCho(d, [1, 0, 0, 1, a.x + a.w / 2 - b.x - b.w / 2, a.y + a.h / 2 - b.y - b.h / 2]) as DangChu;
      if (!dien) nhoKieu(d);
      doi = true;
      return { ...h, dang: d, xem: undefined };
    });
    if (doi) sua(moi, bv.giong, gop);
  } catch (e) { bao((e as Error).message); lam(); } finally { if (xong) { dangCho--; xong(); } }
}
/** Kho vừa có thêm font: dựng lại mọi chữ đang giữ chỗ bằng font đó. */
const dungLaiChu = () => giuBan(dungLai1);
async function dungLai1() {
  try {
    const { dungLai } = await import('../../../loi/nhap-cdr'), { dungChu } = await import('../../../loi/chu'), moi = new Map<string, DangChu>(), can = dangChon()[0];
    if (!can || !laChu(can)) return;
    for (const h of bv.hinh) if (h.xem === 'font' && laChu(h) && !h.khoa && h.dang.font.id === can.dang.font.id) {
      const f = timTheoTen(h.dang.font.ten, false, false);
      if (f) { const phong = await layFont(f.id, f.ho), d = dungLai(h.dang, { id: f.id, ten: f.ho, phong }); moi.set(h.id, ghep(d, dungChu(phong, d))); }
    }
    if (moi.size) sua(bv.hinh.map((h) => (moi.has(h.id) ? { ...h, dang: moi.get(h.id)!, xem: 'lech' } : h)));
  } catch (e) { bao((e as Error).message); }
}
const oNd = () => document.querySelector<HTMLTextAreaElement>('#nd');
export const goChu = () => { const o = oNd(); o?.focus(); o?.select(); };

let dangTao = false;
congCu.chu = {
  contro: 'text',
  async xuong(p) {
    if (dangTao) return;
    const h = trung(p);
    if (h && laChu(h)) { bv.chon = new Set([h.id]); ve.congCu = 'chon'; lam(); void moGo(h.id, p); return; }
    const o = batDiem(p);
    dangTao = true;
    try {
      const d = await giuBan(() => dung({ loai: 'chu', nd: NHAC, ...kieuCu(), xep: { kieu: 'thang' }, mt: [1, 0, 0, 1, o.x, o.y], duong: [] }));
      ve.congCu = 'chon';
      them('Chữ', d, 'xanh');
      void moGo([...bv.chon][0]);
    } catch (e) { bao((e as Error).message); } finally { dangTao = false; }
  },
  di(p) { batDiem(p); veKhung(); },
};

/** Xếp chữ đang chọn theo hình còn lại trong vùng chọn. */
export function capXep(ds: Hinh[]): { chu: Hinh; nen: Hinh } | null {
  const c = ds.filter(laChu), n = ds.filter((h) => !laChu(h) && h.dang.loai !== 'lo');
  return ds.length === 2 && c.length === 1 && n.length === 1 ? { chu: c[0], nen: n[0] } : null;
}
function xepTheo(chu: Hinh, nen: Hinh) {
  const duong = thanhDuong(nen.dang)[0];
  bv.chon = new Set([chu.id]);
  void suaChu((d) => {
    const cu = d.xep.kieu === 'duong' ? d.xep : null;
    return { ...d, mt: DONG_VI, can: cu ? d.can : 'giua', xep: { kieu: 'duong', duong, nguon: nen.id, cach: cu?.cach ?? 0, lech: cu?.lech ?? 0, ...(cu?.dao ? { dao: true } : {}) } };
  });
}
/** Như Fit Text to Path của Corel: chọn chữ, rồi bấm vào hình tròn hoặc đường cần chạy theo. */
function hoiDuong() {
  const chu = dangChon()[0];
  if (!chu || !laChu(chu) || !suaDuoc()) return;
  if (dangChon().length > 1) return bao('Chọn một dòng chữ thôi, rồi làm lại.');
  chonMot.nhac = 'Bấm vào hình tròn hoặc đường cần cho chữ chạy theo. Esc: thôi.';
  chonMot.f = (h) => {
    if (!h || laChu(h) || h.dang.loai === 'lo') return bao(h ? 'Chữ không chạy theo chữ hoặc dãy lỗ được. Bấm vào một hình hoặc một đường.' : 'Chưa trúng hình nào. Bấm vào đúng nét của hình, hoặc bấm Esc để thôi.');
    chonMot.f = null;
    xepTheo(chu, h);
  };
  lam();
}
/** Điểm giữ chữ trên đường. Phần tính chữ chưa tải thì tải rồi vẽ lại. */
export function truot(d: DangChu, toi?: Diem) {
  if (d.xep.kieu !== 'duong') return null;
  if (!tinh) { void import('../../../loi/chu').then((m) => { tinh ??= m; veKhung(); }).catch(() => {}); return null; }
  return tinh.truotChu(d, toi);
}
function doiXep(kieu: string) {
  if (kieu === 'duong') { hoiDuong(); return lamCot(); }
  void suaChu((d) => {
    const k = khungDuong(d.duong)!, r = Math.max(k.w / 2, d.co * 2), so = (n: number) => Math.max(1, Math.round(n));
    const xep: XepChu = kieu === 'tron' ? { kieu, r: so(r), phia: 'tren' } : kieu === 'song' ? { kieu, cao: so(d.co), dai: so(Math.max(k.w / 2, d.co * 4)) } : { kieu: 'thang' };
    return { ...d, can: kieu === 'thang' ? d.can : 'giua', xep };
  }, '', true);
}
let lamCot = () => {};

// ---- Cột bên phải
const chung = (ds: Hinh[], f: (d: DangChu) => number | undefined) => { const s = new Set(ds.map((h) => f(h.dang as DangChu))), v = [...s][0]; return s.size === 1 && v !== undefined ? soVn(v) : ''; };
const lay = <K extends XepChu['kieu']>(d: DangChu, k: K) => (d.xep.kieu === k ? (d.xep as Extract<XepChu, { kieu: K }>) : undefined);
export const giaTriChu = (ds: Hinh[]): Record<string, string> => ({
  co: chung(ds, (d) => d.co), gian: chung(ds, (d) => d.gian), dong: chung(ds, (d) => d.dong), xr: chung(ds, (d) => lay(d, 'tron')?.r),
  scao: chung(ds, (d) => lay(d, 'song')?.cao), sdai: chung(ds, (d) => lay(d, 'song')?.dai), xcach: chung(ds, (d) => lay(d, 'duong')?.cach), xlech: chung(ds, (d) => lay(d, 'duong')?.lech),
});
/** Những thứ đổi thì phải dựng lại cột. */
export const khoaChu = (ds: Hinh[]) => ds.filter(laChu).map(({ dang: d }) => [d.font.id, d.can, d.xep.kieu, lay(d, 'tron')?.phia, lay(d, 'duong')?.dao, d.ghiChu]);
const GIOI_HAN: Record<string, [number, number, string]> = {
  co: [0.3, 1000, 'Cao chữ phải từ 0,3 đến 1000 mm.'], gian: [-50, 200, 'Giãn chữ phải từ -50 đến 200 mm.'], dong: [0.3, 20, 'Giãn dòng phải từ 0,3 đến 20 lần chiều cao chữ.'],
  xr: [0.5, 5000, 'Bán kính phải từ 0,5 đến 5000 mm.'], scao: [-1000, 1000, 'Cao sóng chưa đúng.'], sdai: [1, 5000, 'Dài sóng phải từ 1 đến 5000 mm.'], xcach: [-500, 500, 'Khoảng cách chưa đúng.'], xlech: [-5000, 5000, 'Số nhập chưa đúng.'],
};
/** Trả câu báo lỗi nếu số không hợp lệ; null nếu ô này không phải của chữ. */
export function suaSoChu(o: string, v: number): string | null {
  const g = GIOI_HAN[o];
  if (!g) return null;
  if (!(v >= g[0] && v <= g[1])) return g[2];
  const x = ({ xr: 'r', scao: 'cao', sdai: 'dai', xcach: 'cach', xlech: 'lech' } as Record<string, string>)[o];
  void suaChu((d) => (x ? { ...d, xep: { ...d.xep, [x]: v } as XepChu } : { ...d, [o]: v }));
  return '';
}

export function htmlChu(ds: Hinh[], bi: boolean, o: (id: string, nhan: string) => string): string {
  const c = capXep(ds);
  if (c) return `<section class="noi"><h2>Xếp chữ theo đường</h2><p class="mo nho">Chữ sẽ chạy theo "${thoat(tenHien(c.nen))}".</p><button class="nut chinh" id="xeptheo"${bi ? ' disabled' : ''}>Xếp chữ theo đường</button></section>`;
  if (!chiChu(ds)) return '';
  const d = ds[0].dang as DangChu, f = timFont(d.font.id), t = bi ? ' disabled' : '', cung = <T>(g: (q: DangChu) => T) => ds.every((h) => g(h.dang as DangChu) === g(d));
  const co = (q: 'dam' | 'nghieng') => !!f && moiFont().some((g) => g.ho === f.ho && g[q] !== f[q]);
  const x = d.xep, k = cung((q) => q.xep.kieu) ? x.kieu : '', chon = (v: string, ten: string) => `<option value="${v}"${k === v ? ' selected' : ''}>${ten}</option>`;
  const x1 = ds.length === 1 ? ds[0].xem : undefined, coFont = x1 === 'font' && timTheoTen(d.font.ten, false, false);
  const nhac = x1 === 'font' ? `<p class="canh">Kho chưa có font <b>${thoat(d.font.ten)}</b> nên app chỉ giữ chỗ, chữ này không được xuất. ${coFont ? 'Font này vừa có trong kho.' : 'Thêm font vào kho hoặc chọn font khác.'}</p>${coFont ? `<button class="nut" id="dunglai"${t}>Dựng lại chữ</button>` : ''}`
    : x1 ? `<p class="canh">${d.font.ten === THAY_ARIAL ? `Dùng ${THAY_ARIAL} thay cho Arial hoặc Helvetica: bề rộng bằng nhau, nét hơi khác. ` : ''}Chữ dựng lại từ file .cdr, có thể lệch chỗ hoặc lệch cỡ. So với bản trong Corel.</p><button class="nut" id="daxem"${t}>Đã xem, đúng rồi</button>` : '';
  return `<section><h2>Chữ</h2>${nhac}${ds.length === 1 ? `<label class="o">Nội dung<textarea id="nd" data-giu="nd" rows="3" spellcheck="false"${t}>${thoat(d.nd)}</textarea></label>` : ''}
<button class="nut font" id="font" data-giu="font"${t}><span class="mo nho">Font</span><b>${cung((q) => q.font.id) ? thoat(d.font.ten) : 'Nhiều font'}</b></button>
<div class="day"><button class="nut" data-kieu="dam" data-giu="dam" aria-pressed="${!!f?.dam}"${bi || !co('dam') ? ' disabled' : ''}><b>Đậm</b></button><button class="nut" data-kieu="nghieng" data-giu="nghieng" aria-pressed="${!!f?.nghieng}"${bi || !co('nghieng') ? ' disabled' : ''}><i>Nghiêng</i></button></div>
<div class="day" role="group" aria-label="Căn chữ">${([['trai', 'Trái'], ['giua', 'Giữa'], ['phai', 'Phải']] as const).map(([v, n]) => `<button class="nut" data-canchu="${v}" data-giu="c-${v}" aria-pressed="${cung((q) => q.can) && d.can === v}"${t}>${n}</button>`).join('')}</div>
<div class="o3">${o('co', 'Cao chữ hoa')}${o('gian', 'Giãn chữ')}${o('dong', 'Giãn dòng')}</div>
<label class="o">Kiểu xếp<select id="xep" data-giu="xep"${t}>${k ? '' : '<option value="" selected>Khác nhau</option>'}${chon('thang', 'Thẳng')}${chon('tron', 'Cung tròn')}${chon('song', 'Lượn sóng')}${chon('duong', 'Theo đường đã vẽ')}</select></label>
${x.kieu === k && x.kieu === 'tron' ? `<div class="o2">${o('xr', 'Bán kính (mm)')}<label class="o">Chữ nằm<select id="phia" data-giu="phia"${t}><option value="tren">Phía trên vòng</option><option value="duoi"${x.phia === 'duoi' ? ' selected' : ''}>Phía dưới vòng</option></select></label></div>` : ''}
${k === 'song' ? `<div class="o2">${o('scao', 'Cao sóng (mm)')}${o('sdai', 'Dài một sóng (mm)')}</div>` : ''}
${k === 'duong' ? `<div class="o2">${o('xcach', 'Cách đường (mm)')}${o('xlech', 'Dời dọc đường (mm)')}</div><button class="nut" id="dao" data-giu="dao"${t}>Đổi chữ sang phía bên kia</button><p class="mo nho">Kéo nút đỏ trên bản vẽ để trượt chữ dọc theo đường.</p>` : ds.length === 1 ? `<button class="nut" id="theoduong" data-giu="theoduong"${t}>Cho chữ chạy theo đường…</button>` : ''}
<div id="kqc"></div>
<label class="tich"><input type="checkbox" id="ghichu" data-giu="ghichu"${cung((q) => !!q.ghiChu) && d.ghiChu ? ' checked' : ''}${t}><span>Ghi chú cho thợ, không cắt</span></label></section>`;
}
/** Phần đổi theo từng lần gõ, sửa tại chỗ. */
export function capNhatChu(ds: Hinh[]) {
  const e = document.querySelector('#kqc'), o = oNd();
  if (!e) return;
  const d = ds.map((h) => h.dang as DangChu), thieu = [...new Set(d.flatMap((q) => q.thieu?.split(' ') ?? []))].join(' ');
  if (o && document.activeElement !== o && o.value !== d[0].nd) o.value = d[0].nd;
  const f = d.find((q) => q.thieu)?.font, hoa = f && /^\.vn/i.test(f.ten) && !/h$/i.test(f.ten);
  const doi = ds.some((h) => vienDaDoi(h, bv.hinh));
  const html = (thieu ? `<p class="canh">Font ${thoat(f!.ten)} không có: <b>${thoat(thieu)}</b>. ${hoa ? `Chữ hoa có dấu nằm ở font ${thoat(f.ten)}H, kho chưa có font này.` : 'Các chữ này sẽ không được khắc. Chọn font khác.'}</p>` : '')
    + (d.some((q) => q.tran) ? '<p class="canh">Chữ dài hơn đường. Giảm cao chữ hoặc tăng bán kính.</p>' : '')
    + (doi ? '<p class="canh">Đường nền đã đổi sau khi xếp chữ.</p><button class="nut" id="xeplai">Xếp lại theo đường</button>' : '');
  if (e.innerHTML !== html) e.innerHTML = html;
  const n = document.getElementById('xeplai');
  if (n) n.onclick = () => { const h = dangChon().find((q) => vienDaDoi(q, bv.hinh)), v = h && vienDaDoi(h, bv.hinh); if (h && v) xepTheo(h, v); };
}
export function ganChu(cot: HTMLElement, lamLaiCot: () => void) {
  lamCot = lamLaiCot;
  const bam = (s: string, f: (e: HTMLElement) => void) => cot.querySelectorAll<HTMLElement>(s).forEach((e) => { e.onclick = () => f(e); });
  const o = oNd();
  if (o) {
    o.oninput = () => { const nd = o.value; if (nd.trim()) void suaChu((d) => ({ ...d, nd }), 'nd'); };
    o.onblur = () => { ngatGop(); if (!o.value.trim()) { const h = dangChon()[0]; if (h && laChu(h)) o.value = h.dang.nd; } };
    o.onkeydown = (e) => { if (e.key === 'Escape') { e.stopPropagation(); o.blur(); } };
  }
  bam('#xeptheo', () => { const c = capXep(dangChon()); if (c) xepTheo(c.chu, c.nen); });
  bam('#theoduong', hoiDuong);
  bam('#daxem', () => { if (suaDuoc()) sua(bv.hinh.map((h) => (bv.chon.has(h.id) ? { ...h, xem: undefined } : h))); });
  bam('#dunglai', () => void dungLaiChu());
  bam('#dao', () => void suaChu((d) => (d.xep.kieu === 'duong' ? { ...d, xep: { ...d.xep, dao: !d.xep.dao || undefined, lech: 0 } } : d)));
  bam('[data-canchu]', (e) => void suaChu((d) => ({ ...d, can: e.dataset.canchu as DangChu['can'] }), '', dangChon().every((h) => (h.dang as DangChu).xep.kieu !== 'duong')));
  bam('[data-kieu]', (e) => {
    const q = e.dataset.kieu as 'dam' | 'nghieng', bat = e.getAttribute('aria-pressed') !== 'true';
    void suaChu((d) => { const f = timFont(d.font.id), m = f && kieuGan(f.ho, q === 'dam' ? bat : f.dam, q === 'nghieng' ? bat : f.nghieng); return m ? { ...d, font: { id: m.id, ten: m.ho } } : d; });
  });
  bam('#font', async () => {
    const h = dangChon()[0];
    if (!h || !laChu(h)) return;
    const m = await chonFont(h.dang.font.id, h.dang.nd.trim().split('\n')[0]);
    if (m) await suaChu((d) => ({ ...d, font: { id: m.id, ten: m.ho } }));
    lamLaiCot();
  });
  const x = cot.querySelector<HTMLSelectElement>('#xep'), p = cot.querySelector<HTMLSelectElement>('#phia'), g = cot.querySelector<HTMLInputElement>('#ghichu');
  if (x) x.onchange = () => doiXep(x.value);
  if (p) p.onchange = () => void suaChu((d) => (d.xep.kieu === 'tron' ? { ...d, xep: { ...d.xep, phia: p.value as 'tren' } } : d), '', true);
  if (g) g.onchange = () => { if (suaDuoc()) sua(bv.hinh.map((h) => (bv.chon.has(h.id) && laChu(h) ? { ...h, mau: g.checked ? 'den' : 'xanh', dang: { ...h.dang, ghiChu: g.checked || undefined } } : h))); };
}
