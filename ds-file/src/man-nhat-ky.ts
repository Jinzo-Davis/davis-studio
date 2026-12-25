// Nhật ký Kho thiết kế, chỉ chủ xưởng xem: ai mở, sửa, xuất, chuyển, xóa file nào.
import { dauMan } from './dau';
import { $, thoat } from './chung';
import * as kho from './may-chu-kho';

const NGAY = 86_400_000;
const ngayMay = (d: Date) => `${d.getFullYear()}-${String(d.getMonth() + 1).padStart(2, '0')}-${String(d.getDate()).padStart(2, '0')}`;
const dauNgay = (s: string) => new Date(`${s}T00:00:00`).getTime();
const gio = (l: number) => new Date(l).toLocaleString('vi-VN', { hour: '2-digit', minute: '2-digit', second: '2-digit', day: '2-digit', month: '2-digit' });

export async function manNhatKy(quayLai: () => void) {
  const nay = ngayMay(new Date());
  $('#app').innerHTML = `${dauMan('Nhật ký kho', '', 'Kho thiết kế')}
<div class="than"><main class="mo-file nhat-ky"><div class="hang"><h1>Nhật ký kho</h1><div class="loc-nk"><label>Từ ngày <input type="date" id="tu" value="${nay}" max="${nay}"></label><label>Đến ngày <input type="date" id="den" value="${nay}" max="${nay}"></label><label>Người <select id="ng"><option value="">Tất cả</option></select></label><label>Việc <select id="vc"><option value="">Tất cả</option>${Object.entries(kho.VIEC).map(([k, t]) => `<option value="${k}">${t}</option>`).join('')}<option value="nas">Chuyển kho từ NAS</option></select></label></div></div><div id="nd"><p class="mo">Đang tải…</p></div></main></div>`;
  $('#ve').onclick = quayLai;
  const nd = $('#nd'), tu = $<HTMLInputElement>('#tu'), den = $<HTMLInputElement>('#den'), ng = $<HTMLSelectElement>('#ng'), vc = $<HTMLSelectElement>('#vc');
  let ds: kho.DongNk[] = [], tiep: kho.TrangNk['tiep'], luot = 0, hien = 200;
  function ve() {
    const nguoi = new Map<string, { ten: string; mo: Set<string>; xuat: number; sua: number }>();
    for (const d of ds) {
      const n = nguoi.get(d.uid) ?? { ten: d.ten, mo: new Set<string>(), xuat: 0, sua: 0 };
      nguoi.set(d.uid, n);
      if (d.viec === 'mo') n.mo.add(d.tep); else if (d.viec === 'xuat') n.xuat++; else if (d.viec === 'sua') n.sua++;
    }
    const chon = ng.value;
    ng.innerHTML = `<option value="">Tất cả</option>${[...nguoi].map(([id, n]) => `<option value="${thoat(id)}"${id === chon ? ' selected' : ''}>${thoat(n.ten)}</option>`).join('')}`;
    // Chuyển kho sinh hàng nghìn dòng giống nhau: gom riêng để không che mất việc của mọi người.
    const laNas = (d: kho.DongNk) => d.viec === 'tao' && d.ghi.startsWith(kho.NK_NAS), theo = ds.filter((d) => !ng.value || d.uid === ng.value), loc = theo.filter((d) => (vc.value === 'nas' ? laNas(d) : vc.value ? d.viec === vc.value : !laNas(d))), an = vc.value ? 0 : theo.length - loc.length;
    nd.innerHTML = !ds.length ? '<div class="trong"><p>Không có việc nào trong khoảng ngày này.</p></div>' : `${tiep ? `<div class="canh"><p>Mới tải ${ds.length.toLocaleString('vi-VN')} việc gần nhất, các số dưới đây chưa đủ.</p><button class="nut" id="cuhon">Tải tiếp phần cũ hơn</button></div>` : ''}${an ? `<p class="mo">Đang ẩn ${an.toLocaleString('vi-VN')} dòng chuyển kho từ NAS. Muốn xem thì chọn Việc là "Chuyển kho từ NAS".</p>` : ''}
<table class="nv"><thead><tr><th>Người</th><th>Số file đã mở</th><th>Lần lưu đè</th><th>Lần xuất ra</th></tr></thead><tbody>${[...nguoi.values()].sort((a, b) => b.mo.size - a.mo.size).map((n) => `<tr><td>${thoat(n.ten)}</td><td><b>${n.mo.size}</b></td><td>${n.sua}</td><td>${n.xuat}</td></tr>`).join('')}</tbody></table>
<table class="nv chi-tiet"><thead><tr><th>Lúc</th><th>Người</th><th>Việc</th><th>File</th><th>Chi tiết</th></tr></thead><tbody>${loc.slice(0, hien).map((d) => `<tr><td>${gio(d.luc)}</td><td>${thoat(d.ten)}</td><td>${kho.VIEC[d.viec] ?? thoat(d.viec)}</td><td>${thoat(d.tenTep)}</td><td class="mo">${thoat(d.ghi)}</td></tr>`).join('')}</tbody></table>${loc.length > hien ? `<button class="nut" id="them">Xem thêm, còn ${loc.length - hien} dòng</button>` : loc.length ? '' : '<p class="mo">Không có dòng nào khớp.</p>'}`;
    document.getElementById('cuhon')?.addEventListener('click', (e) => { (e.target as HTMLButtonElement).disabled = true; void lay(tiep!, true); });
    document.getElementById('them')?.addEventListener('click', () => { hien += 500; ve(); });
  }
  async function tai() {
    if (!tu.value || !den.value) return;
    if (tu.value > den.value) return void (luot++, nd.innerHTML = '<p class="canh">Từ ngày phải trước Đến ngày.</p>');
    await lay(() => kho.dsNhatKy(dauNgay(tu.value), dauNgay(ngayMay(new Date(dauNgay(den.value) + NGAY * 1.5)))), false);
  }
  async function lay(f: () => Promise<kho.TrangNk>, noi: boolean) {
    const l = ++luot;
    try {
      const kq = await f();
      if (l !== luot || !nd.isConnected) return;
      ds = noi ? [...ds, ...kq.ds] : kq.ds; tiep = kq.tiep; if (!noi) hien = 200; ve();
    } catch (e) { if (l === luot && nd.isConnected) nd.innerHTML = `<p class="canh">${thoat((e as Error).message)}</p>`; }
  }
  tu.onchange = den.onchange = () => void tai();
  ng.onchange = vc.onchange = () => { hien = 200; ve(); };
  await tai();
}
