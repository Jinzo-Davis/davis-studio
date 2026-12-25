import { khungCua, khungDang, type Diem, type Hinh, type Khung } from '../../../loi/hinh-hoc';
import { coGian } from '../../../loi/song-song';
import { bv, cungNhom, dan, dangChon, lam, sua, suaDuoc } from '../ban-ve';
import { soVn } from '../chung';
import { dangGo, lopGo, moGo } from './go-chu';
import { batDiem, batKhoi, congCu, datTam, goTay, mocKhoi, type Moc, nhanMm, nhin, px, tam, trung, trungDuoi, ve, veKhung } from '../khung-ve';

let p0: Diem = { x: 0, y: 0 }, kieu: '' | 'doi' | 'gian' | 'quet' = '', u = 0, v = 0, cu: Khung, quet: Khung | null = null, qua = false;
/** Đang kéo bản sao, hình gốc đứng yên. */
let nhanBan = false, cuoi: [Diem, PointerEvent] | null = null;
const datNhan = (b: boolean) => { nhanBan = b; cuoi = null; congCu.chon.contro = b ? 'copy' : 'default'; };
const daChon = (h: Hinh) => bv.chon.has(h.id);
let moc: Moc, choBam: Hinh | null | undefined;
/**
 * Bấm trong khung chọn thì kéo cả khối đang chọn, không cần trúng nét.
 * Trừ khi trúng một hình chưa chọn nằm gọn trong khung: khi đó lấy hình ấy.
 */
function trongChon(p: Diem): boolean {
  const ds = dangChon().filter((h) => !h.an), k = khungCua(ds);
  if (!k || ds.some((h) => h.khoa) || p.x < k.x || p.y < k.y || p.x > k.x + k.w || p.y > k.y + k.h) return false;
  const h = trung(p);
  if (!h || daChon(h)) return true;
  const q = khungDang(h.dang);
  return !(q.x >= k.x && q.y >= k.y && q.x + q.w <= k.x + k.w && q.y + q.h <= k.y + k.h);
}
const chiLo = () => { const d = dangChon(); return d.length > 0 && d.every((h) => h.dang.loai === 'lo'); };

congCu.chon = {
  contro: 'default',
  xuong(p, ev, bam) {
    p0 = p; kieu = ''; qua = false; datNhan(false); choBam = undefined;
    const num = bam.getAttribute('data-num'), b = khungCua(dangChon());
    if (num && b) { if (suaDuoc()) { [u, v] = num.split(',').map(Number); cu = b; kieu = 'gian'; } return; }
    if (ev.altKey) { const d = trungDuoi(p); if (d) bv.chon = new Set(cungNhom(d).filter((q) => !q.an).map((q) => q.id)); lam(); return; }
    const h = trung(p);
    if (b && !ev.shiftKey && !ev.ctrlKey && !ev.metaKey && !(h && daChon(h)) && trongChon(p)) { choBam = h ?? null; cu = b; kieu = 'doi'; moc = mocKhoi(dangChon(), b, p); return; }
    if (!h) { if (!ev.shiftKey) bv.chon.clear(); kieu = 'quet'; lam(); return; }
    // Giữ Ctrl để chọn riêng một hình trong nhóm.
    const ds = ev.ctrlKey || ev.metaKey ? [h] : cungNhom(h).filter((q) => !q.an);
    if (ev.shiftKey) { const co = ds.every(daChon); ds.forEach((q) => { bv.chon.delete(q.id); if (!co) bv.chon.add(q.id); }); }
    else if (!ds.every(daChon) || ev.ctrlKey || ev.metaKey) bv.chon = new Set(ds.map((q) => q.id));
    lam();
    const k = khungCua(dangChon());
    if (k && !ev.shiftKey && !dangChon().some((q) => q.khoa)) { cu = k; kieu = 'doi'; moc = mocKhoi(dangChon(), k, p); }
  },
  keo(p, ev) {
    if (!qua && Math.hypot(p.x - p0.x, p.y - p0.y) * nhin.k < 4) return;
    qua = true;
    if (kieu === 'quet') { quet = { x: Math.min(p.x, p0.x), y: Math.min(p.y, p0.y), w: Math.abs(p.x - p0.x), h: Math.abs(p.y - p0.y) }; veKhung(); return; }
    if (!kieu) return;
    cuoi = [p, ev];
    const boQua = nhanBan ? undefined : daChon;
    let n: Khung;
    if (kieu === 'doi') {
      let dx = p.x - p0.x, dy = p.y - p0.y;
      if (ev.shiftKey) { if (Math.abs(dx) > Math.abs(dy)) dy = 0; else dx = 0; }
      const d = batKhoi(cu, dx, dy, boQua ?? (() => false), moc);
      if (ev.shiftKey) { if (!dx) d.x = 0; if (!dy) d.y = 0; }
      n = { ...cu, x: cu.x + d.x, y: cu.y + d.y };
    } else {
      const q = batDiem(p, boQua);
      n = { ...cu };
      if (u !== 0.5) n.w = Math.max(0.1, u ? q.x - cu.x : cu.x + cu.w - q.x);
      if (v !== 0.5) n.h = Math.max(0.1, v ? q.y - cu.y : cu.y + cu.h - q.y);
      if ((ev.shiftKey || ev.ctrlKey || ev.metaKey) && u !== 0.5 && v !== 0.5) { const s = Math.max(n.w / cu.w, n.h / cu.h); n.w = cu.w * s; n.h = cu.h * s; }
      if (cu.w < 1e-6) n.w = cu.w;
      if (cu.h < 1e-6) n.h = cu.h;
      if (u === 0) n.x = cu.x + cu.w - n.w;
      if (v === 0) n.y = cu.y + cu.h - n.h;
    }
    try { const t = coGian(bv.hinh, daChon, cu, n); datTam(nhanBan ? [...bv.hinh, ...t.filter(daChon)] : t); } catch { /* co quá nhỏ so với dãy lỗ: giữ hình trước đó */ }
  },
  giu: trongChon,
  di(p) {
    const c = goTay.cho?.(p) ? 'text' : !dangGo() && dangChon().length && trongChon(p) ? 'move' : 'default';
    if (c !== this.contro) { this.contro = c; veKhung(); }
  },
  nhan() {
    if (nhanBan || (kieu !== 'doi' && kieu !== 'gian')) return;
    const c = cuoi;
    datNhan(true);
    if (c) this.keo!(...c); else veKhung();
  },
  tha() {
    const t = tam.hinh, q = quet, sao = nhanBan;
    datNhan(false);
    tam.hinh = null; quet = null; kieu = '';
    // Chỉ bấm mà không kéo: chọn hình ở chỗ bấm, hoặc bỏ chọn, như thường lệ.
    if (!qua && choBam !== undefined) bv.chon = new Set(choBam ? cungNhom(choBam).filter((h) => !h.an).map((h) => h.id) : []);
    if (t) return sao ? dan(t.slice(bv.hinh.length), 0) : sua(t);
    if (q) {
      const trong = (h: Hinh) => { const k = khungDang(h.dang); return k.x >= q.x && k.y >= q.y && k.x + k.w <= q.x + q.w && k.y + k.h <= q.y + q.h; };
      const hut = new Set(bv.hinh.filter((h) => h.nhom && !h.an && !trong(h)).map((h) => h.nhom)); // nhóm chưa nằm trọn trong ô quét
      for (const h of bv.hinh) if (!h.an && !h.khoa && !daChon(h) && (h.nhom ? !hut.has(h.nhom) : trong(h))) bv.chon.add(h.id);
    }
    lam();
  },
  bo() { datNhan(false); tam.hinh = null; quet = null; kieu = ''; },
  dup(p) { const h = trung(p); if (h?.dang.loai === 'chu') { bv.chon = new Set([h.id]); lam(); void moGo(h.id, p); return; } if (h && h.dang.loai !== 'lo') { bv.chon = new Set([h.id]); ve.congCu = 'nut'; lam(); } },
  lop() {
    if (dangGo()) return lopGo();
    if (quet) { const a = px(quet); return `<rect x="${a.x}" y="${a.y}" width="${quet.w * nhin.k}" height="${quet.h * nhin.k}" fill="#1a5fd0" fill-opacity=".07" stroke="#1a5fd0"/>`; }
    const ds = (tam.hinh ? tam.hinh.slice(nhanBan ? bv.hinh.length : 0) : bv.hinh).filter((h) => daChon(h) && !h.an), b = khungCua(ds);
    if (!b) return '';
    const a = px(b), r = { ...a, w: b.w * nhin.k, h: b.h * nhin.k }, khoa = ds.some((h) => h.khoa);
    const num = khoa || chiLo() ? '' : [0, 0.5, 1].flatMap((V) => [0, 0.5, 1].filter((U) => U !== 0.5 || V !== 0.5).map((U) =>
      `<rect data-num="${U},${V}" x="${r.x + r.w * U - 5}" y="${r.y + r.h * V - 5}" width="10" height="10" fill="#fff" stroke="#1a5fd0" stroke-width="1.5" style="cursor:${U === 0.5 ? 'ns' : V === 0.5 ? 'ew' : U === V ? 'nwse' : 'nesw'}-resize"/>`)).join('');
    return `<rect x="${r.x}" y="${r.y}" width="${r.w}" height="${r.h}" fill="none" stroke="${khoa ? '#a93a0a' : '#1a5fd0'}" stroke-dasharray="5 4"/>${num}` + nhanMm(r.x + r.w / 2, r.y + r.h + 26, `${soVn(b.w)} × ${soVn(b.h)} mm`);
  },
};
