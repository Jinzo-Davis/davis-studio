// Vùng vẽ: thước, lưới, phóng to, bắt điểm. Từng công cụ nằm trong cong-cu/.
import { muiChi, cach2, ganNhat, khungCua, khungDang, netGay, nho, tamLo, thanhDuong, trongDaGiac, type Dang, type Diem, type DuongCon, type Hinh, type Khung } from '../../loi/hinh-hoc';
import { dichLop, theoLop } from '../../loi/ds-anh';
import { batNet } from '../../loi/bat-net';
import { khongCat } from '../../loi/anh-demo';
import { tachVat, vatAnh, type Vat } from './anh-vat';
import { bv, cungNhom, duongHo, hinhDemo, lam, sua, tatCa } from './ban-ve';
import type { AnhNen } from './kho-anh';
import { $, bao, docSo, hoiForm, soVn, veHinh } from './chung';
import { khungAnh, lopAnh, trungAnhs } from './anh-nen';

export interface CongCu {
  /** Nhấn chuột. Trả false nếu không bắt đầu kéo. */
  xuong(p: Diem, ev: PointerEvent, bam: Element): void;
  keo?(p: Diem, ev: PointerEvent): void;
  tha?(ev: PointerEvent): void;
  /** Trả true nếu nhấn ở đây là của công cụ, không phải của đường gióng nằm dưới. */
  giu?(p: Diem): boolean;
  /** Nhấp chuột phải (hoặc phím +) khi đang kéo. */
  nhan?(): void;
  /** Di chuột khi không nhấn. */
  di?(p: Diem, ev: PointerEvent): void;
  dup?(p: Diem): void;
  /** Trả true nếu đã dùng phím. */
  phim?(phim: string, ev: KeyboardEvent): boolean;
  /** Phần vẽ thêm, toạ độ màn hình. */
  lop?(): string;
  bo?(): void;
  contro?: string;
}
export type TenCongCu = 'chon' | 'nut' | 'but' | 'cn' | 'tron' | 'dagiac' | 'chu' | 'do';
export const congCu = {} as Record<TenCongCu, CongCu>;
export const ve = { congCu: 'chon' as TenCongCu, luoi: true, bat: true, canh: 6 };
export const THUOC = 28;
export const nhin = { k: 4, gx: 60, gy: 60 };
/** Hình đang kéo dở và phần xem trước, chưa ghi vào lịch sử. */
export const tam = { hinh: null as Hinh[] | null, /** Khi kéo bằng công cụ Chọn: mọi đối tượng gồm cả ảnh. */ vat: null as Vat[] | null, anh: null as AnhNen[] | null, xem: null as DuongCon[] | null };
export const boTam = () => { tam.hinh = tam.vat = tam.anh = null; };
export const datTam = (ds: Vat[]) => { tam.vat = ds; Object.assign(tam, tachVat(ds)); veKhung(); };
/** Đang gõ chữ trên bản vẽ: trả về phần xử lý chuột nếu bấm vào chữ đang gõ. */
/** Đang chờ bấm vào một hình để làm tiếp một việc, như chọn đường cho chữ chạy theo. */
export const chonMot = { f: null as ((h: Hinh | undefined) => void) | null, nhac: '' };
export const goTay = { cho: null as ((p: Diem) => CongCu | null) | null };
let phimCach = false, dau: { p: Diem; ten: string; them?: Diem } | null = null;

const el = () => $<HTMLElement>('#khung');
export const px = (p: Diem): Diem => ({ x: p.x * nhin.k + nhin.gx, y: p.y * nhin.k + nhin.gy });
export const mm = (q: Diem): Diem => ({ x: (q.x - nhin.gx) / nhin.k, y: (q.y - nhin.gy) / nhin.k });
/** Đường gióng đang kéo hoặc đang chọn; `i` là -1 khi vừa kéo ra từ thước. */
interface KeoGiong { truc: 'd' | 'n'; i: number; v: number | null }
let keoGiong: KeoGiong | null = null, giongChon: { truc: 'd' | 'n'; i: number } | null = null;
export const tron1 = (n: number) => Math.round(n * 10) / 10;

/** Đối tượng trên cùng ở chỗ bấm. Ảnh che các hình nằm dưới nó. `bo`: các đối tượng bỏ qua. */
export function trungVat(p: Diem, bo?: Set<string>): Vat | undefined {
  const a = trungAnhs(p).find((q) => !bo?.has(q.id));
  return a ? trung(p, new Set([...(bo ?? []), ...bv.hinh.slice(0, a.lop ?? 0).map((h) => h.id)])) ?? vatAnh(a) : trung(p, bo);
}
const khungHet = (): Khung | null => { const a = khungCua(bv.hinh.filter((h) => !h.an)), b = khungAnh(); if (!a || !b) return a ?? b; const x = Math.min(a.x, b.x), y = Math.min(a.y, b.y); return { x, y, w: Math.max(a.x + a.w, b.x + b.w) - x, h: Math.max(a.y + a.h, b.y + b.h) - y }; };
export function vuaKhung(khung: Khung | null = khungHet()) {
  const b = khung ?? { x: 0, y: 0, w: 200, h: 150 }, W = el().clientWidth - THUOC, H = el().clientHeight - THUOC;
  if (W < 50 || H < 50) return;
  nhin.k = Math.min(60, Math.max(0.05, Math.min(W / Math.max(b.w, 1), H / Math.max(b.h, 1)) * 0.85));
  nhin.gx = THUOC + W / 2 - (b.x + b.w / 2) * nhin.k;
  nhin.gy = THUOC + H / 2 - (b.y + b.h / 2) * nhin.k;
  veKhung();
}
export function phong(ti: number, x = el().clientWidth / 2, y = el().clientHeight / 2) {
  const moi = Math.min(400, Math.max(0.05, nhin.k * ti));
  nhin.gx = x - ((x - nhin.gx) * moi) / nhin.k;
  nhin.gy = y - ((y - nhin.gy) * moi) / nhin.k;
  nhin.k = moi;
  veKhung();
}

// ---- Bắt điểm
const diemBat = nho((d: Dang): { p: Diem; ten: string }[] => {
  const k = khungDang(d), ra = [{ p: { x: k.x + k.w / 2, y: k.y + k.h / 2 }, ten: 'Tâm' }];
  if (d.loai === 'lo') return ra;
  // Chữ có rất nhiều điểm nút: chỉ bắt vào khung.
  if (d.loai === 'chu') return [...ra, ...[0, 0.5, 1].flatMap((u) => [0, 0.5, 1].filter((v) => u !== 0.5 || v !== 0.5).map((v) => ({ p: { x: k.x + k.w * u, y: k.y + k.h * v }, ten: 'Mép chữ' })))];
  for (const q of thanhDuong(d)) {
    let c = q.dau;
    ra.push({ p: c, ten: 'Điểm nút' });
    for (const s of q.doan) {
      if (s.loai === 'L') ra.push({ p: { x: (c.x + s.d.x) / 2, y: (c.y + s.d.y) / 2 }, ten: 'Trung điểm' });
      ra.push({ p: s.d, ten: 'Điểm nút' });
      c = s.d;
    }
  }
  return ra;
});
const hien = (h: Hinh) => !h.an;
/** Đưa điểm về chỗ bắt gần nhất; không có thì làm tròn 0,1 mm. */
export function batDiem(p: Diem, bo: (h: Hinh) => boolean = () => false, them: Diem[] = []): Diem {
  dau = null;
  const tuDo = { x: tron1(p.x), y: tron1(p.y) };
  if (!ve.bat) return tuDo;
  let gan = 9 / nhin.k;
  const thu = (q: Diem, ten: string) => { const d = cach2(p, q); if (d < gan) { gan = d; dau = { p: q, ten }; } };
  them.forEach((q) => thu(q, 'Điểm nút'));
  const ds = tatCa().filter((h) => hien(h) && !bo(h));
  for (const h of ds) for (const q of diemBat(h.dang)) thu(q.p, q.ten);
  if (dau) return (dau as { p: Diem }).p;
  gan = 6 / nhin.k;
  for (const h of ds) {
    const k = khungDang(h.dang);
    if (h.dang.loai === 'lo' || h.dang.loai === 'chu' || p.x < k.x - gan || p.y < k.y - gan || p.x > k.x + k.w + gan || p.y > k.y + k.h + gan) continue;
    for (const q of netGay(h.dang)) thu(ganNhat(p, q.diem).diem, 'Trên nét');
  }
  if (dau) return (dau as { p: Diem }).p;
  if (!keoGiong) {
    const v = (k: 'd' | 'n', t: number) => bv.giong[k].reduce<number | null>((a, g) => (Math.abs(g - t) < gan && (a === null || Math.abs(g - t) < Math.abs(a - t)) ? g : a), null);
    const x = v('d', p.x), y = v('n', p.y);
    if (x !== null || y !== null) { const q = { x: x ?? tuDo.x, y: y ?? tuDo.y }; dau = { p: q, ten: 'Đường gióng' }; return q; }
  }
  if (ve.luoi) thu({ x: Math.round(p.x / 10) * 10, y: Math.round(p.y / 10) * 10 }, 'Lưới');
  return dau ? (dau as { p: Diem }).p : tuDo;
}
/** Điểm mốc của khối đang dời. `diem`: bắt vào điểm khác. `net`: bắt vào nét. */
export interface Moc { diem: Diem[]; net: Diem[]; toanLo: boolean }
const LO_TO = 6; // mm: hình tròn tới cỡ này coi là lỗ, chỉ tính tâm
export function mocKhoi(ds: Hinh[], b: Khung, tay: Diem): Moc {
  const laLo = ({ dang: d }: Hinh) => d.loai === 'lo' || (d.loai === 'tron' && Math.max(d.w, d.h) <= LO_TO), toanLo = ds.every(laLo);
  const tat = ds.flatMap(({ dang: d }) => (d.loai === 'lo' ? (d.chi !== undefined ? muiChi(d) : tamLo(d)).tam : d.loai === 'tron' && Math.max(d.w, d.h) <= LO_TO ? [{ x: d.x + d.w / 2, y: d.y + d.h / 2 }] : diemBat(d).map((q) => q.p))).sort((p, q) => cach2(p, tay) - cach2(q, tay));
  const buoc = Math.max(1, Math.floor(tat.length / 40)), khung = [0, 0.5, 1].flatMap((u) => [0, 0.5, 1].map((v) => ({ x: b.x + b.w * u, y: b.y + b.h * v })));
  return { toanLo, net: tat.filter((_, i) => i < 20 || i % buoc === 0), diem: [...tat.slice(0, 1), ...(toanLo ? [khung[4]] : khung)] };
}
/** Khi dời cả khối: thử bắt các điểm mốc, trả về độ dời. */
export function batKhoi(b: Khung, dx: number, dy: number, bo: (h: Hinh) => boolean, { diem: moc, net, toanLo }: Moc): Diem {
  dau = null;
  const tuDo = { x: tron1(b.x + dx) - b.x, y: tron1(b.y + dy) - b.y };
  if (!ve.bat) return tuDo;
  const xa = 8 / nhin.k, trongTam = (h: Hinh) => { const k = khungDang(h.dang); return k.x < b.x + b.w + dx + xa && k.x + k.w > b.x + dx - xa && k.y < b.y + b.h + dy + xa && k.y + k.h > b.y + dy - xa; };
  const dich = tatCa().filter((h) => hien(h) && !bo(h) && h.dang.loai !== 'lo' && h.dang.loai !== 'chu' && !(h.dang.loai === 'tron' && Math.max(h.dang.w, h.dang.h) <= LO_TO) && trongTam(h)).flatMap((h) => netGay(h.dang));
  const n = batNet(net.map((m) => ({ x: m.x + dx, y: m.y + dy })), dich, xa);
  const theoNet = () => {
    dau = { p: n!.cho[0], ten: toanLo ? 'Tâm lỗ trên nét' : 'Trên nét', them: n!.cho[1] };
    // Mới khớp một nét ngang hoặc dọc: chiều còn lại vẫn làm tròn 0,1 mm.
    return { x: n!.cho.length < 2 && Math.abs(n!.n.x) < 1e-9 ? tuDo.x : dx + n!.x, y: n!.cho.length < 2 && Math.abs(n!.n.y) < 1e-9 ? tuDo.y : dy + n!.y };
  };
  // Khối lỗ khớp được cả hai cạnh thì ưu tiên hơn bắt vào một điểm lẻ.
  if (toanLo && n && n.cho.length > 1) return theoNet();
  let gan = 8 / nhin.k, ra = tuDo;
  const thu = (q: Diem, ten: string) => { for (const m of moc) { const d = Math.max(Math.abs(m.x + dx - q.x), Math.abs(m.y + dy - q.y)); if (d < gan) { gan = d; dau = { p: q, ten }; ra = { x: q.x - m.x, y: q.y - m.y }; } } };
  for (const h of tatCa()) if (hien(h) && !bo(h)) for (const q of diemBat(h.dang)) thu(q.p, q.ten);
  if (dau) return ra;
  if (n) return theoNet();
  // Đường gióng: mép hoặc giữa khung, ngang và dọc tính riêng.
  for (const [k, g, d, o, w] of [['x', 'd', dx, b.x, b.w], ['y', 'n', dy, b.y, b.h]] as const) {
    let gan = 6 / nhin.k;
    for (const t of bv.giong[g]) for (const u of [0, 0.5, 1]) { const m = o + w * u, l = Math.abs(m + d - t); if (l < gan) { gan = l; ra = { ...ra, [k]: t - m }; dau = { p: { x: b.x + ra.x + (k === 'x' ? b.w * u : b.w / 2), y: b.y + ra.y + (k === 'y' ? b.h * u : b.h / 2) }, ten: 'Đường gióng' }; } }
  }
  return ra;
}
export const boBat = () => { dau = null; };

/** Hình ở chỗ bấm. Hai nét sát nhau thì lấy lớp trên; hình đã tô thì che các hình bên dưới. `bo`: các hình bỏ qua. */
export function trung(p: Diem, bo?: Set<string>): Hinh | undefined {
  const d = 6 / nhin.k, dc = 14 / nhin.k;
  let gan: Hinh | undefined, kc = d, trong: Hinh | undefined, dt = Infinity;
  for (let i = bv.hinh.length - 1; i >= 0; i--) {
    const h = bv.hinh[i], k = khungDang(h.dang);
    if (h.an || h.khoa || bo?.has(h.id) || p.x < k.x - d || p.y < k.y - d || p.x > k.x + k.w + d || p.y > k.y + k.h + d) continue;
    const net = netGay(h.dang), lo = h.dang.loai === 'lo' ? h.dang.dia / 2 : 0;
    let nho = Infinity;
    // Dãy lỗ, đường chỉ có bề rộng: nằm dưới một nét vừa bấm trúng thì không được giành với nét đó.
    const nhuong = lo > 0 && gan && kc <= 4 / nhin.k;
    for (const q of net) { const x = Math.max(0, ganNhat(p, q.diem).d - lo); nho = Math.min(nho, x); if (!nhuong && x < kc - (gan && gan !== h ? 1.5 / nhin.k : 0)) { kc = x; gan = h; } }
    const phu = !lo && net.filter((q) => q.kin && trongDaGiac(p, q.diem)).length % 2 === 1;
    // Chữ: bấm vào khe giữa các nét cũng trúng.
    if (h.dang.loai === 'chu' && nho < dc && k.w * k.h < dt) { trong = h; dt = k.w * k.h; }
    else if (phu && k.w * k.h < dt) { trong = h; dt = k.w * k.h; }
    if (phu && h.to && !khongCat(h)) break;
  }
  return gan ?? trong;
}

/** Giữ Alt và bấm: mỗi lần bấm chọn hình kế tiếp nằm bên dưới, hết thì quay lại hình trên cùng. */
export function trungDuoi(p: Diem): Vat | undefined {
  const ds: Vat[] = [], bo = new Set<string>();
  for (let h = trungVat(p, bo); h && ds.length < 60; h = trungVat(p, bo)) { ds.push(h); for (const q of cungNhom(h)) bo.add(q.id); }
  const i = ds.reduce((a, h, j) => (bv.chon.has(h.id) ? j : a), -1);
  return ds[(i < 0 ? 1 : i + 1) % (ds.length || 1)] ?? ds[0];
}

// ---- Vẽ
export const nhanMm = (x: number, y: number, chu: string, mau = '#1a5fd0') =>
  `<text x="${x}" y="${y}" text-anchor="middle" font-size="14" font-weight="600" fill="${mau}" stroke="#fff" stroke-width="4" paint-order="stroke">${chu}</text>`;
export function veKhung() {
  const e = el();
  if (!e) return;
  const W = e.clientWidth, H = e.clientHeight, { k, gx, gy } = nhin;
  const het = tam.hinh ?? bv.hinh, ds = het.filter(hien);
  const buoc = [1, 2, 5, 10, 20, 50, 100, 200, 500].find((n) => n * k >= 7) ?? 1000;
  const nhan = [1, 2, 5, 10, 20, 50, 100, 200, 500, 1000].find((n) => n >= buoc && n * k >= 55) ?? 2000;
  let vach = '', so = '', luoi = '';
  for (let i = Math.ceil((THUOC - gx) / k / buoc) * buoc; i * k + gx < W; i += buoc) {
    const x = i * k + gx, to = i % nhan === 0;
    vach += `M${x} ${THUOC}v${to ? -10 : -5}`;
    if (to) so += `<text x="${x + 3}" y="12">${i}</text>`;
  }
  for (let i = Math.ceil((THUOC - gy) / k / buoc) * buoc; i * k + gy < H; i += buoc) {
    const y = i * k + gy, to = i % nhan === 0;
    vach += `M${THUOC} ${y}h${to ? -10 : -5}`;
    if (to) so += `<text transform="translate(12 ${y - 3}) rotate(-90)">${i}</text>`;
  }
  if (ve.luoi && k >= 0.6) {
    for (let x = Math.ceil(-gx / k / 10) * 10; x * k + gx < W; x += 10) luoi += `M${x * k + gx} 0V${H}`;
    for (let y = Math.ceil(-gy / k / 10) * 10; y * k + gy < H; y += 10) luoi += `M0 ${y * k + gy}H${W}`;
  }
  const ho = tam.hinh ? '' : duongHo().filter((o) => o.mm > 0).map((o) => {
    const a = px(o.p.dau), b = px(o.p.doan[o.p.doan.length - 1].d), r = Math.max(9, cach2(a, b) / 2 + 6), x = (a.x + b.x) / 2, y = (a.y + b.y) / 2;
    return r > 60 ? [a, b].map((q) => `<circle cx="${q.x}" cy="${q.y}" r="9" fill="none" stroke="#c2410c" stroke-width="2"/>`).join('') + nhanMm(x, y, `Hở ${soVn(o.mm)} mm`, '#a93a0a')
      : `<circle cx="${x}" cy="${y}" r="${r}" fill="none" stroke="#c2410c" stroke-width="2"/>` + nhanMm(x, y - r - 6, `Hở ${soVn(o.mm)} mm`, '#a93a0a');
  }).join('');
  const xem = tam.xem ? veHinh({ id: '', ten: '', mau: 'do', dang: { loai: 'duong', duong: tam.xem } }, '#1a5fd0') : '';
  const cuaKhach = tam.hinh ? null : hinhDemo(), kd = cuaKhach?.size ? khungCua(ds.filter((h) => !h.an && cuaKhach.has(h.id))) : null;
  let vungDemo = '';
  if (kd) { const a = px(kd), w = kd.w * k + 16, h = kd.h * k + 16; vungDemo = `<g data-vungdemo pointer-events="none"><rect x="${a.x - 8}" y="${a.y - 8}" width="${w}" height="${h}" rx="6" fill="none" stroke="#8a6d1f" stroke-width="1.5" stroke-dasharray="3 5"/><text x="${a.x - 6}" y="${a.y - 14}" font-size="13" font-weight="600" fill="#6f5614" stroke="#fff" stroke-width="4" paint-order="stroke">Demo, khách thấy phần này</text></g>`; }
  let bat = '';
  if (dau) { const q = px(dau.p); bat = `<path d="M${q.x - 6} ${q.y - 6}l12 12m0 -12l-12 12" stroke="#c2410c" stroke-width="1.8"/><text x="${q.x + 11}" y="${q.y - 9}" font-size="12" fill="#a93a0a" stroke="#fff" stroke-width="3" paint-order="stroke">${dau.ten}</text>`; if (dau.them) { const z = px(dau.them); bat += `<path d="M${z.x - 6} ${z.y - 6}l12 12m0 -12l-12 12" stroke="#c2410c" stroke-width="1.8"/>`; } }
  const g = (truc: 'd' | 'n') => bv.giong[truc].map((v, i) => (keoGiong?.truc === truc && keoGiong.i === i ? keoGiong.v : v)).concat(keoGiong?.truc === truc && keoGiong.i < 0 ? [keoGiong.v] : [])
    .map((v, i) => { if (v === null) return ''; const t = v * k + (truc === 'd' ? gx : gy), c = giongChon?.truc === truc && giongChon.i === i; return `<path d="${truc === 'd' ? `M${t} 0V${H}` : `M0 ${t}H${W}`}" stroke="${c ? '#c2410c' : '#0e8a9a'}" stroke-dasharray="7 4" stroke-width="${c ? 2 : 1.2}"/>`; }).join('');
  const giong = g('d') + g('n'), kg = keoGiong?.v != null ? (keoGiong.truc === 'd' ? nhanMm(keoGiong.v * k + gx, THUOC + 22, `X ${soVn(keoGiong.v)} mm`, '#0b6d7a') : nhanMm(THUOC + 60, keoGiong.v * k + gy - 8, `Y ${soVn(keoGiong.v)} mm`, '#0b6d7a')) : '';
  e.style.cursor = phimCach ? 'grab' : congCu[ve.congCu].contro ?? 'crosshair';
  const veLuoi = `<path d="${luoi}" stroke="#e8e9ea"/>`, anh = theoLop(tam.anh ?? dichLop(bv.anh, bv.hinh, het)).filter((a) => !a.an), coAnh = anh.length > 0;
  // Lưới dưới cùng, rồi ảnh và hình xen nhau theo lớp. Hình trên ảnh cao nhất nằm chung với các nét phụ.
  const nhom = (tu: number, den?: number) => `<g transform="translate(${gx} ${gy}) scale(${k})">${het.slice(tu, den).filter(hien).map((h) => veHinh(h)).join('')}`, muc = anh.map((a) => a.lop ?? 0);
  e.innerHTML = `<svg role="img" aria-label="Vùng vẽ, ${ds.length} hình">${coAnh ? '' : veLuoi}`
    + `${nhom(muc[muc.length - 1] ?? 0)}${xem}</g>${giong}${vungDemo}${ho}${congCu[ve.congCu].lop?.() ?? ''}${bat}${kg}`
    + `<path d="M0 0H${W}V${THUOC}H${THUOC}V${H}H0z" fill="#f6f6f5"/><path d="M0 ${THUOC}H${W}M${THUOC} 0V${H}${vach}" stroke="#7b838a" fill="none"/><g font-size="11" fill="#4d545a">${so}</g></svg>`;
  e.prepend(lopAnh(anh, muc.map((n, i) => { const tu = i ? muc[i - 1] : 0; return n > tu && het.length > tu ? `<svg aria-hidden="true">${nhom(tu, n)}</g></svg>` : ''; })));
  if (coAnh) e.insertAdjacentHTML('afterbegin', `<svg aria-hidden="true">${veLuoi}</svg>`);
}

const ganGiong = (p: Diem): { truc: 'd' | 'n'; i: number } | null => {
  let ra: { truc: 'd' | 'n'; i: number } | null = null, d = 5 / nhin.k;
  for (const truc of ['d', 'n'] as const) bv.giong[truc].forEach((v, i) => { const l = Math.abs(v - (truc === 'd' ? p.x : p.y)); if (l < d) { d = l; ra = { truc, i }; } });
  return ra;
};
const datGiong = (truc: 'd' | 'n', i: number, v: number | null) => {
  const ds = [...bv.giong[truc]];
  if (i < 0) { if (v !== null) ds.push(v); } else if (v === null) ds.splice(i, 1); else ds[i] = v;
  giongChon = v === null ? null : { truc, i: i < 0 ? ds.length - 1 : i };
  sua(bv.hinh, { ...bv.giong, [truc]: ds });
};
/** Xóa đường gióng đang chọn. Trả false nếu không có đường nào đang chọn. */
export function xoaGiong(): boolean {
  const g = giongChon;
  if (!g || bv.chon.size || bv.giong[g.truc][g.i] === undefined) return false;
  datGiong(g.truc, g.i, null);
  return true;
}
async function hoiGiong(g: { truc: 'd' | 'n'; i: number }) {
  const ten = g.truc === 'd' ? 'dọc' : 'ngang';
  const c = await hoiForm(`Đường gióng ${ten}`, `<label class="o">${g.truc === 'd' ? 'X' : 'Y'} (mm)<input type="text" inputmode="decimal" id="vgiong" value="${soVn(bv.giong[g.truc][g.i])}"></label>`, ['Đặt', 'Xóa đường này', 'Xóa tất cả']);
  if (c === 0) { const v = docSo($<HTMLInputElement>('#vgiong').value); if (Math.abs(v) <= 5000) datGiong(g.truc, g.i, v); else bao('Số nhập chưa đúng.'); }
  if (c === 1) datGiong(g.truc, g.i, null);
  if (c === 2) { giongChon = null; sua(bv.hinh, { d: [], n: [] }); }
}

export function ganKhung() {
  const e = el();
  const cho = (ev: MouseEvent) => { const r = e.getBoundingClientRect(); return { x: ev.clientX - r.left, y: ev.clientY - r.top }; };
  let keo: CongCu | 'trang' | 'giong' | null = null, cu = { x: 0, y: 0 };
  // Gộp các lần di chuột trong một khung hình cho mượt.
  let cho1: (() => void) | null = null, hen = 0;
  const gop = (f: () => void) => { cho1 = f; hen ||= requestAnimationFrame(xa); };
  const xa = () => { if (hen) cancelAnimationFrame(hen); hen = 0; const f = cho1; cho1 = null; f?.(); };

  // Vẽ lại giữa hai lần bấm làm trình duyệt không báo bấm đúp, nên phải tự nhận.
  let bamCu = { t: -1e9, x: 0, y: 0 }, dup = false;
  const gan = (q: Diem) => Math.hypot(q.x - bamCu.x, q.y - bamCu.y) < 5;
  e.onpointerdown = (ev) => {
    if (keo || ev.button > 1) return;
    xa();
    const q = cho(ev), go = ev.button === 0 && !phimCach && q.x > THUOC && q.y > THUOC ? goTay.cho?.(mm(q)) ?? null : null;
    if (ev.button !== 1 && !go) (document.activeElement as HTMLElement | null)?.blur?.();
    e.setPointerCapture(ev.pointerId);
    if (ev.button === 1 || phimCach) { ev.preventDefault(); keo = 'trang'; cu = { x: q.x - nhin.gx, y: q.y - nhin.gy }; return; }
    dup = !ev.altKey && ev.timeStamp - bamCu.t < 400 && gan(q);
    bamCu = { t: dup || ev.altKey ? -1e9 : ev.timeStamp, ...q };
    if (go) { keo = go; go.xuong(mm(q), ev, ev.target as Element); return; }
    const thuoc = q.x < THUOC || q.y < THUOC, g = thuoc || ve.congCu !== 'chon' || (ev.target as Element).hasAttribute('data-num') || congCu.chon.giu?.(mm(q)) || trung(mm(q)) ? null : ganGiong(mm(q));
    giongChon = g;
    if (thuoc && q.x < THUOC && q.y < THUOC) return;
    if (thuoc || g) {
      if (g && dup) { dup = false; return void hoiGiong(g); }
      keo = 'giong';
      keoGiong = g ? { ...g, v: bv.giong[g.truc][g.i] } : { truc: q.x < THUOC ? 'd' : 'n', i: -1, v: null };
      if (g) bv.chon.clear();
      veKhung();
      return;
    }
    keo = congCu[ve.congCu];
    keo.xuong(mm(q), ev, ev.target as Element);
  };
  e.onmousedown = (ev) => { if (goTay.cho) ev.preventDefault(); }; // giữ ô gõ chữ không mất tiêu điểm
  e.oncontextmenu = (ev) => ev.preventDefault();
  e.onpointermove = (ev) => {
    const q = cho(ev);
    // Đang giữ chuột trái thì nút khác bấm thêm chỉ báo qua sự kiện di chuột.
    if (keo && keo !== 'trang' && keo !== 'giong') {
      if (ev.button === 2 && ev.buttons & 2) { xa(); keo.nhan?.(); return; }
      if (ev.button === 0 && !(ev.buttons & 1)) { e.onpointerup!(ev); return; }
    }
    gop(() => {
      if (keo === 'trang') { nhin.gx = q.x - cu.x; nhin.gy = q.y - cu.y; veKhung(); }
      else if (keo === 'giong') {
        const g = keoGiong!, s = g.truc === 'd' ? 'x' : 'y';
        if (g.i >= 0 && gan(q)) return;
        g.v = q[s] < THUOC ? null : batDiem(mm(q))[s];
        veKhung();
      } else if (keo) keo.keo?.(mm(q), ev);
      else congCu[ve.congCu].di?.(mm(q), ev);
    });
  };
  e.onpointerup = (ev) => { xa(); const t = keo; keo = null; dau = null; if (t === 'giong') { const g = keoGiong!; keoGiong = null; if (g.i < 0 ? g.v !== null : g.v !== bv.giong[g.truc][g.i]) datGiong(g.truc, g.i, g.v); else lam(); return; } if (!t || t === 'trang') return; t.tha?.(ev); const q = cho(ev); if (dup && gan(q)) t.dup?.(mm(q)); };
  e.onpointercancel = () => { cho1 = null; const t = keo; keo = null; dau = null; keoGiong = null; boTam(); if (t && t !== 'trang' && t !== 'giong') t.bo?.(); veKhung(); };
  e.addEventListener('wheel', (ev) => {
    ev.preventDefault();
    const q = cho(ev), dv = ev.deltaMode ? 33 : 1;
    if (ev.shiftKey) { nhin.gx -= (ev.deltaX || ev.deltaY) * dv; veKhung(); } else phong(Math.exp(-ev.deltaY * dv * (ev.ctrlKey ? 0.01 : 0.0015)), q.x, q.y);
  }, { passive: false });
  new ResizeObserver(() => { if (e.isConnected) veKhung(); }).observe(e);
}
export const datPhimCach = (b: boolean) => { if (phimCach !== b) { phimCach = b; veKhung(); } };
