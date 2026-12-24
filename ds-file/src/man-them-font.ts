// Thêm font của xưởng vào kho chung: đọc file, nhận bảng mã, xem thử rồi mới đưa lên.
import { CHU_VIET, type BangMa } from '../../loi/bang-ma';
import { $, bao, hoiForm, thoat } from './chung';
import { moiFont, timFont } from './kho-font';
import { mau } from './man-font';
import { FONT_TOI_DA, maFont, themFont, type Nguoi } from './may-chu';

interface Dong { tep: string; id: string; b: ArrayBuffer; ho: string; dam: boolean; nghieng: boolean; bang: BangMa; duDau: boolean; loi: string; nhac: string }
const BANG: [BangMa, string][] = [['unicode', 'Unicode'], ['vni', 'VNI'], ['tcvn3', 'TCVN3 (.Vn)']];
const THU = 'Nguyễn Hữu Đạt 0987';

export async function themFontMoi(nguoi: Nguoi, xong: () => Promise<void>) {
  const { PhongChu, dungChu } = await import('../../loi/chu');
  const ds: Dong[] = [];
  const cho = hoiForm('Thêm font vào kho chung', `<div class="kho-font"><label class="tha" id="tha">Kéo thả file .ttf, .otf vào đây hoặc bấm để chọn<input type="file" id="tepf" multiple accept=".ttf,.otf"></label>
<p class="mo nho">Xem dòng chữ mẫu: nếu dấu tiếng Việt bị sai thì đổi Bảng mã. Font mua phải có quyền dùng cho nhiều máy.</p><ul class="fds" id="fmoi"></ul><div class="hang" style="justify-content:flex-end"><span id="fkq" class="mo nho" role="status"></span><button type="button" class="nut chinh" id="fdua" disabled>Đưa vào kho</button></div></div>`, ['Đóng']);
  const d = $<HTMLDialogElement>('#hoi'), ul = $('#fmoi'), nut = $<HTMLButtonElement>('#fdua'), kq = $('#fkq');
  let dang = false;
  d.oncancel = (e) => { if (dang) e.preventDefault(); };
  function ve() {
    ul.innerHTML = ds.map((f, i) => {
      let m = '';
      if (!f.loi) try { m = mau(new PhongChu(f.b, { bang: f.bang }), dungChu, THU); } catch (e) { m = `<span class="thieu">${thoat((e as Error).message)}</span>`; }
      return `<li><div class="fchon"><span class="ften">${thoat(f.ho || f.tep)}<small>${f.loi ? `<span class="thieu">${thoat(f.loi)}</span>` : `${f.dam ? 'Đậm ' : ''}${f.nghieng ? 'Nghiêng ' : ''}${thoat(f.nhac)}`}</small></span><span class="fmau">${m}</span></div>${f.loi ? '' : `<select data-bang="${i}" aria-label="Bảng mã của ${thoat(f.ho)}">${BANG.map(([k, t]) => `<option value="${k}"${f.bang === k ? ' selected' : ''}>${t}</option>`).join('')}</select>`}<button type="button" class="nut" data-bo="${i}">Bỏ</button></li>`;
    }).join('');
    ul.querySelectorAll<HTMLSelectElement>('[data-bang]').forEach((s) => { s.onchange = () => { const f = ds[+s.dataset.bang!]; f.bang = s.value as BangMa; f.duDau = new PhongChu(f.b, { bang: f.bang }).duDau(CHU_VIET); ve(); }; });
    ul.querySelectorAll<HTMLElement>('[data-bo]').forEach((b) => { b.onclick = () => { ds.splice(+b.dataset.bo!, 1); ve(); }; });
    const n = ds.filter((f) => !f.loi).length;
    nut.disabled = !n || dang;
    nut.textContent = n ? `Đưa ${n} font vào kho` : 'Đưa vào kho';
  }
  async function doc(tep: Iterable<File>) {
    for (const t of tep) {
      const f: Dong = { tep: t.name, id: '', b: new ArrayBuffer(0), ho: '', dam: false, nghieng: false, bang: 'unicode', duDau: false, loi: '', nhac: '' };
      try {
        if (!/\.(ttf|otf)$/i.test(t.name)) throw new Error('Chỉ nhận file .ttf và .otf.');
        if (t.size > FONT_TOI_DA) throw new Error('File lớn hơn 10 MB.');
        f.b = await t.arrayBuffer();
        f.id = await maFont(f.b);
        const p = new PhongChu(f.b);
        Object.assign(f, { ho: p.ten.slice(0, 100), dam: p.dam, nghieng: p.nghieng, bang: p.bang, duDau: p.duDau(CHU_VIET) });
        if (timFont(f.id)) f.loi = 'Đã có trong kho.';
        else if (ds.some((q) => q.id === f.id)) f.loi = 'Trùng với file ở trên.';
        else if (moiFont().some((q) => q.ho === f.ho && q.dam === f.dam && q.nghieng === f.nghieng)) f.nhac = 'Kho đã có font cùng tên';
        else if (!f.duDau) f.nhac = 'Không đủ dấu tiếng Việt';
      } catch (e) { f.loi = (e as Error).message; }
      ds.push(f);
    }
    if (d.open) ve();
  }
  const tha = $('#tha'), chon = $<HTMLInputElement>('#tepf');
  chon.onchange = async () => { await doc([...(chon.files ?? [])]); chon.value = ''; };
  tha.ondragover = (e) => { e.preventDefault(); tha.classList.add('qua'); };
  tha.ondragleave = () => tha.classList.remove('qua');
  tha.ondrop = (e) => { e.preventDefault(); tha.classList.remove('qua'); void doc([...(e.dataTransfer?.files ?? [])]); };
  nut.onclick = async () => {
    dang = true;
    ve();
    let n = 0;
    for (const f of ds.filter((q) => !q.loi)) {
      kq.textContent = `Đang đưa lên ${f.ho}…`;
      try { await themFont(f.id, f.b, f, nguoi); ds.splice(ds.indexOf(f), 1); n++; } catch (e) { f.loi = (e as Error).message; }
    }
    await xong();
    dang = false;
    kq.textContent = n ? `Đã thêm ${n} font.` : '';
    if (!ds.length) { d.close(); bao(`Đã thêm ${n} font vào kho.`); } else if (d.open) ve();
  };
  await cho;
  d.oncancel = null;
}
