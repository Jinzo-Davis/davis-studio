// Thư viện demo: mẫu lưu sẵn theo mã sản phẩm, dùng chung cho cả xưởng.
import { khongDau } from '../../loi/hinh-hoc';
import { ghiSvg } from '../../loi/svg';
import { bv, daLuuDemo, giuBan, moDemo } from './ban-ve';
import { $, bao, hoi, hoiForm, thoat } from './chung';
import { toi } from './dang-nhap';
import { kieuGoc, thanhAnh } from './man-anh';
import * as mc from './may-chu';
import { khoDoc, khoGhi, khoXoa } from './tep';

const tim1 = (s: string) => khongDau(s).toLowerCase().replace(/[^a-z0-9]+/g, '');
const theoMa = (a: mc.Demo, b: mc.Demo) => a.ma.localeCompare(b.ma, 'vi', { numeric: true }) || a.ten.localeCompare(b.ten, 'vi');
const nhoDs = () => khoDoc<mc.Demo[]>('dsDemo').catch(() => undefined);
const nhacQuyen = (s: string) => (toi?.quanTri && /quyền/.test(s) ? 'Thư viện demo chưa mở: chưa dán quy tắc mới vào Firebase (xem docs/DS-FILE-FIREBASE.md).' : s);

/** Nội dung mẫu: dùng bản đã nhớ trong máy nếu chưa ai sửa. */
async function noiDung(m: mc.Demo): Promise<string> {
  const k = `demo:${m.id}`, cu = await khoDoc<{ luc: number; svg: string }>(k).catch(() => undefined);
  if (cu?.luc === m.luc) return cu.svg;
  const svg = await mc.taiDemo(m.id);
  await khoGhi(k, { luc: m.luc, svg }).catch(() => {});
  return svg;
}

export async function manDemo(veLai: () => void) {
  $('#app').innerHTML = `<header class="dau"><strong>DS File</strong><div class="ten"><span>Thư viện demo</span></div><button id="ve">Quay lại bản vẽ</button></header>
<div class="than"><main class="mo-file"><div class="hang"><h1>Thư viện demo</h1><input type="search" id="tim" placeholder="Tìm theo mã hoặc tên" aria-label="Tìm theo mã hoặc tên"></div><p class="canh" id="dloi" hidden></p><div id="nd"><p class="mo">Đang tải…</p></div></main></div>`;
  $('#ve').onclick = veLai;
  const nd = $('#nd'), tim = $<HTMLInputElement>('#tim'), loi = (s: string) => { if (nd.isConnected) { $('#dloi').textContent = s; $('#dloi').hidden = !s; } };
  let ds: mc.Demo[] | null = null, anh: string[] = [], ban = false;
  function ve() {
    if (!ds || !nd.isConnected) return;
    const q = tim.value.trim().split(/\s+/).map(tim1).filter(Boolean), loc = ds.filter((m) => q.every((t) => tim1(m.ma + m.ten).includes(t)));
    anh.forEach(URL.revokeObjectURL);
    anh = loc.map((m) => URL.createObjectURL(new Blob([m.anh])));
    nd.innerHTML = loc.length ? `<div class="luoi-the">${loc.map((m, i) => `<div class="the demo"><button class="mo1" data-mo="${m.id}"><span class="hinh"><img src="${anh[i]}" alt="" loading="lazy"></span><span class="chu"><b>${thoat(m.ma)}</b><span class="mo nho">${thoat(m.ten || 'Không ghi tên')}</span></span></button><div class="viec"><button class="nut" data-sua="${m.id}">Sửa mẫu gốc</button>${toi?.quanLy ? `<button class="nut" data-xoa="${m.id}">Xóa</button>` : ''}</div></div>`).join('')}</div>`
      : `<div class="trong"><p>${q.length ? 'Không có mẫu nào khớp.' : 'Thư viện chưa có mẫu nào. Vẽ xong một mẫu, bấm Demo rồi chọn "Lưu vào thư viện".'}</p></div>`;
    const bam = (s: 'mo' | 'sua' | 'xoa', f: (m: mc.Demo) => Promise<void>) => nd.querySelectorAll<HTMLElement>(`[data-${s}]`).forEach((b) => {
      b.onclick = async () => {
        if (ban) return;
        ban = true;
        try { await f(ds!.find((m) => m.id === b.dataset[s])!); } catch (e) { loi((e as Error).message); } finally { ban = false; }
      };
    });
    bam('mo', async (m) => { if (await moDemo([m.ma, m.ten].filter(Boolean).join(' '), await noiDung(m))) { veLai(); bao('Đây là bản sao. Mẫu trong thư viện không bị thay đổi.'); } });
    bam('sua', async (m) => { if (await moDemo([m.ma, m.ten].filter(Boolean).join(' '), await noiDung(m), { id: m.id, ma: m.ma, ten: m.ten, luc: m.luc })) { veLai(); bao('Đang sửa mẫu gốc. Xong thì bấm Demo, chọn "Lưu vào thư viện".'); } });
    bam('xoa', async (m) => {
      if ((await hoi('Xóa mẫu demo?', `Mẫu ${m.ma} ${m.ten} sẽ mất khỏi thư viện của cả xưởng, không lấy lại được.`, ['Xóa mẫu', 'Giữ lại'])) !== 0) return;
      await mc.xoaDemo(m.id);
      await khoXoa(`demo:${m.id}`).catch(() => {});
      ds = ds!.filter((q2) => q2 !== m);
      await khoGhi('dsDemo', ds).catch(() => {});
      ve();
    });
  }
  tim.oninput = ve;
  tim.focus();
  ds = (await nhoDs())?.sort(theoMa) ?? null;
  ve();
  try {
    const moi = (await mc.dsDemo(ds ?? [])).sort(theoMa);
    const doi = JSON.stringify(moi.map((m) => [m.id, m.luc])) !== JSON.stringify(ds?.map((m) => [m.id, m.luc]));
    ds = moi;
    if (doi || !moi.length) ve();
    await khoGhi('dsDemo', moi).catch(() => {});
  } catch (e) {
    if (!ds) nd.innerHTML = '';
    loi(nhacQuyen((e as Error).message) + (ds ? ' Đang hiện danh sách đã nhớ trong máy này.' : ''));
  }
}

export const luuDemo = () => giuBan(luuDemo1);
async function luuDemo1() {
  const { hinh, giong } = bv, cu = bv.demo;
  if (!hinh.some((h) => !h.an)) return bao('Bản vẽ chưa có hình nào.');
  let ma = cu?.ma ?? '', ten = cu?.ten ?? '', nhac = '';
  const dien = [...new Set(hinh.map((h) => h.dien).filter(Boolean))];
  for (;;) {
    const c = await hoiForm(cu ? 'Lưu mẫu gốc' : 'Lưu vào thư viện demo', `<label class="o">Mã sản phẩm<input type="text" id="dma" maxlength="60" autocomplete="off" value="${thoat(ma)}"></label><label class="o">Tên mẫu, không bắt buộc<input type="text" id="dten" maxlength="100" autocomplete="off" value="${thoat(ten)}"></label>
<p class="mo nho">${dien.length ? `Chỗ điền nhanh: ${thoat(dien.join(', '))}.` : 'Chưa có chỗ điền nhanh. Muốn có: chọn dòng chữ hoặc khung giữ chỗ, đặt nhãn ở ô "Chỗ điền nhanh".'}</p>${nhac ? `<p class="canh" role="alert">${thoat(nhac)}</p>` : ''}`, cu ? ['Cập nhật mẫu gốc', 'Lưu thành mẫu mới', 'Hủy'] : ['Lưu', 'Hủy']);
    if (c < 0 || c === (cu ? 2 : 1)) return;
    ma = $<HTMLInputElement>('#dma').value.trim(); ten = $<HTMLInputElement>('#dten').value.trim();
    if (!ma) { nhac = 'Nhập mã sản phẩm.'; continue; }
    let id = cu && c === 0 ? cu.id : crypto.randomUUID();
    try {
      if (cu && c === 0) {
        const nay = await mc.docDemo(cu.id);
        if (nay?.luc !== cu.luc) {
          const g = await hoi(nay ? 'Mẫu gốc đã bị người khác sửa' : 'Mẫu gốc đã bị xóa', nay ? `${nay.tenSua} vừa sửa mẫu này. Nên lưu thành mẫu mới để không mất phần của ai.` : 'Lưu bản này thành mẫu mới?', nay ? ['Lưu thành mẫu mới', 'Ghi đè', 'Hủy'] : ['Lưu thành mẫu mới', 'Hủy']);
          if (g === 0) id = crypto.randomUUID(); else if (!nay || g !== 1) return;
        }
      } else if ((await mc.dsDemo(await nhoDs())).some((m) => tim1(m.ma + m.ten) === tim1(ma + ten)) && (await hoi('Đã có mẫu này', `Thư viện đã có mẫu ${ma} ${ten}. Vẫn lưu thêm một mẫu nữa?`, ['Lưu thêm', 'Hủy'])) !== 0) return;
      bao('Đang lưu vào thư viện…');
      const anh = new Uint8Array(await (await anhNho(hinh)).arrayBuffer());
      const svg = ghiSvg(hinh, giong);
      await mc.ghiDemo(id, { ma, ten, anh, svg }, toi!);
      const luc = (await mc.docDemo(id))?.luc ?? 0;
      daLuuDemo({ id, ma, ten, luc }, hinh, giong);
      bao(`Đã lưu ${ma} vào thư viện demo.`);
      return;
    } catch (e) { nhac = `Chưa lưu được. ${nhacQuyen((e as Error).message)}`; }
  }
}
export async function anhNho(hinh: typeof bv.hinh, kieu = kieuGoc()): Promise<Blob> {
  for (const [c, q] of [[420, 0.85], [320, 0.7], [220, 0.6]]) { const b = await thanhAnh(hinh, kieu, c, 'image/webp', q); if (b.size <= 60000) return b; }
  throw new Error('Không tạo được ảnh nhỏ cho mẫu này.');
}
