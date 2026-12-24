// Dời cả khối cho các điểm mốc (như tâm lỗ) nằm đúng trên nét. Khối gặp hai nét khác hướng thì khớp cả hai cùng lúc.
import { cach2, type Diem } from './hinh-hoc';

export interface NetGay { kin: boolean; diem: Diem[] }
interface Gan { d: number; q: Diem; n: Diem }
interface Cap extends Gan { m: Diem; net: NetGay }

/** Điểm gần nhất và pháp tuyến của nét tại đó. Trả null nếu rơi ra ngoài đầu đường hở. */
function gan(p: Diem, net: NetGay, xa: number): Gan | null {
  const ds = net.diem;
  let d = xa, ra: Gan | null = null;
  for (let i = 1; i < ds.length; i++) {
    const a = ds[i - 1], b = ds[i], x = b.x - a.x, y = b.y - a.y, l = Math.hypot(x, y);
    if (l < 1e-9) continue;
    const t = ((p.x - a.x) * x + (p.y - a.y) * y) / (l * l), s = Math.max(0, Math.min(1, t)), q = { x: a.x + x * s, y: a.y + y * s }, e = cach2(p, q);
    if (e >= d) continue;
    d = e;
    ra = !net.kin && ((i === 1 && t < 0) || (i === ds.length - 1 && t > 1)) ? null : { d, q, n: { x: -y / l, y: x / l } };
  }
  return ra;
}
/** Độ dời để mọi cặp mốc và nét chạm nhau. Trên đường cong thì tính lại vài lần cho đúng hẳn. */
function giai(cap: Cap[], xa: number): Diem | null {
  let x = 0, y = 0, g: Gan[] = cap;
  for (let lan = 0; lan < 8; lan++) {
    const c = g.map((k, i) => (k.q.x - cap[i].m.x - x) * k.n.x + (k.q.y - cap[i].m.y - y) * k.n.y), [p, q] = g;
    if (q) {
      const D = p.n.x * q.n.y - p.n.y * q.n.x;
      if (Math.abs(D) < 0.3) return null;
      x += (c[0] * q.n.y - c[1] * p.n.y) / D;
      y += (c[1] * p.n.x - c[0] * q.n.x) / D;
    } else { x += c[0] * p.n.x; y += c[0] * p.n.y; }
    if (Math.hypot(x, y) > xa * 1.5) return null;
    const moi = cap.map((k) => gan({ x: k.m.x + x, y: k.m.y + y }, k.net, xa * 2));
    if (moi.some((k) => !k)) return null;
    g = moi as Gan[];
    if (g.every((k) => k.d < 1e-7)) break;
  }
  return g.every((k) => k.d < 0.005) ? { x, y } : null;
}
/** Độ dời thêm (không quá `xa` mm) để mốc nằm trên nét. `cho`: các mốc đã khớp; hai mốc thì vị trí cố định hẳn. */
export function batNet(moc: Diem[], net: NetGay[], xa: number): Diem & { cho: Diem[]; n: Diem } | null {
  const ds: Cap[] = [];
  for (const m of moc) for (const k of net) { const r = gan(m, k, xa); if (r) ds.push({ m, net: k, ...r }); }
  if (!ds.length) return null;
  ds.sort((a, b) => a.d - b.d);
  const a = ds[0], b = ds.find((k) => k.m !== a.m && Math.abs(a.n.x * k.n.y - a.n.y * k.n.x) > 0.5);
  for (const cap of b ? [[a, b], [a]] : [[a]]) {
    const t = giai(cap, xa);
    if (t) return { ...t, n: a.n, cho: cap.map((k) => ({ x: k.m.x + t.x, y: k.m.y + t.y })) };
  }
  return null;
}
