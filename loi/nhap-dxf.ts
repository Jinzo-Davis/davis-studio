// Nhập .dxf (R12 trở lên, dạng chữ). Lật trục Y, toạ độ theo đơn vị của file.
import { nhanDuong, nhanMaTran, type Diem, type Doan, type DuongCon, type MaTran } from './hinh-hoc';
import { cungTheoGoc } from './nhap-svg';
import { ghiBo, type KetQuaNhap } from './nhap';

type Ma = [number, string][];
interface TheDxf { loai: string; ma: Ma; con: TheDxf[] }
const DV: Record<number, number> = { 1: 25.4, 2: 304.8, 4: 1, 5: 10, 6: 1000 };
const ACI: Record<number, string> = { 1: '#ff0000', 2: '#ffff00', 3: '#00ff00', 4: '#00ffff', 5: '#0000ff', 6: '#ff00ff', 7: '#000000', 0: '#000000', 250: '#000000' };

/** Nội suy B-spline (có trọng số) và đạo hàm, tính trên toạ độ thuần nhất. */
function spline(bac: number, nut: number[], P: Diem[], W: number[]): DuongCon {
  const H = P.map((p, i) => [p.x * W[i], p.y * W[i], W[i]]);
  const deBoor = (b: number, U: number[], Q: number[][], t: number, s: number) => {
    const d = Array.from({ length: b + 1 }, (_, j) => Q[j + s - b].slice());
    for (let r = 1; r <= b; r++) for (let j = b; j >= r; j--) {
      const i = j + s - b, m = U[i + b - r + 1] - U[i], a = m ? (t - U[i]) / m : 0;
      d[j] = d[j].map((v, k) => (1 - a) * d[j - 1][k] + a * v);
    }
    return d[b];
  };
  const H1 = H.slice(1).map((q, i) => { const m = nut[i + bac + 1] - nut[i + 1]; return q.map((v, k) => (m ? (bac * (v - H[i][k])) / m : 0)); });
  const tinh = (t: number, s: number) => {
    const c = deBoor(bac, nut, H, t, s), e = deBoor(bac - 1, nut.slice(1, -1), H1, t, s - 1), x = c[0] / c[2], y = c[1] / c[2];
    return { p: { x, y }, v: { x: (e[0] - x * e[2]) / c[2], y: (e[1] - y * e[2]) / c[2] } };
  };
  const doan: Doan[] = [];
  let dau: Diem | null = null;
  const chia = bac <= 3 && W.every((w) => Math.abs(w - W[0]) < 1e-12) ? 1 : 8;
  for (let s = bac; s < P.length; s++) {
    if (nut[s + 1] - nut[s] < 1e-12) continue;
    for (let i = 0; i < chia; i++) {
      const h = (nut[s + 1] - nut[s]) / chia, a = tinh(nut[s] + h * i, s), b = tinh(nut[s] + h * (i + 1), s);
      dau ??= a.p;
      doan.push({ loai: 'C', a: { x: a.p.x + (a.v.x * h) / 3, y: a.p.y + (a.v.y * h) / 3 }, b: { x: b.p.x - (b.v.x * h) / 3, y: b.p.y - (b.v.y * h) / 3 }, d: b.p });
    }
  }
  if (!dau) throw new Error('spline trống');
  return kinNeu({ dau, doan, kin: false });
}
function kinNeu(p: DuongCon, ep = false): DuongCon {
  const c = p.doan[p.doan.length - 1];
  if (Math.abs(c.d.x - p.dau.x) + Math.abs(c.d.y - p.dau.y) < 1e-6) { p.doan[p.doan.length - 1] = { ...c, d: p.dau }; p.kin = p.doan.length > 1; }
  else if (ep) { p.doan.push({ loai: 'L', d: p.dau }); p.kin = true; }
  return p;
}
/** Đa tuyến có độ phồng (bulge = tan(góc/4)). */
function daTuyen(v: { p: Diem; b: number }[], kin: boolean): DuongCon {
  const doan: Doan[] = [];
  for (let i = 0; i < v.length - (kin ? 0 : 1); i++) {
    const a = v[i].p, b = v[(i + 1) % v.length].p, g = v[i].b, l2 = (b.x - a.x) ** 2 + (b.y - a.y) ** 2;
    if (l2 < 1e-18) continue;
    if (Math.abs(g) < 1e-9) { doan.push({ loai: 'L', d: b }); continue; }
    const k = (1 - g * g) / (4 * g), o = { x: (a.x + b.x) / 2 - (b.y - a.y) * k, y: (a.y + b.y) / 2 + (b.x - a.x) * k };
    const u = { x: a.x - o.x, y: a.y - o.y };
    doan.push(...cungTheoGoc(o, u, { x: -u.y, y: u.x }, 0, 4 * Math.atan(g), b));
  }
  if (!doan.length) throw new Error('đa tuyến trống');
  return kinNeu({ dau: v[0].p, doan, kin: false }, kin);
}

export function nhapDxf(chu: string): KetQuaNhap {
  if (chu.startsWith('AutoCAD Binary DXF')) throw new Error('File .dxf dạng nhị phân. Lưu lại thành DXF dạng ASCII rồi nhập.');
  const dong = chu.split(/\r\n|\n|\r/), tat: Ma = [];
  for (let i = 0; i + 1 < dong.length; i += 2) {
    const m = parseInt(dong[i]);
    if (Number.isNaN(m)) throw new Error('File .dxf bị hỏng.');
    tat.push([m, dong[i + 1].trim()]);
    if (m === 0 && dong[i + 1].trim() === 'EOF') break;
  }
  if (!tat.some(([m, v]) => m === 2 && v === 'ENTITIES')) throw new Error('File .dxf không có hình.');
  // Tách thành các thẻ theo mã 0; VERTEX gộp vào POLYLINE đứng trước.
  const phan: Record<string, TheDxf[]> = {}, khoi: Record<string, { goc: Diem; the: TheDxf[] }> = {};
  let ten = '', dv = 0, cur: TheDxf[] = [];
  for (let i = 0; i < tat.length; i++) {
    const [m, v] = tat[i];
    if (m === 9 && v === '$INSUNITS') dv = +tat[i + 1][1];
    if (m !== 0) continue;
    const ma: Ma = [];
    let j = i + 1;
    for (; j < tat.length && tat[j][0] !== 0; j++) ma.push(tat[j]);
    const the: TheDxf = { loai: v, ma, con: [] };
    if (v === 'SECTION') { ten = ma[0]?.[1] ?? ''; cur = phan[ten] ??= []; }
    else if (v === 'BLOCK') { const n = lay(the, 2), k = { goc: { x: so(the, 10), y: so(the, 20) }, the: [] as TheDxf[] }; khoi[n] = k; cur = k.the; }
    else if (v === 'VERTEX' && cur.length) cur[cur.length - 1].con.push(the);
    else if (!['ENDSEC', 'ENDBLK', 'SEQEND', 'EOF', 'ATTRIB', 'ENDTAB', 'TABLE'].includes(v)) cur.push(the);
  }
  const lop: Record<string, { mau: number; an: boolean }> = {};
  for (const t of phan.TABLES ?? []) if (t.loai === 'LAYER') lop[lay(t, 2)] = { mau: Math.abs(so(t, 62, 7)), an: so(t, 62, 7) < 0 || (so(t, 70) & 1) === 1 };

  const kq: KetQuaNhap = { hinh: [], bo: {} };
  const K = DV[dv];
  if (!K) kq.donVi = [{ ten: 'mm', k: 1 }, { ten: 'inch', k: 25.4 }];
  const k = K ?? 1;
  const di = (the: TheDxf[], m: MaTran, cha: string, sau: number, lopCha: string) => {
    for (const t of the) {
      const L = lay(t, 8) || '0', l = lop[L === '0' && sau ? lopCha : L];
      if (l?.an || so(t, 60) === 1) { ghiBo(kq.bo, 'hình ở lớp đang tắt'); continue; }
      const aci = so(t, 62, 256), that = t.ma.find((q) => q[0] === 420);
      const mau = that ? '#' + (+that[1]).toString(16).padStart(6, '0') : aci === 0 ? cha : (ACI[aci === 256 ? l?.mau ?? 7 : aci] ?? `màu số ${aci === 256 ? l?.mau : aci}`);
      const lat: MaTran = so(t, 230, 1) < 0 ? nhanMaTran(m, [-1, 0, 0, 1, 0, 0]) : m; // hình vẽ ở mặt sau
      const them = (p: DuongCon, ma = lat) => kq.hinh.push({ duong: nhanDuong([p], ma), mau });
      const P = (a = 10): Diem => ({ x: so(t, a), y: so(t, a + 10) }), rad = Math.PI / 180;
      const cung = (o: Diem, u: Diem, v: Diem, a: number, b: number, ma = lat) => {
        let d = b - a;
        while (d <= 1e-9) d += 2 * Math.PI;
        them(kinNeu({ dau: { x: o.x + u.x * Math.cos(a) + v.x * Math.sin(a), y: o.y + u.y * Math.cos(a) + v.y * Math.sin(a) }, doan: cungTheoGoc(o, u, v, a, d), kin: false }), ma);
      };
      try {
        const r = so(t, 40);
        switch (t.loai) {
          case 'LINE': if (Math.hypot(P(11).x - P().x, P(11).y - P().y) > 1e-9) them({ dau: P(), kin: false, doan: [{ loai: 'L', d: P(11) }] }, m); break;
          case 'CIRCLE': cung(P(), { x: r, y: 0 }, { x: 0, y: r }, 0, 2 * Math.PI); break;
          case 'ARC': cung(P(), { x: r, y: 0 }, { x: 0, y: r }, so(t, 50) * rad, so(t, 51) * rad); break;
          case 'ELLIPSE': { const u = P(11), q = so(t, 40) * (so(t, 230, 1) < 0 ? -1 : 1); cung(P(), u, { x: -u.y * q, y: u.x * q }, so(t, 41), so(t, 42, 2 * Math.PI), m); break; }
          case 'LWPOLYLINE': {
            const v: { p: Diem; b: number }[] = [];
            for (const [c, s] of t.ma) { if (c === 10) v.push({ p: { x: +s, y: 0 }, b: 0 }); else if (c === 20 && v.length) v[v.length - 1].p.y = +s; else if (c === 42 && v.length) v[v.length - 1].b = +s; }
            them(daTuyen(v, (so(t, 70) & 1) === 1));
            break;
          }
          case 'POLYLINE': {
            const c = so(t, 70);
            if (c & 0b1110000) { ghiBo(kq.bo, 'lưới 3D'); break; }
            them(daTuyen(t.con.filter((q) => !(so(q, 70) & 16)).map((q) => ({ p: { x: so(q, 10), y: so(q, 20) }, b: so(q, 42) })), (c & 1) === 1));
            break;
          }
          case 'SPLINE': {
            const g = (c: number) => t.ma.filter((q) => q[0] === c).map((q) => +q[1]), X = g(10), Y = g(20), b = so(t, 71), nut = g(40), w = g(41);
            if (!X.length || nut.length !== X.length + b + 1) { ghiBo(kq.bo, 'đường spline thiếu điểm điều khiển'); break; }
            them(spline(b, nut, X.map((x, i) => ({ x, y: Y[i] })), w.length === X.length ? w : X.map(() => 1)), m);
            break;
          }
          case 'INSERT': {
            const b = khoi[lay(t, 2)];
            if (!b || sau > 8) { ghiBo(kq.bo, 'khối không đọc được'); break; }
            const a = so(t, 50) * rad, C = Math.cos(a), S = Math.sin(a), sx = so(t, 41, 1), sy = so(t, 42, 1), o = P();
            for (let i = 0; i < Math.max(1, so(t, 70)); i++) for (let j = 0; j < Math.max(1, so(t, 71)); j++) {
              const dx = i * so(t, 44), dy = j * so(t, 45);
              const n: MaTran = [C * sx, S * sx, -S * sy, C * sy, o.x + C * dx - S * dy, o.y + S * dx + C * dy];
              di(b.the, nhanMaTran(nhanMaTran(lat, n), [1, 0, 0, 1, -b.goc.x, -b.goc.y]), mau, sau + 1, L === '0' && sau ? lopCha : L);
            }
            break;
          }
          case 'POINT': case 'VIEWPORT': case 'ATTDEF': break;
          default: ghiBo(kq.bo, ({ TEXT: 'chữ', MTEXT: 'chữ', DIMENSION: 'đường ghi kích thước', HATCH: 'mảng tô', IMAGE: 'ảnh' } as Record<string, string>)[t.loai] ?? t.loai);
        }
      } catch (x) { ghiBo(kq.bo, `hình lỗi (${(x as Error).message})`); }
    }
  };
  di(phan.ENTITIES ?? [], [k, 0, 0, -k, 0, 0], '#000000', 0, '0');
  return kq;
}
const lay = (t: TheDxf, m: number) => t.ma.find((q) => q[0] === m)?.[1] ?? '';
const so = (t: TheDxf, m: number, mac = 0) => { const v = t.ma.find((q) => q[0] === m); if (!v) return mac; const n = +v[1]; if (!Number.isFinite(n)) throw new Error('số sai'); return n; };
