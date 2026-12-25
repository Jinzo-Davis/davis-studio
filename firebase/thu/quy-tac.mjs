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
await duoc('sửa bản demo của mình', nd(nv, 'A1001', 'demo'));
await duoc('thêm file cắt', nd(nv, 'A1001', 'cat'));
await chan('phần lạ', nd(nv, 'A1001', 'khac'));
await duoc('đổi trạng thái đơn mình', doi(nv, 'A1001', 'nv', { tt: 'dachot' }));
await chan('sửa demo sau khi chốt', nd(nv, 'A1001', 'demo'));
await duoc('sửa file cắt sau khi chốt', nd(nv, 'A1001', 'cat'));
await duoc('mở lại để sửa', doi(nv, 'A1001', 'nv', { tt: 'cansua' }));
await duoc('sửa lại được', nd(nv, 'A1001', 'demo'));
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
  const de = async (ai, uid2, moi, { bo = {}, khoa, khongGiu } = {}) => {
    const c = (await getDoc(doc(d, cha))).data(), n1 = (await getDoc(doc(d, nd1))).data(), w = writeBatch(ai);
    w.update(doc(ai, cha), { ...vetMoi, sua: uid2 });
    if (!khongGiu) w.set(doc(ai, `${cha}/banCu/${khoa ?? `${phan}-${c.luc.toMillis()}`}`), { phan, b: n1.b, tenSua: n1.tenSua ?? c.tenSua, luc: n1.luc ?? c.luc, de: uid2, tenDe: 'NV', giu: serverTimestamp(), ...bo });
    w.set(doc(ai, nd1), { b: moi, tenSua: 'NV', luc: serverTimestamp() });
    return w.commit();
  };
  await chan(`${kho}: lưu đè không giữ bản cũ`, de(nv, 'nv', moiNang, { khongGiu: true }));
  await chan(`${kho}: ghi thẳng nội dung`, setDoc(doc(nv, nd1), { b: moiNang }));
  await chan(`${kho}: bản cũ giả nội dung`, de(nv, 'nv', moiNang, { bo: { b } }));
  await chan(`${kho}: bản cũ giả người lưu`, de(nv, 'nv', moiNang, { bo: { tenSua: 'Người khác' } }));
  await chan(`${kho}: bản cũ sai chỗ`, de(nv, 'nv', moiNang, { khoa: `${phan}-1` }));
  await chan(`${kho}: giả người lưu đè`, de(nv, 'nv', moiNang, { bo: { de: 'ql' } }));
  await duoc(`${kho}: lưu đè đúng cách, bản nặng`, de(nv, 'nv', moiNang));
  await duoc(`${kho}: lưu đè lần nữa`, de(nv, 'nv', b));
  await luc();
  const k = (await getDocs(collection(nv, `${cha}/banCu`))).docs.map((x) => x.id);
  if (k.length !== 2) { console.error('SAI, phải có 2 bản cũ:', kho, k.length); process.exitCode = 1; }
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
  const w = writeBatch(ql);
  for (const p of ['lay/kc', 'phan/00']) w.delete(doc(ql, `${E1}/${p}`));
  w.delete(doc(ql, E1));
  await duoc('admin xóa file kèm nội dung', w.commit());
}
console.log(process.exitCode ? 'CÓ LỖI' : `Đúng cả ${n} trường hợp`);
await env.cleanup();
process.exit();
