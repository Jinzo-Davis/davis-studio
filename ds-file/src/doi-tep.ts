// Đổi trọn một file .cdr, .svg, .dxf sang hình của app mà không hỏi gì: dùng khi làm nhiều file một lúc.
import type { Hinh } from '../../loi/hinh-hoc';
import type { ChoAnh } from '../../loi/nhap-cdr';
import { chuanMau } from '../../loi/mau';
import { doanMau, thanhHinh, type KetQuaNhap, type Vet } from '../../loi/nhap';
import { nhapDxf } from '../../loi/nhap-dxf';
import { nhapSvg } from '../../loi/nhap-svg';
import { docGiong, docSvg, FileNgoai, type Giong } from '../../loi/svg';
import { docCdr, timFontCdr } from './doc-cdr';

export interface AnhDoc { so: number; byte: Uint8Array<ArrayBuffer>; dat: ChoAnh & { lop?: number } }
export interface BanDoi { /** Thêm vào sau tên khi file có nhiều trang. */ duoi: string; hinh: Hinh[]; giong?: Giong; /** Ảnh chèn trong file .cdr. */ anh?: AnhDoc[] }
export interface KetQuaDoi { ban: BanDoi[]; /** Những chỗ nên xem lại. */ nho: Set<string> }

function gom(q: KetQuaNhap, nho: Set<string>, vet?: Vet): Hinh[] {
  const hinh = thanhHinh(q, 1, (m) => doanMau(m) ?? (m.startsWith('#') ? chuanMau(m) : null), vet);
  const an = q.hinh.filter((h) => h.mau === 'không màu').length, la = new Set(q.hinh.map((h) => h.mau).filter((m) => m.startsWith('#') && !doanMau(m))).size;
  if (an) nho.add(`${an} hình không màu bị bỏ`);
  if (la) nho.add(`${la} màu ngoài quy ước`);
  for (const [t, s] of Object.entries(q.bo)) nho.add(`bỏ ${s} ${t}`);
  return hinh;
}
const coNet = (kq: KetQuaDoi) => { if (!kq.ban.length) throw new Error(`Không có đường nét nào đọc được${kq.nho.size ? ` (${[...kq.nho].join(', ')})` : ''}.`); return kq; };

export async function docHetCdr(byte: ArrayBuffer, coAnh = false): Promise<KetQuaDoi> {
  const { datAnh, nhapTrang, trangCoHinh } = await import('../../loi/nhap-cdr'), nho = new Set<string>(), ban: BanDoi[] = [], kq = await docCdr(byte, coAnh);
  for (const { t, so } of trangCoHinh(kq)) {
    const q = await nhapTrang(t, timFontCdr, coAnh ? kq.anh : undefined), vet: Vet = { tu: [], dx: 0, dy: 0 }, hinh = gom(q, nho, vet);
    if (q.chu) nho.add(`${q.chu} chữ dựng lại`);
    if (q.thieuFont.length) nho.add(`thiếu font ${q.thieuFont.join(', ')}`);
    if (hinh.length) ban.push({ duoi: ban.length ? ` (trang ${so})` : '', hinh, anh: q.anh.map((a) => ({ so: a.so, byte: kq.anh[a.so]!, dat: datAnh(a, vet) })) });
    else if (q.anh.length) nho.add(`trang ${so} chỉ có ảnh nên không lấy`);
  }
  return coNet({ ban, nho });
}
export async function docHetTep(f: File, coAnh = true): Promise<KetQuaDoi> {
  if (/\.cdr$/i.test(f.name)) return docHetCdr(await f.arrayBuffer(), coAnh);
  const chu = await f.text(), dxf = /\.dxf$/i.test(f.name), nho = new Set<string>();
  if (!dxf) try { const hinh = docSvg(chu); return coNet({ ban: hinh.length ? [{ duoi: '', hinh, giong: docGiong(chu) }] : [], nho }); } catch (e) { if (!(e instanceof FileNgoai)) throw e; }
  const q = dxf ? nhapDxf(chu) : nhapSvg(chu);
  // Đoán sai đơn vị là cắt sai cỡ, nên không đoán thay.
  if (q.donVi && q.hinh.length) throw new Error('File không ghi đơn vị đo. Mở file này bằng nút Mở, chọn đúng kích thước, rồi bấm Lưu, Lưu vào Kho thiết kế.');
  const hinh = gom(q, nho);
  return coNet({ ban: hinh.length ? [{ duoi: '', hinh }] : [], nho });
}
