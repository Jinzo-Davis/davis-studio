// Chữ nhật, hình tròn, đa giác, đo khoảng cách.
import { cach2, khungDuong, nhanDuong, thanhDuong, type Dang, type Diem, type DuongCon } from '../../../loi/hinh-hoc';
import { them } from '../ban-ve';
import { soVn } from '../chung';
import { batDiem, congCu, nhanMm, px, tam, ve, veKhung } from '../khung-ve';

export function daGiac(n: number, x: number, y: number, w: number, h: number): Dang {
  const q = Array.from({ length: n }, (_, i): Diem => ({ x: Math.sin((2 * Math.PI * i) / n), y: -Math.cos((2 * Math.PI * i) / n) }));
  const p: DuongCon = { dau: q[0], kin: true, doan: [...q.slice(1), q[0]].map((d) => ({ loai: 'L', d })) }, k = khungDuong([p])!;
  return { loai: 'duong', duong: nhanDuong([p], [w / k.w, 0, 0, h / k.h, x - (k.x * w) / k.w, y - (k.y * h) / k.h]) };
}

function congCuKeo(ten: string, dang: (x: number, y: number, w: number, h: number) => Dang) {
  let a: Diem = { x: 0, y: 0 }, d: Dang | null = null, co = { w: 0, h: 0 };
  const xoa = () => { d = null; tam.xem = null; };
  return {
    xuong(p: Diem) { a = batDiem(p); xoa(); },
    di(p: Diem) { batDiem(p); veKhung(); },
    keo(p: Diem, v: PointerEvent) {
      const q = batDiem(p);
      let dx = q.x - a.x, dy = q.y - a.y;
      if (v.ctrlKey || v.metaKey || v.shiftKey) { const m = Math.max(Math.abs(dx), Math.abs(dy)); dx = dx < 0 ? -m : m; dy = dy < 0 ? -m : m; }
      co = { w: Math.abs(dx), h: Math.abs(dy) };
      if (co.w > 0.05 && co.h > 0.05) { d = dang(Math.min(a.x, a.x + dx), Math.min(a.y, a.y + dy), co.w, co.h); tam.xem = thanhDuong(d); } else xoa();
      veKhung();
    },
    tha() { const k = d; xoa(); if (k) { ve.congCu = 'chon'; them(ten, k); } else veKhung(); },
    bo: xoa,
    lop: () => { const k = d && khungDuong(thanhDuong(d)); if (!k) return ''; const q = px({ x: k.x + k.w / 2, y: k.y }); return nhanMm(q.x, q.y - 10, `${soVn(co.w)} × ${soVn(co.h)} mm`); },
  };
}
congCu.cn = congCuKeo('Chữ nhật', (x, y, w, h) => ({ loai: 'cn', x, y, w, h, r: 0 }));
congCu.tron = congCuKeo('Hình tròn', (x, y, w, h) => ({ loai: 'tron', x, y, w, h }));
congCu.dagiac = congCuKeo('Đa giác', (x, y, w, h) => daGiac(ve.canh, x, y, w, h));

let a: Diem | null = null, b: Diem | null = null;
congCu.do = {
  xuong(p) { a = batDiem(p); b = null; veKhung(); },
  di(p) { batDiem(p); veKhung(); },
  keo(p, v) {
    b = batDiem(p);
    if (v.shiftKey && a) { if (Math.abs(b.x - a.x) > Math.abs(b.y - a.y)) b = { x: b.x, y: a.y }; else b = { x: a.x, y: b.y }; }
    veKhung();
  },
  tha() { veKhung(); },
  bo() { a = b = null; },
  phim(k) { if (k !== 'escape' || !b) return false; a = b = null; veKhung(); return true; },
  lop() {
    if (!a || !b) return '';
    const p = px(a), q = px(b), dai = cach2(a, b);
    return `<path d="M${p.x} ${p.y}L${q.x} ${q.y}" stroke="#1a5fd0" stroke-width="1.5"/>${[p, q].map((z) => `<circle cx="${z.x}" cy="${z.y}" r="4" fill="#fff" stroke="#1a5fd0" stroke-width="1.5"/>`).join('')}`
      + nhanMm((p.x + q.x) / 2, (p.y + q.y) / 2 - 24, `${soVn(dai)} mm`) + nhanMm((p.x + q.x) / 2, (p.y + q.y) / 2 - 8, `ngang ${soVn(Math.abs(a.x - b.x))} · dọc ${soVn(Math.abs(a.y - b.y))}`);
  },
};
