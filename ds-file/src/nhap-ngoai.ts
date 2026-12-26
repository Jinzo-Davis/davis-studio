// Nhập .svg/.dxf/.cdr của phần mềm khác: hỏi đơn vị, hỏi màu lạ, liệt kê thứ không đọc được.
import { khungDuong } from '../../loi/hinh-hoc';
import { chuanMau, MAU, MAU_IDS, type MauId } from '../../loi/mau';
import { doanMau, thanhHinh, type Vet } from '../../loi/nhap';
import { nhapDxf } from '../../loi/nhap-dxf';
import { nhapSvg } from '../../loi/nhap-svg';
import { moChu, moNhapNgoai } from './ban-ve';
import type { KetQuaNhapCdr } from '../../loi/nhap-cdr';
import type { AnhNen } from '../../loi/ds-anh';
import type { DocCdr } from './doc-cdr';
import type { TepMo } from './tep';
import { $, bao, hoi, hoiForm, soVn, thoat } from './chung';
import { FileNgoai } from '../../loi/svg';

/** Đọc .cdr, hỏi trang nếu file có nhiều trang. Trả null là đổi ý. */
async function nhapCdr(ten: string, byte: ArrayBuffer): Promise<(KetQuaNhapCdr & { goc: DocCdr['anh'] }) | null> {
  const [{ nhapTrang, trangCoHinh }, { docCdr, timFontCdr }] = await Promise.all([import('../../loi/nhap-cdr'), import('./doc-cdr')]);
  const cho = setTimeout(() => bao('Đang đọc file .cdr…'), 400);
  let ds, goc: DocCdr['anh'];
  try { const kq = await docCdr(byte, true); goc = kq.anh; ds = trangCoHinh(kq); } finally { clearTimeout(cho); }
  if (!ds.length) throw new Error('File .cdr này không có hình nào.');
  const lay = async (i: number) => ({ ...(await nhapTrang(ds[i].t, timFontCdr, goc)), goc });
  if (ds.length === 1) return lay(0);
  const xem = ds.map(({ t }) => { const h = t.hinh.slice(0, 3000); return `<svg viewBox="0 0 ${t.w || 1} ${t.h || 1}" aria-hidden="true" overflow="visible">${h.map((q) => `<path d="${thoat(q.d)}" fill="none" stroke="#1b1e21" vector-effect="non-scaling-stroke"/>`).join('')}</svg>`; });
  const c = await hoiForm(`"${ten}" có ${ds.length} trang`, `<fieldset class="trang-cdr"><legend>Mở trang nào?</legend>${ds.map(({ t, so }, i) => `<label><input type="radio" name="tr" value="${i}"${i ? '' : ' checked'}>${xem[i]}<span>Trang ${so}, ${t.hinh.length + t.chu.length} hình</span></label>`).join('')}</fieldset>`, ['Mở trang này', 'Hủy']);
  return c === 0 ? lay(+$<HTMLInputElement>('#hoi [name=tr]:checked').value) : null;
}

export async function nhapNgoai({ ten, chu, byte }: TepMo): Promise<boolean> {
  const cdr = byte ? await nhapCdr(ten, byte) : undefined;
  if (cdr === null) return false;
  const kq = cdr ?? (/\.dxf$/i.test(ten) ? nhapDxf(chu) : nhapSvg(chu));
  const boChu = Object.entries(kq.bo).map(([t, n]) => `${n} ${t}`).join(', ');
  if (!kq.hinh.length) throw new Error(`Không có đường nét nào đọc được.${boChu ? ` Không đọc được: ${boChu}.` : ''}`);
  const k = khungDuong(kq.hinh.flatMap((h) => h.chu?.dang.duong ?? h.duong))!;
  const mau = [...new Set(kq.hinh.map((h) => h.mau))].map((m) => ({ m, n: kq.hinh.filter((h) => h.mau === m).length, doan: doanMau(m) }));
  const la = mau.filter((m) => !m.doan);
  let heSo = 1;
  // Màu lạ giữ nguyên, không tự đổi sang màu cắt. Hình không màu thì trong Corel cũng không thấy, trừ khi cả file không ghi màu.
  const sanDen = (m: string) => !/^#/.test(m) && mau.length === 1, chon = (b: boolean) => (b ? ' selected' : '');
  const quy = new Map<string, MauId | null>(mau.map((m) => [m.m, m.doan]));
  if (kq.donVi || la.length || boChu || cdr?.chu) {
    const co = (s: number) => `${soVn(k.w * s)} × ${soVn(k.h * s)} mm`;
    const dat = await hoiForm(`Nhập "${ten}"`,
      `<p>Đọc được ${kq.hinh.length} hình${kq.donVi ? '' : `, kích thước ${co(1)}`}.</p>`
      + (boChu ? `<p class="canh"><b>Không đọc được:</b> ${thoat(boChu)}. Các phần này sẽ không có trong bản vẽ.</p>` : '')
      + (cdr?.chu ? `<p class="canh"><b>${cdr.chu} chữ còn gõ được</b> đã được dựng lại, có thể lệch chỗ. Bản vẽ sẽ nhắc xem lại từng chữ.${cdr.thieuFont.length ? ` Kho chưa có font: <b>${thoat(cdr.thieuFont.join(', '))}</b>.` : ''}</p>` : '')
      + (kq.donVi ? `<fieldset><legend>File không ghi đơn vị. Kích thước nào đúng?</legend>${kq.donVi.map((d, i) => `<label><input type="radio" name="dv" value="${d.k}"${i ? '' : ' checked'}> ${co(d.k)} <span class="mo nho">${thoat(d.ten)}</span></label>`).join('')}</fieldset>` : '')
      + (la.length ? `<fieldset><legend>Màu ngoài quy ước. Muốn đổi sang màu của xưởng thì chọn ở đây.</legend>${la.map((m, i) => `<label class="hang"><span><i class="o-mau nho-o" style="background:${/^#/.test(m.m) ? m.m : '#888'}"></i>${thoat(m.m)}, ${m.n} hình</span><select data-la="${i}">${MAU_IDS.map((q) => `<option value="${q}"${chon(q === 'den' && sanDen(m.m))}>${MAU[q].ten}: ${MAU[q].dung}</option>`).join('')}${/^#[0-9a-f]{6}$/.test(m.m) ? `<option value="${chuanMau(m.m)}" selected>Giữ nguyên màu này</option>` : ''}<option value=""${chon(!/^#/.test(m.m) && !sanDen(m.m))}>Bỏ, không nhập</option></select></label>`).join('')}</fieldset>` : ''),
      ['Nhập', 'Hủy']);
    if (dat !== 0) return false;
    if (kq.donVi) heSo = +$<HTMLInputElement>('#hoi [name=dv]:checked').value;
    document.querySelectorAll<HTMLSelectElement>('#hoi [data-la]').forEach((s) => quy.set(la[+s.dataset.la!].m, (s.value || null) as MauId | null));
  }
  const vet: Vet = { tu: [], dx: 0, dy: 0 }, hinh = thanhHinh(kq, heSo, (m) => quy.get(m) ?? null, vet);
  if (!hinh.length) { await hoi('Không có gì để nhập', 'Tất cả hình đều bị bỏ.', ['Đóng']); return false; }
  let anh: AnhNen[] = [], nhac = '';
  if (cdr?.anh.length) try {
    const [{ anhMo }, { datAnh }] = await Promise.all([import('./anh-cdr'), import('../../loi/nhap-cdr')]);
    anh = await anhMo(cdr.anh.map((a) => ({ so: a.so, byte: cdr.goc[a.so]!, dat: datAnh(a, vet) })));
  } catch (e) { nhac = ` Ảnh trong file chưa lấy được: ${(e as Error).message}`; }
  if (!(await moNhapNgoai(ten.replace(/\.(svg|dxf|cdr)$/i, ''), hinh, undefined, false, undefined, anh))) return false;
  bao(`Đã nhập ${hinh.length} hình${anh.length ? ` và ${anh.length} ảnh` : ''}.${nhac} Bấm Lưu để giữ thành file mới; file gốc không bị đổi.`);
  return true;
}

/** Mở file bất kỳ thành một bản vẽ: .svg của DS File thì mở thẳng, còn lại thì nhập. */
export async function moTepNay(f: TepMo): Promise<boolean> {
  if (f.byte || /\.dxf$/i.test(f.ten)) return nhapNgoai(f);
  try { return await moChu(f.ten, f.chu, f.tep); } catch (e) { if (!(e instanceof FileNgoai)) throw e; return nhapNgoai(f); }
}
