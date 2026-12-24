// Đọc .cdr trong luồng riêng: file lớn không làm đứng app, file hỏng chỉ dừng luồng này.
import tao, { type ModuleCdr } from '../cdr/cdr.mjs';

let m: Promise<ModuleCdr> | null = null;
addEventListener('message', async (e: MessageEvent<ArrayBuffer>) => {
  try {
    const M = await (m ??= tao()), b = new Uint8Array(e.data), p = M._malloc(b.length);
    if (!p) throw new Error('hết bộ nhớ');
    M.HEAPU8.set(b, p);
    const chu = M.UTF8ToString(M._docCdr(p, b.length));
    M._free(p);
    postMessage({ chu, nho: M.HEAPU8.length });
  } catch (x) { postMessage({ loi: String(x) }); }
});
