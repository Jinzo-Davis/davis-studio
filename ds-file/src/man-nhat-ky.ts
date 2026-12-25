// Nhật ký Kho thiết kế, chỉ chủ xưởng xem: ai mở, sửa, xuất, chuyển, xóa file nào.
import { $, thoat } from './chung';
import * as kho from './may-chu-kho';

const NGAY = 86_400_000;
const ngayMay = (d: Date) => `${d.getFullYear()}-${String(d.getMonth() + 1).padStart(2, '0')}-${String(d.getDate()).padStart(2, '0')}`;
const dauNgay = (s: string) => new Date(`${s}T00:00:00`).getTime();
const gio = (l: number) => new Date(l).toLocaleString('vi-VN', { hour: '2-digit', minute: '2-digit', second: '2-digit', day: '2-digit', month: '2-digit' });

export async function manNhatKy(quayLai: () => void) {
  const nay = ngayMay(new Date());
  $('#app').innerHTML = `<header class="dau"><strong>DS File</strong><div class="ten"><span>Nhật ký kho</span></div><button id="ve">Về Kho thiết kế</button></header>
<div class="than"><main class="mo-file nhat-ky"><div class="hang"><h1>Nhật ký kho</h1><div class="loc-nk"><label>Từ ngày <input type="date" id="tu" value="${nay}" max="${nay}"></label><label>Đến ngày <input type="date" id="den" value="${nay}" max="${nay}"></label><label>Người <select id="ng"><option value="">Tất cả</option></select></label><label>Việc <select id="vc"><option value="">Tất cả</option>${Object.entries(kho.VIEC).map(([k, t]) => `<option value="${k}">${t}</option>`).join('')}</select></label></div></div><div id="nd"><p class="mo">Đang tải…</p></div></main></div>`;
  $('#ve').onclick = quayLai;
  const nd = $('#nd'), tu = $<HTMLInputElement>('#tu'), den = $<HTMLInputElement>('#den'), ng = $<HTMLSelectElement>('#ng'), vc = $<HTMLSelectElement>('#vc');
  let ds: kho.DongNk[] = [], luot = 0, hien = 200;
  function ve() {
    const nguoi = new Map<string, { ten: string; mo: Set<string>; xuat: number; sua: number }>();
    for (const d of ds) {
      const n = nguoi.get(d.uid) ?? { ten: d.ten, mo: new Set<string>(), xuat: 0, sua: 0 };
      nguoi.set(d.uid, n);
      if (d.viec === 'mo') n.mo.add(d.tep); else if (d.viec === 'xuat') n.xuat++; else if (d.viec === 'sua') n.sua++;
    }
    const chon = ng.value;
    ng.innerHTML = `<option value="">Tất cả</option>${[...nguoi].map(([id, n]) => `<option value="${thoat(id)}"${id === chon ? ' selected' : ''}>${thoat(n.ten)}</option>`).join('')}`;
    const loc = ds.filter((d) => (!ng.value || d.uid === ng.value) && (!vc.value || d.viec === vc.value));
    nd.innerHTML = !ds.length ? '<div class="trong"><p>Không có việc nào trong khoảng ngày này.</p></div>' : `${ds.length >= kho.NK_TOI_DA ? `<p class="canh">Chỉ hiện ${kho.NK_TOI_DA} việc gần nhất, các số dưới đây chưa đủ. Chọn khoảng ngày ngắn hơn để xem hết.</p>` : ''}
<table class="nv"><thead><tr><th>Người</th><th>Số file đã mở</th><th>Lần lưu đè</th><th>Lần xuất ra</th></tr></thead><tbody>${[...nguoi.values()].sort((a, b) => b.mo.size - a.mo.size).map((n) => `<tr><td>${thoat(n.ten)}</td><td><b>${n.mo.size}</b></td><td>${n.sua}</td><td>${n.xuat}</td></tr>`).join('')}</tbody></table>
<table class="nv chi-tiet"><thead><tr><th>Lúc</th><th>Người</th><th>Việc</th><th>File</th><th>Chi tiết</th></tr></thead><tbody>${loc.slice(0, hien).map((d) => `<tr><td>${gio(d.luc)}</td><td>${thoat(d.ten)}</td><td>${kho.VIEC[d.viec] ?? thoat(d.viec)}</td><td>${thoat(d.tenTep)}</td><td class="mo">${thoat(d.ghi)}</td></tr>`).join('')}</tbody></table>${loc.length > hien ? `<button class="nut" id="them">Xem thêm, còn ${loc.length - hien} dòng</button>` : loc.length ? '' : '<p class="mo">Không có dòng nào khớp.</p>'}`;
    document.getElementById('them')?.addEventListener('click', () => { hien += 500; ve(); });
  }
  async function tai() {
    if (!tu.value || !den.value) return;
    const l = ++luot;
    if (tu.value > den.value) return void (nd.innerHTML = '<p class="canh">Từ ngày phải trước Đến ngày.</p>');
    try {
      const kq = await kho.dsNhatKy(dauNgay(tu.value), dauNgay(ngayMay(new Date(dauNgay(den.value) + NGAY * 1.5))));
      if (l !== luot || !nd.isConnected) return;
      ds = kq; hien = 200; ve();
    } catch (e) { if (l === luot && nd.isConnected) nd.innerHTML = `<p class="canh">${thoat((e as Error).message)}</p>`; }
  }
  tu.onchange = den.onchange = () => void tai();
  ng.onchange = vc.onchange = () => { hien = 200; ve(); };
  await tai();
}
