// Trang "Xem demo" của Studio: khách nhập số điện thoại và mã đơn, xem, chỉnh phần khắc rồi xác nhận.
import { phanVai, svgDemo, type KieuAnh } from '../loi/anh-demo';
import type { PhongChu } from '../loi/chu';
import { khungCua, thanhDuong, type DangChu, type Khung } from '../loi/hinh-hoc';
import { docMauDa, kieuDa, timMauDa, type MauDa } from '../loi/mau-da';
import { apSua, cumKhac, KHOA_THEM, suaRong, type DoiKhac, type SuaKhach } from '../loi/sua-khach';
import { docSvg } from '../loi/svg';
import SAN from '../ds-file/src/font-san.json';
import CSS from './xem.css?inline';

interface Don { ma: string; khach: string; mauDa: string; tt: string; web: { viec: string; luc: number; ghiChu: string } | null; ban?: string; b?: string; sua?: SuaKhach }
interface Studio { leathers: unknown; contact?: { zalo?: string; messenger?: string } }

const thoat = (s: string) => s.replace(/[&<>"']/g, (c) => `&#${c.charCodeAt(0)};`);
const XAM: KieuAnh = { da: '#e4e5e7', khac: '#1b1b1b', nen: '#ffffff', toKin: true };
const VE = 'davis-demo-ve';
class Loi extends Error { constructor(readonly ma: string, s: string) { super(s); } }

async function goi(o: Record<string, unknown>): Promise<{ ve?: string; don: Don }> {
  let r: Response;
  try { r = await fetch('/api/demo', { method: 'POST', headers: { 'Content-Type': 'application/json' }, body: JSON.stringify(o) }); } catch { throw new Loi('mang', 'Không kết nối được. Bạn kiểm tra mạng rồi thử lại nhé.'); }
  const j = await r.json().catch(() => null);
  if (!r.ok || !j?.don) throw new Loi(j?.loi ?? 'may', j?.ghi ?? 'Máy chủ đang bận. Bạn thử lại sau ít phút nhé.');
  return j;
}
const giai = async (b64: string) => new Response(new Blob([Uint8Array.from(atob(b64), (c) => c.charCodeAt(0))]).stream().pipeThrough(new DecompressionStream('gzip'))).text();

const coFont = (id: string) => SAN.some((f) => f.id === id), TAM = 'gf-bevietnampro-400';
const phong = new Map<string, Promise<PhongChu>>();
function layPhong(id: string): Promise<PhongChu> {
  let p = phong.get(id);
  if (!p) {
    p = (async () => {
      const f = SAN.find((q) => q.id === id)!, [{ PhongChu }, b] = await Promise.all([import('../loi/chu'), fetch(`/ds-file/font/${f.tep}`).then((r) => { if (!r.ok) throw new Error(); return r.arrayBuffer(); })]);
      return new PhongChu(b, { wght: f.wght });
    })();
    phong.set(id, p);
    p.catch(() => phong.delete(id));
  }
  return p;
}
/** Font của xưởng không gửi ra ngoài: chữ mới tạm hiện bằng Be Vietnam Pro, Davis dựng lại đúng font. */
async function dung(d: DangChu): Promise<DangChu> {
  const [p, { dungChu }] = await Promise.all([layPhong(coFont(d.font.id) ? d.font.id : TAM), import('../loi/chu')]);
  return { ...d, duong: dungChu(p, d).duong };
}

export function moXemDemo(o: HTMLElement, st: Studio) {
  if (!document.getElementById('xd-css')) { const s = document.createElement('style'); s.id = 'xd-css'; s.textContent = CSS; document.head.append(s); }
  const $ = <T extends HTMLElement = HTMLElement>(s: string) => o.querySelector<T>(s)!;
  const da = docMauDa(st.leathers);
  let ve = '';
  try { ve = sessionStorage.getItem(VE) ?? ''; } catch { /* máy không cho nhớ */ }
  const nhoVe = (v: string) => { ve = v; try { if (v) sessionStorage.setItem(VE, v); else sessionStorage.removeItem(VE); } catch { /* máy không cho nhớ */ } };

  function manVao(loi = '') {
    o.innerHTML = `<div class="pg-in xd-vao"><section><span class="eyebrow">Dành cho khách đang đặt hàng</span><h1>Xem demo đơn hàng của bạn</h1>
<p class="lead">Đây là nơi khách hàng của Davis xem, chỉnh và xác nhận bản demo khắc laser trước khi Davis làm sản phẩm.</p>
<p class="lead">Bạn chưa đặt hàng? Mời bạn xem <button class="xd-lk" data-view-go="gallery">Bộ sưu tập</button> những sản phẩm đã khắc.</p></section>
<form class="xd-the" novalidate><label>Số điện thoại đặt hàng<input id="xsdt" type="tel" inputmode="tel" autocomplete="tel" maxlength="20" required></label>
<label>Mã đơn hàng<input id="xma" type="text" autocomplete="off" autocapitalize="characters" spellcheck="false" maxlength="40" required></label>
<p class="xd-nho">Mã đơn nằm trong tin nhắn Davis gửi khi xác nhận đơn hàng.</p><p class="xd-loi" role="alert"${loi ? '' : ' hidden'}>${thoat(loi)}</p><button class="btn pri" type="submit">Xem demo</button></form></div>`;
    $('[data-view-go]').onclick = () => { location.hash = 'bo-suu-tap'; };
    const f = $<HTMLFormElement>('form');
    f.onsubmit = async (e) => {
      e.preventDefault();
      const sdt = $<HTMLInputElement>('#xsdt').value, ma = $<HTMLInputElement>('#xma').value, l = $('.xd-loi'), n = $<HTMLButtonElement>('form .btn');
      l.hidden = true;
      if (sdt.replace(/\D/g, '').length < 9 || ma.trim().length < 2) { l.textContent = 'Bạn nhập đủ số điện thoại và mã đơn nhé.'; l.hidden = false; return; }
      n.disabled = true; n.textContent = 'Đang mở…';
      try { const r = await goi({ viec: 'vao', sdt, ma }); nhoVe(r.ve!); await manDon(r.don); } catch (x) { l.textContent = x instanceof Loi ? x.message : 'Chưa mở được bản vẽ. Bạn nhắn Davis giúp nhé.'; l.hidden = false; n.disabled = false; n.textContent = 'Xem demo'; }
    };
  }
  const thoatDon = (loi = '') => { nhoVe(''); manVao(loi); };
  async function taiLai() {
    try { await manDon((await goi({ viec: 'xem', ve })).don); } catch (x) { if (x instanceof Loi && x.ma !== 'hetphien') manVao(x.message); else thoatDon(x instanceof Loi ? x.message : ''); }
  }
  const gio = (l: number) => new Date(l).toLocaleString('vi-VN', { hour: '2-digit', minute: '2-digit', day: '2-digit', month: '2-digit', year: 'numeric' });
  const dau = (d: Don, tt: string) => `<div class="xd-dau"><div><span class="eyebrow">Đơn ${thoat(d.ma)}</span><h1>${d.khach ? `Demo của ${thoat(d.khach)}` : 'Demo của bạn'}</h1><p class="xd-tt">${tt}</p></div><button class="btn" id="xra">Xem đơn khác</button></div>`;

  async function manDon(d: Don) {
    if (!d.b) {
      o.innerHTML = `<div class="pg-in xd">${dau(d, d.tt === 'cansua' ? 'Davis đang chỉnh theo yêu cầu của bạn' : 'Davis đang thiết kế')}<div class="empty"><p>${d.tt === 'cansua' ? 'Davis đã nhận yêu cầu và đang chỉnh lại demo. Khi có bản mới Davis sẽ nhắn bạn vào đây xem.' : 'Demo của bạn đang được thiết kế. Khi xong Davis sẽ nhắn bạn vào đây xem.'}</p>${d.web?.ghiChu ? `<p class="xd-trich">Yêu cầu bạn đã gửi lúc ${gio(d.web.luc)}:<br>${thoat(d.web.ghiChu)}</p>` : ''}<button class="btn" id="xlai">Tải lại</button></div></div>`;
      $('#xra').onclick = () => thoatDon(); $('#xlai').onclick = () => void taiLai();
      return;
    }
    const goc = docSvg(await giai(d.b)), sua0 = d.sua ?? suaRong(), chi = d.tt !== 'dagui', mau = timMauDa(da, d.mauDa);
    let sua = sua0, hinh = await apSua(goc, sua, dung), chon = '', kieu = XAM, anhGui: { b: string; url: string } | null = null, luot = 0;
    const cumGoc = cumKhac(goc), k0 = khungCua(hinh.filter((h) => !h.an)) ?? { x: 0, y: 0, w: 100, h: 100 }, le = Math.max(k0.w, k0.h) * 0.08, khung: Khung = { x: k0.x - le, y: k0.y - le, w: k0.w + 2 * le, h: k0.h + 2 * le };
    const tt = d.tt === 'dagui' ? 'Mời bạn kiểm tra và xác nhận' : d.web?.viec === 'chot' ? `Bạn đã xác nhận demo lúc ${gio(d.web.luc)}` : 'Demo đã được chốt';
    o.innerHTML = `<div class="pg-in xd">${dau(d, tt)}<div class="xd-khung"><div class="xd-trai"><div class="xd-ve" id="xve" aria-label="Bản demo"></div>
<div class="xd-duoi"><span>${d.mauDa ? `Màu da: <b>${thoat(d.mauDa)}</b>` : ''}</span>${mau ? '<span class="xd-doi" role="group" aria-label="Cách hiện"><button data-kieu="da">Màu da</button><button data-kieu="xam">Nét rõ</button></span>' : ''}</div>
<p class="xd-nho">Màu da và màu nét khắc thật có thể chênh một chút so với màn hình.</p></div>
<div class="xd-ben">${chi ? `<div class="xd-the"><b>${d.tt === 'dacat' ? 'Davis đang làm sản phẩm' : 'Davis đã nhận xác nhận của bạn'}</b><p class="xd-nho">Nội dung khắc đã khóa để làm đúng bản bạn chốt. Có vấn đề gấp, bạn nhắn Davis ngay nhé.</p></div>` : `<div class="xd-the" id="xsua"></div>
<div class="xd-the"><label>Yêu cầu khác cho Davis<textarea id="xgc" rows="3" maxlength="1000" placeholder="Ví dụ: đổi logo theo ảnh gửi kèm, cho chữ sát mép dưới hơn"></textarea></label><label class="btn xd-tep"><input type="file" id="xanh" accept="image/*" hidden>Gửi kèm ảnh, logo</label><div id="xanhx"></div><button class="btn" id="xgui">Gửi yêu cầu sửa</button></div>
<div class="xd-the xd-chot"><label class="xd-tich"><input type="checkbox" id="xdy"><span>Tôi đã <b>kiểm tra kĩ</b> và <b>xác nhận</b> nội dung demo. Sau khi xác nhận, Davis xin phép <b>không chịu trách nhiệm</b> với sai sót trong nội dung.</span></label><button class="btn pri" id="xchot" disabled>Xác nhận demo</button></div>`}
<p class="xd-loi" role="alert" id="xloi" hidden></p></div></div></div>`;
    $('#xra').onclick = () => { if (!daSua() || confirm('Phần bạn vừa chỉnh chưa gửi. Vẫn thoát?')) thoatDon(); };
    const loi = (s: string) => { $('#xloi').textContent = s; $('#xloi').hidden = !s; if (s) $('#xloi').scrollIntoView({ block: 'nearest' }); };
    const gc = () => $<HTMLTextAreaElement>('#xgc').value.trim(), daSua = () => !chi && (!!gc() || !!anhGui || sua.doi.length + sua.them.length > 0);

    /** Số mm ứng với một điểm ảnh trên màn hình, kể cả khi hình bị thu cho vừa chiều cao. */
    const tiLe = (s: SVGSVGElement) => { const m = s.getScreenCTM(); return m?.a ? 1 / m.a : khung.w / 600; };
    function hien() {
      const v = $('#xve');
      if (!v) return;
      v.innerHTML = svgDemo(hinh, kieu, 1000, khung).svg;
      const s = v.querySelector('svg')!;
      s.removeAttribute('width'); s.removeAttribute('height');
      o.querySelectorAll<HTMLElement>('[data-kieu]').forEach((b) => b.setAttribute('aria-pressed', String((b.dataset.kieu === 'xam') === (kieu === XAM))));
      if (chi) return;
      // Vùng bấm và khung chọn của từng phần khắc, đủ to để bấm bằng ngón tay.
      const toi = 40 * tiLe(s);
      for (const [k, ds] of cumKhac(hinh)) {
        const q = khungCua(ds)!, dw = Math.max(0, toi - q.w) / 2, dh = Math.max(0, toi - q.h) / 2, r = document.createElementNS('http://www.w3.org/2000/svg', 'rect');
        for (const [a, b] of Object.entries({ x: q.x - dw - toi * 0.08, y: q.y - dh - toi * 0.08, width: q.w + 2 * dw + toi * 0.16, height: q.h + 2 * dh + toi * 0.16, 'vector-effect': 'non-scaling-stroke' })) r.setAttribute(a, String(b));
        r.setAttribute('class', 'xd-vung' + (k === chon ? ' on' : ''));
        r.dataset.k = k;
        s.append(r);
      }
    }
    const them = (k: string) => (k.startsWith(KHOA_THEM) ? sua.them[+k.slice(KHOA_THEM.length)] : undefined);
    const doiCua = (k: string): DoiKhac => sua.doi.find((x) => x.k === k) ?? { k, dx: 0, dy: 0, ti: 1, xoay: 0 };
    async function ap() {
      const l = ++luot;
      try { const m = await apSua(goc, sua, dung); if (l !== luot) return; hinh = m; loi(''); } catch { if (l === luot) loi('Kiểu chữ này không viết được nội dung bạn nhập. Bạn chọn kiểu khác nhé.'); return; }
      hien(); nhac();
    }
    function dat(k: string, p: Partial<DoiKhac>) {
      const c = doiCua(k), n = { ...c, ...p };
      if (n.nd !== undefined && !n.font) n.tam = !coFont((cumGoc.get(k)![0].dang as DangChu).font.id); else delete n.tam;
      const giu = n.dx || n.dy || n.ti !== 1 || n.xoay || n.bo || n.nd !== undefined || n.font;
      sua = { ...sua, doi: [...sua.doi.filter((x) => x.k !== k), ...(giu ? [n] : [])] };
      void ap();
    }
    const datThem = (k: string, p: Partial<SuaKhach['them'][0]>) => { const i = +k.slice(KHOA_THEM.length); sua = { ...sua, them: sua.them.map((t, j) => (j === i ? { ...t, ...p } : t)) }; void ap(); };
    const dich = (k: string, x: number, y: number) => { const t = them(k); if (t) datThem(k, { x: t.x + x, y: t.y + y }); else { const c = doiCua(k); dat(k, { dx: c.dx + x, dy: c.dy + y }); } };

    /** Nhắc khi phần khắc ra ngoài sản phẩm hoặc đè lỗ khâu. Chỉ nhắc, không chặn. */
    function nhac() {
      const e = o.querySelector<HTMLElement>('#xnhac');
      if (!e) return;
      const cat = hinh.filter((h) => !h.an && h.mau !== 'xanh' && h.dang.loai !== 'chu').flatMap((h) => thanhDuong(h.dang)).filter((p) => p.kin), vai = phanVai(cat);
      const kh = cat.map((p) => khungCua([{ id: '', ten: '', mau: 'den', dang: { loai: 'duong', duong: [p] } }])!), mieng = kh.filter((_, i) => vai[i] === 'mieng'), lo = kh.filter((_, i) => vai[i] === 'cham');
      let ra = false, de = false;
      const da0 = new Set([...sua.doi.map((x) => x.k), ...sua.them.map((_, i) => KHOA_THEM + i)]);
      for (const [k, ds] of cumKhac(hinh)) {
        if (!da0.has(k)) continue;
        const q = khungCua(ds)!;
        if (mieng.length && !mieng.some((m) => q.x >= m.x && q.y >= m.y && q.x + q.w <= m.x + m.w && q.y + q.h <= m.y + m.h)) ra = true;
        else if (lo.some((m) => m.x < q.x + q.w && q.x < m.x + m.w && m.y < q.y + q.h && q.y < m.y + m.h)) de = true;
      }
      const tam = sua.doi.some((x) => x.tam);
      e.innerHTML = [ra && 'Có phần khắc đang nằm ra ngoài sản phẩm.', de && 'Có phần khắc đang chạm vào đường khâu.', tam && 'Kiểu chữ gốc là kiểu riêng của Davis nên chữ mới đang hiện tạm bằng kiểu khác. Bạn bấm Gửi yêu cầu sửa, Davis dựng lại đúng kiểu rồi gửi bạn xem.'].filter(Boolean).map((s) => `<p>${s}</p>`).join('');
      e.hidden = !e.innerHTML;
      nutChot();
    }
    const nutChot = () => { const n = o.querySelector<HTMLButtonElement>('#xchot'); if (n) n.disabled = !$<HTMLInputElement>('#xdy').checked; };

    function bangSua() {
      const e = o.querySelector<HTMLElement>('#xsua');
      if (!e) return;
      const t = them(chon), g = cumGoc.get(chon), h0 = g?.length === 1 && g[0].dang.loai === 'chu' ? (g[0].dang as DangChu) : undefined, c = doiCua(chon), laChu = !!t || !!h0;
      const nd = t?.nd ?? c.nd ?? h0?.nd ?? '', f = t?.font.id ?? c.font?.id ?? h0?.font.id ?? '';
      const fo = [...SAN].sort((a, b) => a.ho.localeCompare(b.ho) || Number(a.dam) - Number(b.dam)).filter((x) => x.duDau);
      e.innerHTML = `<b>Chỉnh phần khắc</b>${!chon ? `<p class="xd-nho">${cumGoc.size ? 'Bấm vào chữ hoặc hình khắc trên demo để sửa nội dung, kéo để dời chỗ.' : 'Demo này chưa có phần khắc nào chỉnh được. Bạn ghi yêu cầu ở ô bên dưới nhé.'}</p>` : c.bo ? '<p class="xd-nho">Phần này đã bỏ.</p>' : `${laChu ? `<label>Nội dung<textarea id="xnd" rows="2" maxlength="200">${thoat(nd)}</textarea></label><label>Kiểu chữ<select id="xfont">${coFont(f) ? '' : `<option value="">${thoat(h0?.font.ten ?? 'Kiểu của Davis')} (kiểu của Davis)</option>`}${fo.map((x) => `<option value="${x.id}"${x.id === f ? ' selected' : ''}>${thoat(x.ho)}${x.dam ? ' đậm' : ''}${x.nghieng ? ' nghiêng' : ''}</option>`).join('')}</select></label>` : ''}
<div class="xd-nut"><button class="btn" data-to="0.92" aria-label="Nhỏ lại">Nhỏ lại</button><button class="btn" data-to="1.08" aria-label="To ra">To ra</button><button class="btn" data-xoay="-5">Xoay trái</button><button class="btn" data-xoay="5">Xoay phải</button></div>
<div class="xd-nut"><button class="btn" data-dich="-1,0" aria-label="Sang trái">←</button><button class="btn" data-dich="1,0" aria-label="Sang phải">→</button><button class="btn" data-dich="0,-1" aria-label="Lên trên">↑</button><button class="btn" data-dich="0,1" aria-label="Xuống dưới">↓</button></div>`}
<div class="xd-nut">${chon ? `<button class="btn" id="xbo">${t ? 'Xóa chữ này' : c.bo ? 'Lấy lại phần này' : 'Bỏ phần này'}</button>${!t && sua.doi.some((x) => x.k === chon) && !c.bo ? '<button class="btn" id="xgoc">Về như ban đầu</button>' : ''}` : ''}<button class="btn" id="xthem">Thêm chữ</button></div><div class="xd-canh" id="xnhac" hidden></div>`;
      const q = <T extends HTMLElement>(s: string) => e.querySelector<T>(s);
      const nt = q<HTMLTextAreaElement>('#xnd'), sf = q<HTMLSelectElement>('#xfont');
      let cho = 0;
      if (nt) nt.oninput = () => { clearTimeout(cho); const k = chon; cho = window.setTimeout(() => { const v = nt.value.replace(/\s+$/, ''); if (!v.trim()) return loi('Chữ đang trống. Muốn bỏ hẳn thì bấm nút bỏ.'); if (them(k)) datThem(k, { nd: v }); else dat(k, { nd: v === h0!.nd ? undefined : v }); }, 250); };
      if (sf) sf.onchange = () => { const x = SAN.find((y) => y.id === sf.value), n = x && { id: x.id, ten: x.ho }; if (t) datThem(chon, { font: n! }); else dat(chon, { font: n && n.id !== h0!.font.id ? n : undefined }); };
      e.querySelectorAll<HTMLElement>('[data-to]').forEach((b) => { b.onclick = () => { const m = +b.dataset.to!, x = them(chon); if (x) datThem(chon, { co: Math.min(200, Math.max(0.5, x.co * m)) }); else dat(chon, { ti: Math.min(10, Math.max(0.1, doiCua(chon).ti * m)) }); }; });
      e.querySelectorAll<HTMLElement>('[data-xoay]').forEach((b) => { b.onclick = () => { const m = +b.dataset.xoay!, x = them(chon); if (x) datThem(chon, { xoay: (x.xoay + m) % 360 }); else dat(chon, { xoay: (doiCua(chon).xoay + m) % 360 }); }; });
      e.querySelectorAll<HTMLElement>('[data-dich]').forEach((b) => { b.onclick = () => { const [x, y] = b.dataset.dich!.split(',').map(Number), bu = Math.max(khung.w, khung.h) / 200; dich(chon, x * bu, y * bu); }; });
      const bo = q('#xbo'), ve0 = q('#xgoc');
      if (bo) bo.onclick = () => { if (t) { const i = +chon.slice(KHOA_THEM.length); sua = { ...sua, them: sua.them.filter((_, j) => j !== i) }; chon = ''; void ap(); } else dat(chon, { bo: c.bo ? undefined : true }); bangSua(); };
      if (ve0) ve0.onclick = () => { sua = { ...sua, doi: sua.doi.filter((x) => x.k !== chon) }; void ap(); bangSua(); };
      q('#xthem')!.onclick = () => {
        if (sua.them.length >= 20) return loi('Bạn đã thêm nhiều chữ rồi. Phần còn lại bạn ghi vào ô yêu cầu nhé.');
        sua = { ...sua, them: [...sua.them, { nd: 'Chữ mới', font: { id: TAM, ten: 'Be Vietnam Pro' }, co: +(Math.min(k0.w, k0.h) / 14).toFixed(2), x: k0.x + k0.w / 2, y: k0.y + k0.h / 2, xoay: 0 }] };
        chon = KHOA_THEM + (sua.them.length - 1);
        void ap(); bangSua();
        const n = o.querySelector<HTMLTextAreaElement>('#xnd'); n?.focus(); n?.select();
      };
      nhac();
    }

    // Kéo phần khắc
    if (!chi) {
      const v = $('#xve');
      let keo: { k: string; x: number; y: number; ti: number; dx: number; dy: number; id: number } | null = null;
      v.onpointerdown = (e) => {
        const r = (e.target as Element).closest<SVGElement>('.xd-vung'), k = r?.dataset.k ?? '';
        if (k !== chon) { chon = k; hien(); bangSua(); }
        if (!k) return;
        keo = { k, x: e.clientX, y: e.clientY, ti: tiLe(v.querySelector('svg')!), dx: 0, dy: 0, id: e.pointerId };
        v.setPointerCapture(e.pointerId);
      };
      v.onpointermove = (e) => {
        if (!keo || e.pointerId !== keo.id) return;
        keo.dx = (e.clientX - keo.x) * keo.ti; keo.dy = (e.clientY - keo.y) * keo.ti;
        v.querySelectorAll<SVGElement>('[data-k]').forEach((g) => { if (g.dataset.k === keo!.k) g.setAttribute('transform', `translate(${keo!.dx} ${keo!.dy})`); });
      };
      v.onpointerup = v.onpointercancel = (e) => {
        const q = keo; keo = null;
        if (!q) return;
        if (e.type === 'pointerup' && Math.hypot(q.dx, q.dy) > 3 * q.ti) dich(q.k, q.dx, q.dy); else hien();
      };
      $<HTMLInputElement>('#xanh').onchange = async (e) => {
        const t = e.target as HTMLInputElement, f = t.files?.[0];
        t.value = '';
        if (!f) return;
        try { anhGui = await nenAnh(f); $('#xanhx').innerHTML = `<div class="xd-anh"><img src="${anhGui.url}" alt="Ảnh gửi kèm"><button class="btn" type="button">Bỏ ảnh</button></div>`; $('#xanhx button').onclick = () => { anhGui = null; $('#xanhx').innerHTML = ''; }; loi(''); } catch { loi('Không đọc được ảnh này. Bạn thử ảnh JPG hoặc PNG nhé.'); }
      };
      $('#xdy').onchange = nutChot;
      let ban = false;
      const gui = async (viec: 'sua' | 'chot') => {
        if (ban) return;
        loi('');
        if (viec === 'chot' && (gc() || anhGui || sua.doi.some((x) => x.tam))) return loi('Bạn còn yêu cầu cần Davis chỉnh nên chưa xác nhận được. Bạn bấm Gửi yêu cầu sửa trước nhé.');
        if (viec === 'sua' && !daSua()) return loi('Bạn chưa ghi yêu cầu hoặc chỉnh gì.');
        if (viec === 'chot' && !confirm(`Xác nhận demo đơn ${d.ma}?\n\nSau khi xác nhận, Davis sẽ cắt và khắc theo đúng bản này, không đổi được nữa.`)) return;
        const n = $<HTMLButtonElement>(viec === 'chot' ? '#xchot' : '#xgui'), chu = n.textContent;
        ban = true; n.disabled = true; n.textContent = 'Đang gửi…';
        try {
          const r = await goi({ viec, ve, ban: d.ban, sua, ghiChu: gc(), anh: anhGui?.b, ...(viec === 'chot' ? { dongY: true } : {}) });
          await manDon(r.don);
          window.scrollTo(0, 0);
        } catch (x) {
          n.disabled = false; n.textContent = chu; ban = false;
          if (x instanceof Loi && x.ma === 'hetphien') return thoatDon(x.message);
          loi(x instanceof Loi ? x.message : 'Chưa gửi được. Bạn thử lại nhé.');
          if (x instanceof Loi && (x.ma === 'doi' || x.ma === 'dachot')) { const b = document.createElement('button'); b.className = 'btn'; b.textContent = 'Xem bản mới'; b.onclick = () => void taiLai(); $('#xloi').append(b); }
        }
      };
      $('#xgui').onclick = () => void gui('sua');
      $('#xchot').onclick = () => void gui('chot');
      bangSua();
    }
    o.querySelectorAll<HTMLElement>('[data-kieu]').forEach((b) => { b.onclick = () => { if (b.dataset.kieu === 'xam') { kieu = XAM; hien(); } else void phuDa(mau!); }; });
    async function phuDa(m: MauDa) { try { kieu = await kieuDa(m); } catch { kieu = XAM; } if ($('#xve')) hien(); }
    hien();
    if (mau) void phuDa(mau);
  }

  if (ve) { o.innerHTML = '<div class="pg-in"><p class="muted" style="padding:44px 0">Đang mở demo…</p></div>'; void taiLai(); } else manVao();
}

/** Thu nhỏ ảnh khách gửi còn dưới 900 KB. Dựng lại qua canvas nên bỏ luôn vị trí chụp ghi trong ảnh. */
async function nenAnh(f: File): Promise<{ b: string; url: string }> {
  const u = URL.createObjectURL(f);
  try {
    const i = new Image();
    i.src = u;
    await i.decode();
    for (const canh of [1600, 1200, 800]) {
      const t = Math.min(1, canh / Math.max(i.naturalWidth, i.naturalHeight)), c = document.createElement('canvas');
      c.width = Math.max(1, Math.round(i.naturalWidth * t)); c.height = Math.max(1, Math.round(i.naturalHeight * t));
      const g = c.getContext('2d')!;
      g.fillStyle = '#fff'; g.fillRect(0, 0, c.width, c.height); g.drawImage(i, 0, 0, c.width, c.height);
      const url = c.toDataURL('image/jpeg', 0.85), b = url.slice(url.indexOf(',') + 1);
      if (b.length < 1_150_000) return { b, url };
    }
    throw new Error();
  } finally { URL.revokeObjectURL(u); }
}
