// Thử sao lưu và khôi phục trên trình giả lập Firestore: node sao-luu/thu/thu.mjs (cần cổng 8080, 9099; chạy dong-goi.mjs trước).
import A from 'node:assert/strict';
import { spawn } from 'node:child_process';
import { copyFileSync, cpSync, mkdirSync, mkdtempSync, readdirSync, readFileSync, rmSync, unlinkSync, utimesSync, writeFileSync } from 'node:fs';
import { createServer } from 'node:http';
import { tmpdir } from 'node:os';
import { join } from 'node:path';
import { fileURLToPath } from 'node:url';
import { gzipSync } from 'node:zlib';

const RA = process.env.RA ?? fileURLToPath(new URL('../../dist-sao-luu', import.meta.url)), F = 'http://127.0.0.1:8080', AU = 'http://127.0.0.1:9099';
const H = { authorization: 'Bearer owner', 'content-type': 'application/json' }, goc = (p) => `projects/${p}/databases/(default)/documents`;
const goi = async (u, b, m = 'POST') => { const r = await fetch(u, { method: m, headers: H, body: b && JSON.stringify(b) }); A.ok(r.ok, `${u} ${r.status} ${r.ok ? '' : await r.text()}`); return r.json(); };
const xoaHet = (p) => fetch(`${F}/emulator/v1/${goc(p)}`, { method: 'DELETE' });
const S = (v) => ({ stringValue: v }), N = (v) => ({ integerValue: String(v) }), T = (v) => ({ timestampValue: v }), B = (v) => ({ bytesValue: Buffer.from(v).toString('base64') });
const ghi = (p, ds) => goi(`${F}/v1/${goc(p)}:commit`, { writes: ds.map(([d, f]) => (f ? { update: { name: `${goc(p)}/${d}`, fields: f } } : { delete: `${goc(p)}/${d}` })) });
const tatCa = async (p) => { const m = new Map(); let sau; for (;;) { const j = (await goi(`${F}/v1/${goc(p)}:runQuery`, { structuredQuery: { from: [{ allDescendants: true }], orderBy: [{ field: { fieldPath: '__name__' } }], limit: 300, ...(sau ? { startAt: { values: [{ referenceValue: sau }], before: false } } : {}) } })).filter((x) => x.document); for (const x of j) m.set(x.document.name.slice(goc(p).length + 1), x.document.fields ?? {}); if (j.length < 300) return m; sau = j.at(-1).document.name; } };
const giongHet = (a, b, ghiChu) => { A.deepEqual([...b.keys()].sort(), [...a.keys()].sort(), `${ghiChu}: khác danh sách`); for (const [k, v] of a) A.deepEqual(b.get(k), v, `${ghiChu}: ${k}`); };

// ---- Máy chủ ảnh Studio và cửa nhận báo cáo, đều là giả
const anh = new Map([['davis-studio/da/xanh lá.webp', { g: '1', b: Buffer.from('RIFFanh1') }], ['davis-studio/b.webp', { g: '2', b: Buffer.from('RIFFanh2') }]]), baoCao = [], anhDich = new Map();
let gen = 10, chap = 0;
const may = createServer(async (q, r) => {
  const u = new URL(q.url, 'http://x'), than = []; for await (const c of q) than.push(c);
  if (u.pathname === '/bao') { baoCao.push({ ma: q.headers.authorization, ...JSON.parse(Buffer.concat(than)) }); return r.end('{}'); }
  if (chap && u.pathname.startsWith('/v1/')) { chap--; r.statusCode = 503; return r.end('ban'); }
  if (u.pathname.startsWith('/upload/')) { anhDich.set(u.searchParams.get('name'), Buffer.concat(than)); return r.end('{}'); }
  if (u.pathname.startsWith('/v1/')) { if (chan && chan(u.pathname, than)) return r.destroy(); const x = await fetch(F + q.url, { method: 'POST', headers: H, body: Buffer.concat(than) }); r.statusCode = x.status; return r.end(Buffer.from(await x.arrayBuffer())); }
  const m = /\/o\/(.+)$/.exec(u.pathname);
  if (!m) return r.end(JSON.stringify({ items: [...anh].map(([name, x]) => ({ name, generation: x.g })) }));
  const x = anh.get(decodeURIComponent(m[1])); if (!x) { r.statusCode = 404; return r.end(); } r.setHeader('content-type', 'image/webp'); r.end(x.b);
}).listen(0); await new Promise((x) => may.once('listening', x));
let chan = null;
const M = `http://127.0.0.1:${may.address().port}`, O = process.env.O ?? mkdtempSync(join(tmpdir(), 'sao-luu-')), P = 'sl-nguon';
const { ma, chung } = await (async () => { const { taoMa, thanh64 } = await import(new URL('../../loi/khoa-sao-luu.ts', import.meta.url)); const k = await taoMa(); return { ma: k.ma, chung: thanh64(k.chung) }; })();
copyFileSync(join(RA, 'sao-luu.mjs'), join(O, 'sao-luu.mjs')); copyFileSync(join(RA, 'mo-ban-sao.html'), join(O, 'mo-ban-sao.html'));
const cauHinh = (o = {}) => writeFileSync(join(O, 'cau-hinh.json'), JSON.stringify({ duAn: P, khoAnh: 'kho-thu', khoaChung: chung, bao: `${M}/bao`, maBao: 'm'.repeat(64), ...o })); cauHinh();
const chayNode = (args, env = {}) => { const c = spawn(process.execPath, args, { env: { ...process.env, SAO_LUU_THU: M, SAO_LUU_THU_ANH: M, SAO_LUU_TRONG: '0', ...env } }); let ra = ''; c.stdout.on('data', (x) => { ra += x; }); c.stderr.on('data', (x) => { ra += x; }); return Object.assign(new Promise((x) => c.on('close', (tt) => x({ tt, ra }))), { c }); };
const dem = (ngay, env) => chayNode([join(O, 'sao-luu.mjs')], { SAO_LUU_NAY: String(Date.parse(`${ngay}T19:00:00Z`)), ...env });
let so = 0; const ok = (s) => console.log(`${++so}. ${s}`);
const khoiPhuc = async (chon, m = ma, dich = 'sl-dich') => { await xoaHet(dich); await fetch(`${AU}/emulator/v1/projects/${dich}/accounts`, { method: 'DELETE' }); anhDich.clear(); writeFileSync(join(O, '..', 'kd.json'), JSON.stringify({ project_id: dich })); return chayNode([join(RA, 'khoi-phuc.mjs'), O, join(O, '..', 'kd.json'), ...(chon ? [chon] : [])], { SAO_LUU_THU: F, SAO_LUU_THU_AUTH: AU, MA_KHOI_PHUC: m }); };
const demMoi = () => { const bo = readdirSync(O).filter((x) => x.startsWith('bo-')).sort().at(-1); return `${bo}/${readdirSync(join(O, bo)).filter((x) => /^dem-.*Z\.json$/.test(x)).sort().at(-1)}`; };

// ---- Dữ liệu giống thật: file kho nhiều trang, ảnh trên bản vẽ, đơn, demo, file cắt, font, nhật ký
const uid = (i) => `00000000-0000-4000-8000-${String(i).padStart(12, '0')}`, gio = '2026-12-26T10:00:00.123456Z';
const PNG = Buffer.from('iVBORw0KGgoAAAANSUhEUgAAAAEAAAABCAYAAAAfFcSJAAAADUlEQVR42mNk+M9QDwADhgGAWjR9awAAAABJRU5ErkJggg==', 'base64');
export const svg = (t) => `<?xml version="1.0" encoding="UTF-8"?>\n<svg xmlns="http://www.w3.org/2000/svg" width="100mm" height="50mm" viewBox="0 0 100 50" data-ds-file="2">\n<path data-ds-id="h1" data-ds-ten="${t}" data-ds-mau="do" data-ds-hinh="{&#34;loai&#34;:&#34;cn&#34;,&#34;x&#34;:0,&#34;y&#34;:0,&#34;w&#34;:100,&#34;h&#34;:50,&#34;r&#34;:0}" d="M0 0H100V50H0Z" fill="none" stroke="#ff0000" stroke-width="0.0762"/>\n</svg>\n`;
const { createHash, randomBytes } = await import('node:crypto');
const banTk = (id, ban, nd) => { const z = gzipSync(nd), k = Math.max(1, Math.ceil(z.length / 900000)); return [[`dsTk/${id}/ban/${ban}`, { anh: B('anh'), phan: N(k), co: N(nd.length), bam: S(createHash('sha1').update(nd).digest('hex')), sua: S('u'), tenSua: S('Thu'), luc: T(gio) }], ...Array.from({ length: k }, (_, i) => [`dsTk/${id}/ban/${ban}/phan/0${i}`, { b: B(z.subarray(i * 900000, (i + 1) * 900000)) }])]; };
const tk = (id, ten, ban, them = {}) => [`dsTk/${id}`, { ten: S(ten), tm: S(uid(900)), ban: S(ban), xem: S(''), nguon: S(''), sua: S('u'), tenSua: S('Thu'), suaLuc: T(gio), xoa: S(''), tenXoa: S(''), luc: T(gio), truoc: S(''), ...them }];
const LON = svg('lớn').replace('</svg>', `<!--${randomBytes(1_200_000).toString('hex')}--></svg>`);
const SO_TEP = Number(process.env.SO_TEP ?? 60);
await xoaHet(P);
await ghi(P, [[`dsThuMuc/${uid(900)}`, { ten: S('Ví da'), cha: S('mau'), xoa: { booleanValue: false }, luc: T(gio) }], ['dsNhanVien/u1', { email: S('thu@x.vn'), ten: S('Thu'), mo: { booleanValue: true } }], ['davisStudio/catalog', { leathers: { arrayValue: { values: [{ mapValue: { fields: { ten: S('Xanh'), gia: { doubleValue: 1.5 }, r: { nullValue: null } } } }, { arrayValue: undefined, stringValue: 'x' }].map(({ arrayValue, ...x }) => x) } }, vt: { geoPointValue: { latitude: 1, longitude: 2 } } }]]);
for (let i = 0; i < SO_TEP; i += 50) await ghi(P, Array.from({ length: Math.min(50, SO_TEP - i) }, (_, j) => i + j).flatMap((k) => [tk(uid(k), `Mẫu ví ${k}`, uid(1000000 + k)), ...banTk(uid(k), uid(1000000 + k), svg(`Mẫu ${k}`)), [`dsNhatKy/n${k}`, { uid: S('u'), viec: S('tao'), tenTep: S(`Mẫu ví ${k}`), luc: T(gio) }]]));
for (const x of banTk(uid(7000), uid(7001), LON)) await ghi(P, [x]); await ghi(P, [tk(uid(7000), 'Bộ khắc đại bàng', uid(7001))]);
const GA = uid(8000), anhO = [{ id: uid(8001), goc: GA, ten: 'Ảnh', x: 10, y: 5, w: 20, h: 10, quay: 30, mo: 0.5, lat: true, cat: { x: 0.25, y: 0, w: 0.5, h: 1 }, lop: 1 }];
await ghi(P, [[`dsTk/${uid(0)}/anhNen/ds`, { j: S(JSON.stringify(anhO)), goc: { arrayValue: { values: [S(GA)] } }, luc: T(gio) }], [`dsTk/${uid(0)}/anhNen/ds/goc/${GA}`, { b: B(PNG) }]]);
await ghi(P, [['dsDon/DV-1001', { khach: S('Anh Bảo'), sdt: S('0912345678'), giao: S('u1'), tenGiao: S('Thu'), mauDa: S('Nâu'), luc: T(gio) }], ['dsDon/DV-1001/noiDung/demo', { b: B(gzipSync(svg('đơn'))), luc: T(gio) }], ['dsDemo/d1', { ma: S('VD01'), ten: S('Ví đứng'), tenSua: S('Thu'), luc: T(gio), anh: B('x') }], ['dsDemo/d1/noiDung/svg', { b: B(gzipSync(svg('demo'))) }],
  ['dsKhoCat/hanoi/tep/c1', { ma: S('DV-1001'), ten: S('thân ví'), duoi: S('ai'), phan: N(1), tenGui: S('Thu'), luc: T(gio) }], ['dsKhoCat/hanoi/tep/c1/phan/00', { b: B(gzipSync('%!PS-Adobe ai8')) }], [`dsFont/${'a'.repeat(40)}`, { ho: S('Phông Việt'), dam: { booleanValue: true }, nghieng: { booleanValue: false }, phan: N(2), tenCua: S('Thu'), luc: T(gio) }], [`dsFont/${'a'.repeat(40)}/phan/00`, { b: B('OTTO-1') }], [`dsFont/${'a'.repeat(40)}/phan/01`, { b: B('-2') }]]);
const g1 = await tatCa(P);

let r = await dem('2027-01-04'); A.equal(r.tt, 0, r.ra); A.equal(baoCao.at(-1).ok, true); A.equal(baoCao.at(-1).so, g1.size + 2); A.equal(baoCao.at(-1).ma, `Bearer ${'m'.repeat(64)}`);
const d1 = demMoi(); ok(`Đêm đầu: ${g1.size + 2} mục, ${baoCao.at(-1).mb} MB`);
for (const t of readdirSync(O, { recursive: true })) { if (/\.(goi|ml|json|txt)$/.test(t)) { const b = readFileSync(join(O, t), 'latin1'); for (const x of ['0912345678', 'DV-1001', Buffer.from('Mẫu ví').toString('latin1'), Buffer.from('Anh Bảo').toString('latin1'), 'M0 0H100']) A.ok(!b.includes(x), `${t} lộ ${x}`); } } ok('Trên đĩa không có tên file, mã đơn, số điện thoại hay nét vẽ');
if (process.env.CHI_DEM_DAU) { console.log(JSON.stringify({ O, ma })); process.exit(); }
r = await khoiPhuc(); A.equal(r.tt, 0, r.ra); giongHet(g1, await tatCa('sl-dich'), 'khôi phục đêm đầu'); A.deepEqual([...anhDich].map(([k, v]) => [k, v.toString()]).sort(), [...anh].map(([k, v]) => [k, v.b.toString()]).sort());
const tkd = (await goi(`${AU}/identitytoolkit.googleapis.com/v1/projects/sl-dich/accounts:query`, {})).userInfo; A.equal(tkd[0].localId, 'u1'); A.equal(tkd[0].email, 'thu@x.vn'); ok('Khôi phục toàn bộ lên dự án trống: giống hệt từng mục, từng ảnh, tài khoản giữ nguyên mã');
r = await chayNode([join(RA, 'khoi-phuc.mjs'), O, join(O, '..', 'kd.json')], { SAO_LUU_THU: F, MA_KHOI_PHUC: ma }); A.equal(r.tt, 1); A.match(r.ra, /đã có dữ liệu/); ok('Dự án đã có dữ liệu thì từ chối khôi phục');

r = await dem('2027-01-05'); A.equal(r.tt, 0, r.ra); A.equal(baoCao.at(-1).them, 0); A.equal(baoCao.at(-1).xoa, 0); ok('Đêm không có gì đổi: không tải gì thêm');
const B2 = uid(5555);
await ghi(P, [tk(uid(1), 'Mẫu ví 1', B2, { truoc: S(uid(1000001)) }), ...banTk(uid(1), B2, svg('sửa')), tk(uid(9000), 'Mẫu mới', uid(9001)), ...banTk(uid(9000), uid(9001), svg('mới')), ['dsDemo/d1', null], ['dsDemo/d1/noiDung/svg', null], ['dsNhatKy/n3', null]]);
anh.set('davis-studio/b.webp', { g: String(gen++), b: Buffer.from('RIFFanh2 mới') }); anh.delete('davis-studio/da/xanh lá.webp');
const g3 = await tatCa(P); r = await dem('2027-01-06'); A.equal(r.tt, 0, r.ra); A.deepEqual([baoCao.at(-1).them, baoCao.at(-1).xoa], [7, 4]); const d3 = demMoi();
r = await khoiPhuc(d3); A.equal(r.tt, 0, r.ra); giongHet(g3, await tatCa('sl-dich'), 'đêm ba'); A.deepEqual([...anhDich].map(([k, v]) => [k, v.toString()]), [['davis-studio/b.webp', 'RIFFanh2 mới']]);
r = await khoiPhuc(d1); A.equal(r.tt, 0, r.ra); giongHet(g1, await tatCa('sl-dich'), 'lùi về đêm đầu'); ok('Thêm, sửa, xóa: đêm mới đúng, lùi về đêm đầu vẫn đủ file đã xóa');

// Tắt máy giữa chừng rồi chạy tiếp
for (let k = 0; k < 21; k++) await ghi(P, Array.from({ length: 10 }, (_, i) => [`dsNhatKy/m${k}-${i}`, { ghi: S(randomBytes(200_000).toString('base64')) }]));
const g4 = await tatCa(P), c = dem('2027-01-07'), bo = join(O, 'bo-2027-01'); let cat = false;
const canh = setInterval(() => { if (!cat && (() => { try { return readFileSync(join(bo, 'tien-do.txt'), 'utf8').includes('\n'); } catch { return false; } })()) { cat = true; c.c.kill('SIGKILL'); } }, 5); await c; clearInterval(canh); A.ok(cat, 'chưa cắt được giữa chừng'); A.equal(demMoi(), d3);
writeFileSync(join(bo, 'tien-do.txt'), readFileSync(join(bo, 'tien-do.txt'), 'utf8') + '{"sau":"dem-dở'); // dòng cuối ghi dở lúc mất điện
r = await dem('2027-01-08'); A.equal(r.tt, 1); A.match(r.ra, /đang chạy/); utimesSync(join(O, 'dang-chay.khoa'), 1, 1); const truocBao = baoCao.length;
r = await dem('2027-01-08'); A.equal(r.tt, 0, r.ra); A.ok(baoCao.length === truocBao + 1); const chep = Number(/cần chép (\d+)/.exec(r.ra)[1]); A.ok(chep < 210, `phải chạy tiếp, lại chép ${chep}`);
r = await khoiPhuc(); A.equal(r.tt, 0, r.ra); giongHet(g4, await tatCa('sl-dich'), 'chạy tiếp'); ok(`Tắt máy giữa chừng: đêm sau chỉ chép tiếp ${chep}/210 mục, bản sao đúng; hai lần chạy chồng nhau thì lần sau dừng`);

// Mạng chập chờn, mất hẳn; người dùng lưu trong lúc sao lưu
chap = 4; await ghi(P, [tk(uid(2), 'Đổi tên lúc mạng yếu', uid(1000002))]); r = await dem('2027-01-09'); A.equal(r.tt, 0, r.ra); ok('Máy chủ báo bận bốn lần: tự thử lại và xong');
await ghi(P, [tk(uid(2), 'Đổi lần nữa', uid(1000002))]); chan = (p) => p.endsWith(':batchGet'); const d9 = demMoi(); r = await dem('2027-01-10'); chan = null; A.equal(r.tt, 1); A.equal(baoCao.at(-1).ok, false); A.match(baoCao.at(-1).loi, /Mất kết nối/); A.equal(demMoi(), d9); ok('Mất mạng hẳn: báo lỗi, không tạo bản sao dở');
let lan = 0; const sua = []; chan = (p) => { if (p.endsWith(':batchGet') && lan++ < 2) sua.push(ghi(P, [tk(uid(5), `Đổi giữa lúc chép ${lan}`, uid(1000005)), [`dsNhatKy/giua${lan}`, { x: N(lan) }]])); return false; };
r = await dem('2027-01-11'); chan = null; await Promise.all(sua); A.equal(r.tt, 0, r.ra); r = await khoiPhuc(); giongHet(await tatCa(P), await tatCa('sl-dich'), 'sửa giữa chừng'); ok('Người dùng lưu file đúng lúc đang chép: tự dò lại, bản sao khớp');

// Dò thiếu cả ngăn thì không được coi là đã xóa
const may2 = createServer(async (q, r2) => { const than = []; for await (const x of q) than.push(x); if (q.url === '/bao') return r2.end('{}'); if (!q.url.startsWith('/v1/')) return r2.end('{"items":[]}'); let j = await (await fetch(F + q.url, { method: 'POST', headers: H, body: Buffer.concat(than) })).json(); if (q.url.endsWith(':runQuery')) j = j.filter((x) => !x.document?.name.includes('/documents/dsDon')); r2.end(JSON.stringify(j)); }).listen(0); await new Promise((x) => may2.once('listening', x));
r = await dem('2027-01-12', { SAO_LUU_THU: `http://127.0.0.1:${may2.address().port}` }); may2.close(); A.equal(r.tt, 1); A.match(r.ra, /Dò không đủ/); ok('Google trả thiếu cả một ngăn: dừng, không ghi nhầm là đã xóa');
r = await dem('2027-01-12', { SAO_LUU_TRONG: '99999999' }); A.equal(r.tt, 1); A.match(r.ra, /GB trống/); ok('Ổ NAS gần đầy: báo, không ghi');

// Sang tháng, dọn bộ cũ, bộ hỏng
r = await dem('2027-01-31'); A.equal(r.tt, 0, r.ra); A.ok(demMoi().startsWith('bo-2027-02/')); ok('1 giờ sáng 1/2 giờ Việt Nam: làm bộ mới, bộ tháng 1 để nguyên');
for (let i = 3; i <= 13; i++) { const t = `bo-${2026 + Math.floor((i + 11) / 12)}-${String(((i - 1) % 12) + 1).padStart(2, '0')}`; if (i <= 12) cpSync(join(O, 'bo-2027-02'), join(O, t.replace('2027', '2026')), { recursive: true }); }
r = await dem('2027-02-10'); A.equal(r.tt, 0, r.ra); let bos = readdirSync(O).filter((x) => /^bo-/.test(x)).sort(); A.equal(bos.length, 12); A.equal(bos[0], 'bo-2026-03'); // 10 bộ cũ + 2 bộ mới
cpSync(join(O, 'bo-2027-02'), join(O, 'bo-2026-02'), { recursive: true }); r = await dem('2027-02-11'); bos = readdirSync(O).filter((x) => /^bo-/.test(x)).sort(); A.equal(bos.length, 12); A.equal(bos[0], 'bo-2026-03'); ok('Quá 12 bộ: bỏ bộ cũ nhất');
cpSync(join(O, 'bo-2027-02'), join(O, 'bo-2026-02'), { recursive: true }); const hong = readdirSync(join(O, 'bo-2027-01')).find((x) => x.endsWith('.goi')); { const b = readFileSync(join(O, 'bo-2027-01', hong)); b[99] ^= 1; writeFileSync(join(O, 'bo-2027-01', hong), b); }
r = await dem('2027-02-12'); A.equal(r.tt, 0, r.ra); A.match(baoCao.at(-1).nhac, /bo-2027-01 không đủ/); A.ok(readdirSync(O).includes('bo-2026-02')); ok('Bộ gần đây bị hỏng: không dọn bộ cũ, có nhắc');
r = await khoiPhuc(demMoi().replace(/^bo-2027-02.*/, () => `bo-2027-01/${readdirSync(join(O, 'bo-2027-01')).filter((x) => /^dem-/.test(x)).sort().at(-1)}`)); A.notEqual(r.tt, 0); A.match(r.ra, /bị hỏng/); ok('Gói bị sửa một byte: khôi phục báo hỏng, không im lặng');
unlinkSync(join(O, 'bo-2027-02', readdirSync(join(O, 'bo-2027-02')).find((x) => x.endsWith('.ml')))); r = await dem('2027-02-20'); A.equal(r.tt, 1); A.match(baoCao.at(-1).loi, /bị hỏng hoặc bị xóa/); ok('Kiểm hằng tuần: gói bị xóa trên NAS thì báo lỗi');
r = await khoiPhuc(d3, (await (await import(new URL('../../loi/khoa-sao-luu.ts', import.meta.url))).taoMa()).ma); A.notEqual(r.tt, 0); ok('Sai mã khôi phục: không mở được');
may.close(); if (!process.env.O) rmSync(O, { recursive: true }); console.log('ĐÚNG HẾT'); process.exit();
