// Ảnh demo gửi khách: tô màu da, hình khắc, lỗ. Trả về SVG, app đổi thành PNG.
import { mauCua, type MauId } from './mau';
import { cach2, ganNhat, giua, laChi, chiaNho, chuoiD, dienTich, khungCua, khungDuong, thanhDuong, trongDaGiac, type DangLo, type Diem, type DuongCon, type Hinh, type Khung } from './hinh-hoc';

export interface KieuAnh { da: string; khac: string; nen: string; /** Tô kín hình khắc kín (chữ luôn tô kín). */ toKin: boolean; /** Ảnh da thật (data URL) phủ lên miếng da thay cho màu phẳng. */ anhDa?: string }
/** Chỗ dành cho hình khắc: chỉ để điền, không cắt, không có trong ảnh. */
export const laCho = (h: Hinh) => !!h.dien && h.dang.loai !== 'chu';
/** Hình chỉ để giữ chỗ, không có trong ảnh demo: chỗ điền, và chữ kho chưa có font. */
export const giuCho = (h: Hinh) => laCho(h) || h.xem === 'font';
/** Không bao giờ xuất đi cắt: hình giữ chỗ, và đường chỉ demo. */
export const khongCat = (h: Hinh) => giuCho(h) || laChi(h);
export const MAU_CHI: MauId = '#f4ead2';
const LO_NHO = 4; // mm²: nhỏ hơn thì coi là lỗ khâu, vẽ màu tối

/** `lop`: miếng da chồng lên miếng khác, như ngăn ví, quai cài, nắp gập. */
export type Vai = 'mieng' | 'lop' | 'lo' | 'cham' | 'net';
export interface PhanLop { vai: Vai; /** Thứ tự của hình bao ngoài gần nhất. */ cha: number }
/** `trong`: khung của phần khắc, đường chỉ, hình tô màu. Lỗ thủng thật thì bên trong không có gì. `anh`: người vẽ tự chọn. */
interface GoiY { trong?: Khung[]; /** Điểm trên đường chỉ, lỗ khâu, nét hở: lỗ thủng thì không có đường nào chạy qua. */ qua?: Diem[]; anh?: (Hinh['anh'])[] }
const namTrong = (a: Khung, b: Khung) => a.x >= b.x - 0.01 && a.y >= b.y - 0.01 && a.x + a.w <= b.x + b.w + 0.01 && a.y + a.h <= b.y + b.h + 0.01;

const SAT = 0.8; // mm: vẽ tay lệch chừng này vẫn coi là chung mép
/** Hai đường có đoạn viền chung đáng kể không: miếng may chồng thì chung mép, lỗ thủng thì không bao giờ. */
function chungMep(a: DuongCon, b: Diem[]): boolean {
  const q = chiaNho(a, 0.5);
  if (cach2(q[0], q[q.length - 1]) > 1e-6) q.push(q[0]);
  const dai = q.reduce((t, d, i) => (i ? t + cach2(q[i - 1], d) : 0), 0), buoc = Math.max(0.5, dai / 200);
  let tong = 0, chung = 0, du = 0;
  for (let i = 1; i < q.length; i++) {
    const l = cach2(q[i - 1], q[i]);
    for (; du < l; du += buoc) { tong++; if (ganNhat(giua(q[i - 1], q[i], du / l), b).d < SAT) chung++; }
    du -= l;
  }
  return chung >= Math.max(3, tong * 0.05);
}

/** Phân vai các đường cắt kín: miếng da, miếng chồng, lỗ thủng, chấm lỗ khâu, hay chỉ là đường kẻ (như Contour lót). */
export function phanLop(ds: DuongCon[], { trong = [], qua = [], anh = [] }: GoiY = {}): PhanLop[] {
  const o = ds.map((p, i) => ({ i, dt: Math.abs(dienTich(p)), k: khungDuong([p])!, q: null as Diem[] | null, vai: 'net' as Vai, cha: -1 })).sort((a, b) => b.dt - a.dt || a.i - b.i);
  const vien = (c: (typeof o)[0]) => { if (!c.q) { c.q = chiaNho(ds[c.i], 0.5); if (cach2(c.q[0], c.q[c.q.length - 1]) > 1e-6) c.q.push(c.q[0]); } return c.q; };
  const cham = o.filter((c) => c.dt < LO_NHO).map((c) => c.k), noi = [...trong, ...cham];
  const coGi = (c: (typeof o)[0]) => noi.some((k) => namTrong(k, c.k) && k.w * k.h < c.k.w * c.k.h * 0.8 && trongDaGiac({ x: k.x + k.w / 2, y: k.y + k.h / 2 }, vien(c)))
    || qua.some((d) => d.x > c.k.x && d.x < c.k.x + c.k.w && d.y > c.k.y && d.y < c.k.y + c.k.h && trongDaGiac(d, vien(c)) && ganNhat(d, vien(c)).d > SAT);
  /** Miếng nhỏ nằm phần lớn trên miếng to nhưng thò ra ngoài mép, như quai cài vẽ quá viền một chút. */
  const deLen = (c: (typeof o)[0], m: (typeof o)[0]) => c.dt < m.dt * 0.5 && c.k.x < m.k.x + m.k.w && m.k.x < c.k.x + c.k.w && c.k.y < m.k.y + m.k.h && m.k.y < c.k.y + c.k.h
    && (() => { const q = vien(c), b = Math.max(1, Math.floor(q.length / 60)), t = q.filter((_, i) => i % b === 0); return t.filter((d) => trongDaGiac(d, vien(m)) || ganNhat(d, vien(m)).d < SAT).length > t.length * 0.6; })();
  const lon: typeof o = [];
  for (const c of o) {
    let cha: (typeof o)[0] | undefined;
    const v = ds[c.i].dau, w = { x: c.k.x + c.k.w / 2, y: c.k.y + c.k.h / 2 }, thu = { x: v.x + (w.x - v.x) * 1e-3, y: v.y + (w.y - v.y) * 1e-3 };
    for (let j = lon.length - 1; j >= 0 && !cha; j--) if (namTrong(c.k, lon[j].k) && trongDaGiac(thu, vien(lon[j]))) cha = lon[j];
    const chon = anh[c.i], de = !cha && c.dt >= LO_NHO ? lon.filter((m) => m.vai !== 'lo' && deLen(c, m)).pop() : undefined;
    cha ??= de;
    c.cha = cha ? cha.i : -1;
    c.vai = chon && cha ? (chon === 'da' ? 'lop' : 'lo') : c.dt < LO_NHO ? 'cham' : !cha ? 'mieng' : cha.vai !== 'lo' && c.dt < cha.dt * 0.5 ? (de || chungMep(ds[c.i], vien(cha)) || coGi(c) ? 'lop' : 'lo') : 'net';
    if (c.vai !== 'cham') lon.push(c);
  }
  const ra: PhanLop[] = [];
  for (const c of o) ra[c.i] = { vai: c.vai, cha: c.cha };
  return ra;
}
export const phanVai = (ds: DuongCon[]): Vai[] => phanLop(ds).map((c) => c.vai);

export const sangToi = (mau: string, k: number) => '#' + [1, 3, 5].map((i) => { const v = parseInt(mau.slice(i, i + 2), 16); return Math.round(k < 0 ? v * (1 + k) : v + (255 - v) * k).toString(16).padStart(2, '0'); }).join('');
export const doSang = (mau: string) => [0.299, 0.587, 0.114].reduce((a, h, i) => a + h * parseInt(mau.slice(1 + 2 * i, 3 + 2 * i), 16), 0) / 255;

const thoatK = (s: string) => s.replace(/[&<>"']/g, (c) => `&#${c.charCodeAt(0)};`);
/** Cạnh dài của ảnh là `canh` điểm ảnh. */
export function svgDemo(tat: Hinh[], kieu: KieuAnh, canh = 2000, khung?: Khung): { svg: string; w: number; h: number } {
  const ds = tat.filter((h) => !h.an && !giuCho(h) && !(h.dang.loai === 'chu' && h.dang.ghiChu)), k = khung ?? khungCua(ds);
  if (!k) throw new Error('Không có hình nào để làm ảnh.');
  const le = Math.max(k.w, k.h) * 0.06, W = k.w + 2 * le, H = k.h + 2 * le, ti = canh / Math.max(W, H), n = Math.max(W, H) / 1000;
  const chuCat = ds.filter((h) => h.mau !== 'xanh' && h.dang.loai !== 'lo' && h.dang.loai !== 'chu').flatMap((h) => thanhDuong(h.dang).map((p) => ({ p, h }))), cat = chuCat.map((c) => c.p);
  const chuKin = chuCat.filter((c) => c.p.kin), kin = chuKin.map((c) => c.p);
  const tron = (h: Hinh) => { const d = thanhDuong(h.dang), q = d[0] && khungDuong(d); return d.length === 1 && Math.abs(q!.w - q!.h) < q!.w * 0.03 && Math.abs(Math.abs(dienTich(d[0])) / (q!.w * q!.h) - Math.PI / 4) < 0.02; };
  // Hình tròn tô màu bỏ qua: ống kính vẽ trong lỗ camera không làm lỗ thành miếng da.
  const trong = ds.filter((h) => h.mau === 'xanh' || h.dang.loai === 'chu' || h.dang.loai === 'lo' || (h.to && !tron(h))).flatMap((h) => khungCua([h]) ?? []);
  const qua = ds.flatMap((h) => h.dang.loai === 'lo' ? h.dang.tim.flatMap((d) => chiaNho(d, 1)) : h.mau === 'xanh' || h.dang.loai === 'chu' ? [] : thanhDuong(h.dang).filter((d) => !d.kin).flatMap((d) => { const q = chiaNho(d, 1); return q.flatMap((a, i) => (i ? [giua(q[i - 1], a, 0.5), a] : [a])); }));
  const lop = phanLop(kin, { trong, qua, anh: chuKin.map((c) => c.h.anh) }), vai = lop.map((c) => c.vai);
  /** Nằm trên miếng chồng nào; -1 là nằm thẳng trên miếng dưới cùng. */
  const tren = (i: number): number => (i < 0 || lop[i].vai === 'lop' ? i : tren(lop[i].cha));
  const theo = (v: Vai, tr = -1) => chuoiD(kin.filter((_, i) => vai[i] === v && tren(i) === tr));
  const lo = chuoiD(ds.filter((h) => h.dang.loai === 'lo' && !laChi(h)).flatMap((h) => thanhDuong(h.dang))), toi = sangToi(kieu.da, doSang(kieu.da) < 0.25 ? 0.3 : doSang(kieu.da) > 0.88 ? -0.8 : -0.35);
  // Có ảnh da thật: chỗ tô xám nhạt coi là da, chỗ tô đen/xám đậm coi là nét khắc. Màu khác giữ nguyên.
  const mauTo = (h: Hinh) => {
    const m = mauCua(h.to!).hex, v = [1, 3, 5].map((i) => parseInt(m.slice(i, i + 2), 16));
    return !kieu.anhDa || Math.max(...v) - Math.min(...v) > 20 ? m : doSang(m) > 0.6 ? 'url(#da)' : kieu.khac;
  };
  const nenDa = kieu.anhDa ? 'url(#da)' : kieu.da;
  // Hình tô màu riêng: miếng da vẽ trước lỗ thủng để lỗ vẫn hở; tô cho chính lỗ thì vẽ sau.
  const rieng = (sau: boolean, tr = -1) => ds.filter((h) => h.to).map((h) => {
    const cua = chuKin.flatMap((c, i) => (c.h === h && (sau || tren(i) === tr) ? [{ p: c.p, v: vai[i] }] : [])), laLo = cua.length > 0 && cua.every((c) => c.v === 'lo' || c.v === 'cham');
    return cua.length && laLo === sau ? `<path d="${chuoiD(cua.map((c) => c.p))}" fill="${mauTo(h)}" fill-rule="evenodd" stroke="${toi}" stroke-width="${1.2 * n}"/>` : '';
  }).join('');
  const chi = ds.filter(laChi).map((h) => { const d = chuoiD(thanhDuong(h.dang)), r = (h.dang as DangLo).dia; return `<path d="${d}" fill="#000" fill-opacity=".3" transform="translate(${r * 0.2} ${r * 0.3})"/><path d="${d}" fill="${mauCua(h.to ?? MAU_CHI).hex}" stroke="#000" stroke-opacity=".35" stroke-width="${r * 0.12}"/>`; }).join('');
  const khac = ds.filter((h) => (h.mau === 'xanh' && !laChi(h)) || h.dang.loai === 'chu').map((h) => {
    const d = thanhDuong(h.dang), dac = h.dang.loai === 'chu' || kieu.toKin || !!h.to, mk = h.to && mauTo(h) !== 'url(#da)' ? mauTo(h) : kieu.khac, a = chuoiD(d.filter((p) => p.kin && dac)), b = chuoiD(d.filter((p) => !p.kin || !dac));
    const sang = kieu.anhDa && a ? `<path d="${a}" fill="#ffffff" fill-opacity=".22" fill-rule="evenodd" transform="translate(${n} ${n})"/>` : '';
    return `<g data-k="${thoatK(h.nhom ?? h.id)}">` + sang + (a && `<path d="${a}" fill="${mk}" fill-rule="evenodd"/>`) + (b && `<path d="${b}" fill="none" stroke="${mk}" stroke-width="${1.6 * n}"/>`) + '</g>';
  }).join('');
  const p = (d: string, t: string) => (d ? `<path d="${d}" ${t}/>` : '');
  // Từng miếng một đường riêng: gộp chung thì chỗ chồng nhau ngược chiều bị rỗng.
  const miengDa = `fill="${nenDa}" stroke="${toi}" stroke-width="${2 * n}"`, ke = `fill="none" stroke="${toi}" stroke-width="${1.2 * n}"`;
  const sau = (i: number): number => (i < 0 ? 0 : 1 + sau(lop[i].cha)), chong = kin.flatMap((_, i) => (vai[i] === 'lop' ? [i] : [])).sort((a, b) => sau(a) - sau(b) || a - b);
  const w = Math.round(W * ti), h = Math.round(H * ti);
  return { w, h, svg: `<svg xmlns="http://www.w3.org/2000/svg" width="${w}" height="${h}" viewBox="${k.x - le} ${k.y - le} ${W} ${H}"><rect x="${k.x - le}" y="${k.y - le}" width="${W}" height="${H}" fill="${kieu.nen}"/>`
    + (kieu.anhDa ? `<defs><pattern id="da" patternUnits="userSpaceOnUse" x="${k.x}" y="${k.y}" width="${k.w}" height="${k.h}"><image href="${kieu.anhDa}" width="${k.w}" height="${k.h}" preserveAspectRatio="xMidYMid slice"/></pattern></defs>` : '')
    + kin.map((c, i) => (vai[i] === 'mieng' ? p(chuoiD([c]), miengDa) : '')).join('') + p(theo('net'), ke) + rieng(false) + p(theo('lo'), `fill="${kieu.nen}" stroke="${toi}" stroke-width="${2 * n}"`)
    // Miếng chồng vẽ theo đúng thứ tự lớp, mỗi miếng kèm đường kẻ và lỗ của nó. Nhìn qua lỗ thấy lớp da bên dưới, tối hơn.
    + chong.map((i) => p(chuoiD([kin[i]]), miengDa) + p(theo('net', i), ke) + rieng(false, i) + p(theo('lo', i), miengDa) + p(theo('lo', i), 'fill="#000000" fill-opacity=".3"')).join('')
    + p(chuoiD(kin.filter((_, i) => vai[i] === 'cham')) + lo, `fill="${toi}"`) + rieng(true) + chi + p(chuoiD(cat.filter((q) => !q.kin)), `fill="none" stroke="${toi}" stroke-width="${1.5 * n}"`) + khac + '</svg>' };
}
