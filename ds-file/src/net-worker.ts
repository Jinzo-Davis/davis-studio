// Tách nét ở luồng riêng để kéo thanh chỉnh không bị khựng.
import { tachNet, type AnhTho, type TuyChonNet } from '../../loi/tach-net';

addEventListener('message', (e: MessageEvent<{ anh: AnhTho; chon: TuyChonNet }>) => {
  try { postMessage({ kq: tachNet(e.data.anh, e.data.chon) }); } catch (x) { postMessage({ loi: String(x) }); }
});
