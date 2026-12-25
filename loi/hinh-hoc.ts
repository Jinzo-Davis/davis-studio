// Hình học của bản vẽ. Đơn vị mm, trục Y hướng xuống.
import type { MauId } from './mau';

export interface Diem { x: number; y: number }
export type Doan = { loai: 'L'; d: Diem } | { loai: 'C'; a: Diem; b: Diem; d: Diem };
/** Đường kín thì đoạn cuối luôn kết thúc đúng ở `dau`. */
export interface DuongCon { dau: Diem; doan: Doan[]; kin: boolean }
export interface Khung { x: number; y: number; w: number; h: number }
/** Ma trận như SVG: x' = a·x + c·y + e, y' = b·x + d·y + f. */
export type MaTran = [number, number, number, number, number, number];

export interface DangLo {
  loai: 'lo';
  /** Viền gốc lúc rải, và đường tâm lỗ (viền gốc dời vào `cach`). */
  goc: DuongCon[];
  tim: DuongCon[];
  dia: number;
  buoc: number;
  cach: number;
  /** Có là đường chỉ khâu giả: mũi chữ nhật dài chừng này mm, rộng `dia`. Chỉ để xem demo, không bao giờ cắt. */
  chi?: number;
  /** id của hình viền gốc, để biết viền đã đổi hay chưa. */
  nguon?: string;
}
export type XepChu =
  | { kieu: 'thang' }
  | { kieu: 'tron'; r: number; phia: 'tren' | 'duoi' }
  | { kieu: 'song'; cao: number; dai: number }
  /** `duong` là bản chép đường nền lúc xếp, `nguon` là id của nó. `cach`: dương là nhấc chữ khỏi đường. */
  | { kieu: 'duong'; duong: DuongCon; nguon: string; cach: number; /** Dời dọc theo đường, mm. */ lech: number; /** Đi ngược chiều, chữ sang phía bên kia. */ dao?: boolean };
export interface DangChu {
  loai: 'chu';
  nd: string;
  font: { id: string; ten: string };
  /** Chiều cao chữ hoa, mm. */
  co: number;
  can: 'trai' | 'giua' | 'phai';
  /** Giãn chữ (mm) và khoảng cách dòng (số lần chiều cao chữ). */
  gian: number;
  dong: number;
  xep: XepChu;
  /** Ghi chú cho thợ: không phải nét cắt. */
  ghiChu?: boolean;
  /** Các ký tự font không có (không được vẽ), và chữ dài quá đường nền. */
  thieu?: string;
  tran?: boolean;
  mt: MaTran;
  /** Nét chữ đã tính sẵn: mở và xuất được mà không cần có font. */
  duong: DuongCon[];
}
export type Dang =
  | { loai: 'cn'; x: number; y: number; w: number; h: number; r: number }
  | { loai: 'tron'; x: number; y: number; w: number; h: number }
  | { loai: 'duong'; duong: DuongCon[] }
  | DangLo
  | DangChu;

export interface Hinh { id: string; ten: string; mau: MauId; /** Màu tô, chỉ để xem và làm ảnh demo. Máy luôn chạy theo `mau`. */ to?: MauId; dang: Dang; nhom?: string; khoa?: boolean; an?: boolean; /** Chữ dựng lại từ .cdr cần xem lại: có thể lệch chỗ, hoặc kho thiếu font nên chỉ là khung giữ chỗ. */ xem?: 'lech' | 'font'; /** Nhãn chỗ điền nhanh trong mẫu demo, như "Tên khách". */ dien?: string; /** Góc đã xoay, độ, ngược chiều kim đồng hồ như Corel. Chỉ để hiện số; nét thật nằm trong `dang`. */ quay?: number; /** Trong ảnh demo: miếng da chồng lên hay lỗ thủng. Không có thì app tự đoán. */ anh?: 'da' | 'thung' }

export const PT_MM = 25.4 / 72;
const KAPPA = 0.5522847498307936;
export const cach2 = (a: Diem, b: Diem) => Math.sqrt((a.x - b.x) ** 2 + (a.y - b.y) ** 2);
export const giua = (a: Diem, b: Diem, t: number): Diem => ({ x: a.x + (b.x - a.x) * t, y: a.y + (b.y - a.y) * t });

/** Nhớ kết quả theo đối tượng: các đối tượng hình không bao giờ bị sửa tại chỗ. */
export function nho<K extends object, V>(f: (k: K) => V): (k: K) => V {
  const m = new WeakMap<K, V>();
  return (k) => { let v = m.get(k); if (v === undefined) m.set(k, (v = f(k))); return v; };
}

export const boGoc = (d: { w: number; h: number; r: number }) => Math.max(0, Math.min(d.r, d.w / 2, d.h / 2));

function duongBo(x: number, y: number, w: number, h: number, rx: number, ry: number): DuongCon {
  const p = (px: number, py: number): Diem => ({ x: px, y: py });
  const dau = p(x + rx, y);
  const doan: Doan[] = [];
  let cur = dau;
  const L = (q: Diem) => { if (cach2(q, cur) > 1e-9) { doan.push({ loai: 'L', d: q }); cur = q; } };
  const C = (a: Diem, b: Diem, q: Diem) => { if (rx > 0) { doan.push({ loai: 'C', a, b, d: q }); cur = q; } };
  const kx = rx * (1 - KAPPA), ky = ry * (1 - KAPPA), X = x + w, Y = y + h;
  L(p(X - rx, y)); C(p(X - kx, y), p(X, y + ky), p(X, y + ry));
  L(p(X, Y - ry)); C(p(X, Y - ky), p(X - kx, Y), p(X - rx, Y));
  L(p(x + rx, Y)); C(p(x + kx, Y), p(x, Y - ky), p(x, Y - ry));
  L(p(x, y + ry)); C(p(x, y + ky), p(x + kx, y), dau);
  return { dau, doan, kin: true };
}

/** Rải tâm lỗ đều theo chiều dài: đường kín lỗ cuối khớp lỗ đầu, đường hở có lỗ ở hai đầu. */
export const tamLo = nho((d: DangLo): { tam: Diem[]; buoc: number[] } => {
  const tam: Diem[] = [], buoc: number[] = [];
  for (const p of d.tim) {
    const q = chiaNho(p, 0.05), s = [0];
    for (let i = 1; i < q.length; i++) s.push(s[i - 1] + cach2(q[i - 1], q[i]));
    const L = s[s.length - 1];
    if (!(L > 0) || !(d.buoc > 0)) continue;
    const n = Math.max(1, Math.round(L / d.buoc));
    if (n > 20000) throw new Error('Quá nhiều lỗ: kiểm tra lại bước lỗ.');
    buoc.push(L / n);
    for (let i = 0, j = 1; i < (p.kin ? n : n + 1); i++) {
      const v = Math.min(L, (L * i) / n);
      while (j < s.length - 1 && s[j] < v) j++;
      tam.push(giua(q[j - 1], q[j], s[j] > s[j - 1] ? (v - s[j - 1]) / (s[j] - s[j - 1]) : 0));
    }
  }
  return { tam, buoc };
});

/** Đường chỉ khâu giả, chỉ có trong demo. */
export const laChi = (h: Hinh) => h.dang.loai === 'lo' && h.dang.chi !== undefined;
/** Chia đường tại các góc gãy: mũi chỉ nằm giữa hai góc, không vắt chéo qua góc. */
function chiaGoc(p: DuongCon): DuongCon[] {
  const dau = (i: number) => (i ? p.doan[i - 1].d : p.dau), n = p.doan.length;
  const huong = (i: number, cuoi: boolean) => {
    const s = p.doan[i], q = s.loai === 'C' ? [dau(i), s.a, s.b, s.d] : [dau(i), s.d], r = cuoi ? q.reverse() : q, k = r.find((x) => cach2(x, r[0]) > 1e-6) ?? r[0], h = cuoi ? -1 : 1;
    return Math.atan2(h * (k.y - r[0].y), h * (k.x - r[0].x));
  };
  const gay = (i: number) => { const g = Math.abs(huong((i - 1 + n) % n, true) - huong(i, false)) % (2 * Math.PI); return Math.min(g, 2 * Math.PI - g) > 0.5; };
  const moc = p.doan.map((_, i) => i).filter((i) => (i || p.kin) && gay(i));
  if (!moc.length) return [p];
  if (!p.kin) moc.unshift(0);
  return moc.map((m, j) => { const het = moc[j + 1] ?? (p.kin ? moc[0] + n : n); return { dau: dau(m), kin: false, doan: Array.from({ length: het - m }, (_, i) => p.doan[(m + i) % n]) }; });
}
/** Các mũi chỉ của đường chỉ demo: tâm và hướng từng mũi. */
export const muiChi = nho((d: DangLo): { tam: Diem[]; huong: Diem[]; buoc: number[] } => {
  const tam: Diem[] = [], huong: Diem[] = [], buoc: number[] = [], dai = d.chi!;
  for (const p of d.tim) {
    const khuc = chiaGoc(p);
    for (const k of khuc) {
      const q = chiaNho(k, 0.05), s = [0];
      for (let i = 1; i < q.length; i++) s.push(s[i - 1] + cach2(q[i - 1], q[i]));
      const L = s[s.length - 1];
      if (!(L > 0) || !(d.buoc > 0) || (L < dai && khuc.length > 1)) continue; // cạnh vát ngắn hơn một mũi thì bỏ qua
      const n = Math.max(1, Math.round(L / d.buoc));
      if (n > 20000) throw new Error('Quá nhiều mũi: kiểm tra lại bước mũi.');
      const o = (v: number): Diem => {
        if (k.kin) v = (v + L) % L;
        let a = 0, b = s.length - 1;
        while (b - a > 1) { const m = (a + b) >> 1; if (s[m] <= v) a = m; else b = m; }
        return giua(q[a], q[b], s[b] > s[a] ? Math.min(1, Math.max(0, (v - s[a]) / (s[b] - s[a]))) : 0);
      };
      buoc.push(L / n);
      for (let i = 0; i < n; i++) {
        const v = ((i + 0.5) * L) / n, a = o(v - dai / 2), b = o(v + dai / 2), l = cach2(a, b);
        if (l < 1e-6) continue;
        tam.push(giua(a, b, 0.5)); huong.push({ x: (b.x - a.x) / l, y: (b.y - a.y) / l });
      }
    }
  }
  return { tam, huong, buoc };
});
/** Tách đường chỉ demo ra từng mũi. Mỗi mũi vẫn là đường chỉ demo nên vẫn không bao giờ ra file cắt. */
export function tachMui(d: DangLo): DangLo[] {
  const { tam, huong } = muiChi(d), l = d.buoc / 2;
  return tam.map((c, i) => {
    const h = huong[i], tim: DuongCon[] = [{ dau: { x: c.x - h.x * l, y: c.y - h.y * l }, kin: false, doan: [{ loai: 'L', d: { x: c.x + h.x * l, y: c.y + h.y * l } }] }];
    return { loai: 'lo', goc: tim, tim, dia: d.dia, buoc: d.buoc, cach: 0, chi: d.chi };
  });
}
const muiThanhDuong = (d: DangLo): DuongCon[] => {
  const { tam, huong } = muiChi(d), l = d.chi! / 2, r = d.dia / 2;
  return tam.map((c, i) => {
    const h = huong[i], p = (x: number, y: number): Diem => ({ x: c.x + h.x * x - h.y * y, y: c.y + h.y * x + h.x * y }), dau = p(-l, -r);
    return { dau, kin: true, doan: [p(l, -r), p(l, r), p(-l, r), dau].map((q) => ({ loai: 'L', d: q })) };
  });
};

export const thanhDuong = nho((d: Dang): DuongCon[] => {
  switch (d.loai) {
    case 'cn': { const r = boGoc(d); return [duongBo(d.x, d.y, d.w, d.h, r, r)]; }
    case 'tron': return [duongBo(d.x, d.y, d.w, d.h, d.w / 2, d.h / 2)];
    case 'duong': case 'chu': return d.duong;
    case 'lo': return d.chi !== undefined ? muiThanhDuong(d) : tamLo(d).tam.map((c) => duongBo(c.x - d.dia / 2, c.y - d.dia / 2, d.dia, d.dia, d.dia / 2, d.dia / 2));
  }
});

export const tai = (c: Diem, s: Doan, t: number): Diem => {
  if (s.loai === 'L') return giua(c, s.d, t);
  const u = 1 - t, f = (k: 'x' | 'y') => u * u * u * c[k] + 3 * u * u * t * s.a[k] + 3 * u * t * t * s.b[k] + t * t * t * s.d[k];
  return { x: f('x'), y: f('y') };
};

/** Khung bao thật của đường cong (không tính tay cong). */
export function khungDuong(ds: DuongCon[]): Khung | null {
  let x = Infinity, y = Infinity, X = -Infinity, Y = -Infinity;
  const them = (p: Diem) => { x = Math.min(x, p.x); y = Math.min(y, p.y); X = Math.max(X, p.x); Y = Math.max(Y, p.y); };
  for (const p of ds) {
    let c = p.dau;
    them(c);
    for (const s of p.doan) {
      if (s.loai === 'C') for (const k of ['x', 'y'] as const) {
        const A = -c[k] + 3 * s.a[k] - 3 * s.b[k] + s.d[k], B = 2 * (c[k] - 2 * s.a[k] + s.b[k]), C = s.a[k] - c[k];
        const D = B * B - 4 * A * C;
        const ts = Math.abs(A) < 1e-12 ? [-C / B] : D >= 0 ? [(-B + Math.sqrt(D)) / (2 * A), (-B - Math.sqrt(D)) / (2 * A)] : [];
        for (const t of ts) if (t > 0 && t < 1) them(tai(c, s, t));
      }
      them(s.d);
      c = s.d;
    }
  }
  return x === Infinity ? null : { x, y, w: X - x, h: Y - y };
}
export const khungDang = nho((d: Dang): Khung => {
  if (d.loai === 'cn' || d.loai === 'tron') return { x: d.x, y: d.y, w: d.w, h: d.h };
  return khungDuong(thanhDuong(d)) ?? { x: 0, y: 0, w: 0, h: 0 };
});
export function gopKhung(ks: Khung[]): Khung | null {
  if (!ks.length) return null;
  const x = Math.min(...ks.map((k) => k.x)), y = Math.min(...ks.map((k) => k.y));
  return { x, y, w: Math.max(...ks.map((k) => k.x + k.w)) - x, h: Math.max(...ks.map((k) => k.y + k.h)) - y };
}
export const khungCua = (ds: Hinh[]) => gopKhung(ds.map((h) => khungDang(h.dang)));

const so = (n: number) => String(+n.toFixed(4) + 0);
export function chuoiD(ds: DuongCon[]): string {
  const q = (z: Diem) => `${so(z.x)} ${so(z.y)}`;
  return ds.map((p) => `M${q(p.dau)}` + p.doan.map((s) => (s.loai === 'L' ? `L${q(s.d)}` : `C${q(s.a)} ${q(s.b)} ${q(s.d)}`)).join('') + (p.kin ? 'Z' : '')).join('');
}

/** Chia đường cong thành các đoạn thẳng, mỗi đoạn không quá `buoc` mm. */
export function chiaNho(p: DuongCon, buoc = 0.2): Diem[] {
  const ra = [p.dau];
  let c = p.dau;
  for (const s of p.doan) {
    if (s.loai === 'C') {
      // Đa giác điều khiển luôn dài hơn hoặc bằng đường cong.
      const n = Math.max(4, Math.ceil((cach2(c, s.a) + cach2(s.a, s.b) + cach2(s.b, s.d)) / buoc));
      for (let i = 1; i < n; i++) ra.push(tai(c, s, i / n));
    }
    ra.push(s.d);
    c = s.d;
  }
  return ra;
}
export const netGay = nho((d: Dang) => (d.loai === 'lo' ? d.tim : thanhDuong(d)).map((p) => ({ kin: p.kin, diem: chiaNho(p, 0.5) })));

export function dienTich(p: DuongCon): number {
  const q = chiaNho(p, 0.05);
  let s = 0;
  for (let i = 0; i < q.length; i++) { const a = q[i], b = q[(i + 1) % q.length]; s += a.x * b.y - b.x * a.y; }
  return s / 2;
}
export function trongDaGiac(p: Diem, q: Diem[]): boolean {
  let c = false;
  for (let i = 0; i < q.length; i++) {
    const a = q[i], b = q[(i + 1) % q.length];
    if (a.y > p.y !== b.y > p.y && p.x < ((b.x - a.x) * (p.y - a.y)) / (b.y - a.y) + a.x) c = !c;
  }
  return c;
}
/** Điểm gần nhất trên đường gấp khúc. */
export function ganNhat(p: Diem, q: Diem[]): { d: number; diem: Diem } {
  let ra = { d: cach2(p, q[0]), diem: q[0] };
  for (let i = 1; i < q.length; i++) {
    const a = q[i - 1], b = q[i], l = (b.x - a.x) ** 2 + (b.y - a.y) ** 2;
    const z = giua(a, b, l ? Math.max(0, Math.min(1, ((p.x - a.x) * (b.x - a.x) + (p.y - a.y) * (b.y - a.y)) / l)) : 0), d = cach2(p, z);
    if (d < ra.d) ra = { d, diem: z };
  }
  return ra;
}

export const daoChieu = (p: DuongCon): DuongCon => {
  const dinh = [p.dau, ...p.doan.map((s) => s.d)];
  return { dau: dinh[dinh.length - 1], kin: p.kin, doan: p.doan.map((s, i): Doan => (s.loai === 'L' ? { loai: 'L', d: dinh[i] } : { loai: 'C', a: s.b, b: s.a, d: dinh[i] })).reverse() };
};
/** Nối điểm cuối về điểm đầu. Khe dưới 0,01 mm thì nhập hai điểm làm một. */
export function noiKin(p: DuongCon): DuongCon {
  if (p.kin || !p.doan.length) return p;
  const cuoi = p.doan[p.doan.length - 1];
  const doan: Doan[] = cach2(cuoi.d, p.dau) < 0.01 ? [...p.doan.slice(0, -1), { ...cuoi, d: p.dau }] : [...p.doan, { loai: 'L', d: p.dau }];
  return { dau: p.dau, doan, kin: true };
}

export const nhanDuong = (ds: DuongCon[], m: MaTran): DuongCon[] => {
  const f = (p: Diem): Diem => ({ x: m[0] * p.x + m[2] * p.y + m[4], y: m[1] * p.x + m[3] * p.y + m[5] });
  return ds.map((p) => ({ kin: p.kin, dau: f(p.dau), doan: p.doan.map((s): Doan => (s.loai === 'L' ? { loai: 'L', d: f(s.d) } : { loai: 'C', a: f(s.a), b: f(s.b), d: f(s.d) })) }));
};
/** Số đường cắt nằm chồng khít lên đường khác: laser sẽ chạy hai lần cùng một chỗ. */
export function demTrung(ds: Hinh[]): number {
  const co = new Set<string>();
  let n = 0;
  for (const h of ds) if (h.mau !== 'xanh' && h.dang.loai !== 'chu') for (const p of thanhDuong(h.dang)) {
    const k = khungDuong([p])!, a = [k.x, k.y, k.w, k.h, p.kin ? Math.abs(dienTich(p)) / Math.max(k.w + k.h, 1) : -1].map((v) => Math.round(v * 50)).join();
    if (co.has(a)) n++; else co.add(a);
  }
  return n;
}
export const nhanMaTran = (m: MaTran, n: MaTran): MaTran => [
  m[0] * n[0] + m[2] * n[1], m[1] * n[0] + m[3] * n[1], m[0] * n[2] + m[2] * n[3], m[1] * n[2] + m[3] * n[3],
  m[0] * n[4] + m[2] * n[5] + m[4], m[1] * n[4] + m[3] * n[5] + m[5]];

/** Dời, xoay, co giãn chữ. Phần co theo chiều đứng nhập vào các số đo mm, nên ô "Cao chữ" luôn đúng. */
export function bienChu(d: DangChu, m: MaTran): DangChu {
  const t = nhanMaTran(m, d.mt), s = Math.sqrt(t[2] ** 2 + t[3] ** 2), x = d.xep;
  const duong = nhanDuong(d.duong, m);
  if (!(s > 1e-9) || Math.abs(s - 1) < 1e-9) return { ...d, mt: t, duong };
  const xep: XepChu = x.kieu === 'tron' ? { ...x, r: x.r * s } : x.kieu === 'song' ? { ...x, cao: x.cao * s, dai: x.dai * s } : x.kieu === 'duong' ? { ...x, cach: x.cach * s, lech: x.lech * s, duong: nhanDuong([x.duong], [s, 0, 0, s, 0, 0])[0] } : x;
  return { ...d, co: d.co * s, gian: d.gian * s, xep, mt: [t[0] / s, t[1] / s, t[2] / s, t[3] / s, t[4], t[5]], duong };
}
/** Dời, xoay, lật (không co giãn). Chữ nhật và tròn giữ nguyên loại khi còn nằm ngang/dọc. */
export function doiCho(d: Dang, m: MaTran): Dang {
  if (d.loai === 'lo') return { ...d, goc: nhanDuong(d.goc, m), tim: nhanDuong(d.tim, m) };
  if (d.loai === 'duong') return { loai: 'duong', duong: nhanDuong(d.duong, m) };
  if (d.loai === 'chu') return bienChu(d, m);
  const thang = Math.abs(m[1]) + Math.abs(m[2]) < 1e-12, vuong = Math.abs(m[0]) + Math.abs(m[3]) < 1e-12;
  const xoayTron = d.loai === 'tron' && Math.abs(d.w - d.h) < 1e-9;
  if (!thang && !vuong && !xoayTron) return { loai: 'duong', duong: nhanDuong(thanhDuong(d), m) };
  const cx = d.x + d.w / 2, cy = d.y + d.h / 2, [w, h] = vuong ? [d.h, d.w] : [d.w, d.h];
  return { ...d, w, h, x: m[0] * cx + m[2] * cy + m[4] - w / 2, y: m[1] * cx + m[3] * cy + m[5] - h / 2 };
}
const vong = (g: number) => { const v = +(((g % 360) + 360) % 360).toFixed(4); return v >= 360 ? 0 : v; };
/** Ma trận xoay `do_` độ ngược chiều kim đồng hồ (trục y hướng xuống) quanh `t`. Góc vuông thì ra số chẵn. */
export function mtXoay(do_: number, t: Diem): MaTran {
  const g = (-do_ * Math.PI) / 180, l = (n: number) => (Math.abs(n) < 1e-15 ? 0 : n), v = vong(do_), c = v === 90 || v === 270 ? 0 : l(Math.cos(g)), s = l(Math.sin(g));
  return [c, s, -s, c, t.x - c * t.x + s * t.y, t.y - s * t.x - c * t.y];
}
export function xoayHinh(h: Hinh, do_: number, m: MaTran): Hinh { return { ...h, dang: doiCho(h.dang, m), quay: vong((h.quay ?? 0) + do_) || undefined }; }
/** Góc chung của các hình; khác nhau thì coi là 0, như Corel. */
export const gocChung = (ds: Hinh[]) => { const g = ds[0]?.quay ?? 0; return ds.every((h) => Math.abs((h.quay ?? 0) - g) < 1e-3) ? g : 0; };
export const doi = (d: Dang, dx: number, dy: number) => doiCho(d, [1, 0, 0, 1, dx, dy]);

/** Bỏ dấu tiếng Việt và ký tự lạ: dùng cho tên file xuất và tiêu đề trong .ai. */
export const khongDau = (s: string) =>
  s.normalize('NFD').replace(/[\u0300-\u036f]/g, '').replace(/đ/g, 'd').replace(/Đ/g, 'D').replace(/[^\x20-\x7e]/g, '').trim();
