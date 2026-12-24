// Vùng vẽ: thước, lưới, phóng to, chọn, kéo, vẽ hình.
import { boGoc, chuoiD, doiKhung, khungCua, thanhDuong, type Dang, type Diem, type Hinh, type Khung } from '../../loi/hinh-hoc';
import { bv, dangChon, lam, sua, them } from './ban-ve';
import { $, soVn, veHinh } from './chung';

export type CongCu = 'chon' | 'cn' | 'tron';
export const ve = { congCu: 'chon' as CongCu, luoi: true };
const THUOC = 28;
let k = 4, gx = 60, gy = 60; // px mỗi mm, và vị trí gốc 0 trên màn hình
let tam: Hinh[] | null = null; // hình đang kéo dở, chưa ghi vào lịch sử
let dangVe: Dang | null = null;
let phimCach = false;

const el = () => $<HTMLElement>('#khung');
const tron1 = (n: number) => Math.round(n * 10) / 10;

export function vuaKhung() {
  const b = khungCua(bv.hinh) ?? { x: 0, y: 0, w: 200, h: 150 };
  const W = el().clientWidth - THUOC, H = el().clientHeight - THUOC;
  if (W < 50 || H < 50) return;
  k = Math.min(60, Math.max(0.2, Math.min(W / Math.max(b.w, 1), H / Math.max(b.h, 1)) * 0.85));
  gx = THUOC + W / 2 - (b.x + b.w / 2) * k;
  gy = THUOC + H / 2 - (b.y + b.h / 2) * k;
  veKhung();
}
export function phong(ti: number, px = el().clientWidth / 2, py = el().clientHeight / 2) {
  const moi = Math.min(200, Math.max(0.2, k * ti));
  gx = px - ((px - gx) * moi) / k;
  gy = py - ((py - gy) * moi) / k;
  k = moi;
  veKhung();
}

const NUM = (b: Khung) => [0, 0.5, 1].flatMap((v) => [0, 0.5, 1].filter((u) => u !== 0.5 || v !== 0.5)
  .map((u) => ({ u, v, x: b.x + b.w * u, y: b.y + b.h * v })));

export function veKhung() {
  const e = el(), W = e.clientWidth, H = e.clientHeight;
  const ds = tam ?? bv.hinh, chon = ds.filter((h) => bv.chon.has(h.id)), b = khungCua(chon);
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
  let hop = '';
  if (b) {
    const r = { x: b.x * k + gx, y: b.y * k + gy, w: b.w * k, h: b.h * k };
    hop = `<rect x="${r.x}" y="${r.y}" width="${r.w}" height="${r.h}" fill="none" stroke="#1a5fd0" stroke-dasharray="5 4"/>`
      + NUM(r).map((n) => `<rect data-num="${n.u},${n.v}" x="${n.x - 5}" y="${n.y - 5}" width="10" height="10" fill="#fff" stroke="#1a5fd0" stroke-width="1.5" style="cursor:${
        n.u === 0.5 ? 'ns' : n.v === 0.5 ? 'ew' : n.u === n.v ? 'nwse' : 'nesw'}-resize"/>`).join('')
      + `<text x="${r.x + r.w / 2}" y="${r.y + r.h + 26}" text-anchor="middle" font-size="14" font-weight="600" fill="#1a5fd0">${soVn(b.w)} × ${soVn(b.h)} mm</text>`;
  }
  const nhap = dangVe && dangVe.w > 0 && dangVe.h > 0
    ? `<path d="${chuoiD(thanhDuong(dangVe))}" fill="none" stroke="#1a5fd0" stroke-width="1.5" vector-effect="non-scaling-stroke"/><text transform="translate(${dangVe.x} ${dangVe.y}) scale(${1 / k})" y="-10" font-size="14" font-weight="600" fill="#1a5fd0">${soVn(dangVe.w)} × ${soVn(dangVe.h)} mm</text>` : '';
  e.style.cursor = phimCach ? 'grab' : ve.congCu === 'chon' ? 'default' : 'crosshair';
  e.innerHTML = `<svg role="img" aria-label="Vùng vẽ, ${ds.length} hình"><path d="${luoi}" stroke="#e3e6e8"/>`
    + `<g transform="translate(${gx} ${gy}) scale(${k})">${ds.map(veHinh).join('')}${nhap}</g>${hop}`
    + `<path d="M0 0H${W}V${THUOC}H${THUOC}V${H}H0z" fill="#f1f3f4"/><path d="M0 ${THUOC}H${W}M${THUOC} 0V${H}${vach}" stroke="#7b838a" fill="none"/><g font-size="11" fill="#4d545a">${so}</g></svg>`;
}

/** Bấm gần nét thì chọn hình đó; bấm bên trong thì chọn hình nhỏ nhất chứa điểm. */
function trung(p: Diem): Hinh | undefined {
  const d = 6 / k;
  return bv.hinh.filter(({ dang: h }) => {
    const x = h.x - d, y = h.y - d, w = h.w + 2 * d, t = h.h + 2 * d;
    if (p.x < x || p.y < y || p.x > x + w || p.y > y + t) return false;
    const [rx, ry] = h.loai === 'tron' ? [w / 2, t / 2] : [boGoc(h) + d, boGoc(h) + d];
    const ox = Math.max(x + rx - p.x, p.x - (x + w - rx), 0) / rx, oy = Math.max(y + ry - p.y, p.y - (y + t - ry), 0) / ry;
    return ox * ox + oy * oy <= 1;
  }).sort((a, b) => a.dang.w * a.dang.h - b.dang.w * b.dang.h)[0];
}

export function ganKhung() {
  const e = el();
  const px = (ev: PointerEvent | WheelEvent) => { const r = e.getBoundingClientRect(); return { x: ev.clientX - r.left, y: ev.clientY - r.top }; };
  const mm = (q: Diem) => ({ x: (q.x - gx) / k, y: (q.y - gy) / k });
  let keo: ((q: Diem, ev: PointerEvent) => void) | null = null, tha: (() => void) | null = null;

  e.onpointerdown = (ev) => {
    if (keo || ev.button > 1) return;
    (document.activeElement as HTMLElement | null)?.blur?.();
    const q0 = px(ev), p0 = mm(q0);
    if (ev.button === 1 || phimCach) {
      const g0 = [gx, gy];
      keo = (q) => { gx = g0[0] + q.x - q0.x; gy = g0[1] + q.y - q0.y; veKhung(); };
    } else if (ve.congCu !== 'chon') {
      const loai = ve.congCu, a = { x: tron1(p0.x), y: tron1(p0.y) };
      keo = (q, v) => {
        const p = mm(q);
        let dx = tron1(p.x - a.x), dy = tron1(p.y - a.y);
        if (v.ctrlKey || v.metaKey || v.shiftKey) { const m = Math.max(Math.abs(dx), Math.abs(dy)); dx = dx < 0 ? -m : m; dy = dy < 0 ? -m : m; }
        const o = { x: Math.min(a.x, a.x + dx), y: Math.min(a.y, a.y + dy), w: Math.abs(dx), h: Math.abs(dy) };
        dangVe = loai === 'cn' ? { loai, ...o, r: 0 } : { loai, ...o };
        veKhung();
      };
      tha = () => {
        const d = dangVe;
        dangVe = null;
        if (d && d.w >= 0.1 && d.h >= 0.1) { ve.congCu = 'chon'; them(d); } else veKhung();
      };
    } else {
      const num = (ev.target as Element).getAttribute('data-num');
      const cu = khungCua(dangChon());
      if (num && cu) {
        const [u, v] = num.split(',').map(Number);
        keo = (q, w) => {
          const p = mm(q), n = { ...cu };
          if (u !== 0.5) { n.w = Math.max(0.1, tron1(u ? p.x - cu.x : cu.x + cu.w - p.x)); }
          if (v !== 0.5) { n.h = Math.max(0.1, tron1(v ? p.y - cu.y : cu.y + cu.h - p.y)); }
          if ((w.shiftKey || w.ctrlKey || w.metaKey) && u !== 0.5 && v !== 0.5) { const s = Math.max(n.w / cu.w, n.h / cu.h); n.w = cu.w * s; n.h = cu.h * s; }
          if (u === 0) n.x = cu.x + cu.w - n.w;
          if (v === 0) n.y = cu.y + cu.h - n.h;
          tam = bv.hinh.map((h) => (bv.chon.has(h.id) ? { ...h, dang: doiKhung(h.dang, cu, n) } : h));
          veKhung();
        };
      } else {
        const h = trung(p0);
        if (ev.shiftKey && h) { if (!bv.chon.delete(h.id)) bv.chon.add(h.id); }
        else if (!h) bv.chon.clear();
        else if (!bv.chon.has(h.id)) bv.chon = new Set([h.id]);
        lam();
        const b = khungCua(dangChon());
        if (!h || !b || ev.shiftKey) return;
        keo = (q) => {
          if (!tam && Math.hypot(q.x - q0.x, q.y - q0.y) < 4) return;
          const p = mm(q), n = { ...b, x: tron1(b.x + p.x - p0.x), y: tron1(b.y + p.y - p0.y) };
          tam = bv.hinh.map((g) => (bv.chon.has(g.id) ? { ...g, dang: doiKhung(g.dang, b, n) } : g));
          veKhung();
        };
      }
      tha = () => { const t = tam; tam = null; if (t) sua(t); };
    }
    e.setPointerCapture(ev.pointerId);
  };
  e.onpointermove = (ev) => keo?.(px(ev), ev);
  e.onpointerup = () => { const t = tha; keo = tha = null; t?.(); };
  e.onpointercancel = () => { keo = tha = null; tam = dangVe = null; veKhung(); };
  e.addEventListener('wheel', (ev) => {
    ev.preventDefault();
    const q = px(ev), dv = ev.deltaMode ? 33 : 1;
    if (ev.shiftKey) { gx -= (ev.deltaX || ev.deltaY) * dv; veKhung(); } else phong(Math.exp(-ev.deltaY * dv * (ev.ctrlKey ? 0.01 : 0.0015)), q.x, q.y);
  }, { passive: false });
  new ResizeObserver(() => { if (e.isConnected) veKhung(); }).observe(e);
}
export const datPhimCach = (b: boolean) => { if (phimCach !== b) { phimCach = b; veKhung(); } };
