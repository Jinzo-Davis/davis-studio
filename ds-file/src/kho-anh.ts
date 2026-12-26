// Ảnh đặt trên bản vẽ để đo và vẽ theo. Chỉ nằm trong máy này, không đưa lên máy chủ và không có trong file bản vẽ.
import type { DuongCon } from '../../loi/hinh-hoc';
import { dpiAnh } from '../../loi/co-anh';
import { toi } from './dang-nhap';
import { khoDoc, khoGhi, khoGhiChac, khoKhoa, khoXoa } from './tep';

/** Ô ảnh tính theo mm khi chưa xoay; `quay` là độ xoay quanh tâm, ngược chiều kim đồng hồ như các hình khác. */
export interface AnhNen { id: string; goc: string; ten: string; x: number; y: number; w: number; h: number; quay: number; mo: number; /** Đã đúng cỡ thật. */ that?: boolean; khoa?: boolean; an?: boolean; /** Phần giữ lại sau khi cắt, theo tỉ lệ 0 đến 1 của ảnh gốc. Ảnh gốc còn nguyên nên bỏ cắt được. */ cat?: { x: number; y: number; w: number; h: number }; /** Đường viền sau khi cắt theo một hình, tính theo ô ảnh từ 0 đến 1; không có là chữ nhật. */ vien?: DuongCon[]; /** Lật ngang, trước khi xoay. */ lat?: boolean; nhom?: string }
interface Nha { luc: number; anh: AnhNen[] }
/** Ảnh lớn hơn thì thu lại cho nhẹ, vẫn đủ nét để đo ảnh scan khổ A4. */
const CANH = 3600, NGAY = 86_400_000, GIU = 60 * NGAY;

const nguon = new Map<string, string | 'loi' | 'cho'>();
/** Địa chỉ ảnh để hiện; chưa tải xong thì trả 'cho' rồi gọi `xong` khi có. */
export function diaChi(goc: string, xong: () => void): string | 'loi' | 'cho' {
  const c = nguon.get(goc);
  if (c) return c;
  nguon.set(goc, 'cho');
  void docGoc(goc).then((b) => { nguon.set(goc, b ? URL.createObjectURL(b) : 'loi'); }, () => { nguon.set(goc, 'loi'); }).then(xong);
  return 'cho';
}
export const docGoc = async (goc: string) => (await khoDoc<{ luc: number; anh: Blob }>(`anhgoc:${goc}`))?.anh;

/** Cất ảnh vào máy. `mm` là bề rộng thật nếu file có ghi độ phân giải của máy scan. */
export async function catAnh(f: Blob): Promise<{ goc: string; w: number; h: number; mm: number | null }> {
  const b = await createImageBitmap(f).catch(() => { throw new Error('Không đọc được ảnh này. Dùng ảnh JPG, PNG hoặc WebP; ảnh HEIC của iPhone thì đổi sang JPG trước.'); });
  const { width: w, height: h } = b, k = Math.min(1, CANH / Math.max(w, h)), goc = crypto.randomUUID();
  let anh = f;
  try {
    if (k < 1) {
      const c = new OffscreenCanvas(Math.round(w * k), Math.round(h * k)), g = c.getContext('2d')!;
      g.imageSmoothingQuality = 'high';
      g.drawImage(b, 0, 0, c.width, c.height);
      anh = await c.convertToBlob({ type: 'image/webp', quality: 0.92 });
    } else anh = new Blob([await f.arrayBuffer()], { type: f.type }); // tách khỏi file trên ổ, để file gốc bị xóa vẫn còn
  } finally { b.close(); }
  await khoGhiChac(`anhgoc:${goc}`, { luc: Date.now(), anh }).catch(() => { throw new Error('Máy không còn chỗ để cất ảnh này. Dọn bớt ổ cứng rồi thử lại.'); });
  nguon.set(goc, URL.createObjectURL(anh));
  // Ảnh dọc chụp ngang thì cỡ sau khi mở đã xoay đúng; độ phân giải hai chiều như nhau nên vẫn dùng được.
  const dpi = dpiAnh(await f.arrayBuffer());
  return { goc, w, h, mm: dpi && (Math.max(w, h) / dpi) * 25.4 <= 2000 ? (w / dpi) * 25.4 : null };
}

// ---- Ảnh đi theo đơn, file trong kho hoặc mẫu demo, riêng từng tài khoản
interface CoNha { don?: { ma: string }; kho?: { id: string }; demo?: { id: string } }
const nhaCua = (b: CoNha) => { const n = b.don ? `don:${b.don.ma}` : b.kho ? `kho:${b.kho.id}` : b.demo ? `demo:${b.demo.id}` : ''; return n && `anhcua:${toi?.uid ?? ''}:${n}`; };
/** Danh sách đã ghi gần nhất của từng nhà, để chỉ ghi khi có đổi. */
const daGhi = new Map<string, AnhNen[]>();
export async function docNha(b: CoNha): Promise<AnhNen[]> {
  const k = nhaCua(b);
  if (!k) return [];
  const n = await khoDoc<Nha>(k).catch(() => undefined), anh = n?.anh ?? [];
  daGhi.set(k, anh);
  if (n && Date.now() - n.luc > NGAY) await khoGhi(k, { ...n, luc: Date.now() }).catch(() => {});
  return anh;
}
export async function ghiNha(b: CoNha & { anh: AnhNen[] }): Promise<void> {
  const k = nhaCua(b);
  if (!k || daGhi.get(k) === b.anh || (!b.anh.length && !daGhi.get(k)?.length)) return;
  daGhi.set(k, b.anh);
  if (b.anh.length) await khoGhiChac(k, { luc: Date.now(), anh: b.anh } satisfies Nha); else await khoXoa(k);
}
/** Bỏ ảnh của bản vẽ hơn 60 ngày không mở, và ảnh gốc không còn bản vẽ nào dùng. */
export async function donAnh() {
  const khoa = (await khoKhoa()).map(String), con = new Set<string>(), nay = Date.now();
  if (!khoa.some((k) => k.startsWith('anhgoc:'))) return;
  for (const k of khoa) if (/^(anhcua|nhap|cu):/.test(k)) {
    const n = await khoDoc<Partial<Nha>>(k);
    if (k.startsWith('anhcua:') && nay - (n?.luc ?? 0) > GIU) { await khoXoa(k); continue; }
    n?.anh?.forEach((a) => con.add(a.goc));
  }
  for (const k of khoa) if (k.startsWith('anhgoc:') && !con.has(k.slice(7))) { const n = await khoDoc<{ luc: number }>(k); if (n && nay - n.luc > NGAY) await khoXoa(k); }
}
