// Đổi trọn một file .cdr, .svg, .dxf sang hình của app mà không hỏi gì: dùng khi làm nhiều file một lúc.
import type { Hinh } from '../../loi/hinh-hoc';
import { chuanMau } from '../../loi/mau';
import { doanMau, thanhHinh, type KetQuaNhap } from '../../loi/nhap';
import { nhapDxf } from '../../loi/nhap-dxf';
import { nhapSvg } from '../../loi/nhap-svg';
import { docGiong, docSvg, FileNgoai, type Giong } from '../../loi/svg';
import { docCdr, timFontCdr } from './doc-cdr';

export interface BanDoi { /** Thêm vào sau tên khi file có nhiều trang. */ duoi: string; hinh: Hinh[]; giong?: Giong }
export interface KetQuaDoi { ban: BanDoi[]; /** Những chỗ nên xem lại. */ nho: Set<string> }

function gom(q: KetQuaNhap, nho: Set<string>): Hinh[] {
  const hinh = thanhHinh(q, 1, (m) => doanMau(m) ?? (m.startsWith('#') ? chuanMau(m) : null));
  const an = q.hinh.filter((h) => h.mau === 'không màu').length, la = new Set(q.hinh.map((h) => h.mau).filter((m) => m.startsWith('#') && !doanMau(m))).size;
  if (an) nho.add(`${an} hình không màu bị bỏ`);
  if (la) nho.add(`${la} màu ngoài quy ước`);
  for (const [t, s] of Object.entries(q.bo)) nho.add(`bỏ ${s} ${t}`);
  return hinh;
}
const coNet = (kq: KetQuaDoi) => { if (!kq.ban.length) throw new Error(`Không có đường nét nào đọc được${kq.nho.size ? ` (${[...kq.nho].join(', ')})` : ''}.`); return kq; };

export async function docHetCdr(byte: ArrayBuffer): Promise<KetQuaDoi> {
  const { nhapTrang, trangCoHinh } = await import('../../loi/nhap-cdr'), nho = new Set<string>(), ban: BanDoi[] = [];
  for (const { t, so } of trangCoHinh(await docCdr(byte))) {
    const q = await nhapTrang(t, timFontCdr), hinh = gom(q, nho);
    if (q.chu) nho.add(`${q.chu} chữ dựng lại`);
    if (q.thieuFont.length) nho.add(`thiếu font ${q.thieuFont.join(', ')}`);
    if (hinh.length) ban.push({ duoi: ban.length ? ` (trang ${so})` : '', hinh });
  }
  return coNet({ ban, nho });
}
export async function docHetTep(f: File): Promise<KetQuaDoi> {
  if (/\.cdr$/i.test(f.name)) return docHetCdr(await f.arrayBuffer());
  const chu = await f.text(), dxf = /\.dxf$/i.test(f.name), nho = new Set<string>();
  if (!dxf) try { const hinh = docSvg(chu); return coNet({ ban: hinh.length ? [{ duoi: '', hinh, giong: docGiong(chu) }] : [], nho }); } catch (e) { if (!(e instanceof FileNgoai)) throw e; }
  const q = dxf ? nhapDxf(chu) : nhapSvg(chu);
  // Đoán sai đơn vị là cắt sai cỡ, nên không đoán thay.
  if (q.donVi && q.hinh.length) throw new Error('File không ghi đơn vị đo. Mở file này bằng nút Mở, chọn đúng kích thước, rồi bấm Lưu, Lưu vào Kho thiết kế.');
  const hinh = gom(q, nho);
  return coNet({ ban: hinh.length ? [{ duoi: '', hinh }] : [], nho });
}
