// Firebase: đăng nhập, danh sách nhân viên, kho font chung. Dùng chung dự án với Studio.
import { docMauDa, type MauDa } from '../../loi/mau-da';
import type { SuaKhach } from '../../loi/sua-khach';
import '../../studio/firebase-config.js';
import { deleteApp, initializeApp, type FirebaseOptions } from 'firebase/app';
import { browserLocalPersistence, connectAuthEmulator, createUserWithEmailAndPassword, EmailAuthProvider, indexedDBLocalPersistence, initializeAuth, inMemoryPersistence, reauthenticateWithCredential, sendPasswordResetEmail, signInWithEmailAndPassword, signOut, updatePassword, type Auth } from 'firebase/auth';
import { Bytes, collection, connectFirestoreEmulator, deleteDoc, deleteField, doc, getCount, getDoc, getDocs, getFirestore, increment, limit, orderBy, query, runTransaction, serverTimestamp, setDoc, Timestamp, updateDoc, where, writeBatch, type DocumentReference, type Transaction, type WriteBatch } from 'firebase/firestore/lite';
import type { FontMeta } from './kho-font';

/** Email quản trị, giống firebase/firestore.rules. Quyền thật do quy tắc trên máy chủ quyết định. */
const QUAN_TRI = ['jinzo.davis@gmail.com'];
const PHAN = 900_000;
export const FONT_TOI_DA = 10 * 1024 * 1024;

/** Ba nơi cắt. Mã ngắn dùng trong quy tắc trên máy chủ. */
export const KHO = { hanoi: 'Hà Nội', hcm: 'Hồ Chí Minh', xuong: 'Xưởng' } as const;
export type Kho = keyof typeof KHO;
export const KHO_IDS = Object.keys(KHO) as Kho[];
/** Tài khoản cũ chưa có trường `thietKe` là người thiết kế. Admin có đủ quyền. */
export const quyenTu = (d: { thietKe?: unknown; kho?: unknown }, het: boolean) => ({ thietKe: het || d.thietKe !== false, kho: KHO_IDS.filter((k) => het || (Array.isArray(d.kho) && d.kho.includes(k))) });

/** `thietKe`: vẽ, đơn, thư viện demo, font. `kho`: kho file cắt được vào. `quanTri`: chủ xưởng, quản lý tài khoản. `quanLy`: chủ và admin, xem hết đơn, chuyển đơn, xóa mẫu và font. */
export interface Nguoi { uid: string; email: string; ten: string; quanTri: boolean; quanLy: boolean; thietKe: boolean; kho: Kho[] }
export interface NhanVien { uid: string; email: string; ten: string; mo: boolean; admin: boolean; chu: boolean; thietKe: boolean; kho: Kho[] }

const cauHinh = (window as unknown as { DAVIS_FIREBASE_CONFIG: FirebaseOptions }).DAVIS_FIREBASE_CONFIG, GIA_LAP = import.meta.env.VITE_GIA_LAP;
const noiAuth = (a: Auth) => { if (GIA_LAP) connectAuthEmulator(a, 'http://127.0.0.1:9099', { disableWarnings: true }); return a; };
// Tên riêng để đăng nhập DS File và đăng nhập quản trị Studio trên cùng máy không đụng nhau.
const app = initializeApp(cauHinh, 'ds-file'), auth = noiAuth(initializeAuth(app, { persistence: [indexedDBLocalPersistence, browserLocalPersistence] })), db = getFirestore(app);
export { db };
if (GIA_LAP) connectFirestoreEmulator(db, '127.0.0.1', 8080);

const LOI: Record<string, string> = {
  'auth/invalid-credential': 'Email hoặc mật khẩu chưa đúng.', 'auth/user-not-found': 'Email hoặc mật khẩu chưa đúng.', 'auth/wrong-password': 'Email hoặc mật khẩu chưa đúng.',
  'auth/invalid-email': 'Email chưa đúng.', 'auth/user-disabled': 'Tài khoản này đã bị khóa.', 'auth/too-many-requests': 'Thử sai nhiều lần quá. Đợi vài phút rồi làm lại.',
  'auth/network-request-failed': 'Không có mạng. Kiểm tra mạng rồi thử lại.', 'auth/weak-password': 'Mật khẩu phải có ít nhất 6 ký tự.',
  'resource-exhausted': 'Firebase báo đã hết mức dùng miễn phí trong ngày.',
  'permission-denied': 'Tài khoản này không có quyền làm việc đó.', unavailable: 'Không kết nối được máy chủ. Kiểm tra mạng rồi thử lại.',
};
export const ma = (e: unknown) => (e as { code?: string }).code ?? '';
const bangLoi = (e: unknown) => Object.assign(new Error(LOI[ma(e)] ?? `Máy chủ báo lỗi: ${ma(e) || (e as Error).message}`), { code: ma(e) });
export const chay = async <T>(f: () => Promise<T>): Promise<T> => { try { return await f(); } catch (e) { throw e instanceof Error && e.name === 'DS' ? e : bangLoi(e); } };

/** Tài khoản đang nhớ trên máy này; null là chưa đăng nhập. */
export async function dangNho(): Promise<{ uid: string; email: string } | null> {
  await auth.authStateReady();
  const u = auth.currentUser;
  return u && { uid: u.uid, email: u.email ?? '' };
}
/** Hỏi máy chủ xem tài khoản có trong danh sách nhân viên không. null là không được vào. Mất mạng thì báo lỗi. */
export async function hoiQuyen(u: { uid: string; email: string }): Promise<Nguoi | null> {
  if (QUAN_TRI.includes(u.email.toLowerCase())) return { ...u, ten: 'Quản trị', quanTri: true, quanLy: true, ...quyenTu({}, true) };
  try {
    const d = (await getDoc(doc(db, 'dsNhanVien', u.uid))).data();
    return d?.mo === true ? { ...u, ten: String(d.ten), quanTri: false, quanLy: d.vai === 'admin', ...quyenTu(d, d.vai === 'admin') } : null;
  } catch (e) { if (ma(e) === 'permission-denied') return null; throw bangLoi(e); }
}
export const dangNhap = (email: string, mk: string) => chay(() => signInWithEmailAndPassword(auth, email, mk));
export const dangXuat = () => signOut(auth);
export const quenMatKhau = (email: string) => chay(async () => { auth.languageCode = 'vi'; await sendPasswordResetEmail(auth, email); });

/** Tự đổi mật khẩu ngay trong app, phải nhập đúng mật khẩu đang dùng. */
export const doiMatKhau = (cu: string, moi: string) => chay(async () => {
  const u = auth.currentUser;
  if (!u?.email) throw loiDs('Đăng nhập lại rồi thử tiếp.');
  try { await reauthenticateWithCredential(u, EmailAuthProvider.credential(u.email, cu)); } catch (e) { if (/invalid-credential|wrong-password/.test(ma(e))) throw loiDs('Mật khẩu đang dùng chưa đúng.'); throw e; }
  await updatePassword(u, moi);
});
/** Chủ xưởng tạo mật khẩu mới cho nhân viên. Máy chủ kiểm quyền, app chỉ hiện mật khẩu một lần. */
export const matKhauMoiCho = (uid: string) => chay(async () => {
  const the = await auth.currentUser?.getIdToken();
  const r = await fetch('/api/matkhau', { method: 'POST', headers: { 'content-type': 'application/json', authorization: `Bearer ${the}` }, body: JSON.stringify({ uid }) }).catch(() => { throw loiDs('Không có mạng. Kiểm tra mạng rồi thử lại.'); });
  const j = await r.json().catch(() => ({})) as { mk?: string; ghi?: string };
  if (!r.ok || !j.mk) throw loiDs(j.ghi ?? 'Máy chủ chưa trả lời. Thử lại sau ít phút.');
  return j.mk;
});

// ---- Nhân viên (chủ xưởng quản lý; admin chỉ xem tên để chuyển đơn)
export const dsNhanVien = (toi: Nguoi) => chay(async () => {
  const doc1 = async () => (await getDocs(collection(db, 'dsNhanVien'))).docs.map((d): NhanVien => { const chu = QUAN_TRI.includes(String(d.get('email')).toLowerCase()), admin = d.get('vai') === 'admin'; return { uid: d.id, email: String(d.get('email')), ten: String(d.get('ten')), mo: d.get('mo') === true, admin, chu, ...quyenTu(d.data(), admin || chu) }; });
  let ds = await doc1();
  // Ghi tên chủ xưởng vào danh sách để admin chuyển đơn cho anh được.
  if (toi.quanTri && !ds.some((n) => n.uid === toi.uid)) { await setDoc(doc(db, 'dsNhanVien', toi.uid), { email: toi.email, ten: toi.ten, mo: true, vai: 'admin', luc: serverTimestamp() }); ds = await doc1(); }
  return ds.sort((a, b) => a.ten.localeCompare(b.ten, 'vi'));
});
export const datVai = (uid: string, admin: boolean) => chay(() => updateDoc(doc(db, 'dsNhanVien', uid), { vai: admin ? 'admin' : 'nhanvien' }));
export interface Quyen { thietKe: boolean; kho: Kho[] }
export const datQuyen = (uid: string, q: Quyen) => chay(() => updateDoc(doc(db, 'dsNhanVien', uid), { thietKe: q.thietKe, kho: q.kho }));
export const moKhoa = (uid: string, mo: boolean) => chay(() => updateDoc(doc(db, 'dsNhanVien', uid), { mo }));
const ghiNhanVien = (uid: string, email: string, ten: string, admin: boolean, q: Quyen) => setDoc(doc(db, 'dsNhanVien', uid), { email, ten, mo: true, vai: admin ? 'admin' : 'nhanvien', thietKe: q.thietKe, kho: q.kho, luc: serverTimestamp() });
/** Tạo bằng một phiên phụ để quản trị không bị đăng xuất. Trả 'da-co' nếu email đã có tài khoản. */
export async function themNhanVien(email: string, ten: string, mk: string, admin: boolean, q: Quyen): Promise<'xong' | 'da-co'> {
  const phu = initializeApp(cauHinh, `phu-${Date.now()}`);
  try {
    const u = await createUserWithEmailAndPassword(noiAuth(initializeAuth(phu, { persistence: inMemoryPersistence })), email, mk);
    await ghiNhanVien(u.user.uid, email, ten, admin, q);
    return 'xong';
  } catch (e) {
    if (ma(e) === 'auth/email-already-in-use') return 'da-co';
    throw bangLoi(e);
  } finally { await deleteApp(phu); }
}
export const capQuyen = (uid: string, email: string, ten: string, admin: boolean, q: Quyen) => chay(() => ghiNhanVien(uid, email, ten, admin, q));

// ---- Thư viện demo
export const loiDs = (s: string) => Object.assign(new Error(s), { name: 'DS' });
export interface Demo { id: string; ma: string; ten: string; tenSua: string; luc: number; anh: Uint8Array<ArrayBuffer> }
const NOI_DUNG = 900_000;
const doiNen = async (b: BlobPart, s: GenericTransformStream) => new Uint8Array(await new Response(new Blob([b]).stream().pipeThrough(s as ReadableWritablePair<Uint8Array<ArrayBuffer>, Uint8Array<ArrayBuffer>>)).arrayBuffer());
const nenLai = async (svg: string) => {
  const b = await doiNen(svg, new CompressionStream('gzip'));
  if (b.length > NOI_DUNG) throw loiDs('Bản vẽ này quá nặng để lưu chung. Bớt hình rồi thử lại.');
  return Bytes.fromUint8Array(b);
};
const giaiNen = async (b: Bytes) => new TextDecoder().decode(await doiNen(new Uint8Array(b.toUint8Array()), new DecompressionStream('gzip')));
const thanhDemo = (id: string, d: Record<string, unknown>): Demo => ({ id, ma: String(d.ma), ten: String(d.ten), tenSua: String(d.tenSua), luc: (d.luc as Timestamp).toMillis(), anh: new Uint8Array((d.anh as Bytes).toUint8Array()) });
/** Chỉ tải mẫu mới hoặc vừa đổi so với bản đã nhớ. Đếm lại tổng số: lệch tức là có mẫu bị xóa, khi đó mới tải hết. */
export const dsDemo = (nho: Demo[] = []) => chay(async () => {
  const c = collection(db, 'dsDemo'), het = async () => (await getDocs(c)).docs.map((d) => thanhDemo(d.id, d.data()));
  if (!nho.length) return het();
  const moi = (await getDocs(query(c, where('luc', '>', Timestamp.fromMillis(Math.max(...nho.map((m) => m.luc)) + 1))))).docs.map((d) => thanhDemo(d.id, d.data())), co = new Set(moi.map((m) => m.id));
  const ds = [...nho.filter((m) => !co.has(m.id)), ...moi];
  return (await getCount(c)).data().count === ds.length ? ds : het();
});
export const docDemo = (id: string) => chay(async () => { const d = await getDoc(doc(db, 'dsDemo', id)); return d.exists() ? thanhDemo(id, d.data()) : null; });
export const taiDemo = (id: string) => chay(async () => {
  const b = (await getDoc(doc(db, 'dsDemo', id, 'noiDung', 'svg'))).get('b') as Bytes | undefined;
  if (!b) throw loiDs('Mẫu này đã bị xóa khỏi thư viện.');
  return giaiNen(b);
});

// ---- Bản trước: lưu đè thì giữ lại đúng một bản. Quy tắc trên máy chủ bắt buộc như vậy.
export interface BanTruoc { k: string; phan: string; svg: string; tenSua: string; luc: number; tenDe: string; giu: number }
const giongNhau = (a: Uint8Array, b: Uint8Array) => a.length === b.length && a.every((v, i) => v === b[i]);
/** Một người lưu nhiều lần trong 12 giờ là một lần sửa: bản giữ lại vẫn là bản có trước khi người đó bắt đầu. */
const cungLanSua = (d: { get(k: string): unknown }, n: Nguoi) => d.get('sua') === n.uid && d.get('khoi') !== true && ((d.get('luc') as Timestamp | undefined)?.toMillis() ?? 0) > Date.now() - 12 * 3600_000;
/** Đồng hồ máy lệch với máy chủ thì hai bên có thể hiểu khác nhau về mốc 12 giờ: bị từ chối thì thử cách còn lại. */
export async function theoLanSua(f: (d: { get(k: string): unknown }) => boolean, ghi: (cung: (d: { get(k: string): unknown }) => boolean) => Promise<void>) {
  try { await ghi(f); } catch (e) { if (ma(e) !== 'permission-denied') throw e; await ghi((d) => !f(d)); }
}
export const lanSuaCua = (n: Nguoi) => (d: { get(k: string): unknown }) => cungLanSua(d, n);
/** Ghi bản vẽ, chép bản đang có sang `banCu` trong cùng một lần. `khoi`: đang lấy lại bản trước. */
const ghiDe = (cha: DocumentReference, phan: string, b: Bytes, n: Nguoi, ghiCha: (t: Transaction | WriteBatch) => void, khoi = false) => theoLanSua(lanSuaCua(n), (cung) => runTransaction(db, async (t) => {
  const nd = doc(cha, 'noiDung', phan), rCu = doc(cha, 'banCu', phan), [c, cu, bc] = await Promise.all([t.get(cha), t.get(nd), t.get(rCu)]), truoc = cu.get('b') as Bytes | undefined;
  ghiCha(t);
  if (truoc && giongNhau(truoc.toUint8Array(), b.toUint8Array())) return;
  if (truoc && !(bc.exists() && cung(cu))) t.set(rCu, { phan, b: truoc, tenSua: cu.get('tenSua') ?? c.get('tenSua'), luc: cu.get('luc') ?? c.get('luc'), de: n.uid, tenDe: n.ten, giu: serverTimestamp() });
  t.set(nd, { b, tenSua: n.ten, sua: n.uid, luc: serverTimestamp(), ...(khoi ? { khoi: true } : {}) });
}));
/** Bản trước của từng phần. Thời trước app giữ nhiều bản, chỉ lấy bản mới nhất. */
export const dsBanCu = (kho: 'dsDemo' | 'dsDon', id: string) => chay(async () => {
  const co = new Set<unknown>(), ds = (await getDocs(query(collection(db, kho, id, 'banCu'), orderBy('giu', 'desc'), limit(8)))).docs.filter((d) => !co.has(d.get('phan')) && co.add(d.get('phan')));
  return Promise.all(ds.map(async (d): Promise<BanTruoc> => {
    const t = (k: string) => (d.get(k) as Timestamp).toMillis();
    return { k: d.id, phan: String(d.get('phan')), svg: await giaiNen(d.get('b') as Bytes), tenSua: String(d.get('tenSua')), luc: t('luc'), tenDe: String(d.get('tenDe')), giu: t('giu') };
  }));
});
/** Ghi thông tin và nội dung cùng một lần: không bao giờ có mẫu dở dang. */
export const ghiDemo = (id: string, m: { ma: string; ten: string; anh: Uint8Array; svg: string }, nguoi: Nguoi, khoi = false) => chay(async () => {
  const b = await nenLai(m.svg);
  const r = doc(db, 'dsDemo', id);
  return ghiDe(r, 'svg', b, nguoi, (w) => void (w as WriteBatch).set(r, { ma: m.ma, ten: m.ten, anh: Bytes.fromUint8Array(m.anh), ...vet(nguoi) }), khoi);
});
/** Ảnh trên bản vẽ của một đơn, file hoặc mẫu, để xóa cùng. Quy tắc cũ chưa cho đọc thì cũng chưa có ảnh nào. */
export const tatCaAnh = async (cha: DocumentReference) => { try { return [...(await getDocs(collection(cha, 'anhNen', 'ds', 'goc'))).docs.map((d) => d.ref), doc(cha, 'anhNen', 'ds')]; } catch (e) { if (ma(e) === 'permission-denied') return []; throw e; } };
export const xoaDemo = (id: string) => chay(async () => { const anh = await tatCaAnh(doc(db, 'dsDemo', id)), w = writeBatch(db); anh.forEach((r) => w.delete(r)); w.delete(doc(db, 'dsDemo', id, 'noiDung', 'svg')); w.delete(doc(db, 'dsDemo', id)); await w.commit(); });

// ---- Đơn demo của khách. Mã tài liệu là mã đơn.
export type TrangThai = 'thietke' | 'dagui' | 'cansua' | 'dachot' | 'dacat';
export type PhanDon = 'demo' | 'cat';
export interface TinDon { khach: string; sdt: string; mauDa: string; ghiChu: string; /** Nơi sẽ cắt; trống là chưa chọn. */ kho: Kho | '' }
export interface Don extends TinDon { ma: string; giao: string; tenGiao: string; tenTao: string; taoLuc: number; tt: TrangThai; thang: string; coCat: boolean; anh: Uint8Array<ArrayBuffer>; tenSua: string; luc: number; /** Việc khách vừa làm trên Studio, chưa được xử lý. */ web?: KhachLam }
export interface KhachLam { viec: 'sua' | 'chot'; luc: number; coSua: boolean; ghiChu: string; coAnh: boolean; /** Màu da lúc khách chốt. */ mauDa?: string }
const thanhKhach = (d: Record<string, unknown>): KhachLam => ({ viec: d.viec === 'chot' ? 'chot' : 'sua', luc: (d.luc as Timestamp).toMillis(), coSua: d.coSua === true, ghiChu: String(d.ghiChu ?? ''), coAnh: d.coAnh === true, ...(d.mauDa ? { mauDa: String(d.mauDa) } : {}) });
const thanhDon = (ma: string, d: Record<string, unknown>): Don => {
  const s = (k: string) => String(d[k] ?? ''), t = (k: string) => (d[k] as Timestamp).toMillis();
  return { ma, khach: s('khach'), sdt: s('sdt'), mauDa: s('mauDa'), ghiChu: s('ghiChu'), kho: s('kho') as Kho | '', giao: s('giao'), tenGiao: s('tenGiao'), tenTao: s('tenTao'), taoLuc: t('taoLuc'), tt: d.tt as TrangThai, thang: s('thang'), coCat: d.coCat === true, anh: new Uint8Array((d.anh as Bytes).toUint8Array()), tenSua: s('tenSua'), luc: t('luc'), ...(d.web ? { web: thanhKhach(d.web as Record<string, unknown>) } : {}) };
};
const CHO: TrangThai[] = ['thietke', 'dagui', 'cansua', 'dachot'];
const vet = (n: Nguoi) => ({ sua: n.uid, tenSua: n.ten, luc: serverTimestamp() });
/** Đơn còn chờ, hoặc đơn đã gửi file cắt trong một tháng ("2026-12"). Nhân viên chỉ hỏi được đơn của mình. */
export const dsDon = (n: Nguoi, thang = '') => chay(async () => {
  const loc = [thang ? where('thang', '==', thang) : where('tt', 'in', CHO), ...(n.quanLy ? [] : [where('giao', '==', n.uid)])];
  return (await getDocs(query(collection(db, 'dsDon'), ...loc))).docs.map((d) => thanhDon(d.id, d.data()));
});
/** null: chưa có đơn này. 'khac': có rồi nhưng do người khác phụ trách. */
export const docDon = (id: string): Promise<Don | null | 'khac'> => chay(async () => {
  try { const d = await getDoc(doc(db, 'dsDon', id)); return d.exists() ? thanhDon(id, d.data()) : null; } catch (e) { if (ma(e) === 'permission-denied') return 'khac'; throw e; }
});
export const taiDon = (id: string, phan: PhanDon) => chay(async () => {
  const b = (await getDoc(doc(db, 'dsDon', id, 'noiDung', phan))).get('b') as Bytes | undefined;
  if (!b) throw loiDs('Không thấy bản vẽ của đơn này.');
  return giaiNen(b);
});
export const taoDon = (id: string, { kho, ...t }: TinDon, anh: Uint8Array, svg: string, n: Nguoi) => chay(async () => {
  const b = await nenLai(svg), w = writeBatch(db);
  w.set(doc(db, 'dsDon', id), { ...t, ...(kho ? { kho } : {}), giao: n.uid, tenGiao: n.ten, tao: n.uid, tenTao: n.ten, taoLuc: serverTimestamp(), tt: 'thietke', thang: '', coCat: false, anh: Bytes.fromUint8Array(anh), ...vet(n) });
  w.set(doc(db, 'dsDon', id, 'noiDung', 'demo'), { b });
  await w.commit();
});
/** Lưu bản vẽ của đơn. Ảnh nhỏ chỉ đổi theo bản demo. */
export const ghiBanVe = (id: string, phan: PhanDon, svg: string, anh: Uint8Array | null, n: Nguoi, khoi = false) => chay(async () => {
  const b = await nenLai(svg), r = doc(db, 'dsDon', id);
  return ghiDe(r, phan, b, n, (w) => void (w as WriteBatch).update(r, { ...(anh ? { anh: Bytes.fromUint8Array(anh) } : {}), ...(phan === 'cat' ? { coCat: true } : {}), ...(phan === 'demo' ? { web: deleteField() } : {}), ...vet(n) }), khoi);
});
/** Nhân viên không thấy và không đổi được số điện thoại khách. */
export const suaTinDon = (id: string, { kho, sdt, ...t }: TinDon, n: Nguoi) => chay(() => updateDoc(doc(db, 'dsDon', id), { ...t, ...(n.quanLy ? { sdt } : {}), kho: kho || deleteField(), ...vet(n) }));
/** Đổi màu da của đơn, khách vào Xem demo thấy ngay. Khách đã chốt thì không đổi. Trả về lần sửa ngay trước đó. */
export const doiMauDa = (id: string, mauDa: string, n: Nguoi) => chay(() => runTransaction(db, async (t) => {
  const r = doc(db, 'dsDon', id), s = await t.get(r);
  if (!s.exists()) throw loiDs('Không thấy đơn này.');
  if (['dachot', 'dacat'].includes(s.get('tt') as string)) throw loiDs(`Khách đã chốt đơn này với màu ${s.get('mauDa') || 'chưa ghi'}, nên chỉ đổi màu trên ảnh. Muốn đổi màu của đơn thì chuyển đơn về "Khách cần sửa".`);
  if (s.get('mauDa') !== mauDa) t.update(r, { mauDa, ...vet(n) });
  return (s.get('luc') as Timestamp).toMillis();
}));
const thangNay = () => { const d = new Date(); return `${d.getFullYear()}-${String(d.getMonth() + 1).padStart(2, '0')}`; };
export const datTrangThai = (id: string, tt: TrangThai, n: Nguoi) => chay(() => updateDoc(doc(db, 'dsDon', id), { tt, thang: tt === 'dacat' ? thangNay() : '', ...(tt === 'dagui' || tt === 'thietke' ? { web: deleteField() } : {}), ...vet(n) }));
/** File cắt đã vào kho: nhớ kho của đơn, khách đã chốt rồi thì chuyển đơn sang "Đã gửi file cắt". */
export const donDaGui = (id: string, kho: Kho, xong: boolean, n: Nguoi) => chay(() => updateDoc(doc(db, 'dsDon', id), { kho, ...(xong ? { tt: 'dacat', thang: thangNay() } : {}), ...vet(n) }));
export const chuyenDon = (ids: string[], cho: { uid: string; ten: string }, n: Nguoi) => chay(async () => {
  for (let i = 0; i < ids.length; i += 400) { const w = writeBatch(db); for (const id of ids.slice(i, i + 400)) w.update(doc(db, 'dsDon', id), { giao: cho.uid, tenGiao: cho.ten, ...vet(n) }); await w.commit(); }
});
/** Phần khách đã chỉnh trên Studio, và ảnh khách gửi kèm. */
export const docSuaKhach = (id: string) => chay(async () => JSON.parse(String((await getDoc(doc(db, 'dsDon', id, 'noiDung', 'khach'))).get('j') ?? '{"doi":[],"them":[]}')) as SuaKhach);
export const docAnhKhach = (id: string) => chay(async () => { const b = (await getDoc(doc(db, 'dsDon', id, 'noiDung', 'anhKhach'))).get('b') as Bytes | undefined; return b ? new Uint8Array(b.toUint8Array()) : null; });
export const lichSuDon = (id: string) => chay(async () => (await getDocs(collection(db, 'dsDon', id, 'lichSu'))).docs.map((d) => thanhKhach({ ...d.data(), coSua: d.get('j') !== '{"doi":[],"them":[]}' })).sort((a, b) => b.luc - a.luc));
/** Số đơn khách đã chốt hoặc cần sửa. Đếm trên máy chủ nên chỉ tốn một, hai lượt đọc. */
export const demCanLam = (n: Nguoi) => chay(async () => (await getCount(query(collection(db, 'dsDon'), where('tt', 'in', ['cansua', 'dachot']), ...(n.quanLy ? [] : [where('giao', '==', n.uid)])))).data().count);
let mauDa: Promise<MauDa[]> | null = null;
/** Bảng màu da anh đã đưa lên Studio. */
export const dsMauDa = () => (mauDa ??= chay(async () => docMauDa((await getDoc(doc(db, 'davisStudio', 'catalog'))).get('leathers'))).catch((e) => { mauDa = null; throw e; }));
export const xoaDon = (id: string) => chay(async () => {
  const doc1 = async (c: string) => (await getDocs(collection(db, 'dsDon', id, c))).docs.map((d) => d.ref), ls = await doc1('lichSu');
  // Mã đơn có thể dùng lại, nên bản cũ phải xóa theo đơn. Quy tắc cũ chưa cho đọc thì cũng chưa có bản cũ nào.
  const cu = await doc1('banCu').catch((e) => { if (ma(e) === 'permission-denied') return []; throw e; });
  const ds = [doc(db, 'dsDon', id), ...['demo', 'cat', 'khach', 'anhKhach'].map((p) => doc(db, 'dsDon', id, 'noiDung', p)), ...ls, ...cu, ...(await tatCaAnh(doc(db, 'dsDon', id)))];
  for (let i = 0; i < ds.length; i += 400) { const w = writeBatch(db); ds.slice(i, i + 400).forEach((r) => w.delete(r)); await w.commit(); }
});

// ---- Kho font chung
export async function maFont(b: ArrayBuffer): Promise<string> {
  return [...new Uint8Array(await crypto.subtle.digest('SHA-256', b))].slice(0, 20).map((v) => v.toString(16).padStart(2, '0')).join('');
}
export const dsFont = () => chay(async () => (await getDocs(collection(db, 'dsFont'))).docs.map((d) => ({ ...(d.data() as FontMeta), luc: undefined, cua: undefined, id: d.id, loai: 'xuong' }) as FontMeta).sort((a, b) => a.ho.localeCompare(b.ho)));
const soPhan = (i: number) => String(i).padStart(2, '0');
export const themFont = (id: string, b: ArrayBuffer, f: Pick<FontMeta, 'ho' | 'dam' | 'nghieng' | 'duDau' | 'bang'>, nguoi: Nguoi) => chay(async () => {
  const phan = Math.ceil(b.byteLength / PHAN);
  // Ghi đủ các phần rồi mới ghi tên vào kho: mất mạng giữa chừng thì font chưa hiện ra, thêm lại là được.
  for (let i = 0; i < phan; i++) await setDoc(doc(db, 'dsFont', id, 'phan', soPhan(i)), { b: Bytes.fromUint8Array(new Uint8Array(b, i * PHAN, Math.min(PHAN, b.byteLength - i * PHAN))) });
  await setDoc(doc(db, 'dsFont', id), { ho: f.ho, dam: f.dam, nghieng: f.nghieng, duDau: f.duDau, bang: f.bang, phan, cua: nguoi.uid, tenCua: nguoi.ten, luc: serverTimestamp() });
});
export const taiFont = (f: FontMeta) => chay(async () => {
  const ds = await Promise.all(Array.from({ length: f.phan ?? 0 }, async (_, i) => ((await getDoc(doc(db, 'dsFont', f.id, 'phan', soPhan(i)))).get('b') as Bytes | undefined)?.toUint8Array()));
  const r = new Uint8Array(ds.reduce((a, q) => a + (q?.length ?? 0), 0));
  let o = 0;
  for (const q of ds) if (q) { r.set(q, o); o += q.length; }
  if ((await maFont(r.buffer)) !== f.id) throw Object.assign(new Error(`Font ${f.ho} trong kho bị thiếu hoặc hỏng. Nhờ quản trị xóa rồi thêm lại.`), { name: 'DS' });
  return r.buffer;
});
export const xoaFont = (f: FontMeta) => chay(async () => {
  await deleteDoc(doc(db, 'dsFont', f.id));
  for (let i = 0; i < (f.phan ?? 0); i++) await deleteDoc(doc(db, 'dsFont', f.id, 'phan', soPhan(i)));
});

// ---- Nội dung nặng: nén, cắt thành các phần dưới 1 MB nằm trong ngăn `phan`, có dấu để biết tải về đủ hay thiếu
export const doPhan = async (r: DocumentReference, b: Uint8Array<ArrayBuffer>) => {
  const nen = await doiNen(b, new CompressionStream('gzip')), phan = Math.ceil(nen.length / PHAN), mieng = (i: number) => doc(r, 'phan', soPhan(i));
  // Chưa ghi xong thì dọn các phần đã đẩy lên. Nếu thật ra đã xong thì máy chủ không cho xóa.
  const don = () => { for (let i = 0; i < phan; i++) void deleteDoc(mieng(i)).catch(() => {}); };
  if (phan > 12) throw loiDs('Bản này quá nặng để lưu vào kho.');
  const bam = await maFont(b.buffer);
  try { for (let i = 0; i < phan; i++) await setDoc(mieng(i), { b: Bytes.fromUint8Array(nen.slice(i * PHAN, (i + 1) * PHAN)) }); } catch (e) { don(); throw e; }
  return { phan, bam, don };
};
/** null là thiếu phần hoặc sai dấu. */
export const docPhan = async (r: DocumentReference, phan: number, bam: string) => {
  const ds = await Promise.all(Array.from({ length: phan }, async (_, i) => ((await getDoc(doc(r, 'phan', soPhan(i)))).get('b') as Bytes | undefined)?.toUint8Array() ?? new Uint8Array()));
  const b = await doiNen(await new Blob(ds.map((x) => new Uint8Array(x))).arrayBuffer(), new DecompressionStream('gzip')).catch(() => null);
  return b && (await maFont(b.buffer)) === bam ? b : null;
};

// ---- Kho file cắt: mỗi nơi một ngăn riêng, dsKhoCat/{kho}/tep/{id}
export type TtCat = 'cho' | 'dangcat' | 'dacat' | 'thay';
export interface TepCat {
  id: string; kho: Kho; ma: string; ten: string; duoi: 'ai' | 'dxf' | 'cdr'; mauDa: string; soLuong: number; ghiChu: string; anh: Uint8Array<ArrayBuffer>; phan: number; bam: string;
  /** Lời nhắc khi file này thay cho bản thợ đã lấy. */ nhac: string; gui: string; tenGui: string; luc: number; sua: number; tt: TtCat; thang: string; tenLay: string; layLuc: number; tenXong: string; xongLuc: number;
  /** Lúc nội dung file được dọn khỏi app, chỉ còn trên NAS. 0 là còn đủ. */ don: number;
}
const TEP_TOI_DA = 10 * 1024 * 1024;
const nganCat = (k: Kho) => collection(db, 'dsKhoCat', k, 'tep');
const thanhTep = (kho: Kho, id: string, d: Record<string, unknown>): TepCat => {
  const s = (k: string) => String(d[k] ?? ''), l = (k: string) => (d[k] as Timestamp | undefined)?.toMillis() ?? 0;
  return { id, kho, ma: s('ma'), ten: s('ten'), duoi: d.duoi as TepCat['duoi'], mauDa: s('mauDa'), soLuong: Number(d.soLuong), ghiChu: s('ghiChu'), anh: new Uint8Array((d.anh as Bytes).toUint8Array()), phan: Number(d.phan), bam: s('bam'), nhac: s('nhac'), gui: s('gui'), tenGui: s('tenGui'), luc: l('luc'), sua: l('sua'), tt: d.tt as TtCat, thang: s('thang'), tenLay: s('tenLay'), layLuc: l('layLuc'), tenXong: s('tenXong'), xongLuc: l('xongLuc'), don: l('don') };
};
const DA_DON = 'File này đã cắt quá 7 ngày nên đã dọn khỏi app. Gửi lại từ bản vẽ, hoặc nhờ chủ xưởng lấy trên NAS.';
const conCat = (t: { tt: TtCat }) => t.tt === 'cho' || t.tt === 'dangcat';
const CON: TtCat[] = ['cho', 'dangcat'];
/** File còn phải cắt. Lần sau chỉ hỏi file mới đổi, rồi đếm lại: lệch thì tải hết. Mỗi phút hỏi một lần vẫn không tốn lượt đọc. */
export const dsTepCat = (kho: Kho, nho?: TepCat[], moc = 0) => chay(async (): Promise<{ ds: TepCat[]; moc: number }> => {
  const c = nganCat(kho), con = query(c, where('tt', 'in', CON)), doc1 = async (q: typeof con) => (await getDocs(q)).docs.map((d) => thanhTep(kho, d.id, d.data())), mocCua = (x: TepCat[]) => Math.max(moc, ...x.map((t) => t.sua));
  if (nho && moc) {
    const moi = await doc1(query(c, where('sua', '>', Timestamp.fromMillis(moc + 1)))), co = new Set(moi.map((t) => t.id)), ds = [...nho.filter((t) => !co.has(t.id)), ...moi.filter(conCat)];
    if ((await getCount(con)).data().count === ds.length) return { ds, moc: mocCua(moi) };
  }
  const ds = await doc1(con);
  return { ds, moc: mocCua(ds) };
});
/** File đã cắt xong hoặc đã bị thay trong một tháng. */
export const dsTepXong = (kho: Kho, thang: string) => chay(async () => (await getDocs(query(nganCat(kho), where('thang', '==', thang)))).docs.map((d) => thanhTep(kho, d.id, d.data())));
/** Các file đã gửi của một mã đơn, ở mọi kho mình vào được, kể cả file mình gửi sang kho khác trước đây. */
export const tepCuaMa = (m: string, n: Nguoi) => chay(async () => (await Promise.all(KHO_IDS.map(async (k) => (await getDocs(query(nganCat(k), where('ma', '==', m), ...(n.kho.includes(k) ? [] : [where('gui', '==', n.uid)])))).docs.map((d) => thanhTep(k, d.id, d.data()))))).flat());
export interface GuiTep { ma: string; ten: string; duoi: TepCat['duoi']; mauDa: string; soLuong: number; ghiChu: string; anh: Uint8Array; b: Uint8Array<ArrayBuffer> }
/** Gửi file vào kho và đánh dấu các bản cũ đã bị thay, trong cùng một lần ghi. Trả về bản cũ thợ đã lấy, và bản cũ kịp cắt xong. */
export const guiTep = (kho: Kho, g: GuiTep, cu: TepCat[], n: Nguoi) => chay(async () => {
  if (g.b.length > TEP_TOI_DA) throw loiDs('File nặng quá 10 MB, chưa gửi vào kho được.');
  const r = doc(nganCat(kho)), { phan, bam, don } = await doPhan(r, g.b);
  try {
    return await runTransaction(db, async (t) => {
      const nay = (await Promise.all(cu.map(async (c) => ({ c, d: await t.get(doc(nganCat(c.kho), c.id)) })))).filter((x) => x.d.exists()).map((x) => thanhTep(x.c.kho, x.c.id, x.d.data()!));
      const thay = nay.filter(conCat), daLay = thay.filter((x) => x.tt === 'dangcat'), daCat = nay.filter((x) => x.tt === 'dacat');
      for (const x of thay) t.update(doc(nganCat(x.kho), x.id), { tt: 'thay', thang: thangNay(), sua: serverTimestamp(), boi: n.uid });
      // Bản trước nữa thợ đã lấy thì lời nhắc phải đi tiếp sang bản này.
      const truoc = [...daLay.map((x) => `${x.ten} ${x.tenLay} đã lấy`), ...thay.flatMap((x) => /^Bản mới\. Bỏ bản cũ (.+)\.$/.exec(x.nhac)?.[1] ?? [])];
      const nhac = truoc.length ? `Bản mới. Bỏ bản cũ ${[...new Set(truoc)].join(', ').slice(0, 260)}.` : thay.length ? 'Bản mới, thay cho bản gửi trước.' : '';
      t.set(r, { ma: g.ma, ten: g.ten, duoi: g.duoi, mauDa: g.mauDa, soLuong: g.soLuong, ghiChu: g.ghiChu, anh: Bytes.fromUint8Array(g.anh), phan, co: g.b.length, bam, nhac, gui: n.uid, tenGui: n.ten, luc: serverTimestamp(), sua: serverTimestamp(), boi: n.uid, tt: 'cho', thang: '' });
      return { daLay, daCat };
    });
  } catch (e) {
    don();
    throw e;
  }
});
const cuaTep = (t: TepCat) => doc(nganCat(t.kho), t.id);
/** Ghi nhật ký, chuyển sang Đang cắt, rồi mới tải được file: máy chủ bắt buộc đúng thứ tự này. */
export const layTep = (t: TepCat, n: Nguoi) => chay(async () => {
  await runTransaction(db, async (w) => {
    const r = cuaTep(t), l = doc(r, 'lay', n.uid), [d, cu] = await Promise.all([w.get(r), w.get(l)]);
    if (!d.exists()) throw loiDs('File này đã bị xóa khỏi kho.');
    if (d.get('tt') === 'thay') throw loiDs('File này đã được thay bằng bản mới. Lấy bản mới trong danh sách.');
    if (d.get('don')) throw loiDs(DA_DON);
    if (cu.exists()) w.update(l, { ten: n.ten, luc: serverTimestamp(), so: increment(1) }); else w.set(l, { ten: n.ten, luc: serverTimestamp(), so: 1 });
    if (d.get('tt') === 'cho') w.update(r, { tt: 'dangcat', lay: n.uid, tenLay: n.ten, layLuc: serverTimestamp(), sua: serverTimestamp(), boi: n.uid });
  });
  const b = await docPhan(cuaTep(t), t.phan, t.bam);
  if (!b) throw loiDs('File tải về bị thiếu. Bấm Lấy file lần nữa.');
  return b;
});
export const datTepCat = (t: TepCat, tt: 'cho' | 'dangcat' | 'dacat', n: Nguoi) => chay(() => runTransaction(db, async (w) => {
  const r = cuaTep(t), d = await w.get(r);
  if (!d.exists()) throw loiDs('File này đã bị xóa khỏi kho.');
  if (d.get('tt') === 'thay') throw loiDs('File này đã được thay bằng bản mới. Không cắt bản này nữa.');
  if (d.get('don')) throw loiDs(DA_DON);
  w.update(r, { tt, thang: tt === 'dacat' ? thangNay() : '', ...(tt === 'dacat' ? { tenXong: n.ten, xongLuc: serverTimestamp() } : {}), sua: serverTimestamp(), boi: n.uid });
}));
export const nhatKyLay = (t: TepCat) => chay(async () => (await getDocs(collection(cuaTep(t), 'lay'))).docs.map((d) => ({ ten: String(d.get('ten')), luc: (d.get('luc') as Timestamp).toMillis(), so: Number(d.get('so')) })).sort((a, b) => b.luc - a.luc));
export const xoaTep = (t: TepCat) => chay(async () => {
  const w = writeBatch(db), r = cuaTep(t);
  for (const d of (await getDocs(collection(r, 'lay'))).docs) w.delete(d.ref);
  for (let i = 0; i < t.phan; i++) w.delete(doc(r, 'phan', soPhan(i)));
  w.delete(r);
  await w.commit();
});
