// Chữ → đường cong. Dàn chữ bằng HarfBuzz (bộ dàn chữ của Chrome) nên dấu, kerning, nối nét đúng như font.
// File này nặng (kèm .wasm), app chỉ tải khi dùng tới chữ.
import * as hb from 'harfbuzzjs';
import { doanBangMa, laFontHoa, maCu, type BangMa } from './bang-ma';
import { pp, sangPaper, tuPaper } from './ghep';
import { cach2, chiaNho, daoChieu, dienTich, khungDuong, nhanDuong, nhanMaTran, type DangChu, type Diem, type DuongCon, type Khung } from './hinh-hoc';
import { docD } from './nhap-svg';

export { laFontHoa };
interface Net { duong: DuongCon[]; k: Khung | null }
/** Một chữ: có thể gồm nhiều nét (thân và dấu) nhưng luôn xoay cùng nhau. */
interface Cum { net: { g: Net; k: number; x: number; y: number }[]; x: number; rong: number }

export class PhongChu {
  readonly ten: string;
  readonly kieu: string;
  readonly dam: boolean;
  readonly nghieng: boolean;
  readonly bang: BangMa;
  /** Chiều cao chữ hoa, theo đơn vị của font. */
  readonly caoHoa: number;
  /** Cỡ chữ (ô vuông em), theo đơn vị của font. */
  readonly em: number;
  /** Font chữ hoa đi kèm (TCVN3): dùng cho chữ hoa có dấu. */
  hoa?: PhongChu;
  private f: hb.Font;
  private co: Set<number>;
  private nho = new Map<number, Net>();

  constructor(byte: ArrayBuffer | Uint8Array, o: { wght?: number; bang?: BangMa } = {}) {
    const face = new hb.Face(new hb.Blob(byte));
    this.co = new Set(face.collectUnicodes());
    if (!this.co.size || !(face.upem > 0)) throw new Error('File này không phải font .ttf/.otf hoặc đã bị hỏng.');
    this.f = new hb.Font(face);
    this.em = face.upem;
    if (o.wght) this.f.setVariations([new hb.Variation('wght', o.wght)]);
    const ten = (...id: number[]) => { for (const i of id) { const t = face.getName(i, 'en')?.trim(); if (t) return t; } return ''; };
    this.ten = ten(16, 1, 4) || 'Font không tên';
    this.kieu = ten(17, 2) || 'Regular';
    this.dam = o.wght ? o.wght >= 600 : /bold|black|heavy|đậm/i.test(this.kieu);
    this.nghieng = /italic|oblique/i.test(this.kieu);
    this.bang = o.bang ?? doanBangMa(this.ten, (m) => this.co.has(m));
    const H = this.f.nominalGlyph(0x48) ?? this.f.nominalGlyph(0xf048), kh = H ? this.net(H).k : null;
    this.caoHoa = kh && kh.h > 0 ? kh.h : face.upem * 0.7;
  }

  /** Font có đủ mọi chữ tiếng Việt thường và hoa không. */
  duDau(chu: string[]): boolean {
    if (this.bang !== 'unicode') return true;
    return chu.every((c) => this.co.has(c.codePointAt(0)!));
  }

  /** Nét của một glyph, đã hợp các phần chồng nhau trong chính nó. Trục Y hướng xuống. */
  private net(g: number): Net {
    let n = this.nho.get(g);
    if (!n) {
      const d = this.f.glyphToPath(g);
      const duong = d ? nhanDuong(docD(d).filter((p) => p.doan.length > 1).map((p) => ({ ...p, kin: true })), [1, 0, 0, -1, 0, 0]) : [];
      const sach = hop([duong]);
      this.nho.set(g, (n = { duong: sach, k: khungDuong(sach) }));
    }
    return n;
  }

  /** Dàn một dòng. Trả các chữ theo đơn vị đã nhân `co` (mm), và các ký tự font không có. */
  dan(dong: string, caoMm: number, gian: number, thieu: Set<string>): { chu: Cum[]; rong: number } {
    const ra: Cum[] = [];
    let X = 0;
    for (const [font, chu] of this.chiaDoan(dong.normalize('NFC'), thieu)) {
      const k = caoMm / font.caoHoa, b = new hb.Buffer();
      const tu = [...chu].map((c) => ({ c, ma: font.bang === 'unicode' ? c : maCu(c, font.bang) ?? c }));
      const viTri: string[] = [];
      for (const t of tu) for (let i = 0; i < t.ma.length; i++) viTri.push(t.c);
      b.addText(tu.map((t) => t.ma).join(''));
      b.guessSegmentProperties();
      // Bảng mã cũ dùng cả mã "gạch nối mềm" để vẽ chữ ư: không cho HarfBuzz giấu đi.
      if (font.bang !== 'unicode') b.setFlags(4);
      hb.shape(font.f, b, gian ? [new hb.Feature('liga', 0), new hb.Feature('clig', 0)] : []);
      const I = b.getGlyphInfos(), P = b.getGlyphPositions();
      I.forEach((q, i) => {
        if (q.codepoint === 0) thieu.add(viTri[q.cluster] ?? '?');
        if (i === 0 || (I[i - 1].cluster !== q.cluster && viTriKhac(tu, q.cluster))) { if (ra.length) X += gian; ra.push({ net: [], x: X, rong: 0 }); }
        const c = ra[ra.length - 1], rong = P[i].xAdvance * k;
        if (q.codepoint) c.net.push({ g: font.net(q.codepoint), k, x: X - c.x + P[i].xOffset * k, y: -P[i].yOffset * k });
        c.rong += rong;
        X += rong;
      });
    }
    return { chu: ra, rong: Math.max(0, X) };
  }

  /** Chia dòng theo font: chữ hoa có dấu của font .Vn nằm ở font đuôi "H". */
  private chiaDoan(dong: string, thieu: Set<string>): [PhongChu, string][] {
    if (this.bang !== 'tcvn3') return [[this, dong]];
    if (laFontHoa(this.ten)) return [[this, dong.toLowerCase()]];
    const ra: [PhongChu, string][] = [];
    for (const c of dong) {
      const can = maCu(c, 'tcvn3') === null && maCu(c.toLowerCase(), 'tcvn3') !== null;
      if (can && !this.hoa) { thieu.add(c); continue; }
      const f = can ? this.hoa! : this, z = can ? c.toLowerCase() : c, t = ra[ra.length - 1];
      if (t?.[0] === f) t[1] += z; else ra.push([f, z]);
    }
    return ra;
  }
}
/** Cụm ở vị trí `v` có bắt đầu một chữ mới không (VNI dùng hai mã cho một chữ). */
function viTriKhac(tu: { ma: string }[], v: number): boolean {
  let n = 0;
  for (const t of tu) { if (n === v) return true; n += t.ma.length; if (n > v) return false; }
  return true;
}

/** Hợp nhiều hình thành một, theo quy tắc tô của font (nonzero). */
function hop(ds: DuongCon[][]): DuongCon[] {
  const { CompoundPath } = pp();
  const dem = ds.reduce((a, d) => a + d.length, 0);
  if (dem === 0) return [];
  const tao = (d: DuongCon[]) => new CompoundPath({ children: d.map(sangPaper), fillRule: 'nonzero', insert: false });
  let k: paper.PathItem = tao(ds[0]).unite(undefined as never, { insert: false });
  for (const d of ds.slice(1)) k = k.unite(tao(d), { insert: false });
  return ((k.children?.length ? k.children : [k]) as paper.Path[]).filter((p) => p.curves?.length && Math.abs(p.area) > 1e-9).map(tuPaper);
}
const cham = (a: Khung, b: Khung) => a.x < b.x + b.w && b.x < a.x + a.w && a.y < b.y + b.h && b.y < a.y + a.h;

/** Hàn các chữ chạm nhau; chữ đứng riêng giữ nguyên. */
function han(ds: DuongCon[][]): DuongCon[] {
  const o = ds.filter((d) => d.length).map((d) => ({ d, k: khungDuong(d)! })), cha = o.map((_, i) => i);
  const goc = (i: number): number => (cha[i] === i ? i : (cha[i] = goc(cha[i])));
  o.forEach((a, i) => o.forEach((b, j) => { if (j > i && cham(a.k, b.k)) cha[goc(j)] = goc(i); }));
  const cum = new Map<number, DuongCon[][]>();
  o.forEach((a, i) => cum.set(goc(i), [...(cum.get(goc(i)) ?? []), a.d]));
  return [...cum.values()].flatMap((c) => (c.length === 1 ? c[0] : hop(c)));
}

/** Đường nền của chữ: vị trí và hướng tại quãng đường `s` tính từ điểm căn. */
type Nen = (s: number, dy: number) => { p: Diem; goc: number };

function nenTheoDuong(q: Diem[], kin: boolean, moc: number, cach: number): { nen: Nen; dai: number } {
  const s = [0];
  for (let i = 1; i < q.length; i++) s.push(s[i - 1] + cach2(q[i - 1], q[i]));
  const L = s[s.length - 1];
  return {
    dai: L,
    nen(t, dy) {
      let v = t + moc * L;
      if (kin) v = ((v % L) + L) % L;
      let a = 1, b = q.length - 1;
      while (a < b) { const m = (a + b) >> 1; if (s[m] < v) a = m + 1; else b = m; }
      const A = q[a - 1], B = q[a], l = s[a] - s[a - 1] || 1, u = (v - s[a - 1]) / l; // ngoài hai đầu: đi thẳng tiếp
      const g = Math.atan2(B.y - A.y, B.x - A.x), n = dy - cach;
      return { p: { x: A.x + (B.x - A.x) * u - Math.sin(g) * n, y: A.y + (B.y - A.y) * u + Math.cos(g) * n }, goc: g };
    },
  };
}

/** Vị trí (0–1) của giữa cạnh trên cùng hoặc dưới cùng trên hình kín. */
function mocKin(q: Diem[], day: boolean): number {
  const y = q.reduce((a, p) => (day ? Math.max(a, p.y) : Math.min(a, p.y)), day ? -Infinity : Infinity), xs = q.filter((p) => Math.abs(p.y - y) < 1e-6).map((p) => p.x);
  const c = { x: (Math.min(...xs) + Math.max(...xs)) / 2, y };
  let L = 0, s = 0, gan = Infinity;
  for (let i = 1; i < q.length; i++) {
    const a = q[i - 1], b = q[i], l = cach2(a, b), u = l ? Math.max(0, Math.min(1, ((c.x - a.x) * (b.x - a.x) + (c.y - a.y) * (b.y - a.y)) / (l * l))) : 0;
    const d = Math.hypot(a.x + (b.x - a.x) * u - c.x, a.y + (b.y - a.y) * u - c.y);
    if (d < gan - 1e-9) { gan = d; s = L + l * u; }
    L += l;
  }
  return L ? s / L : 0;
}

const CAN = { trai: 0, giua: 0.5, phai: 1 };
/** Đường nền theo kiểu xếp. `daiNhat`: bề dài dòng dài nhất. */
function chonNen(d: DangChu, daiNhat: number): { nen: Nen; tran: boolean } {
  const x = d.xep, can = CAN[d.can];
  let nen: Nen = (s, dy) => ({ p: { x: s, y: dy }, goc: 0 }), tran = false;
  if (x.kieu === 'tron') {
    const len = x.phia === 'tren';
    nen = (s, dy) => {
      const r = len ? x.r - dy : x.r + dy;
      if (r < d.co * 0.2) throw new Error('Bán kính quá nhỏ so với số dòng chữ.');
      const a = s / r;
      return len ? { p: { x: r * Math.sin(a), y: x.r - r * Math.cos(a) }, goc: a } : { p: { x: r * Math.sin(a), y: -x.r + r * Math.cos(a) }, goc: -a };
    };
    tran = daiNhat > 2 * Math.PI * x.r;
  } else if (x.kieu === 'song') {
    // Chữ đi theo sóng nên trải theo chiều ngang luôn ngắn hơn `daiNhat`.
    const nua = daiNhat + x.dai, n = Math.min(20000, Math.max(200, Math.ceil((2 * nua) / Math.min(0.2, x.dai / 60))));
    const q = Array.from({ length: n + 1 }, (_, i): Diem => { const u = -nua + (2 * nua * i) / n; return { x: u, y: (-x.cao / 2) * Math.sin((2 * Math.PI * u) / x.dai) }; });
    const theo = nenTheoDuong(q, false, 0.5, 0).nen;
    nen = (s, dy) => {
      const { p } = theo(s, 0), g = Math.atan(((-Math.PI * x.cao) / x.dai) * Math.cos((2 * Math.PI * p.x) / x.dai));
      return { p: { x: p.x - Math.sin(g) * dy, y: p.y + Math.cos(g) * dy }, goc: g };
    };
  } else if (x.kieu === 'duong') {
    // Hình kín: chữ nằm ngoài, đặt ở đỉnh; sang phía bên kia thì nằm trong, đặt ở đáy. Hai chỗ này chữ đều đứng thẳng.
    const kin = x.duong.kin, p = (kin && dienTich(x.duong) < 0) !== !!x.dao ? daoChieu(x.duong) : x.duong, q = chiaNho(p, 0.05);
    const t = nenTheoDuong(q, kin, kin ? mocKin(q, !!x.dao) : can, x.cach);
    nen = (s, dy) => t.nen(s + x.lech, dy);
    tran = daiNhat > t.dai + 1e-6;
  }
  return { nen, tran };
}

/** Chữ chạy theo đường: điểm giữ chữ trên đường, và số `lech` để điểm đó tới chỗ gần `toi` nhất. */
export function truotChu(d: DangChu, toi?: Diem): { neo: Diem; lech: number } | null {
  if (d.xep.kieu !== 'duong') return null;
  const x = d.xep, kin = x.duong.kin, [a, b, c, e, f, g] = d.mt, det = a * e - b * c;
  let lech = x.lech;
  if (toi && Math.abs(det) > 1e-12) {
    const u = toi.x - f, v = toi.y - g, p = { x: (e * u - c * v) / det, y: (a * v - b * u) / det };
    const q = chiaNho((kin && dienTich(x.duong) < 0) !== !!x.dao ? daoChieu(x.duong) : x.duong, 0.05);
    let L = 0, s = 0, gan = Infinity;
    for (let i = 1; i < q.length; i++) {
      const A = q[i - 1], B = q[i], l = cach2(A, B), t = l ? Math.max(0, Math.min(1, ((p.x - A.x) * (B.x - A.x) + (p.y - A.y) * (B.y - A.y)) / (l * l))) : 0, k = Math.hypot(A.x + (B.x - A.x) * t - p.x, A.y + (B.y - A.y) * t - p.y);
      if (k < gan) { gan = k; s = L + l * t; }
      L += l;
    }
    lech = s - L * (kin ? mocKin(q, !!x.dao) : CAN[d.can]);
    if (kin) { if (lech > L / 2) lech -= L; if (lech < -L / 2) lech += L; }
  }
  const { p } = chonNen({ ...d, xep: { ...x, lech, cach: 0 } }, 0).nen(0, 0);
  return { neo: { x: a * p.x + c * p.y + f, y: b * p.x + e * p.y + g }, lech };
}

/** Chỗ đặt con trỏ khi gõ chữ ngay trên bản vẽ: chân và đỉnh con trỏ ở trước ký tự thứ `i` của nội dung. */
export interface ConTro { i: number; duoi: Diem; tren: Diem }
export function viTriCon(font: PhongChu, d: DangChu): ConTro[][] {
  const bo = new Set<string>(), dong = d.nd.split('\n'), rong = (t: string) => (t ? font.dan(t, d.co, d.gian, bo).rong : 0), dai = dong.map(rong);
  const { nen } = chonNen(d, Math.max(0, ...dai)), [a, b, c, e, f, g] = d.mt, dat = (p: Diem): Diem => ({ x: a * p.x + c * p.y + f, y: b * p.x + e * p.y + g });
  let dau = 0;
  return dong.map((t, k) => {
    const y = k * d.co * d.dong, ra: ConTro[] = [];
    let i = 0;
    for (const kt of ['', ...t]) {
      i += kt.length;
      const { p, goc } = nen(rong(t.slice(0, i)) - dai[k] * CAN[d.can], y), len = (h: number) => dat({ x: p.x + Math.sin(goc) * h, y: p.y - Math.cos(goc) * h });
      ra.push({ i: dau + i, duoi: len(-0.25 * d.co), tren: len(1.2 * d.co) });
    }
    dau += t.length + 1;
    return ra;
  });
}

export interface KetQuaChu { duong: DuongCon[]; thieu: string[]; tran: boolean }

/** Tính lại nét chữ theo thông số. Chưa có chữ nào vẽ được thì `duong` rỗng. */
export function dungChu(font: PhongChu, d: DangChu): KetQuaChu {
  const thieu = new Set<string>(), dong = d.nd.split('\n').map((t) => font.dan(t, d.co, d.gian, thieu));
  const can = CAN[d.can], { nen, tran } = chonNen(d, Math.max(0, ...dong.map((r) => r.rong)));
  const buoc = d.co * d.dong;
  const net = dong.flatMap((r, i) => r.chu.map((c) => {
    const giua = c.x + c.rong / 2, { p, goc } = nen(giua - r.rong * can, i * buoc), C = Math.cos(goc), S = Math.sin(goc);
    const dat = nhanMaTran(d.mt, [C, S, -S, C, p.x, p.y]);
    return c.net.flatMap((n) => nhanDuong(n.g.duong, nhanMaTran(dat, [n.k, 0, 0, n.k, n.x - c.rong / 2, n.y])));
  }));
  return { duong: han(net), thieu: [...thieu], tran };
}
