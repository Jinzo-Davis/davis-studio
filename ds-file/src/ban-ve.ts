// Bản vẽ đang mở: hình, chọn, nhóm, hoàn tác, lưu, bản nháp.
import { doiCho, khongDau, khungCua, noiKin, thanhDuong, type DuongCon, type Hinh, type Khung, type MaTran } from '../../loi/hinh-hoc';
import type { MauId } from '../../loi/mau';
import { coGian } from '../../loi/song-song';
import { docSvg, ghiSvg } from '../../loi/svg';
import { bao, hoi } from './chung';
import { chonLuu, daHuy, ghi, ghiThang, khoDoc, khoGhi, khoXoa, taiXuong, xinQuyen } from './tep';

interface Nhap { ten: string; svg: string; tep?: FileSystemFileHandle; goc: string | null }

export const bv = {
  hinh: [] as Hinh[],
  /** Theo thứ tự chọn: hình chọn sau cùng là mốc khi căn hàng và là hình bị cắt khi cắt trừ. */
  chon: new Set<string>(),
  mau: 'do' as MauId,
  ten: 'Chưa đặt tên',
  tep: undefined as FileSystemFileHandle | undefined,
  /** Nội dung file lần cuối mở hoặc lưu: để biết người khác có sửa không. */
  goc: null as string | null,
  luc: '',
};
interface Moc { hinh: Hinh[]; chon: Set<string> }
let truoc: Moc[] = [], sau: Moc[] = [], dangLuu = false;
/** Vùng chọn ở lần vẽ màn hình gần nhất, tức là trước thao tác đang làm. */
let chonCu = new Set<string>();
/** Bản vẽ lúc mở hoặc lưu gần nhất; null là chưa từng lưu nội dung này. */
let moc: Hinh[] | null = [];
/** Nội dung dở dang do chính lần ghi lỗi trước để lại, không phải người khác sửa. */
let doDang: string | null = null;
let veMan = () => {};
export const khiDoi = (f: () => void) => { veMan = f; };
export const lam = () => { chonCu = new Set(bv.chon); veMan(); };

export const daSua = () => bv.hinh !== moc && (moc === null || ghiSvg(bv.hinh) !== ghiSvg(moc));
/** Hình đang chọn, theo đúng thứ tự chọn. */
export const dangChon = () => [...bv.chon].map((id) => bv.hinh.find((h) => h.id === id)).filter((h) => h !== undefined);
export const coTruoc = () => truoc.length > 0;
export const coSau = () => sau.length > 0;

let hen = 0;
function luuNhap() {
  clearTimeout(hen);
  hen = window.setTimeout(() => {
    const viec = daSua() ? khoGhi('nhap', { ten: bv.ten, svg: ghiSvg(bv.hinh), tep: bv.tep, goc: bv.goc } satisfies Nhap) : khoXoa('nhap');
    viec.catch(() => bao('Không lưu được bản nháp trong trình duyệt. Nhớ bấm Lưu thường xuyên.'));
  }, 400);
}

function dat(ds: Hinh[]) {
  bv.hinh = ds;
  const co = new Set(ds.map((h) => h.id));
  bv.chon = new Set([...bv.chon].filter((id) => co.has(id)));
  luuNhap();
  lam();
}
export function sua(ds: Hinh[]) {
  truoc = [...truoc, { hinh: bv.hinh, chon: chonCu }].slice(-200);
  sau = [];
  dat(ds);
}
function lui(tu: Moc[], sang: Moc[]) {
  const t = tu.pop();
  if (!t) return;
  sang.push({ hinh: bv.hinh, chon: new Set(bv.chon) });
  bv.chon = new Set(t.chon);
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
export function them(loai: string, dang: Hinh['dang'], mau = bv.mau) {
  const h: Hinh = { id: crypto.randomUUID(), ten: tenMoi(loai), mau, dang };
  bv.chon = new Set([h.id]);
  sua([...bv.hinh, h]);
}
export function doiSangDuong(h: Hinh): Hinh {
  return h.dang.loai === 'cn' || h.dang.loai === 'tron' ? { ...h, dang: { loai: 'duong', duong: thanhDuong(h.dang) } } : h;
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
  const g = new Set(dangChon().map((h) => h.nhom).filter(Boolean));
  if (g.size && suaDuoc()) sua(bv.hinh.map((h) => (g.has(h.nhom) ? { ...h, nhom: undefined } : h)));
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
let bangTam: Hinh[] = [];
export function chep() { bangTam = bv.hinh.filter((h) => bv.chon.has(h.id)); if (bangTam.length) bao(`Đã chép ${bangTam.length} hình`); }
export function dan(ds = bangTam, lech = 5) {
  if (!ds.length) return;
  const id = new Map(ds.map((h) => [h.id, crypto.randomUUID()])), co = cacNhom(), nhom = new Map<string, string>();
  for (const h of ds) if (h.nhom && !nhom.has(h.nhom)) { const t = tenNhomMoi(h.nhom.replace(/ \d+$/, ''), co); co.add(t); nhom.set(h.nhom, t); }
  const moi = ds.map((h): Hinh => {
    const d = doiCho(h.dang, [1, 0, 0, 1, lech, lech]);
    return { ...h, id: id.get(h.id)!, khoa: undefined, nhom: h.nhom && nhom.get(h.nhom), dang: d.loai === 'lo' && d.nguon ? { ...d, nguon: id.get(d.nguon) } : d };
  });
  bv.chon = new Set(moi.map((h) => h.id));
  sua([...bv.hinh, ...moi]);
}
export const nhanBan = () => dan(bv.hinh.filter((h) => bv.chon.has(h.id)));

// ---- Đường cắt chưa khép kín (đường khắc xanh lá được phép hở)
export interface Ho { h: Hinh; p: DuongCon; mm: number }
let nhoHo: { hinh: Hinh[] | null; ds: Ho[] } = { hinh: null, ds: [] };
export function duongHo(): Ho[] {
  if (nhoHo.hinh !== bv.hinh) nhoHo = { hinh: bv.hinh, ds: bv.hinh.flatMap((h) => (h.an || h.mau === 'xanh' || h.dang.loai !== 'duong' ? [] : h.dang.duong.filter((p) => !p.kin).map((p) => {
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

// ---- Mở, lưu
function thay(hinh: Hinh[], ten: string, tep: FileSystemFileHandle | undefined, goc: string | null, mocMoi: Hinh[] | null) {
  Object.assign(bv, { ten, tep, goc, luc: '', chon: new Set() });
  truoc = []; sau = []; doDang = null; moc = mocMoi;
  dat(hinh);
}
/** Hỏi trước khi bỏ bản đang vẽ dở. */
export async function duocBo(): Promise<boolean> {
  if (!daSua()) return true;
  const c = await hoi('Lưu bản đang vẽ?', `"${bv.ten}" có thay đổi chưa lưu.`, ['Lưu', 'Không lưu', 'Ở lại']);
  return c === 0 ? luu() : c === 1;
}
export async function taoMoi() { if (!(await duocBo())) return false; thay([], 'Chưa đặt tên', undefined, null, []); return true; }
export async function moChu(ten: string, chu: string, tep?: FileSystemFileHandle) {
  const hinh = docSvg(chu); // đọc được rồi mới hỏi bỏ bản cũ
  if (!(await duocBo())) return false;
  thay(hinh, ten.replace(/\.svg$/i, ''), tep, chu, hinh);
  return true;
}
/** Hình nhập từ file ngoài là bản vẽ mới: không giữ liên kết để không ghi đè file gốc. */
export async function moNhapNgoai(ten: string, hinh: Hinh[]) {
  if (!(await duocBo())) return false;
  thay(hinh, ten, undefined, null, null);
  return true;
}

export async function luu(banMoi = false): Promise<boolean> {
  if (dangLuu) return false;
  dangLuu = true;
  const hinh = bv.hinh, svg = ghiSvg(hinh);
  try {
    if (!ghiThang()) {
      taiXuong(bv.ten + '.svg', svg, 'svg');
      bao('Trình duyệt này không ghi thẳng vào thư mục được. File đã tải về máy. Nên dùng Chrome hoặc Edge.');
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
      bv.tep = tep;
      bv.ten = tep.name.replace(/\.svg$/i, '');
      bao(`Đã lưu ${tep.name}`);
    }
    bv.goc = svg;
    moc = hinh;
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

export async function moNhap() {
  const n = await khoDoc<Nhap>('nhap').catch(() => undefined);
  if (!n) return;
  try {
    const hinh = docSvg(n.svg);
    const c = await hoi('Mở lại bản đang vẽ dở?', `"${n.ten}" chưa kịp lưu ở lần trước.`, ['Mở lại', 'Bỏ bản này']);
    if (c === 1) await khoXoa('nhap');
    else thay(hinh, n.ten, n.tep, n.goc, null);
  } catch { await khoXoa('nhap'); }
}

export const tenXuat = () => khongDau(bv.ten).replace(/[\\/:*?"<>|]/g, '-') || 'file-cat';
