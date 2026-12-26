// Ảnh chèn trong file .cdr: đưa lên Kho thiết kế cùng bản vẽ, hoặc đặt lên bản vẽ đang mở.
import type { AnhNen } from '../../loi/ds-anh';
import { maSo } from '../../loi/chuyen-kho';
import type { AnhDoc } from './doi-tep';
import { catAnh } from './kho-anh';
import type { Nguoi } from './may-chu';
import { dayDsAnh, dayGoc, taiDsAnh, type NoiAnh } from './may-chu-anh';

const tenAnh = (i: number) => (i ? `Ảnh ${i + 1}` : 'Ảnh');
/**
 * Mã ảnh sinh cố định theo file, nên đứt giữa chừng rồi làm lại không thành hai ảnh. `dau`: dấu của file .cdr, đổi khi file đó được sửa.
 * Ảnh người khác tự đặt thêm trong App thì giữ nguyên.
 */
export async function dayAnhCdr(id: string, ten: string, ds: AnhDoc[], dau: string, toi: Nguoi): Promise<void> {
  const noi: NoiAnh = { c: 'dsTk', id }, nay = await taiDsAnh(noi);
  if (!ds.length && !nay?.anh.length) return;
  const cu = nay?.anh ?? [], cuaCdr = new Set(await Promise.all(Array.from({ length: 100 }, (_, i) => maSo('tep', 'anh-cdr', id, `${i}`)))), len = new Set(nay?.goc), moi: AnhNen[] = [];
  for (const [i, a] of ds.entries()) {
    const ma = await maSo('tep', 'anh-cdr', id, `${i}`), goc = await maSo('tep', 'anh-cdr-goc', id, dau, `${a.so}`), co = cu.find((q) => q.id === ma && q.goc === goc);
    if (!len.has(goc)) { await dayGoc(noi, goc, a.byte); len.add(goc); }
    moi.push(co ?? { id: ma, goc, ten: tenAnh(i), mo: 1, ...a.dat });
  }
  const het = [...moi, ...cu.filter((a) => !cuaCdr.has(a.id))];
  if (het.length === cu.length && het.every((a) => cu.includes(a))) return;
  await dayDsAnh(noi, ten, het, [...new Set(het.map((a) => a.goc))], nay?.goc ?? [], toi);
}
/** Cất ảnh vào máy để đặt lên bản vẽ vừa mở. */
export async function anhMo(ds: AnhDoc[]): Promise<AnhNen[]> {
  const goc = new Map<number, string>(), ra: AnhNen[] = [];
  for (const [i, a] of ds.entries()) {
    if (!goc.has(a.so)) goc.set(a.so, (await catAnh(new Blob([a.byte]))).goc);
    ra.push({ id: crypto.randomUUID(), goc: goc.get(a.so)!, ten: tenAnh(i), mo: 1, ...a.dat });
  }
  return ra;
}
