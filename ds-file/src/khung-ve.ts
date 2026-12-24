// Vùng vẽ: thước, lưới, phóng to, bắt điểm. Từng công cụ nằm trong cong-cu/.
import { cach2, ganNhat, khungCua, khungDang, netGay, nho, thanhDuong, trongDaGiac, type Dang, type Diem, type DuongCon, type Hinh, type Khung } from '../../loi/hinh-hoc';
import { bv, duongHo } from './ban-ve';
import { $, soVn, veHinh } from './chung';

export interface CongCu {
  /** Nhấn chuột. Trả false nếu không bắt đầu kéo. */
  xuong(p: Diem, ev: PointerEvent, bam: Element): void;
  keo?(p: Diem, ev: PointerEvent): void;
  tha?(ev: PointerEvent): void;
  /** Di chuột khi không nhấn. */
  di?(p: Diem, ev: PointerEvent): void;
  dup?(p: Diem): void;
  /** Trả true nếu đã dùng phím. */
  phim?(phim: string, ev: KeyboardEvent): boolean;
  /** Phần vẽ thêm, toạ độ màn hình. */
  lop?(): string;
  bo?(): void;
  contro?: string;
}
export type TenCongCu = 'chon' | 'nut' | 'but' | 'cn' | 'tron' | 'dagiac' | 'do';
export const congCu = {} as Record<TenCongCu, CongCu>;
export const ve = { congCu: 'chon' as TenCongCu, luoi: true, bat: true, canh: 6 };
export const THUOC = 28;
export const nhin = { k: 4, gx: 60, gy: 60 };
/** Hình đang kéo dở và phần xem trước, chưa ghi vào lịch sử. */
export const tam = { hinh: null as Hinh[] | null, xem: null as DuongCon[] | null };
export const datTam = (h: Hinh[] | null) => { tam.hinh = h; veKhung(); };
let phimCach = false, dau: { p: Diem; ten: string } | null = null;

const el = () => $<HTMLElement>('#khung');
export const px = (p: Diem): Diem => ({ x: p.x * nhin.k + nhin.gx, y: p.y * nhin.k + nhin.gy });
export const mm = (q: Diem): Diem => ({ x: (q.x - nhin.gx) / nhin.k, y: (q.y - nhin.gy) / nhin.k });
export const tron1 = (n: number) => Math.round(n * 10) / 10;

export function vuaKhung(khung: Khung | null = khungCua(bv.hinh.filter((h) => !h.an))) {
  const b = khung ?? { x: 0, y: 0, w: 200, h: 150 }, W = el().clientWidth - THUOC, H = el().clientHeight - THUOC;
  if (W < 50 || H < 50) return;
  nhin.k = Math.min(60, Math.max(0.05, Math.min(W / Math.max(b.w, 1), H / Math.max(b.h, 1)) * 0.85));
  nhin.gx = THUOC + W / 2 - (b.x + b.w / 2) * nhin.k;
  nhin.gy = THUOC + H / 2 - (b.y + b.h / 2) * nhin.k;
  veKhung();
}
export function phong(ti: number, x = el().clientWidth / 2, y = el().clientHeight / 2) {
  const moi = Math.min(400, Math.max(0.05, nhin.k * ti));
  nhin.gx = x - ((x - nhin.gx) * moi) / nhin.k;
  nhin.gy = y - ((y - nhin.gy) * moi) / nhin.k;
  nhin.k = moi;
  veKhung();
}

// ---- Bắt điểm
const diemBat = nho((d: Dang): { p: Diem; ten: string }[] => {
  const k = khungDang(d), ra = [{ p: { x: k.x + k.w / 2, y: k.y + k.h / 2 }, ten: 'Tâm' }];
  if (d.loai === 'lo') return ra;
  for (const q of thanhDuong(d)) {
    let c = q.dau;
    ra.push({ p: c, ten: 'Điểm nút' });
    for (const s of q.doan) {
      if (s.loai === 'L') ra.push({ p: { x: (c.x + s.d.x) / 2, y: (c.y + s.d.y) / 2 }, ten: 'Trung điểm' });
      ra.push({ p: s.d, ten: 'Điểm nút' });
      c = s.d;
    }
  }
  return ra;
});
const hien = (h: Hinh) => !h.an;
/** Đưa điểm về chỗ bắt gần nhất; không có thì làm tròn 0,1 mm. */
export function batDiem(p: Diem, bo: (h: Hinh) => boolean = () => false, them: Diem[] = []): Diem {
  dau = null;
  const tuDo = { x: tron1(p.x), y: tron1(p.y) };
  if (!ve.bat) return tuDo;
  let gan = 9 / nhin.k;
  const thu = (q: Diem, ten: string) => { const d = cach2(p, q); if (d < gan) { gan = d; dau = { p: q, ten }; } };
  them.forEach((q) => thu(q, 'Điểm nút'));
  const ds = bv.hinh.filter((h) => hien(h) && !bo(h));
  for (const h of ds) for (const q of diemBat(h.dang)) thu(q.p, q.ten);
  if (dau) return (dau as { p: Diem }).p;
  gan = 6 / nhin.k;
  for (const h of ds) {
    const k = khungDang(h.dang);
    if (h.dang.loai === 'lo' || p.x < k.x - gan || p.y < k.y - gan || p.x > k.x + k.w + gan || p.y > k.y + k.h + gan) continue;
    for (const q of netGay(h.dang)) thu(ganNhat(p, q.diem).diem, 'Trên nét');
  }
  if (dau) return (dau as { p: Diem }).p;
  if (ve.luoi) thu({ x: Math.round(p.x / 10) * 10, y: Math.round(p.y / 10) * 10 }, 'Lưới');
  return dau ? (dau as { p: Diem }).p : tuDo;
}
/** Khi dời cả khối: thử bắt 9 điểm mốc của khung, trả về độ dời. */
export function batKhoi(b: Khung, dx: number, dy: number, bo: (h: Hinh) => boolean): Diem {
  dau = null;
  const tuDo = { x: tron1(b.x + dx) - b.x, y: tron1(b.y + dy) - b.y };
  if (!ve.bat) return tuDo;
  const moc = [0, 0.5, 1].flatMap((u) => [0, 0.5, 1].map((v) => ({ x: b.x + b.w * u, y: b.y + b.h * v })));
  let gan = 8 / nhin.k, ra = tuDo;
  const thu = (q: Diem, ten: string) => { for (const m of moc) { const d = Math.max(Math.abs(m.x + dx - q.x), Math.abs(m.y + dy - q.y)); if (d < gan) { gan = d; dau = { p: q, ten }; ra = { x: q.x - m.x, y: q.y - m.y }; } } };
  for (const h of bv.hinh) if (hien(h) && !bo(h)) for (const q of diemBat(h.dang)) thu(q.p, q.ten);
  return ra;
}
export const boBat = () => { dau = null; };

/** Bấm gần nét thì chọn hình đó; bấm bên trong thì chọn hình kín nhỏ nhất chứa điểm. */
export function trung(p: Diem): Hinh | undefined {
  const d = 6 / nhin.k;
  let gan: Hinh | undefined, kc = d, trong: Hinh | undefined, dt = Infinity;
  for (let i = bv.hinh.length - 1; i >= 0; i--) {
    const h = bv.hinh[i], k = khungDang(h.dang);
    if (h.an || h.khoa || p.x < k.x - d || p.y < k.y - d || p.x > k.x + k.w + d || p.y > k.y + k.h + d) continue;
    const net = netGay(h.dang), lo = h.dang.loai === 'lo' ? h.dang.dia / 2 : 0;
    for (const q of net) { const x = ganNhat(p, q.diem).d - lo; if (x < kc) { kc = x; gan = h; } }
    if (!lo && k.w * k.h < dt && net.filter((q) => q.kin && trongDaGiac(p, q.diem)).length % 2) { trong = h; dt = k.w * k.h; }
  }
  return gan ?? trong;
}

// ---- Vẽ
export const nhanMm = (x: number, y: number, chu: string, mau = '#1a5fd0') =>
  `<text x="${x}" y="${y}" text-anchor="middle" font-size="14" font-weight="600" fill="${mau}" stroke="#fff" stroke-width="4" paint-order="stroke">${chu}</text>`;
export function veKhung() {
  const e = el();
  if (!e) return;
  const W = e.clientWidth, H = e.clientHeight, { k, gx, gy } = nhin;
  const ds = (tam.hinh ?? bv.hinh).filter(hien);
  const buoc = [1, 2, 5, 10, 20, 50, 100, 200, 500].find((n) => n * k >= 7) ?? 1000;
  const nhan = [1, 2, 5, 10, 20, 50, 100, 200, 500, 1000].find((n) => n >= buoc && n * k >= 55) ?? 2000;
  let vach = '', so = '', luoi = '';
  for (let i = Math.ceil((THUOC - gx) / k / buoc) * buoc; i * k + gx < W; i += buoc) {
    const x = i * k + gx, to = i % nhan === 0;
    vach += `M${x} ${THUOC}v${to ? -10 : -5}`;
    if (to) so += `<text x="${x + 3}" y="12">${i}</text>`;
  }
  for (let i = Math.ceil((THUOC - gy) / k / buoc) * buoc; i * k + gy < H; i += buoc) {
    const y = i * k + gy, to = i % nhan === 0;
    vach += `M${THUOC} ${y}h${to ? -10 : -5}`;
    if (to) so += `<text transform="translate(12 ${y - 3}) rotate(-90)">${i}</text>`;
  }
  if (ve.luoi && k >= 0.6) {
    for (let x = Math.ceil(-gx / k / 10) * 10; x * k + gx < W; x += 10) luoi += `M${x * k + gx} 0V${H}`;
    for (let y = Math.ceil(-gy / k / 10) * 10; y * k + gy < H; y += 10) luoi += `M0 ${y * k + gy}H${W}`;
  }
  const ho = tam.hinh ? '' : duongHo().filter((o) => o.mm > 0).map((o) => {
    const a = px(o.p.dau), b = px(o.p.doan[o.p.doan.length - 1].d), r = Math.max(9, cach2(a, b) / 2 + 6), x = (a.x + b.x) / 2, y = (a.y + b.y) / 2;
    return r > 60 ? [a, b].map((q) => `<circle cx="${q.x}" cy="${q.y}" r="9" fill="none" stroke="#c2410c" stroke-width="2"/>`).join('') + nhanMm(x, y, `Hở ${soVn(o.mm)} mm`, '#a93a0a')
      : `<circle cx="${x}" cy="${y}" r="${r}" fill="none" stroke="#c2410c" stroke-width="2"/>` + nhanMm(x, y - r - 6, `Hở ${soVn(o.mm)} mm`, '#a93a0a');
  }).join('');
  const xem = tam.xem ? veHinh({ id: '', ten: '', mau: 'do', dang: { loai: 'duong', duong: tam.xem } }, '#1a5fd0') : '';
  let bat = '';
  if (dau) { const q = px(dau.p); bat = `<path d="M${q.x - 6} ${q.y - 6}l12 12m0 -12l-12 12" stroke="#c2410c" stroke-width="1.8"/><text x="${q.x + 11}" y="${q.y - 9}" font-size="12" fill="#a93a0a" stroke="#fff" stroke-width="3" paint-order="stroke">${dau.ten}</text>`; }
  e.style.cursor = phimCach ? 'grab' : congCu[ve.congCu].contro ?? 'crosshair';
  e.innerHTML = `<svg role="img" aria-label="Vùng vẽ, ${ds.length} hình"><path d="${luoi}" stroke="#e3e6e8"/>`
    + `<g transform="translate(${gx} ${gy}) scale(${k})">${ds.map((h) => veHinh(h)).join('')}${xem}</g>${ho}${congCu[ve.congCu].lop?.() ?? ''}${bat}`
    + `<path d="M0 0H${W}V${THUOC}H${THUOC}V${H}H0z" fill="#f1f3f4"/><path d="M0 ${THUOC}H${W}M${THUOC} 0V${H}${vach}" stroke="#7b838a" fill="none"/><g font-size="11" fill="#4d545a">${so}</g></svg>`;
}

export function ganKhung() {
  const e = el();
  const cho = (ev: MouseEvent) => { const r = e.getBoundingClientRect(); return { x: ev.clientX - r.left, y: ev.clientY - r.top }; };
  let keo: CongCu | 'trang' | null = null, cu = { x: 0, y: 0 };
  // Gộp các lần di chuột trong một khung hình cho mượt.
  let cho1: (() => void) | null = null, hen = 0;
  const gop = (f: () => void) => { cho1 = f; hen ||= requestAnimationFrame(xa); };
  const xa = () => { if (hen) cancelAnimationFrame(hen); hen = 0; const f = cho1; cho1 = null; f?.(); };

  // Vẽ lại giữa hai lần bấm làm trình duyệt không báo bấm đúp, nên phải tự nhận.
  let bamCu = { t: -1e9, x: 0, y: 0 }, dup = false;
  const gan = (q: Diem) => Math.hypot(q.x - bamCu.x, q.y - bamCu.y) < 5;
  e.onpointerdown = (ev) => {
    if (keo || ev.button > 1) return;
    xa();
    (document.activeElement as HTMLElement | null)?.blur?.();
    const q = cho(ev);
    e.setPointerCapture(ev.pointerId);
    if (ev.button === 1 || phimCach) { ev.preventDefault(); keo = 'trang'; cu = { x: q.x - nhin.gx, y: q.y - nhin.gy }; return; }
    dup = ev.timeStamp - bamCu.t < 400 && gan(q);
    bamCu = { t: dup ? -1e9 : ev.timeStamp, ...q };
    keo = congCu[ve.congCu];
    keo.xuong(mm(q), ev, ev.target as Element);
  };
  e.onpointermove = (ev) => {
    const q = cho(ev);
    gop(() => {
      if (keo === 'trang') { nhin.gx = q.x - cu.x; nhin.gy = q.y - cu.y; veKhung(); }
      else if (keo) keo.keo?.(mm(q), ev);
      else congCu[ve.congCu].di?.(mm(q), ev);
    });
  };
  e.onpointerup = (ev) => { xa(); const t = keo; keo = null; dau = null; if (!t || t === 'trang') return; t.tha?.(ev); const q = cho(ev); if (dup && gan(q)) t.dup?.(mm(q)); };
  e.onpointercancel = () => { cho1 = null; const t = keo; keo = null; dau = null; tam.hinh = null; if (t && t !== 'trang') t.bo?.(); veKhung(); };
  e.addEventListener('wheel', (ev) => {
    ev.preventDefault();
    const q = cho(ev), dv = ev.deltaMode ? 33 : 1;
    if (ev.shiftKey) { nhin.gx -= (ev.deltaX || ev.deltaY) * dv; veKhung(); } else phong(Math.exp(-ev.deltaY * dv * (ev.ctrlKey ? 0.01 : 0.0015)), q.x, q.y);
  }, { passive: false });
  new ResizeObserver(() => { if (e.isConnected) veKhung(); }).observe(e);
}
export const datPhimCach = (b: boolean) => { if (phimCach !== b) { phimCach = b; veKhung(); } };
