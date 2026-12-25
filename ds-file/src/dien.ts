// Điền nhanh: đổi tên, số điện thoại, hình khắc ở các chỗ đã đánh dấu sẵn trong mẫu.
import { khongCat, laCho } from '../../loi/anh-demo';
import { doanMau, thanhHinh } from '../../loi/nhap';
import { doiCho, khungCua, khungDang, thanhDuong, type DangChu, type Hinh } from '../../loi/hinh-hoc';
import { docSvg, FileNgoai } from '../../loi/svg';
import { bv, giuBan, ngatGop, sua, suaDuoc } from './ban-ve';
import { bao, soVn, thoat } from './chung';
import { suaChu } from './cong-cu/chu';
import { chonMo, daHuy, type TepMo } from './tep';

const tenNhom = (nhan: string) => `${nhan} (đã điền)`;
export const chuaDien = () => bv.hinh.filter((h) => laCho(h) && !h.an);
const cacNhan = (chu: boolean) => [...new Set(bv.hinh.filter((h) => h.dien && laCho(h) !== chu).map((h) => h.dien!))];
const chuCua = (nhan: string) => bv.hinh.filter((h) => h.dien === nhan && h.dang.loai === 'chu');
export const khoaDien = () => [cacNhan(true), cacNhan(false), chuaDien().map((h) => h.dien)];

export function htmlDien(): string {
  const chu = cacNhan(true), hinh = cacNhan(false);
  if (!chu.length && !hinh.length) return '';
  return `<section class="noi"><h2>Điền nhanh</h2>${chu.map((n) => `<label class="o">${thoat(n)}<textarea rows="${(chuCua(n)[0].dang as DangChu).nd.split('\n').length}" data-dien="${thoat(n)}" data-giu="dien-${thoat(n)}" spellcheck="false">${thoat((chuCua(n)[0].dang as DangChu).nd)}</textarea></label>`).join('')}${hinh.map((n) =>
    `<div class="hang"><span>${thoat(n)}</span><button class="nut" data-dienhinh="${thoat(n)}" data-giu="dienh-${thoat(n)}">${chuaDien().some((h) => h.dien === n) ? 'Chọn hình' : 'Đổi hình'}</button></div>`).join('')}${hinh.length ? '<p class="mo nho">Hình khắc nhận file .svg, .dxf và .cdr, tự thu vừa khung.</p>' : ''}</section>`;
}
export function capNhatDien(cot: HTMLElement) {
  cot.querySelectorAll<HTMLTextAreaElement>('[data-dien]').forEach((o) => { const h = chuCua(o.dataset.dien!)[0]; if (h && document.activeElement !== o) o.value = (h.dang as DangChu).nd; });
}
export function ganDien(cot: HTMLElement) {
  cot.querySelectorAll<HTMLTextAreaElement>('[data-dien]').forEach((o) => {
    const n = o.dataset.dien!;
    o.onfocus = () => o.select();
    o.oninput = () => { const nd = o.value; if (nd.trim()) void suaChu((d) => ({ ...d, nd }), `dien-${n}`, false, chuCua(n)); };
    o.onblur = () => { ngatGop(); capNhatDien(cot); };
  });
  cot.querySelectorAll<HTMLElement>('[data-dienhinh]').forEach((b) => { b.onclick = () => void dienHinh(b.dataset.dienhinh!); });
  cot.querySelectorAll<HTMLSelectElement>('[data-anhdemo]').forEach((o) => {
    o.onchange = () => {
      const v = o.value, id = new Set(bv.chon);
      if (v === '-' || !suaDuoc()) return;
      sua(bv.hinh.map((h) => (id.has(h.id) && coAnh(h) ? { ...h, anh: v === 'da' || v === 'thung' ? v : undefined } : h)));
    };
  });
  cot.querySelectorAll<HTMLInputElement>('[data-nhandien]').forEach((i) => {
    i.onkeydown = (e) => { if (e.key === 'Enter') i.blur(); };
    i.onchange = () => {
      const n = i.value.trim().slice(0, 40), id = new Set(bv.chon);
      if (!suaDuoc()) return;
      sua(bv.hinh.map((h) => (id.has(h.id) ? { ...h, dien: n || undefined } : h)));
    };
  });
}
/** Miếng da chồng lên hay lỗ thủng trong ảnh demo, cho hình cắt đang chọn. */
const coAnh = (h: Hinh) => h.mau !== 'xanh' && h.dang.loai !== 'lo' && h.dang.loai !== 'chu' && !laCho(h);
export function htmlAnh(ds: Hinh[], bi: boolean): string {
  const c = ds.filter(coAnh);
  if (!c.length) return '';
  const v = c.every((h) => h.anh === c[0].anh) ? c[0].anh ?? '' : null;
  return `<label class="o">Trong ảnh demo<select data-anhdemo${bi ? ' disabled' : ''}>${v === null ? '<option value="-" selected>Nhiều kiểu</option>' : ''}${[['', 'App tự nhận'], ['da', 'Miếng da chồng lên'], ['thung', 'Lỗ thủng']].map(([k, t]) => `<option value="${k}"${v === k ? ' selected' : ''}>${t}</option>`).join('')}</select></label>`;
}
/** Ô đánh dấu chỗ điền cho hình đang chọn. */
export const htmlDanhDau = (h: Hinh, bi: boolean) => (h.dang.loai === 'lo' ? '' : `<label class="o">Chỗ điền nhanh<input type="text" data-nhandien data-giu="nhandien" autocomplete="off" maxlength="40" value="${thoat(h.dien ?? '')}" placeholder="${h.dang.loai === 'chu' ? 'Ví dụ: Tên khách' : 'Ví dụ: Logo khách'}"${bi ? ' disabled' : ''}></label>${laCho(h) ? '<p class="mo nho">Khung này chỉ để giữ chỗ cho hình khắc, không cắt.</p>' : ''}`);

function docHinh({ ten, chu, byte }: TepMo): Promise<Hinh[]> | Hinh[] {
  if (byte) return (async () => {
    const [{ nhapTrang, trangCoHinh }, { docCdr, timFontCdr }] = await Promise.all([import('../../loi/nhap-cdr'), import('./doc-cdr')]);
    const t = trangCoHinh(await docCdr(byte))[0];
    return t ? thanhHinh(await nhapTrang(t.t, timFontCdr), 1, (m) => doanMau(m) ?? 'xanh').filter((h) => !khongCat(h)) : [];
  })();
  if (!/\.dxf$/i.test(ten)) try { return docSvg(chu).filter((h) => !h.an && !khongCat(h)); } catch (e) { if (!(e instanceof FileNgoai)) throw e; }
  return (async () => {
    const kq = /\.dxf$/i.test(ten) ? (await import('../../loi/nhap-dxf')).nhapDxf(chu) : (await import('../../loi/nhap-svg')).nhapSvg(chu);
    const bo = Object.keys(kq.bo).join(', ');
    if (bo) bao(`Không đọc được trong file: ${bo}.`);
    return thanhHinh(kq, 1, (m) => doanMau(m) ?? 'xanh');
  })();
}
const dienHinh = (nhan: string) => giuBan(() => dienHinh1(nhan));
async function dienHinh1(nhan: string) {
  try {
    const f = await chonMo();
    if (!f) return;
    const goc = await docHinh(f), k = khungCua(goc);
    if (!k || (k.w < 1e-6 && k.h < 1e-6)) throw new Error('File này không có đường nét nào đọc được.');
    const cho = bv.hinh.filter((h) => h.dien === nhan && laCho(h)), nhom = tenNhom(nhan), id = new Set(cho.map((h) => h.id));
    const moi = cho.flatMap((c) => {
      const o = khungDang(c.dang), t = Math.min(k.w ? o.w / k.w : Infinity, k.h ? o.h / k.h : Infinity);
      return goc.map((h, i): Hinh => ({ id: crypto.randomUUID(), ten: `${nhan} ${i + 1}`, mau: 'xanh', nhom, dang: doiCho(h.dang.loai === 'lo' || h.dang.loai === 'cn' || h.dang.loai === 'tron' ? { loai: 'duong', duong: thanhDuong(h.dang) } : h.dang, [t, 0, 0, t, o.x + o.w / 2 - t * (k.x + k.w / 2), o.y + o.h / 2 - t * (k.y + k.h / 2)]) }));
    });
    sua([...bv.hinh.filter((h) => h.nhom !== nhom).map((h) => (id.has(h.id) ? { ...h, an: true } : h)), ...moi]);
    const m = khungCua(moi)!;
    bao(`Đã điền hình, ${soVn(m.w)} × ${soVn(m.h)} mm.`);
  } catch (e) { if (!daHuy(e)) bao((e as Error).message); }
}
