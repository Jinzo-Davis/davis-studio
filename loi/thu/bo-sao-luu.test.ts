import { describe, expect, it } from 'vitest';
import { bamHex, moNen, nen, thanh64, tu64 } from '../goi-sao-luu';
import { cacDem, dungDem, kemAnh, moKho, type Dem, type TaiLieu } from '../bo-sao-luu';

const u8 = (s: string) => new TextEncoder().encode(s);
async function bo(dems: { luc: string; them: string[]; xoa?: string[]; so: number }[]) {
  const tep = new Map<string, Uint8Array>();
  for (const [i, d] of dems.entries()) {
    let co = 0; const dong = d.them.map((p) => JSON.stringify({ p, u: d.luc, f: { v: { stringValue: `đêm ${i}` } } }) + '\n'), ml = dong.map((x, k) => { const dai = u8(x).length, m = [d.them[k], d.luc, co, dai - 1]; co += dai; return JSON.stringify(m); });
    const g = await nen(u8(dong.join(''))), m = await nen(u8(ml.join('\n'))), ten = `g${i}`;
    tep.set(`bo-2027-01/${ten}.goi`, g); tep.set(`bo-2027-01/${ten}.ml`, m);
    tep.set(`bo-2027-01/dem-${d.luc}.json`, u8(JSON.stringify({ ban: 1, bo: 'bo-2027-01', luc: d.luc, goi: [{ ten, bam: await bamHex(g), bamMl: await bamHex(m), so: ml.length }], xoa: d.xoa ?? [], so: d.so } satisfies Dem)));
  }
  return { tep, doc: async (p: string) => tep.get(p) ?? null, ten: dems.map((d) => `dem-${d.luc}.json`) };
}
const A = '20270104T190000Z', B = '20270105T190000Z';
describe('bản sao lưu', () => {
  it('ghép các đêm: bản mới thay bản cũ, file đã xóa vẫn còn ở đêm trước', async () => {
    const b = await bo([{ luc: A, them: ['x/1', 'x/2'], so: 2 }, { luc: B, them: ['x/2', 'x/3'], xoa: ['x/1'], so: 2 }]);
    const sau = await dungDem(b.doc, 'bo-2027-01', b.ten[1], b.ten), truoc = await dungDem(b.doc, 'bo-2027-01', b.ten[0], b.ten);
    expect([...sau.ds.keys()].sort()).toEqual(['x/2', 'x/3']); expect([...truoc.ds.keys()].sort()).toEqual(['x/1', 'x/2']);
    const doc = async (d: typeof sau) => (await moKho(b.doc, 'bo-2027-01', d.goi)(d.ds.get('x/2')!)).f!.v.stringValue;
    expect([await doc(sau), await doc(truoc)]).toEqual(['đêm 1', 'đêm 0']);
  });
  it('gói hỏng, thiếu hay lệch số thì báo', async () => {
    const b = await bo([{ luc: A, them: ['x/1'], so: 1 }]), mo = () => dungDem(b.doc, 'bo-2027-01', b.ten[0], b.ten);
    const g = b.tep.get('bo-2027-01/g0.goi')!, m = b.tep.get('bo-2027-01/g0.ml')!, d = await mo();
    g[20] ^= 1; await expect(moKho(b.doc, 'bo-2027-01', d.goi)(d.ds.get('x/1')!)).rejects.toThrow(/bị hỏng/);
    m[12] ^= 1; await expect(mo()).rejects.toThrow(/bị hỏng/);
    b.tep.delete('bo-2027-01/g0.ml'); await expect(mo()).rejects.toThrow(/thiếu file/);
    const c = await bo([{ luc: A, them: ['x/1'], so: 5 }]); await expect(dungDem(c.doc, 'bo-2027-01', c.ten[0], c.ten)).rejects.toThrow(/phải có 5 mục/);
  });
  it('đêm đang ghi dở không hiện, mới nhất đứng đầu', () => {
    const d = cacDem([`bo-2027-01/dem-${A}.json`, `bo-2027-01/dem-${B}.json`, 'bo-2027-01/dem-20270106T190000Z.json.tam', 'bo-2027-01/so.json']);
    expect(d.map((x) => x.tep)).toEqual([`dem-${B}.json`, `dem-${A}.json`]); expect(d[1].luc).toBe(Date.UTC(2027, 0, 4, 19));
  });
  it('bản kèm ảnh: đúng lớp, trang nới cho thấy đủ ảnh, thiếu ảnh thì đếm', async () => {
    const id = '00000000-0000-4000-8000-000000000001', a = { id, goc: id, ten: 'a', x: 20, y: 0, w: 10, h: 20, quay: 90, mo: 1, lop: 1 }, svg = '<?xml version="1.0"?>\n<svg xmlns="x" width="10mm" height="10mm" viewBox="0 0 10 10">\n<path d="M1"/>\n<path d="M2"/>\n</svg>\n';
    const tl: Record<string, TaiLieu> = { 'k/anhNen/ds': { p: '', u: '', f: { j: { stringValue: JSON.stringify([a, { ...a, goc: id.replace(/1$/, '2') }]) } } }, [`k/anhNen/ds/goc/${id}`]: { p: '', u: '', f: { b: { bytesValue: btoa('\x89PNG') } } } };
    const r = await kemAnh(async (p) => tl[p] ?? null, 'k', svg);
    expect([r.anh, r.thieu]).toEqual([1, 1]); expect(r.svg).toContain('viewBox="0 0 35 15"'); expect(r.svg).toContain('width="35mm"');
    expect(r.svg.indexOf('<image')).toBeGreaterThan(r.svg.indexOf('M1')); expect(r.svg.indexOf('<image')).toBeLessThan(r.svg.indexOf('M2'));
  });
  it('nén và base64 đi về nguyên vẹn', async () => { const x = crypto.getRandomValues(new Uint8Array(60000)); expect(tu64(thanh64(await moNen(await nen(x))))).toEqual(x); });
});
