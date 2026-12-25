// Màn hình đăng nhập, menu tài khoản, nối kho font của xưởng.
import { $, bao, hoi, hoiForm, thoat } from './chung';
import { datKhoXuong, type FontMeta } from './kho-font';
import { khoXuong } from './man-font';
import { themFontMoi } from './man-them-font';
import * as mc from './may-chu';
import { khoDoc, khoGhi, khoKhoa, khoXoa } from './tep';

export let toi: mc.Nguoi | null = null;
/** Việc cần làm khi chủ xưởng vừa đổi kho cắt của người đang dùng. */
export const doiKho: { f?: () => void } = {};

/** Chờ tới khi có người dùng hợp lệ. Máy đã đăng nhập thì vào ngay, kể cả khi mất mạng; quyền được hỏi lại phía sau. */
export async function vao(): Promise<void> {
  let nhac = '';
  for (;;) {
    const u = await mc.dangNho(), nho = u && (await khoDoc<mc.Nguoi>('nguoi').catch(() => undefined));
    if (u && nho?.uid === u.uid) { toi = { ...nho, ...mc.quyenTu(nho, nho.quanLy) }; void hoiLai(u); break; }
    if (u) {
      try {
        toi = await mc.hoiQuyen(u);
        if (toi) { await khoGhi('nguoi', toi).catch(() => {}); break; }
        nhac = `Tài khoản ${u.email} chưa được cấp quyền hoặc đã bị khóa. Nhờ quản trị mở, gửi kèm mã: ${u.uid}`;
        await mc.dangXuat();
      } catch (e) { nhac = (e as Error).message; }
    }
    await manDangNhap(nhac, u?.email ?? '');
    nhac = '';
  }
  void noiKho();
}
async function hoiLai(u: { uid: string; email: string }) {
  try {
    const n = await mc.hoiQuyen(u);
    if (n) { const doi = n.thietKe !== toi?.thietKe, kho = String(n.kho) !== String(toi?.kho); toi = n; await khoGhi('nguoi', n); if (doi) location.reload(); else if (kho) doiKho.f?.(); return; }
  } catch { return; } // mất mạng: vẫn dùng tiếp
  await khoXoa('nguoi').catch(() => {});
  await mc.dangXuat();
  await hoi('Tài khoản đã bị khóa', 'Bản vẽ đang mở được giữ trong máy này. Liên hệ quản trị để mở lại tài khoản.', ['Đóng']);
  location.reload();
}

function manDangNhap(nhac: string, email: string): Promise<void> {
  $('#app').innerHTML = `<main class="dn"><form id="dn" novalidate><h1>DS File</h1><p class="mo">App vẽ file cắt khắc của xưởng Davis.</p>
<label class="o">Email<input type="email" id="em" autocomplete="username" value="${thoat(email)}"></label><label class="o">Mật khẩu<input type="password" id="mk" autocomplete="current-password"></label>
<p class="canh" id="loi" role="alert"${nhac ? '' : ' hidden'}>${thoat(nhac)}</p><button class="nut chinh" id="vao">Đăng nhập</button><button type="button" class="nut" id="quen">Quên mật khẩu</button><p class="mo nho">Nhân viên quên mật khẩu thì nhờ chủ xưởng tạo mật khẩu mới.</p></form></main>`;
  const loi = (s: string) => { $('#loi').textContent = s; $('#loi').hidden = !s; }, em = $<HTMLInputElement>('#em'), mk = $<HTMLInputElement>('#mk');
  (email ? mk : em).focus();
  $('#quen').onclick = async () => {
    if (!em.value.trim()) { loi('Nhập email trước, rồi bấm Quên mật khẩu.'); return em.focus(); }
    try { await mc.quenMatKhau(em.value.trim()); loi(''); bao('Nếu email này có tài khoản, thư đặt lại mật khẩu sẽ tới trong vài phút. Xem cả mục thư rác.'); } catch (e) { loi((e as Error).message); }
  };
  return new Promise((xong) => {
    $<HTMLFormElement>('#dn').onsubmit = async (e) => {
      e.preventDefault();
      if (!em.value.trim() || !mk.value) return loi('Nhập đủ email và mật khẩu.');
      const nut = $<HTMLButtonElement>('#vao');
      nut.disabled = true;
      try { await mc.dangNhap(em.value.trim(), mk.value); xong(); } catch (x) { loi((x as Error).message); nut.disabled = false; mk.select(); }
    };
  });
}

/** Danh sách font xưởng: hiện ngay bản đã nhớ, rồi cập nhật từ máy chủ. */
async function noiKho() {
  if (!toi!.thietKe) return;
  const nho = await khoDoc<FontMeta[]>('dsFont').catch(() => undefined);
  if (nho) datKhoXuong(nho, mc.taiFont);
  khoXuong.them = () => void themFontMoi(toi!, taiLai);
  if (toi!.quanLy) khoXuong.xoa = async (f) => { await mc.xoaFont(f); await khoXoa(`font:${f.id}`).catch(() => {}); await taiLai(); };
  await taiLai();
}
async function taiLai() {
  try {
    const ds = await mc.dsFont();
    datKhoXuong(ds, mc.taiFont);
    khoXuong.loi = undefined;
    await khoGhi('dsFont', ds).catch(() => {});
  } catch (e) {
    khoXuong.loi = toi?.quanTri && /quyền/.test((e as Error).message) ? 'Kho font của xưởng chưa mở: chưa dán quy tắc mới vào Firebase (xem docs/DS-FILE-FIREBASE.md).' : `Chưa cập nhật được kho font của xưởng. ${(e as Error).message}`;
  }
}

async function doiMatKhau() {
  for (let nhac = ''; ;) {
    if ((await hoiForm('Đổi mật khẩu', `<label class="o">Mật khẩu đang dùng<input type="password" id="mkcu" autocomplete="current-password"></label><label class="o">Mật khẩu mới, ít nhất 8 ký tự<input type="password" id="mkmoi" autocomplete="new-password"></label><label class="o">Nhập lại mật khẩu mới<input type="password" id="mklai" autocomplete="new-password"></label>${nhac ? `<p class="canh" role="alert">${thoat(nhac)}</p>` : ''}`, ['Đổi mật khẩu', 'Hủy'])) !== 0) return;
    const [cu, moi, lai] = ['#mkcu', '#mkmoi', '#mklai'].map((s) => $<HTMLInputElement>(s).value);
    if (moi.length < 8) { nhac = 'Mật khẩu mới phải có ít nhất 8 ký tự.'; continue; }
    if (moi !== lai) { nhac = 'Hai lần nhập mật khẩu mới chưa giống nhau.'; continue; }
    try { await mc.doiMatKhau(cu, moi); return bao('Đã đổi mật khẩu.'); } catch (e) { nhac = (e as Error).message; }
  }
}
export const menuToi = (them = '') => `<details class="menu toi"><summary>${thoat(toi!.ten)}</summary><div><p class="mo nho">${thoat(toi!.email)}</p>${toi!.quanTri ? '<button id="nv">Nhân viên</button>' : ''}${them}<button id="doimk">Đổi mật khẩu</button><button id="thoatra">Đăng xuất</button></div></details>`;
export function ganMenuToi(duocRoi: () => Promise<boolean>, manNhanVien: () => void) {
  const dong = () => { document.querySelector<HTMLDetailsElement>('.toi')!.open = false; };
  $('#nv')?.addEventListener('click', () => { dong(); manNhanVien(); });
  $('#doimk').onclick = () => { dong(); void doiMatKhau(); };
  $('#thoatra').onclick = async () => { dong(); if (!(await duocRoi())) return; await khoXoa('nguoi').catch(() => {}); for (const k of await khoKhoa().catch(() => [])) if (/^(nhap|bangTam|cu:|dsTk|dsTm|tkanh:|chuyen:)/.test(String(k))) await khoXoa(String(k)).catch(() => {}); await mc.dangXuat(); location.reload(); };
}
