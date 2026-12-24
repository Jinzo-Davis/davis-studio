// Gõ chữ ngay trên bản vẽ. Một ô gõ trong suốt nhận phím (để Unikey, bộ gõ của Mac chạy đúng), con trỏ vẽ theo chữ thật.
import { cach2, ganNhat, khungDang, type DangChu, type Diem, type Hinh } from '../../../loi/hinh-hoc';
import type { ConTro, PhongChu } from '../../../loi/chu';
import { bv, lam, ngatGop, suaDuoc } from '../ban-ve';
import { bao } from '../chung';
import { fontDaCo, layFont } from '../kho-font';
import { goTay, px, nhin, tam, veKhung, type CongCu } from '../khung-ve';
import { goChu, suaChu } from './chu';

let go: { id: string; o: HTMLTextAreaElement; goc: string; font: string; phong: PhongChu } | null = null, chu: typeof import('../../../loi/chu') | null = null, luot = 0;
export const dangGo = () => go !== null;
const hinhGo = () => { const h = go && bv.hinh.find((q) => q.id === go!.id); return h && h.dang.loai === 'chu' ? (h as Hinh & { dang: DangChu }) : null; };

let nho: { d: DangChu; nd: string; con: ConTro[][] } | null = null;
function con(): ConTro[][] {
  const d = hinhGo()?.dang, nd = go!.o.value;
  if (!d || !chu) return [];
  if (nho?.d !== d || nho.nd !== nd) {
    const phong = fontDaCo(d.font.id) ?? go!.phong;
    try { nho = { d, nd, con: chu.viTriCon(phong, { ...d, nd }) }; } catch { return []; }
  }
  return nho!.con;
}
function ganCho(p: Diem): number {
  let gan = Infinity, i = 0;
  for (const c of con().flat()) { const l = ganNhat(p, [c.duoi, c.tren]).d; if (l < gan) { gan = l; i = c.i; } }
  return i;
}
const trongChu = (p: Diem) => {
  const h = hinhGo();
  if (!h || !go!.o.value) return false;
  const k = khungDang(h.dang), m = 8 / nhin.k;
  return p.x > k.x - m && p.y > k.y - m && p.x < k.x + k.w + m && p.y < k.y + k.h + m;
};

/** Mở gõ chữ cho một hình chữ. `p`: chỗ bấm để đặt con trỏ; không có thì bôi đen hết. */
export async function moGo(id: string, p?: Diem): Promise<void> {
  xongGo();
  const l = ++luot, h = bv.hinh.find((q) => q.id === id);
  if (h?.dang.loai !== 'chu' || !suaDuoc([h])) return;
  let phong: PhongChu;
  try { [phong, chu] = await Promise.all([layFont(h.dang.font.id, h.dang.font.ten), import('../../../loi/chu')]); } catch (e) { bao((e as Error).message); return goChu(); }
  if (l !== luot || bv.chon.size !== 1 || !bv.chon.has(id)) return;
  const o = document.createElement('textarea');
  Object.assign(o, { className: 'go-chu', spellcheck: false, autocomplete: 'off', wrap: 'off', value: h.dang.nd });
  o.setAttribute('aria-label', 'Nội dung chữ trên bản vẽ');
  document.body.append(o);
  go = { id, o, goc: h.dang.nd, font: h.dang.font.id, phong };
  goTay.cho = (q) => (trongChu(q) ? tay : null);
  ngatGop();
  o.oninput = () => {
    if (!go) return;
    const nd = o.value;
    if (nd.trim()) { tam.hinh = null; void suaChu((d) => ({ ...d, nd }), 'nd'); veKhung(); }
    else { tam.hinh = bv.hinh.filter((q) => q.id !== id); veKhung(); }
  };
  o.onkeydown = (e) => { if (e.key === 'Escape' && !e.isComposing) { e.stopPropagation(); xongGo(); } };
  o.onblur = () => { if (document.activeElement !== o) xongGo(); }; // chuyển sang cửa sổ khác thì vẫn đang gõ
  o.focus({ preventScroll: true });
  if (p) { const i = ganCho(p); o.setSelectionRange(i, i); } else o.select();
  lam();
}
export function xongGo(): void {
  luot++;
  if (!go) return;
  const g = go, trong = !g.o.value.trim();
  go = null; nho = null; goTay.cho = null;
  tam.hinh = null;
  g.o.remove();
  if (trong) { bv.chon = new Set([g.id]); void suaChu((d) => ({ ...d, nd: g.goc }), 'nd').then(ngatGop); } else ngatGop();
  lam();
}
document.addEventListener('selectionchange', () => { if (go) veKhung(); });

// Bấm và kéo trong chữ đang gõ: đặt con trỏ, bôi đen.
let moc = 0;
const tay: CongCu = {
  xuong(p, ev) { const o = go!.o, i = ganCho(p); if (ev.shiftKey) moc = o.selectionStart; else moc = i; o.setSelectionRange(Math.min(moc, i), Math.max(moc, i)); },
  keo(p) { if (!go) return; const i = ganCho(p); go.o.setSelectionRange(Math.min(moc, i), Math.max(moc, i)); },
  dup(p) {
    if (!go) return;
    const s = go.o.value, i = ganCho(p);
    let a = i, b = i;
    while (a > 0 && !/\s/.test(s[a - 1])) a--;
    while (b < s.length && !/\s/.test(s[b])) b++;
    go.o.setSelectionRange(a, b);
  },
};

export function lopGo(): string {
  const { o } = go!, { selectionStart: a, selectionEnd: b, selectionDirection: huong } = o, ds = con();
  const M = (q: Diem) => { const z = px(q); return `${z.x} ${z.y}`; };
  let ra = '';
  if (a !== b) for (const dong of ds) {
    const c = dong.filter((q) => q.i >= a && q.i <= b);
    if (c.length > 1) ra += `<path d="M${c.map((q) => M(q.duoi)).join('L')}L${c.reverse().map((q) => M(q.tren)).join('L')}z" fill="#1a5fd0" fill-opacity=".22"/>`;
  }
  const tro = ds.flat().find((q) => q.i >= (huong === 'backward' ? a : b));
  if (!tro) return ra;
  const d = px(tro.duoi), t = px(tro.tren), k = document.querySelector('#khung')?.getBoundingClientRect();
  // Ô gõ đi theo con trỏ để bảng gợi ý của bộ gõ hiện đúng chỗ.
  if (k) { o.style.left = `${Math.max(k.left, Math.min(k.right - 40, k.left + d.x))}px`; o.style.top = `${Math.max(k.top, Math.min(k.bottom - 30, k.top + Math.min(d.y, t.y)))}px`; }
  if (cach2(d, t) < 14) { const u = 14 / (cach2(d, t) || 1); t.x = d.x + (t.x - d.x) * u; t.y = d.y + (t.y - d.y) * u; }
  return ra + `<path class="con-tro" d="M${d.x} ${d.y}L${t.x} ${t.y}" stroke="#c2410c" stroke-width="2"/>`;
}
