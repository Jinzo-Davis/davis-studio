// Kho font: font có sẵn trong app và font của xưởng. File font được nhớ trong máy để dùng khi mất mạng.
import type { BangMa } from '../../loi/bang-ma';
import type { PhongChu } from '../../loi/chu';
import SAN from './font-san.json';
import { khoDoc, khoGhi } from './tep';

export interface FontMeta {
  id: string; ho: string; dam: boolean; nghieng: boolean; loai: string; duDau: boolean;
  tep?: string; wght?: number;
  /** Chỉ font xưởng: bảng mã, người thêm, số phần trên máy chủ. */
  bang?: BangMa; tenCua?: string; phan?: number;
}
export const LOAI_FONT: Record<string, string> = { classic: 'Cổ điển', modern: 'Hiện đại', bold: 'Đậm', script: 'Viết tay', mono: 'Máy chữ', xuong: 'Của xưởng' };
let xuong: FontMeta[] = [], taiXuong: (f: FontMeta) => Promise<ArrayBuffer> = () => Promise.reject(new Error('Chưa kết nối được kho font của xưởng.'));
export const moiFont = (): FontMeta[] => [...xuong, ...SAN];
export const timFont = (id: string) => moiFont().find((f) => f.id === id);
/** Font cùng họ, gần với kiểu đậm/nghiêng cần nhất. */
export const kieuGan = (ho: string, dam: boolean, nghieng: boolean) =>
  moiFont().filter((f) => f.ho === ho).sort((a, b) => lech(a, dam, nghieng) - lech(b, dam, nghieng))[0] as FontMeta | undefined;
/** Font miễn phí có bề rộng từng chữ bằng Arial. */
export const THAY_ARIAL = 'Liberation Sans';
const LA_ARIAL = /^(arial|arialmt|helvetica)$/;
/** Font cùng tên với font ghi trong file .cdr. Chỉ Arial và Helvetica có font thay, còn lại không có thì thôi. */
export function timTheoTen(ten: string, dam: boolean, nghieng: boolean): FontMeta | undefined {
  const gon = (s: string) => s.toLowerCase().replace(/[\s_-]+/g, ''), co = (t: string) => moiFont().find((f) => gon(f.ho) === gon(t))?.ho;
  const ngan = ten.replace(/([\s_-]+(bold|italic|regular))+$/i, ''), ho = co(ten) ?? co(ngan) ?? (LA_ARIAL.test(gon(ngan)) ? THAY_ARIAL : undefined);
  return ho === undefined ? undefined : kieuGan(ho, dam || /bold/i.test(ten.slice(ngan.length)), nghieng || /italic/i.test(ten.slice(ngan.length)));
}
const lech = (f: FontMeta, dam: boolean, nghieng: boolean) => (f.dam === dam ? 0 : 1) + (f.nghieng === nghieng ? 0 : 2);

const da = new Map<string, PhongChu>(), dang = new Map<string, Promise<PhongChu>>();
export function datKhoXuong(ds: FontMeta[], tai: typeof taiXuong) {
  xuong = ds; taiXuong = tai;
  // Font .Vn có thể vừa có thêm font chữ hoa đi kèm.
  for (const [id, f] of da) if (f.bang === 'tcvn3') { da.delete(id); dang.delete(id); }
}

async function byte(f: FontMeta): Promise<ArrayBuffer> {
  const k = `font:${f.tep ?? f.id}`, cu = await khoDoc<ArrayBuffer>(k).catch(() => undefined);
  if (cu) return cu;
  let b: ArrayBuffer;
  if (f.tep) {
    const r = await fetch(`${import.meta.env.BASE_URL}font/${f.tep}`);
    if (!r.ok) throw new Error(`Không tải được font ${f.ho}.`);
    b = await r.arrayBuffer();
  } else b = await taiXuong(f);
  await khoGhi(k, b).catch(() => {});
  return b;
}
export const fontDaCo = (id: string) => da.get(id);
export function layFont(id: string, ten = ''): Promise<PhongChu> {
  let p = dang.get(id);
  if (!p) {
    p = (async () => {
      const f = timFont(id);
      if (!f) throw new Error(id.startsWith('thieu:') ? `Kho chưa có font ${ten}. Thêm font này vào kho hoặc chọn font khác.` : `Kho chưa có font ${ten}. Chữ vẫn hiện và xuất đúng, nhưng muốn sửa thì chọn font khác.`);
      const [{ PhongChu, laFontHoa }, b] = await Promise.all([import('../../loi/chu'), byte(f)]);
      const o = new PhongChu(b, { wght: f.wght, bang: f.bang });
      if (o.bang === 'tcvn3' && !laFontHoa(f.ho)) {
        const h = kieuGan(moiFont().find((q) => q.ho.toLowerCase() === `${f.ho.toLowerCase()}h`)?.ho ?? '', f.dam, f.nghieng);
        if (h) o.hoa = await layFont(h.id, h.ho);
      }
      da.set(id, o);
      return o;
    })().catch((e: Error) => {
      dang.delete(id);
      throw e instanceof TypeError ? new Error(`Không tải được font ${ten}. Kiểm tra mạng rồi thử lại.`) : e;
    });
    dang.set(id, p);
  }
  return p;
}
