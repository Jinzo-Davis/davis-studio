// Đổi kết quả đọc .cdr (cong-cu/cdr/cau-noi.cpp) thành hình của DS File. Toạ độ đã là mm, trục Y hướng xuống.
import { doanBangMa, laFontHoa, veUnicode } from './bang-ma';
import type { PhongChu } from './chu';
import type { AnhNen } from './ds-anh';
import { khungDuong, nhanDuong, type DangChu, type Diem, type DuongCon, type MaTran } from './hinh-hoc';
import { ghiBo, type HinhTho, type KetQuaNhap, type Vet } from './nhap';
import { docD } from './nhap-svg';

interface DoanChu { font: string; /** Cỡ chữ, mm. */ co: number; nd: string; dam?: 1; ng?: 1; be?: number; lech?: 1; gian?: number; to?: string; vien?: string }
interface DongChu { can: string; /** Giãn dòng: số lần cỡ chữ, hoặc mm. */ cao?: number; caoMm?: number; doan: DoanChu[] }
/** Khung `w`, `h` bằng 0 là chữ thường: `x`, `y` nằm ở chân dòng đầu, đúng điểm căn. */
export interface ChuCdr { x: number; y: number; w: number; h: number; xoay: number; dong: DongChu[] }
/** Ảnh chèn trong file. `so`: nội dung ảnh thứ mấy; `sau`: số hình nằm dưới; `goc`: x, y của góc trên trái, trên phải, dưới trái; `cat`: đường cắt. */
export interface AnhCdr { so: number; sau: number; goc: number[]; cat?: string }
export interface TrangCdr { w: number; h: number; hinh: { d: string; vien?: string; to?: string }[]; chu: ChuCdr[]; anh: number; dsAnh?: AnhCdr[]; bong: number; mo: number; chuyen: number }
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

export type ChoAnh = Pick<AnhNen, 'x' | 'y' | 'w' | 'h' | 'quay' | 'lat' | 'cat' | 'vien'>;
/** Chỗ, cỡ, góc xoay, lật và phần cắt của ảnh trong Corel. */
export function choAnh(a: AnhCdr): ChoAnh | null {
  const [ax, ay, bx, by, dx, dy] = a.goc, u = { x: bx - ax, y: by - ay }, d = { x: dx - ax, y: dy - ay }, tich = u.x * d.y - u.y * d.x, W = Math.hypot(u.x, u.y), H = Math.hypot(d.x, d.y);
  if (a.goc.length !== 6 || !(W > 0.01 && H > 0.01 && Math.abs(tich) > 1e-6)) return null;
  const lat = tich < 0, quay = (((-Math.atan2(lat ? -u.y : u.y, lat ? -u.x : u.x) * 180) / Math.PI) % 360 + 360) % 360;
  let k = { x: 0, y: 0, w: 1, h: 1 }, vien: DuongCon[] | undefined;
  if (a.cat) {
    // Đổi đường cắt về ô ảnh từ 0 đến 1.
    const ds = nhanDuong(docD(a.cat).filter((p) => p.doan.length > 1), [d.y / tich, -u.y / tich, -d.x / tich, u.x / tich, (ay * d.x - ax * d.y) / tich, (ax * u.y - ay * u.x) / tich]), b = khungDuong(ds);
    const x = Math.max(0, b?.x ?? 0), y = Math.max(0, b?.y ?? 0), w = Math.min(1, b ? b.x + b.w : 1) - x, h = Math.min(1, b ? b.y + b.h : 1) - y;
    if (b && w * W > 0.05 && h * H > 0.05) {
      const E = 2e-3, mep = (p: Diem) => (Math.abs(p.x - b.x) < E || Math.abs(p.x - b.x - b.w) < E) && (Math.abs(p.y - b.y) < E || Math.abs(p.y - b.y - b.h) < E), thang = ds.length === 1 && ds[0].doan.every((s) => s.loai === 'L' && mep(s.d));
      if (!(thang && w > 1 - E && h > 1 - E)) { k = { x, y, w, h }; if (!thang) vien = nhanDuong(ds, [1 / w, 0, 0, 1 / h, -x / w, -y / h]); }
    }
  }
  const cx = k.x + k.w / 2, cy = k.y + k.h / 2, w = W * k.w, h = H * k.h;
  return { x: ax + u.x * cx + d.x * cy - w / 2, y: ay + u.y * cx + d.y * cy - h / 2, w, h, quay: quay < 1e-4 || quay > 360 - 1e-4 ? 0 : quay, ...(lat ? { lat: true } : {}), ...(k.w < 1 || k.h < 1 ? { cat: k } : {}), ...(vien ? { vien } : {}) };
}
/** Lớp của ảnh nằm trên `sau` hình đầu của file. `tu`: lấy từ thanhHinh. Nét rời bị gom lại nên có thể nằm trên ảnh, không bao giờ bị ảnh che oan. */
const lopAnhCdr = (sau: number, tu: number[]) => { const i = tu.findIndex((t) => t >= sau); return (i < 0 ? tu.length : i) || undefined; };
/** Chỗ của ảnh trên bản vẽ đã dựng xong. */
export const datAnh = (a: { sau: number; dat: ChoAnh }, v: Vet): ChoAnh & { lop?: number } => ({ ...a.dat, x: a.dat.x + v.dx, y: a.dat.y + v.dy, lop: lopAnhCdr(a.sau, v.tu) });
const ANH_TOI_DA = 60;

export interface KetQuaNhapCdr extends KetQuaNhap { /** Số chữ đã dựng lại, và font kho chưa có. */ chu: number; thieuFont: string[]; anh: { so: number; sau: number; dat: ChoAnh }[] }
/** `anhGoc`: nội dung các ảnh, null là không đọc được. Không đưa vào thì ảnh bị bỏ và có ghi trong `bo`. */
export async function nhapTrang(t: TrangCdr, tim: TimFont, anhGoc?: (Uint8Array | null)[]): Promise<KetQuaNhapCdr> {
  const kq: KetQuaNhapCdr = { hinh: [], bo: {}, chu: 0, thieuFont: [], anh: [] }, thieu = new Set<string>();
  // Ngay trước ảnh là khung của nó; khung không màu thì trong Corel cũng không thấy.
  const khung = new Set(t.dsAnh?.map((a) => a.sau - 1)), den: number[] = [];
  for (const [i, h] of t.hinh.entries()) {
    den.push(kq.hinh.length);
    if (khung.has(i) && !mau(h.vien) && !mau(h.to)) continue;
    try {
      const duong = docD(h.d).filter((p) => p.doan.length);
      if (!duong.length) continue;
      const vien = mau(h.vien), to = mau(h.to);
      kq.hinh.push({ duong, mau: vien ?? to ?? 'không màu', ...(to ? { to } : {}) });
    } catch { ghiBo(kq.bo, 'hình lỗi'); }
  }
  for (const c of t.chu) { const h = await dungMot(c, tim, thieu); if (h) { kq.hinh.push(h); kq.chu++; } }
  if (anhGoc) for (const a of t.dsAnh ?? []) { const dat = anhGoc[a.so] && kq.anh.length < ANH_TOI_DA ? choAnh(a) : null; if (dat) kq.anh.push({ so: a.so, sau: den[a.sau] ?? kq.hinh.length - kq.chu, dat }); }
  for (const [n, ten] of [[t.anh - kq.anh.length, anhGoc ? 'ảnh app chưa đọc được' : 'ảnh'], [t.bong, 'hiệu ứng bóng'], [t.mo, 'độ trong suốt'], [t.chuyen, 'tô chuyển màu hoặc hoa văn']] as const) if (n) ghiBo(kq.bo, ten, n);
  kq.thieuFont = [...thieu];
  return kq;
}
export const trangCoHinh = (kq: KetQuaCdr) => kq.trang.map((t, i) => ({ t, so: i + 1 })).filter(({ t }) => t.hinh.length || t.chu.length || t.anh);
