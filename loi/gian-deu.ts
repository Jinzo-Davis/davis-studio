// Giãn đều (Distribute của Corel): hình đầu và hình cuối đứng yên, các hình giữa cách đều nhau.
import type { Khung } from './hinh-hoc';

/** `n`: hàng ngang (theo X), `d`: hàng dọc (theo Y). */
export type Truc = 'n' | 'd';
/** Tính theo tâm, theo mép đầu (trái, trên), mép cuối (phải, dưới), hay khe hở giữa hai hình. */
export type MocGian = 'tam' | 'dau' | 'cuoi' | 'khe';

/** Độ dời của từng khung theo trục, cùng khoảng cách giữa hai hình liền nhau (`khe` có thể âm khi hình chồng nhau). */
export function gianDeu(ds: Khung[], truc: Truc, moc: MocGian): { dich: number[]; cach: number } {
  const o = ds.map((k) => (truc === 'n' ? { a: k.x, w: k.w } : { a: k.y, w: k.h })), dich = ds.map(() => 0);
  const neo = moc === 'dau' ? 0 : moc === 'cuoi' ? 1 : 0.5, v = o.map((k) => k.a + k.w * neo);
  const thu = o.map((_, i) => i).sort((i, j) => v[i] - v[j] || i - j), n = thu.length, dau = thu[0], cuoi = thu[n - 1];
  if (moc !== 'khe') {
    const cach = (v[cuoi] - v[dau]) / (n - 1);
    thu.forEach((i, s) => { if (s && s < n - 1) dich[i] = v[dau] + cach * s - v[i]; });
    return { dich, cach };
  }
  const cach = (o[cuoi].a + o[cuoi].w - o[dau].a - o.reduce((t, k) => t + k.w, 0)) / (n - 1);
  let x = o[dau].a;
  thu.forEach((i, s) => { if (s && s < n - 1) dich[i] = x - o[i].a; x += o[i].w + cach; });
  return { dich, cach };
}
