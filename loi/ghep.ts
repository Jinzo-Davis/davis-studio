// Ghép, cắt trừ, giao nhau. Dùng paper.js nên kết quả vẫn là đường cong Bézier.
import paper from 'paper/dist/paper-core';
import type { Diem, Doan, DuongCon } from './hinh-hoc';

let sanSang = false;
export function pp() {
  if (!sanSang) { paper.setup(new paper.Size(1, 1)); sanSang = true; }
  return paper;
}
export function sangPaper(p: DuongCon): paper.Path {
  const { Path, Point, Segment } = pp();
  const dinh = [p.dau, ...p.doan.map((s) => s.d)], n = p.doan.length;
  const lech = (a: Diem, b: Diem) => new Point(a.x - b.x, a.y - b.y), khong = new Point(0, 0);
  const seg = dinh.map((q, i) => {
    const truoc = p.doan[i - 1] ?? (p.kin ? p.doan[n - 1] : undefined), sau = p.doan[i];
    return new Segment(new Point(q.x, q.y), truoc?.loai === 'C' ? lech(truoc.b, q) : khong, sau?.loai === 'C' ? lech(sau.a, q) : khong);
  });
  if (p.kin) seg.pop();
  const ra = new Path({ segments: seg, insert: false });
  ra.closed = p.kin;
  return ra;
}
export function tuPaper(p: paper.Path): DuongCon {
  const d = (q: paper.Point): Diem => ({ x: q.x, y: q.y });
  const dau = d(p.firstSegment.point), n = p.curves.length;
  return { dau, kin: p.closed, doan: p.curves.map((c, i): Doan => {
    const cuoi = p.closed && i === n - 1 ? dau : d(c.point2);
    return c.isStraight() ? { loai: 'L', d: cuoi } : { loai: 'C', a: d(c.point1.add(c.handle1)), b: d(c.point2.add(c.handle2)), d: cuoi };
  }) };
}
const mieng = (ds: DuongCon[]) => new (pp().CompoundPath)({ children: ds.map(sangPaper), fillRule: 'evenodd', insert: false });
function ra(o: paper.PathItem): DuongCon[] {
  const ds = (o.children?.length ? o.children : [o]) as paper.Path[];
  return ds.filter((p) => p.curves?.length && Math.abs(p.area) > 1e-6).map(tuPaper);
}

/** `ds` là các hình kín theo thứ tự chọn. Với "tru", hình cuối bị các hình trước cắt đi. */
export function ghepHinh(kieu: 'ghep' | 'tru' | 'giao', ds: DuongCon[][], choRong = false): DuongCon[] {
  if (ds.length < 2) throw new Error('Chọn ít nhất hai hình.');
  if (ds.some((h) => !h.length || h.some((p) => !p.kin))) throw new Error('Có hình chưa khép kín. Nối kín trước rồi làm lại.');
  const m = ds.map(mieng), o = { insert: false };
  let k: paper.PathItem;
  if (kieu === 'tru') { k = m.pop()!; for (const c of m) k = k.subtract(c, o); }
  else { k = m.shift()!; for (const c of m) k = kieu === 'ghep' ? k.unite(c, o) : k.intersect(c, o); }
  const kq = ra(k);
  if (!kq.length && !choRong) throw new Error(kieu === 'giao' ? 'Các hình không chồng lên nhau.' : 'Cắt xong không còn gì.');
  return kq;
}
/** Đường viền ôm ngoài tất cả các hình, bỏ mọi lỗ bên trong. */
export function vienNgoai(ds: DuongCon[][]): DuongCon[] {
  // Mỗi đường con là một miếng đặc rồi hàn lại: lỗ bên trong tự mất.
  const dac = ghepHinh('ghep', ds).map((p) => [p]);
  const kin = dac.length > 1 ? ghepHinh('ghep', dac) : dac[0];
  return kin;
}
