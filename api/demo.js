// Cửa duy nhất để khách xem và xác nhận demo. Trình duyệt của khách không đọc được Firestore,
// chỉ gọi vào đây; mọi lần nhập số điện thoại + mã đơn đều bị đếm để chống dò.
import { createHash, createHmac, timingSafeEqual } from 'node:crypto';
import { gunzipSync, gzipSync } from 'node:zlib';
import { FieldValue, Firestore, Timestamp } from '@google-cloud/firestore';
import { boNoiBo, chuanMa, chuanSdt, kiemAnh, kiemSua, LoiKhach, sach } from './_kiem.js';

const PHUT = 60_000;
/** Số lần nhập sai cho phép. Khóa theo máy, theo từng đơn và theo từng số điện thoại. */
const GIOI_HAN = { may: [12, 15 * PHUT], don: [20, 60 * PHUT], sdt: [20, 60 * PHUT], gui: [40, 24 * 60 * PHUT] };
const PHIEN = 2 * 60 * PHUT;
const XEM_DUOC = ['dagui', 'dachot', 'dacat'];

let db, khoa;
function mo() {
  if (db) return;
  let k;
  try { k = JSON.parse(process.env.FIREBASE_KHOA ?? ''); } catch { throw new LoiKhach('chuamo', 'Mục xem demo đang được chuẩn bị. Bạn nhắn Davis để xem demo nhé.', 503); }
  khoa = createHash('sha256').update('davis-demo|' + k.private_key).digest();
  db = new Firestore({ projectId: k.project_id, credentials: { client_email: k.client_email, private_key: k.private_key } });
}
const ky = (s) => createHmac('sha256', khoa).update(s).digest('base64url');
const bang = (a, b) => { const x = createHash('sha256').update(a).digest(), y = createHash('sha256').update(b).digest(); return timingSafeEqual(x, y); };

function may(req) {
  const ip = String(req.headers['x-real-ip'] ?? req.headers['x-forwarded-for'] ?? '').split(',')[0].trim();
  // IPv6: một nhà mạng cấp cả dải /64 cho một máy.
  return ip.includes(':') ? ip.split(':').slice(0, 4).join(':') : ip || '?';
}
/** Cộng một lần thử trước khi kiểm tra, để gửi dồn nhiều yêu cầu cùng lúc cũng không vượt được. */
async function dem(ds) {
  const o = ds.map(([loai, v]) => ({ ref: db.collection('dsChan').doc(ky(`${loai}|${v}`)), n: GIOI_HAN[loai][0], ms: GIOI_HAN[loai][1] }));
  await db.runTransaction(async (t) => {
    const cu = await t.getAll(...o.map((x) => x.ref)), nay = Date.now();
    const moi = o.map((x, i) => { const d = cu[i].data(), con = d && d.het.toMillis() > nay; return { ...x, dem: con ? d.dem + 1 : 1, het: con ? d.het : Timestamp.fromMillis(nay + x.ms) }; });
    const qua = moi.find((x) => x.dem > x.n);
    if (qua) throw new LoiKhach('khoa', `Bạn thử quá nhiều lần. Chờ khoảng ${Math.max(1, Math.ceil((qua.het.toMillis() - nay) / PHUT))} phút rồi thử lại, hoặc nhắn Davis.`, 429);
    for (const x of moi) t.set(x.ref, { dem: x.dem, het: x.het });
    }).catch((e) => {
    // Quá nhiều yêu cầu chen nhau vào cùng một bộ đếm: chỉ xảy ra khi bị gửi dồn.
    if (e?.code === 10) throw new LoiKhach('khoa', 'Bạn thử quá nhiều lần. Chờ ít phút rồi thử lại, hoặc nhắn Davis.', 429);
    throw e;
  });
  return () => Promise.all(o.map((x) => x.ref.update({ dem: FieldValue.increment(-1) }))).catch(() => {});
}
async function donRac() {
  if (Math.random() > 0.1) return;
  const cu = await db.collection('dsChan').where('het', '<', Timestamp.now()).limit(20).get();
  await Promise.all(cu.docs.map((d) => d.ref.delete()));
}

const taoVe = (ma, sdt) => { const t = Buffer.from(JSON.stringify({ m: ma, s: ky('sdt|' + sdt), h: Date.now() + PHIEN })).toString('base64url'); return `${t}.${ky('ve|' + t)}`; };
function docVe(v) {
  const het = new LoiKhach('hetphien', 'Phiên xem đã hết hạn. Bạn nhập lại số điện thoại và mã đơn nhé.', 401);
  if (typeof v !== 'string' || v.length > 600) throw het;
  const [t, k] = v.split('.');
  if (!t || !k || !bang(k, ky('ve|' + t))) throw het;
  const o = JSON.parse(Buffer.from(t, 'base64url').toString());
  if (!(o.h > Date.now())) throw het;
  return o;
}
const dungVe = (d, ve) => { if (!d || !bang(ve.s, ky('sdt|' + d.sdt))) throw new LoiKhach('hetphien', 'Phiên xem đã hết hạn. Bạn nhập lại số điện thoại và mã đơn nhé.', 401); };
/** Dấu của bản khách đang nhìn: đổi bản vẽ hoặc đổi màu da đều ra dấu mới. */
const banCua = (s, d) => `${s.updateTime.toMillis()}.${ky('mau|' + d.mauDa).slice(0, 12)}`;

/** Những gì khách được thấy. Không có ghi chú nội bộ, người thiết kế hay số điện thoại. */
async function choKhach(ma, d) {
  const ra = { ma, khach: d.khach, mauDa: d.mauDa, tt: d.tt, web: d.web ? { viec: d.web.viec, luc: d.web.luc.toMillis(), ghiChu: d.web.ghiChu } : null };
  if (!XEM_DUOC.includes(d.tt)) return ra;
  const nd = db.collection('dsDon').doc(ma).collection('noiDung'), [demo, khach] = await Promise.all([nd.doc('demo').get(), d.web?.coSua ? nd.doc('khach').get() : null]);
  if (!demo.exists) throw new LoiKhach('sai', 'Demo của đơn này chưa sẵn sàng. Bạn nhắn Davis nhé.', 404);
  const svg = boNoiBo(gunzipSync(demo.get('b'), { maxOutputLength: 40_000_000 }).toString('utf8'));
  return { ...ra, ban: banCua(demo, d), b: gzipSync(svg).toString('base64'), ...(khach?.exists ? { sua: JSON.parse(khach.get('j')) } : {}) };
}

async function vao(req, q) {
  const sdt = chuanSdt(q.sdt), ma = chuanMa(q.ma);
  if (sdt.length < 9 || sdt.length > 15) throw new LoiKhach('sai', 'Số điện thoại chưa đúng.');
  if (ma.length < 2 || ma.length > 40) throw new LoiKhach('sai', 'Mã đơn chưa đúng.');
  const traLai = await dem([['may', may(req)], ['don', ma], ['sdt', sdt]]);
  const s = await db.collection('dsDon').doc(ma).get();
  // Sai mã và sai số trả lời y như nhau, để không dò được mã nào có thật.
  if (!bang(s.exists ? s.get('sdt') : '-', sdt)) throw new LoiKhach('khongkhop', 'Số điện thoại và mã đơn chưa khớp. Bạn kiểm tra lại giúp Davis nhé.', 404);
  await traLai();
  donRac().catch(() => {});
  return { ve: taoVe(ma, sdt), don: await choKhach(ma, s.data()) };
}

async function gui(q) {
  const ve = docVe(q.ve), chot = q.viec === 'chot', sua = kiemSua(q.sua), ghiChu = sach(q.ghiChu, 1000, true), anh = kiemAnh(q.anh), coSua = sua.doi.length + sua.them.length > 0;
  if (chot && (ghiChu || anh || sua.doi.some((d) => d.tam))) throw new LoiKhach('sai', 'Còn yêu cầu cần Davis chỉnh nên chưa xác nhận được. Bạn bấm Gửi yêu cầu sửa.');
  if (!chot && !coSua && !ghiChu && !anh) throw new LoiKhach('sai', 'Bạn chưa ghi yêu cầu hoặc chỉnh gì.');
  if (chot && q.dongY !== true) throw new LoiKhach('sai', 'Bạn cần đánh dấu đã kiểm tra kĩ trước khi xác nhận.');
  await dem([['gui', ve.m]]);
  const ref = db.collection('dsDon').doc(ve.m), nd = ref.collection('noiDung'), j = JSON.stringify(sua);
  if (j.length > 60_000) throw new LoiKhach('sai', 'Quá nhiều chỉnh sửa trong một lần gửi.');
  await db.runTransaction(async (t) => {
    const [s, demo] = await t.getAll(ref, nd.doc('demo')), d = s.data();
    dungVe(d, ve);
    if (d.tt === 'dachot' || d.tt === 'dacat') throw new LoiKhach('dachot', 'Demo này đã được xác nhận trước đó.', 409);
    if (d.tt !== 'dagui' || !demo.exists) throw new LoiKhach('doi', 'Davis đang chỉnh demo này. Bạn tải lại để xem trạng thái mới.', 409);
    // Khách phải xác nhận đúng bản vẽ và đúng màu da đang nhìn thấy. Gửi yêu cầu sửa thì chỉ cần đúng bản vẽ.
    const nay = banCua(demo, d), cu = typeof q.ban === 'string' ? q.ban : '';
    if (chot ? nay !== cu : nay.split('.')[0] !== cu.split('.')[0]) throw new LoiKhach('doi', 'Davis vừa cập nhật demo. Bạn xem lại bản mới rồi xác nhận nhé.', 409);
    const luc = FieldValue.serverTimestamp();
    t.update(ref, { tt: chot ? 'dachot' : 'cansua', web: { viec: chot ? 'chot' : 'sua', luc, coSua, ghiChu, coAnh: !!anh }, sua: 'khach', tenSua: 'Khách', luc });
    t.set(nd.doc('khach'), { j });
    if (anh) t.set(nd.doc('anhKhach'), { b: anh }); else t.delete(nd.doc('anhKhach'));
    // Khi khách chốt, giữ luôn bản demo lúc đó để đối chiếu về sau.
    t.set(ref.collection('lichSu').doc(), { viec: chot ? 'chot' : 'sua', luc, j, ghiChu, coAnh: !!anh, ...(chot ? { b: demo.get('b'), mauDa: d.mauDa } : {}) });
  });
  return { don: await choKhach(ve.m, (await ref.get()).data()) };
}

async function xem(q) {
  const ve = docVe(q.ve), d = (await db.collection('dsDon').doc(ve.m).get()).data();
  dungVe(d, ve);
  return { don: await choKhach(ve.m, d) };
}

export default async function handler(req, res) {
  res.setHeader('Cache-Control', 'no-store');
  res.setHeader('X-Content-Type-Options', 'nosniff');
  const tra = (tt, o) => { res.statusCode = tt; res.setHeader('Content-Type', 'application/json; charset=utf-8'); res.end(JSON.stringify(o)); };
  try {
    if (req.method !== 'POST' || !/^application\/json/i.test(req.headers['content-type'] ?? '')) return tra(405, { loi: 'sai', ghi: 'Yêu cầu không đúng.' });
    if (Number(req.headers['content-length'] ?? 0) > 1_500_000) return tra(413, { loi: 'sai', ghi: 'Dữ liệu gửi lên quá nặng.' });
    let q;
    try { q = req.body; } catch { q = null; }
    if (!q || typeof q !== 'object') return tra(400, { loi: 'sai', ghi: 'Yêu cầu không đúng.' });
    mo();
    if (q.viec === 'vao') return tra(200, await vao(req, q));
    if (q.viec === 'xem') return tra(200, await xem(q));
    if (q.viec === 'sua' || q.viec === 'chot') return tra(200, await gui(q));
    return tra(400, { loi: 'sai', ghi: 'Yêu cầu không đúng.' });
  } catch (e) {
    if (e instanceof LoiKhach) return tra(e.tt, { loi: e.ma, ghi: e.message });
    // Không trả chi tiết lỗi máy chủ ra ngoài, và không ghi số điện thoại vào nhật ký.
    console.error('demo:', e?.code ?? '', String(e?.message ?? e).slice(0, 300));
    return tra(500, { loi: 'may', ghi: 'Máy chủ đang bận. Bạn thử lại sau ít phút nhé.' });
  }
}
