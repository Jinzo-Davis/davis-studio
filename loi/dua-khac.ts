// Đưa phần khắc từ bản demo sang file cắt: tìm miếng cắt trùng dáng với miếng trong demo rồi đặt đúng chỗ tương ứng.
import { phanLop, giuCho } from './anh-demo';
import { bienChu, chiaNho, dienTich, khungCua, khungDuong, laChi, nhanDuong, nhanMaTran, tamLo, thanhDuong, trongDaGiac, type Diem, type DuongCon, type Hinh, type Khung, type MaTran } from './hinh-hoc';

/** Mã của hình được đưa sang, để lần sau thay bản cũ chứ không chồng thêm. */
export const TU_DEMO = 'tudemo-';
const laKhac = (h: Hinh) => !h.an && !giuCho(h) && !laChi(h) && h.dang.loai !== 'lo' && (h.mau === 'xanh' || h.dang.loai === 'chu') && !(h.dang.loai === 'chu' && h.dang.ghiChu);
interface Mieng { q: Diem[]; k: Khung; dt: number; vien: Diem[]; lo: Khung[]; mui: Diem[] }
const giua = (k: Khung): Diem => ({ x: k.x + k.w / 2, y: k.y + k.h / 2 });

/** Các miếng da trong bản vẽ, kèm lỗ thủng và lỗ khâu của từng miếng. */
function cacMieng(ds: Hinh[]): Mieng[] {
  const kin = ds.filter((h) => !h.an && !giuCho(h) && h.mau !== 'xanh' && h.dang.loai !== 'lo' && h.dang.loai !== 'chu').flatMap((h) => thanhDuong(h.dang).filter((p) => p.kin).map((p) => ({ p, anh: h.anh })));
  const trong = ds.filter((h) => !h.an && (h.mau === 'xanh' || h.dang.loai === 'chu' || h.dang.loai === 'lo')).flatMap((h) => khungCua([h]) ?? []);
  const lop = phanLop(kin.map((c) => c.p), { trong, anh: kin.map((c) => c.anh) }), diem = (p: DuongCon) => rai(p, 1);
  const mui = [...ds.filter((h) => !h.an && h.dang.loai === 'lo').flatMap((h) => (h.dang.loai === 'lo' ? tamLo(h.dang).tam : [])), ...kin.filter((_, i) => lop[i].vai === 'cham').map((c) => giua(khungDuong([c.p])!))];
  return kin.flatMap(({ p }, i) => {
    const dt = Math.abs(dienTich(p));
    if ((lop[i].vai !== 'mieng' && lop[i].vai !== 'lop') || dt < 150) return [];
    const k = khungDuong([p])!, q = chiaNho(p, 0.5), lo = kin.filter((_, j) => lop[j].vai === 'lo' && lop[j].cha === i).map((c) => c.p);
    return [{ q, k, dt, vien: [...diem(p), ...lo.flatMap(diem)], lo: lo.map((d) => khungDuong([d])!), mui: mui.filter((d) => d.x > k.x && d.x < k.x + k.w && d.y > k.y && d.y < k.y + k.h && trongDaGiac(d, q)) }];
  });
}
/** Rải điểm cách đều `buoc` mm trên đường. */
function rai(p: DuongCon, buoc: number): Diem[] {
  const q = chiaNho(p, 0.5), ra: Diem[] = [];
  if (p.kin) q.push(q[0]);
  let du = 0;
  for (let i = 1; i < q.length; i++) {
    const a = q[i - 1], b = q[i], l = Math.hypot(b.x - a.x, b.y - a.y);
    for (; du < l; du += buoc) ra.push({ x: a.x + ((b.x - a.x) * du) / l, y: a.y + ((b.y - a.y) * du) / l });
    du -= l;
  }
  return ra;
}
const O = 1, SAT = 0.9;
/** Bảng ô để hỏi nhanh "gần đây có điểm nào không". */
function bang(ds: Diem[]) {
  const m = new Map<string, Diem[]>();
  for (const d of ds) { const k = `${Math.floor(d.x / O)},${Math.floor(d.y / O)}`; const c = m.get(k); if (c) c.push(d); else m.set(k, [d]); }
  return (x: number, y: number) => {
    const a = Math.floor(x / O), b = Math.floor(y / O);
    for (let i = a - 1; i <= a + 1; i++) for (let j = b - 1; j <= b + 1; j++) for (const d of m.get(`${i},${j}`) ?? []) if ((d.x - x) ** 2 + (d.y - y) ** 2 <= SAT * SAT) return true;
    return false;
  };
}
const QUAY: MaTran[] = [[1, 0, 0, 1, 0, 0], [0, 1, -1, 0, 0, 0], [0, -1, 1, 0, 0, 0], [-1, 0, 0, -1, 0, 0]], LAT: MaTran = [-1, 0, 0, 1, 0, 0];
const ap = (m: MaTran, d: Diem): Diem => ({ x: m[0] * d.x + m[2] * d.y + m[4], y: m[1] * d.x + m[3] * d.y + m[5] });
const apK = (m: MaTran, k: Khung): Khung => { const a = ap(m, k), b = ap(m, { x: k.x + k.w, y: k.y + k.h }); return { x: Math.min(a.x, b.x), y: Math.min(a.y, b.y), w: Math.abs(a.x - b.x), h: Math.abs(a.y - b.y) }; };

/** Đặt miếng `a` lên miếng `b` sao cho viền trùng nhau nhiều nhất. Miếng cắt có thể to hơn (có phần gập vào trong). */
function khopNhat(a: Mieng, b: Mieng, coVien: ReturnType<typeof bang>, coMui: ReturnType<typeof bang>, lat: boolean): { m: MaTran; diem: number } {
  let tot = { m: QUAY[0], diem: 0 };
  if (b.dt < a.dt * 0.5) return tot;
  for (const [i, quay] of QUAY.entries()) {
    const r = lat ? nhanMaTran(quay, LAT) : quay, k = apK(r, a.k), dx = new Set<number>(), dy = new Set<number>(), them = (p: Khung, q: Khung) => { for (const t of [0, 0.5, 1]) { dx.add(Math.round((q.x + q.w * t - p.x - p.w * t) * 20) / 20); dy.add(Math.round((q.y + q.h * t - p.y - p.h * t) * 20) / 20); } };
    them(k, b.k);
    for (const l of a.lo) { const s = apK(r, l); for (const t of b.lo) if (Math.abs(s.w - t.w) < 1 && Math.abs(s.h - t.h) < 1) them(s, t); }
    const v = a.vien.map((d) => ap(r, d)), thua = v.filter((_, j) => j % 6 === 0), mui = a.mui.map((d) => ap(r, d));
    for (const x of dx) for (const y of dy) {
      const ti = (ds: Diem[], co: typeof coVien) => ds.reduce((n, d) => n + (co(d.x + x, d.y + y) ? 1 : 0), 0) / (ds.length || 1);
      if (ti(thua, coVien) < 0.35) continue;
      // Lỗ khâu trùng nhau thì chắc hơn; hai hướng ngang nhau thì lấy hướng không xoay.
      const diem = ti(v, coVien) + (mui.length ? 0.2 * ti(mui, coMui) : 0) + (b.mui.length ? 0.05 : 0) + (i ? 0 : 0.01);
      if (diem > tot.diem) tot = { m: [r[0], r[1], r[2], r[3], x, y], diem };
    }
  }
  return tot;
}

export interface KetQuaDua { hinh: Hinh[]; moi: string[]; /** Số phần khắc đã vào đúng miếng. */ khop: number; /** Số miếng cắt nhận phần khắc. */ mieng: number; /** Tên phần khắc chưa tìm được chỗ, để cạnh file cắt. */ chua: string[]; /** Tên phần nằm ngoài sản phẩm trong demo, không đưa sang. */ ngoai: string[] }
const DU = 0.5;
/** Dấu của phần khắc trong demo: đổi chữ, đổi cỡ, đổi chỗ thì dấu đổi. */
export function dauKhac(demo: Hinh[]): string {
  let n = 5381;
  for (const h of demo.filter(laKhac)) {
    const k = khungCua([h])!, s = `${h.dang.loai === 'chu' ? h.dang.nd + h.dang.font.id : thanhDuong(h.dang).length}|${[k.x, k.y, k.w, k.h].map((v) => Math.round(v)).join()}`;
    for (let i = 0; i < s.length; i++) n = ((n * 33) ^ s.charCodeAt(i)) >>> 0;
  }
  return n.toString(36);
}
export const coKhac = (demo: Hinh[]) => demo.some(laKhac);

export function duaKhac(demo: Hinh[], cat0: Hinh[]): KetQuaDua {
  const cat = cat0.filter((h) => !h.id.startsWith(TU_DEMO)), dau = dauKhac(demo), mD = cacMieng(demo), mC = cacMieng(cat).map((c) => ({ c, vien: bang(c.vien), mui: bang(c.mui) }));
  const cum = new Map<string, Hinh[]>();
  for (const h of demo.filter(laKhac)) { const k = h.nhom ?? h.id; cum.set(k, [...(cum.get(k) ?? []), h]); }
  const ra: KetQuaDua = { hinh: cat, moi: [], khop: 0, mieng: 0, chua: [], ngoai: [] }, them: Hinh[] = [], daCo: Khung[] = [], nhan = new Set<Mieng>(), nho = new Map<Mieng, { c: Mieng; m: MaTran }[]>();
  // Phần khắc có sẵn trong file cắt (logo Davis chẳng hạn): trùng chỗ, trùng cỡ thì không đặt thêm.
  const cumCat = new Map<string, Hinh[]>();
  for (const h of cat.filter(laKhac)) { const k = h.nhom ?? h.id; cumCat.set(k, [...(cumCat.get(k) ?? []), h]); }
  for (const c of cumCat.values()) daCo.push(khungCua(c)!);
  const trung = (k: Khung) => daCo.some((q) => Math.abs(q.x - k.x) < 1 && Math.abs(q.y - k.y) < 1 && Math.abs(q.w - k.w) < 1 && Math.abs(q.h - k.h) < 1);
  const tim = (a: Mieng) => {
    let r = nho.get(a);
    if (!r) {
      const t = mC.map(({ c, vien, mui }) => ({ c, ...khopNhat(a, c, vien, mui, false), lat: khopNhat(a, c, vien, mui, true).diem })), max = Math.max(0, ...t.map((x) => x.diem));
      // Miếng vẽ soi gương thì không tự đặt: chữ có thể nằm nhầm mặt da.
      r = t.filter((x) => x.diem >= DU && x.diem >= max - 0.04 && x.lat < x.diem + 0.1);
      nho.set(a, r);
    }
    return r;
  };
  const chep = (c: Hinh[], m: MaTran) => { const nhom = c[0].nhom && `${c[0].nhom} ${them.length + 1}`; for (const h of c) { const d = h.dang; them.push({ ...h, id: `${TU_DEMO}${dau}-${them.length}`, mau: 'xanh', to: undefined, khoa: undefined, dien: undefined, nhom, dang: d.loai === 'chu' ? bienChu(d, m) : { loai: 'duong', duong: nhanDuong(thanhDuong(d), m) } }); } };
  const khungCat = khungCua(cat), cho: Hinh[][] = [];
  for (const c of cum.values()) {
    const k = khungCua(c)!, g = giua(k), bao = mD.filter((x) => trongDaGiac(g, x.q)).sort((x, y) => x.dt - y.dt), a = bao[0];
    const ten = c.length > 1 && c[0].nhom ? c[0].nhom : c[0].dang.loai === 'chu' ? c[0].dang.nd.split('\n')[0].slice(0, 40) : c[0].ten;
    if (!a) { ra.ngoai.push(ten); continue; }
    let noi = tim(a);
    // Khung tem nhỏ in thẳng trên da thì không có miếng cắt riêng: lấy miếng da chứa nó. Miếng to như ngăn ví thì không, kẻo khắc nhầm miếng.
    for (let i = 1; !noi.length && i < bao.length && bao[i - 1].dt < bao[i].dt * 0.05; i++) noi = tim(bao[i]);
    if (!noi.length) { cho.push(c); ra.chua.push(ten); continue; }
    ra.khop++;
    for (const { c: b, m } of noi) {
      const q = apK(m, k);
      nhan.add(b);
      if (trung(q)) continue;
      daCo.push(q);
      chep(c, m);
    }
  }
  if (cho.length) {
    // Để thành hàng dưới file cắt cho người vẽ tự kéo vào.
    let x = khungCat?.x ?? 0;
    const y = khungCat ? khungCat.y + khungCat.h + 15 : 0;
    for (const c of cho) { const k = khungCua(c)!; chep(c, [1, 0, 0, 1, x - k.x, y - k.y]); x += k.w + 15; }
  }
  return { ...ra, hinh: [...cat, ...them], moi: them.map((h) => h.id), mieng: nhan.size };
}
