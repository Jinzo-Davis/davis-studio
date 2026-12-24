// Màu da thật anh đưa lên Studio: tải ảnh, thu nhỏ, lấy màu trung bình để tính màu nét khắc.
import { doSang, type KieuAnh } from './anh-demo';
import { khongDau } from './hinh-hoc';

export interface MauDa { id: string; ten: string; hex: string; img: string }
export const docMauDa = (v: unknown): MauDa[] => (Array.isArray(v) ? v : []).flatMap((l) => (l && typeof l.name === 'string' ? [{ id: String(l.id ?? l.name), ten: l.name, hex: /^#[0-9a-f]{6}$/i.test(l.hex) ? String(l.hex).toLowerCase() : '#7a4b2a', img: typeof l.img === 'string' ? l.img : '' }] : []));
const gon = (s: string) => khongDau(s).toLowerCase().replace(/^da\s+/, '').replace(/[^a-z0-9]+/g, '');
export const timMauDa = (ds: MauDa[], ten: string) => (gon(ten) ? ds.find((d) => gon(d.ten) === gon(ten)) : undefined);

const tron = (a: string, b: number[], t: number) => '#' + [0, 1, 2].map((i) => { const v = parseInt(a.slice(1 + 2 * i, 3 + 2 * i), 16); return Math.round(v + (b[i] - v) * t).toString(16).padStart(2, '0'); }).join('');
/** Cùng công thức với mô phỏng nét khắc của Studio: da rất tối thì nét sáng lên, còn lại nét sẫm. */
export const mauKhac = (hex: string) => { const L = doSang(hex); return L < 0.17 ? tron(hex, [198, 180, 162], 0.62) : tron(hex, [12, 6, 3], 0.55 + (0.2 * Math.min(L, 0.6)) / 0.6); };

const nho = new Map<string, Promise<KieuAnh>>();
export function kieuDa(d: MauDa): Promise<KieuAnh> {
  const phang = (hex: string, anhDa?: string): KieuAnh => ({ da: hex, khac: mauKhac(hex), nen: '#ffffff', toKin: true, ...(anhDa ? { anhDa } : {}) });
  if (!d.img) return Promise.resolve(phang(d.hex));
  let p = nho.get(d.img);
  if (!p) {
    p = (async () => {
      const i = new Image();
      i.crossOrigin = 'anonymous';
      i.src = d.img;
      await i.decode();
      const t = Math.min(1, 1400 / Math.max(i.naturalWidth, i.naturalHeight)), c = document.createElement('canvas');
      c.width = Math.round(i.naturalWidth * t); c.height = Math.round(i.naturalHeight * t);
      c.getContext('2d')!.drawImage(i, 0, 0, c.width, c.height);
      const m = document.createElement('canvas');
      m.width = m.height = 24;
      const g = m.getContext('2d')!;
      g.drawImage(c, 0, 0, 24, 24);
      const q = g.getImageData(0, 0, 24, 24).data, s = [0, 0, 0];
      for (let j = 0; j < q.length; j += 4) for (const k of [0, 1, 2]) s[k] += q[j + k];
      return phang('#' + s.map((v) => Math.round(v / 576).toString(16).padStart(2, '0')).join(''), c.toDataURL('image/jpeg', 0.86));
    })();
    nho.set(d.img, p);
    p.catch(() => nho.delete(d.img));
  }
  return p;
}
