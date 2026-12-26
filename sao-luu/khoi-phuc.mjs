// Đưa một bản sao lưu lên một dự án Firebase MỚI, còn trống. Không chạy được trên dự án đã có dữ liệu.
// node khoi-phuc.mjs <thư mục sao lưu> <file chìa khóa của dự án mới> [bo-YYYY-MM/dem-….json] ; mã khôi phục nhập khi được hỏi.
import { createSign, randomBytes } from 'node:crypto';
import { readdir, readFile } from 'node:fs/promises';
import { join } from 'node:path';
import { createInterface } from 'node:readline/promises';
import { hatTuMa, khoaTuHat, tu64 } from '../loi/khoa-sao-luu';
import { cacDem, dungDem, moKho, s, STUDIO } from '../loi/bo-sao-luu';

const THU = process.env.SAO_LUU_THU, THU_VE = process.env.SAO_LUU_THU_AUTH, GCS = process.env.SAO_LUU_THU_ANH ?? 'https://storage.googleapis.com';
const [, , O, pKhoa, chon] = process.argv;
const dung = (s) => { console.error(s); process.exit(1); };
if (!O || !pKhoa) dung('Cách dùng: node khoi-phuc.mjs <thư mục sao lưu> <file chìa khóa của dự án mới> [bo-YYYY-MM/dem-….json]');
const khoa = JSON.parse(await readFile(pKhoa, 'utf8')), goc = `projects/${khoa.project_id}/databases/(default)/documents`;
const FS = THU ? `${THU}/v1` : 'https://firestore.googleapis.com/v1', AUTH = THU_VE ? `${THU_VE}/identitytoolkit.googleapis.com/v1` : 'https://identitytoolkit.googleapis.com/v1';
const khoAnh = process.env.KHO_ANH ?? `${khoa.project_id}.firebasestorage.app`;
let the = '', het = 0;
async function ve() {
  if (THU) return 'owner';
  if (Date.now() < het) return the;
  const b = (o) => Buffer.from(JSON.stringify(o)).toString('base64url'), t = Math.floor(Date.now() / 1000), j = `${b({ alg: 'RS256', typ: 'JWT' })}.${b({ iss: khoa.client_email, scope: 'https://www.googleapis.com/auth/cloud-platform', aud: 'https://oauth2.googleapis.com/token', iat: t, exp: t + 3600 })}`;
  const r = await fetch('https://oauth2.googleapis.com/token', { method: 'POST', body: new URLSearchParams({ grant_type: 'urn:ietf:params:oauth:grant-type:jwt-bearer', assertion: `${j}.${createSign('RSA-SHA256').update(j).sign(khoa.private_key, 'base64url')}` }) }), k = await r.json();
  if (!r.ok) dung(`Google không nhận chìa khóa: ${k.error}`);
  het = Date.now() + 50 * 60_000; return (the = k.access_token);
}
async function goi(url, body, kieu = 'application/json') {
  for (let i = 0; ; i++) {
    const r = await fetch(url, { method: 'POST', headers: { authorization: `Bearer ${await ve()}`, 'content-type': kieu }, body: kieu === 'application/json' ? JSON.stringify(body) : body }).catch(() => null);
    if (r?.ok) return r.json();
    if (r && r.status < 500 && r.status !== 429) throw new Error(`${r.status} ${(await r.text()).slice(0, 300)}`);
    if (i > 6) throw new Error('Google không trả lời.');
    await new Promise((x) => setTimeout(x, 1000 * 2 ** i));
  }
}

const co = await goi(`${FS}/${goc}:listCollectionIds`, { pageSize: 1 });
if (co.collectionIds?.length) dung(`Dự án ${khoa.project_id} đã có dữ liệu. Chỉ khôi phục được lên dự án mới, còn trống.`);
const bo = (await readdir(O)).filter((x) => /^bo-/.test(x)), ten = (await Promise.all(bo.map(async (b) => (await readdir(join(O, b))).map((t) => `${b}/${t}`)))).flat(), dem = cacDem(ten);
const d = chon ? dem.find((x) => `${x.bo}/${x.tep}` === chon) : dem[0];
if (!d) dung('Không thấy bản sao nào trong thư mục này.');
let ma = process.env.MA_KHOI_PHUC;
if (!ma) { const r = createInterface({ input: process.stdin, output: process.stdout }); ma = await r.question('Mã khôi phục: '); r.close(); }
const k = await khoaTuHat(await hatTuMa(ma)), doc = (p) => readFile(join(O, p)).then((b) => new Uint8Array(b), () => null);
console.log(`Bản sao lúc ${new Date(d.luc).toLocaleString('vi-VN')}, đưa lên ${khoa.project_id}.`);
const { ds, goi: cacGoi } = await dungDem(doc, k, d.bo, d.tep, dem.filter((x) => x.bo === d.bo).map((x) => x.tep)), mo = moKho(doc, k, d.bo, cacGoi);

let lo = [], co1 = 0, xong = 0;
const day = async () => { if (lo.length) await goi(`${FS}/${goc}:commit`, { writes: lo }); xong += lo.length; lo = []; co1 = 0; process.stdout.write(`\r${xong} / ${ds.size}`); };
for (const m of [...ds.values()].sort((a, b) => a.goi.localeCompare(b.goi) || a.tu - b.tu)) {
  const t = await mo(m);
  if (m.duong.startsWith(STUDIO)) { await goi(`${GCS}/upload/storage/v1/b/${encodeURIComponent(khoAnh)}/o?uploadType=media&name=${encodeURIComponent(m.duong.slice(STUDIO.length))}`, Buffer.from(tu64(t.b)), t.kieu || 'application/octet-stream'); xong++; continue; }
  const nang = JSON.stringify(t.f).length;
  if (lo.length >= 300 || co1 + nang > 4_000_000) await day();
  // Đường dẫn trong giá trị tham chiếu còn mang tên dự án cũ; app không dùng kiểu đó, gặp thì dừng để không khôi phục sai.
  if (JSON.stringify(t.f).includes('"referenceValue"')) dung(`Có giá trị kiểu tham chiếu ở ${m.duong.split('/')[0]}, công cụ chưa hỗ trợ.`);
  lo.push({ update: { name: `${goc}/${m.duong}`, fields: t.f }, currentDocument: { exists: false } }); co1 += nang;
}
await day();
// Tài khoản đăng nhập: giữ nguyên mã để đơn và quyền vẫn đúng người. Mật khẩu không có trong bản sao nên đặt ngẫu nhiên.
let tk = 0;
for (const m of ds.values()) if (/^dsNhanVien\/[^/]+$/.test(m.duong) && s(m.m, 'email')) { await goi(`${AUTH}/projects/${khoa.project_id}/accounts`, { localId: m.duong.split('/')[1], email: s(m.m, 'email'), password: randomBytes(18).toString('base64url') }); tk++; }
console.log(`\nXong ${xong} mục, ${tk} tài khoản. Giờ chủ xưởng tạo mật khẩu mới cho từng người trong app.`);
