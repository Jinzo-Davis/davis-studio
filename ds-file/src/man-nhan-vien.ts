// Trang Nhân viên: chỉ quản trị thấy.
import { $, bao, hoi, hoiForm, thoat } from './chung';
import { toi } from './dang-nhap';
import * as mc from './may-chu';

const matKhauMoi = () => { const b = 'abcdefghjkmnpqrstuvwxyz23456789'; return [...crypto.getRandomValues(new Uint32Array(10))].map((n) => b[n % b.length]).join(''); };

/** Ô tích quyền: thiết kế và từng kho cắt. */
const oQuyen = (q: mc.Quyen, ten: string) => `<div class="quyen" role="group" aria-label="${thoat(ten)}"><label class="tich"><input type="checkbox" data-q="tk"${q.thietKe ? ' checked' : ''}><span>Thiết kế</span></label>${mc.KHO_IDS.map((k) => `<label class="tich"><input type="checkbox" data-q="${k}"${q.kho.includes(k) ? ' checked' : ''}><span>Kho cắt ${mc.KHO[k]}</span></label>`).join('')}</div>`;
const docQuyen = (e: Element): mc.Quyen => { const co = (k: string) => e.querySelector<HTMLInputElement>(`[data-q=${k}]`)!.checked; return { thietKe: co('tk'), kho: mc.KHO_IDS.filter(co) }; };

export async function manNhanVien(veLai: () => void) {
  $('#app').innerHTML = `<header class="dau"><strong>DS File</strong><div class="ten"><span>Nhân viên</span></div><button id="ve">Quay lại bản vẽ</button></header>
<div class="than"><main class="mo-file"><h1>Tài khoản đang có</h1><div id="nvds"><p class="mo">Đang tải…</p></div></main>
<aside class="cot"><section><h2>Thêm nhân viên</h2><label class="o">Tên<input type="text" id="nten" maxlength="60" autocomplete="off"></label><label class="o">Email<input type="email" id="nem" autocomplete="off"></label>
<label class="o">Quyền<select id="nvai"><option value="nv">Nhân viên</option><option value="ad">Admin</option></select></label><div class="o" id="nquyen">Được vào${oQuyen({ thietKe: true, kho: [] }, 'Quyền của nhân viên mới')}</div>
<label class="o">Mật khẩu tạm<input type="text" id="nmk" autocomplete="off" value="${matKhauMoi()}"></label><label class="o" id="oma" hidden>Mã tài khoản<input type="text" id="nma" autocomplete="off"></label><p class="canh" id="nloi" role="alert" hidden></p><button class="nut chinh" id="nthem">Tạo tài khoản</button>
<p class="mo nho">Email chỉ là tên đăng nhập, không cần có thật. Đặt dạng ten@nhanvien.davis.vn thì không ai lấy lại mật khẩu qua thư được, chỉ chủ xưởng tạo mới. Gửi email và mật khẩu tạm cho nhân viên. Họ tự đổi bằng "Đổi mật khẩu" trong app.</p></section></aside></div>`;
  $('#ve').onclick = veLai;
  $<HTMLSelectElement>('#nvai').onchange = (e) => { $('#nquyen').hidden = (e.target as HTMLSelectElement).value === 'ad'; };
  const loi = (s: string) => { $('#nloi').textContent = s; $('#nloi').hidden = !s; }, o = (s: string) => $<HTMLInputElement>(s);
  async function tai() {
    const e = $('#nvds');
    try {
      const ds = await mc.dsNhanVien(toi!);
      if (!e.isConnected) return;
      e.innerHTML = ds.length ? `<table class="nv"><thead><tr><th>Tên</th><th>Email</th><th>Quyền</th><th>Được vào</th><th>Trạng thái</th><th></th></tr></thead><tbody>${ds.map((n) => `<tr><td><b>${thoat(n.ten)}</b></td><td>${thoat(n.email)}</td><td>${n.chu ? 'Chủ xưởng' : `<select data-vai="${thoat(n.uid)}" aria-label="Quyền của ${thoat(n.ten)}"><option value="nv">Nhân viên</option><option value="ad"${n.admin ? ' selected' : ''}>Admin</option></select>`}</td><td data-oq="${thoat(n.uid)}">${n.chu || n.admin ? '<span class="mo">Thiết kế và cả 3 kho cắt</span>' : oQuyen(n, `Quyền của ${n.ten}`)}</td><td>${n.mo ? 'Đang dùng' : '<span class="ho">Đã khóa</span>'}</td><td>${n.chu ? '' : `<button class="nut" data-mk="${thoat(n.uid)}">Tạo mật khẩu mới</button> <button class="nut" data-uid="${thoat(n.uid)}">${n.mo ? 'Khóa' : 'Mở lại'}</button>`}</td></tr>`).join('')}</tbody></table><p class="mo nho">Có <b>Thiết kế</b>: vẽ, làm đơn của mình, dùng thư viện demo và font. Có <b>kho cắt</b>: thấy và lấy file của kho đó; thêm Thiết kế thì gửi file vào kho đó được. Thợ cắt chỉ tích kho cắt. Admin thấy hết đơn, chuyển đơn cho người khác, xóa mẫu demo và font. Chỉ chủ xưởng tạo, khóa tài khoản và đổi quyền.</p>` : '<p class="mo">Chưa có nhân viên nào. Tạo tài khoản đầu tiên ở cột bên phải.</p>';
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
      e.querySelectorAll<HTMLElement>('[data-oq]').forEach((o1) => {
        const n = ds.find((q) => q.uid === o1.dataset.oq)!;
        o1.querySelectorAll<HTMLInputElement>('[data-q]').forEach((c) => {
          c.onchange = async () => {
            const q = docQuyen(o1), khoa = (b: boolean) => o1.querySelectorAll<HTMLInputElement>('[data-q]').forEach((x) => { x.disabled = b; });
            khoa(true);
            if (c.dataset.q === 'tk' && !c.checked && (await hoi('Bỏ quyền Thiết kế?', `${n.ten} sẽ không mở được bản vẽ, đơn, thư viện demo và font nữa, chỉ còn thấy kho cắt được tích. Đơn đang giao cho ${n.ten} thì nên chuyển cho người khác trước.`, ['Bỏ quyền', 'Không'])) !== 0) { c.checked = true; return khoa(false); }
            try { await mc.datQuyen(n.uid, q); Object.assign(n, q); bao(`Đã đổi quyền của ${n.ten}. Có hiệu lực khi mở lại app.`); } catch (x) { c.checked = !c.checked; bao((x as Error).message); }
            khoa(false);
          };
        });
      });
      e.querySelectorAll<HTMLButtonElement>('[data-mk]').forEach((b) => {
        b.onclick = async () => {
          const n = ds.find((q) => q.uid === b.dataset.mk)!;
          if ((await hoi('Tạo mật khẩu mới?', `Mật khẩu cũ của ${n.ten} (${n.email}) sẽ không dùng được nữa. Các máy đang đăng nhập tài khoản này cũng phải đăng nhập lại, chậm nhất sau khoảng một giờ.`, ['Tạo mật khẩu mới', 'Không'])) !== 0) return;
          b.disabled = true;
          try {
            const mk = await mc.matKhauMoiCho(n.uid);
            if ((await hoiForm(`Mật khẩu mới của ${thoat(n.ten)}`, `<p>Email: <b>${thoat(n.email)}</b></p><p>Mật khẩu: <b class="mk-moi">${thoat(mk)}</b></p><p class="mo nho">Chỉ hiện một lần này. Gửi riêng cho đúng người đó.</p>`, ['Chép mật khẩu', 'Đóng'])) === 0) { await navigator.clipboard.writeText(mk).then(() => bao('Đã chép mật khẩu.'), () => hoi('Chưa chép được', `Mật khẩu mới: ${mk}`, ['Đóng'])); }
          } catch (x) { bao((x as Error).message); } finally { b.disabled = false; }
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
    const ten = o('#nten').value.trim(), email = o('#nem').value.trim().toLowerCase(), mk = o('#nmk').value, ma = o('#nma').value.trim(), nut = $<HTMLButtonElement>('#nthem'), admin = $<HTMLSelectElement>('#nvai').value === 'ad', q = docQuyen($('#nquyen'));
    loi('');
    if (!ten || !/^\S+@\S+\.\S+$/.test(email)) return loi('Nhập đủ tên và email đúng.');
    if (!admin && !q.thietKe && !q.kho.length) return loi('Tích ít nhất một mục ở phần Được vào.');
    nut.disabled = true;
    try {
      if (ma) await mc.capQuyen(ma, email, ten, admin, q);
      else if ((await mc.themNhanVien(email, ten, mk, admin, q)) === 'da-co') {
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
