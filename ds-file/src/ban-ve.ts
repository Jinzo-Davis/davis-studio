// Bản vẽ đang mở: hình, chọn, nhóm, hoàn tác, lưu, bản nháp.
import { gianDeu, type MocGian, type Truc } from '../../loi/gian-deu';
import { doi, doiCho, khongDau, khungCua, khungDang, laChi, noiKin, tamLo, thanhDuong, type DuongCon, type Hinh, type Khung, type MaTran } from '../../loi/hinh-hoc';
import { khongCat } from '../../loi/anh-demo';
import type { MauId } from '../../loi/mau';
import { coGian } from '../../loi/song-song';
import { docGiong, docSvg, ghiSvg, type Giong } from '../../loi/svg';
import { bao, hoi, soVn } from './chung';
import { chonLuu, daHuy, ghi, ghiThang, hoiTai, khoDoc, khoGhi, khoKhoa, khoXoa, taiXuong, xinQuyen } from './tep';

/** Mẫu gốc trong Thư viện demo đang được sửa. */
export interface MauGoc { id: string; ma: string; ten: string; luc: number }
/** Bản vẽ đang mở thuộc một đơn khách: bản demo hoặc file cắt. Lưu là lưu vào đơn. */
export interface CuaDon { ma: string; phan: 'demo' | 'cat'; luc: number }
/** Phần lưu vào đơn nằm ở man-don.ts, nối vào đây để hai file không gọi vòng nhau. */
export const noiDon = { luu: async (): Promise<boolean> => false };
interface Nhap { don?: CuaDon; luc?: number; ten: string; svg: string; tep?: FileSystemFileHandle; goc: string | null; demo?: MauGoc }

export const bv = {
  hinh: [] as Hinh[],
  giong: { d: [], n: [] } as Giong,
  /** Theo thứ tự chọn: hình chọn sau cùng là mốc khi căn hàng và là hình bị cắt khi cắt trừ. */
  chon: new Set<string>(),
  mau: 'do' as MauId,
  ten: 'Chưa đặt tên',
  tep: undefined as FileSystemFileHandle | undefined,
  /** Nội dung file lần cuối mở hoặc lưu: để biết người khác có sửa không. */
  goc: null as string | null,
  luc: '',
  demo: undefined as MauGoc | undefined,
  don: undefined as CuaDon | undefined,
};
interface Moc { hinh: Hinh[]; giong: Giong; chon: Set<string> }
let truoc: Moc[] = [], sau: Moc[] = [], dangLuu = false;
/** Vùng chọn ở lần vẽ màn hình gần nhất, tức là trước thao tác đang làm. */
let chonCu = new Set<string>();
/** Bản vẽ lúc mở hoặc lưu gần nhất; null là chưa từng lưu nội dung này. */
let moc: { hinh: Hinh[]; giong: Giong } | null = { hinh: bv.hinh, giong: bv.giong };
const noiDung = (b: { hinh: Hinh[]; giong: Giong } = bv) => ghiSvg(b.hinh, b.giong);
/** Nội dung dở dang do chính lần ghi lỗi trước để lại, không phải người khác sửa. */
let doDang: string | null = null;
let veMan = () => {};
export const khiDoi = (f: () => void) => { veMan = f; };
export const lam = () => { chonCu = new Set(bv.chon); veMan(); };

export const daSua = () => moc === null || ((bv.hinh !== moc.hinh || bv.giong !== moc.giong) && noiDung() !== noiDung(moc));
/** Hình đang chọn, theo đúng thứ tự chọn. */
export const dangChon = () => [...bv.chon].map((id) => bv.hinh.find((h) => h.id === id)).filter((h) => h !== undefined);
export const coTruoc = () => truoc.length > 0;
export const coSau = () => sau.length > 0;

// Mỗi tab một bản nháp riêng. Tab đang mở giữ một khóa, nên biết bản nháp nào là của tab đã đóng.
const giuTab = (id: string, cho: number): Promise<boolean> => new Promise((xong) => {
  if (!navigator.locks) return xong(true);
  navigator.locks.request('ds-tab-' + id, cho ? { signal: AbortSignal.timeout(cho) } : {}, () => { xong(true); return new Promise(() => {}); }).catch(() => xong(false));
});
const maTab: Promise<string> = (async () => {
  let cu: string | null = null;
  try { cu = sessionStorage.getItem('ds-tab'); } catch { /* máy không cho nhớ */ }
  // Tải lại trang thì khóa cũ nhả ngay; tab nhân đôi thì khóa vẫn bị giữ, phải lấy mã mới.
  if (cu && (await giuTab(cu, 800))) return cu;
  const moi = crypto.randomUUID();
  try { sessionStorage.setItem('ds-tab', moi); } catch { /* như trên */ }
  await giuTab(moi, 0);
  return moi;
})();
let hen = 0;
async function ghiNhap() {
  const k = 'nhap:' + (await maTab);
  await (daSua() ? khoGhi(k, { luc: Date.now(), ten: bv.ten, svg: noiDung(), tep: bv.tep, goc: bv.goc, demo: bv.demo, don: bv.don } satisfies Nhap) : khoXoa(k));
}
function luuNhap() {
  clearTimeout(hen);
  hen = window.setTimeout(() => {
    ghiNhap().catch(() => bao('Không lưu được bản nháp trong trình duyệt. Nhớ bấm Lưu thường xuyên.'));
  }, 400);
}

function dat(ds: Hinh[]) {
  bv.hinh = ds;
  const co = new Set(ds.map((h) => h.id));
  bv.chon = new Set([...bv.chon].filter((id) => co.has(id)));
  luuNhap();
  lam();
}
/** Các lần sửa liền nhau cùng khóa (gõ chữ) chỉ tính một bước hoàn tác. */
let gopCu = '';
export const ngatGop = () => { gopCu = ''; };
export function sua(ds: Hinh[], giong = bv.giong, gop = '') {
  const lien = gop !== '' && gop === gopCu;
  gopCu = gop;
  if (lien) return dat(ds);
  truoc = [...truoc, { hinh: bv.hinh, giong: bv.giong, chon: chonCu }].slice(-200);
  sau = [];
  bv.giong = giong;
  dat(ds);
}
function lui(tu: Moc[], sang: Moc[]) {
  const t = tu.pop();
  if (!t) return;
  ngatGop();
  sang.push({ hinh: bv.hinh, giong: bv.giong, chon: new Set(bv.chon) });
  bv.chon = new Set(t.chon);
  bv.giong = t.giong;
  dat(t.hinh);
}
export const hoanTac = () => lui(truoc, sau);
export const lamLai = () => lui(sau, truoc);

// ---- Sửa hình đang chọn
/** Có hình bị khóa thì báo và dừng. */
export function suaDuoc(ds = dangChon()): boolean {
  if (!ds.length) return false;
  if (!ds.some((h) => h.khoa)) return true;
  bao('Có hình đang khóa. Bấm Mở khóa rồi làm lại.');
  return false;
}
export const suaChon = (f: (h: Hinh) => Hinh) => { if (suaDuoc()) sua(bv.hinh.map((h) => (bv.chon.has(h.id) ? f(h) : h))); };
/** Chạy một phép tính hình; lỗi thì báo bằng lời, bản vẽ giữ nguyên. */
export function thu<T>(f: () => T): T | undefined { try { return f(); } catch (e) { bao((e as Error).message); return undefined; } }
export const datKhung = (moi: Khung) => {
  const cu = khungCua(dangChon());
  if (cu && suaDuoc()) { const kq = thu(() => coGian(bv.hinh, (h) => bv.chon.has(h.id), cu, moi)); if (kq) sua(kq); }
};
/** Xoay hoặc lật quanh tâm vùng chọn. */
export function quayQuanhTam(a: number, b: number, c: number, d: number) {
  const k = khungCua(dangChon());
  if (!k) return;
  const x = k.x + k.w / 2, y = k.y + k.h / 2, m: MaTran = [a, b, c, d, x - a * x - c * y, y - b * x - d * y];
  suaChon((h) => ({ ...h, dang: doiCho(h.dang, m) }));
}
export const xoa = () => { if (suaDuoc()) sua(bv.hinh.filter((h) => !bv.chon.has(h.id))); };

export function tenMoi(loai: string): string {
  const n = bv.hinh.map((h) => (h.ten.startsWith(loai + ' ') ? parseInt(h.ten.slice(loai.length + 1)) || 0 : 0));
  return `${loai} ${Math.max(0, ...n) + 1}`;
}
export function them(loai: string, dang: Hinh['dang'], mau = bv.mau, to?: Hinh['to']) {
  const h: Hinh = { id: crypto.randomUUID(), ten: tenMoi(loai), mau, ...(to ? { to } : {}), dang };
  bv.chon = new Set([h.id]);
  sua([...bv.hinh, h]);
}
export function doiSangDuong(h: Hinh): Hinh {
  return h.dang.loai === 'cn' || h.dang.loai === 'tron' || h.dang.loai === 'chu' ? { ...h, dang: { loai: 'duong', duong: thanhDuong(h.dang) }, dien: h.dang.loai === 'chu' ? undefined : h.dien } : h;
}

// ---- Nhóm
export const cungNhom = (h: Hinh) => (h.nhom ? bv.hinh.filter((q) => q.nhom === h.nhom) : [h]);
const tenNhomMoi = (goc: string, co: Set<string | undefined>) => { let i = 1; while (co.has(`${goc} ${i}`)) i++; return `${goc} ${i}`; };
const cacNhom = () => new Set(bv.hinh.map((h) => h.nhom));
export function nhomLai() {
  if (bv.chon.size < 2 || !suaDuoc()) return;
  const ten = tenNhomMoi('Nhóm', cacNhom());
  suaChon((h) => ({ ...h, nhom: ten }));
}
export function boNhom() {
  if (dangChon().some((h) => h.dang.loai === 'lo') && !dangChon().some((h) => h.nhom)) return tachRoi();
  const g = new Set(dangChon().map((h) => h.nhom).filter(Boolean));
  if (g.size && suaDuoc()) sua(bv.hinh.map((h) => (g.has(h.nhom) ? { ...h, nhom: undefined } : h)));
}
/** Tách dãy lỗ ra từng lỗ, tách hình nhiều đường ra từng đường. */
export function tachRoi() {
  const tach = (h: Hinh) => h.dang.loai === 'lo' || (h.dang.loai === 'duong' && h.dang.duong.length > 1);
  if (dangChon().some(laChi)) return bao('Đường chỉ demo đi liền một dãy nên không tách. Muốn khâu một đoạn thì vẽ đường hở rồi rải mũi chỉ lên đó.');
  if (dangChon().some((h) => h.dang.loai === 'chu')) return bao(`Bấm Ctrl+Q chuyển chữ thành đường cong trước, rồi tách.`);
  if (!dangChon().some(tach)) return bao('Hình này không tách nhỏ thêm được.');
  if (!suaDuoc()) return;
  const co = bv.chon, moi: string[] = [];
  const ds = bv.hinh.flatMap((h) => {
    if (!co.has(h.id) || !tach(h)) return [h];
    const d = h.dang, ten = d.loai === 'lo' ? 'Lỗ' : h.ten;
    const dang: Hinh['dang'][] = d.loai === 'lo' ? tamLo(d).tam.map((c) => ({ loai: 'tron', x: c.x - d.dia / 2, y: c.y - d.dia / 2, w: d.dia, h: d.dia })) : thanhDuong(d).map((p) => ({ loai: 'duong', duong: [p] }));
    return dang.map((g, i): Hinh => { const id = crypto.randomUUID(); moi.push(id); return { id, ten: `${ten} ${i + 1}`, mau: h.mau, ...(h.to ? { to: h.to } : {}), dang: g, ...(h.nhom ? { nhom: h.nhom } : {}) }; });
  });
  bv.chon = new Set();
  sua(ds);
  bao(`Đã tách thành ${moi.length} hình riêng. Bấm hoặc quét chọn hình cần xóa rồi bấm Delete.`);
}
/** Gộp nhiều hình thành một, đường bên trong thành lỗ rỗng. */
export function gopLai() {
  const ds = dangChon().filter((h) => h.dang.loai !== 'lo');
  if (ds.length < 2) return bao('Chọn từ hai hình trở lên để gộp.');
  if (!suaDuoc()) return;
  const cuoi = ds[ds.length - 1], bo = new Set(ds.map((h) => h.id));
  const moi: Hinh = { ...cuoi, dien: undefined, dang: { loai: 'duong', duong: ds.flatMap((h) => thanhDuong(h.dang)) } };
  bv.chon = new Set([cuoi.id]);
  sua(bv.hinh.flatMap((h) => (h === cuoi ? [moi] : bo.has(h.id) ? [] : [h])));
}
/** Các khối đang chọn: một nhóm chọn đủ tính là một khối. */
export function khoi(): Hinh[][] {
  const ra: Hinh[][] = [], ds = dangChon(), da = new Set<string>();
  for (const h of ds) {
    if (da.has(h.id)) continue;
    const n = cungNhom(h), k = n.every((q) => bv.chon.has(q.id)) ? n : [h];
    k.forEach((q) => da.add(q.id));
    ra.push(k);
  }
  return ra;
}
export type Can = 'trai' | 'giuaN' | 'phai' | 'tren' | 'giuaD' | 'duoi';
/** Căn theo khối chọn sau cùng. */
export function canHang(c: Can) {
  const ks = khoi();
  if (ks.length < 2) return bao('Chọn từ hai hình hoặc hai nhóm trở lên. Hình chọn sau cùng làm mốc.');
  if (!suaDuoc()) return;
  const m = khungCua(ks[ks.length - 1])!, dich = new Map<string, MaTran>();
  for (const k of ks) {
    const b = khungCua(k)!;
    const x = { trai: m.x - b.x, giuaN: m.x + m.w / 2 - b.x - b.w / 2, phai: m.x + m.w - b.x - b.w }[c as 'trai'] ?? 0;
    const y = { tren: m.y - b.y, giuaD: m.y + m.h / 2 - b.y - b.h / 2, duoi: m.y + m.h - b.y - b.h }[c as 'tren'] ?? 0;
    k.forEach((h) => dich.set(h.id, [1, 0, 0, 1, x, y]));
  }
  suaChon((h) => ({ ...h, dang: doiCho(h.dang, dich.get(h.id)!) }));
}
/** Giãn đều các khối đang chọn, khối đầu và khối cuối đứng yên. */
export function gian(truc: Truc, moc: MocGian) {
  const ks = khoi();
  if (ks.length < 3) return bao('Chọn từ ba hình hoặc ba nhóm trở lên. Hình đầu và hình cuối đứng yên, các hình giữa giãn đều.');
  if (!suaDuoc()) return;
  const b = ks.map((k) => khungCua(k)!), { dich, cach } = gianDeu(b, truc, moc), n = truc === 'n';
  if (moc !== 'khe' && Math.abs(cach) < 1e-6) return bao(n ? 'Các hình đang xếp thành cột dọc. Bấm giãn đều hàng dọc.' : 'Các hình đang xếp thành hàng ngang. Bấm giãn đều hàng ngang.');
  const doiCua = new Map(ks.flatMap((k, i) => k.map((h) => [h.id, dich[i]] as const)));
  suaChon((h) => { const v = doiCua.get(h.id)!; return v ? { ...h, dang: doi(h.dang, n ? v : 0, n ? 0 : v) } : h; });
  bao(`Đã giãn đều ${ks.length} hình, ${moc === 'khe' ? 'khe hở' : 'cách nhau'} ${soVn(cach)} mm.`);
}
let bangTam: Hinh[] = [];
let lucChep = 0;
export function chep() {
  const ds = bv.hinh.filter((h) => bv.chon.has(h.id));
  if (!ds.length) return;
  bangTam = ds; lucChep = Date.now();
  khoGhi('bangTam', { luc: lucChep, ds }).catch(() => {}); // để dán được ở tab khác
  bao(`Đã chép ${ds.length} hình`);
}
/** Dán lần chép mới nhất, kể cả chép ở tab khác. */
export async function danBang() {
  const k = await khoDoc<{ luc: number; ds: Hinh[] }>('bangTam').catch(() => undefined);
  if (k && k.luc > lucChep) { bangTam = k.ds; lucChep = k.luc; }
  dan();
}
export function dan(ds = bangTam, lech = 5) {
  if (!ds.length) return;
  const id = new Map(ds.map((h) => [h.id, crypto.randomUUID()])), co = cacNhom(), nhom = new Map<string, string>();
  for (const h of ds) if (h.nhom && !nhom.has(h.nhom)) { const t = tenNhomMoi(h.nhom.replace(/ \d+$/, ''), co); co.add(t); nhom.set(h.nhom, t); }
  const moi = ds.map((h): Hinh => {
    const d = doiCho(h.dang, [1, 0, 0, 1, lech, lech]);
    return { ...h, id: id.get(h.id)!, khoa: undefined, nhom: h.nhom && nhom.get(h.nhom), dang: d.loai === 'lo' && d.nguon ? { ...d, nguon: id.get(d.nguon) } : d.loai === 'chu' && d.xep.kieu === 'duong' ? { ...d, xep: { ...d.xep, nguon: id.get(d.xep.nguon) ?? '' } } : d };
  });
  bv.chon = new Set(moi.map((h) => h.id));
  sua([...bv.hinh, ...moi]);
}
export const nhanBan = () => dan(bv.hinh.filter((h) => bv.chon.has(h.id)));

// ---- Đường cắt chưa khép kín (đường khắc xanh lá được phép hở)
export interface Ho { h: Hinh; p: DuongCon; mm: number }
let nhoHo: { hinh: Hinh[] | null; ds: Ho[] } = { hinh: null, ds: [] };
export function duongHo(): Ho[] {
  if (nhoHo.hinh !== bv.hinh) nhoHo = { hinh: bv.hinh, ds: bv.hinh.flatMap((h) => (h.an || khongCat(h) || h.mau === 'xanh' || h.dang.loai !== 'duong' ? [] : h.dang.duong.filter((p) => !p.kin).map((p) => {
    const c = p.doan[p.doan.length - 1].d;
    return { h, p, mm: Math.sqrt((c.x - p.dau.x) ** 2 + (c.y - p.dau.y) ** 2) };
  }))) };
  return nhoHo.ds;
}
export function noiKinHet() {
  const ds = duongHo(), chon = ds.filter((o) => bv.chon.has(o.h.id)), lam = chon.length ? chon : ds.length === 1 ? ds : [];
  if (!lam.length) return bao('Có nhiều đường hở. Bấm chọn đường cần nối rồi bấm Nối kín.');
  if (lam.some((o) => o.h.khoa)) return bao('Đường này đang khóa. Mở khóa rồi làm lại.');
  const id = new Set(lam.map((o) => o.h.id));
  sua(bv.hinh.map((h) => (id.has(h.id) && h.dang.loai === 'duong' ? { ...h, dang: { loai: 'duong', duong: h.dang.duong.map(noiKin) } } : h)));
}

/** Chữ dựng lại từ .cdr chưa được xem. */
/** Hình chưa chọn nằm gọn trong khung vùng chọn, và chữ ghi chú nằm trong khung hoặc sát bên ngoài. */
export function sotLai(ds: Hinh[]): Hinh[] {
  const k = khungCua(ds), co = new Set(ds.map((h) => h.id)), GAN = 15;
  if (!k) return [];
  const trong = ({ x, y, w, h }: Khung) => x >= k.x - 0.01 && y >= k.y - 0.01 && x + w <= k.x + k.w + 0.01 && y + h <= k.y + k.h + 0.01;
  const sat = ({ x, y, w, h }: Khung) => x < k.x + k.w + GAN && x + w > k.x - GAN && y < k.y + k.h + GAN && y + h > k.y - GAN;
  return bv.hinh.filter((h) => { if (h.an || khongCat(h) || co.has(h.id)) return false; const q = khungDang(h.dang); return h.dang.loai === 'chu' ? sat(q) : trong(q); });
}
export const chuCanXem = () => bv.hinh.filter((h) => h.xem && !h.an);

// ---- Mở, lưu
function thay(hinh: Hinh[], ten: string, tep: FileSystemFileHandle | undefined, goc: string | null, giong: Giong, daLuu: boolean) {
  Object.assign(bv, { demo: undefined, don: undefined, giong, ten, tep, goc, luc: '', chon: new Set() });
  ngatGop();
  truoc = []; sau = []; doDang = null; moc = daLuu ? { hinh, giong } : null;
  dat(hinh);
}
/** Hỏi trước khi bỏ bản đang vẽ dở. */
export async function duocBo(): Promise<boolean> {
  if (!daSua()) return true;
  const c = await hoi('Lưu bản đang vẽ?', `"${bv.ten}" có thay đổi chưa lưu.`, ['Lưu', 'Không lưu', 'Ở lại']);
  return c === 0 ? luu() : c === 1;
}
export async function taoMoi() { if (!(await duocBo())) return false; thay([], 'Chưa đặt tên', undefined, null, { d: [], n: [] }, true); return true; }
export async function moChu(ten: string, chu: string, tep?: FileSystemFileHandle) {
  const hinh = docSvg(chu); // đọc được rồi mới hỏi bỏ bản cũ
  if (!(await duocBo())) return false;
  thay(hinh, ten.replace(/\.svg$/i, ''), tep, chu, docGiong(chu), true);
  return true;
}
/** Hình nhập từ file ngoài là bản vẽ mới: không giữ liên kết để không ghi đè file gốc. */
export async function moNhapNgoai(ten: string, hinh: Hinh[]) {
  if (!(await duocBo())) return false;
  thay(hinh, ten, undefined, null, { d: [], n: [] }, false);
  return true;
}

/** Mở một mẫu demo: mặc định là bản sao, `goc` là sửa chính mẫu đó. */
export async function moDemo(ten: string, chu: string, goc?: MauGoc) {
  const hinh = docSvg(chu);
  if (!(await duocBo())) return false;
  thay(hinh, ten, undefined, null, docGiong(chu), true);
  bv.demo = goc;
  lam();
  return true;
}
/** Vừa lưu vào thư viện: không nhắc lưu nữa, trừ khi đang sửa một file trên máy. */
export function daLuuDemo(goc: MauGoc, hinh: Hinh[], giong: Giong) {
  if (bv.demo) bv.demo = goc;
  if (!bv.tep) { moc = { hinh, giong }; bv.luc = new Date().toLocaleTimeString('vi-VN', { hour: '2-digit', minute: '2-digit' }); }
  luuNhap();
  lam();
}

/** Mở bản vẽ của một đơn. */
export async function moCuaDon(ten: string, chu: string, don: CuaDon, daLuu = true) {
  const hinh = docSvg(chu);
  if (!(await duocBo())) return false;
  thay(hinh, ten, undefined, null, docGiong(chu), daLuu);
  bv.don = don;
  lam();
  return true;
}
/** Vừa lưu vào đơn: không nhắc lưu nữa. */
export function daLuuDon(don: CuaDon, ten: string, hinh: Hinh[], giong: Giong) {
  Object.assign(bv, { don, ten, tep: undefined, goc: null, demo: undefined });
  moc = { hinh, giong };
  bv.luc = new Date().toLocaleTimeString('vi-VN', { hour: '2-digit', minute: '2-digit' });
  luuNhap();
  lam();
}

export async function luu(banMoi = false): Promise<boolean> {
  if (bv.don && !banMoi) {
    if (dangLuu) return false;
    dangLuu = true;
    try { return await noiDon.luu(); } finally { dangLuu = false; }
  }
  if (dangLuu) return false;
  dangLuu = true;
  const { hinh, giong } = bv, svg = noiDung();
  try {
    if (!ghiThang()) {
      const ten = await hoiTai(bv.ten, 'svg');
      if (!ten) return false;
      taiXuong(ten + '.svg', svg, 'svg');
      if (bv.don) return true;
      bv.ten = ten;
    } else {
      let tep = banMoi ? undefined : bv.tep;
      if (tep) {
        if (!(await xinQuyen(tep, 'readwrite'))) { bao('Chưa lưu: Chrome chưa được phép ghi vào file này.'); return false; }
        let hienTai: string | null = null;
        try { hienTai = await (await tep.getFile()).text(); } catch (e) {
          if (!(e instanceof DOMException && e.name === 'NotFoundError')) throw e;
        }
        if (hienTai !== bv.goc && hienTai !== svg && (hienTai === null || hienTai !== doDang)) {
          const c = await hoi(hienTai === null ? 'Không thấy file cũ' : 'File đã bị người khác sửa',
            hienTai === null ? `"${tep.name}" đã bị đổi tên, chuyển chỗ hoặc xóa.` : `"${tep.name}" khác với bản đã mở lúc đầu. Nên lưu thành bản mới để không mất phần của ai.`,
            hienTai === null ? ['Lưu thành bản mới', 'Hủy'] : ['Lưu thành bản mới', 'Ghi đè', 'Hủy']);
          if (c === 0) tep = undefined;
          else if (hienTai === null || c !== 1) return false;
        }
      }
      tep ??= await chonLuu(bv.ten + '.svg', 'svg', bv.tep);
      doDang = null;
      try { await ghi(tep, svg); } catch (e) {
        doDang = await tep.getFile().then((f) => f.text()).catch(() => null);
        throw e;
      }
      if (bv.don) { bao(`Đã lưu một bản ra ${tep.name}. Bản trong đơn thì bấm Lưu.`); return true; }
      bv.tep = tep;
      bv.ten = tep.name.replace(/\.svg$/i, '');
      bao(`Đã lưu ${tep.name}`);
    }
    bv.goc = svg;
    moc = { hinh, giong };
    bv.luc = new Date().toLocaleTimeString('vi-VN', { hour: '2-digit', minute: '2-digit' });
    luuNhap();
    lam();
    return true;
  } catch (e) {
    if (daHuy(e)) return false;
    const c = await hoi('Chưa lưu được vào chỗ này', `${(e as Error).message} Bản vẽ vẫn còn nguyên trên màn hình. Tải một bản về máy để giữ an toàn?`, ['Tải bản dự phòng', 'Đóng']);
    if (c === 0) taiXuong(bv.ten + '.svg', svg, 'svg');
    return false;
  } finally {
    dangLuu = false;
  }
}

/** Hỏi mở lại các bản vẽ dở của tab này và của những tab đã đóng. */
export async function moNhap() {
  const cua = 'nhap:' + (await maTab);
  const giu = new Set((await navigator.locks?.query().catch(() => undefined))?.held?.map((l) => l.name?.replace('ds-tab-', 'nhap:')));
  const khoa = ((await khoKhoa().catch(() => [])) as string[]).filter((k) => k === cua || k === 'nhap' || (k.startsWith('nhap:') && !giu.has(k)));
  const ds = (await Promise.all(khoa.map(async (k) => ({ k, n: await khoDoc<Nhap>(k).catch(() => undefined) })))).filter((x): x is { k: string; n: Nhap } => !!x.n);
  ds.sort((a, b) => Number(b.k === cua) - Number(a.k === cua) || (b.n.luc ?? 0) - (a.n.luc ?? 0));
  for (const [i, { k, n }] of ds.entries()) {
    try {
      const hinh = docSvg(n.svg), con = ds.length - i - 1;
      if ((await hoi('Mở lại bản đang vẽ dở?', `"${n.ten}" chưa kịp lưu ở lần trước.${con ? ` Còn ${con} bản dở khác: mở thêm tab mới để lấy lại.` : ''}`, ['Mở lại', 'Bỏ bản này'])) !== 1) {
        thay(hinh, n.ten, n.tep, n.goc, docGiong(n.svg), false);
        bv.demo = n.demo;
        bv.don = n.don;
        if (k !== cua) { await ghiNhap(); await khoXoa(k); }
        lam();
        return;
      }
    } catch { /* bản nháp hỏng: bỏ */ }
    await khoXoa(k).catch(() => {});
  }
}

export const tenXuat = () => khongDau(bv.ten).replace(/[\\/:*?"<>|]/g, '-') || 'file-cat';
