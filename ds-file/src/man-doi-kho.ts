// Đổi cả thư mục .cdr sang .svg. Không sửa file gốc, không ghi đè file đã có.
import { chuanMau } from '../../loi/mau';
import { doanMau, thanhHinh } from '../../loi/nhap';
import { ghiSvg } from '../../loi/svg';
import { $, bao, thoat } from './chung';
import { docCdr, timFontCdr } from './doc-cdr';
import { daHuy, ghi, taiXuong, xinQuyen, type TepMo } from './tep';

type Loai = 'tot' | 'xem' | 'co' | 'loi';
interface Dong { ten: string; loai: Loai; chu: string; ra?: FileSystemFileHandle }
const TEN: Record<Loai, string> = { loi: 'Không đổi được', xem: 'Cần xem lại', tot: 'Đổi tốt', co: 'Đã có sẵn, bỏ qua' };

interface Nguon { duong: string[]; tep: FileSystemFileHandle }
async function gom(d: FileSystemDirectoryHandle, duong: string[], ra: Nguon[], loi: Dong[], dung: () => boolean): Promise<void> {
  const con: FileSystemDirectoryHandle[] = [];
  try {
    for await (const h of d.values()) {
      if (dung()) return;
      if (/^[.@#]/.test(h.name)) continue; // thư mục hệ thống của Synology
      if (h.kind === 'directory') con.push(h as FileSystemDirectoryHandle);
      else if (/\.cdr$/i.test(h.name) && !/^backup_of_/i.test(h.name)) ra.push({ duong, tep: h as FileSystemFileHandle });
    }
  } catch (e) { loi.push({ ten: [...duong, ''].join('/') || d.name, loai: 'loi', chu: `Không đọc được thư mục: ${(e as Error).message}` }); }
  for (const c of con) await gom(c, [...duong, c.name], ra, loi, dung);
}
const coTep = async (d: FileSystemDirectoryHandle, ten: string) => {
  try { return (await (await d.getFileHandle(ten)).getFile()).size > 0; } catch (e) { if (e instanceof DOMException && e.name === 'TypeMismatchError') return true; if (e instanceof DOMException && e.name === 'NotFoundError') return false; throw e; }
};
/** Thư mục lưu cho một file, chưa có thì tạo (khi `tao`). */
async function thuMuc(goc: FileSystemDirectoryHandle, duong: string[], tao: boolean): Promise<FileSystemDirectoryHandle | null> {
  let d = goc;
  for (const t of duong) try { d = await d.getDirectoryHandle(t, { create: tao }); } catch (e) { if (!tao && e instanceof DOMException && e.name === 'NotFoundError') return null; throw e; }
  return d;
}

async function doiMot(n: Nguon, dich: FileSystemDirectoryHandle): Promise<Dong> {
  const ten = n.tep.name.replace(/\.cdr$/i, ''), hien = [...n.duong, n.tep.name].join('/');
  const cu = await thuMuc(dich, n.duong, false);
  if (cu && (await coTep(cu, `${ten}.svg`))) return { ten: hien, loai: 'co', chu: '', ra: await cu.getFileHandle(`${ten}.svg`) };
  const { nhapTrang, trangCoHinh } = await import('../../loi/nhap-cdr');
  const kq = await docCdr(await (await n.tep.getFile()).arrayBuffer()), nho = new Set<string>(), ban: { duoi: string; svg: string }[] = [];
  for (const { t, so } of trangCoHinh(kq)) {
    const q = await nhapTrang(t, timFontCdr), hinh = thanhHinh(q, 1, (m) => doanMau(m) ?? (m.startsWith('#') ? chuanMau(m) : null));
    const an = q.hinh.filter((h) => h.mau === 'không màu').length, la = new Set(q.hinh.map((h) => h.mau).filter((m) => m.startsWith('#') && !doanMau(m))).size;
    if (an) nho.add(`${an} hình không màu bị bỏ`);
    if (la) nho.add(`${la} màu ngoài quy ước`);
    if (q.chu) nho.add(`${q.chu} chữ dựng lại`);
    if (q.thieuFont.length) nho.add(`thiếu font ${q.thieuFont.join(', ')}`);
    for (const [t, s] of Object.entries(q.bo)) nho.add(`bỏ ${s} ${t}`);
    if (hinh.length) ban.push({ duoi: ban.length ? ` (trang ${so})` : '', svg: ghiSvg(hinh) });
  }
  if (!ban.length) throw new Error(`Không có đường nét nào đọc được${nho.size ? ` (${[...nho].join(', ')})` : ''}.`);
  if (ban.length > 1) nho.add(`${ban.length} trang, mỗi trang một file`);
  const d = (await thuMuc(dich, n.duong, true))!;
  let ra: FileSystemFileHandle | undefined;
  // Trang đầu ghi sau cùng: có file chính nghĩa là file này đã đổi trọn vẹn.
  for (const b of [...ban].reverse()) {
    const t = `${ten}${b.duoi}.svg`;
    if (await coTep(d, t)) { nho.add(`giữ nguyên ${t} đã có`); continue; }
    ra = await d.getFileHandle(t, { create: true });
    try { await ghi(ra, b.svg); } catch (e) { await d.removeEntry(t).catch(() => {}); throw e; }
  }
  return { ten: hien, loai: nho.size ? 'xem' : 'tot', chu: [...nho].join('; '), ra };
}

export function manDoiKho(noi: { veLai(): void; moTep(f: TepMo): Promise<void> }) {
  let nguon: FileSystemDirectoryHandle | undefined, dich: FileSystemDirectoryHandle | undefined, chay = false, dung = false, xong = 0, tong = 0, dang = '';
  let kq: Dong[] = [];
  $('#app').innerHTML = `<header class="dau"><strong>DS File</strong><div class="ten"><span>Đổi kho .cdr</span></div><button id="ve">Quay lại bản vẽ</button></header>
<div class="than"><main class="mo-file doi-kho"><h1>Đổi kho .cdr sang .svg</h1><p>App đọc từng file .cdr rồi lưu thành .svg cùng tên, giữ nguyên các thư mục con. File .cdr gốc giữ nguyên, file .svg đã có thì bỏ qua.</p><div id="nd"></div></main></div>`;
  const con = () => !!document.querySelector('.doi-kho');
  // Đang đổi mà rời trang thì dừng sau file đang làm.
  $('#ve').onclick = () => { dung = true; noi.veLai(); };
  const canDong = (e: BeforeUnloadEvent) => { if (chay) e.preventDefault(); };
  addEventListener('beforeunload', canDong);

  function ve() {
    if (!con()) return;
    if (!window.showDirectoryPicker) { $('#nd').innerHTML = '<div class="trong"><p>Trình duyệt này không ghi được vào thư mục. Dùng Chrome hoặc Edge trên máy tính.</p></div>'; return; }
    const dem = (l: Loai) => kq.filter((d) => d.loai === l).length;
    $('#nd').innerHTML = `<div class="hang-kho"><button class="nut" id="cn"${chay ? ' disabled' : ''}>Chọn thư mục .cdr</button><span>${nguon ? thoat(nguon.name) : '<span class="mo">Chưa chọn</span>'}</span></div>
<div class="hang-kho"><button class="nut" id="cd"${chay ? ' disabled' : ''}>Chọn nơi lưu .svg</button><span>${dich ? thoat(dich.name) : '<span class="mo">Chưa chọn</span>'}</span></div>
<div class="hang-kho">${chay ? `<button class="nut" id="dung"${dung ? ' disabled' : ''}>${dung ? 'Đang dừng…' : 'Dừng'}</button>` : `<button class="nut chinh" id="bat"${nguon && dich ? '' : ' disabled'}>Bắt đầu đổi</button>`}${kq.length && !chay ? '<button class="nut" id="csv">Tải danh sách .csv</button>' : ''}</div>
${chay ? `<progress max="${tong || 1}" value="${xong}"></progress><p role="status">${tong ? `${xong}/${tong} file. ${thoat(dang)}` : 'Đang tìm file .cdr…'}</p>` : ''}
${kq.length ? `<p><b>${(['tot', 'xem', 'loi', 'co'] as Loai[]).map((l) => `${TEN[l]}: ${dem(l)}`).join(' · ')}</b></p>${chay ? '' : (Object.keys(TEN) as Loai[]).filter(dem).map((l) => `<h2>${TEN[l]} (${dem(l)})</h2><ul class="kq-kho">${kq.map((d, i) => ({ d, i })).filter(({ d }) => d.loai === l).slice(0, 500).map(({ d, i }) => `<li>${d.ra ? `<button data-mo="${i}">${thoat(d.ten)}</button>` : `<b>${thoat(d.ten)}</b>`}${d.chu ? `<span class="mo nho">${thoat(d.chu)}</span>` : ''}</li>`).join('')}</ul>${dem(l) > 500 ? '<p class="mo">Chỉ hiện 500 file đầu, danh sách đủ nằm trong file .csv.</p>' : ''}`).join('')}` : ''}`;
    const bam = (id: string, f: () => void) => document.getElementById(id)?.addEventListener('click', f);
    bam('cn', () => void chon('nguon')); bam('cd', () => void chon('dich')); bam('bat', () => void batDau()); bam('dung', () => { dung = true; ve(); });
    bam('csv', () => { const o = (s: string) => `"${(/^[=+\-@]/.test(s) ? "'" + s : s).replace(/"/g, '""')}"`; taiXuong('doi-kho-cdr.csv', '\ufeff' + ['File,Kết quả,Ghi chú', ...kq.map((d) => [d.ten, TEN[d.loai], d.chu].map(o).join(','))].join('\r\n'), 'csv'); });
    document.querySelectorAll<HTMLElement>('[data-mo]').forEach((b) => { b.onclick = async () => { const h = kq[+b.dataset.mo!].ra!; try { await noi.moTep({ ten: h.name, chu: await (await h.getFile()).text(), tep: h }); } catch (e) { bao((e as Error).message); } }; });
  }
  async function chon(k: 'nguon' | 'dich') {
    try {
      const d = await window.showDirectoryPicker!({ id: k === 'nguon' ? 'nas' : 'kho-svg', mode: k === 'nguon' ? 'read' : 'readwrite' });
      if (k === 'nguon') nguon = d; else dich = d;
      kq = []; ve();
    } catch (e) { if (!daHuy(e)) bao(`Không mở được thư mục: ${(e as Error).message}`); }
  }
  async function batDau() {
    if (!(await xinQuyen(dich!, 'readwrite'))) return bao('Chrome chưa được phép ghi vào thư mục này.');
    chay = true; dung = false; xong = tong = 0; kq = []; ve();
    const ds: Nguon[] = [];
    await gom(nguon!, [], ds, kq, () => dung);
    ds.sort((a, b) => [...a.duong, a.tep.name].join('/').localeCompare([...b.duong, b.tep.name].join('/'), 'vi', { numeric: true }));
    tong = ds.length;
    for (const n of ds) {
      if (dung) break;
      dang = [...n.duong, n.tep.name].join('/'); ve();
      try { kq.push(await doiMot(n, dich!)); } catch (e) { kq.push({ ten: dang, loai: 'loi', chu: (e as Error).message }); }
      xong++;
    }
    chay = false;
    removeEventListener('beforeunload', canDong);
    if (!con()) return bao(`Đã dừng đổi kho sau ${xong}/${tong} file. Chạy lại sẽ làm tiếp.`);
    ve();
    bao(!tong ? 'Không thấy file .cdr nào trong thư mục này.' : xong < tong ? `Đã dừng sau ${xong}/${tong} file. Bấm Bắt đầu đổi để làm tiếp.` : `Đã xong ${tong} file.`);
  }
  ve();
}
