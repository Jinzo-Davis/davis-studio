// Bản vẽ đang mở: hình, chọn, hoàn tác, lưu, bản nháp.
import { khongDau, type Hinh } from '../../loi/hinh-hoc';
import type { MauId } from '../../loi/mau';
import { docSvg, ghiSvg } from '../../loi/svg';
import { bao, hoi } from './chung';
import { chonLuu, daHuy, ghi, ghiThang, khoDoc, khoGhi, khoXoa, taiXuong, xinQuyen } from './tep';

interface Nhap { ten: string; svg: string; tep?: FileSystemFileHandle; goc: string | null }

export const bv = {
  hinh: [] as Hinh[],
  chon: new Set<string>(),
  mau: 'do' as MauId,
  ten: 'Chưa đặt tên',
  tep: undefined as FileSystemFileHandle | undefined,
  /** Nội dung file lần cuối mở hoặc lưu: để biết đã sửa chưa và người khác có sửa không. */
  goc: null as string | null,
  luc: '',
};
let truoc: Hinh[][] = [], sau: Hinh[][] = [], dangLuu = false;
/** Nội dung dở dang do chính lần ghi lỗi trước để lại, không phải người khác sửa. */
let doDang: string | null = null;
let veLai = () => {};
export const khiDoi = (f: () => void) => { veLai = f; };
export const lam = () => veLai();

const RONG = ghiSvg([]);
export const daSua = () => ghiSvg(bv.hinh) !== (bv.goc ?? RONG);
export const dangChon = () => bv.hinh.filter((h) => bv.chon.has(h.id));
export const coTruoc = () => truoc.length > 0;
export const coSau = () => sau.length > 0;

let hen = 0;
function luuNhap() {
  clearTimeout(hen);
  hen = window.setTimeout(() => {
    const viec = daSua() ? khoGhi('nhap', { ten: bv.ten, svg: ghiSvg(bv.hinh), tep: bv.tep, goc: bv.goc } satisfies Nhap) : khoXoa('nhap');
    viec.catch(() => bao('Không lưu được bản nháp trong trình duyệt. Anh chị nhớ bấm Lưu thường xuyên.'));
  }, 400);
}

function dat(ds: Hinh[]) {
  bv.hinh = ds;
  bv.chon = new Set([...bv.chon].filter((id) => ds.some((h) => h.id === id)));
  luuNhap();
  veLai();
}
export function sua(ds: Hinh[]) {
  truoc = [...truoc, bv.hinh].slice(-200);
  sau = [];
  dat(ds);
}
export function hoanTac() { const t = truoc.pop(); if (t) { sau.push(bv.hinh); dat(t); } }
export function lamLai() { const t = sau.pop(); if (t) { truoc.push(bv.hinh); dat(t); } }
export const suaChon = (f: (h: Hinh) => Hinh) => { if (bv.chon.size) sua(bv.hinh.map((h) => (bv.chon.has(h.id) ? f(h) : h))); };

export function them(dang: Hinh['dang']) {
  const loai = dang.loai === 'cn' ? 'Chữ nhật' : 'Hình tròn';
  const stt = Math.max(0, ...bv.hinh.map((h) => (h.ten.startsWith(loai + ' ') ? parseInt(h.ten.slice(loai.length + 1)) || 0 : 0))) + 1;
  const h: Hinh = { id: crypto.randomUUID(), ten: `${loai} ${stt}`, mau: bv.mau, dang };
  bv.chon = new Set([h.id]);
  sua([...bv.hinh, h]);
}

function thay(hinh: Hinh[], ten: string, tep: FileSystemFileHandle | undefined, goc: string | null) {
  Object.assign(bv, { ten, tep, goc, luc: '', chon: new Set() });
  truoc = []; sau = []; doDang = null;
  dat(hinh);
}

/** Hỏi trước khi bỏ bản đang vẽ dở. */
export async function duocBo(): Promise<boolean> {
  if (!daSua()) return true;
  const c = await hoi('Lưu bản đang vẽ?', `"${bv.ten}" có thay đổi chưa lưu.`, ['Lưu', 'Không lưu', 'Ở lại']);
  return c === 0 ? luu() : c === 1;
}
export async function taoMoi() { if (!(await duocBo())) return false; thay([], 'Chưa đặt tên', undefined, null); return true; }
export async function moChu(ten: string, chu: string, tep?: FileSystemFileHandle) {
  const hinh = docSvg(chu); // đọc được rồi mới hỏi bỏ bản cũ
  if (!(await duocBo())) return false;
  thay(hinh, ten.replace(/\.svg$/i, ''), tep, chu);
  return true;
}

export async function luu(banMoi = false): Promise<boolean> {
  if (dangLuu) return false;
  dangLuu = true;
  const hinh = bv.hinh, svg = ghiSvg(hinh);
  try {
    if (!ghiThang()) {
      taiXuong(bv.ten + '.svg', svg, 'svg');
      bao('Trình duyệt này không ghi thẳng vào NAS được. File đã tải về máy. Nên dùng Chrome hoặc Edge.');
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
            hienTai === null ? `"${tep.name}" đã bị đổi tên, chuyển chỗ hoặc xóa trên NAS.` : `"${tep.name}" trên NAS khác với bản anh chị mở lúc đầu. Nên lưu thành bản mới để không mất phần của ai.`,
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
    bv.luc = new Date().toLocaleTimeString('vi-VN', { hour: '2-digit', minute: '2-digit' });
    luuNhap();
    veLai();
    return true;
  } catch (e) {
    if (daHuy(e)) return false;
    const c = await hoi('Chưa lưu được vào ổ này', `${(e as Error).message} Bản vẽ vẫn còn nguyên trên màn hình. Tải một bản về máy để giữ an toàn?`, ['Tải bản dự phòng', 'Đóng']);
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
    else thay(hinh, n.ten, n.tep, n.goc);
  } catch { await khoXoa('nhap'); }
}

export const tenXuat = () => khongDau(bv.ten).replace(/[\\/:*?"<>|]/g, '-') || 'file-cat';
