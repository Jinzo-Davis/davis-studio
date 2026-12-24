// Kiểm dữ liệu khách gửi lên. Không tin thứ gì từ trình duyệt: chỉ chép lại đúng các trường biết trước, trong giới hạn.
export class LoiKhach extends Error { constructor(ma, ghi, tt = 400) { super(ghi); this.ma = ma; this.tt = tt; } }
const sai = (s) => { throw new LoiKhach('sai', s); };
const so = (v, a, b, md) => (v === undefined ? md : typeof v === 'number' && Number.isFinite(v) && v >= a && v <= b ? +v.toFixed(4) : sai('Số liệu chỉnh sửa không đúng.'));
/** Bỏ ký tự điều khiển và ký tự đảo chiều chữ; giữ xuống dòng khi cho phép. */
export const sach = (v, dai, nhieuDong = false) => {
  if (typeof v !== 'string') return '';
  const s = v.normalize('NFC').replace(/\r\n?/g, '\n').replace(/[\u0000-\u0009\u000b-\u001f\u007f-\u009f\u200b\u200e\u200f\u202a-\u202e\u2066-\u2069\ufeff]/g, '');
  return [...(nhieuDong ? s : s.replace(/\n/g, ' '))].slice(0, dai).join('').trim();
};
const chu = (v) => { const s = sach(v, 200, true); if (!s) sai('Dòng chữ khắc đang trống.'); if (s.split('\n').length > 6) sai('Chữ khắc tối đa 6 dòng.'); return s; };
const font = (o) => (o && typeof o === 'object' && /^[\w.:-]{1,80}$/.test(o.id) ? { id: o.id, ten: sach(o.ten, 100) } : sai('Kiểu chữ không đúng.'));
const mang = (v, n) => (v === undefined ? [] : Array.isArray(v) && v.length <= n ? v : sai('Quá nhiều chỉnh sửa trong một lần gửi.'));

export function kiemSua(v) {
  const o = v && typeof v === 'object' ? v : {};
  return {
    doi: mang(o.doi, 200).map((d) => {
      if (!d || typeof d.k !== 'string' || !d.k || d.k.length > 200) sai('Phần chỉnh sửa không đúng.');
      return {
        k: d.k, dx: so(d.dx, -2000, 2000, 0), dy: so(d.dy, -2000, 2000, 0), ti: so(d.ti, 0.1, 10, 1), xoay: so(d.xoay, -360, 360, 0),
        ...(d.bo === true ? { bo: true } : {}), ...(d.tam === true ? { tam: true } : {}),
        ...(d.nd !== undefined ? { nd: chu(d.nd) } : {}), ...(d.font !== undefined ? { font: font(d.font) } : {}),
      };
    }),
    them: mang(o.them, 20).map((t) => ({ nd: chu(t?.nd), font: font(t?.font), co: so(t?.co, 0.5, 200, 5), x: so(t?.x, -5000, 5000, 0), y: so(t?.y, -5000, 5000, 0), xoay: so(t?.xoay, -360, 360, 0) })),
  };
}
/** Ảnh khách gửi kèm: chỉ nhận JPEG, PNG, WebP thật (xem byte đầu, không tin tên file). */
export function kiemAnh(v) {
  if (v === undefined || v === null || v === '') return null;
  if (typeof v !== 'string' || v.length > 1_200_000 || !/^[A-Za-z0-9+/]+={0,2}$/.test(v)) sai('Ảnh gửi kèm quá nặng hoặc không đúng.');
  const b = Buffer.from(v, 'base64'), d = b.subarray(0, 12).toString('latin1');
  if (b.length > 900_000 || !(d.startsWith('\xff\xd8\xff') || d.startsWith('\x89PNG\r\n\x1a\n') || (d.startsWith('RIFF') && d.endsWith('WEBP')))) sai('Ảnh gửi kèm quá nặng hoặc không đúng.');
  return b;
}
export const chuanSdt = (s) => (typeof s === 'string' && s.length <= 40 ? s.replace(/^\s*(\+|00)84/, '0').replace(/[^0-9]/g, '') : '');
export const chuanMa = (s) => (typeof s === 'string' && s.length <= 60 ? s.normalize('NFD').replace(/[\u0300-\u036f]/g, '').replace(/đ/gi, 'D').toUpperCase().replace(/[^A-Z0-9-]+/g, '').replace(/^-+/, '') : '');
/** Bản vẽ gửi cho khách: bỏ hình ẩn, ghi chú cho thợ và tên lớp nội bộ. Mỗi hình nằm trên một dòng. */
export const boNoiBo = (svg) => svg.split('\n').filter((d) => !(d.startsWith('<path') && (d.includes(' display="none"') || d.includes('&#34;ghiChu&#34;:true')))).map((d) => d.replace(/ data-ds-(ten|giong)="[^"]*"/g, '')).join('\n');
