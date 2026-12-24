// Bốn màu quy ước của xưởng và dải màu thêm. RDWorks tách lớp theo màu nên CMYK phải thuần tuyệt đối.
export type MauQuyUoc = 'do' | 'den' | 'xanh' | 'hong';
/** Màu quy ước, hoặc mã `#rrggbb` cho màu ngoài quy ước. */
export type MauId = MauQuyUoc | `#${string}`;

export interface Mau {
  ten: string;
  dung: string;
  /** Mã RGB libcdr sinh ra từ bảng CMYK của Corel; cũng là màu trên màn hình và trong .svg. */
  hex: string;
  cmyk: [number, number, number, number];
  lop: string;
  aci: number;
}

export const MAU: Record<MauQuyUoc, Mau> = {
  do: { ten: 'Đỏ', dung: 'Cắt viền ngoài', hex: '#e30016', cmyk: [0, 1, 1, 0], lop: 'DO', aci: 1 },
  den: { ten: 'Đen', dung: 'Cắt trước, lỗ', hex: '#1b1918', cmyk: [0, 0, 0, 1], lop: 'DEN', aci: 7 },
  xanh: { ten: 'Xanh lá', dung: 'Khắc', hex: '#009035', cmyk: [1, 0, 1, 0], lop: 'XANH', aci: 3 },
  hong: { ten: 'Hồng', dung: 'Vật liệu khác', hex: '#e30079', cmyk: [0, 1, 0, 0], lop: 'HONG', aci: 6 },
};

export const MAU_IDS = Object.keys(MAU) as MauQuyUoc[];

/** Dải màu ngoài quy ước: mã, tên, CMYK phần trăm, số màu AutoCAD cho .dxf. Không có màu nào trùng CMYK với bốn màu quy ước. */
const DAI: [string, string, [number, number, number, number], number][] = [
  ['#ffffff', 'Trắng', [0, 0, 0, 0], 255], ['#56585a', 'Xám đậm', [0, 0, 0, 80], 251], ['#96989a', 'Xám', [0, 0, 0, 50], 8], ['#c5c6c8', 'Xám nhạt', [0, 0, 0, 30], 9],
  ['#1f1b4e', 'Xanh navy', [100, 100, 0, 50], 176], ['#393185', 'Xanh dương', [100, 100, 0, 0], 5], ['#0071bc', 'Xanh biển', [100, 50, 0, 0], 150], ['#00a0e3', 'Xanh da trời', [100, 0, 0, 0], 4], ['#94d8f6', 'Xanh da trời nhạt', [40, 0, 0, 0], 141],
  ['#00a99d', 'Xanh ngọc', [100, 0, 50, 0], 130], ['#00572a', 'Xanh lá đậm', [100, 0, 100, 50], 96], ['#6b7a2c', 'Xanh rêu', [30, 0, 80, 50], 56], ['#a5c500', 'Xanh chuối', [40, 0, 100, 0], 60],
  ['#ffed00', 'Vàng', [0, 0, 100, 0], 2], ['#fff6a5', 'Vàng nhạt', [0, 0, 50, 0], 51], ['#fbba00', 'Vàng cam', [0, 30, 100, 0], 40], ['#ef7f1a', 'Cam', [0, 60, 100, 0], 30],
  ['#7a3d10', 'Nâu', [0, 60, 100, 50], 34], ['#b98a5e', 'Nâu nhạt', [0, 30, 50, 30], 33], ['#f5dcc0', 'Kem', [0, 10, 30, 0], 31],
  ['#7d0a10', 'Đỏ đô', [0, 100, 100, 50], 14], ['#f3a78c', 'Hồng da', [0, 40, 40, 0], 21], ['#f6b2cb', 'Hồng nhạt', [0, 40, 0, 0], 221], ['#a2198b', 'Tím hồng', [40, 100, 0, 0], 210], ['#7b4a9c', 'Tím', [60, 80, 0, 0], 200], ['#a79bcb', 'Tím nhạt', [40, 40, 0, 0], 191],
];
const NGOAI = 'Ngoài quy ước';
export const DAI_MAU = DAI.map(([id, ten]) => ({ id: id as MauId, ten }));
const dai = new Map<string, Mau>(DAI.map(([hex, ten, c, aci]) => [hex, { ten, dung: NGOAI, hex, cmyk: c.map((v) => v / 100) as Mau['cmyk'], lop: `MAU_${hex.slice(1).toUpperCase()}`, aci }]));
export const laQuyUoc = (m: string): m is MauQuyUoc => Object.hasOwn(MAU, m);
export const laMau = (m: unknown): m is MauId => typeof m === 'string' && (laQuyUoc(m) || /^#[0-9a-f]{6}$/.test(m));
const cmykTu = (hex: string): Mau['cmyk'] => {
  const v = [1, 3, 5].map((i) => parseInt(hex.slice(i, i + 2), 16) / 255), k = 1 - Math.max(...v);
  return k > 1 - 1e-9 ? [0, 0, 0, 1] : ([...v.map((c) => (1 - c - k) / (1 - k)), k] as Mau['cmyk']);
};
export function mauCua(m: MauId): Mau {
  if (laQuyUoc(m)) return MAU[m];
  let r = dai.get(m);
  if (!r) dai.set(m, (r = { ten: `Màu ${m}`, dung: NGOAI, hex: m, cmyk: cmykTu(m), lop: `MAU_${m.slice(1).toUpperCase()}`, aci: 0 }));
  return r;
}
/** Màu tự chọn có CMYK trùng một màu đã có thì lấy luôn màu đó, để không ra hai màu mà RDWorks gộp một. */
export function chuanMau(hex: string): MauId {
  const c = cmykTu(hex).map((v) => v.toFixed(4)).join();
  const co = [...MAU_IDS, ...DAI_MAU.map((d) => d.id)].find((m) => mauCua(m).cmyk.map((v) => v.toFixed(4)).join() === c);
  return co ?? (hex as MauId);
}
