// Trang Nhân viên: chỉ quản trị thấy.
import { $, bao, hoi, thoat } from './chung';
import { toi } from './dang-nhap';
import * as mc from './may-chu';

const matKhauMoi = () => { const b = 'abcdefghjkmnpqrstuvwxyz23456789'; return [...crypto.getRandomValues(new Uint32Array(10))].map((n) => b[n % b.length]).join(''); };

export async function manNhanVien(veLai: () => void) {
  $('#app').innerHTML = `<header class="dau"><strong>DS File</strong><div class="ten"><span>Nhân viên</span></div><button id="ve">Quay lại bản vẽ</button></header>
<div class="than"><main class="mo-file"><h1>Tài khoản đang có</h1><div id="nvds"><p class="mo">Đang tải…</p></div></main>
<aside class="cot"><section><h2>Thêm nhân viên</h2><label class="o">Tên<input type="text" id="nten" maxlength="60" autocomplete="off"></label><label class="o">Email<input type="email" id="nem" autocomplete="off"></label>
<label class="o">Quyền<select id="nvai"><option value="nv">Nhân viên</option><option value="ad">Admin</option></select></label>
<label class="o">Mật khẩu tạm<input type="text" id="nmk" autocomplete="off" value="${matKhauMoi()}"></label><label class="o" id="oma" hidden>Mã tài khoản<input type="text" id="nma" autocomplete="off"></label><p class="canh" id="nloi" role="alert" hidden></p><button class="nut chinh" id="nthem">Tạo tài khoản</button>
<p class="mo nho">Gửi email và mật khẩu tạm cho nhân viên. Họ tự đổi bằng "Đổi mật khẩu" trong app.</p></section></aside></div>`;
  $('#ve').onclick = veLai;
  const loi = (s: string) => { $('#nloi').textContent = s; $('#nloi').hidden = !s; }, o = (s: string) => $<HTMLInputElement>(s);
  async function tai() {
    const e = $('#nvds');
    try {
      const ds = await mc.dsNhanVien(toi!);
      if (!e.isConnected) return;
      e.innerHTML = ds.length ? `<table class="nv"><thead><tr><th>Tên</th><th>Email</th><th>Quyền</th><th>Trạng thái</th><th></th></tr></thead><tbody>${ds.map((n) => `<tr><td><b>${thoat(n.ten)}</b></td><td>${thoat(n.email)}</td><td>${n.chu ? 'Chủ xưởng' : `<select data-vai="${thoat(n.uid)}" aria-label="Quyền của ${thoat(n.ten)}"><option value="nv">Nhân viên</option><option value="ad"${n.admin ? ' selected' : ''}>Admin</option></select>`}</td><td>${n.mo ? 'Đang dùng' : '<span class="ho">Đã khóa</span>'}</td><td>${n.chu ? '' : `<button class="nut" data-uid="${thoat(n.uid)}">${n.mo ? 'Khóa' : 'Mở lại'}</button>`}</td></tr>`).join('')}</tbody></table><p class="mo nho">Nhân viên chỉ thấy đơn của mình. Admin thấy hết đơn, chuyển đơn cho người khác, xóa mẫu demo và font. Chỉ chủ xưởng tạo, khóa tài khoản và đổi quyền.</p>` : '<p class="mo">Chưa có nhân viên nào. Tạo tài khoản đầu tiên ở cột bên phải.</p>';
      e.querySelectorAll<HTMLSelectElement>('[data-vai]').forEach((s) => {
        s.onchange = async () => {
          const n = ds.find((q) => q.uid === s.dataset.vai)!, ad = s.value === 'ad';
          s.disabled = true;
          if (!ad || (await hoi('Cho làm admin?', `${n.ten} sẽ thấy tất cả đơn, tên và số điện thoại khách, chuyển được đơn và xóa được mẫu.`, ['Cho làm admin', 'Không'])) === 0) {
            try { await mc.datVai(n.uid, ad); bao(`${n.ten} giờ là ${ad ? 'admin' : 'nhân viên'}. Có hiệu lực khi mở lại app.`); } catch (x) { bao((x as Error).message); }
          }
          await tai();
        };
      });
      e.querySelectorAll<HTMLButtonElement>('[data-uid]').forEach((b) => {
        b.onclick = async () => {
          const n = ds.find((q) => q.uid === b.dataset.uid)!;
          if (n.mo && (await hoi('Khóa tài khoản?', `${n.ten} sẽ không vào được DS File và kho font nữa. Mở lại lúc nào cũng được.`, ['Khóa', 'Không'])) !== 0) return;
          b.disabled = true;
          try { await mc.moKhoa(n.uid, !n.mo); } catch (x) { bao((x as Error).message); }
          await tai();
        };
      });
    } catch (x) { if (e.isConnected) e.innerHTML = `<p class="canh">${thoat((x as Error).message)} Nếu chưa dán quy tắc mới vào Firebase, làm theo docs/DS-FILE-FIREBASE.md.</p>`; }
  }
  $('#nthem').onclick = async () => {
    const ten = o('#nten').value.trim(), email = o('#nem').value.trim().toLowerCase(), mk = o('#nmk').value, ma = o('#nma').value.trim(), nut = $<HTMLButtonElement>('#nthem'), admin = $<HTMLSelectElement>('#nvai').value === 'ad';
    loi('');
    if (!ten || !/^\S+@\S+\.\S+$/.test(email)) return loi('Nhập đủ tên và email đúng.');
    nut.disabled = true;
    try {
      if (ma) await mc.capQuyen(ma, email, ten, admin);
      else if ((await mc.themNhanVien(email, ten, mk, admin)) === 'da-co') {
        $('#oma').hidden = false;
        return loi('Email này đã có tài khoản. Nhờ người đó đăng nhập DS File một lần, màn hình sẽ hiện mã tài khoản. Dán mã vào ô Mã tài khoản rồi bấm lại.');
      }
      await tai();
      await hoi('Đã tạo tài khoản', ma ? `${ten} dùng mật khẩu cũ của mình để đăng nhập.` : `Gửi cho ${ten}: email ${email}, mật khẩu tạm ${mk}`, ['Xong']);
      for (const s of ['#nten', '#nem', '#nma']) o(s).value = '';
      o('#nmk').value = matKhauMoi();
      $('#oma').hidden = true;
    } catch (x) { loi((x as Error).message); } finally { nut.disabled = false; }
  };
  await tai();
}
