// Nhập .svg của Corel, Illustrator, Inkscape. Toạ độ ra mm.
import { nhanDuong, nhanMaTran, thanhDuong, type Diem, type Doan, type DuongCon, type MaTran } from './hinh-hoc';
import { ghiBo, type KetQuaNhap } from './nhap';

const MM: Record<string, number> = { mm: 1, cm: 10, in: 25.4, pt: 25.4 / 72, pc: 25.4 / 6, px: 25.4 / 96 };
const SO = /[-+]?(?:\d+\.?\d*|\.\d+)(?:[eE][-+]?\d+)?/g;
const cacSo = (s: string | null) => (s?.match(SO) ?? []).map(Number);
const TEN_MAU: Record<string, string> = { black: '#000000', red: '#ff0000', lime: '#00ff00', green: '#008000', magenta: '#ff00ff', fuchsia: '#ff00ff', blue: '#0000ff', white: '#ffffff', yellow: '#ffff00', cyan: '#00ffff', aqua: '#00ffff', gray: '#808080', grey: '#808080', orange: '#ffa500', purple: '#800080' };

function mauHex(s: string | undefined): string | null {
  const t = s?.trim().toLowerCase();
  if (!t || t === 'none' || t === 'transparent') return null;
  const rgb = t.match(/^rgba?\(([^)]*)\)/);
  if (rgb) return '#' + rgb[1].split(/[\s,/]+/).filter(Boolean).slice(0, 3).map((v) => Math.round(Math.min(255, v.endsWith('%') ? parseFloat(v) * 2.55 : +v)).toString(16).padStart(2, '0')).join('');
  if (/^#[0-9a-f]{3}$/.test(t)) return '#' + [...t.slice(1)].map((c) => c + c).join('');
  const hex = t.match(/^#[0-9a-f]{6}/);
  return hex ? hex[0] : TEN_MAU[t] ?? t;
}

function docTransform(s: string | null): MaTran {
  let m: MaTran = [1, 0, 0, 1, 0, 0];
  for (const [, ten, trong] of (s ?? '').matchAll(/(\w+)\s*\(([^)]*)\)/g)) {
    const a = cacSo(trong), r = ((a[0] ?? 0) * Math.PI) / 180, c = Math.cos(r), n = Math.sin(r), [ox, oy] = [a[1] ?? 0, a[2] ?? 0];
    const t: MaTran | null = ten === 'matrix' && a.length === 6 ? (a as MaTran)
      : ten === 'translate' ? [1, 0, 0, 1, a[0] ?? 0, a[1] ?? 0]
      : ten === 'scale' ? [a[0], 0, 0, a[1] ?? a[0], 0, 0]
      : ten === 'rotate' ? [c, n, -n, c, ox - c * ox + n * oy, oy - n * ox - c * oy]
      : ten === 'skewX' ? [1, 0, Math.tan(r), 1, 0, 0] : ten === 'skewY' ? [1, Math.tan(r), 0, 1, 0, 0] : null;
    if (!t) throw new Error(`transform lạ: ${ten}`);
    m = nhanMaTran(m, t);
  }
  return m;
}

/** Cung elip của lệnh A, đổi ra Bézier. */
function cungElip(p: Diem, rx: number, ry: number, goc: number, lon: boolean, xuoi: boolean, q: Diem): Doan[] {
  rx = Math.abs(rx); ry = Math.abs(ry);
  if (!rx || !ry) return [{ loai: 'L', d: q }];
  if (p.x === q.x && p.y === q.y) return [];
  const f = (goc * Math.PI) / 180, C = Math.cos(f), S = Math.sin(f), dx = (p.x - q.x) / 2, dy = (p.y - q.y) / 2;
  const x = C * dx + S * dy, y = -S * dx + C * dy, l = (x / rx) ** 2 + (y / ry) ** 2;
  if (l > 1) { rx *= Math.sqrt(l); ry *= Math.sqrt(l); }
  const k = (lon === xuoi ? -1 : 1) * Math.sqrt(Math.max(0, (rx * ry) ** 2 - (rx * y) ** 2 - (ry * x) ** 2) / ((rx * y) ** 2 + (ry * x) ** 2));
  const cx = (k * rx * y) / ry, cy = (-k * ry * x) / rx;
  const a0 = Math.atan2((y - cy) / ry, (x - cx) / rx);
  let da = Math.atan2((-y - cy) / ry, (-x - cx) / rx) - a0;
  if (xuoi && da < 0) da += 2 * Math.PI;
  if (!xuoi && da > 0) da -= 2 * Math.PI;
  const ox = C * cx - S * cy + (p.x + q.x) / 2, oy = S * cx + C * cy + (p.y + q.y) / 2;
  return cungTheoGoc({ x: ox, y: oy }, { x: C * rx, y: S * rx }, { x: -S * ry, y: C * ry }, a0, da, q);
}
/** Cung elip tâm `o`, hai nửa trục là vectơ `u`, `v`. */
export function cungTheoGoc(o: Diem, u: Diem, v: Diem, a0: number, da: number, den?: Diem): Doan[] {
  const n = Math.max(1, Math.ceil(Math.abs(da) / (Math.PI / 2) - 1e-9)), b = da / n, k = (4 / 3) * Math.tan(b / 4), ra: Doan[] = [];
  const P = (c: number, s: number): Diem => ({ x: o.x + u.x * c + v.x * s, y: o.y + u.y * c + v.y * s });
  for (let i = 0; i < n; i++) {
    const s = a0 + b * i, e = s + b, c0 = Math.cos(s), s0 = Math.sin(s), c1 = Math.cos(e), s1 = Math.sin(e);
    ra.push({ loai: 'C', a: P(c0 - k * s0, s0 + k * c0), b: P(c1 + k * s1, s1 - k * c1), d: i === n - 1 && den ? den : P(c1, s1) });
  }
  return ra;
}

export function docD(d: string): DuongCon[] {
  const ra: DuongCon[] = [];
  let p: Diem = { x: 0, y: 0 }, dau = p, tay: Diem | null = null, truoc = '', cur: DuongCon | null = null;
  const doan = (s: Doan) => { if (!cur) { cur = { dau: p, doan: [], kin: false }; ra.push(cur); } cur.doan.push(s); p = s.d; };
  const lenh = [...d.matchAll(/([a-zA-Z])([^a-zA-Z]*(?:[eE][-+]?\d[^a-zA-Z]*)*)/g)];
  if (d.trim() && d.trim()[0].toUpperCase() !== 'M') throw new Error('đường không bắt đầu bằng M');
  for (const [, chu, trong] of lenh) {
    const C = chu.toUpperCase(), tg = chu !== C, can = { M: 2, L: 2, H: 1, V: 1, C: 6, S: 4, Q: 4, T: 2, A: 7, Z: 0 }[C];
    if (can === undefined) throw new Error(`lệnh lạ: ${chu}`);
    if (C === 'Z') {
      const c = cur as DuongCon | null;
      if (c) { if (Math.abs(p.x - dau.x) + Math.abs(p.y - dau.y) > 1e-9) c.doan.push({ loai: 'L', d: dau }); else c.doan[c.doan.length - 1].d = dau; c.kin = true; }
      p = dau; cur = null; truoc = C;
      continue;
    }
    let a: number[];
    if (C === 'A') { // cờ 0/1 của lệnh A có thể viết dính liền
      a = [];
      const n = SO.source, re = new RegExp(`(${n})[\\s,]*(${n})[\\s,]*(${n})[\\s,]*([01])[\\s,]*([01])[\\s,]*(${n})[\\s,]*(${n})`, 'g');
      for (const m of trong.matchAll(re)) a.push(...m.slice(1).map(Number));
    } else a = cacSo(trong);
    if (!a.length || a.length % can) throw new Error('đường thiếu số');
    for (let i = 0; i < a.length; i += can) {
      const D = (j: number): Diem => ({ x: a[i + j] + (tg ? p.x : 0), y: a[i + j + 1] + (tg ? p.y : 0) });
      if (C === 'M' && i === 0) { p = dau = D(0); cur = null; }
      else if (C === 'M' || C === 'L') doan({ loai: 'L', d: D(0) });
      else if (C === 'H') doan({ loai: 'L', d: { x: a[i] + (tg ? p.x : 0), y: p.y } });
      else if (C === 'V') doan({ loai: 'L', d: { x: p.x, y: a[i] + (tg ? p.y : 0) } });
      else if (C === 'A') cungElip(p, a[i], a[i + 1], a[i + 2], !!a[i + 3], !!a[i + 4], D(5)).forEach(doan);
      else if (C === 'C' || C === 'S') {
        const doi: Diem = tay && 'CS'.includes(truoc) ? { x: 2 * p.x - tay.x, y: 2 * p.y - tay.y } : p;
        const [A, B, E] = C === 'C' ? [D(0), D(2), D(4)] : [doi, D(0), D(2)];
        doan({ loai: 'C', a: A, b: B, d: E });
        tay = B;
      } else {
        const p0 = p, q: Diem = C === 'Q' ? D(0) : tay && 'QT'.includes(truoc) ? { x: 2 * p.x - tay.x, y: 2 * p.y - tay.y } : p, e = C === 'Q' ? D(2) : D(0);
        const g = (z: Diem): Diem => ({ x: z.x + (2 / 3) * (q.x - z.x), y: z.y + (2 / 3) * (q.y - z.y) });
        doan({ loai: 'C', a: g(p0), b: g(e), d: e });
        tay = q;
      }
      truoc = C;
    }
  }
  return ra;
}

const BO_QUA = new Set(['defs', 'metadata', 'title', 'desc', 'style', 'namedview', 'script']);
const TEN: Record<string, string> = { text: 'chữ chưa chuyển thành đường cong', image: 'ảnh', use: 'hình dùng lại (use)' };

export function nhapSvg(chu: string): KetQuaNhap {
  const goc = new DOMParser().parseFromString(chu, 'image/svg+xml').documentElement;
  if (goc.localName !== 'svg') throw new Error('File này không phải .svg hoặc đã bị hỏng.');
  const kq: KetQuaNhap = { hinh: [], bo: {} };
  const css: Record<string, Record<string, string>> = {};
  const kieu = (s: string) => Object.fromEntries(s.split(';').map((q) => q.split(':').map((z) => z.trim())).filter((q) => q.length === 2));
  for (const st of goc.getElementsByTagName('style'))
    for (const [, ten, trong] of (st.textContent ?? '').replace(/\/\*[\s\S]*?\*\//g, '').matchAll(/([^{}]+)\{([^}]*)\}/g))
      for (const t of ten.split(',')) if (/^\s*\.[\w-]+\s*$/.test(t)) css[t.trim().slice(1)] = { ...css[t.trim().slice(1)], ...kieu(trong) };

  const vb = cacSo(goc.getAttribute('viewBox'));
  const dai = (t: string): [number, string] | null => { const m = goc.getAttribute(t)?.trim().match(/^([\d.eE+-]+)\s*([a-z]*)$/); return m && +m[1] > 0 ? [+m[1], m[2]] : null; };
  const W = dai('width'), H = dai('height');
  let m: MaTran = [1, 0, 0, 1, -(vb[0] ?? 0), -(vb[1] ?? 0)];
  if (W && MM[W[1]] && W[1] !== 'px') { // px thì không chắc: Illustrator dùng 72, còn lại dùng 96
    const w = W[0] * MM[W[1]], h = H && MM[H[1]] ? H[0] * MM[H[1]] : null;
    const k = vb.length === 4 && vb[2] > 0 ? Math.min(w / vb[2], h && vb[3] > 0 ? h / vb[3] : Infinity) : MM.px;
    m = [k, 0, 0, k, m[4] * k, m[5] * k];
  } else {
    if (W && vb.length === 4 && vb[2] > 0) { const k = W[0] / vb[2]; m = [k, 0, 0, k, m[4] * k, m[5] * k]; }
    kq.donVi = [{ ten: '1 đơn vị = 1/72 inch (Illustrator)', k: 25.4 / 72 }, { ten: '1 đơn vị = 1 mm', k: 1 }, { ten: '1 đơn vị = 1/96 inch', k: 25.4 / 96 }];
  }

  const di = (e: Element, tr: MaTran, cha: Record<string, string>) => {
    const t = e.localName;
    if (BO_QUA.has(t)) return;
    const k: Record<string, string> = { ...cha };
    for (const a of ['stroke', 'fill']) { const v = e.getAttribute(a); if (v) k[a] = v; }
    let an = e.getAttribute('display') === 'none' || e.getAttribute('visibility') === 'hidden';
    for (const s of [...(e.getAttribute('class') ?? '').split(/\s+/).map((c) => css[c] ?? {}), kieu(e.getAttribute('style') ?? '')]) {
      if (s.stroke) k.stroke = s.stroke;
      if (s.fill) k.fill = s.fill;
      if (s.display === 'none' || s.visibility === 'hidden') an = true;
    }
    if (an) return ghiBo(kq.bo, 'hình đang ẩn');
    try {
      const ma = nhanMaTran(tr, docTransform(e.getAttribute('transform')));
      if (t === 'g' || t === 'a' || t === 'svg' || t === 'switch') { for (const c of e.children) di(c, ma, k); return; }
      const s = (a: string) => { const v = e.getAttribute(a), n = parseFloat(v ?? '0'); if (/[a-z%]\s*$/i.test(v ?? '') && !/px\s*$/.test(v!)) throw new Error('đơn vị lạ'); return n || 0; };
      let d: DuongCon[];
      if (t === 'path') d = docD(e.getAttribute('d') ?? '');
      else if (t === 'rect') {
        const rx = e.hasAttribute('rx') ? s('rx') : s('ry'), ry = e.hasAttribute('ry') ? s('ry') : s('rx'), w = s('width'), h = s('height');
        d = !(w > 0 && h > 0) ? [] : Math.abs(rx - ry) < 1e-9 ? thanhDuong({ loai: 'cn', x: s('x'), y: s('y'), w, h, r: rx })
          : nhanDuong(thanhDuong({ loai: 'cn', x: 0, y: 0, w: w / rx, h: h / ry, r: 1 }), [rx, 0, 0, ry, s('x'), s('y')]);
      } else if (t === 'circle' || t === 'ellipse') {
        const rx = t === 'circle' ? s('r') : s('rx'), ry = t === 'circle' ? rx : s('ry');
        d = rx > 0 && ry > 0 ? thanhDuong({ loai: 'tron', x: s('cx') - rx, y: s('cy') - ry, w: 2 * rx, h: 2 * ry }) : [];
      } else if (t === 'line') d = [{ dau: { x: s('x1'), y: s('y1') }, kin: false, doan: [{ loai: 'L', d: { x: s('x2'), y: s('y2') } }] }];
      else if (t === 'polyline' || t === 'polygon') { const q = cacSo(e.getAttribute('points')); d = q.length < 4 ? [] : docD(`M${q.join(' ')}${t === 'polygon' ? 'Z' : ''}`); }
      else return ghiBo(kq.bo, TEN[t] ?? `<${t}>`);
      if (!d.length) return;
      kq.hinh.push({ duong: nhanDuong(d, ma), mau: mauHex(k.stroke) ?? mauHex(k.fill ?? '#000000') ?? 'không màu' });
    } catch (x) { ghiBo(kq.bo, `hình lỗi (${(x as Error).message})`); }
  };
  for (const c of goc.children) di(c, m, {});
  return kq;
}
