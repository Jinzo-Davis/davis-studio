// Ảnh demo gửi khách: tô màu da, hình khắc, lỗ. Trả về SVG, app đổi thành PNG.
import { mauCua, type MauId } from './mau';
import { laChi, chiaNho, chuoiD, dienTich, khungCua, khungDuong, thanhDuong, trongDaGiac, type DangLo, type Diem, type DuongCon, type Hinh, type Khung } from './hinh-hoc';

export interface KieuAnh { da: string; khac: string; nen: string; /** Tô kín hình khắc kín (chữ luôn tô kín). */ toKin: boolean; /** Ảnh da thật (data URL) phủ lên miếng da thay cho màu phẳng. */ anhDa?: string }
/** Chỗ dành cho hình khắc: chỉ để điền, không cắt, không có trong ảnh. */
export const laCho = (h: Hinh) => !!h.dien && h.dang.loai !== 'chu';
/** Hình chỉ để giữ chỗ, không có trong ảnh demo: chỗ điền, và chữ kho chưa có font. */
export const giuCho = (h: Hinh) => laCho(h) || h.xem === 'font';
/** Không bao giờ xuất đi cắt: hình giữ chỗ, và đường chỉ demo. */
export const khongCat = (h: Hinh) => giuCho(h) || laChi(h);
export const MAU_CHI: MauId = '#f4ead2';
const LO_NHO = 4; // mm²: nhỏ hơn thì coi là lỗ khâu, vẽ màu tối

export type Vai = 'mieng' | 'lo' | 'cham' | 'net';
/** Phân vai các đường cắt kín: miếng da, lỗ thủng, chấm lỗ khâu, hay chỉ là đường kẻ (như Contour lót). */
export function phanVai(ds: DuongCon[]): Vai[] {
  const o = ds.map((p, i) => ({ i, dt: Math.abs(dienTich(p)), k: khungDuong([p])!, q: null as Diem[] | null, vai: 'net' as Vai })).sort((a, b) => b.dt - a.dt || a.i - b.i);
  const trong = (a: Khung, b: Khung) => a.x >= b.x - 0.01 && a.y >= b.y - 0.01 && a.x + a.w <= b.x + b.w + 0.01 && a.y + a.h <= b.y + b.h + 0.01;
  const lon: typeof o = [];
  for (const c of o) {
    let cha: (typeof o)[0] | undefined;
    const v = ds[c.i].dau, w = { x: c.k.x + c.k.w / 2, y: c.k.y + c.k.h / 2 }, thu = { x: v.x + (w.x - v.x) * 1e-3, y: v.y + (w.y - v.y) * 1e-3 };
    for (let j = lon.length - 1; j >= 0 && !cha; j--) if (trong(c.k, lon[j].k) && trongDaGiac(thu, (lon[j].q ??= chiaNho(ds[lon[j].i], 0.5)))) cha = lon[j];
    c.vai = c.dt < LO_NHO ? 'cham' : !cha ? 'mieng' : cha.vai !== 'lo' && c.dt < cha.dt * 0.5 ? 'lo' : 'net';
    if (c.vai !== 'cham') lon.push(c);
  }
  const ra: Vai[] = [];
  for (const c of o) ra[c.i] = c.vai;
  return ra;
}

export const sangToi = (mau: string, k: number) => '#' + [1, 3, 5].map((i) => { const v = parseInt(mau.slice(i, i + 2), 16); return Math.round(k < 0 ? v * (1 + k) : v + (255 - v) * k).toString(16).padStart(2, '0'); }).join('');
export const doSang = (mau: string) => [0.299, 0.587, 0.114].reduce((a, h, i) => a + h * parseInt(mau.slice(1 + 2 * i, 3 + 2 * i), 16), 0) / 255;

const thoatK = (s: string) => s.replace(/[&<>"']/g, (c) => `&#${c.charCodeAt(0)};`);
/** Cạnh dài của ảnh là `canh` điểm ảnh. */
export function svgDemo(tat: Hinh[], kieu: KieuAnh, canh = 2000, khung?: Khung): { svg: string; w: number; h: number } {
  const ds = tat.filter((h) => !h.an && !giuCho(h) && !(h.dang.loai === 'chu' && h.dang.ghiChu)), k = khung ?? khungCua(ds);
  if (!k) throw new Error('Không có hình nào để làm ảnh.');
  const le = Math.max(k.w, k.h) * 0.06, W = k.w + 2 * le, H = k.h + 2 * le, ti = canh / Math.max(W, H), n = Math.max(W, H) / 1000;
  const chuCat = ds.filter((h) => h.mau !== 'xanh' && h.dang.loai !== 'lo' && h.dang.loai !== 'chu').flatMap((h) => thanhDuong(h.dang).map((p) => ({ p, h }))), cat = chuCat.map((c) => c.p);
  const chuKin = chuCat.filter((c) => c.p.kin), kin = chuKin.map((c) => c.p), vai = phanVai(kin), theo = (v: Vai) => chuoiD(kin.filter((_, i) => vai[i] === v));
  const lo = chuoiD(ds.filter((h) => h.dang.loai === 'lo' && !laChi(h)).flatMap((h) => thanhDuong(h.dang))), toi = sangToi(kieu.da, doSang(kieu.da) < 0.25 ? 0.3 : doSang(kieu.da) > 0.88 ? -0.8 : -0.35);
  // Có ảnh da thật: chỗ tô xám nhạt coi là da, chỗ tô đen/xám đậm coi là nét khắc. Màu khác giữ nguyên.
  const mauTo = (h: Hinh) => {
    const m = mauCua(h.to!).hex, v = [1, 3, 5].map((i) => parseInt(m.slice(i, i + 2), 16));
    return !kieu.anhDa || Math.max(...v) - Math.min(...v) > 20 ? m : doSang(m) > 0.6 ? 'url(#da)' : kieu.khac;
  };
  const nenDa = kieu.anhDa ? 'url(#da)' : kieu.da;
  // Hình tô màu riêng: miếng da vẽ trước lỗ thủng để lỗ vẫn hở; tô cho chính lỗ thì vẽ sau.
  const rieng = (sau: boolean) => ds.filter((h) => h.to).map((h) => {
    const cua = chuKin.flatMap((c, i) => (c.h === h ? [{ p: c.p, v: vai[i] }] : [])), laLo = cua.length > 0 && cua.every((c) => c.v === 'lo' || c.v === 'cham');
    return cua.length && laLo === sau ? `<path d="${chuoiD(cua.map((c) => c.p))}" fill="${mauTo(h)}" fill-rule="evenodd" stroke="${toi}" stroke-width="${1.2 * n}"/>` : '';
  }).join('');
  const chi = ds.filter(laChi).map((h) => { const d = chuoiD(thanhDuong(h.dang)), r = (h.dang as DangLo).dia; return `<path d="${d}" fill="#000" fill-opacity=".3" transform="translate(${r * 0.2} ${r * 0.3})"/><path d="${d}" fill="${mauCua(h.to ?? MAU_CHI).hex}" stroke="#000" stroke-opacity=".35" stroke-width="${r * 0.12}"/>`; }).join('');
  const khac = ds.filter((h) => (h.mau === 'xanh' && !laChi(h)) || h.dang.loai === 'chu').map((h) => {
    const d = thanhDuong(h.dang), dac = h.dang.loai === 'chu' || kieu.toKin || !!h.to, mk = h.to && mauTo(h) !== 'url(#da)' ? mauTo(h) : kieu.khac, a = chuoiD(d.filter((p) => p.kin && dac)), b = chuoiD(d.filter((p) => !p.kin || !dac));
    const sang = kieu.anhDa && a ? `<path d="${a}" fill="#ffffff" fill-opacity=".22" fill-rule="evenodd" transform="translate(${n} ${n})"/>` : '';
    return `<g data-k="${thoatK(h.nhom ?? h.id)}">` + sang + (a && `<path d="${a}" fill="${mk}" fill-rule="evenodd"/>`) + (b && `<path d="${b}" fill="none" stroke="${mk}" stroke-width="${1.6 * n}"/>`) + '</g>';
  }).join('');
  const p = (d: string, t: string) => (d ? `<path d="${d}" ${t}/>` : '');
  const w = Math.round(W * ti), h = Math.round(H * ti);
  return { w, h, svg: `<svg xmlns="http://www.w3.org/2000/svg" width="${w}" height="${h}" viewBox="${k.x - le} ${k.y - le} ${W} ${H}"><rect x="${k.x - le}" y="${k.y - le}" width="${W}" height="${H}" fill="${kieu.nen}"/>`
    + (kieu.anhDa ? `<defs><pattern id="da" patternUnits="userSpaceOnUse" x="${k.x}" y="${k.y}" width="${k.w}" height="${k.h}"><image href="${kieu.anhDa}" width="${k.w}" height="${k.h}" preserveAspectRatio="xMidYMid slice"/></pattern></defs>` : '')
    + p(theo('mieng'), `fill="${nenDa}" stroke="${toi}" stroke-width="${2 * n}"`) + p(theo('net'), `fill="none" stroke="${toi}" stroke-width="${1.2 * n}"`) + rieng(false) + p(theo('lo'), `fill="${kieu.nen}" stroke="${toi}" stroke-width="${2 * n}"`)
    + p(theo('cham') + lo, `fill="${toi}"`) + rieng(true) + chi + p(chuoiD(cat.filter((q) => !q.kin)), `fill="none" stroke="${toi}" stroke-width="${1.5 * n}"`) + khac + '</svg>' };
}
