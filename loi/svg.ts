// File làm việc .svg: toạ độ mm, dữ liệu sửa được nằm trong data-ds-hinh.
import { chuoiD, khungCua, thanhDuong, type Dang, type Hinh } from './hinh-hoc';
import { MAU, type MauId } from './mau';

const thoat = (s: string) => s.replace(/[&<>"']/g, (c) => `&#${c.charCodeAt(0)};`).replace(/[\x00-\x1f]/g, ' ');

export function ghiSvg(ds: Hinh[], le = 0): string {
  const k = khungCua(ds) ?? { x: 0, y: 0, w: 100, h: 100 };
  const [x, y, w, h] = [k.x - le, k.y - le, k.w + 2 * le, k.h + 2 * le].map((n) => +n.toFixed(4));
  const dong = ds.map((q) =>
    `<path data-ds-ten="${thoat(q.ten)}" data-ds-mau="${q.mau}" data-ds-hinh="${thoat(JSON.stringify(q.dang))}" d="${chuoiD(thanhDuong(q.dang))}" fill="none" stroke="${MAU[q.mau].hex}" stroke-width="0.0762"/>`);
  return `<?xml version="1.0" encoding="UTF-8"?>\n<svg xmlns="http://www.w3.org/2000/svg" width="${w}mm" height="${h}mm" viewBox="${x} ${y} ${w} ${h}" data-ds-file="1">\n${dong.join('\n')}${dong.length ? '\n' : ''}</svg>\n`;
}

function docDang(t: string | null): Dang {
  const o = JSON.parse(t ?? '');
  const so = (v: unknown, min: number) => {
    if (typeof v !== 'number' || !Number.isFinite(v) || v < min || Math.abs(v) > 1e5) throw new Error('số sai');
    return v;
  };
  const k = { x: so(o.x, -1e5), y: so(o.y, -1e5), w: so(o.w, 1e-6), h: so(o.h, 1e-6) };
  if (o.loai === 'cn') return { loai: 'cn', ...k, r: so(o.r, 0) };
  if (o.loai === 'tron') return { loai: 'tron', ...k };
  throw new Error('loại hình lạ');
}

/**
 * Đọc file do DS File ghi. Gặp thứ không hiểu thì báo lỗi, không bỏ qua:
 * mở thiếu rồi lưu đè sẽ làm mất hình trong file gốc.
 */
export function docSvg(chu: string): Hinh[] {
  const goc = new DOMParser().parseFromString(chu, 'image/svg+xml').documentElement;
  if (goc.localName !== 'svg') throw new Error('File này không phải .svg hoặc đã bị hỏng.');
  const ban = goc.getAttribute('data-ds-file');
  if (!ban) throw new Error('File .svg này do phần mềm khác tạo. Chặng này DS File mới mở được file do chính nó lưu.');
  if (ban !== '1') throw new Error('File này được lưu bằng DS File bản mới hơn. Tải lại trang rồi mở lại.');
  return [...goc.children].map((e) => {
    const mau = e.getAttribute('data-ds-mau') as MauId;
    let dang: Dang;
    try {
      if (e.localName !== 'path' || !Object.hasOwn(MAU, mau) || e.hasAttribute('transform')) throw new Error();
      dang = docDang(e.getAttribute('data-ds-hinh'));
      if (e.getAttribute('d') !== chuoiD(thanhDuong(dang))) throw new Error();
    } catch {
      throw new Error('File này đã bị sửa bằng phần mềm khác nên DS File không mở, để tránh làm mất hình.');
    }
    return { id: crypto.randomUUID(), ten: e.getAttribute('data-ds-ten') || 'Hình', mau, dang };
  });
}
