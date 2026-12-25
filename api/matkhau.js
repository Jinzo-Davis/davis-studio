// Chủ xưởng tạo mật khẩu mới cho nhân viên. Mật khẩu chỉ trả về một lần, không lưu, không ghi nhật ký.
import { createSign, randomInt } from 'node:crypto';
import { Firestore } from '@google-cloud/firestore';

const QUAN_TRI = ['jinzo.davis@gmail.com']; // giống firebase/firestore.rules
const KHOA_WEB = 'AIzaSyBf0Et98G6wp-Y7ah7COC62CicveKgaO0o'; // khóa công khai, có sẵn trong trang web
const GIA_LAP = process.env.FIREBASE_AUTH_EMULATOR_HOST;
const GOC = GIA_LAP ? `http://${GIA_LAP}/identitytoolkit.googleapis.com` : 'https://identitytoolkit.googleapis.com';
class Loi extends Error { constructor(tt, ghi) { super(ghi); this.tt = tt; } }

let db, k;
function mo() {
  if (db) return;
  try { k = JSON.parse(process.env.FIREBASE_KHOA ?? ''); } catch { throw new Loi(503, 'Máy chủ chưa có chìa khóa FIREBASE_KHOA. Làm mục 6 trong docs/DS-FILE-FIREBASE.md.'); }
  db = new Firestore({ projectId: k.project_id, credentials: { client_email: k.client_email, private_key: k.private_key } });
}
async function goi(viec, body) {
  const r = await fetch(`${GOC}/v1/accounts:${viec}?key=${KHOA_WEB}`, { method: 'POST', headers: { 'content-type': 'application/json' }, body: JSON.stringify(body), signal: AbortSignal.timeout(8000) });
  const j = await r.json().catch(() => ({}));
  if (!r.ok) throw Object.assign(new Error(`${viec}: ${j.error?.message ?? r.status}`), { may: String(j.error?.message ?? '') });
  return j;
}
const nguoiCua = async (idToken) => (await goi('lookup', { idToken })).users?.[0];
/** Vé vào tài khoản, ký bằng chìa khóa của máy chủ. Chỉ dùng ngay trong hàm này, không trả ra ngoài. */
function ve(uid) {
  const b = (o) => Buffer.from(JSON.stringify(o)).toString('base64url'), nay = Math.floor(Date.now() / 1000);
  const t = `${b({ alg: 'RS256', typ: 'JWT' })}.${b({ iss: k.client_email, sub: k.client_email, aud: 'https://identitytoolkit.googleapis.com/google.identity.identitytoolkit.v1.IdentityToolkit', iat: nay, exp: nay + 60, uid })}`;
  return `${t}.${createSign('RSA-SHA256').update(t).sign(k.private_key, 'base64url')}`;
}
const matKhau = () => { const c = 'abcdefghjkmnpqrstuvwxyz23456789'; return Array.from({ length: 12 }, () => c[randomInt(c.length)]).join(''); };

async function datLai(req) {
  const the = /^Bearer (\S{20,4000})$/.exec(String(req.headers.authorization ?? ''))?.[1], uid = req.body?.uid;
  if (!the) throw new Loi(401, 'Đăng nhập lại rồi thử tiếp.');
  // Google kiểm thẻ đăng nhập: thẻ giả, hết hạn hoặc của tài khoản đã khóa đều bị từ chối.
  const chu = await nguoiCua(the).catch((e) => { if (e.may) throw new Loi(401, 'Phiên đăng nhập đã hết hạn. Đăng nhập lại rồi thử tiếp.'); throw e; });
  if (!chu || !QUAN_TRI.includes(String(chu.email).toLowerCase())) throw new Loi(403, 'Chỉ chủ xưởng tạo được mật khẩu mới.');
  if (typeof uid !== 'string' || !/^[\w-]{1,128}$/.test(uid)) throw new Loi(400, 'Yêu cầu không đúng.');
  const nv = (await db.collection('dsNhanVien').doc(uid).get()).data(), email = String(nv?.email ?? '').toLowerCase();
  if (!nv || !email) throw new Loi(404, 'Không thấy nhân viên này trong danh sách.');
  if (uid === chu.localId || QUAN_TRI.includes(email)) throw new Loi(403, 'Mật khẩu của chủ xưởng thì đổi ở mục Đổi mật khẩu.');
  const { idToken, isNewUser } = await goi('signInWithCustomToken', { token: ve(uid), returnSecureToken: true });
  // Danh sách còn tên nhưng tài khoản đã bị xóa: Google tạo tài khoản trống, phải bỏ đi.
  if (isNewUser) { await goi('delete', { idToken }); throw new Loi(404, 'Tài khoản đăng nhập của người này không còn. Tạo tài khoản mới.'); }
  if (String((await nguoiCua(idToken))?.email).toLowerCase() !== email) throw new Loi(409, 'Email trong danh sách không khớp tài khoản đăng nhập nên chưa đổi mật khẩu.');
  const mk = matKhau();
  await goi('update', { idToken, password: mk, returnSecureToken: false });
  return mk;
}

export default async function xuLy(req, res) {
  const tra = (tt, o) => { res.statusCode = tt; res.setHeader('content-type', 'application/json; charset=utf-8'); res.setHeader('cache-control', 'no-store'); res.end(JSON.stringify(o)); };
  try {
    if (req.method !== 'POST' || !/^application\/json/i.test(req.headers['content-type'] ?? '')) return tra(405, { ghi: 'Yêu cầu không đúng.' });
    mo();
    return tra(200, { mk: await datLai(req) });
  } catch (e) {
    if (e instanceof Loi) return tra(e.tt, { ghi: e.message });
    console.error('matkhau:', e?.code ?? '', String(e?.message ?? e).slice(0, 200));
    return tra(500, { ghi: 'Chưa tạo được mật khẩu mới. Thử lại sau ít phút.' });
  }
}
