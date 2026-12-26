// Bản vẽ đang mở: hình, chọn, nhóm, hoàn tác, lưu, bản nháp.
import { gianDeu, type MocGian, type Truc } from '../../loi/gian-deu';
import { doi, doiCho, khongDau, khungCua, khungDang, laChi, mtXoay, muiChi, noiKin, xoayHinh, type Diem, tachMui, tamLo, thanhDuong, type DuongCon, type Hinh, type Khung, type MaTran } from '../../loi/hinh-hoc';
import { khongCat } from '../../loi/anh-demo';
import { phanDemo, type TamDemo } from '../../loi/chia-don';
import type { MauId } from '../../loi/mau';
import { coGian } from '../../loi/song-song';
import { dichLop } from '../../loi/ds-anh';
import { docGiong, docSvg, ghiSvg, type Giong } from '../../loi/svg';
import { bao, hoi, soVn } from './chung';
import { biMeo, gopVat, tachVat, vatAnh, type Vat } from './anh-vat';
import { dayAnh, docNha, donAnh, ghiNha, nhaCua, type AnhNen, type CoNha, type DaLuuAnh } from './kho-anh';
import { chonLuu, daHuy, ghi, ghiThang, hoiTai, khoDoc, khoGhi, khoGhiChac, khoKhoa, khoXoa, taiXuong, xinQuyen } from './tep';

/** Mẫu gốc trong Thư viện demo đang được sửa. */
export interface MauGoc { id: string; ma: string; ten: string; luc: number }
/** File trong Kho thiết kế; `ban` là bản lúc mở, để biết người khác đã lưu đè chưa. */
export interface CuaKho { id: string; ten: string; ban: string; /** File do chính người này lưu gần nhất. */ cua?: boolean }
/** Bản vẽ đang mở thuộc một đơn khách, gồm cả demo lẫn phần cắt. Lưu là lưu vào đơn. */
export interface CuaDon {
  ma: string; luc: number;
  /** Hình thuộc phần demo và phần cắt ở lần mở hoặc lưu gần nhất, kèm dấu nội dung để chỉ ghi phần đã đổi. */
  demo?: TamDemo; cat?: string[]; dau?: { demo: string; cat: string };
  /** Lần khách chỉnh trên Studio đã có sẵn trong bản đang mở. */
  web?: number;
  /** Chỉ có ở bản nháp cũ, hồi mỗi đơn còn tách hai bản. */
  phan?: 'demo' | 'cat';
}
/** Phần lưu vào đơn nằm ở man-don.ts, nối vào đây để hai file không gọi vòng nhau. */
export const noiDon = { luu: async (): Promise<boolean> => false, /** Tạo đơn mới từ bản đang vẽ. */ tao: async (): Promise<boolean> => false };
/** Ghi bản đang mở vào mẫu gốc của nó; man-demo.ts gắn vào. */
export const noiMau = { luu: async (): Promise<boolean> => false };
/** Lưu đè vào Kho thiết kế và ghi nhật ký đưa ra ngoài; man-kho.ts gắn vào. */
export const noiKho = { luu: async (): Promise<boolean> => false, /** Lưu thành file mới trong kho. */ moi: async (): Promise<boolean> => false, /** Người này được dùng file trên máy và NAS. */ duocNas: () => true, /** Nhân viên chỉ lưu đè được file của chính mình. */ duocDe: (_k: CuaKho): boolean => true, xuat: (_: string) => {} };
interface Nhap { anh?: AnhNen[]; anhCo?: string[]; kho?: CuaKho; tuKho?: CuaKho; don?: CuaDon; luc?: number; ten: string; svg: string; tep?: FileSystemFileHandle; goc: string | null; demo?: MauGoc; tuMau?: MauGoc; daLuu?: boolean; bo?: boolean; /** Nội dung file trên NAS ngay trước khi bị lưu đè. */ de?: boolean }

export const bv = {
  hinh: [] as Hinh[],
  giong: { d: [], n: [] } as Giong,
  /** Ảnh để đo và vẽ theo: không có trong nội dung file, lưu riêng bên cạnh. */
  anh: [] as AnhNen[],
  /** Mã các ảnh có trên máy chủ ở lần mở hoặc lưu gần nhất; không có là chưa hỏi được. */
  anhCo: undefined as string[] | undefined,
  /** Theo thứ tự chọn: hình chọn sau cùng là mốc khi căn hàng và là hình bị cắt khi cắt trừ. */
  chon: new Set<string>(),
  mau: 'do' as MauId,
  ten: 'Chưa đặt tên',
  tep: undefined as FileSystemFileHandle | undefined,
  /** Nội dung file lần cuối mở hoặc lưu: để biết người khác có sửa không. */
  goc: null as string | null,
  luc: '',
  demo: undefined as MauGoc | undefined,
  /** Bản sao mở từ mẫu này: lưu đè lại mẫu được nhưng luôn hỏi trước. */
  tuMau: undefined as MauGoc | undefined,
  don: undefined as CuaDon | undefined,
  /** Đang sửa chính file trong Kho thiết kế; `tuKho` là bản sao lấy ra từ đó, chỉ để ghi nhật ký. */
  kho: undefined as CuaKho | undefined,
  tuKho: undefined as CuaKho | undefined,
};
interface Moc { hinh: Hinh[]; giong: Giong; anh: AnhNen[]; chon: Set<string> }
let truoc: Moc[] = [], sau: Moc[] = [], dangLuu = false;
/** Vùng chọn ở lần vẽ màn hình gần nhất, tức là trước thao tác đang làm. */
let chonCu = new Set<string>();
/** Bản vẽ lúc mở hoặc lưu gần nhất; null là chưa từng lưu nội dung này. */
interface MocLuu { hinh: Hinh[]; giong: Giong; /** null: ảnh chưa lên máy chủ. Không có: không xét. */ anh?: AnhNen[] | null }
let moc: MocLuu | null = { hinh: bv.hinh, giong: bv.giong };
const noiDung = (b: { hinh: Hinh[]; giong: Giong } = bv) => ghiSvg(b.hinh, b.giong);
/** Nội dung dở dang do chính lần ghi lỗi trước để lại, không phải người khác sửa. */
let doDang: string | null = null;
let veMan = () => {};
export const khiDoi = (f: () => void) => { veMan = f; };
export const lam = () => { chonCu = new Set(bv.chon); veMan(); };

/** Mốc không đổi nội dung nên chỉ cần ghi ra chữ một lần. */
const nhoMoc = new WeakMap<object, string>(), noiDungMoc = (m: { hinh: Hinh[]; giong: Giong }) => { let s = nhoMoc.get(m); if (s === undefined) nhoMoc.set(m, (s = noiDung(m))); return s; };
const khacNet = (b: { hinh: Hinh[]; giong: Giong }, m: MocLuu | null) => m === null || ((b.hinh !== m.hinh || b.giong !== m.giong) && noiDung(b) !== noiDungMoc(m));
const cungAnh = (a: AnhNen[], b: AnhNen[]) => a === b || (a.length === b.length && JSON.stringify(a) === JSON.stringify(b));
/** Ảnh chỉ tính là chưa lưu khi bản vẽ thuộc một đơn, file trong kho hoặc mẫu demo. */
const khacAnh = (b: CoNha & { anh: AnhNen[] }, m: MocLuu | null) => !!m && m.anh !== undefined && !!nhaCua(b) && (m.anh === null || !cungAnh(b.anh, m.anh));
export const daSua = () => khacNet(bv, moc) || khacAnh(bv, moc);
/** Nét vẽ có đổi không, chưa kể ảnh. */
export const daSuaNet = () => khacNet(bv, moc);
/** Hình đang chọn, theo đúng thứ tự chọn. */
export const dangChon = () => [...bv.chon].map((id) => bv.hinh.find((h) => h.id === id)).filter((h) => h !== undefined);
/** Mọi đối tượng trên bản vẽ từ dưới lên: ảnh rồi tới hình. Chỉ hình mới có trong file. */
export const tatCa = (): Vat[] => gopVat(bv.hinh, bv.anh);
/** Đối tượng đang chọn, gồm cả ảnh, theo thứ tự chọn. */
export const vatChon = (): Vat[] => (bv.anh.length ? [...bv.chon].map((id) => { const a = bv.anh.find((q) => q.id === id); return a ? vatAnh(a) : bv.hinh.find((h) => h.id === id); }).filter((h) => h !== undefined) : dangChon());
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

// ---- Nhiều bản vẽ trong một cửa sổ: bản đang mở nằm trong `bv`, các bản còn lại cất ở đây.
interface Ban extends Pick<typeof bv, 'hinh' | 'giong' | 'anh' | 'anhCo' | 'chon' | 'ten' | 'tep' | 'goc' | 'luc' | 'demo' | 'tuMau' | 'don' | 'kho' | 'tuKho'> { id: string; truoc: Moc[]; sau: Moc[]; moc: MocLuu | null; doDang: string | null; sua: boolean; nhin: unknown }
const TOI_DA_TAB = 20;
let thuTu = [crypto.randomUUID() as string], dangO = thuTu[0];
const cat = new Map<string, Ban>();
/** Nối với màn hình: dọn công cụ đang dở trước khi rời bản vẽ, nhớ và trả lại chỗ đang nhìn. */
export const noiMan = { roi: () => {}, layNhin: (): unknown => null, datNhin: (_: unknown) => {}, nhap: () => {} };
const lay = (): Ban => ({ id: dangO, hinh: bv.hinh, giong: bv.giong, anh: bv.anh, anhCo: bv.anhCo, chon: new Set(bv.chon), ten: bv.ten, tep: bv.tep, goc: bv.goc, luc: bv.luc, demo: bv.demo, tuMau: bv.tuMau, don: bv.don, kho: bv.kho, tuKho: bv.tuKho, truoc, sau, moc, doDang, sua: daSua(), nhin: noiMan.layNhin() });
const cua1 = (id: string) => (id === dangO ? lay() : cat.get(id));
/** Nhớ thứ tự tab ở cả hai chỗ: tải lại trang thì đọc sessionStorage, sập máy thì đọc trong kho. */
const nhoThuTu = () => { const ds = thuTu; void xepGhi(async () => khoGhi(`nhapthu:${await maTab}`, ds)).catch(() => {}); try { sessionStorage.setItem('ds-tabs', JSON.stringify({ ds: thuTu, dang: dangO })); } catch { /* máy không cho nhớ */ } };
function nap(b: Ban) {
  const { hinh, giong, anh, anhCo, ten, tep, goc, luc, demo, tuMau, don, kho, tuKho } = b;
  Object.assign(bv, { hinh, giong, anh, anhCo, ten, tep, goc, luc, demo, tuMau, don, kho, tuKho, chon: new Set(b.chon) });
  ({ truoc, sau, moc, doDang } = b);
  dangO = b.id;
  ngatGop();
  cat.delete(b.id);
  noiMan.datNhin(b.nhin);
  nhoThuTu();
}
/** Cất bản đang mở để mở bản khác. */
function catDi() { ghiNgay(); cat.set(dangO, lay()); }
export const maBan = () => dangO;
export interface TabMo { id: string; ten: string; sua: boolean; dang: boolean }
export const tenBan = (b: { ten: string; don?: CuaDon; demo?: MauGoc; kho?: CuaKho } = bv) => (b.don ? `Đơn ${b.ten.replace(/ - file cat$/, '')}` : b.demo ? `Mẫu gốc: ${b.ten}` : b.kho ? `Kho: ${b.ten}` : b.ten);
export const dsTab = (suaNay = daSua()): TabMo[] => thuTu.map((id) => { const b = cat.get(id); return { id, ten: tenBan(b ?? bv), sua: b ? b.sua : suaNay, dang: id === dangO }; });
export const coSua = () => dsTab().some((t) => t.sua);

// Việc đang chờ (lưu, tải font) phải ghi vào đúng bản vẽ đã bấm, nên trong lúc đó không cho đổi tab.
let ban = 0;
export async function giuBan<T>(f: () => Promise<T>): Promise<T> { ban++; try { return await f(); } finally { ban--; } }
/** Chốt thao tác đang dở rồi mới xem có việc nào còn chờ không. */
const dangBan = () => { noiMan.roi(); if (ban) bao('Đang làm dở một việc, chờ xong rồi đổi tab.'); return ban > 0; };
async function hetBan() { if (ban) bao('Đang lưu, chờ một chút…'); while (ban) await new Promise((r) => setTimeout(r, 40)); }

export function chuyenTab(id: string): boolean {
  if (id === dangO) return true;
  if (!cat.has(id) || dangBan()) return false;
  catDi();
  nap(cat.get(id)!);
  lam();
  return true;
}
const TRONG = (ten: string): Ban => { const hinh: Hinh[] = [], giong: Giong = { d: [], n: [] }; return { id: crypto.randomUUID(), hinh, giong, anh: [], anhCo: undefined, chon: new Set(), ten, tep: undefined, goc: null, luc: '', demo: undefined, tuMau: undefined, don: undefined, kho: undefined, tuKho: undefined, truoc: [], sau: [], moc: { hinh, giong }, doDang: null, sua: false, nhin: null }; };
const tenTrong = () => { const co = new Set(thuTu.map((id) => (cat.get(id) ?? bv).ten)); let i = 1, t = 'Chưa đặt tên'; while (co.has(t)) t = `Chưa đặt tên ${++i}`; return t; };
const dayTab = () => { if (thuTu.length < TOI_DA_TAB) return false; bao(`Đang mở ${TOI_DA_TAB} tab rồi. Đóng bớt tab đã xong rồi mở tiếp.`); return true; };
/** Mở thêm một bản trống, đứng ngay sau bản đang mở. */
export function themTab(): boolean {
  if (dangBan() || dayTab()) return false;
  const b = TRONG(tenTrong());
  catDi();
  thuTu.splice(thuTu.indexOf(dangO) + 1, 0, b.id);
  nap(b);
  lam();
  return true;
}
export async function dongTab(id = dangO): Promise<boolean> {
  if (dangBan()) return false;
  const b = cua1(id);
  if (!b) return false;
  if (b.sua) {
    if (!chuyenTab(id)) return false;
    const c = await hoi('Lưu bản đang vẽ?', `"${bv.ten}" có thay đổi chưa lưu. Nếu bấm Không lưu thì trong 7 ngày vẫn lấy lại được ở máy này: bấm Mở, rồi "Bản tự lưu".`, ['Lưu', 'Không lưu', 'Ở lại']);
    if (c === 0 ? !(await luu()) : c !== 1) return false;
    if (c === 1) await ghiCu(lay(), true).catch(() => {});
  }
  // Vừa lưu xong đã đóng thì ảnh còn chờ cất vào máy: cất xong mới bỏ bản nháp.
  const cuoi = cua1(id)!;
  if (nhaCua(cuoi) && !khacNet(cuoi, cuoi.moc)) await xepGhi(() => ghiNha(cuoi)).catch(() => {});
  if (id === dangO) { clearTimeout(hen); hen = 0; }
  const i = thuTu.indexOf(id);
  thuTu = thuTu.filter((x) => x !== id);
  cat.delete(id);
  xoaNhap(id);
  if (id === dangO) {
    const ke = thuTu[Math.min(i, thuTu.length - 1)], b2 = ke ? cat.get(ke)! : TRONG('Chưa đặt tên');
    if (!ke) thuTu = [b2.id];
    nap(b2);
  }
  nhoThuTu();
  lam();
  return true;
}

// ---- Tự lưu bản nháp vào ổ cứng của máy, mỗi bản vẽ một chỗ
let hen = 0, dauHen = 0, hangGhi: Promise<unknown> = Promise.resolve();
const lucNhap = new Map<string, number | 'loi'>(), lucCu = new Map<string, number>();
/** Lần tự lưu gần nhất của bản đang mở; 'loi' là máy không cho lưu nháp. */
export const nhapLuc = () => lucNhap.get(dangO);
const thanhNhap = (b: Ban, luc = Date.now()): Nhap => ({ luc, ten: b.ten, svg: noiDung(b), anh: b.anh, anhCo: b.anhCo, tep: b.tep, goc: b.goc, demo: b.demo, tuMau: b.tuMau, don: b.don, kho: b.kho, tuKho: b.tuKho });
/** Các lần ghi, xóa nháp chạy lần lượt để lần cũ không đè lần mới. */
const xepGhi = <T>(f: () => Promise<T>): Promise<T> => { const p = hangGhi.then(f); hangGhi = p.catch(() => {}); return p; };
const laTrong = (b: Ban) => !b.sua && !b.hinh.length && !b.anh.length && !b.tep && !b.don && !b.demo && !b.kho;
function ghiNhap(b = lay()): Promise<void> {
  const n: Nhap | null = laTrong(b) ? null : { ...thanhNhap(b), daLuu: !b.sua };
  return xepGhi(async () => {
    const k = `nhap:${await maTab}:${b.id}`;
    try {
      if (n) await khoGhiChac(k, n); else await khoXoa(k);
      await ghiNha(b);
      if (b.sua) lucNhap.set(b.id, n!.luc!); else lucNhap.delete(b.id);
    } catch (e) {
      lucNhap.set(b.id, 'loi');
      throw e;
    } finally { noiMan.nhap(); }
    if (!lucCu.has(b.id)) lucCu.set(b.id, Date.now());
    if (b.sua && Date.now() - lucCu.get(b.id)! > 5 * 60_000) await ghiCu(b).catch(() => {});
  });
}
const xoaNhap = (id: string) => void xepGhi(async () => { await khoXoa(`nhap:${await maTab}:${id}`); lucNhap.delete(id); lucCu.delete(id); }).catch(() => {});
const ghiVaBao = () => { hen = 0; ghiNhap().catch(() => bao('Không lưu được bản nháp trong trình duyệt. Nhớ bấm Lưu thường xuyên.')); };
/** Ngừng tay 0,4 giây thì lưu; đang làm liên tục thì cứ 3 giây cũng lưu một lần. */
function luuNhap() {
  const nay = Date.now();
  if (hen) clearTimeout(hen); else dauHen = nay;
  hen = window.setTimeout(ghiVaBao, Math.max(0, Math.min(400, dauHen + 3000 - nay)));
}
/** Lưu nháp ngay, không chờ: lúc đổi tab, ẩn cửa sổ hoặc đóng trình duyệt. */
export function ghiNgay() { if (hen) { clearTimeout(hen); ghiVaBao(); } }

// Các bản tự lưu cũ hơn: giữ 7 ngày, mỗi bản vẽ tối đa 6 mốc, cả máy tối đa 60.
const GIU_NGAY = 7 * 86_400_000;
let daDonAnh = false;
async function ghiCu(b: Ban, bo = false) {
  const luc = Date.now();
  lucCu.set(b.id, luc);
  await khoGhiChac(`cu:${luc}:${b.id}`, { ...thanhNhap(b, luc), ...(bo ? { bo } : {}) } satisfies Nhap);
  await donCu();
}
const khoaCu = async () => ((await khoKhoa()) as string[]).flatMap((k) => { const m = /^cu:(\d+):(.+)$/.exec(k); return m ? [{ k, luc: +m[1], id: m[2] }] : []; }).sort((a, b) => b.luc - a.luc);
export async function donCu() {
  const dem = new Map<string, number>();
  let tong = 0;
  for (const { k, luc, id } of await khoaCu()) {
    const n = (dem.get(id) ?? 0) + 1;
    dem.set(id, n);
    if (Date.now() - luc > GIU_NGAY || n > 6 || ++tong > 60) await khoXoa(k);
  }
  if (!daDonAnh) { daDonAnh = true; await donAnh(); }
}
export interface BanCu { k: string; luc: number; ten: string; bo: boolean; de: boolean }
export async function dsCu(): Promise<BanCu[]> {
  const ra: BanCu[] = [];
  for (const { k, luc } of await khoaCu()) { const n = await khoDoc<Nhap>(k); if (n) ra.push({ k, luc, ten: tenBan(n), bo: !!n.bo, de: !!n.de }); }
  return ra;
}
/** Mở một bản tự lưu cũ. Bản lỡ bỏ thì nối lại với file hoặc đơn cũ; mốc cũ của bản khác thì mở thành bản rời để không lưu đè. */
export async function moCu(k: string): Promise<boolean> {
  const n = await khoDoc<Nhap>(k);
  if (!n) { bao('Bản này không còn trong máy.'); return false; }
  const hinh = docSvg(n.svg), noi = !!n.bo && !(await timTab((b) => (n.don ? cungDon(b.don, n.don) : n.demo ? b.demo?.id === n.demo.id : n.kho ? b.kho?.id === n.kho.id : cungTep(b.tep, n.tep))));
  const gio = new Date(n.luc!).toLocaleTimeString('vi-VN', { hour: '2-digit', minute: '2-digit' }).replace(':', 'h');
  return moBan({ hinh, giong: docGiong(n.svg), anh: n.anh, ...(noi ? { anhCo: n.anhCo } : {}), daLuu: false, tuMau: n.tuMau, tuKho: n.tuKho ?? (noi ? undefined : n.kho), ...(noi ? { ten: n.ten, tep: n.tep, goc: n.goc, demo: n.demo, don: n.don, kho: n.kho } : { ten: `${n.ten} (bản ${gio})`, goc: null }) });
}

function dat(ds: Hinh[]) {
  bv.hinh = ds;
  const co = new Set([...ds, ...bv.anh].map((h) => h.id));
  bv.chon = new Set([...bv.chon].filter((id) => co.has(id)));
  luuNhap();
  lam();
}
/** Các lần sửa liền nhau cùng khóa (gõ chữ) chỉ tính một bước hoàn tác. */
let gopCu = '';
export const ngatGop = () => { gopCu = ''; };
export function sua(ds: Hinh[], giong = bv.giong, gop = '', anh = dichLop(bv.anh, bv.hinh, ds)) {
  const lien = gop !== '' && gop === gopCu;
  gopCu = gop;
  if (!lien) { truoc = [...truoc, { hinh: bv.hinh, giong: bv.giong, anh: bv.anh, chon: chonCu }].slice(-200); sau = []; }
  bv.anh = anh;
  bv.giong = giong;
  dat(ds);
}
/** Ghi lại mọi đối tượng, `ds` lấy từ tatCa(). Chỉ đổi ảnh thì hình giữ nguyên, không tính là bản vẽ chưa lưu. */
export function suaTat(ds: Vat[], gop = '') {
  const { hinh, anh: moi } = tachVat(ds), nhu = <T>(a: T[], b: T[]) => (a.length === b.length && a.every((x, i) => x === b[i]) ? b : a);
  sua(nhu(hinh, bv.hinh), bv.giong, gop, nhu(moi, bv.anh));
  if (ds.some(biMeo)) bao('Ảnh đang nghiêng nên không kéo riêng một cạnh được chính xác. Muốn đúng thì đóng ổ khóa, hoặc xoay thẳng ảnh trước.');
}
function lui(tu: Moc[], sang: Moc[]) {
  const t = tu.pop();
  if (!t) return;
  ngatGop();
  sang.push({ hinh: bv.hinh, giong: bv.giong, anh: bv.anh, chon: new Set(bv.chon) });
  bv.chon = new Set(t.chon);
  bv.giong = t.giong;
  bv.anh = t.anh;
  dat(t.hinh);
}
export const hoanTac = () => lui(truoc, sau);
export const lamLai = () => lui(sau, truoc);

// ---- Sửa hình đang chọn
/** Có hình bị khóa thì báo và dừng. */
export function suaDuoc(ds: Hinh[] = vatChon()): boolean {
  if (!ds.length) return false;
  if (!ds.some((h) => h.khoa)) return true;
  bao('Có đối tượng đang khóa. Bấm Mở khóa rồi làm lại.');
  return false;
}
export const suaChon = (f: (h: Hinh) => Hinh) => { if (suaDuoc()) suaTat(tatCa().map((h) => (bv.chon.has(h.id) ? f(h) : h))); };
/** Chạy một phép tính hình; lỗi thì báo bằng lời, bản vẽ giữ nguyên. */
export function thu<T>(f: () => T): T | undefined { try { return f(); } catch (e) { bao((e as Error).message); return undefined; } }
export const datKhung = (moi: Khung) => {
  const cu = khungCua(vatChon());
  if (cu && suaDuoc()) { const kq = thu(() => coGian(tatCa(), (h) => bv.chon.has(h.id), cu, moi)); if (kq) suaTat(kq); }
};
/** Lật quanh tâm vùng chọn. */
export function quayQuanhTam(a: number, b: number, c: number, d: number) {
  const k = khungCua(vatChon());
  if (!k) return;
  const x = k.x + k.w / 2, y = k.y + k.h / 2, m: MaTran = [a, b, c, d, x - a * x - c * y, y - b * x - d * y];
  suaChon((h) => ({ ...h, dang: doiCho(h.dang, m), quay: h.quay ? 360 - h.quay : undefined }));
}
/** Xoay các hình đang chọn thêm `do_` độ quanh `t`. */
export function xoayThem(do_: number, t: Diem) { const m = mtXoay(do_, t); suaChon((h) => xoayHinh(h, do_, m)); }
export const xoa = () => { if (suaDuoc()) suaTat(tatCa().filter((h) => !bv.chon.has(h.id))); };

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
export const cungNhom = (h: Hinh): Vat[] => (h.nhom ? tatCa().filter((q) => q.nhom === h.nhom) : [h]);
const tenNhomMoi = (goc: string, co: Set<string | undefined>) => { let i = 1; while (co.has(`${goc} ${i}`)) i++; return `${goc} ${i}`; };
const cacNhom = () => new Set(tatCa().map((h) => h.nhom));
export function nhomLai() {
  if (bv.chon.size < 2 || !suaDuoc()) return;
  const ten = tenNhomMoi('Nhóm', cacNhom());
  suaChon((h) => ({ ...h, nhom: ten }));
}
export function boNhom() {
  const ds = vatChon(), g = new Set(ds.map((h) => h.nhom).filter(Boolean));
  if (!g.size && ds.some((h) => h.dang.loai === 'lo')) return tachRoi();
  if (g.size && suaDuoc()) suaTat(tatCa().map((h) => (g.has(h.nhom) ? { ...h, nhom: undefined } : h)));
}
/** Tách dãy lỗ ra từng lỗ, tách hình nhiều đường ra từng đường. */
export function tachRoi() {
  const tach = (h: Hinh) => (h.dang.loai === 'lo' && (!laChi(h) || muiChi(h.dang).tam.length > 1)) || (h.dang.loai === 'duong' && h.dang.duong.length > 1);
  if (dangChon().some((h) => h.dang.loai === 'chu')) return bao(`Bấm Ctrl+Q chuyển chữ thành đường cong trước, rồi tách.`);
  if (!dangChon().some(tach)) return bao('Hình này không tách nhỏ thêm được.');
  if (!suaDuoc()) return;
  const co = bv.chon, moi: string[] = [];
  const ds = bv.hinh.flatMap((h) => {
    if (!co.has(h.id) || !tach(h)) return [h];
    const d = h.dang, ten = laChi(h) ? 'Mũi chỉ' : d.loai === 'lo' ? 'Lỗ' : h.ten;
    const dang: Hinh['dang'][] = d.loai === 'lo' && d.chi !== undefined ? tachMui(d) : d.loai === 'lo' ? tamLo(d).tam.map((c) => ({ loai: 'tron', x: c.x - d.dia / 2, y: c.y - d.dia / 2, w: d.dia, h: d.dia })) : thanhDuong(d).map((p) => ({ loai: 'duong', duong: [p] }));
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
  const moi: Hinh = { ...cuoi, dien: undefined, quay: undefined, dang: { loai: 'duong', duong: ds.flatMap((h) => thanhDuong(h.dang)) } };
  bv.chon = new Set([cuoi.id]);
  sua(bv.hinh.flatMap((h) => (h === cuoi ? [moi] : bo.has(h.id) ? [] : [h])));
}
/** Các khối đang chọn: một nhóm chọn đủ tính là một khối. */
export function khoi(): Hinh[][] {
  const ra: Hinh[][] = [], ds = vatChon(), da = new Set<string>();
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
  if (ks.length < 2) return bao('Chọn từ hai đối tượng hoặc hai nhóm trở lên. Cái chọn sau cùng làm mốc.');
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
  if (ks.length < 3) return bao('Chọn từ ba đối tượng hoặc ba nhóm trở lên. Cái đầu và cái cuối đứng yên, các cái giữa giãn đều.');
  if (!suaDuoc()) return;
  const b = ks.map((k) => khungCua(k)!), { dich, cach } = gianDeu(b, truc, moc), n = truc === 'n';
  if (moc !== 'khe' && Math.abs(cach) < 1e-6) return bao(n ? 'Các đối tượng đang xếp thành cột dọc. Bấm giãn đều hàng dọc.' : 'Các đối tượng đang xếp thành hàng ngang. Bấm giãn đều hàng ngang.');
  const doiCua = new Map(ks.flatMap((k, i) => k.map((h) => [h.id, dich[i]] as const)));
  suaChon((h) => { const v = doiCua.get(h.id)!; return v ? { ...h, dang: doi(h.dang, n ? v : 0, n ? 0 : v) } : h; });
  bao(`Đã giãn đều ${ks.length} đối tượng, ${moc === 'khe' ? 'khe hở' : 'cách nhau'} ${soVn(cach)} mm.`);
}
let bangTam: Vat[] = [];
let lucChep = 0;
export function chep() {
  const ds = tatCa().filter((h) => bv.chon.has(h.id));
  if (!ds.length) return;
  bangTam = ds; lucChep = Date.now();
  khoGhi('bangTam', { luc: lucChep, ds }).catch(() => {}); // để dán được ở tab khác
  navigator.clipboard?.writeText(`DS File: ${ds.length} đối tượng`).catch(() => {}); // đè ảnh chép trước đó, để Ctrl+V dán đúng thứ vừa chép
  bao(`Đã chép ${ds.length} đối tượng`);
}
/** Dán lần chép mới nhất, kể cả chép ở tab khác. */
export async function danBang() {
  const k = await khoDoc<{ luc: number; ds: Vat[] }>('bangTam').catch(() => undefined);
  if (k && k.luc > lucChep) { bangTam = k.ds; lucChep = k.luc; }
  dan();
}
export function dan(ds: Vat[] = bangTam, lech = 5) {
  if (!ds.length) return;
  const id = new Map(ds.map((h) => [h.id, crypto.randomUUID()])), co = cacNhom(), nhom = new Map<string, string>();
  for (const h of ds) if (h.nhom && !nhom.has(h.nhom)) { const t = tenNhomMoi(h.nhom.replace(/ \d+$/, ''), co); co.add(t); nhom.set(h.nhom, t); }
  const moi = ds.map((h): Vat => {
    const d = doiCho(h.dang, [1, 0, 0, 1, lech, lech]);
    return { ...h, id: id.get(h.id)!, khoa: undefined, nhom: h.nhom && nhom.get(h.nhom), dang: d.loai === 'lo' && d.nguon ? { ...d, nguon: id.get(d.nguon) } : d.loai === 'chu' && d.xep.kieu === 'duong' ? { ...d, xep: { ...d.xep, nguon: id.get(d.xep.nguon) ?? '' } } : d };
  });
  bv.chon = new Set(moi.map((h) => h.id));
  suaTat([...tatCa(), ...moi]);
}
export const nhanBan = () => dan(tatCa().filter((h) => bv.chon.has(h.id)));

// ---- Đường cắt chưa khép kín (đường khắc xanh lá được phép hở)
export interface Ho { h: Hinh; p: DuongCon; mm: number }
let nhoHo: { hinh: Hinh[] | null; ds: Ho[] } = { hinh: null, ds: [] };
function hoHet(): Ho[] {
  if (nhoHo.hinh !== bv.hinh) nhoHo = { hinh: bv.hinh, ds: bv.hinh.flatMap((h) => (h.an || khongCat(h) || h.mau === 'xanh' || h.dang.loai !== 'duong' ? [] : h.dang.duong.filter((p) => !p.kin).map((p) => {
    const c = p.doan[p.doan.length - 1].d;
    return { h, p, mm: Math.sqrt((c.x - p.dau.x) ** 2 + (c.y - p.dau.y) ** 2) };
  }))) };
  return nhoHo.ds;
}
/** Khe hở nhỏ thường do vẽ lỡ tay. Hở trên 1 mm là thiết kế (khe nam châm, đường xẻ), không nhắc. */
export const duongHo = () => hoHet().filter((o) => o.mm >= 0.02 && o.mm <= 1);
/** Đường hở đang chọn, hở bao nhiêu cũng nối được. Đoạn thẳng một nét thì không có gì để nối. */
export const hoDangChon = () => hoHet().filter((o) => bv.chon.has(o.h.id) && o.p.doan.length > 1);
export function noiKinHet() {
  const lam = hoDangChon();
  if (!lam.length) return;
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
interface DeMo { anh?: AnhNen[]; anhCo?: string[]; hinh: Hinh[]; ten: string; giong: Giong; goc: string | null; daLuu: boolean; tep?: FileSystemFileHandle; demo?: MauGoc; tuMau?: MauGoc; don?: CuaDon; kho?: CuaKho; tuKho?: CuaKho }
function thay(m: DeMo) {
  Object.assign(bv, { demo: m.demo, tuMau: m.tuMau, don: m.don, kho: m.kho, tuKho: m.tuKho, giong: m.giong, anh: m.anh ?? [], anhCo: m.anhCo, ten: m.ten, tep: m.tep, goc: m.goc, luc: '', chon: new Set() });
  ngatGop();
  truoc = []; sau = []; doDang = null; // Ảnh từ trước chỉ có trong máy này thì để là chưa lưu, bấm Lưu là lên theo file.
  moc = m.daLuu ? { hinh: m.hinh, giong: m.giong, ...(m.anhCo ? { anh: m.anhCo.length ? m.anh ?? [] : [] } : {}) } : null;
  lucCu.delete(dangO);
  dat(m.hinh);
}
/** Mở vào tab mới; bản đang mở còn trống thì dùng luôn tab đó. */
function moTab(m: DeMo): boolean {
  if (!laTrong(lay())) { if (!themTab()) return false; } else noiMan.roi();
  thay(m);
  return true;
}
const cungDon = (a: CuaDon | undefined, b: CuaDon) => a?.ma === b.ma && a.phan === b.phan;
const cungTep = async (a?: FileSystemFileHandle, b?: FileSystemFileHandle) => !!a && !!b && !!a.isSameEntry && a.isSameEntry(b).catch(() => false);
async function timTab(khop: (b: Ban) => boolean | Promise<boolean>): Promise<Ban | undefined> { for (const id of thuTu) { const b = cua1(id); if (b && (await khop(b))) return b; } }
/** Ảnh đi theo file. Bản sao của mẫu demo cũng lấy ảnh của mẫu, nhưng từ đó là ảnh riêng của bản sao. */
async function layAnh(m: DeMo) {
  if (m.anh) return;
  const coNha = !!nhaCua(m), { anh, co } = await docNha(coNha ? m : { demo: m.tuMau });
  Object.assign(m, { anh, anhCo: coNha ? co : undefined });
}
/** `san` là tab đang mở đúng file hoặc đơn này; `cuHon` là nội dung trong tab đó đã cũ hơn bản vừa đọc. */
async function moBan(m: DeMo, san?: Ban, cuHon = false): Promise<boolean> {
  await hetBan();
  if (!san || !thuTu.includes(san.id)) { await layAnh(m); return moTab(m); }
  const ve = () => { if (!chuyenTab(san.id)) return false; bao(`"${tenBan(san)}" đang mở sẵn ở tab này.`); return true; };
  if (!cuHon) return ve();
  if (!cua1(san.id)!.sua) { await layAnh(m); if (!chuyenTab(san.id)) return false; noiMan.roi(); thay(m); return true; }
  const c = await hoi('Bản này đang mở dở', `"${tenBan(san)}" đang mở ở tab khác và có thay đổi chưa lưu, còn bản vừa mở thì mới hơn.`, ['Về tab đang vẽ dở', 'Mở bản mới hơn ở tab riêng', 'Hủy']);
  if (c === 1) await layAnh(m);
  return c === 0 ? ve() : c === 1 && moTab(m);
}
/** Hỏi trước khi bỏ bản đang vẽ dở. */
async function duocBo(): Promise<boolean> {
  if (!daSua()) return true;
  const c = await hoi('Lưu bản đang vẽ?', `"${bv.ten}" có thay đổi chưa lưu. Đăng xuất thì bản nháp trong máy này cũng bị xóa.`, ['Lưu', 'Không lưu', 'Ở lại']);
  return c === 0 ? luu() : c === 1;
}
/** Trước khi đăng xuất: hỏi lần lượt từng tab chưa lưu. */
export async function duocThoat(): Promise<boolean> {
  for (const t of dsTab()) if (t.sua && (!chuyenTab(t.id) || !(await duocBo()))) return false;
  return true;
}
export async function taoMoi() { await hetBan(); return laTrong(lay()) || themTab(); }
export async function moChu(ten: string, chu: string, tep?: FileSystemFileHandle) {
  const hinh = docSvg(chu), san = tep && (await timTab((b) => cungTep(b.tep, tep)));
  return moBan({ hinh, ten: ten.replace(/\.svg$/i, ''), tep, goc: chu, giong: docGiong(chu), daLuu: true }, san, !!san && san.goc !== chu);
}
/** Hình nhập từ file ngoài là bản vẽ mới: không giữ liên kết để không ghi đè file gốc. */
export const moNhapNgoai = (ten: string, hinh: Hinh[], giong: Giong = { d: [], n: [] }, daLuu = false, tuKho?: CuaKho, anh?: AnhNen[]) => moBan({ hinh, ten, goc: null, giong, daLuu, tuKho, ...(anh?.length ? { anh } : {}) });

/** Mở file trong Kho thiết kế. Bấm Lưu là lưu đè; tạo đơn demo thì bản vẽ chuyển sang đơn, file trong kho không đổi. */
export async function moCuaKho(chu: string, k: CuaKho) {
  const san = await timTab((b) => b.kho?.id === k.id);
  return moBan({ hinh: docSvg(chu), ten: k.ten, goc: null, giong: docGiong(chu), daLuu: true, kho: k }, san, !!san && san.kho!.ban !== k.ban);
}
/** Đưa ảnh lên theo file vừa lưu. `moi`: file vừa tạo, chưa thể có ảnh cũ. */
export async function luuAnhTheo(noi: CoNha, ten: string, moi = false): Promise<DaLuuAnh> {
  const { anh, anhCo } = bv, cung = nhaCua(noi) === nhaCua(bv);
  if (cung ? (anhCo && moc?.anh && cungAnh(anh, moc.anh)) || (!anh.length && !anhCo?.length) : moi && !anh.length) return { anh, co: anhCo && cung ? anhCo : [], them: [], nhac: '' };
  return dayAnh(noi, ten, anh, cung ? anhCo ?? [] : null);
}
/** Báo hẳn bằng hộp thoại: dòng nhắc nhỏ dễ bị bỏ sót rồi tưởng ảnh đã lưu. */
export const baoAnhLoi = async (a: DaLuuAnh) => { if (a.loi) await hoi('Đã lưu nét vẽ, chưa lưu được ảnh', a.loi, ['Đã hiểu']); };
function datMocLuu(hinh: Hinh[], giong: Giong, a: DaLuuAnh) {
  moc = { hinh, giong, anh: a.anh };
  bv.anhCo = a.co;
  if (a.them.length) bv.anh = [...bv.anh, ...a.them];
  bv.luc = new Date().toLocaleTimeString('vi-VN', { hour: '2-digit', minute: '2-digit' });
}
/** Vừa ghi vào kho. Bản của đơn hoặc của mẫu demo thì vẫn thuộc chỗ cũ, trong kho chỉ là một bản chép. */
export function daLuuKho(k: CuaKho, hinh: Hinh[], giong: Giong, a: DaLuuAnh) {
  if (bv.don || bv.demo) return;
  Object.assign(bv, { kho: k, ten: k.ten, tuKho: undefined, tuMau: undefined, tep: undefined, goc: null });
  datMocLuu(hinh, giong, a);
  luuNhap();
  lam();
}

/** Mở một mẫu demo: `saoChep` là lấy bản sao để làm việc khác, không thì sửa chính mẫu đó. */
export async function moDemo(ten: string, chu: string, goc: MauGoc, saoChep = false) {
  const san = !saoChep && (await timTab((b) => b.demo?.id === goc.id));
  return moBan({ hinh: docSvg(chu), ten, goc: null, giong: docGiong(chu), daLuu: true, ...(saoChep ? { tuMau: goc } : { demo: goc }) }, san || undefined, !!san && san.demo!.luc < goc.luc);
}
/** Vừa lưu vào thư viện: không nhắc lưu nữa, trừ khi đang sửa một file trên máy. */
export function daLuuDemo(goc: MauGoc, hinh: Hinh[], giong: Giong, a: DaLuuAnh) {
  if (bv.demo) bv.demo = goc; else if (!bv.don) bv.tuMau = goc;
  if (bv.demo) datMocLuu(hinh, giong, a); else if (!bv.tep && !bv.kho && !bv.don) { moc = { hinh, giong }; bv.luc = new Date().toLocaleTimeString('vi-VN', { hour: '2-digit', minute: '2-digit' }); }
  luuNhap();
  lam();
}

/** Mở bản vẽ của một đơn. */
export async function moCuaDon(ten: string, chu: string, don: CuaDon, daLuu = true) {
  const san = await timTab((b) => cungDon(b.don, don));
  return moBan({ hinh: docSvg(chu), ten, goc: null, giong: docGiong(chu), daLuu, don }, san, !!san && san.don!.luc < don.luc);
}
/** Hình khách được thấy trong bản vẽ của đơn. Bản không thuộc đơn nào thì trả null. */
let nhoPhan: { hinh: Hinh[]; don?: CuaDon; ds: Set<string> | null } = { hinh: [], ds: null };
export function hinhDemo(): Set<string> | null {
  const { hinh, don } = bv;
  if (!don) return null;
  if (nhoPhan.hinh !== hinh || nhoPhan.don !== don) nhoPhan = { hinh, don, ds: don.phan ? new Set(don.phan === 'demo' ? hinh.map((h) => h.id) : []) : phanDemo(hinh, don.demo ?? [], don.cat ?? []) };
  return nhoPhan.ds;
}
/** Đơn vừa đổi trên máy chủ: ghi mốc mới vào đúng bản vẽ đã gọi, kể cả khi đã sang tab khác. */
export function datLucDon(id: string, luc: number) {
  const b = id === dangO ? bv : cat.get(id);
  if (!b?.don) return;
  b.don = { ...b.don, luc };
  void ghiNhap(cua1(id)).catch(() => {});
}
/** Vừa lưu vào đơn: không nhắc lưu nữa. */
export function daLuuDon(don: CuaDon, ten: string, hinh: Hinh[], giong: Giong, a: DaLuuAnh) {
  Object.assign(bv, { don, ten, tep: undefined, goc: null, demo: undefined, tuMau: undefined, kho: undefined, tuKho: bv.kho ?? bv.tuKho });
  datMocLuu(hinh, giong, a);
  luuNhap();
  lam();
}

export const luu = (banMoi = false) => giuBan(() => luuBan(banMoi));
async function luuBan(banMoi: boolean): Promise<boolean> {
  if (bv.don && !banMoi) {
    if (dangLuu) return false;
    dangLuu = true;
    try { return await noiDon.luu(); } finally { dangLuu = false; }
  }
  if (!bv.don && bv.kho && !banMoi) {
    if (dangLuu) return false;
    if (!daSua()) { bao('Chưa sửa gì nên không cần lưu.'); return true; }
    const c = noiKho.duocDe(bv.kho) ? 2 : await hoi('Lưu vào đâu?', `"${bv.kho.ten}" là file chung trong kho nên được giữ nguyên.`, ['Lưu vào đơn demo', 'Lưu thành file mới', 'Hủy']);
    if (c < 0 || (c === 2 && !noiKho.duocDe(bv.kho))) return false;
    dangLuu = true;
    try { return await (c === 0 ? noiDon.tao() : c === 1 ? noiKho.moi() : noiKho.luu()); } finally { dangLuu = false; }
  }
  if (!bv.don && !banMoi && (bv.demo || (bv.tuMau && !bv.tep))) {
    if (dangLuu) return false;
    const m = bv.demo ?? bv.tuMau!, c = bv.demo ? 1 : await hoi('Lưu vào đâu?', `Bản này mở ra từ mẫu "${[m.ma, m.ten].filter(Boolean).join(' ')}" trong Thư viện demo. Lưu đè thì từ nay cả xưởng mở mẫu này sẽ thấy bản mới.`, ['Lưu thành file mới', 'Lưu đè mẫu gốc', 'Hủy']);
    if (c === 1) {
      dangLuu = true;
      try { return await noiMau.luu(); } finally { dangLuu = false; }
    }
    if (c !== 0) return false;
  }
  if (dangLuu) return false;
  // Bản mới thì vào Kho thiết kế. Chỉ admin lưu ra máy, và lưu tiếp vào file đã mở từ đó.
  if (!noiKho.duocNas() || (!banMoi && !bv.tep)) {
    dangLuu = true;
    try { return await noiKho.moi(); } finally { dangLuu = false; }
  }
  dangLuu = true;
  const { hinh, giong } = bv, svg = noiDung();
  try {
    if (!ghiThang()) {
      const ten = await hoiTai(bv.ten, 'svg');
      if (!ten) return false;
      taiXuong(ten + '.svg', svg, 'svg');
      noiKho.xuat(`Lưu ra máy: ${ten}.svg`);
      if (bv.don || bv.demo || bv.kho) return true;
      bv.ten = ten;
    } else {
      let tep = banMoi ? undefined : bv.tep;
      let deLen: string | null = null;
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
        if (tep && hienTai !== svg) deLen = hienTai;
      }
      tep ??= await chonLuu(bv.ten + '.svg', 'svg', bv.tep);
      doDang = null;
      // Giữ nội dung cũ của file trong máy này để lấy lại nếu lưu đè nhầm. Không giữ được thì vẫn lưu.
      if (deLen) { const luc = Date.now(), n: Nhap = { luc, ten: bv.ten, svg: deLen, goc: null, de: true }; await xepGhi(async () => { await khoGhiChac(`cu:${luc}:de-${dangO}`, n); await donCu(); }).catch(() => {}); }
      try { await ghi(tep, svg); } catch (e) {
        doDang = await tep.getFile().then((f) => f.text()).catch(() => null);
        throw e;
      }
      noiKho.xuat(`Lưu ra máy: ${tep.name}`);
      if (bv.don || bv.demo || bv.kho) { bao(`Đã lưu một bản ra ${tep.name}. ${bv.don ? 'Bản trong đơn' : bv.demo ? 'Mẫu trong thư viện' : 'File trong kho'} thì bấm Lưu.`); return true; }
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

/** Mở lại các bản vẽ dở của cửa sổ này và của những cửa sổ đã đóng. Trả về số bản chưa lưu đã mở lại. */
export async function moNhap(): Promise<number> {
  const cuaToi = await maTab, giu = new Set((await navigator.locks?.query().catch(() => undefined))?.held?.map((l) => l.name));
  let nho: { ds?: string[]; dang?: string } = {};
  try { nho = JSON.parse(sessionStorage.getItem('ds-tabs') ?? '{}') ?? {}; } catch { /* coi như chưa nhớ */ }
  const ds: { k: string; id: string; cho: number; toi: boolean; n: Nhap }[] = [];
  const cu: string[] = [], choCua = async (tab: string, id: string) => { const i = ((tab && (await khoDoc<string[]>(`nhapthu:${tab}`).catch(() => undefined))) || []).indexOf(id); return i < 0 ? 1e9 : i; };
  for (const k of (await khoKhoa().catch(() => [])) as string[]) {
    const [dau, tab, id] = String(k).split(':'), toi = tab === cuaToi;
    if (dau === 'nhapthu' && !toi && !giu.has('ds-tab-' + tab)) { cu.push(k); continue; }
    if (dau !== 'nhap' || (!toi && tab && giu.has('ds-tab-' + tab))) continue;
    const n = await khoDoc<Nhap>(k).catch(() => undefined);
    if (!n) continue;
    // Bản chỉ mới có ảnh để đo thì chưa lưu ở đâu cả, vẫn phải mở lại.
    if (n.daLuu && !toi && !(n.anh?.length && !n.don && !n.kho && !n.demo && !n.tep)) await khoXoa(k).catch(() => {}); else ds.push({ k, id: (toi && id) || crypto.randomUUID(), cho: await choCua(tab, id), toi, n });
  }
  for (const k of cu) await khoXoa(k).catch(() => {});
  ds.sort((a, b) => Number(b.toi) - Number(a.toi) || a.cho - b.cho || (b.n.luc ?? 0) - (a.n.luc ?? 0));
  const mo: Ban[] = [];
  for (const { k, id, toi, n } of ds) {
    try {
      const hinh = docSvg(n.svg), giong = docGiong(n.svg), sua = !n.daLuu;
      const b: Ban = { ...TRONG(n.ten), id, hinh, giong, anh: n.anh ?? [], anhCo: n.anhCo, tep: n.tep, goc: n.goc, demo: n.demo, tuMau: n.tuMau, don: n.don, kho: n.kho, tuKho: n.tuKho, moc: sua ? null : { hinh, giong, ...(n.anhCo ? { anh: n.anh ?? [] } : {}) }, sua };
      // Quá nhiều bản dở thì bản cũ chuyển sang "Bản tự lưu", không bỏ.
      if (mo.length >= TOI_DA_TAB) { await khoGhiChac(`cu:${n.luc ?? Date.now()}:${id}`, { ...n, luc: n.luc ?? Date.now(), bo: true } satisfies Nhap); await khoXoa(k); continue; }
      mo.push(b);
      if (!toi || k !== `nhap:${cuaToi}:${id}`) { await ghiNhap(b); await khoXoa(k); } else if (sua && n.luc) lucNhap.set(id, n.luc);
    } catch { /* bản nháp không đọc được: để nguyên trong máy, không xóa */ }
  }
  if (!mo.length || !laTrong(lay())) return 0;
  thuTu = mo.map((b) => b.id);
  mo.forEach((b) => cat.set(b.id, b));
  nap(cat.get(nho.dang ?? '') ?? mo[0]);
  lam();
  return mo.filter((b) => b.sua).length;
}

export const tenXuat = () => khongDau(bv.ten).replace(/[\\/:*?"<>|]/g, '-') || 'file-cat';
