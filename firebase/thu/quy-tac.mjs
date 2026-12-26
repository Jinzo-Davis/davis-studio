// Thử quy tắc Firestore trên bộ giả lập (không đụng dữ liệu thật). Chạy trong một thư mục tạm có cài
// firebase-tools, firebase, @firebase/rules-unit-testing và firebase.json trỏ tới firebase/firestore.rules:
//   npx firebase emulators:exec --only firestore --project demo-ds "node quy-tac.mjs <đường dẫn firestore.rules>"
import { readFileSync } from 'node:fs';
import { assertFails, assertSucceeds, initializeTestEnvironment } from '@firebase/rules-unit-testing';
import { Bytes, collection, deleteDoc, deleteField, doc, getDoc, getDocs, query, serverTimestamp, setDoc, updateDoc, where, writeBatch } from 'firebase/firestore';

const env = await initializeTestEnvironment({ projectId: 'demo-ds', firestore: { rules: readFileSync(process.argv[2], 'utf8'), host: '127.0.0.1', port: 8080 } });
await env.clearFirestore();
const vai = (uid, email) => env.authenticatedContext(uid, { email }).firestore();
const la = env.unauthenticatedContext().firestore(), tu = vai('tu', 'tu@x.vn'), nv = vai('nv', 'nv@x.vn'), khoa = vai('khoa', 'khoa@x.vn'), qt = vai('qt', 'jinzo.davis@gmail.com'), ql = vai('ql', 'ql@x.vn'), nv2 = vai('nv2', 'nv2@x.vn');
await env.withSecurityRulesDisabled(async (c) => {
  const d = c.firestore();
  await setDoc(doc(d, 'dsNhanVien/nv'), { email: 'nv@x.vn', ten: 'NV', mo: true });
  await setDoc(doc(d, 'dsNhanVien/khoa'), { email: 'khoa@x.vn', ten: 'K', mo: false });
  await setDoc(doc(d, 'dsNhanVien/nv2'), { email: 'nv2@x.vn', ten: 'NV2', mo: true, vai: 'nhanvien' });
  await setDoc(doc(d, 'dsNhanVien/ql'), { email: 'ql@x.vn', ten: 'QL', mo: true, vai: 'admin' });
  await setDoc(doc(d, 'dsNhanVien/qlkhoa'), { email: 'k2@x.vn', ten: 'K2', mo: false, vai: 'admin' });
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
// Ghi đè đúng cách: chép bản đang có sang banCu trong cùng một lần
const deLen = async (d, cha, phan, uid) => { const c = (await getDoc(doc(d, cha))).data(), n1 = (await getDoc(doc(d, `${cha}/noiDung/${phan}`))).data(), w = writeBatch(d); w.update(doc(d, cha), { sua: uid, tenSua: 'NV', luc: serverTimestamp() }); w.set(doc(d, `${cha}/banCu/${phan}`), { phan, b: n1.b, tenSua: n1.tenSua ?? c.tenSua, luc: n1.luc ?? c.luc, de: uid, tenDe: 'NV', giu: serverTimestamp() }); w.set(doc(d, `${cha}/noiDung/${phan}`), { b, tenSua: 'NV', sua: uid, luc: serverTimestamp() }); return w.commit(); };
await chan('sửa mẫu không giữ bản trước', ca(qt, 'm1', demo('qt')));
await duoc('nhân viên khác sửa mẫu', deLen(qt, 'dsDemo/m1', 'svg', 'qt'));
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
await duoc('admin xóa mẫu', deleteDoc(doc(ql, 'dsDemo/m1')));

// Admin (không phải chủ)
await duoc('admin xem danh sách nhân viên', getDocs(collection(ql, 'dsNhanVien')));
await chan('nhân viên tự lên admin', updateDoc(doc(nv, 'dsNhanVien/nv'), { vai: 'admin' }));
await chan('admin đổi quyền người khác', updateDoc(doc(ql, 'dsNhanVien/nv'), { vai: 'admin' }));
await chan('admin ghi catalog Studio', setDoc(doc(ql, 'davisStudio/catalog'), { a: 3 }));
await chan('admin bị khóa xem danh sách', getDocs(collection(vai('qlkhoa', 'k2@x.vn'), 'dsNhanVien')));

// Đơn demo
const don = (u, o = {}) => ({ khach: 'Minh', sdt: '0907899890', mauDa: 'Xanh', ghiChu: '', giao: u, tenGiao: 'NV', tao: u, tenTao: 'NV', taoLuc: serverTimestamp(), tt: 'thietke', thang: '', coCat: false, anh: b, sua: u, tenSua: 'NV', luc: serverTimestamp(), ...o });
const tao = (d, ma, m) => { const w = writeBatch(d); w.set(doc(d, `dsDon/${ma}`), m); w.set(doc(d, `dsDon/${ma}/noiDung/demo`), { b }); return w.commit(); };
const doi = (d, ma, u, o) => updateDoc(doc(d, `dsDon/${ma}`), { sua: u, tenSua: 'NV', luc: serverTimestamp(), ...o });
const nd = (d, ma, p) => setDoc(doc(d, `dsDon/${ma}/noiDung/${p}`), { b });
await duoc('nhân viên hỏi mã chưa có', getDoc(doc(nv, 'dsDon/A1001')));
await duoc('nhân viên tạo đơn', tao(nv, 'A1001', don('nv')));
await duoc('nhân viên 2 tạo đơn', tao(nv2, 'A1002', don('nv2')));
await chan('tạo đơn giao cho người khác', tao(nv, 'A1003', don('nv', { giao: 'nv2' })));
await chan('tạo đơn mạo người tạo', tao(nv, 'A1003', don('nv', { tao: 'nv2' })));
await chan('tạo đơn đã chốt sẵn', tao(nv, 'A1003', don('nv', { tt: 'dachot' })));
await chan('mã đơn có ký tự lạ', tao(nv, 'a b', don('nv')));
await chan('số điện thoại sai', tao(nv, 'A1003', don('nv', { sdt: '09abc' })));
await duoc('nhân viên tạo đơn chưa có số điện thoại', tao(nv, 'A1009', don('nv', { sdt: '' })));
await chan('nhân viên nhập số điện thoại khách', doi(nv, 'A1009', 'nv', { sdt: '0907899890' }));
await duoc('admin nhập số điện thoại khách', doi(ql, 'A1009', 'ql', { sdt: '0907899890' }));
await duoc('nhân viên sửa ghi chú', doi(nv, 'A1009', 'nv', { ghiChu: 'x' }));
await chan('nhân viên chuyển đơn', doi(nv, 'A1009', 'nv', { giao: 'nv2', tenGiao: 'NV2' }));
await duoc('admin chuyển đơn', doi(ql, 'A1009', 'ql', { giao: 'nv2', tenGiao: 'NV2' }));
await chan('người cũ sửa đơn đã chuyển', doi(nv, 'A1009', 'nv', { ghiChu: 'y' }));
await duoc('xóa đơn thử', deleteDoc(doc(ql, 'dsDon/A1009')));
await chan('trường lạ', tao(nv, 'A1003', don('nv', { x: 1 })));
await chan('giành đơn người khác bằng cách tạo đè', tao(nv, 'A1002', don('nv')));
await duoc('xem đơn của mình', getDocs(query(collection(nv, 'dsDon'), where('giao', '==', 'nv'), where('tt', 'in', ['thietke', 'dagui']))));
await chan('xem đơn của người khác', getDocs(query(collection(nv, 'dsDon'), where('giao', '==', 'nv2'))));
await chan('nhân viên xem tất cả đơn', getDocs(collection(nv, 'dsDon')));
await chan('mở đơn người khác', getDoc(doc(nv, 'dsDon/A1002')));
await chan('đọc bản vẽ đơn người khác', getDoc(doc(nv, 'dsDon/A1002/noiDung/demo')));
await chan('ghi bản vẽ đơn người khác', nd(nv, 'A1002', 'demo'));
await chan('đổi trạng thái đơn người khác', doi(nv, 'A1002', 'nv', { tt: 'dagui' }));
await chan('nhân viên tự chuyển đơn', doi(nv, 'A1001', 'nv', { giao: 'nv2', tenGiao: 'NV2' }));
await chan('đổi giờ tạo', doi(nv, 'A1001', 'nv', { taoLuc: serverTimestamp() }));
await chan('trạng thái lạ', doi(nv, 'A1001', 'nv', { tt: 'x' }));
await chan('đã cắt mà thiếu tháng', doi(nv, 'A1001', 'nv', { tt: 'dacat' }));
await duoc('sửa bản demo của mình', deLen(nv, 'dsDon/A1001', 'demo', 'nv'));
await duoc('thêm file cắt', nd(nv, 'A1001', 'cat'));
await chan('phần lạ', nd(nv, 'A1001', 'khac'));
await duoc('đổi trạng thái đơn mình', doi(nv, 'A1001', 'nv', { tt: 'dachot' }));
await chan('sửa demo sau khi chốt', setDoc(doc(nv, 'dsDon/A1001/noiDung/demo'), { b, tenSua: 'NV', sua: 'nv', luc: serverTimestamp() }));
await duoc('sửa file cắt sau khi chốt', deLen(nv, 'dsDon/A1001', 'cat', 'nv'));
await duoc('mở lại để sửa', doi(nv, 'A1001', 'nv', { tt: 'cansua' }));
await duoc('sửa lại được', setDoc(doc(nv, 'dsDon/A1001/noiDung/demo'), { b, tenSua: 'NV', sua: 'nv', luc: serverTimestamp() }));
await chan('nhân viên xóa đơn', deleteDoc(doc(nv, 'dsDon/A1001')));
await duoc('admin xem hết', getDocs(collection(ql, 'dsDon')));
await duoc('admin chuyển đơn', doi(ql, 'A1001', 'ql', { giao: 'nv2', tenGiao: 'NV2' }));
await chan('người cũ hết quyền đọc', getDoc(doc(nv, 'dsDon/A1001')));
await chan('người cũ hết quyền ghi', nd(nv, 'A1001', 'demo'));
await duoc('người mới đọc được', getDoc(doc(nv2, 'dsDon/A1001/noiDung/demo')));
await duoc('đã gửi file cắt', doi(nv2, 'A1001', 'nv2', { tt: 'dacat', thang: '2026-12' }));
for (const [t, d, u] of [['khách', la, 'x'], ['tự đăng ký', tu, 'tu'], ['bị khóa', khoa, 'khoa'], ['admin bị khóa', vai('qlkhoa', 'k2@x.vn'), 'qlkhoa']]) {
  await chan(`${t} đọc đơn`, getDoc(doc(d, 'dsDon/A1002')));
  await chan(`${t} dò mã đơn`, getDoc(doc(d, 'dsDon/KHONGCO')));
  await chan(`${t} xem danh sách đơn`, getDocs(collection(d, 'dsDon')));
  await chan(`${t} đọc bản vẽ`, getDoc(doc(d, 'dsDon/A1002/noiDung/demo')));
  await chan(`${t} tạo đơn`, tao(d, 'A1009', don(u)));
}
// Phần khách gửi từ Studio: chỉ máy chủ ghi
await env.withSecurityRulesDisabled(async (c) => {
  const d = c.firestore();
  await updateDoc(doc(d, 'dsDon/A1002'), { tt: 'dachot', web: { viec: 'chot' } });
  await setDoc(doc(d, 'dsDon/A1002/noiDung/khach'), { j: '{}' });
  await setDoc(doc(d, 'dsDon/A1002/lichSu/x'), { viec: 'chot' });
  await setDoc(doc(d, 'dsChan/x'), { n: 1 });
});
await duoc('người phụ trách đọc yêu cầu khách', getDoc(doc(nv2, 'dsDon/A1002/noiDung/khach')));
await duoc('người phụ trách đọc lịch sử', getDocs(collection(nv2, 'dsDon/A1002/lichSu')));
await chan('người khác đọc lịch sử', getDocs(collection(nv, 'dsDon/A1002/lichSu')));
await chan('giả xác nhận của khách', doi(nv2, 'A1002', 'nv2', { web: { viec: 'chot', luc: 1 } }));
await chan('giả yêu cầu của khách', nd(nv2, 'A1002', 'khach'));
await chan('sửa lịch sử', setDoc(doc(ql, 'dsDon/A1002/lichSu/x'), { viec: 'sua' }));
await chan('nhân viên xóa lịch sử', deleteDoc(doc(nv2, 'dsDon/A1002/lichSu/x')));
await chan('đọc bảng chống dò mã', getDoc(doc(ql, 'dsChan/x')));
await chan('xóa bảng chống dò mã', deleteDoc(doc(qt, 'dsChan/x')));
await chan('tạo đơn kèm phần khách', tao(nv, 'A1010', don('nv', { web: { viec: 'chot' } })));
await duoc('đổi trạng thái khi có phần khách', doi(nv2, 'A1002', 'nv2', { tt: 'dacat', thang: '2026-12' }));
await duoc('gỡ phần khách khi đã xử lý', doi(nv2, 'A1002', 'nv2', { tt: 'cansua', thang: '', web: deleteField() }));
await duoc('admin xóa đơn', deleteDoc(doc(ql, 'dsDon/A1002')));
// Lưu đè phải giữ bản cũ trong cùng một lần ghi
const cuNang = Bytes.fromUint8Array(new Uint8Array(880000).fill(7)), moiNang = Bytes.fromUint8Array(new Uint8Array(880000).fill(8));
for (const [kho, id, phan, d, uid, chaMoi] of [['dsDemo', 'v1', 'svg', nv, 'nv', () => demo('nv')], ['dsDon', 'V100', 'cat', nv, 'nv', null]]) {
  const cha = `${kho}/${id}`, nd1 = `${cha}/noiDung/${phan}`, vetMoi = { sua: uid, tenSua: 'NV', luc: serverTimestamp() };
  if (chaMoi) await ca(nv, id, chaMoi()); else await tao(nv, id, don('nv'));
  await env.withSecurityRulesDisabled((c) => setDoc(doc(c.firestore(), nd1), { b: cuNang }));
  const luc = async () => (await getDoc(doc(d, cha))).data().luc;
  // bo: thứ đổi khác đi trong bản cũ; khoa: tên tài liệu khác; khongGiu: không chép bản cũ
  const de = async (ai, uid2, moi, { bo = {}, khoa, khongGiu, them = {} } = {}) => {
    const c = (await getDoc(doc(d, cha))).data(), n1 = (await getDoc(doc(d, nd1))).data(), w = writeBatch(ai);
    w.update(doc(ai, cha), { ...vetMoi, sua: uid2 });
    if (!khongGiu) w.set(doc(ai, `${cha}/banCu/${khoa ?? phan}`), { phan, b: n1.b, tenSua: n1.tenSua ?? c.tenSua, luc: n1.luc ?? c.luc, de: uid2, tenDe: 'NV', giu: serverTimestamp(), ...bo });
    w.set(doc(ai, nd1), { b: moi, tenSua: 'NV', sua: uid2, luc: serverTimestamp(), ...them });
    return w.commit();
  };
  await chan(`${kho}: lưu đè không giữ bản cũ`, de(nv, 'nv', moiNang, { khongGiu: true }));
  await chan(`${kho}: ghi thẳng nội dung`, setDoc(doc(nv, nd1), { b: moiNang }));
  await chan(`${kho}: bản cũ giả nội dung`, de(nv, 'nv', moiNang, { bo: { b } }));
  await chan(`${kho}: bản cũ giả người lưu`, de(nv, 'nv', moiNang, { bo: { tenSua: 'Người khác' } }));
  await chan(`${kho}: bản cũ sai chỗ`, de(nv, 'nv', moiNang, { khoa: `${phan}-1` }));
  await chan(`${kho}: giả người lưu đè`, de(nv, 'nv', moiNang, { bo: { de: 'ql' } }));
  await duoc(`${kho}: lưu đè đúng cách, bản nặng`, de(nv, 'nv', moiNang));
  const giu = async (ten, x) => { const v = (await getDoc(doc(ql, `${cha}/banCu/${phan}`))).data().b; if (!v.isEqual(x)) { console.error('SAI, bản trước không đúng:', kho, ten); process.exitCode = 1; } };
  await duoc(`${kho}: cùng người lưu lần nữa, giữ nguyên bản trước`, de(nv, 'nv', b, { khongGiu: true }));
  await chan(`${kho}: cùng người lưu mà thay bản trước`, de(nv, 'nv', moiNang));
  await chan(`${kho}: thay riêng bản trước`, (async () => { const c = (await getDoc(doc(d, nd1))).data(); await setDoc(doc(nv, `${cha}/banCu/${phan}`), { phan, b: c.b, tenSua: c.tenSua, luc: c.luc, de: 'nv', tenDe: 'NV', giu: serverTimestamp() }); })());
  await chan(`${kho}: lưu không ghi ai lưu`, (async () => { const w = writeBatch(nv); w.update(doc(nv, cha), vetMoi); w.set(doc(nv, nd1), { b: moiNang }); await w.commit(); })());
  await chan(`${kho}: nhân viên đánh dấu là bản lấy lại`, de(nv, 'nv', moiNang, { khongGiu: true, them: { khoi: true } }));
  await giu('sau khi một người lưu nhiều lần', cuNang);
  await chan(`${kho}: người khác lưu mà không giữ bản trước`, de(ql, 'ql', moiNang, { khongGiu: true }));
  await duoc(`${kho}: người khác lưu`, de(ql, 'ql', moiNang, { them: { khoi: true } }));
  await giu('sau khi người khác lưu', b);
  await duoc(`${kho}: sau khi lấy lại thì lần lưu kế giữ bản vừa lấy lại`, de(ql, 'ql', cuNang));
  await giu('sau khi lấy lại', moiNang);
  await env.withSecurityRulesDisabled((c) => updateDoc(doc(c.firestore(), nd1), { luc: new Date(Date.now() - 13 * 3600e3) }));
  await chan(`${kho}: lần sửa khác ngày mà không giữ bản trước`, de(ql, 'ql', b, { khongGiu: true }));
  await duoc(`${kho}: lần sửa khác ngày`, de(ql, 'ql', b));
  await giu('sau lần sửa khác ngày', cuNang);
  const k = (await getDocs(collection(nv, `${cha}/banCu`))).docs.map((x) => x.id);
  if (k.length !== 1) { console.error('SAI, phải có 1 bản trước:', kho, k.length); process.exitCode = 1; }
  await chan(`${kho}: sửa bản cũ`, updateDoc(doc(nv, `${cha}/banCu/${k[0]}`), { b: moiNang }));
  await chan(`${kho}: nhân viên xóa bản cũ`, deleteDoc(doc(nv, `${cha}/banCu/${k[0]}`)));
  await chan(`${kho}: admin xóa riêng bản cũ`, deleteDoc(doc(ql, `${cha}/banCu/${k[0]}`)));
  await chan(`${kho}: admin xóa nội dung để né giữ bản cũ`, deleteDoc(doc(ql, nd1)));
  for (const [t, x] of [['khách', la], ['tự đăng ký', tu], ['bị khóa', khoa]]) await chan(`${kho}: ${t} đọc bản cũ`, getDocs(collection(x, `${cha}/banCu`)));
  if (kho === 'dsDon') {
    await chan('đọc bản cũ đơn người khác', getDocs(collection(nv2, `${cha}/banCu`)));
    const w = writeBatch(ql);
    for (const x of ['noiDung/demo', 'noiDung/cat', ...k.map((y) => `banCu/${y}`)]) w.delete(doc(ql, `${cha}/${x}`));
    w.delete(doc(ql, cha));
    await duoc('admin xóa cả đơn kèm bản cũ', w.commit());
  }
}

// Phân quyền thiết kế và 3 kho cắt. A: thiết kế + Hà Nội. B: thiết kế + HCM. C: thợ Xưởng. D: chỉ thiết kế. nv: tài khoản cũ.
{
  const nguoi = { a: { thietKe: true, kho: ['hanoi'] }, b: { thietKe: true, kho: ['hcm'] }, c: { thietKe: false, kho: ['xuong'] }, c2: { thietKe: false, kho: ['hanoi'] }, d: { thietKe: true, kho: [] }, e: { thietKe: true, kho: ['xuong'] }, k: { thietKe: true, kho: ['xuong'], mo: false } };
  await env.withSecurityRulesDisabled(async (x) => { for (const [u, q] of Object.entries(nguoi)) await setDoc(doc(x.firestore(), `dsNhanVien/k${u}`), { email: `k${u}@x.vn`, ten: u, mo: true, vai: 'nhanvien', ...q }); });
  const N = Object.fromEntries(Object.keys(nguoi).map((u) => [u, vai(`k${u}`, `k${u}@x.vn`)]));
  const T = (kho, id) => `dsKhoCat/${kho}/tep/${id}`;
  const tep = (u, o = {}) => ({ ma: '123456', ten: '123456.ai', duoi: 'ai', mauDa: 'Đen', soLuong: 1, ghiChu: '', anh: b, phan: 1, co: 1000, bam: F, nhac: '', gui: u, tenGui: u, luc: serverTimestamp(), sua: serverTimestamp(), boi: u, tt: 'cho', thang: '', ...o });
  const doiT = (x, u, kho, id, o) => updateDoc(doc(x, T(kho, id)), { sua: serverTimestamp(), boi: u, ...o });
  const lay = (u, so = 1) => ({ ten: u, luc: serverTimestamp(), so });
  // Thợ không đụng được phần thiết kế
  for (const [t, x] of [['thợ', N.c]]) {
    for (const c of ['dsFont', 'dsDemo', 'dsDon', 'dsNhanVien']) await chan(`${t} đọc ${c}`, getDocs(collection(x, c)));
    await chan(`${t} đọc bản vẽ mẫu`, getDoc(doc(x, 'dsDemo/m1/noiDung/svg')));
    await chan(`${t} hỏi mã đơn`, getDoc(doc(x, 'dsDon/KHONGCO')));
    await chan(`${t} tạo đơn`, tao(x, 'KC1', don('kc')));
    await chan(`${t} thêm font`, setDoc(doc(x, `dsFont/${G}/phan/00`), { b }));
    await chan(`${t} tự cho mình quyền thiết kế`, updateDoc(doc(x, 'dsNhanVien/kc'), { thietKe: true }));
    await chan(`${t} tự thêm kho`, updateDoc(doc(x, 'dsNhanVien/kc'), { kho: ['xuong', 'hanoi'] }));
    await duoc(`${t} đọc quyền của mình`, getDoc(doc(x, 'dsNhanVien/kc')));
  }
  await chan('admin đổi kho của người khác', updateDoc(doc(ql, 'dsNhanVien/kd'), { kho: ['hanoi'] }));
  await duoc('chủ xưởng đổi quyền', updateDoc(doc(qt, 'dsNhanVien/kd'), { thietKe: true, kho: [] }));
  for (const u of ['a', 'd']) await duoc(`${u} đọc thư viện demo`, getDocs(collection(N[u], 'dsDemo')));
  await duoc('đơn có kho cắt', tao(N.a, 'KA1', don('ka', { kho: 'xuong' })));
  await chan('đơn có kho lạ', tao(N.a, 'KA2', don('ka', { kho: 'danang' })));
  await duoc('đơn đổi kho', doi(N.a, 'KA1', 'ka', { kho: 'hanoi' }));
  // Gửi vào kho
  const phan = (x, kho, id, so = '00') => setDoc(doc(x, `${T(kho, id)}/phan/${so}`), { b });
  await duoc('A đẩy nội dung vào Hà Nội', phan(N.a, 'hanoi', 't1'));
  await duoc('A gửi vào Hà Nội', setDoc(doc(N.a, T('hanoi', 't1')), tep('ka')));
  await chan('A thêm phần vào file đã gửi', phan(N.a, 'hanoi', 't1', '01'));
  await chan('A ghi đè nội dung file đã gửi', phan(N.a, 'hanoi', 't1'));
  for (const [u, kho] of [['a', 'hcm'], ['a', 'xuong'], ['b', 'hanoi'], ['d', 'xuong'], ['c', 'xuong'], ['k', 'xuong']]) {
    await chan(`${u} đẩy nội dung vào ${kho}`, phan(N[u], kho, 'x1'));
    await chan(`${u} gửi vào ${kho}`, setDoc(doc(N[u], T(kho, 'x1')), tep(`k${u}`)));
  }
  await chan('tài khoản cũ gửi khi chưa được cấp kho', setDoc(doc(nv, T('xuong', 'x1')), tep('nv')));
  await chan('admin gửi vào kho lạ', setDoc(doc(ql, T('danang', 'x1')), tep('ql')));
  for (const [t, o] of [['mạo người gửi', { gui: 'kb' }], ['đã cắt sẵn', { tt: 'dacat', thang: '2026-12' }], ['loại file lạ', { duoi: 'exe' }], ['số lượng 0', { soLuong: 0 }], ['trường lạ', { sdt: '09' }], ['ảnh quá nặng', { anh: Bytes.fromUint8Array(new Uint8Array(60001)) }], ['13 phần', { phan: 13 }], ['giờ giả', { luc: new Date() }]]) await chan(`gửi ${t}`, setDoc(doc(N.a, T('hanoi', 'x2')), tep('ka', o)));
  await chan('phần quá lớn', setDoc(doc(N.a, `${T('hanoi', 'x2')}/phan/00`), { b: Bytes.fromUint8Array(new Uint8Array(900001)) }));
  await duoc('dọn phần gửi dở', (async () => { await phan(N.a, 'hanoi', 'do'); await deleteDoc(doc(N.a, `${T('hanoi', 'do')}/phan/00`)); })());
  await chan('người gửi xóa nội dung file đã gửi', deleteDoc(doc(N.a, `${T('hanoi', 't1')}/phan/00`)));
  // Đọc đúng kho
  const xem = (x, kho) => getDocs(query(collection(x, 'dsKhoCat', kho, 'tep'), where('tt', 'in', ['cho', 'dangcat'])));
  for (const [t, x, co] of [['A', N.a, ['hanoi']], ['B', N.b, ['hcm']], ['C', N.c, ['xuong']], ['D', N.d, []], ['admin', ql, ['hanoi', 'hcm', 'xuong']], ['chủ xưởng', qt, ['hanoi', 'hcm', 'xuong']], ['tài khoản cũ', nv, []], ['bị khóa', N.k, []], ['tự đăng ký', tu, []], ['khách', la, []]])
    for (const kho of ['hanoi', 'hcm', 'xuong']) await (co.includes(kho) ? duoc : chan)(`${t} xem kho ${kho}`, xem(x, kho));
  await duoc('A tìm file mình gửi ở kho khác', getDocs(query(collection(N.a, 'dsKhoCat', 'xuong', 'tep'), where('ma', '==', '1'), where('gui', '==', 'ka'))));
  await chan('A tìm file người khác ở kho khác', getDocs(query(collection(N.a, 'dsKhoCat', 'xuong', 'tep'), where('ma', '==', '1'))));
  await chan('thợ tìm theo người gửi ở kho khác', getDocs(query(collection(N.c, 'dsKhoCat', 'hanoi', 'tep'), where('gui', '==', 'kc'))));
  // Lấy file
  const E1 = T('xuong', 'e1');
  await duoc('E gửi vào Xưởng', (async () => { await phan(N.e, 'xuong', 'e1'); await setDoc(doc(N.e, E1), tep('ke')); })());
  await chan('thợ tải nội dung khi chưa ghi nhật ký', getDoc(doc(N.c, `${E1}/phan/00`)));
  await chan('ghi nhật ký hộ người khác', setDoc(doc(N.c, `${E1}/lay/ke`), lay('E')));
  await chan('nhật ký ghi sai số lần', setDoc(doc(N.c, `${E1}/lay/kc`), lay('C', 5)));
  await chan('thợ kho khác ghi nhật ký', setDoc(doc(N.c2, `${E1}/lay/kc2`), lay('C2')));
  await duoc('thợ ghi nhật ký', setDoc(doc(N.c, `${E1}/lay/kc`), lay('C')));
  await duoc('thợ tải nội dung', getDoc(doc(N.c, `${E1}/phan/00`)));
  await chan('thợ xóa nhật ký', deleteDoc(doc(N.c, `${E1}/lay/kc`)));
  await chan('thợ kho khác tải nội dung', getDoc(doc(N.c2, `${E1}/phan/00`)));
  await duoc('thợ lấy file', doiT(N.c, 'kc', 'xuong', 'e1', { tt: 'dangcat', lay: 'kc', tenLay: 'C', layLuc: serverTimestamp() }));
  await chan('ghi người lấy là người khác', doiT(N.c, 'kc', 'xuong', 'e1', { tt: 'dangcat', lay: 'ke', tenLay: 'E', layLuc: serverTimestamp() }));
  for (const [t, o] of [['số lượng', { soLuong: 9 }], ['ghi chú', { ghiChu: 'x' }], ['mã đơn', { ma: 'x' }], ['ảnh', { anh: b, ten: 'y.ai' }]]) await chan(`thợ sửa ${t}`, doiT(N.c, 'kc', 'xuong', 'e1', o));
  await chan('thợ ghi đè nội dung', phan(N.c, 'xuong', 'e1'));
  await chan('thợ xóa file', deleteDoc(doc(N.c, E1)));
  await chan('thợ đánh dấu đã thay', doiT(N.c, 'kc', 'xuong', 'e1', { tt: 'thay', thang: '2026-12' }));
  await chan('cắt xong thiếu tháng', doiT(N.c, 'kc', 'xuong', 'e1', { tt: 'dacat' }));
  await chan('người gửi xóa file', deleteDoc(doc(N.e, E1)));
  await chan('người thiết kế kho khác đánh dấu đã thay', doiT(N.b, 'kb', 'xuong', 'e1', { tt: 'thay', thang: '2026-12' }));
  await duoc('người gửi thay bản mới', doiT(N.e, 'ke', 'xuong', 'e1', { tt: 'thay', thang: '2026-12' }));
  await chan('thợ tải bản đã bị thay', getDoc(doc(N.c, `${E1}/phan/00`)));
  await chan('thợ mở lại bản đã bị thay', doiT(N.c, 'kc', 'xuong', 'e1', { tt: 'cho', thang: '' }));
  await duoc('E gửi tiếp', (async () => { await phan(N.e, 'xuong', 'e2'); await setDoc(doc(N.e, T('xuong', 'e2')), tep('ke')); })());
  await duoc('chủ xưởng chuyển E sang kho Hà Nội', updateDoc(doc(qt, 'dsNhanVien/ke'), { kho: ['hanoi'] }));
  await chan('E tải file ở kho cũ', getDoc(doc(N.e, `${T('xuong', 'e2')}/phan/00`)));
  await duoc('E vẫn thay được file mình gửi ở kho cũ', doiT(N.e, 'ke', 'xuong', 'e2', { tt: 'thay', thang: '2026-12' }));
  await duoc('thợ Hà Nội cắt xong', doiT(N.c2, 'kc2', 'hanoi', 't1', { tt: 'dacat', thang: '2026-12', tenXong: 'C2', xongLuc: serverTimestamp() }));
  await chan('thay bản đã cắt xong', doiT(N.a, 'ka', 'hanoi', 't1', { tt: 'thay' }));
  await duoc('thợ đổi lại chưa xong', doiT(N.c2, 'kc2', 'hanoi', 't1', { tt: 'dangcat', thang: '' }));
  // Máy chủ đã dọn nội dung sau khi sao lưu: chỉ còn dòng lịch sử
  await duoc('thợ Hà Nội cắt xong lần nữa', doiT(N.c2, 'kc2', 'hanoi', 't1', { tt: 'dacat', thang: '2026-12', tenXong: 'C2', xongLuc: serverTimestamp() }));
  await chan('thợ tự ghi dấu đã dọn', doiT(N.c2, 'kc2', 'hanoi', 't1', { don: serverTimestamp() }));
  await chan('admin tự ghi dấu đã dọn', doiT(ql, 'ql', 'hanoi', 't1', { don: serverTimestamp() }));
  await env.withSecurityRulesDisabled((x) => updateDoc(doc(x.firestore(), T('hanoi', 't1')), { don: new Date() }));
  await chan('mở lại file đã dọn', doiT(N.c2, 'kc2', 'hanoi', 't1', { tt: 'dangcat', thang: '' }));
  await chan('ghi nhật ký lấy file đã dọn', setDoc(doc(N.c2, `${T('hanoi', 't1')}/lay/kc2`), lay('C2')));
  await duoc('thợ vẫn xem được lịch sử', getDoc(doc(N.c2, T('hanoi', 't1'))));
  const w = writeBatch(ql);
  for (const p of ['lay/kc', 'phan/00']) w.delete(doc(ql, `${E1}/${p}`));
  w.delete(doc(ql, E1));
  await duoc('admin xóa file kèm nội dung', w.commit());
}
// Kho thiết kế. a, b: người thiết kế. c: thợ cắt. k: bị khóa.
{
  const N = { a: vai('ka', 'ka@x.vn'), b: vai('kb', 'kb@x.vn'), c: vai('kc', 'kc@x.vn'), k: vai('kk', 'kk@x.vn') }, uuid = () => crypto.randomUUID(), sv = serverTimestamp;
  const R = (id) => `dsTk/${id}`, nk = (u, viec, tep, o = {}) => ({ uid: u, ten: u, viec, tep, tenTep: 'V8', ghi: '', luc: sv(), ...o });
  const tin = (u, ban, k, o = {}) => ({ ten: 'V8', tm: 'mau', ban, xem: '', nguon: '', sua: u, tenSua: u, suaLuc: sv(), xoa: '', tenXoa: '', nk: k, luc: sv(), ...o });
  const banMoi = (u, o = {}) => ({ anh: b, phan: 1, co: 1000, bam: F, sua: u, tenSua: u, luc: sv(), ...o });
  const phan = (x, id, ban, so = '00', o = { b }) => setDoc(doc(x, `${R(id)}/ban/${ban}/phan/${so}`), o);
  const them = (x, u, id, ban, { t = {}, bn = {}, viec = 'tao', coNk = true, coBan = true } = {}) => { const w = writeBatch(x), k = uuid(); if (coBan) w.set(doc(x, `${R(id)}/ban/${ban}`), banMoi(u, bn)); if (coNk) w.set(doc(x, `dsNhatKy/${k}`), nk(u, viec, id)); w.set(doc(x, R(id)), tin(u, ban, k, t)); return w.commit(); };
  const doiTk = (x, u, id, viec, o, them2 = () => {}, onk = {}) => { const w = writeBatch(x), k = uuid(); w.set(doc(x, `dsNhatKy/${k}`), nk(u, viec, onk.tep ?? id, onk)); them2(w); w.update(doc(x, R(id)), { nk: k, luc: sv(), ...o }); return w.commit(); };
  const luuDe = (x, u, id, ban, viec = 'sua', o = {}) => doiTk(x, u, id, viec, { ban, truoc: B1, sua: u, tenSua: u, suaLuc: sv(), ...o }, (w) => w.set(doc(x, `${R(id)}/ban/${ban}`), banMoi(u)));
  const mo = (x, u, id, o = {}) => { const w = writeBatch(x), k = uuid(); if (!o.khong) w.set(doc(x, `dsNhatKy/${k}`), nk(u, o.viec ?? 'mo', o.tep ?? id)); w.set(doc(x, `${R(id)}/mo/${o.cho ?? u}`), { nk: k, luc: sv() }); return w.commit(); };
  const I = uuid(), B1 = uuid(), B2 = uuid(), ngoai = [['khách', la, 'x'], ['tự đăng ký', tu, 'tu'], ['bị khóa', N.k, 'kk'], ['thợ cắt', N.c, 'kc']];

  // Đưa vào kho
  await duoc('A đẩy nội dung', phan(N.a, I, B1));
  await duoc('A đẩy lại đúng phần đó sau khi dọn', deleteDoc(doc(N.a, `${R(I)}/ban/${B1}/phan/00`)).then(() => phan(N.a, I, B1)));
  await chan('phần số 12', phan(N.a, I, B1, '12'));
  await chan('phần quá nặng', phan(N.a, I, B1, '01', { b: Bytes.fromUint8Array(new Uint8Array(900001)) }));
  await chan('phần có trường lạ', phan(N.a, I, B1, '01', { b, c: 1 }));
  await chan('mã file lạ', phan(N.a, 'abc', B1));
  await chan('thêm file không ghi nhật ký', them(N.a, 'ka', I, B1, { coNk: false }));
  await chan('thêm file ghi nhật ký sai việc', them(N.a, 'ka', I, B1, { viec: 'mo' }));
  await chan('thêm file không có bản vẽ', them(N.a, 'ka', I, B1, { coBan: false }));
  await chan('thêm file mạo danh', them(N.a, 'kb', I, B1));
  await chan('thêm file đã nằm sẵn trong thùng rác', them(N.a, 'ka', I, B1, { t: { xoa: 'rac' } }));
  await chan('thêm file có trường lạ', them(N.a, 'ka', I, B1, { t: { la: 1 } }));
  await chan('ảnh quá nặng', them(N.a, 'ka', I, B1, { bn: { anh: Bytes.fromUint8Array(new Uint8Array(60001)) } }));
  await chan('nhân viên đưa file ngoài vào kho', them(N.a, 'ka', I, B1, { t: { nguon: 'v8.cdr' } }));
  await duoc('admin đưa file ngoài vào kho', them(ql, 'ql', uuid(), uuid(), { t: { nguon: 'v8.cdr' } }));
  await chan('nhân viên ghi dấu file NAS', them(N.a, 'ka', uuid(), uuid(), { t: { goc: '1:2:3' } }));
  await chan('dấu file NAS quá dài', them(ql, 'ql', uuid(), uuid(), { t: { goc: 'x'.repeat(101) } }));
  await chan('dấu file NAS không phải chữ', them(ql, 'ql', uuid(), uuid(), { t: { goc: 5 } }));
  const G = uuid(), G1 = uuid(), G2 = uuid();
  await duoc('admin chuyển file từ NAS', them(ql, 'ql', G, G1, { t: { nguon: 'v8.cdr', goc: `1:2:${G1}` } }));
  await chan('admin đưa vào lại đúng mã đó', them(ql, 'ql', G, uuid(), { t: { nguon: 'v8.cdr', goc: '1:3:x' } }));
  await chan('thợ cắt chuyển file từ NAS', them(N.c, 'kc', uuid(), uuid(), { t: { goc: '1:2:3' } }));
  await chan('nhân viên lưu đè kèm đổi dấu NAS', luuDe(N.a, 'ka', G, uuid(), 'sua', { truoc: G1, goc: '1:9:x' }));
  await chan('nhân viên đổi riêng dấu NAS', doiTk(N.a, 'ka', G, 'chuyen', { goc: '1:9:x' }));
  await chan('admin đổi riêng dấu NAS', doiTk(ql, 'ql', G, 'chuyen', { goc: '1:9:x' }));
  await duoc('admin cập nhật từ NAS', luuDe(ql, 'ql', G, G2, 'sua', { truoc: G1, goc: `1:9:${G2}`, xem: '' }));
  await duoc('nhân viên lưu đè file từ NAS, dấu giữ nguyên', luuDe(N.a, 'ka', G, uuid(), 'sua', { truoc: G2 }));
  await duoc('A thêm file', them(N.a, 'ka', I, B1));
  for (const [t, x, u] of ngoai) {
    await chan(`${t} đẩy nội dung`, phan(x, uuid(), uuid()));
    await chan(`${t} thêm file`, them(x, u, uuid(), uuid()));
    await chan(`${t} xem danh sách`, getDocs(collection(x, 'dsTk')));
    await chan(`${t} xem thư mục`, getDocs(collection(x, 'dsThuMuc')));
    await chan(`${t} đọc bản`, getDoc(doc(x, `${R(I)}/ban/${B1}`)));
    await chan(`${t} ghi tên mở file`, mo(x, u, I));
    await chan(`${t} tải nội dung`, getDoc(doc(x, `${R(I)}/ban/${B1}/phan/00`)));
    await chan(`${t} lưu đè`, luuDe(x, u, I, uuid()));
    await chan(`${t} bỏ thùng rác`, doiTk(x, u, I, 'xoa', { xoa: 'rac', tenXoa: u, xoaLuc: sv() }));
    await chan(`${t} tạo thư mục`, setDoc(doc(x, `dsThuMuc/${uuid()}`), { ten: 'T', cha: 'mau', xoa: false, nguoi: u, luc: sv() }));
    await chan(`${t} đọc nhật ký`, getDocs(collection(x, 'dsNhatKy')));
    await chan(`${t} ghi nhật ký`, setDoc(doc(x, `dsNhatKy/${uuid()}`), nk(u, 'mo', I)));
  }
  await duoc('B xem danh sách', getDocs(collection(N.b, 'dsTk')));

  // Mở: phải ghi tên trước
  const tai = (x, id = I, ban = B1) => getDoc(doc(x, `${R(id)}/ban/${ban}/phan/00`));
  await chan('B tải khi chưa ghi tên', tai(N.b));
  await chan('chủ xưởng tải khi chưa ghi tên', tai(qt));
  await chan('B ghi tên mà không kèm nhật ký', mo(N.b, 'kb', I, { khong: true }));
  await chan('B ghi nhật ký cho file khác', mo(N.b, 'kb', I, { tep: uuid() }));
  await chan('B ghi nhật ký sai việc', mo(N.b, 'kb', I, { viec: 'xem' }));
  await chan('B ghi tên thay A', mo(N.b, 'kb', I, { cho: 'ka' }));
  await chan('B dùng lại nhật ký cũ', (async () => { const k = uuid(); await setDoc(doc(N.b, `dsNhatKy/${k}`), nk('kb', 'mo', I)); await setDoc(doc(N.b, `${R(I)}/mo/kb`), { nk: k, luc: sv() }); })());
  await duoc('B ghi tên', mo(N.b, 'kb', I));
  await duoc('B tải sau khi ghi tên', tai(N.b));
  await chan('B liệt kê các phần', getDocs(collection(N.b, `${R(I)}/ban/${B1}/phan`)));
  await chan('A tải nhờ tên của B', tai(N.a));
  await env.withSecurityRulesDisabled((x) => setDoc(doc(x.firestore(), `${R(I)}/mo/kb`), { nk: 'x', luc: new Date(Date.now() - 11 * 60000) }));
  await chan('B tải khi lần ghi tên đã quá 10 phút', tai(N.b));

  // Lưu đè
  await duoc('B đẩy bản mới', phan(N.b, I, B2));
  await chan('đổi bản mà không ghi nhật ký', updateDoc(doc(N.b, R(I)), { ban: B1, sua: 'kb', tenSua: 'kb', suaLuc: sv(), luc: sv() }));
  await chan('trỏ tới bản không có', doiTk(N.b, 'kb', I, 'sua', { ban: uuid(), sua: 'kb', tenSua: 'kb', suaLuc: sv() }));
  await chan('lưu đè dưới tên A', luuDe(N.b, 'ka', I, B2));
  await chan('lưu đè ghi là mở', luuDe(N.b, 'kb', I, B2, 'mo'));
  await chan('lưu đè kèm chuyển chỗ', luuDe(N.b, 'kb', I, B2, 'sua', { tm: 'don' }));
  await chan('tạo bản mà không trỏ tới', setDoc(doc(N.b, `${R(I)}/ban/${B2}`), banMoi('kb')));
  await chan('lưu đè mà không giữ bản trước', luuDe(N.b, 'kb', I, B2, 'sua', { truoc: '' }));
  await chan('lưu đè mà chỉ sai bản trước', luuDe(N.b, 'kb', I, B2, 'sua', { truoc: B2 }));
  await duoc('B lưu đè', luuDe(N.b, 'kb', I, B2));
  for (const [t, x] of [['B', N.b], ['admin', ql], ['chủ xưởng', qt]]) {
    await chan(`${t} sửa bản cũ`, updateDoc(doc(x, `${R(I)}/ban/${B1}`), { co: 1 }));
    await chan(`${t} xóa bản cũ`, deleteDoc(doc(x, `${R(I)}/ban/${B1}`)));
    await chan(`${t} xóa nội dung bản cũ`, deleteDoc(doc(x, `${R(I)}/ban/${B1}/phan/00`)));
    await chan(`${t} ghi đè nội dung bản cũ`, phan(x, I, B1));
    await chan(`${t} thêm phần vào bản cũ`, phan(x, I, B1, '01'));
    await chan(`${t} xóa thẳng file`, deleteDoc(doc(x, R(I))));
  }
  // Cùng người lưu tiếp: bản trước vẫn là B1, bản ở giữa dọn được
  const B3 = uuid(), don2 = (x, ban) => { const w = writeBatch(x); w.delete(doc(x, `${R(I)}/ban/${ban}`)); w.delete(doc(x, `${R(I)}/ban/${ban}/phan/00`)); return w.commit(); };
  await phan(N.b, I, B3);
  await chan('cùng người lưu mà đổi bản trước', luuDe(N.b, 'kb', I, B3, 'sua', { truoc: B2 }));
  await duoc('cùng người lưu tiếp', luuDe(N.b, 'kb', I, B3));
  await chan('dọn bản trước', don2(N.b, B1));
  await chan('dọn bản đang dùng', don2(N.b, B3));
  await chan('thợ cắt dọn bản thừa', don2(N.c, B2));
  await duoc('dọn bản thừa', don2(N.b, B2));
  const lay2 = (x, u, ban, truoc) => doiTk(x, u, I, 'khoiphuc', { ban, truoc, sua: u, tenSua: u, suaLuc: sv() });
  await chan('lấy lại bản đã dọn', lay2(N.a, 'ka', B2, B3));
  await chan('lấy lại mà bỏ bản đang dùng', lay2(N.a, 'ka', B1, B1));
  await duoc('A lấy lại bản trước', lay2(N.a, 'ka', B1, B3));
  // Lấy lại rồi lưu tiếp: bản vừa lấy lại phải được giữ
  const B4 = uuid();
  await phan(N.b, I, B4);
  await chan('lưu sau khi lấy lại mà giữ bản hỏng', luuDe(N.b, 'kb', I, B4, 'sua', { truoc: B3 }));
  await duoc('lưu sau khi lấy lại', luuDe(N.b, 'kb', I, B4));
  await duoc('dọn bản hỏng', don2(N.b, B3));
  await env.withSecurityRulesDisabled((x) => updateDoc(doc(x.firestore(), `${R(I)}/ban/${B4}`), { luc: new Date(Date.now() - 13 * 3600e3) }));
  const B5 = uuid();
  await phan(N.b, I, B5);
  await chan('lần sửa khác ngày mà giữ bản cũ hơn', luuDe(N.b, 'kb', I, B5));
  await duoc('lần sửa khác ngày', luuDe(N.b, 'kb', I, B5, 'sua', { truoc: B4 }));

  // Đổi tên, chuyển, dấu nhắc
  await duoc('A chuyển file', doiTk(N.a, 'ka', I, 'chuyen', { ten: 'V9', tm: 'don' }));
  await duoc('A bỏ dấu nhắc', doiTk(N.a, 'ka', I, 'xem', { xem: '' }));
  await chan('chuyển mà ghi là xem', doiTk(N.a, 'ka', I, 'mo', { tm: 'mau' }));
  await chan('chuyển mà nhật ký ghi file khác', doiTk(N.a, 'ka', I, 'chuyen', { tm: 'mau' }, () => {}, { tep: uuid() }));
  await chan('tên trống', doiTk(N.a, 'ka', I, 'chuyen', { ten: '' }));
  await chan('đổi nguồn', doiTk(N.a, 'ka', I, 'chuyen', { nguon: 'x' }));

  // Thùng rác
  const rac = (x, u, xoa, viec) => doiTk(x, u, I, viec, { xoa, tenXoa: u, xoaLuc: sv() });
  await chan('chủ xưởng xóa hẳn khi chưa vào thùng rác', rac(qt, 'qt', 'han', 'xoahan'));
  await duoc('A bỏ thùng rác', rac(N.a, 'ka', 'rac', 'xoa'));
  await chan('lưu đè file trong thùng rác', doiTk(N.a, 'ka', I, 'sua', { ban: B4, truoc: B5, sua: 'ka', tenSua: 'ka', suaLuc: sv() }));
  await chan('đổi tên file trong thùng rác', doiTk(N.a, 'ka', I, 'chuyen', { ten: 'Z' }));
  await duoc('B lấy lại', rac(N.b, 'kb', '', 'khoiphuc'));
  await duoc('admin bỏ thùng rác', rac(ql, 'ql', 'rac', 'xoa'));
  await chan('A xóa hẳn', rac(N.a, 'ka', 'han', 'xoahan'));
  await chan('admin xóa hẳn', rac(ql, 'ql', 'han', 'xoahan'));
  await chan('chủ xưởng dọn nội dung khi chưa xóa hẳn', deleteDoc(doc(qt, `${R(I)}/ban/${B4}/phan/00`)));
  await duoc('chủ xưởng xóa hẳn', rac(qt, 'qt', 'han', 'xoahan'));
  await chan('A lấy lại file đã xóa hẳn', rac(N.a, 'ka', '', 'khoiphuc'));
  await duoc('A ghi tên file đã xóa hẳn', mo(N.a, 'ka', I));
  await chan('A tải file đã xóa hẳn', tai(N.a));
  await chan('admin dọn nội dung', deleteDoc(doc(ql, `${R(I)}/ban/${B4}/phan/00`)));
  await duoc('chủ xưởng dọn phần', deleteDoc(doc(qt, `${R(I)}/ban/${B4}/phan/00`)));
  await duoc('chủ xưởng dọn bản', deleteDoc(doc(qt, `${R(I)}/ban/${B4}`)));

  // Thư mục
  const M = uuid(), muc = (u, o = {}) => ({ ten: 'Ví', cha: 'mau', xoa: false, nguoi: u, luc: sv(), ...o });
  await duoc('A tạo thư mục', setDoc(doc(N.a, `dsThuMuc/${M}`), muc('ka')));
  await chan('A đổi tên thư mục', setDoc(doc(N.a, `dsThuMuc/${M}`), muc('ka', { ten: 'X' })));
  await chan('A xóa thư mục', setDoc(doc(N.a, `dsThuMuc/${M}`), muc('ka', { xoa: true })));
  await duoc('admin đổi tên thư mục', setDoc(doc(ql, `dsThuMuc/${M}`), muc('ql', { ten: 'X' })));
  await chan('thư mục nằm trong chính nó', setDoc(doc(ql, `dsThuMuc/${M}`), muc('ql', { cha: M })));
  await chan('tạo thư mục tên gốc', setDoc(doc(N.a, 'dsThuMuc/mau'), muc('ka')));
  await chan('chủ xưởng xóa thẳng thư mục', deleteDoc(doc(qt, `dsThuMuc/${M}`)));

  // Nhật ký
  const K = uuid();
  await duoc('A ghi nhật ký xuất', setDoc(doc(N.a, `dsNhatKy/${K}`), nk('ka', 'xuat', I)));
  await chan('A ghi nhật ký tên B', setDoc(doc(N.a, `dsNhatKy/${uuid()}`), nk('kb', 'xuat', I)));
  await chan('A ghi lùi giờ', setDoc(doc(N.a, `dsNhatKy/${uuid()}`), nk('ka', 'xuat', I, { luc: new Date(0) })));
  for (const [t, x] of [['A', N.a], ['admin', ql]]) await chan(`${t} đọc nhật ký`, getDocs(collection(x, 'dsNhatKy')));
  for (const [t, x] of [['A', N.a], ['admin', ql], ['chủ xưởng', qt]]) { await chan(`${t} sửa nhật ký`, updateDoc(doc(x, `dsNhatKy/${K}`), { ghi: 'x' })); await chan(`${t} xóa nhật ký`, deleteDoc(doc(x, `dsNhatKy/${K}`))); }
  await duoc('chủ xưởng đọc nhật ký', getDocs(collection(qt, 'dsNhatKy')));
}
// Ảnh trên bản vẽ, đi theo đơn, file trong kho, mẫu demo. a, b: người thiết kế. c: thợ cắt. k: bị khóa.
{
  const N = { a: vai('ka', 'ka@x.vn'), b: vai('kb', 'kb@x.vn'), c: vai('kc', 'kc@x.vn'), k: vai('kk', 'kk@x.vn') }, uuid = () => crypto.randomUUID(), sv = serverTimestamp, moi = [uuid(), uuid(), uuid()], [I, G1, G2] = moi;
  const ngoai = [['khách', la, 'x'], ['tự đăng ký', tu, 'tu'], ['bị khóa', N.k, 'kk'], ['thợ cắt', N.c, 'kc']], nang = Bytes.fromUint8Array(new Uint8Array(900001));
  await env.withSecurityRulesDisabled(async (c) => {
    const d = c.firestore();
    await setDoc(doc(d, 'dsDon/ANH1'), { giao: 'ka', tt: 'dachot' }); await setDoc(doc(d, 'dsDemo/anh1'), { ma: 'V8' }); await setDoc(doc(d, `dsTk/${I}`), { ten: 'V8', xoa: '', ban: 'x' });
  });
  const ds = (u, goc, o = {}) => ({ j: '[]', goc, sua: u, tenSua: u, luc: sv(), ...o });
  const ghi = (x, u, R, goc, o = {}, nkO = {}) => { const w = writeBatch(x), k = uuid(), kho = R.startsWith('dsTk'); if (kho && !nkO.khong) w.set(doc(x, `dsNhatKy/${k}`), { uid: u, ten: u, viec: 'sua', tep: I, tenTep: 'V8', ghi: '', luc: sv(), ...nkO }); w.set(doc(x, `${R}/anhNen/ds`), ds(u, goc, { ...(kho ? { nk: k } : {}), ...o })); return w.commit(); };
  const moTep = (x, u) => { const w = writeBatch(x), k = uuid(); w.set(doc(x, `dsNhatKy/${k}`), { uid: u, ten: u, viec: 'mo', tep: I, tenTep: 'V8', ghi: '', luc: sv() }); w.set(doc(x, `dsTk/${I}/mo/${u}`), { nk: k, luc: sv() }); return w.commit(); };
  for (const [ten, R] of [['đơn', 'dsDon/ANH1'], ['mẫu', 'dsDemo/anh1'], ['kho', `dsTk/${I}`]]) {
    const g = (x, goc = G1) => doc(x, `${R}/anhNen/ds/goc/${goc}`);
    await duoc(`${ten}: A hỏi khi chưa có ảnh`, getDoc(doc(N.a, `${R}/anhNen/ds`)));
    await duoc(`${ten}: A đẩy ảnh`, setDoc(g(N.a), { b }));
    await duoc(`${ten}: A đẩy ảnh hai`, setDoc(g(N.a, G2), { b }));
    await chan(`${ten}: ảnh quá nặng`, setDoc(g(N.a), { b: nang }));
    await chan(`${ten}: ảnh có trường lạ`, setDoc(g(N.a), { b, x: 1 }));
    await chan(`${ten}: ảnh không phải dữ liệu ảnh`, setDoc(g(N.a), { b: 'chữ' }));
    await chan(`${ten}: mã ảnh lạ`, setDoc(g(N.a, 'abc'), { b }));
    await duoc(`${ten}: A ghi danh sách`, ghi(N.a, 'ka', R, [G1, G2]));
    await chan(`${ten}: danh sách mạo danh`, ghi(N.a, 'kb', R, [G1, G2]));
    await chan(`${ten}: danh sách lùi giờ`, ghi(N.a, 'ka', R, [G1, G2], { luc: new Date(0) }));
    await chan(`${ten}: danh sách có trường lạ`, ghi(N.a, 'ka', R, [G1, G2], { la: 1 }));
    await chan(`${ten}: danh sách quá dài`, ghi(N.a, 'ka', R, [G1, G2], { j: 'x'.repeat(400001) }));
    await chan(`${ten}: quá nhiều ảnh`, ghi(N.a, 'ka', R, Array(101).fill(G1)));
    await duoc(`${ten}: A đọc danh sách`, getDoc(doc(N.a, `${R}/anhNen/ds`)));
    if (ten === 'kho') {
      await chan('kho: tải ảnh khi chưa ghi nhật ký mở', getDoc(g(N.a)));
      await duoc('kho: A mở file', moTep(N.a, 'ka'));
      await chan('kho: B tải ảnh khi chưa mở', getDoc(g(N.b)));
      await chan('kho: ghi danh sách không kèm nhật ký', ghi(N.a, 'ka', R, [G1, G2], {}, { khong: true }));
      await chan('kho: ghi danh sách kèm nhật ký sai việc', ghi(N.a, 'ka', R, [G1, G2], {}, { viec: 'mo' }));
      await chan('kho: ghi danh sách kèm nhật ký file khác', ghi(N.a, 'ka', R, [G1, G2], {}, { tep: uuid() }));
    }
    await duoc(`${ten}: A tải ảnh`, getDoc(g(N.a)));
    await chan(`${ten}: A liệt kê ảnh`, getDocs(collection(N.a, `${R}/anhNen/ds/goc`)));
    for (const [t, x, u] of [...ngoai, ...(ten === 'đơn' ? [['B không giữ đơn', N.b, 'kb']] : [])]) {
      await chan(`${ten}: ${t} đọc danh sách`, getDoc(doc(x, `${R}/anhNen/ds`)));
      await chan(`${ten}: ${t} tải ảnh`, getDoc(g(x)));
      await chan(`${ten}: ${t} đẩy ảnh`, setDoc(g(x, uuid()), { b }));
      await chan(`${ten}: ${t} ghi danh sách`, ghi(x, u, R, [G1]));
      await chan(`${ten}: ${t} xóa ảnh`, deleteDoc(g(x)));
    }
    await chan(`${ten}: A xóa ảnh đang dùng`, deleteDoc(g(N.a)));
    await chan(`${ten}: A xóa danh sách`, deleteDoc(doc(N.a, `${R}/anhNen/ds`)));
    await duoc(`${ten}: A bỏ ảnh hai khỏi danh sách`, ghi(N.a, 'ka', R, [G1]));
    await duoc(`${ten}: A dọn ảnh hai`, deleteDoc(g(N.a, G2)));
    await chan(`${ten}: chỗ lạ`, setDoc(doc(N.a, `${R}/anhNen/khac`), ds('ka', [])));
  }
  await chan('ảnh cho đơn không có', setDoc(doc(N.a, `dsDon/KHONGCO/anhNen/ds/goc/${G1}`), { b }));
  await chan('ảnh cho mẫu không có', setDoc(doc(N.a, `dsDemo/khongco/anhNen/ds/goc/${G1}`), { b }));
  await chan('ảnh cho file không có', setDoc(doc(N.a, `dsTk/${uuid()}/anhNen/ds/goc/${G1}`), { b }));
  for (const R of ['dsDon/ANH1', 'dsDemo/anh1']) {
    await duoc(`${R}: admin liệt kê ảnh`, getDocs(collection(ql, `${R}/anhNen/ds/goc`)));
    await duoc(`${R}: admin xóa cùng ảnh`, (() => { const w = writeBatch(ql); for (const p of [`/anhNen/ds/goc/${G1}`, '/anhNen/ds', '']) w.delete(doc(ql, R + p)); return w.commit(); })());
  }
  await chan('kho: chủ xưởng xóa ảnh của file còn dùng', deleteDoc(doc(qt, `dsTk/${I}/anhNen/ds/goc/${G1}`)));
  await env.withSecurityRulesDisabled((c) => updateDoc(doc(c.firestore(), `dsTk/${I}`), { xoa: 'rac' }));
  await chan('kho: ghi ảnh vào file trong thùng rác', setDoc(doc(N.a, `dsTk/${I}/anhNen/ds/goc/${G1}`), { b }));
  await env.withSecurityRulesDisabled((c) => updateDoc(doc(c.firestore(), `dsTk/${I}`), { xoa: 'han' }));
  await chan('kho: tải ảnh của file đã xóa hẳn', getDoc(doc(N.a, `dsTk/${I}/anhNen/ds/goc/${G1}`)));
  await chan('kho: admin dọn file đã xóa hẳn', deleteDoc(doc(ql, `dsTk/${I}/anhNen/ds/goc/${G1}`)));
  await duoc('kho: chủ xưởng liệt kê ảnh', getDocs(collection(qt, `dsTk/${I}/anhNen/ds/goc`)));
  await duoc('kho: chủ xưởng dọn ảnh', deleteDoc(doc(qt, `dsTk/${I}/anhNen/ds/goc/${G1}`)));
  await duoc('kho: chủ xưởng dọn danh sách', deleteDoc(doc(qt, `dsTk/${I}/anhNen/ds`)));
}
{ // Tình hình sao lưu: quản lý chỉ xem, không ai ghi
  await env.withSecurityRulesDisabled((c) => setDoc(doc(c.firestore(), 'dsSaoLuu/tinhHinh'), { so: 1 }));
  const S = 'dsSaoLuu/tinhHinh';
  await duoc('sao lưu: chủ xưởng xem', getDoc(doc(qt, S)));
  await duoc('sao lưu: admin xem', getDoc(doc(ql, S)));
  await chan('sao lưu: nhân viên xem', getDoc(doc(nv, S)));
  await chan('sao lưu: người lạ xem', getDoc(doc(la, S)));
  await chan('sao lưu: chủ xưởng ghi', setDoc(doc(qt, S), { so: 2 }));
  await chan('sao lưu: admin xóa', deleteDoc(doc(ql, S)));
  await chan('sao lưu: chỗ lạ', getDoc(doc(qt, 'dsSaoLuu/khac')));
}
console.log(process.exitCode ? 'CÓ LỖI' : `Đúng cả ${n} trường hợp`);
await env.cleanup();
process.exit();
