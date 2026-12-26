// Ảnh trên bản vẽ: đặt, kéo, xoay, đặt tỉ lệ, chuyển thành nét khắc. Ảnh không phải là hình nên không bao giờ vào file cắt.
import { ghepHinh } from '../../loi/ghep';
import { chuoiD, khungCua, khungDuong, mtXoay, nhanDuong, thanhDuong, type Diem, type DuongCon, type Khung } from '../../loi/hinh-hoc';
import { bv, dangChon, giuBan, lam, sua, thu } from './ban-ve';
import { $, bao, docSo, hoiForm, soVn, thoat } from './chung';
import { coMoi, htmlKhoaTiLe, nhacTiLe } from './khoa-ti-le';
import { catAnh, diaChi, docGoc, type AnhNen } from './kho-anh';
import { mm, nhanMm, nhin, px, THUOC, ve, veKhung } from './khung-ve';

let chon = '', tamA: AnhNen | null = null;
/** Đang chờ kéo trên ảnh: khung để cắt, hoặc một đoạn để đặt tỉ lệ. */
let do_: { id: string; viec: 'cat' | 'do'; a?: Diem; b?: Diem } | null = null;
export const anhChon = () => (bv.chon.size ? undefined : bv.anh.find((a) => a.id === chon));
/** Ảnh chọn chung với các hình. Chỉ còn hiệu lực khi các hình đang chọn vẫn đúng như lúc chọn chung. */
let khoaKem = '';
const khoaHinh = () => [...bv.chon].sort().join();
export const anhKem = () => (bv.chon.size && khoaKem === khoaHinh() ? bv.anh.find((a) => a.id === chon && !a.an) : undefined);
export const chonKem = (id: string) => { chon = id; khoaKem = id && khoaHinh(); do_ = null; };
/** Shift bấm vào ảnh: thêm hoặc bớt ảnh khỏi các hình đang chọn. */
export const doiKem = (id: string) => (anhKem()?.id === id ? chonAnhBo() : chonKem(id));
const chonAnhBo = () => { chon = khoaKem = ''; };
/** Các ảnh sau khi dời ảnh chọn chung. */
export const dichKem = (x: number, y: number) => { const k = anhKem(); return !k || k.khoa ? bv.anh : bv.anh.map((a) => (a === k ? { ...a, x: a.x + x, y: a.y + y } : a)); };
export const boKem = () => { const k = anhKem(); return !k || k.khoa ? bv.anh : bv.anh.filter((a) => a !== k); };
export const chonAnh = (id: string) => { chon = id; khoaKem = ''; if (id) bv.chon.clear(); if (do_?.id !== id) do_ = null; };
export const dangDo = () => !!do_ && do_.id === anhChon()?.id;
export const thoiDo = () => { do_ = null; };
export const nhacDo = () => do_?.viec === 'cat' ? 'Kéo một khung quanh phần muốn giữ. Esc: thôi.' : 'Kéo từ đầu này tới đầu kia của một đoạn đã biết số đo thật, đoạn càng dài càng đúng. Lăn chuột để phóng to. Esc: thôi.';
const suaAnh = (a: AnhNen, gop = '') => sua(bv.hinh, bv.giong, gop, bv.anh.map((q) => (q.id === a.id ? a : q)));

const tenAnh = (goc: string) => { const co = new Set(bv.anh.map((a) => a.ten)); let ten = goc; for (let n = 2; co.has(ten); n++) ten = `${goc} ${n}`; return ten; };
export async function themAnh(ds: File[], cho?: Diem) {
  await giuBan(async () => {
    for (const [i, f] of ds.entries()) {
      try {
        const { goc, w, h, mm: that } = await catAnh(f), e = $('#khung');
        // Chưa biết cỡ thật thì đặt vừa tầm nhìn.
        const rong = that ?? Math.min((e.clientWidth - THUOC) * 0.6, (((e.clientHeight - THUOC) * 0.6) * w) / h) / nhin.k, cao = (rong * h) / w;
        const giua = cho ?? mm({ x: (e.clientWidth + THUOC) / 2, y: (e.clientHeight + THUOC) / 2 });
        const ten = tenAnh(f.name && f.name !== 'image.png' ? f.name.replace(/\.\w+$/, '').slice(0, 60) : 'Ảnh');
        const a: AnhNen = { id: crypto.randomUUID(), goc, ten, x: giua.x - rong / 2 + i * 5, y: giua.y - cao / 2 + i * 5, w: rong, h: cao, quay: 0, mo: 1, ...(that ? { that: true } : {}) };
        chonAnh(a.id);
        sua(bv.hinh, bv.giong, '', [...bv.anh, a]);
        bao(that ? `Ảnh scan, đã đặt đúng cỡ ${soVn(rong, 1)} × ${soVn(cao, 1)} mm. Nên đo lại một chỗ cho chắc.` : 'Đã đặt ảnh lên bản vẽ. Cắt nếu cần, rồi nhập Rộng, Cao.');
      } catch (x) { bao((x as Error).message); }
    }
  });
}

// ---- Hình học
const tamCua = (a: AnhNen): Diem => ({ x: a.x + a.w / 2, y: a.y + a.h / 2 });
const quanh = (p: Diem, do1: number, t: Diem): Diem => { const [a, b, c, d, e, f] = mtXoay(do1, t); return { x: a * p.x + c * p.y + e, y: b * p.x + d * p.y + f }; };
const goc4 = (a: AnhNen) => ([[0, 0], [1, 0], [1, 1], [0, 1]] as const).map(([u, v]) => quanh({ x: a.x + a.w * u, y: a.y + a.h * v }, a.quay, tamCua(a)));
export function khungAnh(ds = bv.anh.filter((a) => !a.an)): Khung | null {
  if (!ds.length) return null;
  const q = ds.flatMap(goc4), x = Math.min(...q.map((p) => p.x)), y = Math.min(...q.map((p) => p.y));
  return { x, y, w: Math.max(...q.map((p) => p.x)) - x, h: Math.max(...q.map((p) => p.y)) - y };
}
export const trungAnh = (p: Diem) => [...bv.anh].reverse().find((a) => { if (a.an || a.khoa) return false; const q = quanh(p, -a.quay, tamCua(a)); return q.x >= a.x && q.y >= a.y && q.x <= a.x + a.w && q.y <= a.y + a.h; });
/** Phóng cả ảnh quanh một điểm đứng yên. */
const phongAnh = (a: AnhNen, s: number, t: Diem): AnhNen => { const c = tamCua(a), w = a.w * s, h = a.h * s; return { ...a, w, h, x: t.x + (c.x - t.x) * s - w / 2, y: t.y + (c.y - t.y) * s - h / 2 }; };
const vuaCo = (a: AnhNen) => Math.min(a.w, a.h) >= 1 && Math.max(a.w, a.h) <= 5000;

// ---- Lớp ảnh nằm dưới các nét. Giữ nguyên thẻ ảnh giữa các lần vẽ lại để không nháy.
const HET = { x: 0, y: 0, w: 1, h: 1 };
const lop = Object.assign(document.createElement('div'), { className: 'lop-anh' }), the = new Map<string, HTMLElement>();
/** Đang kéo ảnh chọn chung cùng các hình. */
let kieuKem: Diem | null = null;
export const keoKem = (d: Diem | null) => { kieuKem = d; };
export function lopAnh(): HTMLElement {
  const ds = (kieuKem ? dichKem(kieuKem.x, kieuKem.y) : bv.anh).filter((a) => !a.an).map((a) => (tamA?.id === a.id ? tamA : a)), co = new Set(ds.map((a) => a.id));
  for (const [id, e] of the) if (!co.has(id)) { e.remove(); the.delete(id); }
  ds.forEach((a, i) => {
    let e = the.get(a.id);
    if (!e) { e = document.createElement('div'); e.append(Object.assign(new Image(), { alt: '', draggable: false })); the.set(a.id, e); }
    const i1 = e.firstChild as HTMLImageElement, c = a.cat ?? HET;
    const u = diaChi(a.goc, veKhung);
    if (u !== 'cho' && u !== 'loi' && i1.src !== u) i1.src = u;
    Object.assign(i1.style, { width: `${100 / c.w}%`, height: `${100 / c.h}%`, left: `${(-c.x / c.w) * 100}%`, top: `${(-c.y / c.h) * 100}%` });
    e.classList.toggle('mat', u === 'loi');
    if (lop.children[i] !== e) lop.insertBefore(e, lop.children[i] ?? null);
    const q = px({ x: a.x, y: a.y }), W = 1000, H = (W * a.h) / a.w, s = (a.w * nhin.k) / W;
    Object.assign(e.style, { width: `${W}px`, height: `${H}px`, opacity: String(a.mo), clipPath: a.vien ? `path(evenodd, "${chuoiD(nhanDuong(a.vien, [W, 0, 0, H, 0, 0]))}")` : '', transform: `translate(${q.x}px, ${q.y}px) scale(${s}) translate(${W / 2}px, ${H / 2}px) rotate(${-a.quay}deg) translate(${-W / 2}px, ${-H / 2}px)` });
  });
  return lop;
}

// ---- Chuột, gọi từ công cụ Chọn
let kieu: '' | 'doi' | 'gian' | 'quay' | 'do' = '', cu: AnhNen, p0: Diem, dinh = 0, qua = false;
/** Trả true nếu cú nhấn này là của ảnh. `trongCho`: không trúng nét nào. */
export function anhXuong(p: Diem, bam: Element, trongCho: boolean): boolean {
  const a = anhChon(), num = bam.getAttribute('data-num') ?? '';
  p0 = p; qua = false; kieu = '';
  if (a && dangDo()) { do_ = { ...do_!, a: p, b: undefined }; kieu = 'do'; return true; }
  if (a && num.startsWith('anh:')) { cu = a; kieu = num === 'anh:quay' ? 'quay' : 'gian'; dinh = +num.slice(4) || 0; return true; }
  if (!trongCho) return false;
  const t = trungAnh(p);
  if (!t) { chonAnh(''); return false; }
  chonAnh(t.id); cu = t; kieu = 'doi';
  lam();
  return true;
}
/** Nhấn trong ảnh đang chọn: kéo thì ảnh đi theo, dù phía trên có hình. */
export function nhanAnhChon(p: Diem): boolean {
  const a = anhChon();
  if (!a || a.an || a.khoa || dangDo()) return false;
  const q = quanh(p, -a.quay, tamCua(a));
  if (q.x < a.x || q.y < a.y || q.x > a.x + a.w || q.y > a.y + a.h) return false;
  p0 = p; qua = false; cu = a; kieu = 'doi';
  return true;
}
export const anhDaKeo = () => qua;
export function anhKeo(p: Diem, ev: PointerEvent): boolean {
  if (!kieu) return false;
  if (!qua && Math.hypot(p.x - p0.x, p.y - p0.y) * nhin.k < 4) return true;
  qua = true;
  if (kieu === 'do') {
    let b = p;
    if (ev.shiftKey && do_!.viec === 'do') b = Math.abs(p.x - p0.x) > Math.abs(p.y - p0.y) ? { x: p.x, y: p0.y } : { x: p0.x, y: p.y };
    do_!.b = b;
  } else if (kieu === 'doi') {
    let dx = p.x - p0.x, dy = p.y - p0.y;
    if (ev.shiftKey) { if (Math.abs(dx) > Math.abs(dy)) dy = 0; else dx = 0; }
    tamA = { ...cu, x: cu.x + dx, y: cu.y + dy };
  } else if (kieu === 'quay') {
    const t = tamCua(cu);
    let g = 90 - (Math.atan2(p.y - t.y, p.x - t.x) * 180) / Math.PI - 180;
    g = ev.shiftKey || ev.ctrlKey || ev.metaKey ? Math.round(g / 15) * 15 : Math.round(g * 10) / 10;
    tamA = { ...cu, quay: (g + 720) % 360 };
  } else {
    // Góc đối diện đứng yên, luôn giữ tỉ lệ để số đo không sai.
    const g = goc4(cu), o = g[(dinh + 2) % 4], d = { x: g[dinh].x - o.x, y: g[dinh].y - o.y }, s = ((p.x - o.x) * d.x + (p.y - o.y) * d.y) / (d.x ** 2 + d.y ** 2), m = phongAnh(cu, Math.max(s, 1e-3), o);
    if (vuaCo(m)) tamA = { ...m, that: undefined };
  }
  veKhung();
  return true;
}
export function anhTha(): boolean {
  if (!kieu) return false;
  const k = kieu, t = tamA;
  kieu = ''; tamA = null;
  if (k === 'do') { const { a, b } = do_ ?? {}; if (a && b && qua && do_!.viec === 'cat') catTheo(cuaDo()!, a, b); else if (a && b && qua) void hoiTiLe(cuaDo()!, a, b); else { if (do_) do_ = { id: do_.id, viec: do_.viec }; lam(); } return true; }
  if (t) suaAnh(t); else lam();
  return true;
}
export const anhBo = () => { kieu = ''; tamA = null; };
const cuaDo = () => bv.anh.find((a) => a.id === do_?.id);
/** Khung vừa kéo, tính theo ô ảnh khi chưa xoay và không vượt ra ngoài ảnh. */
function khungCat(a: AnhNen, p: Diem, q: Diem) {
  const [u, v] = [p, q].map((z) => { const t = quanh(z, -a.quay, tamCua(a)); return { x: Math.min(Math.max(t.x, a.x), a.x + a.w), y: Math.min(Math.max(t.y, a.y), a.y + a.h) }; });
  return { x: Math.min(u.x, v.x), y: Math.min(u.y, v.y), w: Math.abs(u.x - v.x), h: Math.abs(u.y - v.y) };
}
/** Đổi ô ảnh sang phần `k`, phần đó đứng yên trên bản vẽ dù ảnh đang xoay. */
function oMoi(a: AnhNen, k: Khung): AnhNen { const t = quanh({ x: k.x + k.w / 2, y: k.y + k.h / 2 }, a.quay, tamCua(a)); return { ...a, w: k.w, h: k.h, x: t.x - k.w / 2, y: t.y - k.h / 2 }; }
function catTheo(a: AnhNen, p: Diem, q: Diem) {
  const k = khungCat(a, p, q);
  if (Math.min(k.w, k.h) * nhin.k < 6 || Math.min(k.w, k.h) < 1) { do_ = { id: a.id, viec: 'cat' }; lam(); return bao('Khung nhỏ quá hoặc nằm ngoài ảnh. Kéo lại một khung trên ảnh.'); }
  const moi = thu(() => catBang(a, (o) => ghepHinh('giao', [o, chuNhat(k)])));
  if (!moi) return;
  do_ = null;
  suaAnh(moi);
  xongCat();
}
const xongCat = () => {
  document.querySelector<HTMLInputElement>('.cot [data-oa=w]')?.focus();
  bao('Đã cắt. Nhập Rộng, Cao nếu cần đổi cỡ.');
};
const chuNhat = (k: Khung): DuongCon[] => [{ dau: { x: k.x, y: k.y }, kin: true, doan: [[1, 0], [1, 1], [0, 1], [0, 0]].map(([u, v]) => ({ loai: 'L' as const, d: { x: k.x + k.w * u, y: k.y + k.h * v } })) }];
/** Đường viền chỉ là chữ nhật thẳng theo cạnh ảnh thì không cần giữ. */
const laChuNhat = (ds: DuongCon[], k: Khung) => ds.length === 1 && ds[0].doan.every((s) => s.loai === 'L' && [k.x, k.x + k.w].some((v) => Math.abs(v - s.d.x) < 1e-3) && [k.y, k.y + k.h].some((v) => Math.abs(v - s.d.y) < 1e-3));
/** Cắt ảnh: `f` nhận đường viền đang có, trả đường viền mới, đều tính theo ô ảnh khi chưa xoay. */
function catBang(a: AnhNen, f: (vien: DuongCon[]) => DuongCon[]): AnhNen {
  const c = a.cat ?? HET, kq = f(a.vien ? nhanDuong(a.vien, [a.w, 0, 0, a.h, a.x, a.y]) : chuNhat(a)), k = khungDuong(kq)!;
  if (k.w < 1 || k.h < 1) throw new Error('Phần còn lại nhỏ quá.');
  return { ...oMoi(a, k), vien: laChuNhat(kq, k) ? undefined : nhanDuong(kq, [1 / k.w, 0, 0, 1 / k.h, -k.x / k.w, -k.y / k.h]), cat: { x: c.x + ((k.x - a.x) / a.w) * c.w, y: c.y + ((k.y - a.y) / a.h) * c.h, w: (k.w / a.w) * c.w, h: (k.h / a.h) * c.h } };
}
/** Ảnh sẽ bị cắt bởi hình đang chọn: ảnh chọn chung, hoặc ảnh nằm ngay dưới hình duy nhất đang chọn. */
export function anhBiCat(): AnhNen | undefined {
  const k = anhKem(), ds = dangChon();
  if (k || ds.length !== 1 || ds[0].dang.loai === 'lo') return k;
  const h = khungCua(ds)!;
  return [...bv.anh].reverse().find((a) => { const q = khungAnh([a])!; return !a.an && !a.khoa && h.x < q.x + q.w && q.x < h.x + h.w && h.y < q.y + q.h && q.y < h.y + h.h; });
}
/** Cắt ảnh bằng các hình đang chọn, các hình đó luôn còn nguyên. `giao`: tạo thêm ảnh đã cắt, ảnh gốc ở lại. `cat`: cắt thẳng ảnh gốc. `tru`: khoét bỏ phần nằm trong hình. */
export function catAnhTheoHinh(kieu: 'giao' | 'cat' | 'tru') {
  const a = anhBiCat(), ds = dangChon();
  if (!a) return;
  if (a.khoa && kieu !== 'giao') return bao('Ảnh đang khóa. Bấm Mở khóa rồi làm lại.');
  if (ds.some((h) => h.dang.loai === 'lo')) return bao('Dãy lỗ khâu không cắt ảnh được. Bỏ chọn dãy lỗ rồi làm lại.');
  const m = mtXoay(-a.quay, tamCua(a));
  const moi = thu(() => { const d = ds.map((h) => nhanDuong(thanhDuong(h.dang), m)), dao = d.length > 1 ? ghepHinh('ghep', d) : d[0]; return catBang(a, (o) => kieu === 'tru' ? ghepHinh('tru', [dao, o]) : ghepHinh('giao', [o, dao])); });
  if (!moi) return;
  ve.congCu = 'chon';
  const kq = kieu === 'giao' ? { ...moi, id: crypto.randomUUID(), ten: tenAnh(a.ten), khoa: undefined } : moi;
  sua(bv.hinh, bv.giong, '', kieu === 'giao' ? [...bv.anh, kq] : bv.anh.map((q) => (q.id === a.id ? moi : q)));
  chonAnh(kq.id);
  lam();
  if (kieu === 'cat') xongCat(); else bao(kieu === 'giao' ? `Đã tạo ${kq.ten} là phần nằm trong hình. Ảnh gốc và hình vẫn còn.` : 'Đã khoét ảnh, hình dùng để cắt vẫn còn.');
}
export const htmlCatAnh = () => (anhBiCat() ? '<section><h2>Ảnh</h2><button class="nut" id="acath">Cắt ảnh theo hình này</button></section>' : '');
function boCat(a: AnhNen) {
  const c = a.cat!, W = a.w / c.w, H = a.h / c.h;
  suaAnh({ ...oMoi(a, { x: a.x - c.x * W, y: a.y - c.y * H, w: W, h: H }), cat: undefined, vien: undefined });
}
/** Ảnh đúng phần đang thấy, để tách nét. */
async function phanThay(b: Blob, a: AnhNen): Promise<Blob> {
  const i = await createImageBitmap(b), k = a.cat ?? HET, w = k.w * i.width, h = k.h * i.height, keo = a.h / a.w / (h / w); // khác 1 khi ảnh bị kéo riêng một cạnh
  if (!a.cat && Math.abs(keo - 1) < 0.005) { i.close(); return b; }
  const c = new OffscreenCanvas(Math.max(1, Math.round(w / Math.min(1, keo))), Math.max(1, Math.round(h * Math.max(1, keo))));
  const g = c.getContext('2d')!;
  if (a.vien) g.clip(new Path2D(chuoiD(nhanDuong(a.vien, [c.width, 0, 0, c.height, 0, 0]))), 'evenodd');
  g.drawImage(i, k.x * i.width, k.y * i.height, w, h, 0, 0, c.width, c.height);
  i.close();
  return c.convertToBlob({ type: 'image/png' });
}
async function hoiTiLe(a: AnhNen, p: Diem, q: Diem) {
  await giuBan(async () => {
    const nay = Math.hypot(q.x - p.x, q.y - p.y);
    for (let loi = '', cuV = ''; ;) {
      const cho = hoiForm('Đoạn này dài bao nhiêu?', `<label class="o">Số đo thật (mm)<input type="text" inputmode="decimal" autocomplete="off" id="tlmm" value="${thoat(cuV)}"></label><p class="canh" role="alert"${loi ? '' : ' hidden'}>${loi}</p><p class="mo nho">Ví dụ kéo hết chiều cao máy rồi nhập chiều cao thật của máy.</p>`, ['Đặt tỉ lệ', 'Hủy']);
      $<HTMLInputElement>('#tlmm').focus();
      $<HTMLInputElement>('#tlmm').onkeydown = (e) => { if (e.key === 'Enter') { e.preventDefault(); $<HTMLDialogElement>('#hoi').close('0'); } };
      if ((await cho) !== 0) { do_ = null; return lam(); }
      cuV = $<HTMLInputElement>('#tlmm').value;
      const v = docSo(cuV), m = v > 0 ? phongAnh(a, v / nay, p) : null;
      if (!m) { loi = 'Nhập số lớn hơn 0.'; continue; }
      if (!vuaCo(m)) { loi = 'Với số này thì ảnh quá to hoặc quá nhỏ. Xem lại số đo.'; continue; }
      do_ = null;
      suaAnh({ ...m, that: true });
      return bao(`Ảnh đã đúng cỡ: rộng ${soVn(m.w, 1)}, cao ${soVn(m.h, 1)} mm. `);
    }
  });
}
/** Khung chọn và các nút kéo, tọa độ màn hình. */
export function lopChonAnh(): string {
  const kem = anhKem();
  if (kem) return `<path d="M${goc4(kieuKem ? { ...kem, x: kem.x + kieuKem.x, y: kem.y + kieuKem.y } : kem).map(px).map((q) => `${q.x} ${q.y}`).join('L')}Z" fill="none" stroke="#1a5fd0" stroke-dasharray="5 4"/>`;
  const a0 = anhChon();
  if (!a0 || a0.an) return '';
  if (dangDo()) {
    if (!do_!.a || !do_!.b) return '';
    if (do_!.viec === 'cat') {
      const k = khungCat(a0, do_!.a, do_!.b), d = (ds: Diem[]) => `M${ds.map(px).map((z) => `${z.x} ${z.y}`).join('L')}Z`, g = [[0, 0], [1, 0], [1, 1], [0, 1]].map(([u, v]) => quanh({ x: k.x + k.w * u, y: k.y + k.h * v }, a0.quay, tamCua(a0)));
      return `<path d="${d(goc4(a0))}${d(g)}" fill="#000" fill-opacity=".45" fill-rule="evenodd"/><path d="${d(g)}" fill="none" stroke="#fff" stroke-width="1.5"/>`;
    }
    const p = px(do_!.a), q = px(do_!.b);
    return `<path d="M${p.x} ${p.y}L${q.x} ${q.y}" stroke="#1a5fd0" stroke-width="1.5"/>${[p, q].map((z) => `<path d="M${z.x - 8} ${z.y}h16M${z.x} ${z.y - 8}v16" stroke="#1a5fd0" stroke-width="1.5"/>`).join('')}`;
  }
  const a = tamA ?? a0, g = goc4(a).map(px), mau = a.khoa ? '#a93a0a' : '#1a5fd0', d = `<path d="M${g.map((q) => `${q.x} ${q.y}`).join('L')}Z" fill="none" stroke="${mau}" stroke-dasharray="5 4"/>`;
  const duoi = Math.max(...g.map((q) => q.y)), giua = px(tamCua(a)), nhan = nhanMm(giua.x, duoi + 26, `${soVn(a.w, 1)} × ${soVn(a.h, 1)} mm${kieu === 'quay' ? `, ${soVn(a.quay, 1)}°` : ''}`, mau);
  if (a.khoa) return d + nhan;
  const tren = { x: (g[0].x + g[1].x) / 2, y: (g[0].y + g[1].y) / 2 }, l = Math.hypot(tren.x - giua.x, tren.y - giua.y) || 1, x = tren.x + ((tren.x - giua.x) / l) * 26, y = tren.y + ((tren.y - giua.y) / l) * 26;
  return d + `<path d="M${tren.x} ${tren.y}L${x} ${y}" stroke="${mau}"/><circle data-num="anh:quay" cx="${x}" cy="${y}" r="7" fill="#fff" stroke="${mau}" stroke-width="1.5" style="cursor:grab"><title>Xoay ảnh. Giữ Shift: từng nấc 15°</title></circle>`
    + g.map((q, i) => `<rect data-num="anh:${i}" x="${q.x - 5}" y="${q.y - 5}" width="10" height="10" fill="#fff" stroke="${mau}" stroke-width="1.5" style="cursor:${i % 2 ? 'nesw' : 'nwse'}-resize"/>`).join('') + nhan;
}

// ---- Phím và danh sách đối tượng
export function xoaAnh(): boolean {
  const a = anhChon();
  if (!a) return false;
  if (a.khoa) { bao('Ảnh đang khóa. Bấm Mở khóa rồi làm lại.'); return true; }
  sua(bv.hinh, bv.giong, '', bv.anh.filter((q) => q.id !== a.id));
  return true;
}
export function nhichAnh(x: number, y: number): boolean {
  const a = anhChon();
  if (!a) return false;
  if (a.khoa) bao('Ảnh đang khóa. Bấm Mở khóa rồi làm lại.'); else suaAnh({ ...a, x: a.x + x, y: a.y + y }, `nhich:${a.id}`);
  return true;
}
export function batCoAnh(id: string, co: 'khoa' | 'an') {
  const a = bv.anh.find((q) => q.id === id);
  if (!a) return;
  if (co === 'an' && !a.an && chon === id) chonAnh('');
  suaAnh({ ...a, [co]: a[co] ? undefined : true });
}
export const dongAnh = () => [...bv.anh].reverse().map((a) => `<li class="anh1${a.an ? ' an' : ''}"><button class="ten1" data-anh="${a.id}" data-giu="d-${a.id}" aria-pressed="${(anhKem() ?? anhChon())?.id === a.id}"><span>${thoat(a.ten)}</span><em>Ảnh</em></button><button class="phu${a.khoa ? ' bat' : ''}" data-anhkhoa="${a.id}" data-giu="k-${a.id}" aria-label="${a.khoa ? 'Mở khóa' : 'Khóa'} ${thoat(a.ten)}">${a.khoa ? 'Đã khóa' : 'Khóa'}</button><button class="phu" data-anhan="${a.id}" data-giu="a-${a.id}" aria-label="${a.an ? 'Hiện' : 'Ẩn'} ${thoat(a.ten)}">${a.an ? 'Hiện' : 'Ẩn'}</button></li>`).join('');

// ---- Cột bên phải
const giaTri = (a: AnhNen): Record<string, string> => ({ w: soVn(a.w), h: soVn(a.h), quay: soVn(a.quay) });
export const khoaCotAnh = () => { const a = anhChon(); return [a && [a.id, a.khoa, a.an, !!a.cat, dangDo() && do_!.viec], anhKem()?.id, !!anhBiCat(), bv.anh.map((q) => [q.id, q.ten, q.khoa, q.an])]; };
let moThem = false;
export function htmlAnhNen(a: AnhNen): string {
  const dangCat = dangDo() && do_!.viec === 'cat', dangKeo = dangDo() && do_!.viec === 'do';
  const g = giaTri(a), t = a.khoa ? ' disabled' : '', o = (id: string, ten: string) => `<label class="o">${ten}<input type="text" inputmode="decimal" autocomplete="off" data-oa="${id}" data-giu="oa-${id}" value="${g[id]}"${t}></label>`;
  return `<section><div class="hang"><h2>Ảnh</h2><button class="nut" id="axoa"${t}>Xóa</button></div>
<button class="nut" id="acat" data-giu="acat" aria-pressed="${dangCat}"${t}>${dangCat ? 'Kéo khung trên ảnh…' : 'Cắt ảnh'}</button>${a.cat ? `<button class="nut" id="abocat"${t}>Bỏ cắt, lấy lại cả ảnh</button>` : ''}
<div class="co-tile xoay">${o('w', 'Rộng')}${htmlKhoaTiLe('anh', !!a.khoa)}${o('h', 'Cao')}${o('quay', 'Xoay (°)')}</div>
${nhacTiLe('anh')}
<details id="athem"${moThem ? ' open' : ''}><summary>Thêm lựa chọn</summary><label class="o">Tên<input type="text" data-oa="ten" data-giu="oa-ten" autocomplete="off" maxlength="60" value="${thoat(a.ten)}"></label>
<button class="nut" id="atile" data-giu="atile" aria-pressed="${dangKeo}"${t}>${dangKeo ? 'Kéo một đoạn trên ảnh…' : 'Đặt cỡ theo một đoạn đã biết'}</button>
<label class="keo"><span>Độ rõ của ảnh<output id="amoo">${Math.round(a.mo * 100)}%</output></span><input type="range" id="amo" min="10" max="100" step="5" value="${Math.round(a.mo * 100)}"></label>
<div class="o2"><button class="nut" data-anhkhoa="${a.id}" data-giu="akhoa">${a.khoa ? 'Mở khóa ảnh' : 'Khóa ảnh'}</button><button class="nut" data-anhan="${a.id}" data-giu="aan">${a.an ? 'Hiện ảnh' : 'Ẩn ảnh'}</button></div></details></section>
<section><h2>Khắc từ ảnh</h2><button class="nut" id="anet">Chuyển thành nét khắc</button><p class="mo nho">Tách nét từ ảnh rồi đặt đúng chỗ, đúng cỡ của ảnh.</p></section>
<section><p class="mo nho">Ảnh không có trong file cắt và ảnh gửi khách. Ảnh chỉ nằm trong máy này: mở bản vẽ ở máy khác thì phải dán lại.</p></section>`;
}
/** Mở màn tách nét; main.ts gắn vào. */
export const noiNet = { mo: (_anh: Blob, _a: AnhNen) => {} };
export function capNhatAnhNen(cot: HTMLElement) {
  const a = anhChon();
  if (!a) return;
  const g = giaTri(a);
  cot.querySelectorAll<HTMLInputElement>('[data-oa]').forEach((i) => { if (i.dataset.oa! in g) { i.value = g[i.dataset.oa!]; i.removeAttribute('aria-invalid'); } });
  const m = cot.querySelector<HTMLInputElement>('#amo');
  if (m) { m.value = String(Math.round(a.mo * 100)); cot.querySelector('#amoo')!.textContent = `${m.value}%`; }
}
export function ganAnhNen(cot: HTMLElement) {
  const bam = (s: string, f: (e: HTMLElement) => void) => cot.querySelectorAll<HTMLElement>(s).forEach((e) => { e.onclick = () => f(e); });
  cot.querySelectorAll<HTMLElement>('[data-anh]').forEach((e) => { e.onclick = (ev) => { const id = e.dataset.anh!; if (ev.shiftKey && bv.chon.size) doiKem(id); else chonAnh(id); lam(); }; });
  bam('#acath', () => catAnhTheoHinh('cat'));
  bam('[data-anhkhoa]', (e) => batCoAnh(e.dataset.anhkhoa!, 'khoa'));
  bam('[data-anhan]', (e) => batCoAnh(e.dataset.anhan!, 'an'));
  bam('#axoa', () => xoaAnh());
  const batKeo = (viec: 'cat' | 'do') => { const a = anhChon(); if (!a) return; if (a.an) return bao('Ảnh đang ẩn. Bấm Hiện ảnh trước.'); do_ = do_?.viec === viec ? null : { id: a.id, viec }; lam(); };
  bam('#acat', () => batKeo('cat'));
  bam('#atile', () => batKeo('do'));
  bam('#abocat', () => { const a = anhChon(); if (a?.cat) boCat(a); });
  const th = cot.querySelector<HTMLDetailsElement>('#athem');
  if (th) th.ontoggle = () => { moThem = th.open; };
  bam('#anet', () => { const a = anhChon(); if (a) void docGoc(a.goc).then((b) => (b ? phanThay(b, a).then((x) => noiNet.mo(x, a)) : bao('Ảnh này không còn trong máy. Dán lại ảnh rồi thử lại.'))); });
  const m = cot.querySelector<HTMLInputElement>('#amo');
  if (m) m.oninput = () => { const a = anhChon(); if (a) suaAnh({ ...a, mo: +m.value / 100 }, `mo:${a.id}`); };
  cot.querySelectorAll<HTMLInputElement>('[data-oa]').forEach((i) => {
    const dat = () => {
      const a = anhChon(), o = i.dataset.oa!;
      if (!a) return;
      if (o === 'ten') { const t = i.value.trim(); if (t && t !== a.ten) suaAnh({ ...a, ten: t }); else i.value = a.ten; return; }
      if (i.value === giaTri(a)[o]) return;
      const v = docSo(i.value), n = o === 'quay' ? { ...a, quay: ((v % 360) + 360) % 360 } : oMoi(a, { x: a.x, y: a.y, ...coMoi('anh', { w: a.w, h: a.h }, o as 'w' | 'h', v) });
      if (!Number.isFinite(v) || !vuaCo(n)) { i.setAttribute('aria-invalid', 'true'); return bao(o === 'quay' ? 'Số nhập chưa đúng.' : 'Cỡ ảnh phải từ 1 đến 5000 mm.'); }
      suaAnh(o === 'quay' ? n : { ...n, that: true });
    };
    i.onfocus = () => i.select();
    i.onchange = dat; // Enter thì rời ô, để phím tắt vẽ dùng được ngay
    i.onkeydown = (e) => { if (e.key === 'Enter') i.blur(); if (e.key === 'Escape') capNhatAnhNen(cot); };
  });
}
