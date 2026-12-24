import { doiKhung, khungCua, type Hinh, type Khung } from '../../loi/hinh-hoc';
import { MAU, MAU_IDS, type MauId } from '../../loi/mau';
import { bv, coSau, coTruoc, dangChon, daSua, hoanTac, khiDoi, lam, lamLai, luu, moChu, moNhap, sua, suaChon, taoMoi } from './ban-ve';
import { $, bao, docSo, hoi, soVn, thoat } from './chung';
import { datPhimCach, ganKhung, phong, ve, veKhung, vuaKhung, type CongCu } from './khung-ve';
import { manMo } from './man-mo';
import { manXuat } from './man-xuat';
import { chonMo, daHuy } from './tep';

const app = $('#app');
const CONG_CU: [CongCu, string, string][] = [
  ['chon', 'Chọn và di chuyển (V)', 'M5 3l14 8-6 2-3 6z'],
  ['cn', 'Chữ nhật bo góc (F6)', 'M8 5h8a4 4 0 0 1 4 4v6a4 4 0 0 1-4 4H8a4 4 0 0 1-4-4V9a4 4 0 0 1 4-4z'],
  ['tron', 'Hình tròn (F7)', 'M12 4a8 8 0 1 0 0 16 8 8 0 0 0 0-16z'],
];
let oVe = false;

function manVe() {
  oVe = true;
  app.innerHTML = `<header class="dau"><strong>DS File</strong><div class="ten"><span id="ten"></span><span id="tt" class="nho"></span></div>
<button id="ht">Hoàn tác</button><button id="ll">Làm lại</button><button id="mo">Mở</button><button id="luu">Lưu</button><button id="lm">Lưu bản mới</button><button id="xuat" class="chinh">Xuất cho RDWorks</button></header>
<div class="thanh"><span class="mo">Đơn vị mm. Lăn chuột để phóng to, giữ phím cách và kéo để di chuyển trang.</span>
<button class="nut" id="nho" aria-label="Thu nhỏ">−</button><button class="nut" id="to" aria-label="Phóng to">+</button><button class="nut" id="vua">Vừa màn hình</button><button class="nut" id="luoi">Lưới 10 mm</button></div>
<div class="than"><nav class="congcu" aria-label="Công cụ vẽ">${CONG_CU.map(([id, ten, d]) => `<button data-cc="${id}" title="${ten}" aria-label="${ten}"><svg viewBox="0 0 24 24" aria-hidden="true"><path d="${d}"/></svg></button>`).join('')}</nav>
<main id="khung"></main><aside class="cot" aria-label="Thuộc tính"></aside></div>`;
  $('#ht').onclick = hoanTac;
  $('#ll').onclick = lamLai;
  $('#mo').onclick = () => { oVe = false; void manMo({ veLai: manVe, moTep, moi }); };
  $('#luu').onclick = () => void luu();
  $('#lm').onclick = () => void luu(true);
  $('#xuat').onclick = () => { if (!bv.hinh.length) return bao('Bản vẽ chưa có hình nào để xuất.'); oVe = false; manXuat(manVe); };
  $('#to').onclick = () => phong(1.25);
  $('#nho').onclick = () => phong(0.8);
  $('#vua').onclick = vuaKhung;
  $('#luoi').onclick = () => { ve.luoi = !ve.luoi; lam(); };
  document.querySelectorAll<HTMLElement>('[data-cc]').forEach((b) => { b.onclick = () => datCongCu(b.dataset.cc as CongCu); });
  ganKhung();
  capNhat();
  vuaKhung();
}
const datCongCu = (c: CongCu) => { ve.congCu = c; lam(); };

function capNhat() {
  document.title = `${daSua() ? '• ' : ''}${bv.ten} - DS File`;
  if (!oVe) return;
  $('#ten').textContent = bv.ten;
  $('#tt').textContent = daSua() ? 'Chưa lưu' : bv.luc ? `Đã lưu ${bv.luc}` : bv.goc === null ? 'Bản vẽ mới' : 'Chưa sửa gì';
  $<HTMLButtonElement>('#ht').disabled = !coTruoc();
  $<HTMLButtonElement>('#ll').disabled = !coSau();
  $('#luoi').setAttribute('aria-pressed', String(ve.luoi));
  document.querySelectorAll<HTMLElement>('[data-cc]').forEach((b) => b.setAttribute('aria-pressed', String(b.dataset.cc === ve.congCu)));
  cotPhai();
  veKhung();
}

// Chỉ dựng lại cột khi đổi hình/chọn/màu; đổi số thì sửa tại chỗ để không mất ô đang gõ.
let khoaCot = '';
function cotPhai() {
  const cot = $('.cot'), giu = (document.activeElement as HTMLElement | null)?.dataset?.giu, cuon = cot.scrollTop;
  const ds = dangChon(), b = khungCua(ds), mot = ds.length === 1 ? ds[0] : null;
  const o = (id: string, nhan: string, v: number) => `<label class="o">${nhan}<input type="text" inputmode="decimal" autocomplete="off" data-o="${id}" data-giu="o-${id}" value="${soVn(v)}"></label>`;
  const khoa = JSON.stringify([bv.mau, bv.hinh.map((h) => [h.id, h.ten, h.mau, bv.chon.has(h.id)])]);
  if (khoa === khoaCot && cot.childElementCount) {
    const v: Record<string, number> = { ...b, r: mot?.dang.loai === 'cn' ? mot.dang.r : 0 };
    cot.querySelectorAll<HTMLInputElement>('[data-o]').forEach((i) => { i.value = i.dataset.cu = soVn(v[i.dataset.o!]); i.removeAttribute('aria-invalid'); });
    return;
  }
  khoaCot = khoa;
  cot.innerHTML = `<section><div class="hang"><h2>${mot ? thoat(mot.ten) : ds.length ? `${ds.length} hình` : 'Chưa chọn hình'}</h2>${ds.length ? '<button class="nut" id="xoa" data-giu="xoa">Xóa</button>' : ''}</div>
${b ? `<div class="o4">${o('x', 'X', b.x)}${o('y', 'Y', b.y)}${o('w', 'Rộng', b.w)}${o('h', 'Cao', b.h)}</div>${mot?.dang.loai === 'cn' ? `<div class="o4">${o('r', 'Bo góc', mot.dang.r)}</div>` : ''}` : '<p class="mo">Bấm vào một hình để sửa kích thước, hoặc chọn công cụ bên trái rồi kéo trên trang để vẽ.</p>'}</section>
<section><h2>${ds.length ? 'Màu nét' : 'Màu cho hình vẽ tiếp theo'}</h2><div class="o2">${MAU_IDS.map((m) => `<button class="mau" data-mau="${m}" data-giu="m-${m}" aria-pressed="${ds.length ? ds.every((h) => h.mau === m) : bv.mau === m}"><i class="o-mau" style="background:${MAU[m].hex}"></i><span><b>${MAU[m].ten}</b><span>${MAU[m].dung}</span></span></button>`).join('')}</div></section>
<section><div class="hang"><h2>Đối tượng</h2><span class="mo nho">Giữ Shift để chọn nhiều</span></div>${bv.hinh.length ? `<ul class="ds">${[...bv.hinh].reverse().map((h) => `<li><button data-hinh="${h.id}" data-giu="h-${h.id}" aria-pressed="${bv.chon.has(h.id)}"><i style="background:${MAU[h.mau].hex}"></i>${thoat(h.ten)}</button></li>`).join('')}</ul>` : '<p class="mo">Chưa có hình nào.</p>'}</section>`;
  cot.scrollTop = cuon;
  if (giu) cot.querySelector<HTMLElement>(`[data-giu="${giu}"]`)?.focus();

  $('#xoa')?.addEventListener('click', xoa);
  cot.querySelectorAll<HTMLElement>('[data-mau]').forEach((n) => { n.onclick = () => { bv.mau = n.dataset.mau as MauId; if (bv.chon.size) suaChon((h) => ({ ...h, mau: bv.mau })); else lam(); }; });
  cot.querySelectorAll<HTMLElement>('[data-hinh]').forEach((n) => { n.onclick = (e) => {
    const id = n.dataset.hinh!;
    if (e.shiftKey) { if (!bv.chon.delete(id)) bv.chon.add(id); } else bv.chon = new Set([id]);
    lam();
  }; });
  cot.querySelectorAll<HTMLInputElement>('[data-o]').forEach((i) => {
    i.dataset.cu = i.value;
    i.onfocus = () => i.select();
    i.onkeydown = (e) => { if (e.key === 'Enter') { apDung(i); i.select(); } if (e.key === 'Escape') { i.value = i.dataset.cu!; i.removeAttribute('aria-invalid'); } };
    i.onchange = () => apDung(i);
  });
}

function apDung(i: HTMLInputElement) {
  if (i.value === i.dataset.cu) return i.removeAttribute('aria-invalid');
  const v = docSo(i.value), o = i.dataset.o!, b = khungCua(dangChon());
  const kich = o === 'w' || o === 'h';
  if (!b || !Number.isFinite(v) || Math.abs(v) > 5000 || (kich && v < 0.1) || (o === 'r' && v < 0)) {
    i.setAttribute('aria-invalid', 'true');
    bao(kich ? 'Kích thước phải là số từ 0,1 đến 5000 mm.' : 'Số nhập chưa đúng.');
    return;
  }
  if (o === 'r') return suaChon((h) => (h.dang.loai === 'cn' ? { ...h, dang: { ...h.dang, r: v } } : h));
  const n: Khung = { ...b, [o]: v };
  suaChon((h) => ({ ...h, dang: doiKhung(h.dang, b, n) }));
}

const xoa = () => { if (bv.chon.size) sua(bv.hinh.filter((h) => !bv.chon.has(h.id))); };

async function moTep(ten?: string, chu?: string, tep?: FileSystemFileHandle) {
  try {
    const f = ten !== undefined ? { ten, chu: chu!, tep } : await chonMo();
    if (f && (await moChu(f.ten, f.chu, f.tep))) manVe();
  } catch (e) {
    if (!daHuy(e)) await hoi('Không mở được file', (e as Error).message, ['Đóng']);
  }
}
async function moi() { if (await taoMoi()) manVe(); }

addEventListener('keydown', (e) => {
  if ($<HTMLDialogElement>('#hoi').open) return;
  const lenh = e.ctrlKey || e.metaKey, phim = e.key.toLowerCase();
  if (lenh && phim === 's') { e.preventDefault(); (document.activeElement as HTMLElement | null)?.blur(); void luu(e.shiftKey); return; }
  if (lenh && phim === 'o') { e.preventDefault(); void moTep(); return; }
  if (!oVe || (e.target as Element).matches?.('input')) return;
  const nhich: Record<string, [number, number]> = { arrowleft: [-1, 0], arrowright: [1, 0], arrowup: [0, -1], arrowdown: [0, 1] };
  if (lenh && phim === 'z') (e.shiftKey ? lamLai : hoanTac)();
  else if (lenh && phim === 'y') lamLai();
  else if (lenh && phim === 'a') { bv.chon = new Set(bv.hinh.map((h) => h.id)); lam(); }
  else if (lenh || e.altKey) return;
  else if (phim === 'delete' || phim === 'backspace') xoa();
  else if (phim === 'escape') { bv.chon.clear(); datCongCu('chon'); }
  else if (phim === 'f6') datCongCu('cn');
  else if (phim === 'f7') datCongCu('tron');
  else if (phim === 'f4') vuaKhung();
  else if (phim === 'v') datCongCu('chon');
  else if (phim === ' ' && !(e.target as Element).matches?.('button')) datPhimCach(true);
  else if (nhich[phim]) {
    const [x, y] = nhich[phim], s = e.shiftKey ? 1 : 0.1;
    suaChon((h: Hinh) => ({ ...h, dang: { ...h.dang, x: h.dang.x + x * s, y: h.dang.y + y * s } }));
  } else return;
  e.preventDefault();
});
addEventListener('keyup', (e) => { if (e.key === ' ' && oVe) datPhimCach(false); });
addEventListener('blur', () => { if (oVe) datPhimCach(false); });
addEventListener('beforeunload', (e) => { if (daSua()) e.preventDefault(); });

khiDoi(capNhat);
manVe();
await moNhap();
vuaKhung();
