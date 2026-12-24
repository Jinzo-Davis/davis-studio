// Bút vẽ và chỉnh điểm nút.
import { boGoc, cach2, tai, type Diem, type Doan, type DuongCon, type Hinh } from '../../../loi/hinh-hoc';
import { chatBz } from '../../../loi/song-song';
import { bv, dangChon, doiSangDuong, lam, sua, suaDuoc, them } from '../ban-ve';
import { bao, soVn } from '../chung';
import { batDiem, boBat, congCu, nhanMm, nhin, px, tam, trung, ve, veKhung } from '../khung-ve';

/** Điểm nút: tay cong vào và ra (nếu có). */
export interface Nut { p: Diem; vao?: Diem; ra?: Diem }
interface Net { nut: Nut[]; kin: boolean }

export function sangNut(p: DuongCon): Net {
  const nut: Nut[] = [{ p: p.dau }];
  p.doan.forEach((s, i) => {
    if (s.loai === 'C') nut[nut.length - 1].ra = s.a;
    const vao = s.loai === 'C' ? s.b : undefined;
    if (p.kin && i === p.doan.length - 1) nut[0].vao = vao; else nut.push({ p: s.d, vao });
  });
  return { nut, kin: p.kin };
}
export function tuNut({ nut, kin }: Net): DuongCon {
  const doan: Doan[] = [];
  for (let i = 0; i < nut.length - (kin ? 0 : 1); i++) {
    const a = nut[i], b = nut[(i + 1) % nut.length];
    doan.push(a.ra || b.vao ? { loai: 'C', a: a.ra ?? a.p, b: b.vao ?? b.p, d: b.p } : { loai: 'L', d: b.p });
  }
  return { dau: nut[0].p, doan, kin };
}
const doi = (p: Diem, q: Diem): Diem => ({ x: 2 * p.x - q.x, y: 2 * p.y - q.y });
const o = (q: Diem, chon: boolean, them = '') => `<rect ${them} x="${q.x - 4.5}" y="${q.y - 4.5}" width="9" height="9" fill="${chon ? '#1a5fd0' : '#fff'}" stroke="#1a5fd0" stroke-width="1.5"/>`;
/** Tay cong: nét đứt và mũi tên như Corel; vòng tròn trong suốt để dễ bấm trúng. */
const tay = (a: Diem, b: Diem, them = '') => {
  const g = (Math.atan2(b.y - a.y, b.x - a.x) * 180) / Math.PI;
  return `<g pointer-events="none"><path d="M${a.x} ${a.y}L${b.x} ${b.y}" stroke="#1a5fd0" stroke-dasharray="4 3"/><path transform="translate(${b.x} ${b.y}) rotate(${g})" d="M6 0L-6 5.5V-5.5z" fill="#1a5fd0"/></g>${them ? `<circle ${them} cx="${b.x}" cy="${b.y}" r="9" fill="transparent"/>` : ''}`;
};

// ---- Bút vẽ (F5)
let but: Nut[] = [], ngoai: Diem | null = null, kinBut = false;
const goc45 = (a: Diem, p: Diem): Diem => { const g = (Math.round(Math.atan2(p.y - a.y, p.x - a.x) / (Math.PI / 4)) * Math.PI) / 4, l = cach2(a, p); return { x: a.x + l * Math.cos(g), y: a.y + l * Math.sin(g) }; };
const xemBut = () => {
  const n = kinBut || !ngoai ? but : [...but, { p: ngoai }];
  tam.xem = n.length > 1 ? [tuNut({ nut: n, kin: kinBut })] : null;
  veKhung();
};
const cham1 = (p: Diem) => but.length > 1 && cach2(but[0].p, p) * nhin.k < 10;
const boBut = () => { but = []; ngoai = null; kinBut = false; tam.xem = null; };
function xongBut() {
  const n = but, kin = kinBut;
  boBut();
  boBat();
  if (n.length < 2) return veKhung();
  ve.congCu = 'chon';
  them('Đường', { loai: 'duong', duong: [tuNut({ nut: n, kin })] });
}
congCu.but = {
  xuong(p, ev) {
    ngoai = null;
    if (cham1(p)) { kinBut = true; xemBut(); return; }
    const cuoi = but[but.length - 1];
    let q = batDiem(p);
    if (ev.shiftKey && cuoi) q = goc45(cuoi.p, q);
    if (!cuoi || cach2(cuoi.p, q) * nhin.k > 3) but.push({ p: q });
    xemBut();
  },
  keo(p) {
    const n = kinBut ? but[0] : but[but.length - 1];
    if (cach2(n.p, p) * nhin.k < 4) return;
    n.vao = doi(n.p, p);
    if (!kinBut || but[0].ra) n.ra = kinBut ? n.ra : p;
    xemBut();
  },
  tha() { if (kinBut) xongBut(); else xemBut(); },
  di(p, ev) {
    const cuoi = but[but.length - 1];
    ngoai = cham1(p) ? but[0].p : batDiem(p);
    if (ev.shiftKey && cuoi && !cham1(p)) ngoai = goc45(cuoi.p, ngoai);
    xemBut();
  },
  dup() { xongBut(); },
  phim(k) {
    if (k === 'enter' || k === 'escape') { if (!but.length) return false; xongBut(); return true; }
    if ((k === 'backspace' || k === 'delete') && but.length) { but.pop(); xemBut(); return true; }
    return false;
  },
  bo: boBut,
  lop() {
    const c = but[but.length - 1];
    return (c?.ra ? tay(px(c.p), px(c.ra)) + (c.vao ? tay(px(c.p), px(c.vao)) : '') : '') + but.map((n, i) => o(px(n.p), i === but.length - 1)).join('');
  },
};

// ---- Chỉnh điểm nút (F10)
let chonNut = new Set<string>(), keoGi: { loai: 'nut' | 'vao' | 'ra'; i: number; j: number } | null = null, goc: Net[] = [], tu: Diem = { x: 0, y: 0 }, idCu = '';
let mem = false, dangKeo = false, bamNut = '';
/** Đoạn vừa bấm: đường con thứ `i`, từ điểm `j` tới điểm kế, bấm ở vị trí `t`. */
let doan: { i: number; j: number; t: number } | null = null, uon: Diem | null = null;
let quet: { a: Diem; b: Diem; them: boolean } | null = null, bamTrong: { h: Hinh | undefined } | null = null;
const hinhNut = () => { const d = dangChon(); return d.length === 1 && d[0].dang.loai !== 'lo' && d[0].dang.loai !== 'chu' ? d[0] : null; };
const net = (): Net[] => { const h = hinhNut(); const d = h && doiSangDuong(h).dang; return d?.loai === 'duong' ? d.duong.map(sangNut) : []; };
/** Chữ nhật: kéo góc nào cũng bo tròn đều cả 4 góc, như Corel. Muốn chỉnh từng điểm thì Ctrl+Q trước. */
let boGocKeo: { u: number; v: number } | null = null;
const hinhCn = () => { const h = hinhNut(); return h?.dang.loai === 'cn' ? { h, d: h.dang } : null; };
const thang = (n: Nut) => {
  if (!n.vao || !n.ra) return false;
  const a = cach2(n.p, n.vao), b = cach2(n.p, n.ra);
  return a > 1e-6 && b > 1e-6 && ((n.vao.x - n.p.x) * (n.ra.x - n.p.x) + (n.vao.y - n.p.y) * (n.ra.y - n.p.y)) / (a * b) < -0.9999;
};
const ghiNet = (ns: Net[], xong: boolean) => {
  const h = hinhNut()!, con = ns.filter((n) => n.nut.length >= 2);
  const ds = con.length ? bv.hinh.map((q) => (q === h ? { ...h, dang: { loai: 'duong' as const, duong: con.map(tuNut) } } : q)) : bv.hinh.filter((q) => q !== h);
  if (xong) { tam.hinh = null; sua(ds); } else { tam.hinh = ds; veKhung(); }
};
const dich = (q: Diem | undefined, x: number, y: number) => q && { x: q.x + x, y: q.y + y };

/** Đoạn của hình đang chỉnh nằm gần chỗ bấm nhất. */
function timDoan(p: Diem): typeof doan {
  let gan = 8 / nhin.k, ra: typeof doan = null;
  net().forEach((n, i) => {
    const d = tuNut(n);
    let c = d.dau;
    d.doan.forEach((s, j) => {
      const l = (t: number) => cach2(tai(c, s, t), p);
      let t0 = 0, m = Infinity;
      for (let t = 0; t <= 1; t += 0.02) { const v = l(t); if (v < m) { m = v; t0 = t; } }
      for (let b = 0.01; b > 1e-5; b /= 2) for (const t of [t0 - b, t0 + b]) if (t >= 0 && t <= 1 && l(t) < m) { m = l(t); t0 = t; }
      if (m < gan) { gan = m; ra = { i, j, t: Math.max(0.02, Math.min(0.98, t0)) }; }
      c = s.d;
    });
  });
  return ra;
}
const soDoan = (n: Net) => n.nut.length - (n.kin ? 0 : 1);
/** Các đoạn sẽ chịu lệnh: đoạn vừa bấm, hoặc các đoạn có cả hai đầu đang chọn, hoặc đoạn kề điểm đang chọn. */
function doanChon(ns = net()): { i: number; j: number; t: number }[] {
  if (doan && ns[doan.i] && doan.j < soDoan(ns[doan.i])) return [doan];
  const co = (i: number, j: number) => chonNut.has(`${i},${j}`), tat = ns.flatMap((n, i) => Array.from({ length: soDoan(n) }, (_, j) => ({ i, j, t: 0.5 })));
  const hai = tat.filter(({ i, j }) => co(i, j) && co(i, (j + 1) % ns[i].nut.length));
  return hai.length ? hai : tat.filter(({ i, j }) => co(i, j) || co(i, (j + 1) % ns[i].nut.length)).slice(0, 1);
}
/** Chèn điểm vào giữa đoạn, hình dáng giữ nguyên. */
function chen(n: Nut[], j: number, t: number) {
  const a = n[j], b = n[(j + 1) % n.length];
  if (a.ra || b.vao) {
    const [x, y] = chatBz([a.p, a.ra ?? a.p, b.vao ?? b.p, b.p], t);
    a.ra = x[1]; b.vao = y[2];
    n.splice(j + 1, 0, { p: x[3], vao: x[2], ra: y[1] });
  } else n.splice(j + 1, 0, { p: tai(a.p, { loai: 'L', d: b.p }, t) });
}
const giua = (a: Diem, b: Diem, t: number): Diem => ({ x: a.x + (b.x - a.x) * t, y: a.y + (b.y - a.y) * t });
const congHoa = (a: Nut, b: Nut) => { if (!a.ra && !b.vao) { a.ra = giua(a.p, b.p, 1 / 3); b.vao = giua(a.p, b.p, 2 / 3); } else { a.ra ??= a.p; b.vao ??= b.p; } };
/** Đổi một tay cong; điểm đang mềm thì tay bên kia xoay theo cho nét không gãy. */
function datTay(n: Nut, loai: 'vao' | 'ra', q: Diem, giuMem: boolean) {
  const kia = loai === 'vao' ? 'ra' : 'vao', t = n[kia];
  n[loai] = q;
  if (giuMem && t) { const l = cach2(n.p, t), d = cach2(n.p, q) || 1; n[kia] = { x: n.p.x - ((q.x - n.p.x) * l) / d, y: n.p.y - ((q.y - n.p.y) * l) / d }; }
}

congCu.nut = {
  contro: 'default',
  xuong(p, ev, bam) {
    keoGi = null; tu = p; dangKeo = false; boGocKeo = null; uon = null; quet = null; bamTrong = null; bamNut = '';
    const g = bam.getAttribute('data-bo');
    if (g) { if (suaDuoc()) { const [u, v] = g.split(',').map(Number); boGocKeo = { u, v }; } return; }
    const k = bam.getAttribute('data-nut');
    if (k) {
      if (!suaDuoc()) return;
      const [loai, i, j] = k.split(',') as ['nut' | 'vao' | 'ra', string, string], ma = `${i},${j}`;
      goc = net(); doan = null; bamNut = loai === 'nut' ? ma : '';
      keoGi = { loai, i: +i, j: +j };
      if (loai === 'nut') {
        if (ev.shiftKey) { if (!chonNut.delete(ma)) chonNut.add(ma); } else if (!chonNut.has(ma)) chonNut = new Set([ma]);
      } else mem = thang(goc[+i].nut[+j]) && !ev.altKey;
      lam();
      return;
    }
    doan = hinhCn() ? null : timDoan(p);
    if (doan) {
      if (!suaDuoc()) return;
      goc = net(); uon = p;
      if (!ev.shiftKey) chonNut.clear();
      lam();
      return;
    }
    const h = trung(p), dang = hinhNut();
    // Chỗ trống hoặc trong lòng hình đang chỉnh: kéo để quét chọn nhiều điểm.
    if (dang && !hinhCn() && (!h || h === dang)) { quet = { a: p, b: p, them: ev.shiftKey }; bamTrong = { h }; return; }
    chonNut.clear();
    if (h?.dang.loai === 'lo') bao('Dãy lỗ không chỉnh từng điểm. Sửa đường kính, bước lỗ ở cột bên phải.');
    else if (h?.dang.loai === 'chu') bao('Muốn chỉnh từng điểm của chữ: chọn chữ, bấm Ctrl+Q để chuyển thành đường cong. Sau đó không sửa nội dung được nữa.');
    else if (h) bv.chon = new Set([h.id]);
    else bv.chon.clear();
    lam();
  },
  keo(p, ev) {
    const c = boGocKeo && hinhCn();
    if (boGocKeo && c) {
      if (!dangKeo && cach2(p, tu) * nhin.k < 3) return;
      dangKeo = true;
      const { d } = c, { u, v } = boGocKeo, x = u ? d.x + d.w - p.x : p.x - d.x, y = v ? d.y + d.h - p.y : p.y - d.y;
      const r = Math.max(0, Math.min(Math.round(Math.max(x, y) * 10) / 10, d.w / 2, d.h / 2));
      tam.hinh = bv.hinh.map((q) => (q === c.h ? { ...q, dang: { ...d, r } } : q));
      veKhung();
      return;
    }
    if (quet) { if (!dangKeo && cach2(p, tu) * nhin.k < 4) return; dangKeo = true; quet.b = p; veKhung(); return; }
    if (uon && doan) {
      if (!dangKeo && cach2(p, tu) * nhin.k < 4) return;
      dangKeo = true;
      const { i, j } = doan, t = Math.max(0.12, Math.min(0.88, doan.t)), ns = goc.map((n) => ({ ...n, nut: n.nut.map((q) => ({ ...q })) }));
      const L = ns[i].nut.length, a = ns[i].nut[j], b = ns[i].nut[(j + 1) % L], memA = thang(a), memB = thang(b);
      congHoa(a, b);
      const x = p.x - tu.x, y = p.y - tu.y, u = 3 * (1 - t) ** 2 * t, v = 3 * (1 - t) * t * t, m = u * u + v * v;
      datTay(a, 'ra', dich(a.ra, (x * u) / m, (y * u) / m)!, memA && !ev.altKey);
      datTay(b, 'vao', dich(b.vao, (x * v) / m, (y * v) / m)!, memB && !ev.altKey);
      ghiNet(ns, false);
      return;
    }
    if (!keoGi || (!dangKeo && cach2(p, tu) * nhin.k < 3)) return;
    dangKeo = true;
    const { loai, i, j } = keoGi, h = hinhNut()!;
    const ns = goc.map((n) => ({ ...n, nut: n.nut.map((q) => ({ ...q })) })), n = ns[i].nut[j], cu = goc[i].nut[j];
    if (loai === 'nut') {
      // Bắt vào điểm nút khác của chính hình này, trừ các điểm đang kéo.
      const khac = goc.flatMap((g, a) => g.nut.filter((_, b) => !chonNut.has(`${a},${b}`)).map((q) => q.p));
      const q = batDiem({ x: cu.p.x + p.x - tu.x, y: cu.p.y + p.y - tu.y }, (z) => z.id === h.id, khac), x = q.x - cu.p.x, y = q.y - cu.p.y;
      for (const k of chonNut) { const [a, b] = k.split(',').map(Number), m = ns[a]?.nut[b]; if (m) { m.p = dich(m.p, x, y)!; m.vao = dich(m.vao, x, y); m.ra = dich(m.ra, x, y); } }
    } else {
      datTay(n, loai, p, mem);
    }
    ghiNet(ns, false);
  },
  tha() {
    const t = tam.hinh, q = quet, trong = bamTrong;
    tam.hinh = null; keoGi = null; boGocKeo = null; uon = null; quet = null; bamTrong = null;
    if (q) {
      if (!q.them) chonNut.clear();
      if (dangKeo) {
        const x = [q.a.x, q.b.x].sort((a, b) => a - b), y = [q.a.y, q.b.y].sort((a, b) => a - b);
        net().forEach((n, i) => n.nut.forEach(({ p }, j) => { if (p.x >= x[0] && p.x <= x[1] && p.y >= y[0] && p.y <= y[1]) chonNut.add(`${i},${j}`); }));
      } else if (!trong?.h) bv.chon.clear();
      return lam();
    }
    if (t && dangKeo) sua(t); else veKhung();
  },
  bo() { tam.hinh = null; keoGi = null; boGocKeo = null; uon = null; quet = null; doan = null; chonNut.clear(); },
  dup(p) {
    if (dangKeo) return;
    if (bamNut) { chonNut = new Set([bamNut]); return xoaNut(); }
    if (hinhCn()) {
      if (!suaDuoc() || !timDoan(p)) return;
      tachGoc();
      doan = timDoan(p);
    }
    if (doan) themDiem();
  },
  phim(k) {
    if (k === 'delete' || k === 'backspace') { xoaNut(); return true; }
    if (k === '-' && chonNut.size) { xoaNut(); return true; }
    if (k === '+' && doanChon().length) { themDiem(); return true; }
    if (k === 'escape' && (chonNut.size || doan)) { chonNut.clear(); doan = null; lam(); return true; }
    return false;
  },
  lop() {
    const h = hinhNut();
    if (!h) { chonNut.clear(); doan = null; return ''; }
    if (h.id !== idCu) { idCu = h.id; if (!keoGi) { chonNut.clear(); if (!uon) doan = null; } }
    const d = tam.hinh ? tam.hinh.find((q) => q.id === h.id)?.dang : null, c = d ?? h.dang;
    if (c.loai === 'cn') {
      const r = boGoc(c), ds = [0, 1].flatMap((u) => [0, 1].flatMap((v) => {
        const x = c.x + u * c.w, y = c.y + v * c.h, a = { x: x + (u ? -r : r), y }, b = { x, y: y + (v ? -r : r) };
        return (r > 0 ? [a, b] : [a]).map((q) => o(px(q), dangKeo && boGocKeo?.u === u && boGocKeo.v === v, `data-bo="${u},${v}" style="cursor:move"`));
      })).join(''), g = px({ x: c.x + c.w / 2, y: c.y + c.h / 2 });
      return ds + (boGocKeo && dangKeo ? nhanMm(g.x, g.y, `Bo góc ${soVn(r)} mm`) : '');
    }
    const ns = d?.loai === 'duong' ? d.duong.map(sangNut) : net();
    let t = '', n = '', dam = '';
    // Hiện tay cong của điểm đang chọn và của hai đầu các đoạn kề nó.
    const hien = new Set<string>();
    ns.forEach((g, i) => {
      for (let j = 0; j < soDoan(g); j++) {
        const k = (j + 1) % g.nut.length, bam = doan?.i === i && doan.j === j;
        if (bam || chonNut.has(`${i},${j}`) || chonNut.has(`${i},${k}`)) { hien.add(`ra,${i},${j}`); hien.add(`vao,${i},${k}`); }
        if (bam) { const a = g.nut[j], b = g.nut[k], P = (q: Diem) => { const z = px(q); return `${z.x} ${z.y}`; }; dam = `<path d="M${P(a.p)}${a.ra || b.vao ? `C${P(a.ra ?? a.p)} ${P(b.vao ?? b.p)} ` : 'L'}${P(b.p)}" fill="none" stroke="#1a5fd0" stroke-width="5" stroke-opacity=".35"/>`; }
      }
    });
    ns.forEach((g, i) => g.nut.forEach((q, j) => {
      const m = `${i},${j}`;
      for (const l of ['vao', 'ra'] as const) if (q[l] && cach2(q.p, q[l]!) * nhin.k > 2 && hien.has(`${l},${m}`)) t += tay(px(q.p), px(q[l]!), `data-nut="${l},${m}" style="cursor:move"`);
      n += o(px(q.p), chonNut.has(m), `data-nut="nut,${m}" style="cursor:move"`);
    }));
    let khung = '';
    if (quet && dangKeo) { const a = px(quet.a), b = px(quet.b); khung = `<rect x="${Math.min(a.x, b.x)}" y="${Math.min(a.y, b.y)}" width="${Math.abs(a.x - b.x)}" height="${Math.abs(a.y - b.y)}" fill="#1a5fd0" fill-opacity=".07" stroke="#1a5fd0"/>`; }
    return dam + n + t + khung;
  },
};
/** Để hàng nút biết lệnh nào dùng được. null: chưa chọn hình chỉnh được. */
export const ttNut = () => { const h = hinhNut(); return !h ? null : h.dang.loai === 'cn' ? { cn: true, nut: 0, doan: 0 } : { cn: false, nut: chonNut.size, doan: chonNut.size || doan ? doanChon().length : 0 }; };
/** Chữ nhật thành đường cong để chỉnh từng điểm. */
export function tachGoc() {
  const c = hinhCn();
  if (!c || !suaDuoc()) return;
  sua(bv.hinh.map((h) => (h === c.h ? doiSangDuong(h) : h)));
  bao('Đã chuyển chữ nhật thành đường cong. Muốn bo góc bằng số lại thì hoàn tác.');
}
export function themDiem() {
  const ns = net(), ds = doanChon(ns);
  if (!ds.length) return bao('Bấm vào nét ở chỗ cần thêm điểm trước.');
  if (!suaDuoc()) return;
  const moi = new Set<string>();
  // Chèn từ cuối về đầu để số thứ tự phía trước không đổi.
  for (const d of [...ds].sort((a, b) => b.i - a.i || b.j - a.j)) { chen(ns[d.i].nut, d.j, d.t); moi.add(`${d.i},${d.j + 1 + ds.filter((q) => q.i === d.i && q.j < d.j).length}`); }
  chonNut = moi; doan = null;
  ghiNet(ns, true);
}
/** Đổi đoạn đang chọn thành đường cong (có tay cong để uốn) hoặc đường thẳng. */
export function doiDoan(kieu: 'cong' | 'thang') {
  const ns = net(), ds = doanChon(ns);
  if (!ds.length) return bao('Bấm vào đoạn cần đổi trước.');
  if (!suaDuoc()) return;
  for (const { i, j } of ds) {
    const n = ns[i].nut, a = n[j], b = n[(j + 1) % n.length];
    if (kieu === 'cong') congHoa(a, b); else { delete a.ra; delete b.vao; }
  }
  ghiNet(ns, true);
}
export function xoaNut() {
  if (!chonNut.size) return bao('Bấm chọn điểm cần xóa trước.');
  if (!suaDuoc()) return;
  const ns = net().map((n, i) => ({ ...n, nut: n.nut.filter((_, j) => !chonNut.has(`${i},${j}`)) }));
  chonNut.clear(); doan = null;
  ghiNet(ns, true);
}
/** nhon: bỏ tay cong. mem: tay cong theo hướng hai điểm bên cạnh. */
export function doiNut(kieu: 'nhon' | 'mem') {
  if (!chonNut.size || !suaDuoc()) return;
  const ns = net();
  for (const m of chonNut) {
    const [i, j] = m.split(',').map(Number), g = ns[i], n = g?.nut[j];
    if (!n) continue;
    const L = g.nut.length, a = g.nut[j - 1] ?? (g.kin ? g.nut[L - 1] : undefined), b = g.nut[j + 1] ?? (g.kin ? g.nut[0] : undefined);
    if (kieu === 'nhon') { delete n.vao; delete n.ra; continue; }
    const s = a?.p ?? n.p, e = b?.p ?? n.p, l = cach2(s, e) || 1, h = { x: (e.x - s.x) / l, y: (e.y - s.y) / l };
    if (a) { const k = cach2(a.p, n.p) / 3; n.vao = { x: n.p.x - h.x * k, y: n.p.y - h.y * k }; }
    if (b) { const k = cach2(b.p, n.p) / 3; n.ra = { x: n.p.x + h.x * k, y: n.p.y + h.y * k }; }
  }
  ghiNet(ns, true);
}
