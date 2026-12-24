// Firebase: đăng nhập, danh sách nhân viên, kho font chung. Dùng chung dự án với Studio.
import '../../studio/firebase-config.js';
import { deleteApp, initializeApp, type FirebaseOptions } from 'firebase/app';
import { browserLocalPersistence, connectAuthEmulator, createUserWithEmailAndPassword, indexedDBLocalPersistence, initializeAuth, inMemoryPersistence, sendPasswordResetEmail, signInWithEmailAndPassword, signOut, type Auth } from 'firebase/auth';
import { Bytes, collection, connectFirestoreEmulator, deleteDoc, doc, getDoc, getDocs, getFirestore, serverTimestamp, setDoc, updateDoc, writeBatch, type Timestamp } from 'firebase/firestore/lite';
import type { FontMeta } from './kho-font';

/** Email quản trị, giống firebase/firestore.rules. Quyền thật do quy tắc trên máy chủ quyết định. */
const QUAN_TRI = ['jinzo.davis@gmail.com'];
const PHAN = 900_000;
export const FONT_TOI_DA = 10 * 1024 * 1024;

export interface Nguoi { uid: string; email: string; ten: string; quanTri: boolean }
export interface NhanVien { uid: string; email: string; ten: string; mo: boolean }

const cauHinh = (window as unknown as { DAVIS_FIREBASE_CONFIG: FirebaseOptions }).DAVIS_FIREBASE_CONFIG, GIA_LAP = import.meta.env.VITE_GIA_LAP;
const noiAuth = (a: Auth) => { if (GIA_LAP) connectAuthEmulator(a, 'http://127.0.0.1:9099', { disableWarnings: true }); return a; };
// Tên riêng để đăng nhập DS File và đăng nhập quản trị Studio trên cùng máy không đụng nhau.
const app = initializeApp(cauHinh, 'ds-file'), auth = noiAuth(initializeAuth(app, { persistence: [indexedDBLocalPersistence, browserLocalPersistence] })), db = getFirestore(app);
if (GIA_LAP) connectFirestoreEmulator(db, '127.0.0.1', 8080);

const LOI: Record<string, string> = {
  'auth/invalid-credential': 'Email hoặc mật khẩu chưa đúng.', 'auth/user-not-found': 'Email hoặc mật khẩu chưa đúng.', 'auth/wrong-password': 'Email hoặc mật khẩu chưa đúng.',
  'auth/invalid-email': 'Email chưa đúng.', 'auth/user-disabled': 'Tài khoản này đã bị khóa.', 'auth/too-many-requests': 'Thử sai nhiều lần quá. Đợi vài phút rồi làm lại.',
  'auth/network-request-failed': 'Không có mạng. Kiểm tra mạng rồi thử lại.', 'auth/weak-password': 'Mật khẩu phải có ít nhất 6 ký tự.',
  'permission-denied': 'Tài khoản này không có quyền làm việc đó.', unavailable: 'Không kết nối được máy chủ. Kiểm tra mạng rồi thử lại.',
};
const ma = (e: unknown) => (e as { code?: string }).code ?? '';
const bangLoi = (e: unknown) => new Error(LOI[ma(e)] ?? `Máy chủ báo lỗi: ${ma(e) || (e as Error).message}`);
const chay = async <T>(f: () => Promise<T>): Promise<T> => { try { return await f(); } catch (e) { throw e instanceof Error && e.name === 'DS' ? e : bangLoi(e); } };

/** Tài khoản đang nhớ trên máy này; null là chưa đăng nhập. */
export async function dangNho(): Promise<{ uid: string; email: string } | null> {
  await auth.authStateReady();
  const u = auth.currentUser;
  return u && { uid: u.uid, email: u.email ?? '' };
}
/** Hỏi máy chủ xem tài khoản có trong danh sách nhân viên không. null là không được vào. Mất mạng thì báo lỗi. */
export async function hoiQuyen(u: { uid: string; email: string }): Promise<Nguoi | null> {
  if (QUAN_TRI.includes(u.email.toLowerCase())) return { ...u, ten: 'Quản trị', quanTri: true };
  try {
    const d = (await getDoc(doc(db, 'dsNhanVien', u.uid))).data();
    return d?.mo === true ? { ...u, ten: String(d.ten), quanTri: false } : null;
  } catch (e) { if (ma(e) === 'permission-denied') return null; throw bangLoi(e); }
}
export const dangNhap = (email: string, mk: string) => chay(() => signInWithEmailAndPassword(auth, email, mk));
export const dangXuat = () => signOut(auth);
export const quenMatKhau = (email: string) => chay(async () => { auth.languageCode = 'vi'; await sendPasswordResetEmail(auth, email); });

// ---- Nhân viên (chỉ quản trị)
export const dsNhanVien = () => chay(async () => (await getDocs(collection(db, 'dsNhanVien'))).docs.map((d): NhanVien => ({ uid: d.id, email: String(d.get('email')), ten: String(d.get('ten')), mo: d.get('mo') === true })));
export const moKhoa = (uid: string, mo: boolean) => chay(() => updateDoc(doc(db, 'dsNhanVien', uid), { mo }));
const ghiNhanVien = (uid: string, email: string, ten: string) => setDoc(doc(db, 'dsNhanVien', uid), { email, ten, mo: true, luc: serverTimestamp() });
/** Tạo bằng một phiên phụ để quản trị không bị đăng xuất. Trả 'da-co' nếu email đã có tài khoản. */
export async function themNhanVien(email: string, ten: string, mk: string): Promise<'xong' | 'da-co'> {
  const phu = initializeApp(cauHinh, `phu-${Date.now()}`);
  try {
    const u = await createUserWithEmailAndPassword(noiAuth(initializeAuth(phu, { persistence: inMemoryPersistence })), email, mk);
    await ghiNhanVien(u.user.uid, email, ten);
    return 'xong';
  } catch (e) {
    if (ma(e) === 'auth/email-already-in-use') return 'da-co';
    throw bangLoi(e);
  } finally { await deleteApp(phu); }
}
export const capQuyen = (uid: string, email: string, ten: string) => chay(() => ghiNhanVien(uid, email, ten));

// ---- Thư viện demo
export interface Demo { id: string; ma: string; ten: string; tenSua: string; luc: number; anh: Uint8Array<ArrayBuffer> }
const NOI_DUNG = 900_000;
const doiNen = async (b: BlobPart, s: GenericTransformStream) => new Uint8Array(await new Response(new Blob([b]).stream().pipeThrough(s as ReadableWritablePair<Uint8Array<ArrayBuffer>, Uint8Array<ArrayBuffer>>)).arrayBuffer());
const thanhDemo = (id: string, d: Record<string, unknown>): Demo => ({ id, ma: String(d.ma), ten: String(d.ten), tenSua: String(d.tenSua), luc: (d.luc as Timestamp).toMillis(), anh: new Uint8Array((d.anh as Bytes).toUint8Array()) });
export const dsDemo = () => chay(async () => (await getDocs(collection(db, 'dsDemo'))).docs.map((d) => thanhDemo(d.id, d.data())));
export const docDemo = (id: string) => chay(async () => { const d = await getDoc(doc(db, 'dsDemo', id)); return d.exists() ? thanhDemo(id, d.data()) : null; });
export const taiDemo = (id: string) => chay(async () => {
  const b = (await getDoc(doc(db, 'dsDemo', id, 'noiDung', 'svg'))).get('b') as Bytes | undefined;
  if (!b) throw Object.assign(new Error('Mẫu này đã bị xóa khỏi thư viện.'), { name: 'DS' });
  return new TextDecoder().decode(await doiNen(new Uint8Array(b.toUint8Array()), new DecompressionStream('gzip')));
});
/** Ghi thông tin và nội dung cùng một lần: không bao giờ có mẫu dở dang. */
export const ghiDemo = (id: string, m: { ma: string; ten: string; anh: Uint8Array; svg: string }, nguoi: Nguoi) => chay(async () => {
  const b = await doiNen(m.svg, new CompressionStream('gzip'));
  if (b.length > NOI_DUNG) throw Object.assign(new Error('Bản vẽ này quá nặng để đưa vào thư viện. Bớt hình rồi thử lại.'), { name: 'DS' });
  const w = writeBatch(db);
  w.set(doc(db, 'dsDemo', id), { ma: m.ma, ten: m.ten, anh: Bytes.fromUint8Array(m.anh), sua: nguoi.uid, tenSua: nguoi.ten, luc: serverTimestamp() });
  w.set(doc(db, 'dsDemo', id, 'noiDung', 'svg'), { b: Bytes.fromUint8Array(b) });
  await w.commit();
});
export const xoaDemo = (id: string) => chay(async () => { const w = writeBatch(db); w.delete(doc(db, 'dsDemo', id, 'noiDung', 'svg')); w.delete(doc(db, 'dsDemo', id)); await w.commit(); });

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
