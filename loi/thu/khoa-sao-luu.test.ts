import { createPrivateKey, createPublicKey } from 'node:crypto';
import { describe, expect, it } from 'vitest';
import { hatTuMa, khoaGoi, khoaTuHat, maTuHat, moGoi, moNen, nen, taoMa, thanh64, tu64 } from '../khoa-sao-luu';
import { cacDem } from '../bo-sao-luu';

const b = new TextEncoder().encode('bản vẽ ví da');
describe('khóa sao lưu', () => {
  it('mã đọc lại đúng, gõ thường, thiếu gạch, nhầm O với 0', async () => {
    for (let i = 0; i < 30; i++) {
      const hat = crypto.getRandomValues(new Uint8Array(32)); if (i === 0) hat.fill(0); if (i === 1) hat.fill(255);
      const ma = await maTuHat(hat);
      expect(ma).toMatch(/^([0-9A-HJKMNP-TV-Z]{4}-){13}[0-9A-HJKMNP-TV-Z]{4}$/);
      expect(await hatTuMa(ma)).toEqual(hat);
      expect(await hatTuMa(ma.toLowerCase().replace(/-/g, ' ').replace(/0/g, 'o').replace(/1/g, 'l'))).toEqual(hat);
    }
  });
  it('gõ sai một ký tự bất kỳ thì báo', async () => {
    const { ma } = await taoMa(), so = ma.replace(/-/g, '');
    for (let i = 0; i < 56; i++) await expect(hatTuMa(so.slice(0, i) + (so[i] === 'A' ? 'B' : 'A') + so.slice(i + 1))).rejects.toThrow(/gõ sai/);
    await expect(hatTuMa(so.slice(1))).rejects.toThrow(/56 ký tự/);
    await expect(hatTuMa(`U${so.slice(1)}`)).rejects.toThrow(/không có ký tự/);
  });
  it('khóa công khai và cách trao khóa đúng như node:crypto', async () => {
    for (let i = 0; i < 5; i++) {
      const hat = crypto.getRandomValues(new Uint8Array(32)), rieng = createPrivateKey({ key: Buffer.concat([Buffer.from('302e020100300506032b656e04220420', 'hex'), hat]), format: 'der', type: 'pkcs8' });
      expect((await khoaTuHat(hat)).chung).toEqual(new Uint8Array(createPublicKey(rieng).export({ format: 'der', type: 'spki' }).subarray(-32)));
    }
  });
  it('chỉ mở được bằng đúng mã, đúng tên, gói nguyên vẹn', async () => {
    const { ma, chung } = await taoMa(), k = await khoaTuHat(await hatTuMa(ma)), g = await khoaGoi(chung, b, 'bo/1.goi');
    expect(await moGoi(k, g, 'bo/1.goi')).toEqual(b);
    expect(new TextDecoder().decode(g)).not.toContain('ví da');
    await expect(moGoi(k, g, 'bo/2.goi')).rejects.toThrow(/Không mở được/);
    await expect(moGoi(await khoaTuHat(await hatTuMa((await taoMa()).ma)), g, 'bo/1.goi')).rejects.toThrow(/mã khôi phục không phải/);
    for (const i of [10, 45, g.length - 1]) { const x = g.slice(); x[i] ^= 1; await expect(moGoi(k, x, 'bo/1.goi')).rejects.toThrow(); }
    await expect(moGoi(k, g.slice(0, 20), 'bo/1.goi')).rejects.toThrow(/định dạng/);
    expect(await khoaGoi(chung, b, 'bo/1.goi')).not.toEqual(g);
  });
  it('nén và base64 đi về nguyên vẹn', async () => { const x = crypto.getRandomValues(new Uint8Array(60000)); expect(tu64(thanh64(await moNen(await nen(x))))).toEqual(x); });
  it('nhận đúng đêm đã xong, mới nhất trước', () => {
    const d = cacDem(['bo-2027-01/dem-20270104T190000Z.json', 'bo-2027-01/dem-20270105T190000Z.json', 'bo-2027-01/dem-20270106T190000Z.json.tam', 'bo-2027-01/so.json']);
    expect(d.map((x) => x.tep)).toEqual(['dem-20270105T190000Z.json', 'dem-20270104T190000Z.json']);
    expect(d[1].luc).toBe(Date.UTC(2027, 0, 4, 19));
  });
});
