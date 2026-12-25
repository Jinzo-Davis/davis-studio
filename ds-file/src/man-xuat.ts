import { xuatAi8 } from '../../loi/ai8';
import { xuatDxf } from '../../loi/dxf';
import { khongCat } from '../../loi/anh-demo';
import { chuaDien } from './dien';
import { demTrung, khungCua, laChi, tamLo, type Hinh } from '../../loi/hinh-hoc';
import { laQuyUoc, MAU_IDS, mauCua, type MauId } from '../../loi/mau';
import { bv, chuCanXem, dangChon, duongHo, hinhDemo, sotLai, tenXuat, noiKho } from './ban-ve';
import { $, anhXem, bao, hoi, soVn, thoat } from './chung';
import { sauXuat } from './man-don';
import { docO, guiBanVe, khoGui, oGui, type TinGui } from './man-kho-cat';
import { docDon, KHO } from './may-chu';
import { chonLuu, daHuy, ghi, ghiThang, taiXuong } from './tep';

type Pham = 'chon' | 'het';
/** Xưởng thường bày nhiều bộ trên một bản vẽ rồi chọn một cụm để xuất. Chọn đúng một hình thường là hình vừa vẽ, nên vẫn xuất cả bản vẽ. Bản vẽ của đơn thì bỏ phần demo ra, trừ khi tự chọn. */
export function manXuat(veLai: () => void, pham: Pham = dangChon().length > 1 ? 'chon' : 'het', giuO: { ten?: string; kieu?: 'ai' | 'dxf'; gui?: Partial<TinGui> } = {}) {
  const tat = bv.hinh.filter((h) => !h.an && !khongCat(h)), demo = hinhDemo(), rieng = tat.filter((h) => !demo?.has(h.id));
  const coDemo = !!demo && rieng.length > 0 && rieng.length < tat.length, cat = coDemo ? rieng : tat, daChon = tat.filter((h) => bv.chon.has(h.id)), giong = daChon.length === cat.length && cat.every((h) => bv.chon.has(h.id));
  if (!daChon.length || giong) pham = 'het';
  const motPhan = pham === 'chon', ds = motPhan ? daChon : cat, thuoc = (h: Hinh) => (motPhan ? bv.chon.has(h.id) : !coDemo || !demo!.has(h.id)), lanDemo = coDemo ? ds.filter((h) => demo!.has(h.id)).length : 0;
  const an = motPhan ? 0 : bv.hinh.filter((h) => h.an && !khongCat(h) && thuoc(h)).length, chi = bv.hinh.filter((h) => !h.an && laChi(h) && thuoc(h)).length, trong = chuaDien().filter(thuoc).length, ho = duongHo().filter((o) => thuoc(o.h)).length, trung = demTrung(ds);
  const khung = khungCua(ds)!, sot = motPhan ? sotLai(daChon) : [], sotChu = sot.filter((h) => h.dang.loai === 'chu').length, sotHinh = sot.length - sotChu;
  const lo = (h: Hinh) => (h.dang.loai === 'lo' ? tamLo(h.dang).tam.length : 0);
  const ghiChu = (h: Hinh) => h.dang.loai === 'chu' && !!h.dang.ghiChu, chu = (h: Hinh) => h.dang.loai === 'chu' && !h.dang.ghiChu;
  const xem = chuCanXem().filter(thuoc), giu = xem.filter((h) => h.xem === 'font').length, thieu = ds.filter((h) => h.dang.loai === 'chu' && h.dang.thieu).length;
  const dem = (m: MauId) => { const q = ds.filter((h) => h.mau === m), g = q.filter(ghiChu).length, c = q.filter(chu).length, l = q.reduce((a, h) => a + lo(h), 0), k = q.filter((h) => !lo(h) && h.dang.loai !== 'chu').length; return [c && `${c} dòng chữ`, g && `${g} ghi chú (không cắt)`, l && `${l} lỗ khâu`, k && `${k} hình`].filter(Boolean).join(', '); };
  const ngoai = [...new Set(ds.map((h) => h.mau))].filter((m) => !laQuyUoc(m));
  const dong = [...MAU_IDS, ...ngoai].map((m) => ({ m: mauCua(m), n: dem(m) })).filter((d) => d.n);
  $('#app').innerHTML = `<header class="dau"><strong>DS File</strong><div class="ten"><span>Xuất cho RDWorks</span></div><button id="ve">Quay lại bản vẽ</button></header>
<div class="than"><main class="xem"><h1>${thoat(bv.ten)}</h1><p class="mo">Hình thợ sẽ thấy khi mở bằng RDWorks. Cả khối rộng <b id="kt">${soVn(khung.w)} × ${soVn(khung.h)} mm</b>.</p>${anhXem(ds.map((h) => ({ ...h, to: undefined })), 'Hình sẽ xuất')}</main>
<aside class="cot">${daChon.length && !giong ? `<section><h2>Xuất phần nào</h2>
<label class="kieu"><input type="radio" name="pham" value="chon"${motPhan ? ' checked' : ''}><span><b>Chỉ ${daChon.length} hình đang chọn</b><span class="nho mo">${tat.length - daChon.length} hình khác không có trong file.</span></span></label>
<label class="kieu"><input type="radio" name="pham" value="het"${motPhan ? '' : ' checked'}><span><b>${coDemo ? 'Cả phần cắt, không có demo' : 'Cả bản vẽ'}</b><span class="nho mo">${cat.length} hình.</span></span></label>
${sot.length ? `<div class="canh"><p>${[sotHinh && `${sotHinh} hình nằm trong cụm`, sotChu && `${sotChu} dòng chữ nằm sát cụm`].filter(Boolean).join(' và ')} chưa được chọn, sẽ không có trong file.</p><button class="nut" id="them">Thêm vào</button></div>` : ''}</section>` : ''}<section>${lanDemo ? `<p class="canh">Có ${lanDemo} hình thuộc phần demo. File cho xưởng cắt thường chỉ lấy phần cắt.</p>` : ''}${ho ? `<p class="canh">Còn ${ho} chỗ hở dưới 1 mm. Vẫn xuất được, nhưng miếng cắt có thể không rời ra.</p>` : '<p class="dem">Không có chỗ hở do vẽ lỡ tay.</p>'}${trung ? `<p class="canh">${trung} đường nằm trùng khít lên đường khác. Laser sẽ cắt hai lần cùng một chỗ. Thường gặp sau khi Cắt trừ: xóa hình dùng để cắt nếu không cần nữa.</p>` : ''}${ds.some((h) => h.to) ? '<p class="mo nho">Màu tô chỉ để xem và làm demo, không có trong file. Máy chạy theo màu viền.</p>' : ''}${ngoai.length ? `<p class="canh">${ngoai.length} màu ngoài quy ước: ${thoat(ngoai.map((m) => mauCua(m).ten).join(', '))}. Báo thợ đặt công suất và tốc độ cho các màu này trên RDWorks.</p>` : ''}${thieu ? `<p class="canh">${thieu} dòng chữ có ký tự mà font không có, các ký tự đó sẽ không được khắc.</p>` : ''}${giu ? `<p class="canh">${giu} chữ từ file .cdr thiếu font, sẽ không có trong file. Thêm font hoặc chọn font khác rồi xuất lại.</p>` : ''}${xem.length > giu ? `<p class="canh">${xem.length - giu} chữ dựng lại từ file .cdr chưa xem lại, có thể lệch chỗ.</p>` : ''}${trong ? `<p class="canh">Còn ${trong} chỗ điền hình chưa có hình, sẽ không có trong file.</p>` : ''}${chi ? `<p class="mo nho" id="nhacchi">Đường chỉ demo không có trong file cắt.</p>` : ''}${an ? `<p class="canh">${an} hình đang ẩn sẽ không có trong file.</p>` : ''}</section><section><h2>Kiểu file</h2>
<label class="kieu"><input type="radio" name="kieu" value="ai"${giuO.kieu === 'dxf' ? '' : ' checked'}><span><b>.ai (Illustrator 8)</b><span class="nho mo">Dùng hằng ngày.</span></span></label>
<label class="kieu"><input type="radio" name="kieu" value="dxf"${giuO.kieu === 'dxf' ? ' checked' : ''}><span><b>.dxf</b><span class="nho mo">Dự phòng khi file .ai có vấn đề.</span></span></label></section>
<section><h2>Trong file có</h2>${dong.map((d) => `<div class="hang" style="justify-content:flex-start;align-items:center"><i class="o-mau" style="background:${d.m.hex}"></i><span><b>${d.m.ten}</b>: ${d.n}<br><span class="mo nho">${d.m.dung}</span></span></div>`).join('')}</section>
${khoGui().length ? `<section id="gkhu"><h2>Gửi vào kho cắt</h2>${oGui(giuO.gui ?? { kho: khoGui().length === 1 ? khoGui()[0] : undefined }, !bv.don)}<p class="canh" id="gloi" role="alert" hidden></p><button class="nut chinh" id="gui">Gửi vào kho cắt</button></section>` : ''}
<section>${khoGui().length ? '<h2>Hoặc lưu về máy</h2>' : ''}<label class="o">Tên file<input type="text" id="tenx" value="${thoat(giuO.ten ?? tenXuat())}"></label><button class="nut${khoGui().length ? '' : ' chinh'}" id="ghi">Xuất file .${giuO.kieu ?? 'ai'}</button>
<p class="mo nho">Thứ tự chạy, công suất và tốc độ chỉnh trên RDWorks.</p></section></aside></div>`;
  const kieu = () => $<HTMLInputElement>('[name=kieu]:checked').value as 'ai' | 'dxf';
  document.querySelectorAll<HTMLInputElement>('[name=kieu]').forEach((r) => { r.onchange = () => { $('#ghi').textContent = `Xuất file .${kieu()}`; }; });
  const oCu = (): Partial<TinGui> | undefined => { const v = (s: string) => document.querySelector<HTMLInputElement>(s)?.value ?? ''; return khoGui().length ? { ma: v('#gma'), kho: (v('#gkho') || undefined) as TinGui['kho'] | undefined, soLuong: +v('#gso') || 1, mauDa: v('#gda'), ghiChu: v('#ggc') } : undefined; };
  const lai = (p: Pham) => manXuat(veLai, p, { ten: $<HTMLInputElement>('#tenx').value, kieu: kieu(), gui: oCu() });
  // Đơn đã chọn kho và màu da thì điền sẵn.
  if (khoGui().length && bv.don && !giuO.gui) void docDon(bv.don.ma).then((d) => {
    const k = document.querySelector<HTMLSelectElement>('#gkho'), da = document.querySelector<HTMLInputElement>('#gda');
    if (!d || d === 'khac' || !k || !da) return;
    if (!da.value) da.value = d.mauDa;
    if (d.kho && khoGui().includes(d.kho)) k.value = d.kho;
    else if (d.kho) nhacGui(`Đơn này chọn cắt ở ${KHO[d.kho]}, nhưng tài khoản này chưa được gửi vào kho đó.`);
  }).catch(() => {});
  function nhacGui(s: string) { const e = document.querySelector<HTMLElement>('#gloi'); if (e) { e.textContent = s; e.hidden = !s; } }
  document.querySelector<HTMLButtonElement>('#gui')?.addEventListener('click', async (e) => {
    const nut = e.currentTarget as HTMLButtonElement, k = kieu(), t = docO(bv.don?.ma);
    if (typeof t === 'string') return nhacGui(t);
    nhacGui('');
    nut.disabled = true;
    // Tên bản vẽ của đơn có tên khách, nên trong file chỉ ghi mã đơn.
    try { if (await guiBanVe(t, k, () => (k === 'ai' ? xuatAi8(ds, t.ma) : xuatDxf(ds)), ds)) { noiKho.xuat(`Gửi kho cắt ${KHO[t.kho]}, ${t.ma}`); nhacXong(t); } } catch (x) { nhacGui((x as Error).message); } finally { nut.disabled = false; }
  });
  function nhacXong(t: TinGui) { const e = document.querySelector('#gkhu'); if (e) e.innerHTML = `<h2>Đã gửi vào kho ${KHO[t.kho]}</h2><p>${thoat(t.ma)}, ${t.soLuong} bộ. Thợ thấy file này trong mục Chờ cắt.</p>`; }
  document.querySelectorAll<HTMLInputElement>('[name=pham]').forEach((r) => { r.onchange = () => { lai(r.value as Pham); $(`[name=pham][value=${r.value}]`).focus(); }; });
  document.querySelector('#them')?.addEventListener('click', () => { for (const h of sot) bv.chon.add(h.id); lai('chon'); });
  $('#ve').onclick = veLai;
  $<HTMLButtonElement>('#ghi').onclick = async (e) => {
    const nut = e.currentTarget as HTMLButtonElement, k = kieu();
    const ten = $<HTMLInputElement>('#tenx').value.trim().replace(/[\\/:*?"<>|]/g, '-').replace(/\.(ai|dxf)$/i, '') || tenXuat();
    nut.disabled = true;
    let chu = '';
    try {
      chu = k === 'ai' ? xuatAi8(ds, bv.ten) : xuatDxf(ds);
      if (ghiThang()) {
        const tep = await chonLuu(`${ten}.${k}`, k, bv.tep);
        await ghi(tep, chu);
        noiKho.xuat(`Xuất ${tep.name}`);
        bao(`Đã xuất ${tep.name}`);
        void sauXuat();
      } else {
        taiXuong(`${ten}.${k}`, chu, k);
        noiKho.xuat(`Xuất ${ten}.${k}`);
        bao(`Đã tải ${ten}.${k} vào thư mục Tải về. Muốn chọn chỗ lưu, dùng Chrome hoặc Edge trên máy tính.`);
        void sauXuat();
      }
    } catch (x) {
      if (!daHuy(x) && (await hoi('Chưa xuất được', (x as Error).message, chu ? ['Tải về máy', 'Đóng'] : ['Đóng'])) === 0 && chu) { taiXuong(`${ten}.${k}`, chu, k); noiKho.xuat(`Xuất ${ten}.${k}`); }
    } finally {
      nut.disabled = false;
    }
  };
}
