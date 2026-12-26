// Đọc bản sao lưu: ghép các đêm trong một bộ, tìm tài liệu, dựng lại file. Dùng cho trang mở bản sao và công cụ khôi phục.
import { chuoiD, nhanDuong } from './hinh-hoc';
import { docDsAnh, theoLop, type AnhNen } from './ds-anh';
import { bamDuong, bamHex, moGoi, moNen, noi, thanh64, tu64, type KhoaMo } from './khoa-sao-luu';

/** Giá trị theo cách ghi của Firestore REST, giữ nguyên kiểu. */
export type Gt = { stringValue?: string; integerValue?: string; doubleValue?: number; booleanValue?: boolean; timestampValue?: string; bytesValue?: string; arrayValue?: { values?: Gt[] }; mapValue?: { fields?: Truong }; nullValue?: null };
export type Truong = Record<string, Gt>;
export interface GoiGhi { ten: string; bam: string; bamMl: string; so: number }
/** Một đêm đã xong. Không khóa, vì không có gì riêng tư. */
export interface Dem { ban: 1; bo: string; luc: string; muoi: string; goi: GoiGhi[]; xoa: string[]; so: number }
export interface Muc { duong: string; sua: string; goi: string; tu: number; dai: number; /** Các trường nhẹ, để tìm và hiện tên mà không phải mở gói. */ m?: Truong }
/** Một tài liệu trong gói; `kieu` chỉ có ở file của Studio, nội dung nằm trong `b`. */
export interface TaiLieu { p: string; u: string; f?: Truong; b?: string; kieu?: string }
/** Đọc một file trong thư mục sao lưu; null là không có. */
export type DocTep = (duong: string) => Promise<Uint8Array | null>;

const loi = (s: string) => Object.assign(new Error(s), { name: 'DS' }), chu = (b: Uint8Array) => new TextDecoder().decode(b);
export const STUDIO = '__studio__/';
export const LA_DEM = /(?:^|\/)(bo-\d{4}-\d{2})\/(dem-\d{8}T\d{6}Z\.json)$/;
export function cacDem(ten: string[]): { bo: string; tep: string; luc: number }[] {
  return ten.flatMap((t) => { const m = LA_DEM.exec(t); if (!m) return []; const s = m[2].slice(4, 20), luc = Date.parse(`${s.slice(0, 4)}-${s.slice(4, 6)}-${s.slice(6, 8)}T${s.slice(9, 11)}:${s.slice(11, 13)}:${s.slice(13, 15)}Z`); return [{ bo: m[1], tep: m[2], luc }]; }).sort((a, b) => b.luc - a.luc);
}
async function dungDau(doc: DocTep, duong: string, bam: string) {
  const b = await doc(duong);
  if (!b) throw loi(`Bản sao thiếu file ${duong}.`);
  if ((await bamHex(b)) !== bam) throw loi(`File ${duong} trong bản sao bị hỏng.`);
  return b;
}
/** Toàn bộ tài liệu đúng như lúc xong đêm đã chọn. */
export async function dungDem(doc: DocTep, k: KhoaMo, bo: string, tep: string, cacTep: string[], bao?: (xong: number, tong: number) => void): Promise<{ ds: Map<string, Muc>; goi: Map<string, string>; dem: Dem }> {
  const truoc = cacTep.filter((t) => t <= tep).sort(), dems: Dem[] = [];
  for (const t of truoc) { const b = await doc(`${bo}/${t}`); if (!b) throw loi(`Bản sao thiếu file ${bo}/${t}.`); const d = JSON.parse(chu(b)) as Dem; if (d.bo !== bo || d.ban !== 1) throw loi(`File ${t} không thuộc bộ ${bo}.`); dems.push(d); }
  const dem = dems[dems.length - 1], ds = new Map<string, Muc>(), goi = new Map<string, string>(), tong = dems.reduce((a, d) => a + d.goi.length, 0);
  let xong = 0;
  for (const d of dems) {
    for (const g of d.goi) {
      const ten = `${bo}/${g.ten}`, b = await moNen(await moGoi(k, await dungDau(doc, `${ten}.ml`, g.bamMl), `${ten}.ml`));
      for (const dong of chu(b).split('\n')) if (dong) { const [duong, sua, tu, dai, m] = JSON.parse(dong); ds.set(duong, { duong, sua, goi: g.ten, tu, dai, ...(m ? { m } : {}) }); }
      goi.set(g.ten, g.bam); bao?.(++xong, tong);
    }
    if (d.xoa.length) { const x = new Set(d.xoa); for (const p of [...ds.keys()]) if (x.has(await bamDuong(d.muoi, p))) ds.delete(p); }
  }
  if (ds.size !== dem.so) throw loi(`Bản sao đêm này phải có ${dem.so} mục nhưng đọc được ${ds.size}.`);
  return { ds, goi, dem };
}
/** Nhớ vài gói vừa mở, vì các phần của một file thường nằm cùng gói. */
export function moKho(doc: DocTep, k: KhoaMo, bo: string, goi: Map<string, string>) {
  const nho = new Map<string, Promise<Uint8Array>>();
  return async (m: Muc): Promise<TaiLieu> => {
    let g = nho.get(m.goi);
    if (!g) { const ten = `${bo}/${m.goi}`; g = dungDau(doc, `${ten}.goi`, goi.get(m.goi)!).then((b) => moGoi(k, b, `${ten}.goi`)).then(moNen); g.catch(() => nho.delete(m.goi)); }
    nho.delete(m.goi); nho.set(m.goi, g);
    if (nho.size > 4) nho.delete(nho.keys().next().value!);
    const t = JSON.parse(chu((await g).subarray(m.tu, m.tu + m.dai))) as TaiLieu;
    if (t.p !== m.duong) throw loi('Mục lục và gói trong bản sao không khớp nhau.');
    return t;
  };
}

// ---- Dựng lại file cho người dùng
export const s = (f: Truong | undefined, k: string) => String(f?.[k]?.stringValue ?? '');
export const n = (f: Truong | undefined, k: string) => Number(f?.[k]?.integerValue ?? f?.[k]?.doubleValue ?? 0);
export const gio = (f: Truong | undefined, k: string) => Date.parse(f?.[k]?.timestampValue ?? '') || 0;
type Doc = (duong: string) => Promise<TaiLieu | null>;
const byte = (t: TaiLieu | null, k = 'b') => { const v = t?.f?.[k]?.bytesValue; return v === undefined ? null : tu64(v); };
/** Nội dung cắt thành các phần dưới `cha/phan/00`, `01`… */
export async function ghepPhan(doc: Doc, cha: string, phan: number, nenRoi: boolean): Promise<Uint8Array> {
  const ds: Uint8Array[] = [];
  for (let i = 0; i < phan; i++) { const b = byte(await doc(`${cha}/phan/${String(i).padStart(2, '0')}`)); if (!b) throw loi('Bản sao thiếu một phần của file này.'); ds.push(b); }
  if (!ds.length) throw loi('File này không có nội dung trong bản sao.');
  return nenRoi ? moNen(noi(...ds)) : noi(...ds);
}
export const banVeNen = async (doc: Doc, duong: string) => { const b = byte(await doc(duong)); if (!b) throw loi('Bản sao không có bản vẽ này.'); return chu(await moNen(b)); };
/** Bản để xem: ảnh đặt lại đúng chỗ, đúng thứ tự lớp, trang nới ra cho thấy đủ ảnh. `thieu` là số ảnh không có trong bản sao. */
export async function kemAnh(doc: Doc, cha: string, svg: string): Promise<{ svg: string; anh: number; thieu: number }> {
  const t = await doc(`${cha}/anhNen/ds`), ds = t ? theoLop(docDsAnh(s(t.f, 'j'))) : [];
  if (!ds.length) return { svg, anh: 0, thieu: 0 };
  const dong = svg.split('\n'), dau = dong.findIndex((d) => d.startsWith('<svg ')) + 1, soHinh = dong.filter((d) => d.startsWith('<path ')).length, chen = new Map<number, string[]>();
  let thieu = 0;
  for (const a of ds) {
    const b = byte(await doc(`${cha}/anhNen/ds/goc/${a.goc}`));
    if (!b) { thieu++; continue; }
    const o = Math.min(a.lop ?? 0, soHinh);
    chen.set(o, [...(chen.get(o) ?? []), theAnh(a, b)]);
  }
  const ra = dong.slice(0, dau).concat(chen.get(0) ?? []);
  let i = 0;
  for (const d of dong.slice(dau)) { ra.push(d); if (d.startsWith('<path ')) ra.push(...(chen.get(++i) ?? [])); }
  const vb = /viewBox="([^"]+)"/.exec(ra[dau - 1])![1].split(' ').map(Number);
  let [x0, y0, x1, y1] = [vb[0], vb[1], vb[0] + vb[2], vb[1] + vb[3]];
  for (const a of ds) { const g = (a.quay * Math.PI) / 180, c = Math.abs(Math.cos(g)), q = Math.abs(Math.sin(g)), rx = (a.w * c + a.h * q) / 2, ry = (a.w * q + a.h * c) / 2, tx = a.x + a.w / 2, ty = a.y + a.h / 2; x0 = Math.min(x0, tx - rx); y0 = Math.min(y0, ty - ry); x1 = Math.max(x1, tx + rx); y1 = Math.max(y1, ty + ry); }
  const [w, h] = [x1 - x0, y1 - y0].map((v) => +v.toFixed(4));
  ra[dau - 1] = ra[dau - 1].replace(/ width="[^"]*"/, ` width="${w}mm"`).replace(/ height="[^"]*"/, ` height="${h}mm"`).replace(/viewBox="[^"]*"/, `viewBox="${+x0.toFixed(4)} ${+y0.toFixed(4)} ${w} ${h}"`);
  return { svg: ra.join('\n'), anh: ds.length - thieu, thieu };
}
const kieuAnh = (b: Uint8Array) => (b[0] === 0xff ? 'image/jpeg' : b[0] === 0x89 ? 'image/png' : b[0] === 0x52 ? 'image/webp' : b[0] === 0x47 ? 'image/gif' : 'image/png');
function theAnh(a: AnhNen, b: Uint8Array) {
  const c = a.cat ?? { x: 0, y: 0, w: 1, h: 1 }, W = a.w / c.w, H = a.h / c.h, r = (x: number) => +x.toFixed(4), ma = `a${a.id}`;
  const vien = a.vien ? chuoiD(nhanDuong(a.vien, [a.w, 0, 0, a.h, 0, 0])) : `M0 0H${r(a.w)}V${r(a.h)}H0Z`;
  return `<g transform="translate(${r(a.x + a.w / 2)} ${r(a.y + a.h / 2)}) rotate(${r(-a.quay)})${a.lat ? ' scale(-1 1)' : ''} translate(${r(-a.w / 2)} ${r(-a.h / 2)})" opacity="${r(a.mo)}"${a.an ? ' display="none"' : ''}><clipPath id="${ma}"><path clip-rule="evenodd" d="${vien}"/></clipPath><g clip-path="url(#${ma})"><image x="${r(-c.x * W)}" y="${r(-c.y * H)}" width="${r(W)}" height="${r(H)}" preserveAspectRatio="none" href="data:${kieuAnh(b)};base64,${thanh64(b)}"/></g></g>`;
}
