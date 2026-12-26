// Danh sách ảnh trên bản vẽ khi đi theo file lên máy chủ: chỗ đặt, cỡ, phần cắt. Nội dung ảnh nằm riêng, theo mã `goc`.
import type { Diem, Doan, DuongCon } from './hinh-hoc';

/** Ô ảnh tính theo mm khi chưa xoay; `quay` là độ xoay quanh tâm, ngược chiều kim đồng hồ như các hình khác. */
export interface AnhNen { id: string; goc: string; ten: string; x: number; y: number; w: number; h: number; quay: number; mo: number; /** Đã đúng cỡ thật. */ that?: boolean; khoa?: boolean; an?: boolean; /** Phần giữ lại sau khi cắt, theo tỉ lệ 0 đến 1 của ảnh gốc. Ảnh gốc còn nguyên nên bỏ cắt được. */ cat?: { x: number; y: number; w: number; h: number }; /** Đường viền sau khi cắt theo một hình, tính theo ô ảnh từ 0 đến 1; không có là chữ nhật. */ vien?: DuongCon[]; /** Lật ngang, trước khi xoay. */ lat?: boolean; nhom?: string }

const MA = /^[0-9a-f-]{36}$/, TOI_DA = 400_000;
export const ghiDsAnh = (ds: AnhNen[]) => {
  const j = JSON.stringify(ds, (_, v: unknown) => (typeof v === 'number' ? +v.toFixed(6) + 0 : v));
  if (j.length > TOI_DA) throw Object.assign(new Error('Đường cắt của ảnh quá phức tạp. Cắt lại ảnh bằng hình đơn giản hơn.'), { name: 'DS' });
  return j;
};
const so = (v: unknown, min = -1e5, max = 1e5) => { if (typeof v !== 'number' || !Number.isFinite(v) || v < min || v > max) throw new Error('số sai'); return v; };
const diem = (o: any): Diem => ({ x: so(o.x), y: so(o.y) });
const doan = (s: any): Doan => { if (s.loai === 'L') return { loai: 'L', d: diem(s.d) }; if (s.loai === 'C') return { loai: 'C', a: diem(s.a), b: diem(s.b), d: diem(s.d) }; throw new Error('đoạn lạ'); };
const ma = (v: unknown) => { if (typeof v !== 'string' || !MA.test(v)) throw new Error('mã sai'); return v; };
/** Ảnh nào hỏng thì bỏ riêng ảnh đó: ảnh chỉ để nhìn, không ảnh hưởng nét cắt. */
export function docDsAnh(j: string): AnhNen[] {
  let ds: unknown;
  try { ds = JSON.parse(j); } catch { return []; }
  return !Array.isArray(ds) ? [] : ds.flatMap((a: any): AnhNen[] => {
    try {
      return [{
        id: ma(a.id), goc: ma(a.goc), ten: String(a.ten).slice(0, 80), x: so(a.x), y: so(a.y), w: so(a.w, 1e-6), h: so(a.h, 1e-6), quay: so(a.quay), mo: so(a.mo, 0, 1),
        ...(a.that ? { that: true } : {}), ...(a.khoa ? { khoa: true } : {}), ...(a.an ? { an: true } : {}), ...(a.lat ? { lat: true } : {}), ...(typeof a.nhom === 'string' && a.nhom ? { nhom: a.nhom.slice(0, 200) } : {}),
        ...(a.cat ? { cat: { x: so(a.cat.x, 0, 1), y: so(a.cat.y, 0, 1), w: so(a.cat.w, 1e-6, 1), h: so(a.cat.h, 1e-6, 1) } } : {}),
        ...(a.vien ? { vien: a.vien.map((p: any): DuongCon => ({ dau: diem(p.dau), kin: !!p.kin, doan: p.doan.map(doan) })) } : {}),
      }];
    } catch { return []; }
  });
}
/** Người khác vừa thêm ảnh sau lúc mình mở: giữ cả ảnh của họ. `co` là mã ảnh đã có trên máy chủ lúc mình mở. */
export const anhHoThem = (cuaMinh: AnhNen[], cuaHo: AnhNen[], co: string[]) => { const biet = new Set([...co, ...cuaMinh.map((a) => a.id)]); return cuaHo.filter((a) => !biet.has(a.id)); };
