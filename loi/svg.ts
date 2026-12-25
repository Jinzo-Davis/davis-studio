// File làm việc .svg: toạ độ mm, dữ liệu sửa được nằm trong data-ds-*.
import { laChi, chuoiD, khungCua, thanhDuong, type Dang, type Diem, type Doan, type DuongCon, type Hinh, type XepChu } from './hinh-hoc';
import { laMau, laQuyUoc, mauCua, type MauId } from './mau';

const thoat = (s: string) => s.replace(/[\x00-\x1f]/g, ' ').replace(/[&<>"']/g, (c) => `&#${c.charCodeAt(0)};`);
const gonSo = (_: string, v: unknown) => (typeof v === 'number' ? +v.toFixed(6) + 0 : v);

/** Đường gióng: `d` là hoành độ các đường dọc, `n` là tung độ các đường ngang. Không bao giờ được xuất đi cắt. */
export interface Giong { d: number[]; n: number[] }

export function ghiSvg(ds: Hinh[], giong: Giong = { d: [], n: [] }): string {
  const k = khungCua(ds) ?? { x: 0, y: 0, w: 100, h: 100 };
  const [x, y, w, h] = [k.x, k.y, k.w, k.h].map((n) => +n.toFixed(4));
  const dong = ds.map((q) =>
    `<path data-ds-id="${thoat(q.id)}" data-ds-ten="${thoat(q.ten)}"${q.nhom ? ` data-ds-nhom="${thoat(q.nhom)}"` : ''}${q.khoa ? ' data-ds-khoa="1"' : ''}${q.dien ? ` data-ds-dien="${thoat(q.dien)}"` : ''}${q.xem ? ` data-ds-xem="${q.xem}"` : ''}${q.anh ? ` data-ds-anh="${q.anh}"` : ''}${q.an ? ' display="none"' : ''}${q.quay ? ` data-ds-quay="${+q.quay.toFixed(4)}"` : ''} data-ds-mau="${q.mau}"${q.to ? ` data-ds-to="${q.to}"` : ''} data-ds-hinh="${thoat(JSON.stringify(q.dang, gonSo))}" d="${chuoiD(thanhDuong(q.dang))}" fill="${q.to ? mauCua(q.to).hex : 'none'}"${q.to ? ' fill-rule="evenodd"' : ''} stroke="${mauCua(q.mau).hex}" stroke-width="0.0762"/>`);
  return `<?xml version="1.0" encoding="UTF-8"?>\n<svg xmlns="http://www.w3.org/2000/svg" width="${w}mm" height="${h}mm" viewBox="${x} ${y} ${w} ${h}" data-ds-file="${ds.some(laChi) ? 5 : ds.some((h) => h.xem) ? 4 : ds.some((h) => h.dang.loai === 'chu' || h.dien || h.to || !laQuyUoc(h.mau)) ? 3 : 2}"${giong.d.length + giong.n.length ? ` data-ds-giong="${thoat(JSON.stringify(giong, gonSo))}"` : ''}>\n${dong.join('\n')}${dong.length ? '\n' : ''}</svg>\n`;
}

const loi = (s: string): never => { throw new Error(s); };
const so = (v: unknown, min = -1e5): number => (typeof v === 'number' && Number.isFinite(v) && v >= min && Math.abs(v) <= 1e5 ? v : loi('số sai'));
const diem = (o: any): Diem => ({ x: so(o?.x), y: so(o?.y) });
const duong = (o: any): DuongCon[] => (Array.isArray(o) && o.length ? o : loi('thiếu đường')).map((p: any) => {
  const kq: DuongCon = {
    dau: diem(p.dau), kin: !!p.kin,
    doan: (Array.isArray(p.doan) ? p.doan : loi('thiếu đoạn')).map((s: any): Doan => (s.loai === 'L' ? { loai: 'L', d: diem(s.d) } : s.loai === 'C' ? { loai: 'C', a: diem(s.a), b: diem(s.b), d: diem(s.d) } : loi('đoạn lạ'))),
  };
  return kq;
});
function docDang(t: string | null): Dang {
  const o = JSON.parse(t ?? '');
  if (o.loai === 'duong') return { loai: 'duong', duong: duong(o.duong) };
  if (o.loai === 'lo') return { loai: 'lo', goc: duong(o.goc), tim: duong(o.tim), dia: so(o.dia, 1e-6), buoc: so(o.buoc, 1e-6), cach: so(o.cach), ...(o.chi !== undefined ? { chi: so(o.chi, 1e-6) } : {}), ...(typeof o.nguon === 'string' ? { nguon: o.nguon } : {}) };
  if (o.loai === 'chu') {
    const x = o.xep, mt = o.mt.map((v: unknown) => so(v));
    if (typeof o.nd !== 'string' || typeof o.font?.id !== 'string' || typeof o.font.ten !== 'string' || mt.length !== 6 || !['trai', 'giua', 'phai'].includes(o.can)) loi('chữ hỏng');
    const xep: XepChu = x.kieu === 'thang' ? { kieu: 'thang' } : x.kieu === 'tron' ? { kieu: 'tron', r: so(x.r, 1e-6), phia: x.phia === 'duoi' ? 'duoi' : 'tren' }
      : x.kieu === 'song' ? { kieu: 'song', cao: so(x.cao), dai: so(x.dai, 1e-6) } : x.kieu === 'duong' ? { kieu: 'duong', duong: duong([x.duong])[0], nguon: String(x.nguon), cach: so(x.cach), lech: so(x.lech), ...(x.dao ? { dao: true } : {}) } : loi('kiểu xếp lạ');
    return { loai: 'chu', nd: o.nd, font: { id: o.font.id, ten: o.font.ten }, co: so(o.co, 1e-6), can: o.can, gian: so(o.gian), dong: so(o.dong, 1e-6), xep, mt, duong: duong(o.duong), ...(o.ghiChu ? { ghiChu: true } : {}), ...(o.thieu ? { thieu: String(o.thieu) } : {}), ...(o.tran ? { tran: true } : {}) };
  }
  const k = { x: so(o.x), y: so(o.y), w: so(o.w, 1e-6), h: so(o.h, 1e-6) };
  if (o.loai === 'cn') return { loai: 'cn', ...k, r: so(o.r, 0) };
  if (o.loai === 'tron') return { loai: 'tron', ...k };
  return loi('loại hình lạ');
}
/** So hai chuỗi `d`; trình duyệt khác nhau có thể làm tròn lệch chữ số cuối. */
function khop(a: string, b: string): boolean {
  if (a === b) return true;
  const S = /-?\d+(?:\.\d+)?/g, x = a.match(S) ?? [], y = b.match(S) ?? [];
  return a.replace(S, '') === b.replace(S, '') && x.length === y.length && x.every((n, i) => Math.abs(+n - +y[i]) < 0.01);
}

/** Đường gióng hỏng thì bỏ qua: không ảnh hưởng tới hình cắt. */
export function docGiong(chu: string): Giong {
  try {
    const o = JSON.parse(new DOMParser().parseFromString(chu, 'image/svg+xml').documentElement.getAttribute('data-ds-giong') ?? '');
    return { d: o.d.map((v: unknown) => so(v)), n: o.n.map((v: unknown) => so(v)) };
  } catch { return { d: [], n: [] }; }
}

/** File không phải do DS File ghi, hoặc đã bị phần mềm khác sửa: phải nhập như file ngoài. */
export class FileNgoai extends Error {}

/**
 * Đọc file do DS File ghi. Gặp thứ không hiểu thì báo lỗi, không bỏ qua:
 * mở thiếu rồi lưu đè sẽ làm mất hình trong file gốc.
 */
export function docSvg(chu: string): Hinh[] {
  const goc = new DOMParser().parseFromString(chu, 'image/svg+xml').documentElement;
  if (goc.localName !== 'svg') throw new Error('File này không phải .svg hoặc đã bị hỏng.');
  const ban = goc.getAttribute('data-ds-file');
  if (!ban) throw new FileNgoai('File .svg này do phần mềm khác tạo.');
  if (!['1', '2', '3', '4', '5'].includes(ban)) throw new Error('File này được lưu bằng DS File bản mới hơn. Tải lại trang rồi mở lại.');
  const ids = new Set<string>();
  return [...goc.children].map((e) => {
    const mau = e.getAttribute('data-ds-mau') as MauId, to = e.getAttribute('data-ds-to');
    let dang: Dang;
    try {
      if (e.localName !== 'path' || !laMau(mau) || (to !== null && !laMau(to)) || e.hasAttribute('transform')) throw new Error();
      dang = docDang(e.getAttribute('data-ds-hinh'));
      if (!khop(e.getAttribute('d') ?? '', chuoiD(thanhDuong(dang)))) throw new Error();
    } catch {
      throw new FileNgoai('File này đã bị sửa bằng phần mềm khác.');
    }
    let id = e.getAttribute('data-ds-id') || crypto.randomUUID();
    if (ids.has(id)) id = crypto.randomUUID();
    ids.add(id);
    const nhom = e.getAttribute('data-ds-nhom'), dien = e.getAttribute('data-ds-dien'), xem = e.getAttribute('data-ds-xem'), anh = e.getAttribute('data-ds-anh'), quay = Number(e.getAttribute('data-ds-quay'));
    return { id, ten: e.getAttribute('data-ds-ten') || 'Hình', mau, ...(to ? { to: to as MauId } : {}), dang, ...(nhom ? { nhom } : {}), ...(dien ? { dien } : {}), ...(xem ? { xem: xem === 'font' ? 'font' : 'lech' } : {}), ...(anh === 'da' || anh === 'thung' ? { anh } : {}), ...(quay > 0 && quay < 360 ? { quay } : {}), ...(e.hasAttribute('data-ds-khoa') ? { khoa: true } : {}), ...(e.getAttribute('display') === 'none' ? { an: true } : {}) };
  });
}
