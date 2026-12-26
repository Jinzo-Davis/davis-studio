// Ảnh đặt trên bản vẽ để đo và vẽ theo. Cất trong máy, và đi theo file khi lưu vào kho, đơn, mẫu demo. Không có trong nội dung bản vẽ.
import { anhHoThem, type AnhNen } from '../../loi/ds-anh';
import { dpiAnh } from '../../loi/co-anh';
import { toi } from './dang-nhap';
import { dayDsAnh, dayGoc, GOC_TOI_DA, taiDsAnh, taiGoc, type NoiAnh } from './may-chu-anh';
import { ghiMo } from './may-chu-kho';
import { khoDoc, khoGhi, khoGhiChac, khoKhoa, khoXoa } from './tep';

export type { AnhNen };
interface Nha { luc: number; anh: AnhNen[] }
/** Ảnh lớn hơn thì thu lại cho nhẹ, vẫn đủ nét để đo ảnh scan khổ A4. */
const CANH = 3600, NGAY = 86_400_000, GIU = 60 * NGAY;

const nguon = new Map<string, string | 'loi' | 'cho'>();
/** Địa chỉ ảnh để hiện; chưa tải xong thì trả 'cho' rồi gọi `xong` khi có. */
export function diaChi(goc: string, xong: () => void): string | 'loi' | 'cho' {
  const c = nguon.get(goc);
  if (c) return c;
  nguon.set(goc, 'cho');
  void docGoc(goc).then((b) => { nguon.set(goc, b ? URL.createObjectURL(b) : 'loi'); }, () => { nguon.set(goc, 'loi'); }).then(xong);
  return 'cho';
}
const trongMay = async (goc: string) => (await khoDoc<{ luc: number; anh: Blob }>(`anhgoc:${goc}`))?.anh;
/** Ảnh đang tải từ máy chủ về. */
const dangTai = new Map<string, Promise<Blob | undefined>>();
export const docGoc = async (goc: string) => (await trongMay(goc)) ?? dangTai.get(goc);

/** Cất ảnh vào máy. `mm` là bề rộng thật nếu file có ghi độ phân giải của máy scan. */
export async function catAnh(f: Blob): Promise<{ goc: string; w: number; h: number; mm: number | null }> {
  const b = await createImageBitmap(f).catch(() => { throw new Error('Không đọc được ảnh này. Dùng ảnh JPG, PNG hoặc WebP; ảnh HEIC của iPhone thì đổi sang JPG trước.'); });
  const { width: w, height: h } = b, k = Math.min(1, CANH / Math.max(w, h)), goc = crypto.randomUUID();
  let anh = f;
  try {
    if (k < 1) {
      const c = new OffscreenCanvas(Math.round(w * k), Math.round(h * k)), g = c.getContext('2d')!;
      g.imageSmoothingQuality = 'high';
      g.drawImage(b, 0, 0, c.width, c.height);
      anh = await c.convertToBlob({ type: 'image/webp', quality: 0.92 });
    } else anh = new Blob([await f.arrayBuffer()], { type: f.type }); // tách khỏi file trên ổ, để file gốc bị xóa vẫn còn
  } finally { b.close(); }
  await khoGhiChac(`anhgoc:${goc}`, { luc: Date.now(), anh }).catch(() => { throw new Error('Máy không còn chỗ để cất ảnh này. Dọn bớt ổ cứng rồi thử lại.'); });
  nguon.set(goc, URL.createObjectURL(anh));
  // Ảnh dọc chụp ngang thì cỡ sau khi mở đã xoay đúng; độ phân giải hai chiều như nhau nên vẫn dùng được.
  const dpi = dpiAnh(await f.arrayBuffer());
  return { goc, w, h, mm: dpi && (Math.max(w, h) / dpi) * 25.4 <= 2000 ? (w / dpi) * 25.4 : null };
}

// ---- Ảnh đi theo đơn, file trong kho hoặc mẫu demo, riêng từng tài khoản
/** Tải sẵn về máy các ảnh chưa có. Hỏng thì lần mở sau tải lại. */
function taiVe(n: NoiAnh, gocs: string[]) {
  for (const goc of new Set(gocs)) if (!dangTai.has(goc)) {
    const p = (async () => {
      const co = await trongMay(goc).catch(() => undefined), b = co ? null : await taiGoc(n, goc).catch(() => null);
      if (!b) return co;
      const anh = new Blob([b]);
      await khoGhi(`anhgoc:${goc}`, { luc: Date.now(), anh }).catch(() => {});
      return anh;
    })();
    dangTai.set(goc, p);
    void p.then((b) => { if (!b) dangTai.delete(goc); else if (nguon.get(goc) === 'loi') nguon.delete(goc); });
  }
}
/** Thu ảnh cho vừa một tài liệu trên máy chủ. Mã hóa lại nên không còn thông tin nơi chụp trong ảnh. */
async function nenGoc(f: Blob): Promise<Uint8Array> {
  const b = await createImageBitmap(f);
  try {
    for (const [canh, q] of [[2600, 0.88], [2600, 0.75], [2000, 0.75], [1500, 0.7], [1000, 0.6]]) {
      const k = Math.min(1, canh / Math.max(b.width, b.height)), c = new OffscreenCanvas(Math.max(1, Math.round(b.width * k)), Math.max(1, Math.round(b.height * k))), g = c.getContext('2d')!;
      g.imageSmoothingQuality = 'high';
      g.drawImage(b, 0, 0, c.width, c.height);
      let r = await c.convertToBlob({ type: 'image/webp', quality: q });
      if (r.type !== 'image/webp') { g.globalCompositeOperation = 'destination-over'; g.fillStyle = '#fff'; g.fillRect(0, 0, c.width, c.height); r = await c.convertToBlob({ type: 'image/jpeg', quality: q }); } // Safari
      if (r.size <= GOC_TOI_DA) return new Uint8Array(await r.arrayBuffer());
    }
  } finally { b.close(); }
  throw new Error('Ảnh quá nặng để lưu theo file.');
}

export interface CoNha { don?: { ma: string }; kho?: { id: string }; demo?: { id: string } }
const noiCua = (b: CoNha): NoiAnh | null => (b.don ? { c: 'dsDon', id: b.don.ma } : b.kho ? { c: 'dsTk', id: b.kho.id } : b.demo ? { c: 'dsDemo', id: b.demo.id } : null);
export const nhaCua = (b: CoNha) => { const n = b.don ? `don:${b.don.ma}` : b.kho ? `kho:${b.kho.id}` : b.demo ? `demo:${b.demo.id}` : ''; return n && `anhcua:${toi?.uid ?? ''}:${n}`; };
/** Danh sách đã ghi gần nhất của từng nhà, để chỉ ghi khi có đổi. */
const daGhi = new Map<string, AnhNen[]>();
/** `co`: mã các ảnh đang có trên máy chủ; không có là chưa hỏi được, khi đó dùng ảnh đã nhớ trong máy. */
export async function docNha(b: CoNha): Promise<{ anh: AnhNen[]; co?: string[] }> {
  const k = nhaCua(b), noi = noiCua(b);
  if (!noi) return { anh: [] };
  const [n, ds] = await Promise.all([khoDoc<Nha>(k).catch(() => undefined), taiDsAnh(noi).catch(() => undefined)]);
  if (ds) taiVe(noi, ds.goc);
  const anh = ds?.anh ?? n?.anh ?? [];
  daGhi.set(k, n?.anh ?? []);
  if (n && Date.now() - n.luc > NGAY) await khoGhi(k, { ...n, luc: Date.now() }).catch(() => {});
  return { anh, co: ds === undefined ? undefined : ds?.anh.map((a) => a.id) ?? [] };
}
export interface DaLuuAnh { /** Danh sách đang có trên máy chủ; null là chưa lưu được. */ anh: AnhNen[] | null; co?: string[]; /** Ảnh người khác thêm trong lúc mình đang sửa. */ them: AnhNen[]; nhac: string; /** Vì sao ảnh chưa lên được. */ loi?: string }
/** Đưa ảnh lên theo file. `co` là các ảnh đã có lúc mở; null là thay hẳn ảnh cũ của file đó. */
export async function dayAnh(b: CoNha, ten: string, anh: AnhNen[], co: string[] | null): Promise<DaLuuAnh> {
  const noi = noiCua(b)!;
  try {
    const nay = await taiDsAnh(noi), them = co ? anhHoThem(anh, nay?.anh ?? [], co) : [], het = [...anh, ...them], len = new Set(nay?.goc), goc: string[] = [];
    if (!het.length && !nay?.anh.length) return { anh: het, co: [], them, nhac: '' };
    let mat = 0;
    for (const g of new Set(het.map((a) => a.goc))) {
      if (!len.has(g)) { const f = await docGoc(g); if (!f) { mat++; continue; } await dayGoc(noi, g, await nenGoc(f)); }
      goc.push(g);
    }
    await dayDsAnh(noi, ten, het, goc, nay?.goc ?? [], toi!);
    if (them.length && noi.c === 'dsTk') await ghiMo({ id: noi.id, ten }, toi!, 'Ảnh người khác vừa thêm').catch(() => {});
    if (them.length) taiVe(noi, them.map((a) => a.goc));
    return { anh: het, co: het.map((a) => a.id), them, nhac: (them.length ? ` Có thêm ${them.length} ảnh người khác vừa đặt vào.` : '') + (mat ? ` ${mat} ảnh không còn trong máy nên không lưu theo được.` : '') };
  } catch (e) {
    const s = (e as Error).message;
    return { anh: null, co: co ?? undefined, them: [], nhac: '', loi: `${/quyền/.test(s) ? `Máy chủ chưa cho lưu ảnh vì chưa dán quy tắc mới vào Firebase. ${toi?.quanTri ? 'Dán xong thì mở lại bản vẽ này, bấm Lưu.' : 'Báo chủ xưởng dán quy tắc, rồi bấm Lưu lại.'}` : `${s} Bấm Lưu lại để thử lần nữa.`} Trước lúc đó ảnh chỉ có trong máy này.` };
  }
}
export async function ghiNha(b: CoNha & { anh: AnhNen[] }): Promise<void> {
  const k = nhaCua(b);
  if (!k || daGhi.get(k) === b.anh || (!b.anh.length && !daGhi.get(k)?.length)) return;
  daGhi.set(k, b.anh);
  if (b.anh.length) await khoGhiChac(k, { luc: Date.now(), anh: b.anh } satisfies Nha); else await khoXoa(k);
}
/** Bỏ ảnh của bản vẽ hơn 60 ngày không mở, và ảnh gốc không còn bản vẽ nào dùng. */
export async function donAnh() {
  const khoa = (await khoKhoa()).map(String), con = new Set<string>(), nay = Date.now();
  if (!khoa.some((k) => k.startsWith('anhgoc:'))) return;
  for (const k of khoa) if (/^(anhcua|nhap|cu):/.test(k)) {
    const n = await khoDoc<Partial<Nha>>(k);
    if (k.startsWith('anhcua:') && nay - (n?.luc ?? 0) > GIU) { await khoXoa(k); continue; }
    n?.anh?.forEach((a) => con.add(a.goc));
  }
  for (const k of khoa) if (k.startsWith('anhgoc:') && !con.has(k.slice(7))) { const n = await khoDoc<{ luc: number }>(k); if (n && nay - n.luc > NGAY) await khoXoa(k); }
}
