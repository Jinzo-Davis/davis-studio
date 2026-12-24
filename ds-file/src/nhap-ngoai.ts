// Nhập .svg/.dxf của phần mềm khác: hỏi đơn vị, hỏi màu lạ, liệt kê thứ không đọc được.
import { khungDuong } from '../../loi/hinh-hoc';
import { chuanMau, MAU, MAU_IDS, type MauId } from '../../loi/mau';
import { doanMau, thanhHinh } from '../../loi/nhap';
import { nhapDxf } from '../../loi/nhap-dxf';
import { nhapSvg } from '../../loi/nhap-svg';
import { moNhapNgoai } from './ban-ve';
import { $, bao, hoi, hoiForm, soVn, thoat } from './chung';

export async function nhapNgoai(ten: string, chu: string): Promise<boolean> {
  const kq = /\.dxf$/i.test(ten) ? nhapDxf(chu) : nhapSvg(chu);
  const boChu = Object.entries(kq.bo).map(([t, n]) => `${n} ${t}`).join(', ');
  if (!kq.hinh.length) throw new Error(`Không có đường nét nào đọc được.${boChu ? ` Không đọc được: ${boChu}.` : ''}`);
  const k = khungDuong(kq.hinh.flatMap((h) => h.duong))!;
  const mau = [...new Set(kq.hinh.map((h) => h.mau))].map((m) => ({ m, n: kq.hinh.filter((h) => h.mau === m).length, doan: doanMau(m) }));
  const la = mau.filter((m) => !m.doan);
  let heSo = 1;
  const quy = new Map<string, MauId | null>(mau.map((m) => [m.m, m.doan]));
  if (kq.donVi || la.length || boChu) {
    const co = (s: number) => `${soVn(k.w * s)} × ${soVn(k.h * s)} mm`;
    const dat = await hoiForm(`Nhập "${ten}"`,
      `<p>Đọc được ${kq.hinh.length} hình${kq.donVi ? '' : `, kích thước ${co(1)}`}.</p>`
      + (boChu ? `<p class="canh"><b>Không đọc được:</b> ${thoat(boChu)}. Các phần này sẽ không có trong bản vẽ.</p>` : '')
      + (kq.donVi ? `<fieldset><legend>File không ghi đơn vị. Kích thước nào đúng?</legend>${kq.donVi.map((d, i) => `<label><input type="radio" name="dv" value="${d.k}"${i ? '' : ' checked'}> ${co(d.k)} <span class="mo nho">${thoat(d.ten)}</span></label>`).join('')}</fieldset>` : '')
      + (la.length ? `<fieldset><legend>Màu ngoài quy ước, chuyển thành màu nào?</legend>${la.map((m, i) => `<label class="hang"><span><i class="o-mau nho-o" style="background:${/^#/.test(m.m) ? m.m : '#888'}"></i>${thoat(m.m)}, ${m.n} hình</span><select data-la="${i}">${MAU_IDS.map((q) => `<option value="${q}"${q === 'den' ? ' selected' : ''}>${MAU[q].ten}: ${MAU[q].dung}</option>`).join('')}${/^#[0-9a-f]{6}$/.test(m.m) ? `<option value="${chuanMau(m.m)}">Giữ nguyên màu này</option>` : ''}<option value="">Bỏ, không nhập</option></select></label>`).join('')}</fieldset>` : ''),
      ['Nhập', 'Hủy']);
    if (dat !== 0) return false;
    if (kq.donVi) heSo = +$<HTMLInputElement>('#hoi [name=dv]:checked').value;
    document.querySelectorAll<HTMLSelectElement>('#hoi [data-la]').forEach((s) => quy.set(la[+s.dataset.la!].m, (s.value || null) as MauId | null));
  }
  const hinh = thanhHinh(kq, heSo, (m) => quy.get(m) ?? null);
  if (!hinh.length) { await hoi('Không có gì để nhập', 'Tất cả hình đều bị bỏ.', ['Đóng']); return false; }
  if (!(await moNhapNgoai(ten.replace(/\.(svg|dxf)$/i, ''), hinh))) return false;
  bao(`Đã nhập ${hinh.length} hình. Bấm Lưu để giữ thành file mới; file gốc không bị đổi.`);
  return true;
}
