// Tách nét từ ảnh: ảnh -> độ đậm từng điểm (0..1) -> đường viền -> đường cong. Chạy được trong Worker.
import type { Diem, Doan, DuongCon } from './hinh-hoc';

export interface AnhTho { w: number; h: number; /** RGBA như ImageData. */ data: Uint8ClampedArray }
export type LayNet = { kieu: 'toi' } | { kieu: 'mau'; mau: [number, number, number]; /** Độ ăn màu 0..1. */ rong: number };
export interface TuyChonNet {
  lay: LayNet;
  /** Độ đậm 0..1: càng cao càng lấy nhiều nét mờ. */
  dam: number;
  /** Độ mịn 0..1. */
  min: number;
  /** Bỏ mảng nhỏ hơn chừng này điểm ảnh vuông (theo ảnh vào). */
  bo: number;
  /** Làm dày (+) hoặc mảnh (-) mỗi bên, theo điểm ảnh vào. */
  day: number;
}
/** Đường nét theo toạ độ điểm ảnh của ảnh vào. */
export interface KetQuaNet { duong: DuongCon[]; w: number; h: number; soDiem: number }

/** Cạnh dài khi xử lý: ảnh nhỏ được phóng lên, ảnh lớn thu lại. */
const CANH = 1800;

/** Độ đậm của từng điểm: 1 là nét cần lấy, 0 là nền. Điểm trong suốt coi như nền. */
export function doDam({ w, h, data }: AnhTho, lay: LayNet): Float32Array {
  const ra = new Float32Array(w * h);
  if (lay.kieu === 'toi') {
    for (let i = 0, k = 0; i < ra.length; i++, k += 4) ra[i] = (1 - (0.299 * data[k] + 0.587 * data[k + 1] + 0.114 * data[k + 2]) / 255) * (data[k + 3] / 255);
    return ra;
  }
  // Đo xem điểm nằm ở đâu trên đường từ màu nền tới màu cần lấy, và lệch khỏi đường đó bao nhiêu.
  const [r, g, b] = lay.mau, nen = 0.299 * r + 0.587 * g + 0.114 * b > 200 ? 0 : 255;
  const vx = r - nen, vy = g - nen, vz = b - nen, vv = vx * vx + vy * vy + vz * vz || 1, lech = 40 + lay.rong * 200;
  for (let i = 0, k = 0; i < ra.length; i++, k += 4) {
    const x = data[k] - nen, y = data[k + 1] - nen, z = data[k + 2] - nen, t = (x * vx + y * vy + z * vz) / vv;
    const s = Math.min(Math.max(t, 0), 1), d = Math.hypot(x - t * vx, y - t * vy, z - t * vz) + Math.max(0, t - 1) * Math.sqrt(vv);
    ra[i] = s * Math.min(1, Math.max(0, 2 - (2 * d) / lech)) * (data[k + 3] / 255);
  }
  return ra;
}

function doiCo(a: Float32Array, w: number, h: number, W: number, H: number): Float32Array {
  const ra = new Float32Array(W * H), kx = w / W, ky = h / H;
  if (kx <= 1) { // phóng lên: nội suy hai chiều
    for (let y = 0; y < H; y++) {
      const v = Math.min(Math.max((y + 0.5) * ky - 0.5, 0), h - 1), y0 = v | 0, y1 = Math.min(y0 + 1, h - 1), f = v - y0;
      for (let x = 0; x < W; x++) {
        const u = Math.min(Math.max((x + 0.5) * kx - 0.5, 0), w - 1), x0 = u | 0, x1 = Math.min(x0 + 1, w - 1), e = u - x0;
        ra[y * W + x] = (a[y0 * w + x0] * (1 - e) + a[y0 * w + x1] * e) * (1 - f) + (a[y1 * w + x0] * (1 - e) + a[y1 * w + x1] * e) * f;
      }
    }
    return ra;
  }
  for (let y = 0; y < H; y++) { // thu nhỏ: lấy trung bình vùng
    const y0 = Math.floor(y * ky), y1 = Math.max(y0 + 1, Math.min(h, Math.ceil((y + 1) * ky)));
    for (let x = 0; x < W; x++) {
      const x0 = Math.floor(x * kx), x1 = Math.max(x0 + 1, Math.min(w, Math.ceil((x + 1) * kx)));
      let t = 0;
      for (let q = y0; q < y1; q++) for (let p = x0; p < x1; p++) t += a[q * w + p];
      ra[y * W + x] = t / ((y1 - y0) * (x1 - x0));
    }
  }
  return ra;
}

/** Làm nhoè theo hàng rồi theo cột bằng ba lần trung bình trượt, gần như Gauss. */
export function nhoe(a: Float32Array, w: number, h: number, s: number): Float32Array {
  if (s < 0.3) return a.slice();
  if (s < 2) { // bán kính nhỏ: nhân trực tiếp cho đúng
    const r = Math.ceil(s * 3), k = Array.from({ length: 2 * r + 1 }, (_, i) => Math.exp(-((i - r) ** 2) / (2 * s * s))), t = k.reduce((x, y) => x + y, 0);
    const g = new Float32Array(a.length), ra = new Float32Array(a.length);
    for (let y = 0; y < h; y++) for (let x = 0; x < w; x++) { let v = 0; for (let i = -r; i <= r; i++) v += k[i + r] * a[y * w + Math.min(Math.max(x + i, 0), w - 1)]; g[y * w + x] = v / t; }
    for (let y = 0; y < h; y++) for (let i = -r; i <= r; i++) { const q = Math.min(Math.max(y + i, 0), h - 1) * w, m = k[i + r] / t; for (let x = 0; x < w; x++) ra[y * w + x] += m * g[q + x]; }
    return ra;
  }
  return trungBinh(a, w, h, Math.max(1, Math.round((Math.sqrt(4 * s * s + 1) - 1) / 2)), 3);
}
/** Trung bình trong ô vuông bán kính `r`, lặp `lan` lần. */
function trungBinh(a: Float32Array, w: number, h: number, r: number, lan = 1): Float32Array {
  const n = 2 * r + 1;
  let vao = a.slice(), ra = new Float32Array(a.length);
  const truot = (dai: number, so: number, buoc: number, nhay: number) => {
    for (let j = 0; j < so; j++) {
      const o = j * nhay;
      let t = vao[o] * (r + 1);
      for (let i = 1; i <= r; i++) t += vao[o + Math.min(i, dai - 1) * buoc];
      for (let i = 0; i < dai; i++) { ra[o + i * buoc] = t / n; t += vao[o + Math.min(i + r + 1, dai - 1) * buoc] - vao[o + Math.max(i - r, 0) * buoc]; }
    }
    [vao, ra] = [ra, vao];
  };
  for (let i = 0; i < lan; i++) { truot(w, h, 1, w); truot(h, w, w, 1); }
  return vao;
}

/** Giá trị lớn nhất trong ô vuông bán kính `r`. */
function lonNhat(a: Float32Array, w: number, h: number, r: number): Float32Array {
  const g = new Float32Array(a.length), ra = new Float32Array(a.length);
  for (let y = 0; y < h; y++) for (let x = 0, o = y * w; x < w; x++) { let m = 0; for (let i = Math.max(0, x - r), e = Math.min(w - 1, x + r); i <= e; i++) if (a[o + i] > m) m = a[o + i]; g[o + x] = m; }
  for (let y = 0; y < h; y++) for (let i = Math.max(0, y - r), e = Math.min(h - 1, y + r); i <= e; i++) for (let x = 0, o = y * w, q = i * w; x < w; x++) if (g[q + x] > ra[o + x]) ra[o + x] = g[q + x];
  return ra;
}

/** Khoảng cách từ mỗi điểm tới điểm gần nhất có `co` (Felzenszwalb). */
function khoangCach(co: (i: number) => boolean, w: number, h: number): Float32Array {
  const f = new Float32Array(w * h), m = Math.max(w, h), d = new Float64Array(m), v = new Int32Array(m), z = new Float64Array(m + 1), g = new Float64Array(m);
  for (let i = 0; i < f.length; i++) f[i] = co(i) ? 0 : 1e12;
  const mot = (n: number, dau: number, buoc: number) => {
    for (let i = 0; i < n; i++) g[i] = f[dau + i * buoc];
    let k = 0; v[0] = 0; z[0] = -Infinity; z[1] = Infinity;
    for (let q = 1; q < n; q++) {
      let s = (g[q] + q * q - g[v[k]] - v[k] * v[k]) / (2 * q - 2 * v[k]);
      while (s <= z[k]) { k--; s = (g[q] + q * q - g[v[k]] - v[k] * v[k]) / (2 * q - 2 * v[k]); }
      v[++k] = q; z[k] = s; z[k + 1] = Infinity;
    }
    k = 0;
    for (let q = 0; q < n; q++) { while (z[k + 1] < q) k++; d[q] = (q - v[k]) ** 2 + g[v[k]]; }
    for (let i = 0; i < n; i++) f[dau + i * buoc] = d[i];
  };
  for (let x = 0; x < w; x++) mot(h, x, w);
  for (let y = 0; y < h; y++) mot(w, y * w, 1);
  for (let i = 0; i < f.length; i++) f[i] = Math.sqrt(f[i]);
  return f;
}

/** Viền tại mức 0 của `f` (dương là bên trong). Mỗi viền là một vòng kín. */
export function vienMuc(f: Float32Array, w: number, h: number): Diem[][] {
  // Bọc thêm một hàng nền quanh ảnh để viền luôn khép kín.
  const W = w + 2, H = h + 2, lay = (x: number, y: number) => (x < 1 || y < 1 || x > w || y > h ? -1 : f[(y - 1) * w + x - 1]);
  const sau = new Int32Array(2 * W * H).fill(-1);
  const ngang = (x: number, y: number) => 2 * (y * W + x), doc = (x: number, y: number) => 2 * (y * W + x) + 1;
  for (let y = 0; y < H - 1; y++) for (let x = 0; x < W - 1; x++) {
    const a = lay(x, y), b = lay(x + 1, y), c = lay(x + 1, y + 1), d = lay(x, y + 1), k = (a > 0 ? 8 : 0) | (b > 0 ? 4 : 0) | (c > 0 ? 2 : 0) | (d > 0 ? 1 : 0);
    if (k === 0 || k === 15) continue;
    const T = ngang(x, y), B = ngang(x, y + 1), L = doc(x, y), R = doc(x + 1, y);
    // Đi sao cho bên trong luôn nằm bên phải.
    switch (k) {
      case 8: sau[L] = T; break; case 4: sau[T] = R; break; case 2: sau[R] = B; break; case 1: sau[B] = L; break;
      case 12: sau[L] = R; break; case 6: sau[T] = B; break; case 3: sau[R] = L; break; case 9: sau[B] = T; break;
      case 7: sau[T] = L; break; case 11: sau[R] = T; break; case 13: sau[B] = R; break; case 14: sau[L] = B; break;
      case 10: if (a + b + c + d > 0) { sau[L] = B; sau[R] = T; } else { sau[L] = T; sau[R] = B; } break;
      case 5: if (a + b + c + d > 0) { sau[T] = L; sau[B] = R; } else { sau[T] = R; sau[B] = L; } break;
    }
  }
  const diem = (e: number): Diem => {
    const i = e >> 1, x = i % W, y = (i / W) | 0, a = lay(x, y), b = e & 1 ? lay(x, y + 1) : lay(x + 1, y), t = a / (a - b);
    return e & 1 ? { x: x - 0.5, y: y - 0.5 + t } : { x: x - 0.5 + t, y: y - 0.5 };
  };
  const ra: Diem[][] = [];
  for (let e = 0; e < sau.length; e++) {
    if (sau[e] < 0) continue;
    const v: Diem[] = [];
    let q = e;
    while (sau[q] >= 0) { v.push(diem(q)); const s = sau[q]; sau[q] = -1; q = s; }
    if (v.length > 2) ra.push(v);
  }
  return ra;
}
const dienTichVong = (v: Diem[]) => { let s = 0; for (let i = 0, j = v.length - 1; i < v.length; j = i++) s += v[j].x * v[i].y - v[i].x * v[j].y; return s / 2; };

// ---- Khớp đường cong (Schneider): ít điểm nút nhất mà không lệch quá `sai`.
const tru = (a: Diem, b: Diem): Diem => ({ x: a.x - b.x, y: a.y - b.y });
const dvi = (a: Diem): Diem => { const l = Math.hypot(a.x, a.y) || 1; return { x: a.x / l, y: a.y / l }; };
const cham = (a: Diem, b: Diem) => a.x * b.x + a.y * b.y;
const bz = (p: Diem[], t: number): Diem => { const s = 1 - t, a = s * s * s, b = 3 * s * s * t, c = 3 * s * t * t, d = t * t * t; return { x: a * p[0].x + b * p[1].x + c * p[2].x + d * p[3].x, y: a * p[0].y + b * p[1].y + c * p[2].y + d * p[3].y }; };
function khop(d: Diem[], i0: number, i1: number, t0: Diem, t1: Diem, sai: number, ra: Doan[]) {
  const dau = d[i0], cuoi = d[i1], n = i1 - i0;
  const thang = Math.hypot(cuoi.x - dau.x, cuoi.y - dau.y);
  if (n < 2) { ra.push({ loai: 'L', d: cuoi }); return; }
  let vong = 0;
  for (let i = 1; i < n && thang; i++) vong = Math.max(vong, Math.abs((d[i0 + i].x - dau.x) * (cuoi.y - dau.y) - (d[i0 + i].y - dau.y) * (cuoi.x - dau.x)) / thang);
  if (thang && vong < sai * 0.5) { ra.push({ loai: 'L', d: cuoi }); return; }
  const u = new Float64Array(n + 1);
  for (let i = 1; i <= n; i++) u[i] = u[i - 1] + Math.hypot(d[i0 + i].x - d[i0 + i - 1].x, d[i0 + i].y - d[i0 + i - 1].y);
  const dai = u[n] || 1;
  for (let i = 1; i <= n; i++) u[i] /= dai;
  let tach = i0 + (n >> 1);
  for (let lan = 0; lan < 5; lan++) {
    let c00 = 0, c01 = 0, c11 = 0, x0 = 0, x1 = 0;
    for (let i = 0; i <= n; i++) {
      const t = u[i], s = 1 - t, b1 = 3 * s * s * t, b2 = 3 * s * t * t, b0 = s * s * s + b1, b3 = t * t * t + b2;
      const a0 = { x: t0.x * b1, y: t0.y * b1 }, a1 = { x: t1.x * b2, y: t1.y * b2 };
      const q = { x: d[i0 + i].x - dau.x * b0 - cuoi.x * b3, y: d[i0 + i].y - dau.y * b0 - cuoi.y * b3 };
      c00 += cham(a0, a0); c01 += cham(a0, a1); c11 += cham(a1, a1); x0 += cham(a0, q); x1 += cham(a1, q);
    }
    const det = c00 * c11 - c01 * c01;
    let a = det ? (x0 * c11 - x1 * c01) / det : 0, b = det ? (c00 * x1 - c01 * x0) / det : 0;
    if (a < thang * 1e-3 || b < thang * 1e-3 || a > dai * 1.5 || b > dai * 1.5) a = b = thang / 3;
    const p = [dau, { x: dau.x + t0.x * a, y: dau.y + t0.y * a }, { x: cuoi.x + t1.x * b, y: cuoi.y + t1.y * b }, cuoi];
    let xa = 0;
    for (let i = 1; i < n; i++) { const q = bz(p, u[i]), e = (q.x - d[i0 + i].x) ** 2 + (q.y - d[i0 + i].y) ** 2; if (e > xa) { xa = e; tach = i0 + i; } }
    if (xa <= sai * sai) {
      ra.push({ loai: 'C', a: p[1], b: p[2], d: cuoi });
      return;
    }
    if (xa > sai * sai * 20) break;
    for (let i = 1; i < n; i++) { // Newton: dời tham số về chỗ gần nhất trên đường cong
      const t = u[i], s = 1 - t, q = tru(bz(p, t), d[i0 + i]);
      const d1 = { x: 3 * (s * s * (p[1].x - p[0].x) + 2 * s * t * (p[2].x - p[1].x) + t * t * (p[3].x - p[2].x)), y: 3 * (s * s * (p[1].y - p[0].y) + 2 * s * t * (p[2].y - p[1].y) + t * t * (p[3].y - p[2].y)) };
      const d2 = { x: 6 * (s * (p[2].x - 2 * p[1].x + p[0].x) + t * (p[3].x - 2 * p[2].x + p[1].x)), y: 6 * (s * (p[2].y - 2 * p[1].y + p[0].y) + t * (p[3].y - 2 * p[2].y + p[1].y)) };
      const m = cham(d1, d1) + cham(q, d2);
      if (m) u[i] = Math.min(1, Math.max(0, t - cham(q, d1) / m));
    }
  }
  const g = huong(d, tach, i0, i1);
  khop(d, i0, tach, t0, { x: -g.x, y: -g.y }, sai, ra);
  khop(d, tach, i1, g, t1, sai, ra);
}
const huong = (d: Diem[], i: number, tu = 0, den = d.length - 1): Diem => dvi(tru(d[Math.min(i + 3, den)], d[Math.max(i - 3, tu)]));

/** Vòng điểm dày -> đường cong kín. `tron` là số điểm mà góc nhọn đã bị làm tròn; góc nhọn được dựng lại. */
export function vongThanhCong(v: Diem[], sai: number, tron = 4): DuongCon {
  const n = v.length, k = Math.max(2, Math.min(Math.round(tron), n >> 3)), goc = new Float64Array(n), at = (i: number) => v[((i % n) + n) % n];
  for (let i = 0; i < n; i++) { const a = dvi(tru(at(i - k), at(i - 2 * k))), b = dvi(tru(at(i + 2 * k), at(i + k))); goc[i] = Math.acos(Math.min(1, Math.max(-1, cham(a, b)))); }
  const nhon: { i: number; p: Diem; bo: number }[] = [];
  for (let i = 0; i < n; i++) {
    if (goc[i] < 1.2) continue; // góc tù bo rất nhẹ, để nguyên cho khỏi nhầm với vòng tròn nhỏ
    // Chỗ góc lớn thường là một đoạn vài điểm bằng nhau: lấy điểm giữa đoạn.
    let dinh = true, bang = 0;
    for (let j = 1; j <= 2 * k && dinh; j++) if (goc[(i - j + n) % n] > goc[i] - 1e-3 || goc[(i + j) % n] > goc[i] + 1e-3) dinh = false;
    if (!dinh) continue;
    while (bang < k && goc[(i + bang + 1) % n] > goc[i] - 0.02) bang++;
    const m = i + (bang >> 1), a = at(m - k), b = at(m + k), da = dvi(tru(a, at(m - 2 * k))), db = dvi(tru(at(m + 2 * k), b)), det = da.x * db.y - da.y * db.x;
    // Hai cạnh kéo dài gặp nhau gần đó thì đó là góc nhọn thật; đầu nét bo tròn thì hai cạnh gần song song, để nguyên.
    // Vòng tròn nhỏ thì hai cạnh cũng cong đều, nên không tính là góc.
    const cong = (x: Diem, y: Diem) => Math.acos(Math.min(1, Math.max(-1, cham(x, y)))), phu = Math.max(cong(dvi(tru(at(m - 2 * k), at(m - 3 * k))), da), cong(db, dvi(tru(at(m + 3 * k), at(m + 2 * k)))));
    if (n > 30 * k && phu < goc[i] * 0.2 && goc[i] < 2.6 && Math.abs(det) > 0.3) {
      const t = ((b.x - a.x) * db.y - (b.y - a.y) * db.x) / det, p = { x: a.x + da.x * t, y: a.y + da.y * t }, dai = Math.hypot(b.x - a.x, b.y - a.y);
      if (t > 0 && Math.hypot(p.x - at(m).x, p.y - at(m).y) < dai * 0.6 && cham(tru(b, p), db) > 0) nhon.push({ i: m % n, p, bo: Math.round(k * 1.6) });
    }
  }
  nhon.sort((a, b) => a.i - b.i);
  const doan: Doan[] = [];
  if (!nhon.length) { const g = dvi(tru(at(3), at(-3))); khop([...v, v[0]], 0, n, g, { x: -g.x, y: -g.y }, sai, doan); }
  nhon.forEach((m, j) => {
    const s = j + 1 < nhon.length ? nhon[j + 1] : { ...nhon[0], i: nhon[0].i + n }, d: Diem[] = [m.p];
    for (let i = m.i + m.bo; i <= s.i - s.bo; i++) d.push(at(i));
    d.push(s.p);
    khop(d, 0, d.length - 1, dvi(tru(d[Math.min(2, d.length - 1)], d[0])), dvi(tru(d[Math.max(0, d.length - 3)], d[d.length - 1])), sai, doan);
  });
  const dau = nhon.length ? nhon[0].p : v[0], gon: Doan[] = [];
  let tr = dau, giu: Diem[] = []; // gộp các đoạn thẳng nối nhau cùng hướng
  for (const s of doan) {
    const c = gon[gon.length - 1];
    if (s.loai === 'L' && c?.loai === 'L') {
      const g = dvi(tru(s.d, tr)), ds = [...giu, c.d];
      if (ds.every((q) => { const e = tru(q, tr); return Math.abs(e.x * g.y - e.y * g.x) < sai * 0.6 && cham(e, g) > 0; }) && cham(tru(s.d, c.d), g) > 0) { giu = ds; c.d = s.d; continue; }
    }
    if (c) tr = c.d;
    giu = [];
    gon.push({ ...s });
  }
  return { dau, doan: gon, kin: true };
}

export function tachNet(anh: AnhTho, o: TuyChonNet): KetQuaNet {
  const Z = Math.min(6, CANH / Math.max(anh.w, anh.h)), w = Math.max(1, Math.round(anh.w * Z)), h = Math.max(1, Math.round(anh.h * Z)), zx = w / anh.w, zy = h / anh.h;
  const g = nhoe(doiCo(doDam(anh, o.lay), anh.w, anh.h, w, h), w, h, 0.8), r = Math.max(2, Math.round(2 * Z)), dinh = trungBinh(lonNhat(g, w, h, r), w, h, r);
  // Mép nét nằm ở nửa độ đậm của chính nét đó: nét mờ vẫn được lấy, mép mảng đậm không bị xê dịch.
  const k = 2 ** ((0.5 - o.dam) * 3);
  let f: Float32Array = new Float32Array(g.length);
  for (let i = 0; i < f.length; i++) f[i] = Math.min(0.5, Math.max(-0.5, (g[i] - Math.min(0.92, Math.max(0.1, Math.min(0.5, 0.05 + 0.45 * dinh[i]) * k))) * 6));
  const day = o.day * Z;
  if (Math.abs(day) > 0.05) {
    const F = f, ngoai = khoangCach((i) => F[i] > 0, w, h), trong = khoangCach((i) => F[i] <= 0, w, h);
    for (let i = 0; i < f.length; i++) f[i] = Math.min(0.5, Math.max(-0.5, (day - (ngoai[i] ? ngoai[i] - 0.5 : 0.5 - trong[i])) / 2));
  }
  // Ảnh càng nhỏ thì bậc thang của điểm ảnh sau khi phóng càng to, nên làm mịn theo tỉ lệ phóng.
  const ti = Math.max(1, Z / 2);
  f = nhoe(f, w, h, (0.6 + o.min * 3.4) * ti);
  for (let i = 0; i < f.length; i++) f[i] = f[i] + 0.02 || 1e-6;
  const bo = Math.max(6, o.bo * Z * Z), duong = vienMuc(f, w, h).filter((v) => Math.abs(dienTichVong(v)) >= bo).map((v) => vongThanhCong(v, (0.45 + o.min * 0.7) * ti, 3 + 2 * (0.6 + o.min * 3.4) * ti));
  const d = (p: Diem): Diem => ({ x: p.x / zx, y: p.y / zy });
  return { w: anh.w, h: anh.h, soDiem: duong.reduce((t, p) => t + p.doan.length, 0), duong: duong.map((p) => ({ kin: true, dau: d(p.dau), doan: p.doan.map((s) => (s.loai === 'L' ? { loai: 'L', d: d(s.d) } : { loai: 'C', a: d(s.a), b: d(s.b), d: d(s.d) })) })) };
}

/** Tô cọ tròn mép mềm từ a tới b vào lớp giữ/bỏ. Trả về vùng đã đổi. */
export function toCo(lop: Uint8Array, w: number, h: number, a: { x: number; y: number }, b: { x: number; y: number }, r: number, giu: boolean) {
  const x0 = Math.max(0, Math.floor(Math.min(a.x, b.x) - r - 1)), x1 = Math.min(w, Math.ceil(Math.max(a.x, b.x) + r + 1)), y0 = Math.max(0, Math.floor(Math.min(a.y, b.y) - r - 1)), y1 = Math.min(h, Math.ceil(Math.max(a.y, b.y) + r + 1));
  const vx = b.x - a.x, vy = b.y - a.y, l = vx * vx + vy * vy, mem = Math.max(1, r * 0.15);
  for (let y = y0; y < y1; y++) for (let x = x0; x < x1; x++) {
    const px = x + 0.5 - a.x, py = y + 0.5 - a.y, t = l ? Math.min(1, Math.max(0, (px * vx + py * vy) / l)) : 0, m = Math.min(1, Math.max(0, (r - Math.hypot(px - t * vx, py - t * vy)) / mem)), i = y * w + x;
    if (m) lop[i] = giu ? Math.max(lop[i], Math.round(m * 255)) : Math.min(lop[i], Math.round((1 - m) * 255));
  }
  return { x: x0, y: y0, w: Math.max(0, x1 - x0), h: Math.max(0, y1 - y0) };
}
