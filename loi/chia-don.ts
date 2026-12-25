// Đơn khách là một bản vẽ chung: phần demo khách được xem và phần cắt chỉ xưởng thấy. Ở đây quyết định hình nào thuộc phần nào.
import { doi, khungCua, khungDang, type Hinh, type Khung } from './hinh-hoc';

/** Tâm từng hình demo lúc mở hoặc lưu: để biết hình nào đã bị kéo đi chỗ khác. */
export type TamDemo = [id: string, x: number, y: number][];
const tam = (k: Khung) => ({ x: k.x + k.w / 2, y: k.y + k.h / 2 });
const lam2 = (v: number) => Math.round(v * 100) / 100;
export const nhoTam = (demo: Hinh[]): TamDemo => demo.map((h) => { const c = tam(khungDang(h.dang)); return [h.id, lam2(c.x), lam2(c.y)]; });
const chua = (k: Khung, p: { x: number; y: number }) => p.x >= k.x && p.x <= k.x + k.w && p.y >= k.y && p.y <= k.y + k.h;

/**
 * Các hình thuộc phần demo. Hình cắt đã biết thì luôn là hình cắt, khách không thấy.
 * Hình mới, hoặc hình demo vừa bị kéo đi, thì theo miếng nhỏ nhất đang chứa nó; nằm ngoài vùng demo thì tính là phần cắt.
 */
export function phanDemo(hinh: Hinh[], demo: TamDemo, cat: string[]): Set<string> {
  const goc = new Map(demo.map(([id, x, y]) => [id, { x, y }])), laCat = new Set(cat);
  const ds = hinh.map((h) => { const k = khungDang(h.dang), c = tam(k), g = goc.get(h.id); return { id: h.id, k, c, dt: k.w * k.h, demo: !!g && !laCat.has(h.id), cat: laCat.has(h.id), g }; });
  const cu = ds.filter((x) => x.demo);
  // Cả phần demo cùng dời thì không coi là kéo đi: hơn nửa số hình dời như nhau thì lấy đó làm mốc.
  const giua = (v: number[]) => v.sort((a, b) => a - b)[v.length >> 1] ?? 0, lech = (x: (typeof cu)[number], [a, b]: number[]) => Math.hypot(x.c.x - x.g!.x - a, x.c.y - x.g!.y - b) > 2;
  const chung = [giua(cu.map((x) => x.c.x - x.g!.x)), giua(cu.map((x) => x.c.y - x.g!.y))], moc = cu.filter((x) => !lech(x, chung)).length * 2 > cu.length ? chung : [0, 0];
  const keo = new Set(cu.filter((x) => lech(x, moc)).map((x) => x.id));
  const yen = cu.filter((x) => !keo.has(x.id));
  // Khung bao trùm phần lớn demo (viền trang giấy) không phải miếng da.
  const mieng = [...yen, ...ds.filter((x) => x.cat && !(yen.length && yen.filter((y) => chua(x.k, y.c)).length * 2 >= yen.length))].filter((x) => x.dt > 0).sort((a, b) => a.dt - b.dt);
  const vung = yen.length ? khungCua(hinh.filter((h) => goc.has(h.id) && !laCat.has(h.id) && !keo.has(h.id))) : null;
  const ra = new Set<string>();
  for (const x of ds) {
    if (x.cat) continue;
    if (x.demo && !keo.has(x.id)) { ra.add(x.id); continue; }
    const m = mieng.find((y) => y.dt > x.dt && chua(y.k, x.c));
    // Dòng chữ ghi trên đầu demo, sửa xong lệch tâm một chút, vẫn là của demo.
    const le = x.demo ? 15 : 0;
    if (m ? !m.cat : !!vung && chua({ x: vung.x - le, y: vung.y - le, w: vung.w + 2 * le, h: vung.h + 2 * le }, x.c)) ra.add(x.id);
  }
  // Mọi hình demo đều bị thay hoặc kéo thì không đoán được: giữ các hình demo đã biết.
  if (!yen.length) for (const x of cu) ra.add(x.id);
  return ra;
}

/** Ghép hai phần của đơn thành một bản vẽ. Đơn cũ có file cắt vẽ riêng, đè lên demo, thì dời xuống dưới. */
export function ghepDon(demo: Hinh[], cat: Hinh[]): { hinh: Hinh[]; cat: Hinh[] } {
  const co = new Set(demo.map((h) => h.id));
  let c = cat.map((h) => (co.has(h.id) ? { ...h, id: crypto.randomUUID() } : h));
  const k = khungCua(demo), kc = khungCua(c);
  if (k && kc && c.filter((h) => chua(k, tam(khungDang(h.dang)))).length * 2 > c.length) {
    const dy = Math.ceil(k.y + k.h + 20 - kc.y);
    const nhom = new Set(demo.flatMap((h) => h.nhom ?? []));
    c = c.map((h) => ({ ...h, dang: doi(h.dang, 0, dy), ...(h.nhom && nhom.has(h.nhom) ? { nhom: `${h.nhom} (cắt)` } : {}) }));
  }
  return { hinh: [...c, ...demo], cat: c };
}
