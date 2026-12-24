// Đổi kết quả đọc .cdr (cong-cu/cdr/cau-noi.cpp) thành hình của DS File. Toạ độ đã là mm, trục Y hướng xuống.
import { doanBangMa, laFontHoa, veUnicode } from './bang-ma';
import type { PhongChu } from './chu';
import type { DangChu, DuongCon, MaTran } from './hinh-hoc';
import { ghiBo, type HinhTho, type KetQuaNhap } from './nhap';
import { docD } from './nhap-svg';

interface DoanChu { font: string; /** Cỡ chữ, mm. */ co: number; nd: string; dam?: 1; ng?: 1; be?: number; lech?: 1; gian?: number; to?: string; vien?: string }
interface DongChu { can: string; /** Giãn dòng: số lần cỡ chữ, hoặc mm. */ cao?: number; caoMm?: number; doan: DoanChu[] }
/** Khung `w`, `h` bằng 0 là chữ thường: `x`, `y` nằm ở chân dòng đầu, đúng điểm căn. */
export interface ChuCdr { x: number; y: number; w: number; h: number; xoay: number; dong: DongChu[] }
export interface TrangCdr { w: number; h: number; hinh: { d: string; vien?: string; to?: string }[]; chu: ChuCdr[]; anh: number; bong: number; mo: number; chuyen: number }
export interface KetQuaCdr { ban: number; loi?: 1; trang: TrangCdr[] }

export type TimFont = (ten: string, dam: boolean, nghieng: boolean) => Promise<{ id: string; ten: string; phong: PhongChu } | null>;
/** Chưa có font thì chưa biết chiều cao chữ hoa: tạm tính bằng 0,7 cỡ chữ. */
const CAO_TAM = 0.7;
const MM = /^#[0-9a-f]{6}$/;
const mau = (s?: string) => { const t = s?.toLowerCase(); return t && MM.test(t) ? t : undefined; };

const xep = (d: ChuCdr) => d.dong.map((p) => ({ ...p, doan: p.doan.filter((s) => s.nd) }));
function noiDung(d: ChuCdr, ten: string): string[] {
  const bang = doanBangMa(ten, () => false);
  return xep(d).flatMap((p) => p.doan.map((s) => s.nd).join('').split('\n')).map((t) => (bang === 'unicode' ? t : veUnicode(t, bang, laFontHoa(ten))).normalize('NFC').replace(/[\x00-\x1f]/g, ' ').trimEnd());
}
/** Ngắt dòng cho chữ đoạn: Corel tự xuống dòng theo bề rộng khung. */
function ngat(ds: string[], rong: (t: string) => number, w: number): string[] {
  return ds.flatMap((t) => {
    const ra: string[] = [];
    let d = '';
    for (const tu of t.split(' ')) { const thu = d ? `${d} ${tu}` : tu; if (d && rong(thu) > w * 1.001) { ra.push(d); d = tu; } else d = thu; }
    return [...ra, d];
  });
}
/** Khung chữ nhật giữ chỗ khi kho chưa có font. Không bao giờ được xuất đi cắt. */
function khungTam(d: Omit<DangChu, 'duong'>): DuongCon[] {
  const dong = d.nd.split('\n'), w = Math.max(...dong.map((t) => [...t].length), 1) * d.co * 0.8, x = -w * { trai: 0, giua: 0.5, phai: 1 }[d.can], y0 = -d.co, y1 = (dong.length - 1) * d.co * d.dong, [a, b, c, e, f, g] = d.mt;
  const p = (u: number, v: number) => ({ x: a * u + c * v + f, y: b * u + e * v + g }), dau = p(x, y0);
  return [{ dau, kin: true, doan: [p(x + w, y0), p(x + w, y1), p(x, y1), dau].map((q) => ({ loai: 'L', d: q })) }];
}

async function dungMot(d: ChuCdr, tim: TimFont, thieu: Set<string>): Promise<HinhTho | null> {
  const s = xep(d).flatMap((p) => p.doan).find((q) => q.nd.trim());
  if (!s || !(s.co > 0)) return null;
  const ten = s.font.trim() || 'không rõ tên', f = await tim(ten, !!s.dam, !!s.ng), p = d.dong[0];
  const co = s.co * (f ? f.phong.caoHoa / f.phong.em : CAO_TAM), buoc = p.caoMm ?? s.co * 1.2 * (p.cao || 1);
  const can = p.can === 'center' ? 'giua' : p.can === 'end' ? 'phai' : 'trai', be = s.be && s.be > 0 ? s.be : 1, coKhung = d.w > 1e-3 && d.h > 1e-3;
  let nd = noiDung(d, ten);
  if (coKhung && f) nd = ngat(nd, (t) => f.phong.dan(t, co, 0, new Set()).rong * be, d.w);
  while (nd.length > 1 && !nd[nd.length - 1]) nd.pop();
  const g = (d.xoay * Math.PI) / 180, C = Math.cos(g), S = Math.sin(g);
  let x = d.x, y = d.y;
  if (coKhung) { // khung xoay quanh tâm của nó
    const u = { trai: -0.5, giua: 0, phai: 0.5 }[can] * d.w, v = -d.h / 2 + s.co * 0.95;
    x += d.w / 2 + C * u - S * v; y += d.h / 2 + S * u + C * v;
  }
  const mt: MaTran = [C * be, S * be, -S, C, x, y];
  const goc: Omit<DangChu, 'duong'> = { loai: 'chu', nd: nd.join('\n'), font: f ? { id: f.id, ten: f.ten } : { id: `thieu:${ten}`, ten }, co, can, gian: (s.gian ?? 0) * s.co * 0.28, dong: buoc / co, xep: { kieu: 'thang' }, mt };
  const mauVien = mau(s.vien) ?? mau(s.to) ?? '#000000';
  if (f) {
    const { dungChu } = await import('./chu'), q = dungChu(f.phong, { ...goc, duong: [] });
    if (q.duong.length) return { duong: [], mau: mauVien, chu: { dang: { ...goc, duong: q.duong, ...(q.thieu.length ? { thieu: q.thieu.join(' ') } : {}) }, xem: 'lech' } };
  }
  thieu.add(ten);
  return { duong: [], mau: mauVien, chu: { dang: { ...goc, font: { id: `thieu:${ten}`, ten }, duong: khungTam(goc) }, xem: 'font' } };
}
/** Kho vừa có thêm font: dựng lại chữ đang giữ chỗ, đúng cỡ chữ ghi trong file. */
export function dungLai(d: DangChu, f: { id: string; ten: string; phong: PhongChu }): DangChu {
  const co = (d.co / CAO_TAM) * (f.phong.caoHoa / f.phong.em);
  return { ...d, font: { id: f.id, ten: f.ten }, co, dong: (d.dong * d.co) / co };
}

export interface KetQuaNhapCdr extends KetQuaNhap { /** Số chữ đã dựng lại, và font kho chưa có. */ chu: number; thieuFont: string[] }
export async function nhapTrang(t: TrangCdr, tim: TimFont): Promise<KetQuaNhapCdr> {
  const kq: KetQuaNhapCdr = { hinh: [], bo: {}, chu: 0, thieuFont: [] }, thieu = new Set<string>();
  for (const h of t.hinh) {
    try {
      const duong = docD(h.d).filter((p) => p.doan.length);
      if (!duong.length) continue;
      const vien = mau(h.vien), to = mau(h.to);
      kq.hinh.push({ duong, mau: vien ?? to ?? 'không màu', ...(to ? { to } : {}) });
    } catch { ghiBo(kq.bo, 'hình lỗi'); }
  }
  for (const c of t.chu) { const h = await dungMot(c, tim, thieu); if (h) { kq.hinh.push(h); kq.chu++; } }
  for (const [n, ten] of [[t.anh, 'ảnh'], [t.bong, 'hiệu ứng bóng'], [t.mo, 'độ trong suốt'], [t.chuyen, 'tô chuyển màu hoặc hoa văn']] as const) if (n) ghiBo(kq.bo, ten, n);
  kq.thieuFont = [...thieu];
  return kq;
}
export const trangCoHinh = (kq: KetQuaCdr) => kq.trang.map((t, i) => ({ t, so: i + 1 })).filter(({ t }) => t.hinh.length || t.chu.length || t.anh);
