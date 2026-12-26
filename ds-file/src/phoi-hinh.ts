// Cắt, phối các hình đang chọn với nhau: cùng bộ nút và thứ tự như thanh Shaping của Corel.
import { ghepHinh, vienNgoai } from '../../loi/ghep';
import { khungDang, thanhDuong, type Hinh } from '../../loi/hinh-hoc';
import { bv, dangChon, gopLai, sua, suaDuoc, suaTat, tatCa, tenMoi, thu, vatChon } from './ban-ve';
import { xepLop, type XepLop } from '../../loi/xep-lop';
import { bao } from './chung';
import { anhBiCat, catAnhTheoHinh, coAnhLanHinh } from './anh-nen';
import { ALT, CTRL } from './phim';

export type Phoi = 'gop' | 'ghep' | 'tru' | 'giao' | 'giandon' | 'trentru' | 'duoitru' | 'vien';
/** Mã, tên, tên trong Corel, giải thích, nét vẽ biểu tượng, phần tô đậm (phần còn lại sau khi phối). */
const NUT: [Phoi, string, string, string, string, string][] = [
  ['gop', 'Gộp', 'Combine', 'Gộp thành một hình, chỗ chồng nhau thành rỗng', '', 'M4 4h10v10H4zM10 10h10v10H10z'],
  ['ghep', 'Ghép', 'Weld', 'Hàn các hình thành một', '', 'M4 4h10v6h6v10H10v-6H4z'],
  ['tru', 'Cắt trừ', 'Trim', 'Hình chọn trước cắt vào hình chọn sau cùng, giữ lại hình dùng để cắt', 'M10 10h10v10H10z', 'M4 4h10v6h-4v4H4z'],
  ['giao', 'Giao nhau', 'Intersect', 'Tạo thêm một hình là phần chồng lên nhau, giữ nguyên các hình gốc', 'M4 4h10v10H4zM10 10h10v10H10z', 'M10 10h4v4h-4z'],
  ['giandon', 'Bỏ phần khuất', 'Simplify', 'Hình dưới mất phần bị hình trên che, giữ đủ các hình', '', 'M4 4h10v5H9v5H4zM11 11h9v9h-9z'],
  ['trentru', 'Trên trừ dưới', 'Front minus back', 'Hình trên cùng bị các hình dưới cắt đi', 'M4 4h10v10H4z', 'M14 10h6v10H10v-6h4z'],
  ['duoitru', 'Dưới trừ trên', 'Back minus front', 'Hình dưới cùng bị các hình trên cắt đi', 'M10 10h10v10H10z', 'M4 4h10v6h-4v4H4z'],
  ['vien', 'Viền bao', 'Boundary', 'Thêm một đường viền ôm bên ngoài, giữ nguyên các hình', 'M7 7h5v5H7zM12 12h5v5h-5z', 'M3 3h13v5h5v13H8v-5H3z'],
];

export function phoi(kieu: Phoi) {
  if (kieu === 'gop') return gopLai();
  if ((kieu === 'giao' && anhBiCat()) || (kieu === 'tru' && coAnhLanHinh())) return catAnhTheoHinh(kieu);
  if (coAnhLanHinh()) return bao('Với ảnh thì dùng Giao nhau để giữ phần nằm trong hình, hoặc Cắt trừ để khoét bỏ phần đó.');
  const ds = dangChon();
  if (ds.length < 2) return bao(kieu === 'tru' ? 'Chọn hình dùng để cắt trước, rồi giữ Shift chọn hình bị cắt sau cùng.' : 'Chọn ít nhất hai hình.');
  if (kieu !== 'giao' && !suaDuoc()) return;
  if (ds.some((h) => h.dang.loai === 'lo')) return bao('Dãy lỗ khâu không ghép được. Bỏ chọn dãy lỗ rồi làm lại.');
  const d = (h: Hinh) => thanhDuong(h.dang), tang = bv.hinh.filter((h) => bv.chon.has(h.id)); // từ dưới lên trên
  const thay = (goc: Hinh, duong: ReturnType<typeof d>, ten = goc.ten): Hinh => ({ ...goc, dien: undefined, ten, dang: { loai: 'duong', duong } });
  if (kieu === 'giandon') {
    const moi = thu(() => new Map(tang.map((h, i) => {
      const a = khungDang(h.dang), tren = tang.slice(i + 1).filter((q) => { const b = khungDang(q.dang); return a.x < b.x + b.w && b.x < a.x + a.w && a.y < b.y + b.h && b.y < a.y + a.h; });
      if (!tren.length) return [h.id, h];
      const kq = ghepHinh('tru', [...tren.map(d), d(h)], true);
      return [h.id, kq.length ? thay(h, kq) : null];
    })));
    if (!moi) return;
    const mat = [...moi.values()].filter((h) => !h).length;
    sua(bv.hinh.flatMap((h) => { const m = moi.get(h.id); return m === undefined ? [h] : m ? [m] : []; }));
    if (mat) bao(`${mat} hình bị che kín nên đã bỏ.`);
    return;
  }
  if (kieu === 'vien') {
    const duong = thu(() => vienNgoai(ds.map(d)));
    if (!duong) return;
    const h: Hinh = { id: crypto.randomUUID(), ten: tenMoi('Viền bao'), mau: bv.mau, dang: { loai: 'duong', duong } };
    bv.chon = new Set([h.id]);
    return sua([...bv.hinh, h]);
  }
  if (kieu === 'giao') {
    const duong = thu(() => ghepHinh('giao', ds.map(d)));
    if (!duong) return;
    const cuoi = ds[ds.length - 1], h: Hinh = { id: crypto.randomUUID(), ten: tenMoi('Phần giao'), mau: cuoi.mau, ...(cuoi.to ? { to: cuoi.to } : {}), dang: { loai: 'duong', duong } };
    bv.chon = new Set([h.id]);
    sua([...bv.hinh, h]);
    return bao(`Đã tạo ${h.ten}, các hình gốc vẫn còn.`);
  }
  // Hình giữ lại đứng cuối; giữ id của nó để dãy lỗ vẫn biết viền gốc.
  const thu_tu = kieu === 'trentru' ? tang : kieu === 'duoitru' ? [...tang].reverse() : ds, cuoi = thu_tu[thu_tu.length - 1];
  const duong = thu(() => ghepHinh(kieu === 'ghep' ? 'ghep' : 'tru', thu_tu.map(d)));
  if (!duong) return;
  const moi = thay(cuoi, duong, kieu === 'ghep' ? tenMoi('Hình ghép') : cuoi.ten);
  const bo = new Set(kieu === 'tru' ? [] : ds.map((h) => h.id));
  bv.chon = new Set([cuoi.id]);
  sua(bv.hinh.flatMap((h) => (h.id === cuoi.id ? [moi] : bo.has(h.id) ? [] : [h])));
}
/** Đổi lớp của hình đang chọn. */
export function doiTang(kieu: XepLop) {
  if (!suaDuoc()) return;
  // Ảnh luôn nằm dưới các hình, nên ảnh xếp lớp với ảnh, hình xếp lớp với hình.
  const tat = tatCa(), xep = (co: boolean) => xepLop(tat.filter((v) => !!v.cuaAnh === co), (h) => bv.chon.has(h.id), kieu), moi = [...xep(true), ...xep(false)];
  if (moi.every((h, i) => h === tat[i])) return bao(vatChon().every((v) => v.cuaAnh) && bv.hinh.length ? 'Ảnh luôn nằm dưới các hình vẽ.' : kieu === 'dau' || kieu === 'len' ? 'Đối tượng này đã ở trên cùng.' : 'Đối tượng này đã ở dưới cùng.');
  suaTat(moi);
}
const LOP: [XepLop, string, string, string, string][] = [
  ['dau', 'Trên cùng', 'Đưa lên trên cùng (Shift+PgUp)', 'M10 10h10v10H10z', 'M4 4h10v10H4z'],
  ['len', 'Lên 1', `Lên một lớp (${CTRL}+])`, 'M12 6V3H3v9h3M12 18v3h9v-9h-3', 'M7 7h10v10H7z'],
  ['xuong', 'Xuống 1', `Xuống một lớp (${CTRL}+[)`, 'M9 9h11v11H9z', 'M9 14H4V4h10v5H9z'],
  ['cuoi', 'Dưới cùng', 'Đưa xuống dưới cùng (Shift+PgDn)', 'M4 4h8v8H4zM12 12h8v8h-8z', 'M12 8h4v4h-4zM8 12h4v4H8z'],
];
export const htmlLop = (ds: Hinh[], bi: boolean) => (!ds.length || tatCa().length < 2 ? '' : `<section><h2>Xếp lớp</h2><div class="lop">${LOP.map(([id, ten, giai, net, dac]) =>
  `<button class="nut" data-lop="${id}" data-giu="lop-${id}" title="${giai}"${bi ? ' disabled' : ''}><svg viewBox="0 0 24 24" aria-hidden="true"><path d="${net}"/><path d="${dac}" fill="currentColor"/></svg><span>${ten}</span></button>`).join('')}</div><p class="mo nho">Giữ ${ALT} rồi bấm: chọn đối tượng nằm khuất bên dưới.</p></section>`);

/** Bảng nút ở cột phải, hiện khi chọn từ hai hình. */
export const htmlPhoi = (ds: Hinh[], bi: boolean) => (ds.length < 2 || ds.every((h) => h.dang.loai === 'lo') ? '' : `<section><h2>Cắt, phối hình</h2><div class="o2 phoi">${NUT.map(([id, ten, corel, giai, net, dac]) =>
  `<button class="nut" data-phoi="${id}" data-giu="p-${id}" title="${giai}"${bi ? ' disabled' : ''}><svg viewBox="0 0 24 24" aria-hidden="true"><path d="${net}" stroke-dasharray="2 2"/><path d="${dac}" fill="currentColor" fill-opacity=".28" fill-rule="evenodd"/></svg><span>${ten}<small>${corel}</small></span></button>`).join('')}</div></section>`);
export const ganPhoi = (cot: HTMLElement) => cot.querySelectorAll<HTMLElement>('[data-phoi]').forEach((b) => { b.onclick = () => phoi(b.dataset.phoi as Phoi); });
export const ganLop = (cot: HTMLElement) => cot.querySelectorAll<HTMLElement>('[data-lop]').forEach((b) => { b.onclick = () => doiTang(b.dataset.lop as XepLop); });
