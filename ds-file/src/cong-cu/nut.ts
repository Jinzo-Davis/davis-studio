// Bút vẽ và chỉnh điểm nút.
import { boGoc, cach2, tai, type Diem, type Doan, type DuongCon } from '../../../loi/hinh-hoc';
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
const tay = (a: Diem, b: Diem, them = '') => `<path d="M${a.x} ${a.y}L${b.x} ${b.y}" stroke="#1a5fd0"/><circle ${them} cx="${b.x}" cy="${b.y}" r="5" fill="#fff" stroke="#1a5fd0" stroke-width="1.5"/>`;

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
let mem = false, dangKeo = false;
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

congCu.nut = {
  contro: 'default',
  xuong(p, ev, bam) {
    keoGi = null; tu = p; dangKeo = false; boGocKeo = null;
    const g = bam.getAttribute('data-bo');
    if (g) { if (suaDuoc()) { const [u, v] = g.split(',').map(Number); boGocKeo = { u, v }; } return; }
    const k = bam.getAttribute('data-nut');
    if (k) {
      if (!suaDuoc()) return;
      const [loai, i, j] = k.split(',') as ['nut' | 'vao' | 'ra', string, string], ma = `${i},${j}`;
      goc = net();
      keoGi = { loai, i: +i, j: +j };
      if (loai === 'nut') {
        if (ev.shiftKey) { if (!chonNut.delete(ma)) chonNut.add(ma); } else if (!chonNut.has(ma)) chonNut = new Set([ma]);
      } else mem = thang(goc[+i].nut[+j]) && !ev.altKey;
      lam();
      return;
    }
    const h = trung(p);
    chonNut.clear();
    if (h?.dang.loai === 'lo') bao('Dãy lỗ không chỉnh từng điểm. Sửa đường kính, bước lỗ ở cột bên phải.');
    else if (h?.dang.loai === 'chu') bao('Muốn chỉnh từng điểm của chữ: chọn chữ, bấm Ctrl+Q để chuyển thành đường cong. Sau đó không sửa nội dung được nữa.');
    else if (h) bv.chon = new Set([h.id]);
    else bv.chon.clear();
    lam();
  },
  keo(p) {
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
      n[loai] = p;
      const kia = loai === 'vao' ? 'ra' : 'vao', t = cu[kia];
      if (mem && t) { const l = cach2(n.p, t), d = cach2(n.p, p) || 1; n[kia] = { x: n.p.x - ((p.x - n.p.x) * l) / d, y: n.p.y - ((p.y - n.p.y) * l) / d }; }
    }
    ghiNet(ns, false);
  },
  tha() { const t = tam.hinh; tam.hinh = null; keoGi = null; boGocKeo = null; if (t && dangKeo) sua(t); else veKhung(); },
  bo() { tam.hinh = null; keoGi = null; boGocKeo = null; chonNut.clear(); },
  dup(p) {
    if (hinhCn()) return bao('Muốn thêm điểm cho chữ nhật: bấm Ctrl+Q để chuyển thành đường cong trước.');
    const ns = net();
    if (!ns.length || !suaDuoc()) return;
    let gan = 8 / nhin.k, cho: [number, number, number] | null = null;
    ns.forEach((n, i) => { const d = tuNut(n); let c = d.dau; d.doan.forEach((s, j) => { for (let t = 0.02; t < 1; t += 0.02) { const l = cach2(tai(c, s, t), p); if (l < gan) { gan = l; cho = [i, j, t]; } } c = s.d; }); });
    if (!cho) return;
    const [i, j, t] = cho as [number, number, number], n = ns[i].nut, a = n[j], b = n[(j + 1) % n.length];
    if (a.ra || b.vao) {
      const [x, y] = chatBz([a.p, a.ra ?? a.p, b.vao ?? b.p, b.p], t);
      a.ra = x[1]; b.vao = y[2];
      n.splice(j + 1, 0, { p: x[3], vao: x[2], ra: y[1] });
    } else n.splice(j + 1, 0, { p: tai(a.p, { loai: 'L', d: b.p }, t) });
    chonNut = new Set([`${i},${j + 1}`]);
    ghiNet(ns, true);
  },
  phim(k) {
    if (k === 'delete' || k === 'backspace') { xoaNut(); return true; }
    if (k === 'escape' && chonNut.size) { chonNut.clear(); lam(); return true; }
    return false;
  },
  lop() {
    const h = hinhNut();
    if (!h) { chonNut.clear(); return ''; }
    if (h.id !== idCu) { idCu = h.id; if (!keoGi) chonNut.clear(); }
    const d = tam.hinh ? tam.hinh.find((q) => q.id === h.id)?.dang : null, c = d ?? h.dang;
    if (c.loai === 'cn') {
      const r = boGoc(c), ds = [0, 1].flatMap((u) => [0, 1].flatMap((v) => {
        const x = c.x + u * c.w, y = c.y + v * c.h, a = { x: x + (u ? -r : r), y }, b = { x, y: y + (v ? -r : r) };
        return (r > 0 ? [a, b] : [a]).map((q) => o(px(q), dangKeo && boGocKeo?.u === u && boGocKeo.v === v, `data-bo="${u},${v}" style="cursor:move"`));
      })).join(''), g = px({ x: c.x + c.w / 2, y: c.y + c.h / 2 });
      return ds + (boGocKeo && dangKeo ? nhanMm(g.x, g.y, `Bo góc ${soVn(r)} mm`) : '');
    }
    const ns = d?.loai === 'duong' ? d.duong.map(sangNut) : net();
    let t = '', n = '';
    ns.forEach((g, i) => g.nut.forEach((q, j) => {
      const m = `${i},${j}`, c = chonNut.has(m);
      if (c) for (const l of ['vao', 'ra'] as const) if (q[l]) t += tay(px(q.p), px(q[l]!), `data-nut="${l},${m}" style="cursor:move"`);
      n += o(px(q.p), c, `data-nut="nut,${m}" style="cursor:move"`);
    }));
    return n + t;
  },
};
export const soNutChon = () => (ve.congCu === 'nut' && hinhNut() ? chonNut.size : 0);
export function xoaNut() {
  if (!chonNut.size) return bao('Bấm chọn điểm cần xóa trước.');
  if (!suaDuoc()) return;
  const ns = net().map((n, i) => ({ ...n, nut: n.nut.filter((_, j) => !chonNut.has(`${i},${j}`)) }));
  chonNut.clear();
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
