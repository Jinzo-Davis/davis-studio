// Mở/lưu file trên máy và trên NAS (ổ RaiDrive, thư mục Synology Drive) qua Chrome/Edge.
import { $, hoiForm, thoat } from './chung';

declare global {
  interface Window {
    showOpenFilePicker?(o?: object): Promise<FileSystemFileHandle[]>;
    showSaveFilePicker?(o?: object): Promise<FileSystemFileHandle>;
    showDirectoryPicker?(o?: object): Promise<FileSystemDirectoryHandle>;
  }
  interface FileSystemHandle {
    queryPermission?(o: object): Promise<PermissionState>;
    requestPermission?(o: object): Promise<PermissionState>;
  }
}

export type Kieu = 'svg' | 'ai' | 'dxf' | 'csv';
/** File đang mở. `.cdr` không phải dạng chữ nên nằm ở `byte`. */
export interface TepMo { ten: string; chu: string; byte?: ArrayBuffer; tep?: FileSystemFileHandle }
const LOAI: Record<Kieu, [string, string]> = {
  svg: ['File DS File', 'image/svg+xml'],
  ai: ['Illustrator 8', 'application/postscript'],
  dxf: ['DXF', 'application/dxf'],
  csv: ['Danh sách', 'text/csv'],
};
const loc = (k: Kieu) => [{ description: LOAI[k][0], accept: { [LOAI[k][1]]: ['.' + k] } }];

export const ghiThang = () => !!window.showSaveFilePicker;
export const daHuy = (e: unknown) => e instanceof DOMException && e.name === 'AbortError';

export const laCdr = (ten: string) => /\.cdr$/i.test(ten);
export const docTep = async (f: File, tep?: FileSystemFileHandle): Promise<TepMo> => (laCdr(f.name) ? { ten: f.name, chu: '', byte: await f.arrayBuffer(), tep } : { ten: f.name, chu: await f.text(), tep });

export async function chonMo(): Promise<TepMo | null> {
  if (window.showOpenFilePicker) {
    const [tep] = await window.showOpenFilePicker({ types: [{ description: 'Bản vẽ .svg, .dxf, .cdr', accept: { 'image/svg+xml': ['.svg'], 'application/dxf': ['.dxf'], 'application/x-coreldraw': ['.cdr'] } }] });
    return docTep(await tep.getFile(), tep);
  }
  return new Promise((xong) => {
    const i = document.createElement('input');
    i.type = 'file';
    i.accept = '.svg,.dxf,.cdr';
    i.onchange = async () => { const f = i.files?.[0]; xong(f ? await docTep(f) : null); };
    i.oncancel = () => xong(null);
    i.click();
  });
}

export const chonLuu = (ten: string, kieu: Kieu, canh?: FileSystemHandle) =>
  window.showSaveFilePicker!({ suggestedName: ten, types: loc(kieu), ...(canh ? { startIn: canh } : {}) });

export async function xinQuyen(h: FileSystemHandle, mode: 'read' | 'readwrite'): Promise<boolean> {
  if (!h.requestPermission) return true;
  return (await h.queryPermission!({ mode })) === 'granted' || (await h.requestPermission({ mode })) === 'granted';
}

/** Ghi rồi đọc lại so nội dung: ổ mạng có thể báo xong mà file chưa đủ. */
export async function ghi(tep: FileSystemFileHandle, chu: string): Promise<void> {
  if (!(await xinQuyen(tep, 'readwrite'))) throw new Error('Chrome chưa được phép ghi vào file này.');
  const w = await tep.createWritable();
  try {
    await w.write(chu);
  } catch (e) {
    await w.abort().catch(() => {});
    throw e;
  }
  await w.close();
  if ((await (await tep.getFile()).text()) !== chu) throw new Error('Đọc lại file thấy nội dung không khớp.');
}

/** Trình duyệt không cho web chọn thư mục: hỏi tên và nói rõ file sẽ nằm ở đâu. Trả tên, hoặc null nếu hủy. */
export async function hoiTai(ten: string, kieu: Kieu): Promise<string | null> {
  const c = await hoiForm('Tải file về máy', `<label class="o">Tên file (.${kieu})<input type="text" id="tentai" value="${thoat(ten)}"></label><p>File sẽ vào thư mục Tải về.</p><p class="mo">Trình duyệt này không cho trang web chọn thư mục lưu. Muốn chọn chỗ lưu và ghi thẳng vào NAS, mở DS File bằng Chrome hoặc Edge trên máy tính.</p>`, ['Tải về', 'Hủy']);
  if (c !== 0) return null;
  return $<HTMLInputElement>('#tentai').value.trim().replace(/[\\/:*?"<>|]/g, '-').replace(new RegExp(`\\.${kieu}$`, 'i'), '') || ten;
}

export function taiXuong(ten: string, chu: string, kieu: Kieu) {
  const a = document.createElement('a');
  a.href = URL.createObjectURL(new Blob([chu], { type: LOAI[kieu][1] }));
  a.download = ten;
  a.click();
  setTimeout(() => URL.revokeObjectURL(a.href), 60_000);
}

export async function luuAnh(ten: string, anh: Blob): Promise<void> {
  if (!window.showSaveFilePicker) {
    const a = document.createElement('a');
    a.href = URL.createObjectURL(anh);
    a.download = ten;
    a.click();
    setTimeout(() => URL.revokeObjectURL(a.href), 60_000);
    return;
  }
  const w = await (await window.showSaveFilePicker({ suggestedName: ten, types: [{ description: 'Ảnh PNG', accept: { 'image/png': ['.png'] } }] })).createWritable();
  await w.write(anh);
  await w.close();
}

// ---- Kho nhỏ trong trình duyệt: bản nháp và thư mục NAS đã chọn
function kho<T>(mode: IDBTransactionMode, viec: (s: IDBObjectStore) => IDBRequest<T>, ben?: IDBTransactionOptions): Promise<T> {
  return new Promise((xong, loi) => {
    const mo = indexedDB.open('ds-file', 1);
    mo.onupgradeneeded = () => mo.result.createObjectStore('kho');
    mo.onerror = () => loi(mo.error);
    mo.onsuccess = () => {
      const t = mo.result.transaction('kho', mode, ben);
      const r = viec(t.objectStore('kho'));
      t.oncomplete = () => { mo.result.close(); xong(r.result); };
      t.onabort = () => { mo.result.close(); loi(t.error); };
    };
  });
}
export const khoDoc = <T>(k: string) => kho<T | undefined>('readonly', (s) => s.get(k));
export const khoGhi = (k: string, v: unknown) => kho('readwrite', (s) => s.put(v, k));
/** Ghi và chờ xuống hẳn ổ cứng, để sập nguồn ngay sau đó vẫn còn. */
export const khoGhiChac = (k: string, v: unknown) => kho('readwrite', (s) => s.put(v, k), { durability: 'strict' });
export const khoKhoa = () => kho('readonly', (s) => s.getAllKeys());
export const khoXoa = (k: string) => kho('readwrite', (s) => s.delete(k));
