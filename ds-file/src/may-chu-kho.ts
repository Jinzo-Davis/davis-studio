// Kho thiết kế chung trên máy chủ: thư mục, file, các bản đã lưu, thùng rác, nhật ký.
import { Bytes, collection, doc, deleteDoc, getDoc, getDocs, limit, orderBy, query, runTransaction, serverTimestamp, startAfter, Timestamp, where, writeBatch, type QueryDocumentSnapshot, type Transaction, type WriteBatch } from 'firebase/firestore/lite';
import { ghiDau } from '../../loi/chuyen-kho';
import { chay, db, docPhan, doPhan, lanSuaCua, loiDs, tatCaAnh, theoLanSua, type Nguoi } from './may-chu';

/** Hai gốc có sẵn, không nằm trong danh sách thư mục. */
export const GOC = { mau: 'Mẫu gốc', don: 'Đơn cũ' } as const;
export interface ThuMuc { id: string; ten: string; cha: string; xoa: boolean; luc: number }
export interface Tk {
  id: string; ten: string; tm: string; ban: string; /** Việc cần xem lại sau khi đổi từ file khác; trống là không có. */ xem: string;
  nguon: string; /** Mã người lưu gần nhất. */ sua: string; tenSua: string; suaLuc: number; xoa: '' | 'rac' | 'han'; tenXoa: string; xoaLuc: number; luc: number;
  /** Bản trước lần sửa gần nhất, bản cũ duy nhất được giữ. */ truoc?: string;
  /** File chuyển từ NAS: cỡ, giờ sửa của file nguồn và bản đã đưa vào. */ goc?: string;
}
export type Viec = 'mo' | 'tao' | 'sua' | 'xuat' | 'chuyen' | 'xem' | 'xoa' | 'khoiphuc' | 'xoahan' | 'thumuc';
export const VIEC: Record<Viec, string> = { mo: 'Mở', tao: 'Đưa vào kho', sua: 'Lưu đè', xuat: 'Xuất ra', chuyen: 'Đổi tên, chuyển', xem: 'Đánh dấu đã xem lại', xoa: 'Bỏ vào thùng rác', khoiphuc: 'Khôi phục', xoahan: 'Xóa hẳn', thumuc: 'Thư mục' };

const cTk = collection(db, 'dsTk'), cTm = collection(db, 'dsThuMuc'), cNk = collection(db, 'dsNhatKy');
const l = (v: unknown) => (v as Timestamp | undefined)?.toMillis() ?? 0, s = (v: unknown) => String(v ?? '');
type Tl = QueryDocumentSnapshot;
const thanhTk = (d: Tl): Tk => ({ id: d.id, ten: s(d.get('ten')), tm: s(d.get('tm')), ban: s(d.get('ban')), xem: s(d.get('xem')), nguon: s(d.get('nguon')), sua: s(d.get('sua')), tenSua: s(d.get('tenSua')), suaLuc: l(d.get('suaLuc')), xoa: d.get('xoa') as Tk['xoa'], tenXoa: s(d.get('tenXoa')), xoaLuc: l(d.get('xoaLuc')), luc: l(d.get('luc')), truoc: s(d.get('truoc')), goc: s(d.get('goc')) });
const thanhTm = (d: Tl): ThuMuc => ({ id: d.id, ten: s(d.get('ten')), cha: s(d.get('cha')), xoa: d.get('xoa') === true, luc: l(d.get('luc')) });

/** Chỉ hỏi phần đổi từ mốc cũ, lùi 10 giây phòng hai máy ghi cùng lúc. Không có gì bị xóa hẳn khỏi danh sách nên không cần đếm lại. */
async function doi<T extends { id: string; luc: number }>(c: typeof cTk, thanh: (d: Tl) => T, nho: T[], bao?: (n: number) => void): Promise<T[]> {
  const ds = new Map(nho.map((x) => [x.id, x])), moc = nho.reduce((a, x) => Math.max(a, x.luc), 0), MOI_LAN = 1000;
  for (let sau: Tl | undefined; ;) {
    const r = (await getDocs(query(c, ...(moc ? [where('luc', '>=', Timestamp.fromMillis(moc - 10_000))] : []), orderBy('luc'), ...(sau ? [startAfter(sau)] : []), limit(MOI_LAN)))).docs;
    for (const d of r) { const x = thanh(d); ds.set(x.id, x); }
    if (r.length < MOI_LAN) return [...ds.values()];
    bao?.(ds.size);
    sau = r[r.length - 1];
  }
}
export const dsTk = (nho: Tk[], bao?: (n: number) => void) => chay(() => doi(cTk, thanhTk, nho, bao));
export const dsThuMuc = (nho: ThuMuc[]) => chay(() => doi(cTm, thanhTm, nho));

/** Mỗi việc kèm một dòng nhật ký trong cùng lần ghi; máy chủ bắt buộc như vậy. Trả mã dòng để ghi vào file. */
export function ghiNk(w: Transaction | WriteBatch, viec: Viec, tep: string, tenTep: string, n: Nguoi, ghi = ''): string {
  const r = doc(cNk);
  (w as WriteBatch).set(r, { uid: n.uid, ten: n.ten, viec, tep, tenTep: tenTep.slice(0, 200), ghi: ghi.slice(0, 300), luc: serverTimestamp() });
  return r.id;
}
export const ghiXuat = (tep: string, tenTep: string, ghi: string, n: Nguoi) => chay(async () => { const w = writeBatch(db); ghiNk(w, 'xuat', tep, tenTep, n, ghi); await w.commit(); });

/** Lần sao lưu về NAS gần nhất. null là chưa cài. */
export const tinhSaoLuu = () => chay(async () => { const d = await getDoc(doc(db, 'dsSaoLuu', 'tinhHinh')); return d.exists() ? { tot: l(d.get('tot')), luc: l(d.get('luc')), so: Number(d.get('so') ?? 0), xoa: Number(d.get('xoa') ?? 0), loi: s(d.get('loi')), nhac: s(d.get('nhac')) } : null; });

// ---- Thư mục
const tm = (ten: string, cha: string, xoa: boolean, n: Nguoi) => ({ ten, cha, xoa, nguoi: n.uid, luc: serverTimestamp() });
export const ghiThuMuc = (id: string, ten: string, cha: string, xoa: boolean, n: Nguoi, ghi: string) => chay(async () => { const w = writeBatch(db); w.set(doc(cTm, id), tm(ten, cha, xoa, n)); ghiNk(w, 'thumuc', '', ten, n, ghi); await w.commit(); });

// ---- File
export interface NoiDungTk { svg: string; anh: Uint8Array }
/** Người khác đã lưu đè, hoặc file đã bị bỏ, sau lúc mình mở. */
export class LechBan extends Error { name = 'DS'; constructor(public nay: Tk | null) { super('File trong kho đã đổi sau lúc mở.'); } }
const docTk1 = async (id: string) => { const d = await getDoc(doc(cTk, id)); return d.exists() ? thanhTk(d) : null; };
export const docTk = (id: string) => chay(() => docTk1(id));
const datBan = (w: Transaction, id: string, ban: string, nd: NoiDungTk, p: { phan: number; bam: string }, n: Nguoi) => w.set(doc(cTk, id, 'ban', ban), { anh: Bytes.fromUint8Array(nd.anh), phan: p.phan, co: nd.svg.length, bam: p.bam, sua: n.uid, tenSua: n.ten, luc: serverTimestamp() });
/** Đứt mạng lúc chờ trả lời: có khi máy chủ đã ghi xong rồi, hỏi lại trước khi báo lỗi. */
const daGhi = async (id: string, ban: string) => (await docTk1(id).catch(() => null))?.ban === ban;
const chuBan = (svg: string) => new TextEncoder().encode(svg);
/** File trên NAS lúc đọc. */
type Nas = { co: number; sua: number };
/** `id` có sẵn (chuyển từ NAS): file đã có trong kho thì giữ nguyên, trả `co`. */
export const themTk = (t: { ten: string; tm: string; xem?: string; nguon?: string; id?: string; nas?: Nas; ghi?: string }, nd: NoiDungTk, n: Nguoi) => chay(async (): Promise<{ id: string; ban: string; co?: boolean }> => {
  const id = t.id ?? crypto.randomUUID(), ban = crypto.randomUUID(), p = await doPhan(doc(cTk, id, 'ban', ban), chuBan(nd.svg));
  try {
    const co = await runTransaction(db, async (w) => {
      if (t.id && (await w.get(doc(cTk, id))).exists()) return true;
      datBan(w, id, ban, nd, p, n);
      w.set(doc(cTk, id), { ten: t.ten, tm: t.tm, ban, xem: (t.xem ?? '').slice(0, 500), nguon: (t.nguon ?? '').slice(0, 200), sua: n.uid, tenSua: n.ten, suaLuc: serverTimestamp(), xoa: '', tenXoa: '', ...(t.nas ? { goc: ghiDau(t.nas, ban) } : {}), nk: ghiNk(w, 'tao', id, t.ten, n, t.ghi ?? t.nguon), luc: serverTimestamp() });
      return false;
    });
    if (co) { p.don(); return { id, ban: '', co }; }
  } catch (e) {
    const nay = await docTk1(id).catch(() => null);
    if (nay?.ban !== ban) { p.don(); if (nay && t.id) return { id, ban: nay.ban, co: true }; throw e; } // máy khác vừa đưa vào
  }
  return { id, ban };
});
/** Bỏ các bản không còn là bản đang dùng hay bản trước. Chưa dọn được thì lần lưu sau dọn tiếp. */
async function donBan(id: string) {
  try {
    const t = await docTk1(id);
    if (!t?.truoc) return;
    for (const b of (await getDocs(collection(db, 'dsTk', id, 'ban'))).docs) {
      if (b.id === t.ban || b.id === t.truoc) continue;
      const w = writeBatch(db);
      w.delete(b.ref);
      for (let i = 0; i < Number(b.get('phan')); i++) w.delete(doc(b.ref, 'phan', String(i).padStart(2, '0')));
      await w.commit();
    }
  } catch { /* lần lưu sau dọn tiếp */ }
}
/** Lưu đè. `tu` là bản lúc mở: người khác đã lưu bản khác thì ném LechBan, chưa ghi gì. */
export const luuTk = (id: string, tu: string, nd: NoiDungTk, n: Nguoi, nas?: Nas & { xem: string }) => chay(async (): Promise<string> => {
  const kiem = (t: Tk | null) => { if (!t || t.xoa || t.ban !== tu) throw new LechBan(t); return t; };
  kiem(await docTk1(id));
  const ban = crypto.randomUUID(), p = await doPhan(doc(cTk, id, 'ban', ban), chuBan(nd.svg));
  try {
    await theoLanSua(lanSuaCua(n), (cung) => runTransaction(db, async (w) => {
      const d = await w.get(doc(cTk, id)), t = kiem(d.exists() ? thanhTk(d) : null), truoc = t.truoc && cung(await w.get(doc(cTk, id, 'ban', t.ban))) ? t.truoc : t.ban;
      datBan(w, id, ban, nd, p, n);
      w.update(doc(cTk, id), { ban, truoc, sua: n.uid, tenSua: n.ten, suaLuc: serverTimestamp(), ...(nas ? { goc: ghiDau(nas, ban), xem: nas.xem.slice(0, 500) } : {}), nk: ghiNk(w, 'sua', id, t.ten, n, nas ? 'Cập nhật từ NAS' : ''), luc: serverTimestamp() });
    }));
  } catch (e) { if (!(await daGhi(id, ban))) { p.don(); throw e; } }
  void donBan(id);
  return ban;
});
/** Ghi nhật ký mở file: máy chủ có dòng này mới cho tải bản vẽ và ảnh. */
export const ghiMo = (t: Pick<Tk, 'id' | 'ten'>, n: Nguoi, ghi: string) => chay(async () => { const w = writeBatch(db); w.set(doc(cTk, t.id, 'mo', n.uid), { nk: ghiNk(w, 'mo', t.id, t.ten, n, ghi), luc: serverTimestamp() }); await w.commit(); });
export const moTk = (t: Pick<Tk, 'id' | 'ten'>, ban: string, n: Nguoi, ghi = '') => chay(async () => {
  await ghiMo(t, n, ghi);
  const r = doc(cTk, t.id);
  const b = await getDoc(doc(r, 'ban', ban));
  if (!b.exists()) throw loiDs('File này đã bị xóa khỏi kho.');
  const nd = await docPhan(b.ref, Number(b.get('phan')), s(b.get('bam')));
  if (!nd) throw loiDs('Bản vẽ tải về bị thiếu. Mở lại lần nữa.');
  return new TextDecoder().decode(nd);
});
export const anhBan = (id: string, ban: string) => chay(async () => { const b = (await getDoc(doc(cTk, id, 'ban', ban))).get('anh') as Bytes | undefined; return b ? new Uint8Array(b.toUint8Array()) : null; });
export interface BanTk { id: string; tenSua: string; luc: number; anh: Uint8Array<ArrayBuffer> }
/** Bản đang dùng và bản trước đó. File có từ hồi giữ nhiều bản thì lấy bản mới nhất. */
export const haiBan = (id: string) => chay(async (): Promise<{ nay: Tk | null; ds: BanTk[] }> => {
  const [nay, r] = await Promise.all([docTk1(id), getDocs(query(collection(db, 'dsTk', id, 'ban'), orderBy('luc', 'desc'), limit(12)))]), truoc = nay?.truoc || r.docs.find((d) => d.id !== nay?.ban)?.id;
  return { nay, ds: r.docs.filter((d) => d.id === nay?.ban || d.id === truoc).map((d) => ({ id: d.id, tenSua: s(d.get('tenSua')), luc: l(d.get('luc')), anh: new Uint8Array((d.get('anh') as Bytes).toUint8Array()) })) };
});

const doiTin = (id: string, viec: Viec, n: Nguoi, f: (t: Tk) => { d: Record<string, unknown>; ghi: string }) => chay(() => runTransaction(db, async (w) => {
  const r = doc(cTk, id), g = await w.get(r);
  if (!g.exists()) throw loiDs('Không thấy file này trong kho.');
  const t = thanhTk(g), { d, ghi } = f(t);
  w.update(r, { ...d, nk: ghiNk(w, viec, id, t.ten, n, ghi), luc: serverTimestamp() });
}));
const conDung = (t: Tk) => { if (t.xoa) throw loiDs('File này đang ở thùng rác.'); };
export const suaTinTk = (id: string, m: { ten: string; tm: string }, ghi: string, n: Nguoi) => doiTin(id, 'chuyen', n, (t) => { conDung(t); return { d: { ten: m.ten, tm: m.tm }, ghi }; });
export const daXemTk = (id: string, n: Nguoi) => doiTin(id, 'xem', n, (t) => { conDung(t); return { d: { xem: '' }, ghi: t.xem }; });
/** Đã lấy xong ảnh trong file .cdr: ghi lại các việc còn phải xem. */
export const datXemTk = (id: string, xem: string, n: Nguoi) => doiTin(id, 'xem', n, (t) => { conDung(t); return { d: { xem: xem.slice(0, 500) }, ghi: 'Đã lấy ảnh chèn trong file .cdr' }; });
export const dungBanCu = (id: string, ban: string, ghi: string, n: Nguoi) => doiTin(id, 'khoiphuc', n, (t) => { conDung(t); return { d: { ban, truoc: t.ban, sua: n.uid, tenSua: n.ten, suaLuc: serverTimestamp() }, ghi }; });
export const boRac = (id: string, n: Nguoi) => doiTin(id, 'xoa', n, (t) => { conDung(t); return { d: { xoa: 'rac', tenXoa: n.ten, xoaLuc: serverTimestamp() }, ghi: '' }; });
export const layRac = (id: string, n: Nguoi) => doiTin(id, 'khoiphuc', n, () => ({ d: { xoa: '', tenXoa: '', xoaLuc: serverTimestamp() }, ghi: 'Lấy lại từ thùng rác' }));
/** Chỉ chủ xưởng. Đánh dấu trước rồi mới dọn nội dung: đứt mạng giữa chừng thì bấm lại vẫn dọn tiếp được. */
export const xoaHan = (t: Tk, n: Nguoi) => chay(async () => {
  if ((await docTk1(t.id))?.xoa !== 'han') await doiTin(t.id, 'xoahan', n, () => ({ d: { xoa: 'han', tenXoa: n.ten, xoaLuc: serverTimestamp() }, ghi: '' }));
  for (const r of await tatCaAnh(doc(cTk, t.id))) await deleteDoc(r);
  for (const b of (await getDocs(collection(db, 'dsTk', t.id, 'ban'))).docs) {
    for (let i = 0; i < Number(b.get('phan')); i++) await deleteDoc(doc(b.ref, 'phan', String(i).padStart(2, '0')));
    await deleteDoc(b.ref);
  }
});

// ---- Nhật ký
export interface DongNk { id: string; uid: string; ten: string; viec: Viec; tep: string; tenTep: string; ghi: string; luc: number }
export const NK_TOI_DA = 3000;
/** Đầu ghi chú của dòng "Đưa vào kho" do công cụ chuyển từ NAS ghi. */
export const NK_NAS = 'NAS: ';
/** Mỗi lần tải một phần, mới nhất trước. `tiep` tải phần cũ hơn, không có là đã hết. */
export interface TrangNk { ds: DongNk[]; tiep?: () => Promise<TrangNk> }
export const dsNhatKy = (tu: number, den: number, sau?: Tl): Promise<TrangNk> => chay(async () => {
  const r = (await getDocs(query(cNk, where('luc', '>=', Timestamp.fromMillis(tu)), where('luc', '<', Timestamp.fromMillis(den)), orderBy('luc', 'desc'), ...(sau ? [startAfter(sau)] : []), limit(NK_TOI_DA)))).docs;
  return { tiep: r.length < NK_TOI_DA ? undefined : () => dsNhatKy(tu, den, r[r.length - 1]), ds: r.map((d): DongNk => ({ id: d.id, uid: s(d.get('uid')), ten: s(d.get('ten')), viec: d.get('viec') as Viec, tep: s(d.get('tep')), tenTep: s(d.get('tenTep')), ghi: s(d.get('ghi')), luc: l(d.get('luc')) })) };
});
