// Đối chiếu file trên ổ NAS với Kho thiết kế: mã cố định theo đường dẫn, dấu của file nguồn, việc cần làm với từng file.

/** Một file trên NAS. `duong` tính từ thư mục dòng sản phẩm. */
export interface NguonNas { id: string; duong: string[]; ten: string; co: number; sua: number }
/** Phần cần biết của một file đang có trong kho. */
export interface TrongKho { id: string; ten: string; tm: string; ban: string; nguon: string; goc: string; xoa: string }
export type Viec = 'moi' | 'xong' | 'nasSua' | 'caHai' | 'rac' | 'trung' | 'chuyenCho' | 'dongBo';

/** Bản chép Synology Drive tự tạo khi hai máy cùng sửa một file. */
export const banDongBo = (ten: string) => /_[a-z]{3}-\d{2}-\d{6}-\d{4}_conflict\b/i.test(ten);

export const boDuoi = (s: string) => s.replace(/\.(cdr|svg|dxf)$/i, '');
export const duoiCua = (s: string) => (/\.([^.]+)$/.exec(s)?.[1] ?? '').toLowerCase();
const chuan = (s: string) => s.normalize('NFC');
/** So tên trong cùng thư mục: chỉ bỏ qua chữ hoa, chữ thường. */
export const soTenTep = (s: string) => chuan(s).trim().toLowerCase();

/** Mã 36 ký tự luôn giống nhau với cùng đường dẫn: chạy lại, hay chạy ở máy khác, không sinh file thứ hai. */
export async function maSo(loai: 'tep' | 'muc', ...duong: string[]): Promise<string> {
  const b = new Uint8Array(await crypto.subtle.digest('SHA-256', new TextEncoder().encode([loai, ...duong.map(chuan)].join('\n')))), h = [...b.slice(0, 16)].map((x) => x.toString(16).padStart(2, '0')).join('');
  return `${h.slice(0, 8)}-${h.slice(8, 12)}-${h.slice(12, 16)}-${h.slice(16, 20)}-${h.slice(20)}`;
}

/** Dấu của file nguồn, kèm bản đã đưa vào kho: bản đang dùng khác bản này nghĩa là trong App đã có người sửa. */
export const ghiDau = (n: { co: number; sua: number }, ban: string) => `${n.co}:${Math.round(n.sua)}:${ban}`;
export const docDau = (s: string) => { const m = /^(\d+):(\d+):(.+)$/.exec(s ?? ''); return m && { co: +m[1], sua: +m[2], ban: m[3] }; };
const GIO = 3_600_000;
/** Mỗi cách nối NAS làm tròn giờ một kiểu, có cách còn lệch múi giờ, nên không so từng mili giây. */
export function cungFile(a: { co: number; sua: number }, b: { co: number; sua: number }): boolean {
  const d = Math.abs(a.sua - b.sua), le = d % GIO;
  return a.co === b.co && d <= 14 * GIO + 2000 && Math.min(le, GIO - le) <= 2000;
}

/** Cùng tên khác đuôi (.cdr và .svg) là một mẫu: lấy file sửa gần hơn, bằng nhau thì lấy .cdr. */
export function chonCap<T extends NguonNas>(ds: T[]): { lay: T[]; kem: { n: T; vi: T }[] } {
  const theo = new Map<string, T>(), kem: { n: T; vi: T }[] = [], hang = (n: T) => ['cdr', 'svg', 'dxf'].indexOf(duoiCua(n.ten));
  for (const n of ds) {
    const c = theo.get(n.id);
    if (!c) { theo.set(n.id, n); continue; }
    const moi = Math.abs(n.sua - c.sua) <= 2000 ? hang(n) < hang(c) : n.sua > c.sua;
    kem.push(moi ? { n: c, vi: n } : { n, vi: c });
    if (moi) { theo.set(n.id, n); for (const k of kem) if (k.vi === c) k.vi = n; }
  }
  return { lay: [...theo.values()], kem };
}

export interface SoKho { theoMa: Map<string, TrongKho>; /** thư mục + tên của các file không phải do công cụ này đưa vào */ tay: Map<string, TrongKho>; /** tên file nguồn + cỡ */ nguon: Map<string, TrongKho[]> }
export function soKho(ds: TrongKho[]): SoKho {
  const s: SoKho = { theoMa: new Map(), tay: new Map(), nguon: new Map() };
  for (const t of ds) {
    s.theoMa.set(t.id, t);
    const d = docDau(t.goc);
    if (!d) { if (!t.xoa) s.tay.set(`${t.tm}/${soTenTep(t.ten)}`, t); continue; }
    const k = `${soTenTep(t.nguon)}|${d.co}`;
    s.nguon.set(k, [...(s.nguon.get(k) ?? []), t]);
  }
  return s;
}
/** `muc`: thư mục đích trong kho, null là chưa tạo. `coQuet`: mã của mọi file đang có trên NAS trong lần quét này. */
export function xet(n: NguonNas, muc: string | null, kho: SoKho, coQuet: Set<string>): { viec: Viec; voi?: TrongKho } {
  const t = kho.theoMa.get(n.id);
  if (t) {
    if (t.xoa) return { viec: 'rac', voi: t };
    const d = docDau(t.goc);
    if (!d || cungFile(d, n)) return { viec: 'xong', voi: t };
    return { viec: t.ban === d.ban ? 'nasSua' : 'caHai', voi: t };
  }
  const tay = muc && kho.tay.get(`${muc}/${soTenTep(boDuoi(n.ten))}`);
  if (tay) return { viec: 'trung', voi: tay };
  // Cùng một file nhưng đường dẫn cũ không còn: trên NAS đã đổi tên hoặc chuyển thư mục, đưa vào nữa là thành hai.
  const cu = kho.nguon.get(`${soTenTep(n.ten)}|${n.co}`)?.find((q) => !coQuet.has(q.id) && cungFile(docDau(q.goc)!, n));
  return cu ? { viec: 'chuyenCho', voi: cu } : { viec: banDongBo(n.ten) ? 'dongBo' : 'moi' };
}

/** Ước dung lượng khi vào kho, theo 51 file ví da đã đổi: .cdr còn 22%, .svg còn 16%, cộng ảnh nhỏ của mỗi file. */
export const uocKho = (co: { cdr: number; svg: number; dxf: number }, so: number) => co.cdr * 0.22 + co.svg * 0.16 + co.dxf * 0.2 + so * 25_000;
/** USD mỗi tháng, tính theo mức giá cao; 1 GB đầu miễn phí. */
export const uocTien = (byte: number) => Math.max(0, byte / 2 ** 30 - 1) * 0.18;
