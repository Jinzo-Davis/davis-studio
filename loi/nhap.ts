// Phần chung khi nhập file của phần mềm khác: màu, nối đoạn, gom lỗ.
import { cach2, daoChieu, doi, khungCua, khungDuong, tai, type Dang, type DangChu, type Diem, type Doan, type DuongCon, type Hinh } from './hinh-hoc';
import { chuanMau, laQuyUoc, mauCua, type MauId, type MauQuyUoc } from './mau';

export interface HinhTho { duong: DuongCon[]; mau: string; /** Màu tô `#rrggbb`. */ to?: string; /** Chữ đã dựng sẵn theo mm, thay cho `duong`. */ chu?: { dang: DangChu; xem: 'lech' | 'font' } }
export interface KetQuaNhap {
  hinh: HinhTho[];
  /** Tên thứ không đọc được → số lượng. */
  bo: Record<string, number>;
  /** File không ghi đơn vị: các cách hiểu, kèm hệ số ra mm. */
  donVi?: { ten: string; k: number }[];
}
export const ghiBo = (bo: Record<string, number>, ten: string, n = 1) => { bo[ten] = (bo[ten] ?? 0) + n; };

/** Các mã màu Corel, Illustrator và RDWorks thường ghi ra cho bốn màu thuần. Ngoài danh sách thì phải hỏi. */
const QUEN: Record<MauQuyUoc, string[]> = {
  do: ['#e30016', '#ff0000', '#ed1c24', '#e31e24', '#ed3237', '#e30613'],
  den: ['#1b1918', '#000000', '#2b2a29', '#231f20', '#373435', '#1d1d1b', '#1f1a17'],
  xanh: ['#009035', '#00ff00', '#009846', '#00a651', '#00a859', '#009640', '#00923f'],
  hong: ['#e30079', '#ff00ff', '#e5097f', '#ec008c', '#ec268f', '#e6007e', '#db147f'],
};
export const doanMau = (hex: string): MauQuyUoc | null => (Object.keys(QUEN) as MauQuyUoc[]).find((m) => QUEN[m].includes(hex)) ?? null;

/** Nối các đoạn hở có đầu trùng nhau. Chỗ có từ ba đầu gặp nhau thì để nguyên vì không biết nối bên nào. */
export function noiDoan(ds: DuongCon[], sai = 0.01): DuongCon[] {
  const xong = ds.filter((p) => p.kin), ho = ds.filter((p) => !p.kin && p.doan.length);
  const cuoi = (p: DuongCon) => p.doan[p.doan.length - 1].d;
  const o = new Map<string, [number, 0 | 1][]>();
  const kh = (x: number, y: number) => `${x},${y}`;
  const dinh = (i: number, d: 0 | 1) => (d ? cuoi(ho[i]) : ho[i].dau);
  ho.forEach((_, i) => ([0, 1] as const).forEach((d) => {
    const p = dinh(i, d), k = kh(Math.floor(p.x / sai), Math.floor(p.y / sai));
    o.set(k, [...(o.get(k) ?? []), [i, d]]);
  }));
  const gap = (i: number, d: 0 | 1): [number, 0 | 1] | null => {
    const p = dinh(i, d), X = Math.floor(p.x / sai), Y = Math.floor(p.y / sai), ra: [number, 0 | 1][] = [];
    for (let x = X - 1; x <= X + 1; x++) for (let y = Y - 1; y <= Y + 1; y++)
      for (const q of o.get(kh(x, y)) ?? []) if ((q[0] !== i || q[1] !== d) && cach2(p, dinh(...q)) < sai) ra.push(q);
    return ra.length === 1 ? ra[0] : null;
  };
  const dung = new Set<number>();
  ho.forEach((_, i0) => {
    if (dung.has(i0)) return;
    // Lùi về đầu chuỗi rồi đi tới.
    let i = i0, d: 0 | 1 = 0;
    const qua = new Set([i0]);
    for (let g = gap(i, d); g && !qua.has(g[0]); g = gap(i, d)) { i = g[0]; d = g[1] ? 0 : 1; qua.add(i); }
    const dau = dinh(i, d), doan: Doan[] = [];
    let kin = false;
    for (;;) {
      dung.add(i);
      const p = d === 0 ? ho[i] : daoChieu(ho[i]);
      doan.push(...p.doan);
      const g = gap(i, d ? 0 : 1);
      if (!g) break;
      if (dung.has(g[0])) { kin = cach2(cuoi(p), dau) < sai; break; }
      doan[doan.length - 1] = { ...doan[doan.length - 1], d: dinh(...g) };
      [i, d] = g;
    }
    if (kin) doan[doan.length - 1] = { ...doan[doan.length - 1], d: dau };
    xong.push({ dau, doan, kin });
  });
  return xong;
}

/** Nhận ra hình tròn để xuất .dxf thành CIRCLE và sửa được đường kính. */
export function laTron(p: DuongCon): Dang | null {
  const k = p.kin && p.doan.length >= 2 && p.doan.length <= 16 && p.doan.every((s) => s.loai === 'C') ? khungDuong([p]) : null;
  if (!k || !(k.w > 0) || Math.abs(k.w - k.h) > 0.01 * k.w) return null;
  const o = { x: k.x + k.w / 2, y: k.y + k.h / 2 }, r = (k.w + k.h) / 4;
  let c = p.dau;
  for (const s of p.doan) {
    for (const t of [0.25, 0.5, 0.75, 1]) if (Math.abs(cach2(tai(c, s, t), o) - r) > 0.01 * r) return null;
    c = s.d;
  }
  return { loai: 'tron', x: o.x - r, y: o.y - r, w: 2 * r, h: 2 * r };
}

/** Chia các lỗ thành từng dãy: lỗ kề nhau theo bước khâu thì cùng dãy. Nhờ vậy quét chọn một cụm là lấy đủ lỗ của cụm đó. */
function gomCum(ds: Hinh[]): Hinh[][] {
  const XA = 8, p = ds.map(({ dang: d }) => (d.loai === 'tron' ? { x: d.x + d.w / 2, y: d.y + d.h / 2 } : { x: 0, y: 0 })), o = new Map<string, number[]>();
  const kh = (x: number, y: number) => `${Math.floor(x / XA)},${Math.floor(y / XA)}`;
  p.forEach((q, i) => { const k = kh(q.x, q.y); o.set(k, [...(o.get(k) ?? []), i]); });
  const ke = p.map((q, i) => [-XA, 0, XA].flatMap((u) => [-XA, 0, XA].flatMap((v) => o.get(kh(q.x + u, q.y + v)) ?? [])).filter((j) => j !== i).map((j) => ({ j, d: cach2(q, p[j]) })));
  const gan = ke.map((k) => Math.min(...k.filter((t) => t.d > 0.05).map((t) => t.d)));
  const goc = p.map((_, i) => i), tim = (i: number): number => { while (goc[i] !== i) i = goc[i] = goc[goc[i]]; return i; };
  ke.forEach((k, i) => { for (const { j, d } of k) if (d <= Math.min(XA, 1.8 * Math.min(gan[i], gan[j])) || d <= 0.05) goc[tim(j)] = tim(i); });
  const ra = new Map<number, Hinh[]>();
  ds.forEach((h, i) => { const g = tim(i); ra.set(g, [...(ra.get(g) ?? []), h]); });
  return [...ra.values()];
}

/** Đổi kết quả đọc thành hình của DS File. `mau` quy màu lạ về bốn màu; null là bỏ. */
/** Để đặt ảnh theo hình đã dựng. `tu`: mỗi hình trả ra là hình thứ mấy trong `kq`; `dx`, `dy`: cả bản vẽ đã dời bao nhiêu. */
export interface Vet { tu: number[]; dx: number; dy: number }
export function thanhHinh(kq: KetQuaNhap, k: number, mau: (hex: string) => MauId | null, vet: Vet = { tu: [], dx: 0, dy: 0 }): Hinh[] {
  const nhan = (p: Diem): Diem => ({ x: p.x * k, y: p.y * k });
  const nhanDuong = (p: DuongCon): DuongCon => ({ dau: nhan(p.dau), kin: p.kin, doan: p.doan.map((s) => (s.loai === 'L' ? { loai: 'L', d: nhan(s.d) } : { loai: 'C', a: nhan(s.a), b: nhan(s.b), d: nhan(s.d) })) });
  const ra: Hinh[] = [], roi = new Map<MauId, DuongCon[]>(), dem: Record<string, number> = {};
  const them = (m: MauId, dang: Dang, to?: string, xem?: Hinh['xem']) => {
    const ten = dang.loai === 'tron' ? 'Hình tròn' : dang.loai === 'chu' ? 'Chữ' : 'Đường';
    vet.tu.push(thu);
    ra.push({ id: crypto.randomUUID(), ten: `${ten} ${(dem[ten] = (dem[ten] ?? 0) + 1)}`, mau: m, ...(to ? { to: doanMau(to) ?? chuanMau(to) } : {}), dang, ...(xem ? { xem } : {}) });
  };
  let thu = 0;
  for (const h of kq.hinh) {
    thu = kq.hinh.indexOf(h, thu);
    const m = mau(h.mau), ds = h.duong.filter((p) => p.doan.length).map(nhanDuong);
    if (m && h.chu) { them(m, h.chu.dang, undefined, h.chu.xem); continue; }
    if (!m || !ds.length) continue;
    if (ds.length === 1 && !ds[0].kin) { roi.set(m, [...(roi.get(m) ?? []), ds[0]]); continue; }
    const tron = ds.length === 1 ? laTron(ds[0]) : null;
    const noi = tron ? [] : noiDoan(ds);
    them(m, tron ?? { loai: 'duong', duong: noi }, tron || noi.some((p) => p.kin) ? h.to : undefined);
  }
  thu = kq.hinh.length;
  for (const [m, ds] of roi) for (const p of noiDoan(ds)) them(m, laTron(p) ?? { loai: 'duong', duong: [p] });
  // Lỗ khâu cùng cỡ gom thành nhóm cho danh sách gọn.
  const co = new Map<string, Hinh[]>();
  for (const h of ra) if (h.dang.loai === 'tron') { const q = `${h.mau} ${h.dang.w.toFixed(2)}`; co.set(q, [...(co.get(q) ?? []), h]); }
  for (const [q, ds] of co) {
    const [m, w] = q.split(' '), ten = `Lỗ ${w.replace('.', ',')} mm ${m === 'den' ? '' : laQuyUoc(m) ? m : mauCua(m as MauId).ten}`.trim();
    const cum = ds.length >= 10 ? gomCum(ds).filter((c) => c.length >= 10) : [];
    cum.forEach((c, i) => { for (const h of c) h.nhom = cum.length > 1 ? `${ten}, dãy ${i + 1}` : ten; });
  }
  const b = khungCua(ra);
  if (!b) return ra;
  Object.assign(vet, { dx: 10 - b.x, dy: 10 - b.y });
  return ra.map((h) => ({ ...h, dang: doi(h.dang, vet.dx, vet.dy) }));
}
