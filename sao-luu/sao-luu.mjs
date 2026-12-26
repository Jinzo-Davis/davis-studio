// Chạy mỗi đêm trên NAS: chép phần mới của Firestore và ảnh Studio về, khóa lại rồi mới ghi ra đĩa.
// Chỉ đọc từ Firebase. Không in tên file, mã đơn hay số điện thoại ra nhật ký.
import { createSign, randomBytes } from 'node:crypto';
import { appendFile, mkdir, open, readdir, readFile, rename, rm, stat, statfs, utimes } from 'node:fs/promises';
import { dirname, join } from 'node:path';
import { fileURLToPath } from 'node:url';
import { bamDuong, bamHex, khoaGoi, nen, tu64 } from '../loi/khoa-sao-luu';

const O = process.env.SAO_LUU_O ?? dirname(fileURLToPath(import.meta.url)), THU = process.env.SAO_LUU_THU; // THU: địa chỉ trình giả lập
const FS = THU ? `${THU}/v1` : 'https://firestore.googleapis.com/v1', GCS = process.env.SAO_LUU_THU_ANH ?? 'https://storage.googleapis.com', VE = process.env.SAO_LUU_THU_VE ?? 'https://oauth2.googleapis.com/token';
const nay = () => Number(process.env.SAO_LUU_NAY) || Date.now();
const MB = 1024 * 1024, GOI = 16 * MB, TRONG = Number(process.env.SAO_LUU_TRONG ?? 10) * 1024 * MB, SO_BO = 12, HAN_DOC = 50 * 60_000, TRANG = 5000, MOI_LAN = 20, CUNG = 3;
const nghi = (ms) => new Promise((r) => setTimeout(r, ms));
class Loi extends Error {}
const noiRa = async (s) => { const d = `${new Date(nay()).toISOString()} ${s}`; console.log(d); await appendFile(join(O, 'nhat-ky.txt'), `${d}\n`).catch(() => {}); };

const docJson = async (p, md) => { try { return JSON.parse(await readFile(p, 'utf8')); } catch (e) { if (e.code === 'ENOENT' && md !== undefined) return md; throw new Loi(e.code === 'ENOENT' ? `Thiếu file ${p.split('/').pop()} trong thư mục sao lưu.` : `File ${p.split('/').pop()} bị hỏng hoặc không đọc được.`); } };
/** Ghi ra file tạm, đẩy xuống đĩa rồi mới đổi tên: mất điện giữa chừng không để lại file dở. */
async function ghi(p, b) {
  const t = `${p}.tam`, f = await open(t, 'w');
  try { await f.writeFile(b); await f.sync(); } finally { await f.close(); }
  await rename(t, p);
}

// ---- Gọi Google
let khoa, the = '', hetHan = 0;
async function ve() {
  if (THU) return 'owner';
  if (Date.now() < hetHan) return the;
  const b = (o) => Buffer.from(JSON.stringify(o)).toString('base64url'), t = Math.floor(Date.now() / 1000);
  const j = `${b({ alg: 'RS256', typ: 'JWT' })}.${b({ iss: khoa.client_email, scope: 'https://www.googleapis.com/auth/datastore https://www.googleapis.com/auth/devstorage.read_only', aud: 'https://oauth2.googleapis.com/token', iat: t, exp: t + 3600 })}`;
  const r = await fetch(VE, { method: 'POST', headers: { 'content-type': 'application/x-www-form-urlencoded' }, body: new URLSearchParams({ grant_type: 'urn:ietf:params:oauth:grant-type:jwt-bearer', assertion: `${j}.${createSign('RSA-SHA256').update(j).sign(khoa.private_key, 'base64url')}` }), signal: AbortSignal.timeout(30_000) });
  const k = await r.json().catch(() => ({}));
  if (!r.ok) throw Object.assign(new Loi(`Google không nhận chìa khóa đọc (${k.error ?? r.status}). Có thể khóa đã bị thu hồi hoặc giờ của NAS sai.`), { cho: r.status >= 500 || r.status === 429 });
  the = k.access_token; hetHan = Date.now() + 50 * 60_000;
  return the;
}
/** Thử lại khi mạng chập chờn hoặc máy chủ bận. */
async function goi(url, body, doc = (r) => r.json()) {
  for (let i = 0; ; i++) {
    let loi;
    try {
      const r = await fetch(url, { ...(body ? { method: 'POST', body: JSON.stringify(body) } : {}), headers: { authorization: `Bearer ${await ve()}`, 'content-type': 'application/json' }, signal: AbortSignal.timeout(180_000) });
      if (r.ok) return await doc(r);
      const s = (await r.text()).slice(0, 2000), tt = /"status":\s*"(\w+)"/.exec(s)?.[1] ?? '';
      loi = Object.assign(new Loi(r.status === 403 || r.status === 401 ? 'Chìa khóa trên NAS không có quyền đọc. Kiểm lại hai quyền trong hướng dẫn.' : `Google trả lỗi ${r.status} ${tt}`), { ma: r.status, tt, cho: r.status === 429 || r.status >= 500 });
      if (r.status === 401) hetHan = 0;
    } catch (e) { loi = e instanceof Loi ? e : Object.assign(new Loi('Mất kết nối tới Google.'), { cho: true }); }
    if (!loi.cho || i >= 6) throw loi;
    await nghi(Math.min(60_000, 1000 * 2 ** i) * (THU ? 0.05 : 1));
  }
}

// ---- Dò: tên và giờ sửa của mọi thứ đang có
/** Trả Map đường dẫn → giờ sửa, và mốc giờ của lần dò. */
async function doHet(goc) {
  const ds = new Map();
  let moc = '', sau = null;
  for (;;) {
    const j = await goi(`${FS}/${goc}:runQuery`, { structuredQuery: { from: [{ allDescendants: true }], select: { fields: [{ fieldPath: '__name__' }] }, orderBy: [{ field: { fieldPath: '__name__' } }], limit: TRANG, ...(sau ? { startAt: { values: [{ referenceValue: sau }], before: false } } : {}) }, ...(moc ? { readTime: moc } : {}) });
    const d = j.filter((x) => x.document);
    if (!moc) moc = j.find((x) => x.readTime)?.readTime ?? '';
    for (const x of d) ds.set(x.document.name.slice(goc.length + 1), x.document.updateTime);
    if (d.length < TRANG) break;
    sau = d[d.length - 1].document.name;
  }
  if (!moc) throw new Loi('Google không trả mốc giờ khi dò.');
  // Ngăn nào có thật mà lần dò không thấy thì dừng, không coi như đã bị xóa.
  const co = new Set([...ds.keys()].map((p) => p.split('/')[0]));
  let trang;
  do { const j = await goi(`${FS}/${goc}:listCollectionIds`, { pageSize: 300, ...(trang ? { pageToken: trang } : {}), readTime: moc }); for (const c of j.collectionIds ?? []) if (!co.has(c)) throw new Loi('Dò không đủ các ngăn dữ liệu.'); trang = j.nextPageToken; } while (trang);
  return { ds, moc };
}
const STUDIO = '__studio__/';
async function doAnh(kho) {
  const ds = new Map();
  if (!kho) return ds;
  let trang = '';
  do {
    const j = await goi(`${GCS}/storage/v1/b/${encodeURIComponent(kho)}/o?fields=items(name,generation),nextPageToken&maxResults=1000${trang ? `&pageToken=${encodeURIComponent(trang)}` : ''}`);
    for (const x of j.items ?? []) ds.set(STUDIO + x.name, x.generation);
    trang = j.nextPageToken ?? '';
  } while (trang);
  return ds;
}

// ---- Ghi gói
/** Trường nhẹ để trang mở bản sao tìm và hiện tên. Nhật ký thì không cần. */
function nhe(p, f) {
  if (/^(dsNhatKy|dsChan)\/|\/(mo|lay)\/[^/]+$/.test(p) || !f) return undefined;
  const m = Object.fromEntries(Object.entries(f).filter(([, v]) => !('bytesValue' in v)));
  return Object.keys(m).length && JSON.stringify(m).length <= 3000 ? m : undefined;
}
class DongGoi {
  dong = []; ml = []; co = 0; hang = Promise.resolve(); so;
  constructor(bo, dau, chung, so, muoi, soLuu) { Object.assign(this, { bo, dau, chung, so, muoi, soLuu }); }
  them(t) { this.hang = this.hang.then(async () => {
    const b = Buffer.from(`${JSON.stringify(t)}\n`);
    this.ml.push([t.p, t.u, this.co, b.length - 1, nhe(t.p, t.f)]); this.dong.push(b); this.co += b.length;
    if (this.co >= GOI) await this.day();
  }); return this.hang; }
  async day() {
    if (!this.ml.length) return;
    const { ml, dong } = this; this.ml = []; this.dong = []; this.co = 0;
    const ten = `${this.dau}-${String(++this.so).padStart(5, '0')}`, noiO = join(O, this.bo);
    const g = await khoaGoi(this.chung, await nen(Buffer.concat(dong)), `${this.bo}/${ten}.goi`), m = await khoaGoi(this.chung, await nen(Buffer.from(ml.map((x) => JSON.stringify(x)).join('\n'))), `${this.bo}/${ten}.ml`);
    await ghi(join(noiO, `${ten}.goi`), g); await ghi(join(noiO, `${ten}.ml`), m);
    const ds = []; for (const x of ml) ds.push([await bamDuong(this.muoi, x[0]), x[1]]);
    await this.soLuu({ ten, bam: await bamHex(g), bamMl: await bamHex(m), so: ml.length, co: g.length + m.length, ds });
  }
  xong() { this.hang = this.hang.then(() => this.day()); return this.hang; }
}

/** Kiểm mọi gói của một bộ còn đúng như lúc ghi. */
async function kiemBo(bo) {
  const o = join(O, bo), dem = (await readdir(o)).filter((t) => /^dem-\d{8}T\d{6}Z\.json$/.test(t));
  if (!dem.length) return false;
  for (const t of dem) for (const g of (await docJson(join(o, t))).goi) for (const [d, b] of [['goi', g.bam], ['ml', g.bamMl]]) {
    const x = await readFile(join(o, `${g.ten}.${d}`)).catch(() => null);
    if (!x || (await bamHex(x)) !== b) return false;
  }
  return true;
}
const cacBo = async () => (await readdir(O, { withFileTypes: true })).filter((d) => d.isDirectory() && /^bo-\d{4}-\d{2}$/.test(d.name)).map((d) => d.name).sort();

async function chay(ch, kq) {
  const goc = `projects/${ch.duAn}/databases/(default)/documents`, chung = tu64(ch.khoaChung);
  if (chung.length !== 32) throw new Loi('Khóa trong cau-hinh.json không đúng.');
  const d = await statfs(O);
  if (d.bavail * d.bsize < TRONG) throw new Loi(`Ổ NAS chỉ còn ${Math.round((d.bavail * d.bsize) / 1024 / MB)} GB trống, cần ít nhất ${TRONG / 1024 / MB} GB.`);
  // Tháng tính theo giờ Việt Nam. Sang tháng thì làm một bộ đầy đủ mới, bộ cũ để nguyên.
  const bo = `bo-${new Date(nay() + 7 * 3600_000).toISOString().slice(0, 7)}`, o = join(O, bo);
  await mkdir(o, { recursive: true });
  for (const t of await readdir(o)) if (t.endsWith('.tam')) await rm(join(o, t), { force: true });
  const pSo = join(o, 'so.json'), pTien = join(o, 'tien-do.txt');
  const so = await docJson(pSo, { muoi: randomBytes(16).toString('hex'), khoa: ch.khoaChung, dem: '', ds: {} });
  if (so.khoa !== ch.khoaChung) throw new Loi('Khóa trong cau-hinh.json đã đổi giữa tháng. Đổi tên thư mục bộ tháng này rồi chạy lại để làm bộ mới.');
  if (!so.dem && !Object.keys(so.ds).length && !(await stat(pSo).catch(() => null))) await ghi(pSo, JSON.stringify(so));
  // Lần trước dừng giữa chừng: các gói đã ghi xong vẫn dùng tiếp.
  const goiMoi = [], co = new Map(Object.entries(so.ds));
  const nhan = (g) => { goiMoi.push({ ten: g.ten, bam: g.bam, bamMl: g.bamMl, so: g.so }); for (const [h, u] of g.ds) co.set(h, u); kq.co += g.co; };
  const cu = await readFile(pTien, 'utf8').catch(() => '');
  for (const s of cu.split('\n')) if (s) { let g; try { g = JSON.parse(s); } catch { break; } if (g.sau === so.dem) nhan(g); }
  if (cu && !goiMoi.length) await rm(pTien, { force: true });
  // Dòng cuối bị cắt dở thì ghi lại sổ cho sạch.
  if (goiMoi.length) { const sach = cu.split('\n').filter((s) => { try { return JSON.parse(s).sau === so.dem; } catch { return false; } }); await ghi(pTien, `${sach.join('\n')}\n`); }
  const soLuu = async (g) => { const f = await open(pTien, 'a'); try { await f.writeFile(`${JSON.stringify({ sau: so.dem, ...g })}\n`); await f.sync(); } finally { await f.close(); } nhan(g); };
  const dau = `g${new Date(nay()).toISOString().replace(/[-:]|\.\d+/g, '')}`, dg = new DongGoi(bo, dau, chung, 0, so.muoi, soLuu);

  let cuoi;
  for (let vong = 1; ; vong++) {
    if (vong > 8) throw new Loi('Dữ liệu đổi liên tục nên chưa chốt được bản sao. Đêm mai chạy tiếp.');
    const batDau = Date.now(), { ds, moc } = await doHet(goc), anh = await doAnh(ch.khoAnh), het = new Map([...ds, ...anh]), can = [], hs = new Set();
    for (const [p, u] of het) { const h = await bamDuong(so.muoi, p); hs.add(h); if (co.get(h) !== u) can.push(p); }
    cuoi = { moc, hs, so: het.size };
    if (!can.length) break;
    await noiRa(`Vòng ${vong}: có ${het.size} mục, cần chép ${can.length}.`);
    const viec = [], tl = can.filter((p) => !p.startsWith(STUDIO));
    for (let i = 0; i < tl.length; i += MOI_LAN) viec.push(tl.slice(i, i + MOI_LAN));
    for (const p of can) if (p.startsWith(STUDIO)) viec.push(p);
    let het1 = false;
    const lam = async (v) => {
      if (typeof v === 'string') {
        const gen = anh.get(v), r = await goi(`${GCS}/storage/v1/b/${encodeURIComponent(ch.khoAnh)}/o/${encodeURIComponent(v.slice(STUDIO.length))}?alt=media&generation=${gen}`, null, async (r) => ({ b: Buffer.from(await r.arrayBuffer()), kieu: r.headers.get('content-type') ?? '' })).catch((e) => { if (e.ma === 404) return null; throw e; });
        if (r) await dg.them({ p: v, u: gen, b: r.b.toString('base64'), kieu: r.kieu });
        return;
      }
      // Đọc đúng như lúc dò. Quá hạn đọc lại quá khứ thì dừng vòng này, dò lại từ đầu.
      if (Date.now() - batDau > HAN_DOC) { het1 = true; return; }
      const j = await goi(`${FS}/${goc}:batchGet`, { documents: v.map((p) => `${goc}/${p}`), readTime: moc }).catch((e) => { if (e.tt === 'FAILED_PRECONDITION' || e.tt === 'INVALID_ARGUMENT') { het1 = true; return []; } throw e; });
      for (const x of j) if (x.found) await dg.them({ p: x.found.name.slice(goc.length + 1), u: x.found.updateTime, f: x.found.fields ?? {} });
    };
    let i = 0, lanBao = Date.now(), hong = null;
    await Promise.all(Array.from({ length: CUNG }, async () => { while (i < viec.length && !het1 && !hong) { try { await lam(viec[i++]); } catch (e) { hong = e; } if (Date.now() - lanBao > 60_000) { lanBao = Date.now(); await noiRa(`Đã chép ${Math.round((i / viec.length) * 100)}% của vòng ${vong}.`); } } }));
    // Lỗi giữa chừng vẫn ghi nốt phần đã tải về, lần sau khỏi tải lại.
    await dg.xong();
    if (hong) throw hong;
  }
  const xoa = [...co.keys()].filter((h) => !cuoi.hs.has(h)), them = goiMoi.reduce((a, g) => a + g.so, 0);
  // Không bao giờ đè lên một đêm đã có, và tên luôn sau đêm trước để ghép đúng thứ tự.
  const tenLuc = (ms) => `dem-${new Date(ms).toISOString().replace(/[-:]|\.\d+/g, '')}.json`, daCo = (await readdir(o)).filter((t) => /^dem-/.test(t)).sort().at(-1) ?? '';
  let ms = Date.parse(cuoi.moc);
  while (tenLuc(ms) <= daCo) ms += 1000;
  const tenDem = tenLuc(ms);
  await ghi(join(o, tenDem), JSON.stringify({ ban: 1, bo, luc: cuoi.moc, muoi: so.muoi, goi: goiMoi, xoa, so: cuoi.so }));
  for (const h of xoa) co.delete(h);
  await ghi(pSo, JSON.stringify({ ...so, dem: tenDem, ds: Object.fromEntries(co) }));
  await rm(pTien, { force: true });
  Object.assign(kq, { ok: true, bo, so: cuoi.so, them, xoa: xoa.length });
}

/** Bỏ các bộ quá cũ, chỉ khi ba bộ mới nhất còn nguyên vẹn. Mỗi tuần kiểm lại bộ đang dùng. */
async function donVaKiem(kq) {
  const pK = join(O, 'kiem.json'), k = await docJson(pK, { luc: 0 }), bo = await cacBo();
  if (nay() - k.luc > 6.5 * 86400_000) {
    if (!(await kiemBo(kq.bo))) throw new Loi(`Bộ ${kq.bo} có gói bị hỏng hoặc bị xóa. Đổi tên thư mục đó rồi chạy lại để làm bộ mới.`);
    await ghi(pK, JSON.stringify({ luc: nay() })); await noiRa(`Đã kiểm ${kq.bo}: còn nguyên vẹn.`);
  }
  if (bo.length <= SO_BO) return;
  for (const b of bo.slice(-3)) if (!(await kiemBo(b))) { kq.nhac = `Bộ ${b} không đủ hoặc bị hỏng nên chưa dọn bộ cũ.`; return; }
  for (const b of bo.slice(0, -SO_BO)) { await rm(join(O, b), { recursive: true }); await noiRa(`Đã bỏ bộ cũ ${b}.`); }
}

async function chanTrung() {
  const p = join(O, 'dang-chay.khoa');
  const st = await stat(p).catch(() => null);
  if (st && Date.now() - st.mtimeMs > 5 * 60_000) await rm(p, { force: true });
  try { await (await open(p, 'wx')).close(); } catch (e) { if (e.code === 'EEXIST') throw Object.assign(new Loi('Một lần sao lưu khác đang chạy.'), { trung: true }); throw e; }
  const t = setInterval(() => { const n = new Date(); utimes(p, n, n).catch(() => {}); }, 30_000);
  return async () => { clearInterval(t); await rm(p, { force: true }); };
}

const kq = { ok: false, co: 0 }, tu = Date.now();
let ch = null, mo = null, trung = false;
try {
  ch = await docJson(join(O, 'cau-hinh.json'));
  if (!THU) khoa = await docJson(join(O, 'khoa-doc.json'));
  if (khoa && khoa.project_id !== ch.duAn) throw new Loi('Chìa khóa đọc không phải của dự án này.');
  mo = await chanTrung();
  await chay(ch, kq);
  await donVaKiem(kq);
} catch (e) {
  trung = !!e.trung; kq.ok = false;
  kq.loi = e instanceof Loi ? e.message : e.code === 'ENOSPC' ? 'Ổ NAS đã đầy.' : `Lỗi ${e.code ?? e.name} trên NAS.`;
} finally { await mo?.(); }
const phut = Math.round((Date.now() - tu) / 60_000);
await noiRa(kq.ok ? `XONG: ${kq.so} mục, thêm hoặc đổi ${kq.them}, đã xóa ${kq.xoa}, ghi ${(kq.co / MB).toFixed(1)} MB, ${phut} phút.${kq.nhac ? ` ${kq.nhac}` : ''}` : `LỖI: ${kq.loi}`);
if (!trung && ch?.bao && ch.maBao) {
  const b = JSON.stringify({ ok: kq.ok, so: kq.so ?? 0, them: kq.them ?? 0, xoa: kq.xoa ?? 0, mb: +(kq.co / MB).toFixed(1), phut, bo: kq.bo ?? '', loi: kq.loi ?? '', nhac: kq.nhac ?? '' });
  for (let i = 0; i < 4; i++) { try { const r = await fetch(ch.bao, { method: 'POST', headers: { 'content-type': 'application/json', authorization: `Bearer ${ch.maBao}` }, body: b, signal: AbortSignal.timeout(20_000) }); if (r.ok) break; if (i === 3 || r.status < 500) { await noiRa(`Không báo được về app (${r.status}).`); break; } } catch { if (i === 3) await noiRa('Không báo được về app: mất mạng.'); } await nghi(3000 * (i + 1)); }
}
process.exitCode = kq.ok ? 0 : 1;
