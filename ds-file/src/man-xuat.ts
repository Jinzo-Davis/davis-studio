import { xuatAi8 } from '../../loi/ai8';
import { xuatDxf } from '../../loi/dxf';
import { MAU, MAU_IDS } from '../../loi/mau';
import { bv, tenXuat } from './ban-ve';
import { $, anhXem, bao, hoi, thoat } from './chung';
import { chonLuu, daHuy, ghi, ghiThang, taiXuong } from './tep';

export function manXuat(veLai: () => void) {
  const dong = MAU_IDS.map((m) => ({ m: MAU[m], n: bv.hinh.filter((h) => h.mau === m).length })).filter((d) => d.n);
  $('#app').innerHTML = `<header class="dau"><strong>DS File</strong><div class="ten"><span>Xuất cho RDWorks</span></div><button id="ve">Quay lại bản vẽ</button></header>
<div class="than"><main class="xem"><h1>${thoat(bv.ten)}</h1><p class="mo">Hình thợ sẽ thấy khi mở bằng RDWorks.</p>${anhXem(bv.hinh, 'Hình sẽ xuất')}</main>
<aside class="cot"><section><h2>Kiểu file</h2>
<label class="kieu"><input type="radio" name="kieu" value="ai" checked><span><b>.ai (Illustrator 8)</b><span class="nho mo">Dùng hằng ngày.</span></span></label>
<label class="kieu"><input type="radio" name="kieu" value="dxf"><span><b>.dxf</b><span class="nho mo">Dự phòng khi file .ai có vấn đề.</span></span></label></section>
<section><h2>Trong file có</h2>${dong.map((d) => `<div class="hang" style="justify-content:flex-start;align-items:center"><i class="o-mau" style="background:${d.m.hex}"></i><span><b>${d.m.ten}</b>: ${d.n} hình<br><span class="mo nho">${d.m.dung}</span></span></div>`).join('')}</section>
<section><label class="o">Tên file<input type="text" id="tenx" value="${thoat(tenXuat())}"></label><button class="nut chinh" id="ghi">Xuất file .ai</button>
<p class="mo nho">Thứ tự chạy, công suất và tốc độ chỉnh trên RDWorks.</p></section></aside></div>`;
  const kieu = () => $<HTMLInputElement>('[name=kieu]:checked').value as 'ai' | 'dxf';
  document.querySelectorAll<HTMLInputElement>('[name=kieu]').forEach((r) => { r.onchange = () => { $('#ghi').textContent = `Xuất file .${kieu()}`; }; });
  $('#ve').onclick = veLai;
  $<HTMLButtonElement>('#ghi').onclick = async (e) => {
    const nut = e.currentTarget as HTMLButtonElement, k = kieu();
    const ten = $<HTMLInputElement>('#tenx').value.trim().replace(/[\\/:*?"<>|]/g, '-').replace(/\.(ai|dxf)$/i, '') || tenXuat();
    nut.disabled = true;
    let chu = '';
    try {
      chu = k === 'ai' ? xuatAi8(bv.hinh, bv.ten) : xuatDxf(bv.hinh);
      if (ghiThang()) {
        const tep = await chonLuu(`${ten}.${k}`, k, bv.tep);
        await ghi(tep, chu);
        bao(`Đã xuất ${tep.name}`);
      } else {
        taiXuong(`${ten}.${k}`, chu, k);
        bao(`Đã tải ${ten}.${k} về máy`);
      }
    } catch (x) {
      if (!daHuy(x) && (await hoi('Chưa xuất được', (x as Error).message, chu ? ['Tải về máy', 'Đóng'] : ['Đóng'])) === 0 && chu) taiXuong(`${ten}.${k}`, chu, k);
    } finally {
      nut.disabled = false;
    }
  };
}
