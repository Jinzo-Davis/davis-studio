import { docSvg } from '../../loi/svg';
import { dsCu, moCu } from './ban-ve';
import { $, anhXem, bao, hoi, hoiForm, thoat } from './chung';
import { daHuy, docTep, khoDoc, khoGhi, laCdr, xinQuyen, type TepMo } from './tep';

interface Noi { veLai(): void; moTep(f?: TepMo): Promise<void>; moi(): Promise<void> }
interface The { ten: string; chu: string; tep: FileSystemFileHandle; luc: number }
const TOI_DA = 200;

/** Danh sách bản tự lưu trong máy này: bản lỡ bấm "Không lưu" và các mốc cũ hơn. */
export async function hoiCu(): Promise<boolean> {
  const ds = await dsCu(), luc = (l: number) => new Date(l).toLocaleString('vi-VN', { hour: '2-digit', minute: '2-digit', day: '2-digit', month: '2-digit' });
  const cho = hoiForm('Bản tự lưu trong máy này', ds.length ? `<ul class="ds cu">${ds.map((b, i) => `<li><button data-cu="${i + 1}"><span>${thoat(b.ten)}</span><em>${b.de ? 'Trước khi lưu đè' : b.bo ? 'Đã đóng, không lưu' : 'Mốc tự lưu'}, ${luc(b.luc)}</em></button></li>`).join('')}</ul><p class="mo nho">Bấm một bản để mở ra tab riêng. App giữ các bản này trong 7 ngày.</p>` : '<p>Chưa có bản nào. App tự giữ một mốc mỗi 5 phút lúc đang vẽ, giữ bản đóng mà không lưu, và bản cũ của file bị lưu đè.</p>', ['Đóng']);
  document.querySelectorAll<HTMLElement>('#hoi [data-cu]').forEach((b) => { b.onclick = () => $<HTMLDialogElement>('#hoi').close(b.dataset.cu); });
  const c = await cho;
  return c > 0 && moCu(ds[c - 1].k);
}

export async function manMo(noi: Noi) {
  let goc: FileSystemDirectoryHandle | undefined, con: FileSystemDirectoryHandle[] = [], dang: FileSystemDirectoryHandle | undefined;
  let the: The[] = [], loi = 0, thua = 0, dangDoc = false, can = false, luot = 0;

  $('#app').innerHTML = `<header class="dau"><strong>DS File</strong><div class="ten"><span>Mở file</span></div><button id="ve">Quay lại bản vẽ</button><button id="cu">Bản tự lưu</button><button id="doikho">Đổi kho .cdr</button><button id="chon1">Chọn một file</button><button id="moi" class="chinh">Tạo file mới</button></header>
<div class="than"><nav class="muc" aria-label="Thư mục trên NAS"></nav><main class="mo-file"><div class="hang"><h1 id="td">Mở file</h1><input type="search" id="tim" placeholder="Tìm theo tên file" aria-label="Tìm theo tên file"></div><div id="nd"></div></main></div>`;
  $('#ve').onclick = noi.veLai;
  $('#cu').onclick = async () => { try { if (await hoiCu()) noi.veLai(); } catch (e) { await hoi('Không mở được bản này', (e as Error).message, ['Đóng']); } };
  $('#chon1').onclick = () => void noi.moTep();
  $('#doikho').onclick = async () => (await import('./man-doi-kho')).manDoiKho({ veLai: noi.veLai, moTep: noi.moTep });
  $('#moi').onclick = () => void noi.moi();
  $('#tim').oninput = () => noiDung();
  const conO = () => !!document.querySelector('#nd');

  function noiDung() {
    if (!conO()) return;
    const nd = $('#nd'), q = $<HTMLInputElement>('#tim').value.trim().toLowerCase();
    $('#td').textContent = dang?.name ?? 'Mở file';
    $('.muc').innerHTML = goc && !can ? `<h2>Thư mục trên NAS</h2><ul class="ds">${[goc, ...con].map((d, i) => `<li><button data-i="${i}" aria-pressed="${d === dang}">${thoat(d.name.replace(/\\/g, "") || "Ổ gốc")}</button></li>`).join('')}</ul><br><button class="nut" id="doi">Đổi thư mục</button>` : '';
    document.querySelectorAll<HTMLElement>('.muc [data-i]').forEach((b) => { b.onclick = () => void doc([goc!, ...con][+b.dataset.i!]); });
    $('#doi')?.addEventListener('click', chonGoc);
    if (!window.showDirectoryPicker) {
      nd.innerHTML = '<div class="trong"><p>Trình duyệt này không mở được cả thư mục. Bấm "Chọn một file" ở trên, hoặc dùng Chrome/Edge trên máy tính.</p></div>';
    } else if (!goc || can) {
      nd.innerHTML = `<div class="trong"><p>${can ? `Chrome cần anh chị cho phép lại để đọc thư mục "${thoat(goc!.name)}".` : 'Chọn thư mục file cắt một lần: ổ RaiDrive hoặc thư mục Synology Drive trên máy này.'}</p><button class="nut chinh" id="cg">${can ? 'Cho phép đọc thư mục' : 'Chọn thư mục trên NAS'}</button>${can ? '<button class="nut" id="doi2">Chọn thư mục khác</button>' : ''}</div>`;
      $('#cg').onclick = () => void (can ? quyen() : chonGoc());
      $('#doi2')?.addEventListener('click', chonGoc);
    } else if (dangDoc) nd.innerHTML = '<p class="mo">Đang đọc thư mục…</p>';
    else {
      const ds = the.filter((t) => t.ten.toLowerCase().includes(q));
      nd.innerHTML = (ds.length ? `<div class="luoi-the">${ds.map((t) => {
        const duoi = t.ten.slice(-3).toLowerCase();
        let anh = `<span class="mo nho">File .${duoi} của ${duoi === 'cdr' ? 'CorelDRAW' : 'phần mềm khác'}, bấm để nhập</span>`;
        if (duoi !== 'cdr') try { anh = anhXem(docSvg(t.chu), t.ten); } catch { /* giữ dòng chữ ở trên */ }
        return `<button class="the" data-t="${the.indexOf(t)}"><div class="hinh">${anh}</div><div class="chu"><b>${thoat(t.ten.replace(/\.(svg|dxf|cdr)$/i, ''))}</b><span class="mo nho">.${duoi}, sửa ${new Date(t.luc).toLocaleDateString('vi-VN')}</span></div></button>`;
      }).join('')}</div>` : `<p class="mo">${q ? 'Không có file nào khớp tên này.' : 'Thư mục này chưa có file .svg, .dxf hoặc .cdr nào.'}</p>`)
        + (thua ? `<br><p class="mo">Chỉ hiện ${TOI_DA} file đầu, còn ${thua} file. Vào thư mục con hoặc bấm "Chọn một file".</p>` : '')
        + (loi ? `<br><p class="mo">${loi} file không đọc được.</p>` : '');
      nd.querySelectorAll<HTMLElement>('[data-t]').forEach((b) => { b.onclick = () => { const t = the[+b.dataset.t!]; void moThe(t); }; });
    }
  }
  // Đọc lại ngay lúc mở: có thể người khác vừa lưu sau khi danh sách hiện ra.
  async function moThe(t: The) {
    try { await noi.moTep(await docTep(await t.tep.getFile(), t.tep)); } catch (e) { await hoi('Không mở được file', (e as Error).message, ['Đóng']); }
  }
  async function doc(d: FileSystemDirectoryHandle) {
    const l = ++luot;
    dang = d; dangDoc = true; the = []; loi = thua = 0;
    noiDung();
    try {
      const tep: FileSystemFileHandle[] = [], muc: FileSystemDirectoryHandle[] = [];
      for await (const h of d.values()) {
        if (h.name.startsWith('.') || h.name.startsWith('@') || h.name.startsWith('#')) continue; // thư mục hệ thống của Synology
        if (h.kind === 'directory') muc.push(h as FileSystemDirectoryHandle);
        else if (/\.(svg|dxf|cdr)$/i.test(h.name)) tep.push(h as FileSystemFileHandle);
      }
      const ten = (a: FileSystemHandle, b: FileSystemHandle) => a.name.localeCompare(b.name, 'vi', { numeric: true });
      tep.sort(ten);
      const kq = await Promise.allSettled(tep.slice(0, TOI_DA).map(async (h) => { const f = await h.getFile(); return { ten: h.name, tep: h, luc: f.lastModified, chu: laCdr(h.name) ? '' : await f.text() }; }));
      if (l !== luot) return;
      if (d === goc) con = muc.sort(ten);
      the = kq.flatMap((k) => (k.status === 'fulfilled' ? [k.value] : [])).sort((a, b) => b.luc - a.luc);
      loi = kq.length - the.length;
      thua = Math.max(0, tep.length - TOI_DA);
    } catch (e) {
      if (l !== luot) return;
      bao(`Không đọc được thư mục: ${(e as Error).message}`);
    }
    dangDoc = false;
    noiDung();
  }
  async function chonGoc() {
    try {
      goc = await window.showDirectoryPicker!({ id: 'nas', mode: 'read' });
      can = false; con = [];
      await khoGhi('thuMuc', goc).catch(() => {});
      await doc(goc);
    } catch (e) { if (!daHuy(e)) bao(`Không mở được thư mục: ${(e as Error).message}`); }
  }
  async function quyen() { if (await xinQuyen(goc!, 'read')) { can = false; await doc(goc!); } }

  noiDung();
  goc = await khoDoc<FileSystemDirectoryHandle>('thuMuc').catch(() => undefined);
  if (goc && goc.queryPermission && (await goc.queryPermission({ mode: 'read' })) !== 'granted') can = true;
  if (goc && !can) await doc(goc); else noiDung();
}
