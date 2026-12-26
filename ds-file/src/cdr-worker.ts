// Đọc .cdr trong luồng riêng: file lớn không làm đứng app, file hỏng chỉ dừng luồng này.
import tao, { type ModuleCdr } from '../cdr/cdr.mjs';
import { nenGoc } from './nen-anh';

let m: Promise<ModuleCdr> | null = null;
/** libcdr trả ảnh .bmp 32 bit, byte thứ tư không dùng nên đang bằng 0: ghi thành đục để trình duyệt nào cũng hiện. */
function duc(b: Uint8Array) { if (b[0] === 0x42 && b[1] === 0x4d && b[28] === 32 && b[30] === 0) for (let i = 57; i < b.length; i += 4) b[i] = 255; return b; }
addEventListener('message', async (e: MessageEvent<{ byte: ArrayBuffer; coAnh: boolean }>) => {
  try {
    const M = await (m ??= tao()), b = new Uint8Array(e.data.byte), p = M._malloc(b.length);
    if (!p) throw new Error('hết bộ nhớ');
    M.HEAPU8.set(b, p);
    const chu = M.UTF8ToString(M._docCdr(p, b.length)), anh: (Uint8Array<ArrayBuffer> | null)[] = [];
    M._free(p);
    if (e.data.coAnh) for (let i = 0, n; (n = M._coAnhCdr(i)); i++) { const q = M._anhCdr(i); anh.push(await nenGoc(new Blob([duc(M.HEAPU8.slice(q, q + n)) as Uint8Array<ArrayBuffer>])).catch(() => null)); }
    M._boAnhCdr();
    postMessage({ chu, anh, nho: M.HEAPU8.length });
  } catch (x) { postMessage({ loi: String(x) }); }
});
