// Thư viện demo: mẫu lưu sẵn theo mã sản phẩm, dùng chung cho cả xưởng.
import { dauMan } from './dau';
import { khongDau } from '../../loi/hinh-hoc';
import { ghiSvg } from '../../loi/svg';
import { baoAnhLoi, bv, daLuuDemo, giuBan, luuAnhTheo, moDemo, noiMau, type MauGoc } from './ban-ve';
import { $, bao, gioNgay, hoi, hoiForm, thoat } from './chung';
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
  $('#app').innerHTML = `${dauMan('Thư viện demo')}
<div class="than"><main class="mo-file"><div class="hang"><h1>Thư viện demo</h1><input type="search" id="tim" placeholder="Tìm theo mã hoặc tên" aria-label="Tìm theo mã hoặc tên"></div><p class="canh" id="dloi" hidden></p><div id="nd"><p class="mo">Đang tải…</p></div></main></div>`;
  $('#ve').onclick = veLai;
  const nd = $('#nd'), tim = $<HTMLInputElement>('#tim'), loi = (s: string) => { if (nd.isConnected) { $('#dloi').textContent = s; $('#dloi').hidden = !s; } };
  let ds: mc.Demo[] | null = null, anh: string[] = [], ban = false;
  function ve() {
    if (!ds || !nd.isConnected) return;
    const q = tim.value.trim().split(/\s+/).map(tim1).filter(Boolean), loc = ds.filter((m) => q.every((t) => tim1(m.ma + m.ten).includes(t)));
    anh.forEach(URL.revokeObjectURL);
    anh = loc.map((m) => URL.createObjectURL(new Blob([m.anh])));
    nd.innerHTML = loc.length ? `<div class="luoi-the">${loc.map((m, i) => `<div class="the demo"><button class="mo1" data-mo="${m.id}"><span class="hinh"><img src="${anh[i]}" alt="" loading="lazy"></span><span class="chu"><b>${thoat(m.ma)}</b><span class="mo nho">${thoat(m.ten || 'Không ghi tên')}</span></span></button><div class="viec"><button class="nut" data-sua="${m.id}">Sửa mẫu gốc</button>${toi?.quanLy ? `<button class="nut" data-cu="${m.id}">Bản trước</button><button class="nut" data-xoa="${m.id}">Xóa</button>` : ''}</div></div>`).join('')}</div>`
      : `<div class="trong"><p>${q.length ? 'Không có mẫu nào khớp.' : 'Thư viện chưa có mẫu nào. Vẽ xong một mẫu, bấm Demo rồi chọn "Lưu vào thư viện".'}</p></div>`;
    const bam = (s: 'mo' | 'sua' | 'cu' | 'xoa', f: (m: mc.Demo) => Promise<void>) => nd.querySelectorAll<HTMLElement>(`[data-${s}]`).forEach((b) => {
      b.onclick = async () => {
        if (ban) return;
        ban = true;
        try { await f(ds!.find((m) => m.id === b.dataset[s])!); } catch (e) { loi((e as Error).message); } finally { ban = false; }
      };
    });
    bam('mo', async (m) => { if (await moDemo([m.ma, m.ten].filter(Boolean).join(' '), await noiDung(m), { id: m.id, ma: m.ma, ten: m.ten, luc: m.luc }, true)) { veLai(); bao('Đây là bản sao. Sửa xong muốn thay mẫu gốc thì bấm Lưu, chọn Lưu đè mẫu demo.'); } });
    bam('sua', async (m) => { if (await moDemo([m.ma, m.ten].filter(Boolean).join(' '), await noiDung(m), { id: m.id, ma: m.ma, ten: m.ten, luc: m.luc })) { veLai(); bao('Đang sửa mẫu gốc. Xong thì bấm Lưu.'); } });
    bam('cu', async (m) => (await import('./man-ban-cu')).manBanCu({ kho: 'dsDemo', id: m.id }, () => void manDemo(veLai), veLai));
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

/** Trước khi ghi đè: mẫu đã bị người khác sửa hoặc xóa thì hỏi. Trả về mã mẫu sẽ ghi, null là thôi. */
async function soat(cu: MauGoc): Promise<string | null> {
  const nay = await mc.docDemo(cu.id);
  if (nay?.luc === cu.luc) return cu.id;
  const g = await hoi(nay ? 'Mẫu gốc đã bị người khác sửa' : 'Mẫu gốc đã bị xóa', nay ? `${nay.tenSua} vừa sửa mẫu này. Nên lưu thành mẫu mới để không mất phần của ai.` : 'Lưu bản này thành mẫu mới?', nay ? ['Lưu thành mẫu mới', 'Ghi đè', 'Hủy'] : ['Lưu thành mẫu mới', 'Hủy']);
  return g === 0 ? crypto.randomUUID() : nay && g === 1 ? cu.id : null;
}
async function ghiMau(id: string, ma: string, ten: string) {
  const { hinh, giong } = bv;
  bao('Đang lưu vào thư viện…');
  await mc.ghiDemo(id, { ma, ten, anh: new Uint8Array(await (await anhNho(hinh)).arrayBuffer()), svg: ghiSvg(hinh, giong) }, toi!);
  // Đã ghi xong; không đọc lại được mốc thì lần lưu sau chỉ hỏi thêm một câu.
  const luc = (await mc.docDemo(id).catch(() => null))?.luc ?? 0;
  const m: MauGoc = { id, ma, ten, luc }, a = await luuAnhTheo({ demo: m }, ma);
  daLuuDemo(m, hinh, giong, a);
  bao(`Đã lưu ${ma} vào thư viện demo.${a.nhac}`);
  await baoAnhLoi(a);
}
const coHinh = () => bv.hinh.some((h) => !h.an) || (bao('Bản vẽ chưa có hình nào.'), false);
noiMau.luu = async () => {
  const cu = bv.demo ?? bv.tuMau;
  if (!cu || !coHinh()) return false;
  try {
    const id = await soat(cu);
    if (!id) return false;
    await ghiMau(id, cu.ma, cu.ten);
    return true;
  } catch (e) { await hoi('Chưa lưu được vào thư viện', `${nhacQuyen((e as Error).message)} Bản vẽ vẫn còn nguyên trên màn hình.`, ['Đã hiểu']); return false; }
};

export const luuDemo = () => giuBan(luuDemo1);
async function luuDemo1() {
  if (!coHinh()) return;
  const cu = bv.demo ?? bv.tuMau;
  // Bản sao mở từ trước, chưa nhớ mẫu gốc: đoán theo tên để điền sẵn.
  const doan = cu ?? (await nhoDs())?.find((m) => tim1(m.ma + m.ten) === tim1(bv.ten));
  let ma = doan?.ma ?? '', ten = doan?.ten ?? '', nhac = '';
  const dien = [...new Set(bv.hinh.map((h) => h.dien).filter(Boolean))];
  for (;;) {
    const c = await hoiForm(cu ? 'Lưu mẫu gốc' : 'Lưu vào thư viện demo', `<label class="o">Mã sản phẩm<input type="text" id="dma" maxlength="60" autocomplete="off" value="${thoat(ma)}"></label><label class="o">Tên mẫu, không bắt buộc<input type="text" id="dten" maxlength="100" autocomplete="off" value="${thoat(ten)}"></label>
<p class="mo nho">${dien.length ? `Chỗ điền nhanh: ${thoat(dien.join(', '))}.` : 'Chưa có chỗ điền nhanh. Muốn có: chọn dòng chữ hoặc khung giữ chỗ, đặt nhãn ở ô "Chỗ điền nhanh".'}</p>${nhac ? `<p class="canh" role="alert">${thoat(nhac)}</p>` : ''}`, cu ? ['Cập nhật mẫu gốc', 'Lưu thành mẫu mới', 'Hủy'] : ['Lưu', 'Hủy']);
    if (c < 0 || c === (cu ? 2 : 1)) return;
    ma = $<HTMLInputElement>('#dma').value.trim(); ten = $<HTMLInputElement>('#dten').value.trim();
    if (!ma) { nhac = 'Nhập mã sản phẩm.'; continue; }
    try {
      let id: string | null = crypto.randomUUID();
      if (cu && c === 0) id = await soat(cu);
      else {
        const trung = (await mc.dsDemo(await nhoDs())).filter((m) => tim1(m.ma + m.ten) === tim1(ma + ten)), mot = trung.length === 1 ? trung[0] : null;
        if (trung.length) {
          const g = await hoi('Đã có mẫu này', `Thư viện đã có mẫu ${ma} ${ten}${mot ? `, ${mot.tenSua} lưu lúc ${gioNgay(mot.luc)}` : ''}. ${mot ? 'Lưu đè lên mẫu đó, hay lưu thêm một mẫu nữa?' : 'Vẫn lưu thêm một mẫu nữa?'}`, mot ? ['Lưu đè mẫu đó', 'Lưu thêm', 'Hủy'] : ['Lưu thêm', 'Hủy']);
          if (g < 0 || g === (mot ? 2 : 1)) return;
          if (mot && g === 0) id = mot.id;
        }
      }
      if (!id) return;
      await ghiMau(id, ma, ten);
      return;
    } catch (e) { nhac = `Chưa lưu được. ${nhacQuyen((e as Error).message)}`; }
  }
}
export async function anhNho(hinh: typeof bv.hinh, kieu = kieuGoc()): Promise<Blob> {
  for (const [c, q] of [[420, 0.85], [320, 0.7], [220, 0.6]]) { const b = await thanhAnh(hinh, kieu, c, 'image/webp', q); if (b.size <= 60000) return b; }
  throw new Error('Không tạo được ảnh nhỏ cho mẫu này.');
}
