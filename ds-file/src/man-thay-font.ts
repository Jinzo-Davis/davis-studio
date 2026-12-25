// File có chữ dùng font kho chưa có: cho chọn font khác thay một lượt, nhớ lựa chọn cho các file sau.
import type { DangChu, Hinh } from '../../loi/hinh-hoc';
import { bv, giuBan, sua } from './ban-ve';
import { $, bao, hoiForm, thoat } from './chung';
import { kieuGan, layFont, timTheoTen, type FontMeta } from './kho-font';
import { chonFont, veMau } from './man-font';

type HinhChu = Hinh & { dang: DangChu };
const canThay = () => bv.hinh.filter((h): h is HinhChu => h.xem === 'font' && h.dang.loai === 'chu' && !h.an);
export const coThieuFont = () => canThay().length > 0;
const docNho = (): Record<string, string> => { try { return JSON.parse(localStorage.getItem('ds-thay-font') ?? '{}') ?? {}; } catch { return {}; } };

export const hoiThayFont = () => giuBan(hoiThay);
async function hoiThay(): Promise<void> {
  const nhom = new Map<string, HinhChu[]>(), nho = docNho();
  for (const h of canThay()) nhom.set(h.dang.font.ten, [...(nhom.get(h.dang.font.ten) ?? []), h]);
  if (!nhom.size) return;
  const ds = [...nhom].map(([ten, hinh]) => ({ ten, hinh, nd: hinh[0].dang.nd.replace(/\s+/g, ' ').trim(), f: timTheoTen(ten, false, false) ?? (nho[ten] ? kieuGan(nho[ten], false, false) : undefined) as FontMeta | undefined }));
  for (;;) {
    const mau = await Promise.all(ds.map((d) => (d.f ? veMau(d.f.id, d.f.ho, d.nd).catch((e: Error) => `<span class="thieu">${thoat(e.message)}</span>`) : '')));
    const cho = hoiForm(ds.length > 1 ? `File này thiếu ${ds.length} font` : 'File này thiếu font', `<p>Kho chưa có font của các chữ dưới đây. Chọn font khác để thay, hoặc để sau. Chữ chưa thay font thì không xuất đi cắt.</p><ul class="thay-font">${ds.map((d, i) => `<li><div><b>${thoat(d.ten)}</b><span class="mo nho">${d.hinh.length} chữ: ${thoat(d.nd.slice(0, 40))}</span></div><div class="fmau">${mau[i]}</div><button type="button" class="nut" data-f="${i}">${d.f ? `${thoat(d.f.ho)}, đổi` : 'Chọn font'}</button></li>`).join('')}</ul>`, ds.some((d) => d.f) ? ['Thay font', 'Để sau'] : ['Để sau']);
    const hop = $<HTMLDialogElement>('#hoi');
    hop.querySelectorAll<HTMLElement>('[data-f]').forEach((b) => { b.onclick = () => hop.close(String(10 + +b.dataset.f!)); });
    const c = await cho;
    if (c >= 10) { const d = ds[c - 10]; d.f = (await chonFont(d.f?.id ?? '', d.nd)) ?? d.f; continue; }
    if (c !== 0 || !ds.some((d) => d.f)) return;
    break;
  }
  const moi = new Map<string, DangChu>(), loi: string[] = [];
  const [{ dungLai }, { dungChu }] = await Promise.all([import('../../loi/nhap-cdr'), import('../../loi/chu')]);
  let thieuDau = 0;
  for (const { f, ten, hinh } of ds) {
    if (!f) continue;
    try {
      const phong = await layFont(f.id, f.ho);
      for (const h of hinh) {
        const d = dungLai(h.dang, { id: f.id, ten: f.ho, phong }), q = dungChu(phong, d);
        if (!q.duong.length) { loi.push(`Font ${f.ho} không có chữ nào trong "${h.dang.nd.slice(0, 20)}"`); continue; }
        if (q.thieu.length) thieuDau++;
        moi.set(h.id, { ...d, duong: q.duong, thieu: q.thieu.join(' ') || undefined, tran: q.tran || undefined });
      }
      nho[ten] = f.ho;
    } catch (e) { loi.push((e as Error).message); }
  }
  try { localStorage.setItem('ds-thay-font', JSON.stringify(nho)); } catch { /* máy không cho nhớ */ }
  // Cỡ và chỗ đặt tính lại theo font mới nên vẫn nhắc xem lại từng chữ.
  if (moi.size) sua(bv.hinh.map((h) => (moi.has(h.id) ? { ...h, dang: moi.get(h.id)!, xem: 'lech' as const } : h)));
  bao([moi.size ? `Đã thay font cho ${moi.size} chữ. Xem lại chỗ đặt chữ rồi bấm Lưu.` : '', thieuDau ? `${thieuDau} chữ có dấu mà font mới không có, bấm vào chữ để xem.` : '', ...new Set(loi)].filter(Boolean).join(' '));
}
