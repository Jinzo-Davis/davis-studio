// Đường song song (Contour) và rải lỗ theo viền.
import { bienChu, cach2, daoChieu, dienTich, doiCho, giua, tai, thanhDuong, nhanDuong, type Dang, type DangLo, type Diem, type Doan, type DuongCon, type Hinh, type Khung } from './hinh-hoc';
import { sangPaper } from './ghep';

const SAI = 0.001; // sai số khi dời từng đoạn cong
const v = (a: Diem, b: Diem): Diem => ({ x: b.x - a.x, y: b.y - a.y });
const cong = (a: Diem, b: Diem, k = 1): Diem => ({ x: a.x + b.x * k, y: a.y + b.y * k });
const dv = (a: Diem): Diem => { const l = Math.sqrt(a.x * a.x + a.y * a.y) || 1; return { x: a.x / l, y: a.y / l }; };
const cham = (a: Diem, b: Diem) => a.x * b.x + a.y * b.y;
const cheo = (a: Diem, b: Diem) => a.x * b.y - a.y * b.x;
const phap = (t: Diem): Diem => ({ x: t.y, y: -t.x });

type Bz = [Diem, Diem, Diem, Diem];
const huong = (z: Bz, cuoi: boolean): Diem => {
  const [a, b, c, d] = cuoi ? [z[3], z[2], z[1], z[0]] : z;
  const q = [b, c, d].find((p) => cach2(a, p) > 1e-9) ?? d, t = dv(v(a, q));
  return cuoi ? { x: -t.x, y: -t.y } : t;
};
const daoHam = (z: Bz, t: number): Diem => {
  const u = 1 - t, f = (k: 'x' | 'y') => 3 * (u * u * (z[1][k] - z[0][k]) + 2 * u * t * (z[2][k] - z[1][k]) + t * t * (z[3][k] - z[2][k]));
  return dv({ x: f('x'), y: f('y') });
};
export function chatBz(z: Bz, t: number): [Bz, Bz] {
  const a = giua(z[0], z[1], t), b = giua(z[1], z[2], t), c = giua(z[2], z[3], t), d = giua(a, b, t), e = giua(b, c, t), f = giua(d, e, t);
  return [[z[0], a, d, f], [f, e, c, z[3]]];
}
/** Dời một đoạn cong sang phải hướng đi `d` mm, chia đôi tới khi đủ chính xác. */
function doiBz(z: Bz, d: number, ra: Doan[], sau = 0): void {
  const t0 = huong(z, false), t1 = huong(z, true);
  const p0 = cong(z[0], phap(t0), d), p3 = cong(z[3], phap(t1), d);
  const day = v(z[0], z[3]), l = cach2(z[0], z[3]);
  const ti = l > 1e-9 ? cham(v(p0, p3), day) / (l * l) : 1;
  const a = cong(p0, v(z[0], z[1]), ti), b = cong(p3, v(z[3], z[2]), ti);
  const moi: Doan = { loai: 'C', a, b, d: p3 };
  let lech = l > 1e-9 ? 0 : Infinity;
  for (const t of [0.15, 0.3, 0.5, 0.7, 0.85]) {
    const g = tai(z[0], { loai: 'C', a: z[1], b: z[2], d: z[3] }, t);
    lech = Math.max(lech, cach2(tai(p0, moi, t), cong(g, phap(daoHam(z, t)), d)));
  }
  if (lech > SAI && sau < 9) { const [x, y] = chatBz(z, 0.5); doiBz(x, d, ra, sau + 1); doiBz(y, d, ra, sau + 1); }
  else ra.push(moi);
}

/** Cung tròn tâm `o` từ `tu`, quay `goc` radian, kết thúc đúng tại `den`. */
export function cung(o: Diem, tu: Diem, goc: number, den?: Diem): Doan[] {
  const n = Math.max(1, Math.ceil(Math.abs(goc) / (Math.PI / 4) - 1e-9)), b = goc / n, k = (4 / 3) * Math.tan(b / 4);
  const ra: Doan[] = [];
  let p = v(o, tu);
  for (let i = 0; i < n; i++) {
    const c = Math.cos(b), s = Math.sin(b), q = { x: p.x * c - p.y * s, y: p.x * s + p.y * c };
    ra.push({ loai: 'C', a: cong(o, { x: p.x - k * p.y, y: p.y + k * p.x }), b: cong(o, { x: q.x + k * q.y, y: q.y - k * q.x }), d: i === n - 1 && den ? den : cong(o, q) });
    p = q;
  }
  return ra;
}

/** Đường dời thô, còn chỗ tự cắt ở góc lõm. */
function doiTho(p: DuongCon, d: number): DuongCon | null {
  const khuc: { dau: Diem; doan: Doan[]; t0: Diem; t1: Diem; dinh: Diem }[] = [];
  let c = p.dau;
  for (const s of p.doan) {
    const dai = s.loai === 'L' ? cach2(c, s.d) : cach2(c, s.a) + cach2(s.a, s.b) + cach2(s.b, s.d);
    if (dai < 1e-6) continue;
    if (s.loai === 'L') {
      const t = dv(v(c, s.d));
      khuc.push({ dau: cong(c, phap(t), d), doan: [{ loai: 'L', d: cong(s.d, phap(t), d) }], t0: t, t1: t, dinh: s.d });
    } else {
      const z: Bz = [c, s.a, s.b, s.d], doan: Doan[] = [];
      doiBz(z, d, doan);
      khuc.push({ dau: cong(c, phap(huong(z, false)), d), doan, t0: huong(z, false), t1: huong(z, true), dinh: s.d });
    }
    c = s.d;
  }
  if (!khuc.length) return null;
  const doan: Doan[] = [];
  khuc.forEach((k, i) => {
    doan.push(...k.doan);
    const n = khuc[i + 1] ?? (p.kin ? khuc[0] : null);
    if (!n) return;
    const cuoi = doan[doan.length - 1].d, goc = Math.atan2(cheo(k.t1, n.t0), cham(k.t1, n.t0));
    if (cach2(cuoi, n.dau) < 1e-7) return;
    // Phía mở ra ở góc nhọn: kéo dài thành góc (như Corel); góc quá nhọn thì bo tròn.
    if (goc * d > 0 && Math.abs(goc) >= 2.5) return void doan.push(...cung(k.dinh, cuoi, goc, n.dau));
    if (goc * d > 0 && Math.abs(goc) > 1e-3) doan.push({ loai: 'L', d: cong(cuoi, k.t1, Math.abs(d) * Math.tan(Math.abs(goc) / 2)) });
    else if (goc * d < 0 && Math.abs(goc) > 1e-3) doan.push({ loai: 'L', d: k.dinh });
    doan.push({ loai: 'L', d: n.dau });
  });
  const dau = khuc[0].dau;
  if (p.kin) doan[doan.length - 1] = { ...doan[doan.length - 1], d: dau };
  return { dau, doan, kin: p.kin };
}

/** paper tính đoạn thẳng như Bézier có tay cong bằng 0, nên phải đổi sang tỉ lệ chiều dài. */
const thamSo = (p: DuongCon, x: { index: number; time: number }) => (p.doan[x.index].loai === 'L' ? x.time * x.time * (3 - 2 * x.time) : x.time);

/** Bỏ điểm nút thừa nằm giữa hai đoạn thẳng cùng hướng. */
function gon(p: DuongCon): DuongCon {
  const doan: Doan[] = [];
  let truoc = p.dau, c = p.dau;
  for (const s of p.doan) {
    const t = doan[doan.length - 1];
    if (cach2(c, s.d) < 1e-7 && s.loai === 'L') continue;
    if (t?.loai === 'L' && s.loai === 'L' && cham(dv(v(truoc, c)), dv(v(c, s.d))) > 1 - 1e-12) doan[doan.length - 1] = s;
    else { doan.push(s); truoc = c; }
    c = s.d;
  }
  const a = doan[0], z = doan[doan.length - 1];
  if (p.kin && doan.length > 2 && a.loai === 'L' && z.loai === 'L' && cham(dv(v(truoc, c)), dv(v(p.dau, a.d))) > 1 - 1e-12) {
    doan.shift();
    doan[doan.length - 1] = { loai: 'L', d: a.d };
    return { dau: a.d, doan, kin: true };
  }
  return { ...p, doan };
}

function trichKhuc(p: DuongCon, tu: [number, number], den: [number, number]): DuongCon {
  const n = p.doan.length, dinh = (i: number) => (i % n === 0 ? p.dau : p.doan[(i % n) - 1].d);
  const cat = (i: number, a: number, b: number): Doan & { dau: Diem } => {
    const s = p.doan[i % n], c = dinh(i);
    if (s.loai === 'L') return { loai: 'L', dau: giua(c, s.d, a), d: giua(c, s.d, b) };
    let z: Bz = [c, s.a, s.b, s.d];
    if (b < 1) z = chatBz(z, b)[0];
    if (a > 0) z = chatBz(z, a / b)[1];
    return { loai: 'C', dau: z[0], a: z[1], b: z[2], d: z[3] };
  };
  const ra: (Doan & { dau: Diem })[] = [];
  let [i, t] = tu, [j, u] = den;
  if (j < i || (j === i && u <= t)) j += n;
  for (; i <= j; i++, t = 0) { const e = i === j ? u : 1; if (e > t) ra.push(cat(i, t, e)); }
  return { dau: ra[0]?.dau ?? p.dau, kin: false, doan: ra.map(({ dau: _, ...s }) => s as Doan) };
}

/**
 * Đường cách `mm` so với đường gốc. Đường kín: dương ra ngoài, âm vào trong.
 * Đường hở: dương sang phải hướng vẽ, âm sang trái.
 */
export function songSong(ds: DuongCon[], mm: number): DuongCon[] {
  if (!mm) return ds;
  // Có vài hình mà giao điểm trùng khít đúng vào điểm nút; lệch đi 0,0005 mm là qua.
  for (const e of [0, 5e-4, -5e-4, 1.1e-3]) {
    try { return tinhSongSong(ds, mm + e); } catch (x) { if (x instanceof HetCho) throw x; }
  }
  throw new Error('Không tính được đường song song cho hình này. Thử khoảng cách khác.');
}
class HetCho extends Error {}

function tinhSongSong(ds: DuongCon[], mm: number): DuongCon[] {
  const m = Math.abs(mm);
  // Đưa về một chiều: phần thịt luôn nằm bên trái hướng đi, lỗ rỗng đi ngược chiều.
  const kin = ds.filter((p) => p.kin), diem = kin.map((p) => sangPaper(p));
  const gocs = [...ds.filter((p) => !p.kin), ...kin.map((p, i) => {
    const q = diem[i].getPointAt(diem[i].length / 3);
    const sau = diem.filter((o, j) => j !== i && o.contains(q)).length;
    return dienTich(p) > 0 === (sau % 2 === 0) ? p : daoChieu(p);
  })];
  const nen = gocs.map(sangPaper);
  const tho = gocs.map((p) => doiTho(p, mm)).filter((p) => p !== null);
  const hinh = tho.map(sangPaper);

  // Cắt tại mọi giao điểm, bỏ khúc nào nằm gần đường gốc hơn `mm`, rồi nối các khúc còn lại.
  const moc: [number, number][][] = tho.map(() => []);
  hinh.forEach((a, i) => hinh.slice(i).forEach((b, k) => {
    for (const x of k ? a.getIntersections(b) : a.getIntersections()) {
      moc[i].push([x.index, thamSo(tho[i], x)]);
      if (x.intersection) moc[i + k].push([x.intersection.index, thamSo(tho[i + k], x.intersection)]);
    }
  }));
  const xa = (q: Diem) => Math.min(...nen.map((g) => { const z = g.getNearestPoint([q.x, q.y] as unknown as paper.Point); return cach2(q, z); })) > m - 0.005;
  const khuc: DuongCon[] = [], ra: DuongCon[] = [];
  tho.forEach((p, i) => {
    const s = moc[i].sort((a, b) => a[0] - b[0] || a[1] - b[1]).filter((q, j, l) => !j || q[0] !== l[j - 1][0] || q[1] - l[j - 1][1] > 1e-9);
    const doan: [[number, number], [number, number]][] = [];
    if (p.kin) {
      if (!s.length) { if ([0.1, 0.35, 0.6, 0.85].every((t) => xa(hinh[i].getPointAt(hinh[i].length * t)))) ra.push(p); return; }
      s.forEach((q, j) => doan.push([q, s[(j + 1) % s.length]]));
    } else {
      const l: [number, number][] = [[0, 0], ...s, [p.doan.length - 1, 1]];
      for (let j = 1; j < l.length; j++) if (l[j - 1][0] !== l[j][0] || l[j][1] > l[j - 1][1]) doan.push([l[j - 1], l[j]]);
    }
    for (const [a, b] of doan) {
      const k = trichKhuc(p, a, b);
      if (!k.doan.length) continue;
      const h = sangPaper(k);
      if (h.length > 1e-5 && [0.25, 0.5, 0.75].every((t) => xa(h.getPointAt(h.length * t)))) khuc.push(k);
    }
  });
  while (khuc.length) {
    const k = khuc.shift()!, doan = [...k.doan];
    let dau = k.dau, kinLai = false;
    const cuoi = () => doan[doan.length - 1].d;
    for (;;) {
      if (cach2(cuoi(), dau) < 0.01) { doan[doan.length - 1] = { ...doan[doan.length - 1], d: dau }; kinLai = true; break; }
      const j = khuc.findIndex((q) => cach2(q.dau, cuoi()) < 0.01);
      if (j >= 0) { const q = khuc.splice(j, 1)[0]; doan[doan.length - 1] = { ...doan[doan.length - 1], d: q.dau }; doan.push(...q.doan); continue; }
      const i = khuc.findIndex((q) => cach2(q.doan[q.doan.length - 1].d, dau) < 0.01);
      if (i < 0) break;
      const q = khuc.splice(i, 1)[0];
      q.doan[q.doan.length - 1] = { ...q.doan[q.doan.length - 1], d: dau };
      doan.unshift(...q.doan);
      dau = q.dau;
    }
    // Mẩu vụn ở chỗ các đường gần chạm nhau, không phải hình thật.
    const vun = sangPaper({ dau, doan, kin: false }).length < 0.05;
    if (!vun) ra.push({ dau, doan, kin: kinLai });
  }
  const coHo = gocs.some((p) => !p.kin);
  if (!coHo && ra.some((p) => !p.kin)) throw new Error('đứt');
  if (!ra.length) throw new HetCho('Khoảng cách quá lớn, hình không còn chỗ.');
  return ra.map(gon);
}

/** `cach` dương: lỗ nằm phía trong viền. */
export function raiLo(goc: DuongCon[], dia: number, buoc: number, cach: number, nguon?: string, chi?: number): DangLo {
  return { loai: 'lo', goc, tim: songSong(goc, -cach), dia, buoc, cach, ...(chi !== undefined ? { chi } : {}), ...(nguon ? { nguon } : {}) };
}
/** Hai đường như nhau, bỏ qua sai số làm tròn khi lưu file. */
export const giongDuong = (a: DuongCon[], b: DuongCon[]) => a.length === b.length && a.every((p, i) => {
  const q = b[i], g = (x: Diem, y: Diem) => cach2(x, y) < 0.002;
  return p.kin === q.kin && p.doan.length === q.doan.length && g(p.dau, q.dau) && p.doan.every((s, j) => { const t = q.doan[j]; return g(s.d, t.d) && (s.loai === 'L' ? t.loai === 'L' : t.loai === 'C' && g(s.a, t.a) && g(s.b, t.b)); });
});

/** Co giãn các hình `chon` từ khung cũ sang khung mới. Góc bo và thông số lỗ giữ nguyên theo mm. */
export function coGian(ds: Hinh[], chon: (h: Hinh) => boolean, cu: Khung, moi: Khung): Hinh[] {
  const sx = cu.w > 1e-9 ? moi.w / cu.w : 1, sy = cu.h > 1e-9 ? moi.h / cu.h : 1;
  const m: [number, number, number, number, number, number] = [sx, 0, 0, sy, moi.x - cu.x * sx, moi.y - cu.y * sy];
  const giu = Math.abs(sx - 1) < 1e-12 && Math.abs(sy - 1) < 1e-12;
  const mot = (d: Dang): Dang => {
    if (giu) return doiCho(d, m);
    if (d.loai === 'cn' || d.loai === 'tron') return { ...d, x: d.x * sx + m[4], y: d.y * sy + m[5], w: d.w * sx, h: d.h * sy };
    if (d.loai === 'duong') return { loai: 'duong', duong: nhanDuong(d.duong, m) };
    if (d.loai === 'chu') return bienChu(d, m);
    return d;
  };
  const ra = ds.map((h) => (chon(h) ? { ...h, dang: mot(h.dang) } : h));
  if (giu) return ra;
  return ra.map((h, i) => {
    const d = h.dang;
    if (d.loai !== 'lo' || !chon(ds[i])) return h;
    const j = ds.findIndex((n) => n.id === d.nguon);
    const theo = j >= 0 && chon(ds[j]) && giongDuong(thanhDuong(ds[j].dang), d.goc);
    return { ...h, dang: raiLo(theo ? thanhDuong(ra[j].dang) : nhanDuong(d.goc, m), d.dia, d.buoc, d.cach, d.nguon, d.chi) };
  });
}
/** Viền gốc của dãy lỗ, hoặc đường nền của chữ, đã bị sửa sau khi rải hoặc xếp. */
export function vienDaDoi(h: Hinh, ds: Hinh[]): Hinh | null {
  const d = h.dang;
  if (d.loai === 'chu') {
    if (d.xep.kieu !== 'duong') return null;
    const { nguon, duong } = d.xep, n = ds.find((k) => k.id === nguon), p = n && thanhDuong(n.dang)[0];
    // Chữ đi theo cùng lúc với đường nền thì không tính là đổi.
    return p && !giongDuong([p], nhanDuong([duong], d.mt)) ? n : null;
  }
  if (d.loai !== 'lo') return null;
  const n = ds.find((k) => k.id === d.nguon);
  return n && !giongDuong(thanhDuong(n.dang), d.goc) ? n : null;
}
