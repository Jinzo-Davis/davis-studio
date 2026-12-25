// Bản trước của một mẫu demo hoặc một đơn: xem và khôi phục bản vừa bị lưu đè. Chỉ admin dùng.
import { docGiong, docSvg } from '../../loi/svg';
import { giuBan, moDemo, moNhapNgoai } from './ban-ve';
import { $, bao, gioNgay, hoi, thoat } from './chung';
import { toi } from './dang-nhap';
import { anhNho } from './man-demo';
import { anhCua, moBanVe } from './man-don';
import * as mc from './may-chu';

const PHAN: Record<string, string> = { demo: 'Phần demo', cat: 'Phần cắt' };

export async function manBanCu(cua: { kho: 'dsDemo' | 'dsDon'; id: string }, quayLai: () => void, veLai: () => void) {
  const laDemo = cua.kho === 'dsDemo';
  $('#app').innerHTML = `<header class="dau"><strong>DS File</strong><div class="ten"><span>Bản trước</span></div><button id="ve">Quay lại</button></header>
<div class="than"><main class="mo-file"><div class="hang"><h1 id="td">Bản trước</h1></div><p class="mo">App giữ một bản trước lần sửa gần nhất. Một người lưu nhiều lần trong ngày vẫn tính là một lần sửa.</p><p class="canh" id="dloi" role="alert" hidden></p><div id="nd"><p class="mo">Đang tải…</p></div></main></div>`;
  $('#ve').onclick = quayLai;
  const nd = $('#nd'), loi = (s: string) => { if (nd.isConnected) { $('#dloi').textContent = s; $('#dloi').hidden = !s; } };
  let ban = false, ds: mc.BanTruoc[] = [], anh: string[] = [];
  const lam = async (f: () => Promise<unknown>) => { if (ban) return; ban = true; loi(''); try { await f(); } catch (e) { loi((e as Error).message); } finally { ban = false; } };

  async function xem(b: mc.BanTruoc, ten: string) {
    if (await moNhapNgoai(`${ten} (bản ${gioNgay(b.luc).replace(':', 'h')})`, docSvg(b.svg), docGiong(b.svg), true)) { veLai(); bao('Đây là bản cũ, mở ra để xem. Muốn dùng lại thì vào Bản trước, bấm Khôi phục.'); }
  }
  async function khoiPhuc(b: mc.BanTruoc) {
    const hinh = docSvg(b.svg);
    if ((await hoi('Khôi phục bản này?', `Bản lưu lúc ${gioNgay(b.luc)} của ${b.tenSua} sẽ thành bản đang dùng. Bản đang dùng hiện nay sẽ bị thay.`, ['Khôi phục', 'Hủy'])) !== 0) return;
    let mo: () => Promise<boolean>;
    if (laDemo) {
      const nay = await mc.docDemo(cua.id);
      if (!nay) return loi('Mẫu này đã bị xóa khỏi thư viện.');
      await giuBan(async () => mc.ghiDemo(cua.id, { ma: nay.ma, ten: nay.ten, anh: new Uint8Array(await (await anhNho(hinh)).arrayBuffer()), svg: b.svg }, toi!, true));
      const luc = (await mc.docDemo(cua.id))?.luc ?? 0;
      mo = () => moDemo([nay.ma, nay.ten].filter(Boolean).join(' '), b.svg, { id: nay.id, ma: nay.ma, ten: nay.ten, luc });
    } else {
      const phan = b.phan as mc.PhanDon, nay = await mc.docDon(cua.id);
      if (!nay || nay === 'khac') return loi('Đơn này đã bị xóa hoặc đã chuyển cho người khác.');
      if (phan === 'demo' && (nay.tt === 'dachot' || nay.tt === 'dacat')) return loi('Khách đã chốt demo nên bản demo đang khóa. Chuyển đơn về "Khách cần sửa" rồi khôi phục.');
      if (phan === 'demo' && nay.web?.coSua) return loi('Khách vừa chỉnh demo này trên Studio. Bấm Mở bản vẽ, kiểm tra rồi Lưu, sau đó mới khôi phục.');
      await giuBan(async () => mc.ghiBanVe(cua.id, phan, b.svg, phan === 'demo' ? await anhCua(hinh) : null, toi!, true));
      const sau = await mc.docDon(cua.id);
      mo = async () => !!sau && sau !== 'khac' && moBanVe(sau);
    }
    if (await mo()) veLai(); else quayLai();
    bao(`Đã khôi phục bản lưu lúc ${gioNgay(b.luc)}.`);
  }
  async function tai() {
    let ten = cua.id;
    if (laDemo) { const m = await mc.docDemo(cua.id); if (!m) throw new Error('Mẫu này đã bị xóa khỏi thư viện.'); ten = [m.ma, m.ten].filter(Boolean).join(' '); }
    ds = await mc.dsBanCu(cua.kho, cua.id);
    if (!nd.isConnected) return;
    $('#td').textContent = laDemo ? `Bản trước: ${ten}` : `Bản trước: đơn ${ten}`;
    anh.forEach(URL.revokeObjectURL);
    anh = [];
    nd.innerHTML = ds.length ? `<div class="luoi-the">${ds.map((b, i) => `<div class="the demo"><div class="mo1"><span class="hinh"><img alt="" data-anh="${i}"></span><span class="chu"><b>${laDemo ? '' : `${PHAN[b.phan] ?? ''}, `}${gioNgay(b.luc)}</b><span class="mo nho">${thoat(b.tenSua)} lưu. Bị thay lúc ${gioNgay(b.giu)}, người thay: ${thoat(b.tenDe)}</span></span></div><div class="viec"><button class="nut" data-xem="${i}">Mở xem</button><button class="nut chinh" data-kp="${i}">Khôi phục</button></div></div>`).join('')}</div>`
      : '<div class="trong"><p>Chưa có bản cũ nào. Từ lần lưu đè tới, bản trước sẽ nằm ở đây.</p></div>';
    nd.querySelectorAll<HTMLElement>('[data-xem]').forEach((b) => { b.onclick = () => void lam(() => xem(ds[+b.dataset.xem!], ten)); });
    nd.querySelectorAll<HTMLElement>('[data-kp]').forEach((b) => { b.onclick = () => void lam(() => khoiPhuc(ds[+b.dataset.kp!])); });
    void veAnh(ds); // không chờ: ảnh vẽ xong hay chưa vẫn bấm nút được
  }
  async function veAnh(cua: mc.BanTruoc[]) {
    for (const [i, b] of cua.entries()) {
      const e = nd.querySelector<HTMLImageElement>(`[data-anh="${i}"]`);
      if (!e || cua !== ds) return;
      try { const t = await anhNho(docSvg(b.svg)); if (cua !== ds) return; anh.push((e.src = URL.createObjectURL(t))); } catch { e.replaceWith('Không dựng được ảnh'); }
    }
  }
  await lam(tai).catch(() => {});
  if (nd.isConnected && !$('#dloi').hidden) {
    nd.innerHTML = '';
    if (toi?.quanTri && /quyền/.test($('#dloi').textContent!)) loi('Chưa mở phần giữ bản cũ: chưa dán quy tắc mới vào Firebase (xem docs/DS-FILE-FIREBASE.md).');
  }
}
