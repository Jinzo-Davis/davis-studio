// Thử quy tắc Firestore trên bộ giả lập (không đụng dữ liệu thật). Chạy trong một thư mục tạm có cài
// firebase-tools, firebase, @firebase/rules-unit-testing và firebase.json trỏ tới firebase/firestore.rules:
//   npx firebase emulators:exec --only firestore --project demo-ds "node quy-tac.mjs <đường dẫn firestore.rules>"
import { readFileSync } from 'node:fs';
import { assertFails, assertSucceeds, initializeTestEnvironment } from '@firebase/rules-unit-testing';
import { Bytes, collection, deleteDoc, doc, getDoc, getDocs, serverTimestamp, setDoc, updateDoc, writeBatch } from 'firebase/firestore';

const env = await initializeTestEnvironment({ projectId: 'demo-ds', firestore: { rules: readFileSync(process.argv[2], 'utf8'), host: '127.0.0.1', port: 8080 } });
await env.clearFirestore();
const vai = (uid, email) => env.authenticatedContext(uid, { email }).firestore();
const la = env.unauthenticatedContext().firestore(), tu = vai('tu', 'tu@x.vn'), nv = vai('nv', 'nv@x.vn'), khoa = vai('khoa', 'khoa@x.vn'), qt = vai('qt', 'jinzo.davis@gmail.com');
await env.withSecurityRulesDisabled(async (c) => {
  const d = c.firestore();
  await setDoc(doc(d, 'dsNhanVien/nv'), { email: 'nv@x.vn', ten: 'NV', mo: true });
  await setDoc(doc(d, 'dsNhanVien/khoa'), { email: 'khoa@x.vn', ten: 'K', mo: false });
  await setDoc(doc(d, 'davisStudio/catalog'), { a: 1 });
});
const F = 'a'.repeat(40), G = 'b'.repeat(40), b = Bytes.fromUint8Array(new Uint8Array(1000));
const meta = (cua, o = {}) => ({ ho: 'VNI-Times', dam: false, nghieng: false, bang: 'vni', duDau: true, phan: 1, cua, tenCua: 'NV', luc: serverTimestamp(), ...o });
let n = 0;
const duoc = async (ten, p) => { n++; try { await assertSucceeds(p); } catch (e) { console.error('SAI, phải được:', ten, e.message); process.exitCode = 1; } };
const chan = async (ten, p) => { n++; try { await assertFails(p); } catch (e) { console.error('SAI, phải chặn:', ten, e.message); process.exitCode = 1; } };

// Studio giữ nguyên
await duoc('khách đọc catalog', getDoc(doc(la, 'davisStudio/catalog')));
await duoc('quản trị ghi catalog', setDoc(doc(qt, 'davisStudio/catalog'), { a: 2 }));
for (const [t, d] of [['khách', la], ['tự đăng ký', tu], ['nhân viên', nv]]) await chan(`${t} ghi catalog`, setDoc(doc(d, 'davisStudio/catalog'), { a: 3 }));
await chan('nhân viên đọc chỗ khác', getDoc(doc(nv, 'khac/x')));

// Danh sách nhân viên
await duoc('đọc bản của mình', getDoc(doc(nv, 'dsNhanVien/nv')));
await duoc('người tự đăng ký hỏi bản của mình (không có)', getDoc(doc(tu, 'dsNhanVien/tu')));
await chan('đọc bản của người khác', getDoc(doc(nv, 'dsNhanVien/khoa')));
await chan('nhân viên xem danh sách', getDocs(collection(nv, 'dsNhanVien')));
await chan('tự thêm mình', setDoc(doc(tu, 'dsNhanVien/tu'), { mo: true }));
await chan('tự mở khóa', updateDoc(doc(khoa, 'dsNhanVien/khoa'), { mo: true }));
await duoc('quản trị xem danh sách', getDocs(collection(qt, 'dsNhanVien')));
await duoc('quản trị thêm', setDoc(doc(qt, 'dsNhanVien/moi'), { email: 'm@x.vn', ten: 'M', mo: true }));

// Kho font
for (const [t, d, u] of [['khách', la, 'x'], ['tự đăng ký', tu, 'tu'], ['bị khóa', khoa, 'khoa']]) {
  await chan(`${t} đọc kho`, getDocs(collection(d, 'dsFont')));
  await chan(`${t} thêm phần`, setDoc(doc(d, `dsFont/${F}/phan/00`), { b }));
  await chan(`${t} thêm font`, setDoc(doc(d, `dsFont/${F}`), meta(u)));
}
await duoc('nhân viên thêm phần', setDoc(doc(nv, `dsFont/${F}/phan/00`), { b }));
await duoc('nhân viên ghi lại phần khi font chưa vào kho', setDoc(doc(nv, `dsFont/${F}/phan/00`), { b }));
await chan('phần quá lớn', setDoc(doc(nv, `dsFont/${F}/phan/01`), { b: Bytes.fromUint8Array(new Uint8Array(900001)) }));
await duoc('phần vừa đúng mức', setDoc(doc(nv, `dsFont/${F}/phan/01`), { b: Bytes.fromUint8Array(new Uint8Array(900000)) }));
await chan('phần thứ 13', setDoc(doc(nv, `dsFont/${F}/phan/12`), { b }));
await chan('phần có trường lạ', setDoc(doc(nv, `dsFont/${F}/phan/02`), { b, x: 1 }));
await chan('mạo tên người khác', setDoc(doc(nv, `dsFont/${F}`), meta('qt')));
await chan('bảng mã lạ', setDoc(doc(nv, `dsFont/${F}`), meta('nv', { bang: 'x' })));
await chan('trường lạ', setDoc(doc(nv, `dsFont/${F}`), meta('nv', { x: 1 })));
await chan('thiếu trường', setDoc(doc(nv, `dsFont/${F}`), { ho: 'A', cua: 'nv' }));
await chan('mã font sai kiểu', setDoc(doc(nv, 'dsFont/abc'), meta('nv')));
await duoc('nhân viên thêm font', setDoc(doc(nv, `dsFont/${F}`), meta('nv')));
await chan('ghi đè nội dung font đã có', setDoc(doc(nv, `dsFont/${F}/phan/00`), { b }));
await chan('nhân viên sửa font', updateDoc(doc(nv, `dsFont/${F}`), { ho: 'B' }));
await chan('nhân viên xóa font', deleteDoc(doc(nv, `dsFont/${F}`)));
await chan('nhân viên xóa phần', deleteDoc(doc(nv, `dsFont/${F}/phan/00`)));
await duoc('nhân viên đọc kho', getDocs(collection(nv, 'dsFont')));
await duoc('nhân viên đọc phần', getDoc(doc(nv, `dsFont/${F}/phan/00`)));
await chan('người bị khóa đọc phần', getDoc(doc(khoa, `dsFont/${F}/phan/00`)));
await duoc('quản trị thêm phần', setDoc(doc(qt, `dsFont/${G}/phan/00`), { b }));
await duoc('quản trị thêm font', setDoc(doc(qt, `dsFont/${G}`), meta('qt')));
await duoc('quản trị xóa font', deleteDoc(doc(qt, `dsFont/${F}`)));
await duoc('quản trị xóa phần', deleteDoc(doc(qt, `dsFont/${F}/phan/00`)));
// Thư viện demo
const demo = (sua, o = {}) => ({ ma: 'BD01', ten: 'Bao da', anh: b, sua, tenSua: 'NV', luc: serverTimestamp(), ...o });
const ca = (d, id, m) => { const w = writeBatch(d); w.set(doc(d, `dsDemo/${id}`), m); w.set(doc(d, `dsDemo/${id}/noiDung/svg`), { b }); return w.commit(); };
await duoc('nhân viên thêm mẫu', ca(nv, 'm1', demo('nv')));
await duoc('nhân viên khác sửa mẫu', ca(qt, 'm1', demo('qt')));
await duoc('nhân viên đọc mẫu', getDocs(collection(nv, 'dsDemo')));
await duoc('nhân viên đọc nội dung', getDoc(doc(nv, 'dsDemo/m1/noiDung/svg')));
await chan('thiếu mã', ca(nv, 'm2', demo('nv', { ma: '' })));
await chan('mạo tên', ca(nv, 'm2', demo('qt')));
await chan('ảnh quá lớn', ca(nv, 'm2', demo('nv', { anh: Bytes.fromUint8Array(new Uint8Array(60001)) })));
await chan('nội dung chỗ lạ', setDoc(doc(nv, 'dsDemo/m1/noiDung/khac'), { b }));
await chan('nhân viên xóa mẫu', deleteDoc(doc(nv, 'dsDemo/m1')));
await chan('nhân viên xóa nội dung', deleteDoc(doc(nv, 'dsDemo/m1/noiDung/svg')));
for (const [t, d, u] of [['khách', la, 'x'], ['tự đăng ký', tu, 'tu'], ['bị khóa', khoa, 'khoa']]) {
  await chan(`${t} đọc mẫu`, getDocs(collection(d, 'dsDemo')));
  await chan(`${t} đọc nội dung mẫu`, getDoc(doc(d, 'dsDemo/m1/noiDung/svg')));
  await chan(`${t} thêm mẫu`, ca(d, 'm3', demo(u)));
}
await duoc('quản trị xóa mẫu', deleteDoc(doc(qt, 'dsDemo/m1')));
console.log(process.exitCode ? 'CÓ LỖI' : `Đúng cả ${n} trường hợp`);
await env.cleanup();
process.exit();
