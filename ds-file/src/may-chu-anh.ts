// Ảnh trên bản vẽ đi theo đơn, file trong kho hoặc mẫu demo. Khách không đọc được, file cắt không có.
// `anhNen/ds` là danh sách chỗ đặt; mỗi ảnh gốc là một tài liệu trong `anhNen/ds/goc`.
import { Bytes, deleteDoc, doc, getDoc, serverTimestamp, setDoc, writeBatch } from 'firebase/firestore/lite';
import { docDsAnh, ghiDsAnh, type AnhNen } from '../../loi/ds-anh';
import { chay, db, type Nguoi } from './may-chu';
import { ghiNk } from './may-chu-kho';

export interface NoiAnh { c: 'dsDon' | 'dsTk' | 'dsDemo'; id: string }
export const GOC_TOI_DA = 900_000;
const cDs = (n: NoiAnh) => doc(db, n.c, n.id, 'anhNen', 'ds');
/** null là file này chưa từng có ảnh trên máy chủ. */
export const taiDsAnh = (n: NoiAnh) => chay(async () => { const d = await getDoc(cDs(n)); return d.exists() ? { anh: docDsAnh(String(d.get('j'))), goc: d.get('goc') as string[] } : null; });
export const taiGoc = (n: NoiAnh, goc: string) => chay(async () => { const b = (await getDoc(doc(cDs(n), 'goc', goc))).get('b') as Bytes | undefined; return b ? new Uint8Array(b.toUint8Array()) : null; });
export const dayGoc = (n: NoiAnh, goc: string, b: Uint8Array) => chay(() => setDoc(doc(cDs(n), 'goc', goc), { b: Bytes.fromUint8Array(b) }));
/** Ghi danh sách sau khi ảnh gốc đã lên đủ, rồi dọn ảnh gốc không còn dùng. */
export const dayDsAnh = (n: NoiAnh, ten: string, anh: AnhNen[], goc: string[], cu: string[], toi: Nguoi) => chay(async () => {
  const w = writeBatch(db);
  w.set(cDs(n), { j: ghiDsAnh(anh), goc, sua: toi.uid, tenSua: toi.ten, luc: serverTimestamp(), ...(n.c === 'dsTk' ? { nk: ghiNk(w, 'sua', n.id, ten, toi, 'Ảnh trên bản vẽ') } : {}) });
  await w.commit();
  for (const g of cu) if (!goc.includes(g)) void deleteDoc(doc(cDs(n), 'goc', g)).catch(() => {});
});
