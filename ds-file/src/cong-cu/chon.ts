import { gocChung, khungCua, khungDang, mtXoay, xoayHinh, type Diem, type Hinh, type Khung } from '../../../loi/hinh-hoc';
import { coGian } from '../../../loi/song-song';
import { tuVat, type Vat } from '../anh-vat';
import { bv, cungNhom, dan, dangChon, lam, ngatGop, suaDuoc, suaTat, tatCa, vatChon, xoayThem } from '../ban-ve';
import { soVn } from '../chung';
import { suaChu, truot } from './chu';
import { dangGo, lopGo, moGo } from './go-chu';
import { anhBo, anhKeo, anhTha, anhXuong, dangDo, lopChonAnh } from '../anh-nen';
import { batDiem, batKhoi, boTam, chonMot, congCu, datTam, goTay, mocKhoi, type Moc, nhanMm, nhin, px, tam, trung, trungDuoi, trungVat, ve, veKhung } from '../khung-ve';

let p0: Diem = { x: 0, y: 0 }, kieu: '' | 'doi' | 'gian' | 'quet' | 'quay' | 'tam' | 'truot' = '', u = 0, v = 0, cu: Khung, quet: Khung | null = null, qua = false;
/** Đang kéo bản sao, hình gốc đứng yên. */
let nhanBan = false, cuoi: [Diem, PointerEvent] | null = null;
const datNhan = (b: boolean) => { nhanBan = b; cuoi = null; congCu.chon.contro = b ? 'copy' : 'default'; };
const daChon = (h: Hinh) => bv.chon.has(h.id);
const coAnh = () => vatChon().some((v) => v.cuaAnh);
let moc: Moc, choBam: Hinh | null | undefined, chonTruoc = '';
/**
 * Bấm trong khung chọn thì kéo cả khối đang chọn, không cần trúng nét.
 * Trừ khi trúng một hình chưa chọn nằm gọn trong khung: khi đó lấy hình ấy.
 */
function trongChon(p: Diem): boolean {
  const ds = vatChon().filter((h) => !h.an), k = khungCua(ds);
  if (!k || ds.some((h) => h.khoa) || p.x < k.x || p.y < k.y || p.x > k.x + k.w || p.y > k.y + k.h) return false;
  const h = trungVat(p);
  if (!h || daChon(h)) return true;
  const q = khungDang(h.dang);
  // Ảnh vừa cắt nằm khít dưới hình dùng để cắt: kéo thì vẫn là kéo ảnh, bấm mới chọn hình.
  if (coAnh() && q.w * q.h > 0.97 * k.w * k.h) return true;
  return !(q.x >= k.x && q.y >= k.y && q.x + q.w <= k.x + k.w && q.y + q.h <= k.y + k.h);
}
// ---- Xoay bằng chuột như Corel: bấm thêm lần nữa vào hình đang chọn thì hiện mũi tên xoay.
let cheXoay = '', tamQuay: { d: Diem; khi: string; chon: string } | null = null, gocDau = 0, doQuay = 0, chuotO: Diem = { x: 0, y: 0 };
const khoaChon = () => [...bv.chon].sort().join();
/** Đổi khi bản vẽ đổi. */
let dauCu: { h: unknown; a: unknown } = { h: 0, a: 0 }, soDau = 0;
const dau = () => { if (dauCu.h !== bv.hinh || dauCu.a !== bv.anh) { dauCu = { h: bv.hinh, a: bv.anh }; soDau++; } return String(soDau); };
const dangXoay = () => cheXoay !== '' && cheXoay === khoaChon();
/** Tâm xoay: chỗ đã kéo tới, còn không thì giữa vùng chọn. Bản vẽ đổi vì việc khác thì trả về giữa. */
const tamCua = (): Diem => { if (tamQuay?.khi === dau() && tamQuay.chon === khoaChon()) return tamQuay.d; const k = khungCua(vatChon())!; return { x: k.x + k.w / 2, y: k.y + k.h / 2 }; };
/** Xoay tới góc ghi ở ô nhập. */
export function xoayToi(v: number) {
  if (!vatChon().length) return;
  const t = tamCua();
  xoayThem(v - gocChung(vatChon()), t);
  // Giữ nguyên tâm để gõ góc khác hoặc gõ 0 thì hình về đúng chỗ cũ.
  tamQuay = { d: t, khi: dau(), chon: khoaChon() };
  lam();
}
const doiChon = (ds: Vat[]) => { const co = ds.every(daChon); ds.forEach((q) => { bv.chon.delete(q.id); if (!co) bv.chon.add(q.id); }); };
const muiTen = [[0, 0, 0], [1, 0, 90], [1, 1, 180], [0, 1, 270]] as const;
const chiLo = () => { const d = dangChon(); return d.length > 0 && d.every((h) => h.dang.loai === 'lo'); };

congCu.chon = {
  contro: 'default',
  xuong(p, ev, bam) {
    p0 = p; kieu = ''; qua = false; datNhan(false); choBam = undefined; chonTruoc = khoaChon();
    if (chonMot.f) { chonMot.f(trung(p, bv.chon)); return; }
    if (anhXuong(p)) return;
    const num = bam.getAttribute('data-num'), b = khungCua(vatChon());
    if (num === 'truot') { if (suaDuoc()) { ngatGop(); kieu = 'truot'; } return; }
    if ((num === 'quay' || num === 'tam') && b) {
      if (!suaDuoc()) return;
      const t = tamCua();
      tamQuay = { d: t, khi: dau(), chon: khoaChon() }; cu = b; kieu = num; gocDau = Math.atan2(p.y - t.y, p.x - t.x); doQuay = 0;
      return;
    }
    if (num && b) { if (suaDuoc()) { [u, v] = num.split(',').map(Number); cu = b; kieu = 'gian'; } return; }
    if (ev.altKey) { const d = trungDuoi(p); if (d) bv.chon = new Set(cungNhom(d).filter((q) => !q.an).map((q) => q.id)); lam(); return; }
    const h = trungVat(p);
    if (b && !ev.shiftKey && !ev.ctrlKey && !ev.metaKey && !(h && daChon(h)) && trongChon(p)) { choBam = h ?? null; cu = b; kieu = 'doi'; moc = mocKhoi(vatChon(), b, p); return; }
    // Giữ Shift trên ảnh: kéo thì quét chọn, chỉ bấm thì thêm hoặc bớt ảnh đó.
    if (!h || (h.cuaAnh && ev.shiftKey)) { if (!ev.shiftKey) bv.chon.clear(); kieu = 'quet'; lam(); return; }
    // Giữ Ctrl để chọn riêng một hình trong nhóm.
    const ds = ev.ctrlKey || ev.metaKey ? [h] : cungNhom(h).filter((q) => !q.an);
    if (ev.shiftKey) doiChon(ds);
    else if (!ds.every(daChon) || ev.ctrlKey || ev.metaKey) bv.chon = new Set(ds.map((q) => q.id));
    lam();
    const k = khungCua(vatChon());
    if (k && !ev.shiftKey && !vatChon().some((q) => q.khoa)) { cu = k; kieu = 'doi'; moc = mocKhoi(vatChon(), k, p); }
  },
  keo(p, ev) {
    if (anhKeo(p, ev)) return;
    if (!qua && Math.hypot(p.x - p0.x, p.y - p0.y) * nhin.k < 4) return;
    qua = true;
    if (kieu === 'quet') { quet = { x: Math.min(p.x, p0.x), y: Math.min(p.y, p0.y), w: Math.abs(p.x - p0.x), h: Math.abs(p.y - p0.y) }; veKhung(); return; }
    if (!kieu) return;
    if (kieu === 'truot') {
      const d = dangChon()[0]?.dang;
      if (d?.loai !== 'chu') return;
      const t = truot(d, p);
      if (t) void suaChu((q) => (q.xep.kieu === 'duong' ? { ...q, xep: { ...q.xep, lech: Math.abs(t.lech) * nhin.k < 7 ? 0 : t.lech } } : q), 'truot');
      return;
    }
    if (kieu === 'tam') {
      const g = { x: cu.x + cu.w / 2, y: cu.y + cu.h / 2 };
      tamQuay = { d: Math.hypot(p.x - g.x, p.y - g.y) * nhin.k < 8 ? g : batDiem(p), khi: dau(), chon: khoaChon() };
      veKhung();
      return;
    }
    cuoi = [p, ev];
    if (kieu === 'quay') {
      const t = tamQuay!.d, g0 = gocChung(vatChon());
      let g = g0 - ((Math.atan2(p.y - t.y, p.x - t.x) - gocDau) * 180) / Math.PI;
      g = ev.ctrlKey || ev.metaKey || ev.shiftKey ? Math.round(g / 15) * 15 : Math.round(g * 10) / 10;
      doQuay = g - g0; chuotO = p;
      const m = mtXoay(doQuay, t), tat = tatCa(), ds = tat.map((h) => (daChon(h) ? xoayHinh(h, doQuay, m) : h));
      datTam(nhanBan ? [...tat, ...ds.filter(daChon)] : ds);
      return;
    }
    const boQua = nhanBan ? undefined : daChon;
    let n: Khung;
    if (kieu === 'doi') {
      let dx = p.x - p0.x, dy = p.y - p0.y;
      if (ev.shiftKey) { if (Math.abs(dx) > Math.abs(dy)) dy = 0; else dx = 0; }
      const d = batKhoi(cu, dx, dy, boQua ?? (() => false), moc);
      if (ev.shiftKey) { if (!dx) d.x = 0; if (!dy) d.y = 0; }
      n = { ...cu, x: cu.x + d.x, y: cu.y + d.y };
    } else {
      // Giữ Shift như Corel: tâm đứng yên, giãn đều ra các phía.
      const q = batDiem(p, boQua), giua = ev.shiftKey, tx = cu.x + cu.w / 2, ty = cu.y + cu.h / 2;
      n = { ...cu };
      if (u !== 0.5) n.w = Math.max(0.1, giua ? 2 * (u ? q.x - tx : tx - q.x) : u ? q.x - cu.x : cu.x + cu.w - q.x);
      if (v !== 0.5) n.h = Math.max(0.1, giua ? 2 * (v ? q.y - ty : ty - q.y) : v ? q.y - cu.y : cu.y + cu.h - q.y);
      // Có ảnh thì kéo góc luôn giữ tỉ lệ để ảnh không méo; muốn riêng từng cạnh thì kéo nút giữa cạnh.
      if ((ev.shiftKey || ev.ctrlKey || ev.metaKey || coAnh()) && u !== 0.5 && v !== 0.5) { const s = Math.max(n.w / cu.w, n.h / cu.h); n.w = cu.w * s; n.h = cu.h * s; }
      if (cu.w < 1e-6) n.w = cu.w;
      if (cu.h < 1e-6) n.h = cu.h;
      if (giua) { n.x = tx - n.w / 2; n.y = ty - n.h / 2; }
      else if (u === 0) n.x = cu.x + cu.w - n.w;
      if (!giua && v === 0) n.y = cu.y + cu.h - n.h;
    }
    try { const tat = tatCa(), t = coGian(tat, daChon, cu, n); datTam(nhanBan ? [...tat, ...t.filter(daChon)] : t); } catch { /* co quá nhỏ so với dãy lỗ: giữ hình trước đó */ }
  },
  giu: trongChon,
  di(p) {
    const c = chonMot.f || dangDo() ? 'crosshair' : goTay.cho?.(p) ? 'text' : !dangGo() && bv.chon.size && trongChon(p) ? 'move' : 'default';
    if (c !== this.contro) { this.contro = c; veKhung(); }
  },
  nhan() {
    if (nhanBan || (kieu !== 'doi' && kieu !== 'gian' && kieu !== 'quay')) return;
    const c = cuoi;
    datNhan(true);
    if (c) this.keo!(...c); else veKhung();
  },
  tha(ev) {
    if (anhTha()) return;
    const t = tam.vat, q = quet, sao = nhanBan, k0 = kieu, n0 = tatCa().length;
    datNhan(false);
    boTam(); quet = null; kieu = '';
    // Chỉ bấm mà không kéo: chọn hình ở chỗ bấm, hoặc bỏ chọn, như thường lệ.
    if (!qua && choBam !== undefined) bv.chon = new Set(choBam ? cungNhom(choBam).filter((h) => !h.an).map((h) => h.id) : []);
    const cungChon = bv.chon.size > 0 && khoaChon() === chonTruoc;
    if (!cungChon) cheXoay = '';
    else if (!qua && k0 === 'doi') { cheXoay = cheXoay === chonTruoc ? '' : chonTruoc; tamQuay = null; }
    if (k0 === 'truot') { ngatGop(); return lam(); }
    if (k0 === 'tam') return lam();
    if (k0 === 'quay') {
      if (!t || !doQuay) return lam();
      if (sao) return dan(t.slice(n0), 0);
      const d = tamQuay!.d;
      suaTat(t);
      tamQuay = { d, khi: dau(), chon: khoaChon() };
      return lam();
    }
    if (t) return sao ? dan(t.slice(n0), 0) : suaTat(t);
    if (k0 === 'quet' && !qua && ev.shiftKey) { const a = trungVat(p0); if (a) doiChon(cungNhom(a).filter((h) => !h.an)); return lam(); }
    if (q) {
      const trong = (h: Hinh) => { const k = khungDang(h.dang); return k.x >= q.x && k.y >= q.y && k.x + k.w <= q.x + q.w && k.y + k.h <= q.y + q.h; };
      const hut = new Set(tatCa().filter((h) => h.nhom && !h.an && !trong(h)).map((h) => h.nhom)); // nhóm chưa nằm trọn trong ô quét
      for (const h of tatCa()) if (!h.an && !h.khoa && !daChon(h) && (h.nhom ? !hut.has(h.nhom) : trong(h))) bv.chon.add(h.id);
    }
    lam();
  },
  bo() { anhBo(); datNhan(false); boTam(); quet = null; kieu = ''; },
  dup(p) { const h = trung(p); if (h?.dang.loai === 'chu') { bv.chon = new Set([h.id]); lam(); void moGo(h.id, p); return; } if (h && h.dang.loai !== 'lo') { bv.chon = new Set([h.id]); ve.congCu = 'nut'; lam(); } },
  lop() {
    if (dangGo()) return lopGo();
    if (quet) { const a = px(quet); return `<rect x="${a.x}" y="${a.y}" width="${quet.w * nhin.k}" height="${quet.h * nhin.k}" fill="#1a5fd0" fill-opacity=".07" stroke="#1a5fd0"/>`; }
    if (dangDo()) return lopChonAnh();
    const ds = (tam.vat ? tam.vat.slice(nhanBan ? tatCa().length : 0) : tatCa()).filter((h) => daChon(h) && !h.an), b = khungCua(ds);
    if (!b) return '';
    // Một ảnh đang nghiêng: cỡ ghi theo cạnh ảnh, giống ô nhập.
    const a1 = ds.length === 1 && ds[0].cuaAnh ? tuVat(ds[0]) : b, co = `${soVn(a1.w)} × ${soVn(a1.h)} mm`;
    const a = px(b), r = { ...a, w: b.w * nhin.k, h: b.h * nhin.k }, khoa = ds.some((h) => h.khoa);
    if (dangXoay() && !khoa) {
      const c = px(tamCua()), xoayMot = kieu === 'quay' && !!tam.vat, m = px(chuotO);
      return `<rect x="${r.x}" y="${r.y}" width="${r.w}" height="${r.h}" fill="none" stroke="#1a5fd0" stroke-dasharray="5 4"/>`
        + (xoayMot ? `<path d="M${c.x} ${c.y}L${m.x} ${m.y}" stroke="#1a5fd0" stroke-dasharray="2 3"/>` : muiTen.map(([U, V, g]) => `<g transform="translate(${r.x + r.w * U} ${r.y + r.h * V}) rotate(${g}) translate(-5 -5)"><path d="M-11 4A15 15 0 0 1 4 -11" fill="none" stroke="#1b1e21" stroke-width="2"/><path d="M-15.5 2h9l-4.5 8zM2 -15.5v9l8 -4.5z" fill="#1b1e21"/><rect data-num="quay" x="-21" y="-21" width="33" height="33" fill="transparent" style="cursor:grab"/></g>`).join(''))
        + `<g data-tamquay><circle cx="${c.x}" cy="${c.y}" r="6" fill="#fff" stroke="#1b1e21" stroke-width="1.5"/><circle cx="${c.x}" cy="${c.y}" r="2" fill="#1b1e21"/><circle data-num="tam" cx="${c.x}" cy="${c.y}" r="10" fill="transparent" style="cursor:move"/></g>`
        + (xoayMot ? nhanMm(m.x, m.y - 16, `${soVn(((gocChung(vatChon()) + doQuay) % 360 + 360) % 360)}°`) : nhanMm(r.x + r.w / 2, r.y + r.h + 26, co));
    }
    // Ảnh nghiêng hoặc nằm chung với hình: viền riêng để thấy ảnh cũng đang được chọn.
    const vienAnh = ds.filter((v) => v.cuaAnh && (ds.length > 1 || (v.quay ?? 0) % 90)).length ? ds.filter((v) => v.cuaAnh).map((v) => `<path d="M${v.dang.loai === 'duong' ? v.dang.duong[0].doan.map((s) => px(s.d)).map((q) => `${q.x} ${q.y}`).join('L') : ''}Z" fill="none" stroke="#1a5fd0" stroke-opacity=".6"/>`).join('') : '';
    const neo = !khoa && ds.length === 1 && ds[0].dang.loai === 'chu' ? truot(ds[0].dang) : null, n = neo && px(neo.neo);
    const nutTruot = n ? `<path data-num="truot" d="M${n.x} ${n.y - 8}l7 8l-7 8l-7 -8z" fill="#e2001a" stroke="#fff" stroke-width="1.5" style="cursor:grab"><title>Kéo để trượt chữ dọc theo đường</title></path>` : '';
    const num = khoa || chiLo() ? '' : [0, 0.5, 1].flatMap((V) => [0, 0.5, 1].filter((U) => U !== 0.5 || V !== 0.5).map((U) =>
      `<rect data-num="${U},${V}" x="${r.x + r.w * U - 5}" y="${r.y + r.h * V - 5}" width="10" height="10" fill="#fff" stroke="#1a5fd0" stroke-width="1.5" style="cursor:${U === 0.5 ? 'ns' : V === 0.5 ? 'ew' : U === V ? 'nwse' : 'nesw'}-resize"/>`)).join('');
    return `<rect x="${r.x}" y="${r.y}" width="${r.w}" height="${r.h}" fill="none" stroke="${khoa ? '#a93a0a' : '#1a5fd0'}" stroke-dasharray="5 4"/>${vienAnh}${num}${nutTruot}` + nhanMm(r.x + r.w / 2, r.y + r.h + 26, co);
  },
};
