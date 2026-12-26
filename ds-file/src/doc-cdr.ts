import type { KetQuaCdr, TimFont } from '../../loi/nhap-cdr';
import { layFont, timTheoTen } from './kho-font';

const GIOI_HAN = 90_000, NHO_TOI_DA = 400e6;
let tho: Worker | null = null, hang: Promise<unknown> = Promise.resolve();
const bo = () => { tho?.terminate(); tho = null; };

/** `anh`: nội dung từng ảnh đã thu nhẹ, null là không đọc được. */
export type DocCdr = KetQuaCdr & { anh: (Uint8Array<ArrayBuffer> | null)[] };
function chay(byte: ArrayBuffer, coAnh: boolean): Promise<DocCdr> {
  return new Promise((xong, loi) => {
    const w = (tho ??= new Worker(new URL('./cdr-worker.ts', import.meta.url), { type: 'module' }));
    const hong = (s: string) => { clearTimeout(hen); bo(); loi(new Error(s)); };
    const hen = setTimeout(() => hong('File này đọc quá lâu nên đã dừng. File có thể rất nặng hoặc bị hỏng.'), GIOI_HAN);
    w.onerror = () => hong('Không tải được phần đọc .cdr. Kiểm tra mạng rồi thử lại.');
    w.onmessage = (e: MessageEvent<{ chu?: string; anh?: DocCdr['anh']; loi?: string; nho?: number }>) => {
      const d = e.data;
      if (d.chu === undefined) return hong(/fetch|wasm|network/i.test(d.loi ?? '') ? 'Không tải được phần đọc .cdr. Kiểm tra mạng rồi thử lại.' : 'File .cdr này bị hỏng hoặc app chưa đọc được.');
      clearTimeout(hen);
      if (d.nho! > NHO_TOI_DA) bo();
      try { xong({ ...(JSON.parse(d.chu) as KetQuaCdr), anh: d.anh ?? [] }); } catch { hong('App chưa đọc được nội dung file .cdr này. Gửi file cho người quản lý app để kiểm tra.'); }
    };
    w.postMessage({ byte, coAnh });
  });
}
/** Đọc một file .cdr, `coAnh` thì lấy cả ảnh chèn trong file. Không đọc được thì báo cách làm trong Corel. */
export async function docCdr(byte: ArrayBuffer, coAnh = false): Promise<DocCdr> {
  const viec = hang.then(() => chay(byte, coAnh));
  hang = viec.catch(() => {});
  const kq = await viec;
  if (!kq.ban) throw new Error('File này không phải .cdr của CorelDRAW hoặc đã bị hỏng.');
  if (kq.loi) throw new Error(`File lưu bằng CorelDRAW bản ${kq.ban}, app chưa đọc được. Mở file trong Corel, bấm File, Save As, chọn Version 17.0 (X7) rồi mở lại bằng app.`);
  return kq;
}
export const timFontCdr: TimFont = async (ten, dam, nghieng) => {
  const f = timTheoTen(ten, dam, nghieng);
  return f ? { id: f.id, ten: f.ho, phong: await layFont(f.id, f.ho) } : null;
};
