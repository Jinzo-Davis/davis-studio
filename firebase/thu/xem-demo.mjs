// Thử tấn công api/demo.js trên máy giả lập Firestore: FIRESTORE_EMULATOR_HOST=127.0.0.1:8080 node firebase/thu/xem-demo.mjs
import assert from 'node:assert';
import { generateKeyPairSync } from 'node:crypto';
import { gunzipSync, gzipSync } from 'node:zlib';
import { Firestore, FieldValue } from '@google-cloud/firestore';
assert(process.env.FIRESTORE_EMULATOR_HOST, 'Chỉ chạy với máy giả lập.');
const { privateKey } = generateKeyPairSync('rsa', { modulusLength: 2048, privateKeyEncoding: { type: 'pkcs8', format: 'pem' }, publicKeyEncoding: { type: 'spki', format: 'pem' } });
const { default: cua } = await import('../../api/demo.js');
const db = new Firestore({ projectId: 'davis-studio' });
let ip = '1.1.1.1';
const goi = async (body, o = {}) => {
  let tt = 200, ra = ''; const h = {};
  await cua({ method: 'POST', headers: { 'content-type': 'application/json', 'x-real-ip': ip, ...o.h }, body, ...o.q }, { set statusCode(v) { tt = v; }, setHeader(k, v) { h[k] = v; }, end(s) { ra = s; } });
  return { tt, h, ...JSON.parse(ra), tho: ra };
};
const lam = async (ten, f) => { try { await f(); console.log('ok', ten); } catch (e) { console.error('SAI', ten, e.message); process.exitCode = 1; } };
const xoa = async () => { for (const c of ['dsDon', 'dsChan']) await db.recursiveDelete(db.collection(c)); };
const svg = '<?xml version="1.0"?>\n<svg xmlns="http://www.w3.org/2000/svg" data-ds-file="3">\n<path data-ds-id="a" data-ds-ten="Tên nội bộ" data-ds-mau="xanh" data-ds-hinh="{}" d="M0 0"/>\n<path data-ds-id="b" display="none" d="M9 9"/>\n<path data-ds-id="c" data-ds-hinh="{&#34;loai&#34;:&#34;chu&#34;,&#34;ghiChu&#34;:true}" d="M8 8"/>\n</svg>';
const tao = async (ma, o = {}) => {
  const r = db.doc(`dsDon/${ma}`);
  await r.set({ khach: 'Minh', sdt: '0907899890', mauDa: 'Đen mịn', ghiChu: 'GHI CHÚ NỘI BỘ', giao: 'u1', tenGiao: 'Vinh', tao: 'u1', tenTao: 'Vinh', taoLuc: FieldValue.serverTimestamp(), tt: 'dagui', thang: '', coCat: false, anh: Buffer.from([1]), sua: 'u1', tenSua: 'Vinh', luc: FieldValue.serverTimestamp(), ...o });
  await r.collection('noiDung').doc('demo').set({ b: gzipSync(svg) });
};
const dung = { viec: 'vao', sdt: '+84 907 899 890', ma: 'dv-1' };

await lam('chưa có khóa máy chủ thì báo nhẹ nhàng', async () => { const r = await goi(dung); assert.equal(r.tt, 503); assert.equal(r.loi, 'chuamo'); });
process.env.FIREBASE_KHOA = JSON.stringify({ project_id: 'davis-studio', client_email: 'x@y.z', private_key: privateKey });
await xoa(); await tao('DV-1'); await tao('DV-2', { sdt: '0911111111' }); await tao('DV-3', { tt: 'thietke' });
let ve, ban;
await lam('vào đúng, không lộ thông tin nội bộ', async () => {
  const r = await goi(dung); assert.equal(r.tt, 200, r.tho); ve = r.ve; ban = r.don.ban;
  assert(!/NỘI BỘ|Vinh|0907899890|u1/.test(r.tho)); assert.equal(r.h['Cache-Control'], 'no-store');
  const s = gunzipSync(Buffer.from(r.don.b, 'base64')).toString(); assert(!/Tên nội bộ|M9 9|M8 8/.test(s) && /M0 0/.test(s));
  assert(!Buffer.from(ve.split('.')[0], 'base64url').toString().includes('0907'));
});
await lam('sai mã và sai số trả lời y như nhau', async () => { const a = await goi({ ...dung, ma: 'KHONGCO' }), b = await goi({ ...dung, sdt: '0900000000' }); assert.equal(a.tho, b.tho); assert.equal(a.tt, 404); });
await lam('đang thiết kế thì chưa trả bản vẽ', async () => { const r = await goi({ ...dung, ma: 'DV-3' }); assert.equal(r.tt, 200); assert.equal(r.don.b, undefined); });
await lam('thứ lạ thay cho chữ', async () => { for (const x of [{ $ne: 1 }, ['a'], null, 5, '../dsNhanVien/x', 'a/b/c', '__x__', 'x'.repeat(1e5)]) { const r = await goi({ ...dung, ma: x }); assert(r.tt >= 400 && r.tt < 500, String(x).slice(0, 20) + r.tt); } for (const b of [null, 'x', undefined, 5]) assert.equal((await goi(b)).tt, 400); assert.equal((await goi(dung, { q: { method: 'GET' } })).tt, 405); assert.equal((await goi(dung, { h: { 'content-type': 'text/plain' } })).tt, 405); });
await xoa(); await tao('DV-1'); await tao('DV-2', { sdt: '0911111111' }); ban = (await goi(dung)).don.ban;
await lam('một máy dò dồn 60 lần cùng lúc: chỉ 12 lần được kiểm tra', async () => {
  ip = '2.2.2.2'; const r = await Promise.all(Array.from({ length: 60 }, (_, i) => goi({ viec: 'vao', sdt: '090000' + (1000 + i), ma: 'X' + i })));
  assert(r.every((x) => x.tt === 404 || x.tt === 429), String(r.map((x) => x.tt)));
  // Yêu cầu chen nhau bị từ chối thì không tính lượt. Dò tiếp cho tới khi bị khóa: tổng cộng vẫn chỉ 12 lượt.
  let sai = r.filter((x) => x.tt === 404).length;
  for (let i = 0; i < 15; i++) if ((await goi({ viec: 'vao', sdt: '0900002' + (100 + i), ma: 'Z' + i })).tt === 404) sai++;
  assert.equal(sai, 12); assert.equal((await goi(dung)).tt, 429);
});
await lam('nhiều máy cùng dò một số điện thoại vẫn bị khóa', async () => { let sai = 0; for (let i = 0; i < 30; i++) { ip = '3.3.3.' + i; if ((await goi({ viec: 'vao', sdt: '0922222222', ma: 'Y' + i })).tt === 404) sai++; } assert.equal(sai, 20); });
await lam('nhiều máy cùng dò một mã đơn vẫn bị khóa', async () => { let sai = 0; for (let i = 0; i < 30; i++) { ip = '4.4.4.' + i; if ((await goi({ viec: 'vao', sdt: '09333333' + (10 + i), ma: 'DV-2' })).tt === 404) sai++; } assert.equal(sai, 20); });
await lam('khách khác không bị ảnh hưởng', async () => { ip = '5.5.5.5'; for (let i = 0; i < 25; i++) assert.equal((await goi(dung)).tt, 200, 'lần ' + i); });
await lam('phiên giả, sửa phiên, đổi đơn trong phiên', async () => {
  const [t, k] = ve.split('.'), o = JSON.parse(Buffer.from(t, 'base64url')), gia = (x) => Buffer.from(JSON.stringify(x)).toString('base64url') + '.' + k;
  for (const v of [undefined, '', 'a.b', t, t + '.', gia({ ...o, m: 'DV-2' }), gia({ ...o, h: 9e15 }), {}, 'x'.repeat(1e4)]) assert.equal((await goi({ viec: 'xem', ve: v })).tt, 401, String(v).slice(0, 20));
});
const gui = (o) => goi({ viec: 'sua', ve, ban, ghiChu: 'đổi tên', ...o });
await lam('dữ liệu chỉnh sửa độc', async () => {
  const d = (x) => ({ doi: [{ k: 'a', ...x }] });
  for (const s of [d({ dx: 1e9 }), d({ dx: NaN }), d({ dx: '1' }), d({ ti: 0 }), d({ nd: '' }), d({ nd: 'a\n'.repeat(9) + 'b' }), d({ font: { id: '../x', ten: '' } }), { doi: 'x' }, { doi: Array(201).fill({ k: 'a' }) }, { them: Array(21).fill({ nd: 'a', font: { id: 'a' } }) }, { doi: [{ k: 5 }] }, { doi: [null] }, { them: [null] }]) assert.equal((await gui({ sua: s })).tt, 400, JSON.stringify(s).slice(0, 60));
  for (const a of ['<svg onload=x>', Buffer.from('<svg xmlns="http://www.w3.org/2000/svg"/>').toString('base64'), Buffer.from('GIF89a').toString('base64'), 'A'.repeat(1_300_000), {}]) assert.equal((await gui({ anh: a })).tt, 400);
  assert.equal((await db.doc('dsDon/DV-1').get()).get('tt'), 'dagui');
});
await lam('chốt khi chưa đồng ý, hoặc còn yêu cầu, hoặc bản cũ', async () => { assert.equal((await gui({ viec: 'chot', ghiChu: '' })).tt, 400); assert.equal((await gui({ viec: 'chot', dongY: true })).tt, 400); assert.equal((await gui({ viec: 'chot', ghiChu: '', dongY: true, ban: '1' })).tt, 409); });
await lam('xưởng đổi màu da thì khách phải xem lại mới chốt được, còn gửi yêu cầu thì vẫn được', async () => {
  await tao('DV-7'); const r = await goi({ ...dung, ma: 'DV-7' }), g = (o) => goi({ ve: r.ve, ban: r.don.ban, ...o });
  await db.doc('dsDon/DV-7').update({ mauDa: 'Đỏ đô' }); assert.equal((await g({ viec: 'chot', dongY: true })).tt, 409);
  const m = await g({ viec: 'xem' }); assert.equal(m.don.mauDa, 'Đỏ đô'); assert.equal((await g({ viec: 'chot', dongY: true, ban: m.don.ban })).tt, 200);
  assert.equal((await db.collection('dsDon/DV-7/lichSu').get()).docs[0].get('mauDa'), 'Đỏ đô');
  await tao('DV-6'); const k = await goi({ ...dung, ma: 'DV-6' }); await db.doc('dsDon/DV-6').update({ mauDa: 'Đỏ đô' }); assert.equal((await goi({ viec: 'sua', ve: k.ve, ban: k.don.ban, ghiChu: 'x' })).tt, 200);
});
await lam('chỉ lưu đúng các trường cho phép', async () => {
  const r = await gui({ viec: 'chot', ghiChu: '', dongY: true, tt: 'dacat', giao: 'x', sua: { doi: [{ k: 'a', dx: 1, nd: 'A\u202eB\u0000', x: '<img>' }], y: 1 } }); assert.equal(r.tt, 200, r.tho);
  const s = (await db.doc('dsDon/DV-1').get()).data(); assert.equal(s.tt, 'dachot'); assert.equal(s.giao, 'u1'); assert.equal(s.web.viec, 'chot');
  assert.equal((await db.doc('dsDon/DV-1/noiDung/khach').get()).get('j'), '{"doi":[{"k":"a","dx":1,"dy":0,"ti":1,"xoay":0,"nd":"AB"}],"them":[]}');
  const ls = await db.collection('dsDon/DV-1/lichSu').get(); assert.equal(ls.size, 1); assert(ls.docs[0].get('b')); assert.equal(r.don.sua.doi.length, 1);
});
await lam('chốt rồi thì không sửa, không chốt lại được', async () => { assert.equal((await gui({})).tt, 409); assert.equal((await gui({ viec: 'chot', ghiChu: '', dongY: true })).tt, 409); });
await lam('10 người bấm chốt cùng lúc: chỉ 1 lần được ghi', async () => { await tao('DV-9'); const r = await goi({ ...dung, ma: 'DV-9' }), k = await Promise.all(Array.from({ length: 10 }, () => goi({ viec: 'chot', ve: r.ve, ban: r.don.ban, dongY: true }))); assert.equal(k.filter((x) => x.tt === 200).length, 1); assert.equal((await db.collection('dsDon/DV-9/lichSu').get()).size, 1); });
await lam('xưởng đổi số điện thoại thì phiên cũ hết hiệu lực', async () => { await db.doc('dsDon/DV-1').update({ sdt: '0999999999' }); assert.equal((await goi({ viec: 'xem', ve })).tt, 401); });
await lam('đơn bị xóa thì phiên cũ hết hiệu lực', async () => { await db.recursiveDelete(db.doc('dsDon/DV-1')); assert.equal((await goi({ viec: 'xem', ve })).tt, 401); });
await xoa();
process.exit();
