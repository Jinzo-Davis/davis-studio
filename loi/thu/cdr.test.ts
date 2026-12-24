// @vitest-environment jsdom
import { readFileSync } from 'node:fs';
import { beforeAll, expect, test } from 'vitest';
import tao, { type ModuleCdr } from '../../ds-file/cdr/cdr.mjs';
import { khongCat } from '../anh-demo';
import { CHU_VIET, maCu, veUnicode } from '../bang-ma';
import { PhongChu } from '../chu';
import { khungDuong, type DangChu } from '../hinh-hoc';
import { doanMau, thanhHinh } from '../nhap';
import { dungLai, nhapTrang, trangCoHinh, type ChuCdr, type KetQuaCdr, type TimFont, type TrangCdr } from '../nhap-cdr';
import { docSvg, ghiSvg } from '../svg';

let M: ModuleCdr, phong: PhongChu;
beforeAll(async () => {
  M = await tao({ wasmBinary: new Uint8Array(readFileSync('ds-file/cdr/cdr.wasm')) });
  const tep = JSON.parse(readFileSync('ds-file/src/font-san.json', 'utf8')).find((f: { id: string }) => f.id === 'gf-bevietnampro-400').tep;
  phong = new PhongChu(new Uint8Array(readFileSync(`ds-file/public/font/${tep}`)));
});
function doc(b: Uint8Array): KetQuaCdr {
  const p = M._malloc(b.length || 1);
  M.HEAPU8.set(b, p);
  const s = M.UTF8ToString(M._docCdr(p, b.length));
  M._free(p);
  return JSON.parse(s);
}
const co: TimFont = async () => ({ id: 'bvp', ten: 'Be Vietnam Pro', phong }), khong: TimFont = async () => null;
const chu = (o: Partial<ChuCdr> & { nd?: string; font?: string; can?: string }): ChuCdr => ({ x: 50, y: 40, w: 0, h: 0, xoay: 0, dong: [{ can: o.can ?? 'left', cao: 1, doan: [{ font: o.font ?? 'Be Vietnam Pro', co: 10, nd: o.nd ?? 'HH', to: '#009035' }] }], ...o });
const trang = (o: Partial<TrangCdr>): TrangCdr => ({ w: 100, h: 100, hinh: [], chu: [], anh: 0, bong: 0, mo: 0, chuyen: 0, ...o });

test('đọc file .cdr thật: hình, màu viền, màu tô, kích thước', async () => {
  const kq = doc(readFileSync('loi/thu/mau-libreoffice.cdr')), ds = trangCoHinh(kq);
  expect([kq.ban, kq.loi, ds.length]).toEqual([15, undefined, 1]);
  const q = await nhapTrang(ds[0].t, khong), h = thanhHinh(q, 1, doanMau);
  expect(h.map((x) => [x.mau, x.to])).toEqual([['den', '#393185'], ['den', 'do'], ['den', '#6699ff'], ['den', '#006633'], ['den', 'den']]);
  const k = khungDuong((h[0].dang as { duong: DangChu['duong'] }).duong)!;
  expect(k.w).toBeCloseTo(162.8358, 3); expect(k.h).toBeCloseTo(28.0483, 3);
  expect(q.bo).toEqual({ 'độ trong suốt': 1 });
});
test('file rỗng, file rác, file cụt không làm hỏng bộ đọc', () => {
  const b = readFileSync('loi/thu/mau-libreoffice.cdr');
  for (const x of [new Uint8Array(0), new Uint8Array(5000).fill(7), new TextEncoder().encode('<svg/>')]) expect(doc(x)).toEqual({ ban: 0, loi: 1, trang: [] });
  for (const n of [20, 500, 3000, 9000]) expect(Array.isArray(doc(b.subarray(0, n)).trang)).toBe(true);
  expect(doc(b).trang[0].hinh.length).toBe(5);
});
test('VNI và TCVN3 về Unicode: đủ mọi chữ có dấu, kể cả khi Windows tiếng Việt đọc byte thành chữ khác', () => {
  const cp1258: Record<number, string> = { 0xc3: 'Ă', 0xcc: '\u0300', 0xd0: 'Đ', 0xd2: '\u0309', 0xd5: 'Ơ', 0xdd: 'Ư', 0xde: '\u0303', 0xe3: 'ă', 0xec: '\u0301', 0xf0: 'đ', 0xf2: '\u0323', 0xf5: 'ơ', 0xfd: 'ư', 0xfe: '₫' };
  let n = 0;
  for (const bang of ['vni', 'tcvn3'] as const) for (const c of CHU_VIET) {
    const m = maCu(c, bang);
    if (m === null) continue; // TCVN3 không có chữ hoa có dấu
    n++;
    expect(veUnicode(m, bang), `${bang} ${c}`).toBe(c);
    expect(veUnicode([...m].map((x) => cp1258[x.charCodeAt(0)] ?? x).join(''), bang), `1258 ${bang} ${c}`).toBe(c);
  }
  expect(n).toBeGreaterThan(200);
  const cau = 'Nguyễn Hữu Phước, đường Trần Hưng Đạo 0903 123 456', ma = [...cau].map((c) => maCu(c, 'vni')).join('');
  expect(veUnicode(ma, 'vni')).toBe(cau);
  expect(veUnicode([...'nguyễn'].map((c) => maCu(c, 'tcvn3')).join(''), 'tcvn3', true)).toBe('NGUYỄN');
});
test('dựng lại chữ: đúng cỡ, đúng điểm căn, xoay, kéo ngang; font VNI thành Unicode', async () => {
  const d = async (c: ChuCdr) => (await nhapTrang(trang({ chu: [c] }), co)).hinh[0].chu!.dang;
  const a = await d(chu({})), k = khungDuong(a.duong)!;
  expect(a.co).toBeCloseTo((10 * phong.caoHoa) / phong.em, 9);
  expect([k.y + k.h, k.h]).toEqual([expect.closeTo(40, 6), expect.closeTo(a.co, 6)]); // chân chữ nằm đúng điểm neo
  const g = khungDuong((await d(chu({ can: 'center' }))).duong)!;
  expect(g.x + g.w / 2).toBeCloseTo(50, 1);
  const x = khungDuong((await d(chu({ xoay: 90 }))).duong)!; // quay theo kim đồng hồ: chữ chạy xuống, chân chữ bên trái
  expect(x.x).toBeCloseTo(50, 6); expect(x.y).toBeGreaterThan(40);
  const c = chu({}); c.dong[0].doan[0].be = 2;
  expect(khungDuong((await d(c)).duong)!.w).toBeCloseTo(k.w * 2, 6);
  expect((await d(chu({ font: 'VNI-Times', nd: 'Haø Noäi' }))).nd).toBe('Hà Nội');
  const doan = await d(chu({ x: 10, y: 10, w: 40, h: 60, nd: 'HHHH HHHH HHHH' })), kd = khungDuong(doan.duong)!;
  expect(doan.nd.split('\n').length).toBeGreaterThan(1); expect(kd.w).toBeLessThanOrEqual(40.1); expect(kd.x).toBeGreaterThan(9.9);
});
test('thiếu font: chỉ giữ chỗ, không xuất; có font thì dựng lại đúng cỡ; lưu và mở lại còn nguyên', async () => {
  const q = await nhapTrang(trang({ hinh: [{ d: 'M0 0L50 0L50 50L0 50Z', vien: '#e30016' }], chu: [chu({ font: 'VNI-Lithos', nd: 'Haø' })] }), khong), h = thanhHinh(q, 1, doanMau);
  expect(q.thieuFont).toEqual(['VNI-Lithos']);
  expect(h.map((x) => [x.mau, x.xem, khongCat(x)])).toEqual([['do', undefined, false], ['xanh', 'font', true]]);
  const t = ghiSvg(h);
  expect(t).toContain('data-ds-file="4"'); expect(docSvg(t)).toEqual(docSvg(ghiSvg(docSvg(t)))); expect(docSvg(t)[1].xem).toBe('font');
  const moi = dungLai(h[1].dang as DangChu, { id: 'x', ten: 'X', phong });
  expect(moi.co).toBeCloseTo((10 * phong.caoHoa) / phong.em, 9); expect(moi.nd).toBe('Hà'); expect(moi.co * moi.dong).toBeCloseTo(12, 9);
  expect(ghiSvg(h.map((x) => ({ ...x, xem: undefined })))).toContain('data-ds-file="3"');
});
