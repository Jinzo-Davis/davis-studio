import { expect, it } from 'vitest';
import { doi, type Hinh } from '../hinh-hoc';
import { ghepDon, nhoTam, phanDemo } from '../chia-don';

const cn = (id: string, x: number, y: number, w: number, h: number, them: Partial<Hinh> = {}): Hinh => ({ id, ten: id, mau: 'do', dang: { loai: 'cn', x, y, w, h, r: 0 }, ...them });
// Demo ở trên (một miếng, một tên), hai miếng cắt ở dưới.
const demo = [cn('d1', 0, 0, 100, 60), cn('ten', 20, 20, 30, 8, { mau: 'xanh' })], cat = [cn('c1', 0, 100, 100, 60), cn('c2', 120, 100, 100, 60)];
const ra = (ds: Hinh[], c = cat) => [...phanDemo(ds, nhoTam(demo), c.map((h) => h.id))].sort();

it('chưa sửa gì thì giữ nguyên hai phần', () => expect(ra([...demo, ...cat])).toEqual(['d1', 'ten']));
it('chép tên xuống miếng cắt thì bản chép là phần cắt', () => expect(ra([...demo, ...cat, cn('moi', 20, 120, 30, 8)])).toEqual(['d1', 'ten']));
it('kéo hẳn tên xuống miếng cắt thì tên thành phần cắt', () => expect(ra([demo[0], { ...demo[1], dang: doi(demo[1].dang, 0, 100) }, ...cat])).toEqual(['d1']));
it('thêm chữ vào miếng demo thì khách thấy', () => expect(ra([...demo, ...cat, cn('moi', 60, 30, 20, 8)])).toEqual(['d1', 'moi', 'ten']));
it('vẽ thêm ở chỗ trống ngoài vùng demo thì khách không thấy', () => {
  expect(ra([...demo, ...cat, cn('moi', 150, 10, 20, 8)])).toEqual(['d1', 'ten']);
  expect([...phanDemo([...demo, cn('moi', 0, 100, 90, 50)], nhoTam(demo), [])].sort()).toEqual(['d1', 'ten']);
});
it('hình cắt lọt vào vùng demo vẫn không lộ cho khách', () => expect(ra([...demo, { ...cat[0], dang: doi(cat[0].dang, 0, -100) }, cat[1]])).toEqual(['d1', 'ten']));
it('khung trang giấy bao cả bản vẽ không làm mất phần demo', () => {
  const khung = cn('giay', -10, -10, 300, 200);
  expect(ra([...demo, ...cat, khung], [...cat, khung])).toEqual(['d1', 'ten']);
  expect(ra([demo[0], { ...demo[1], dang: doi(demo[1].dang, 20, 10) }, ...cat, khung], [...cat, khung])).toEqual(['d1', 'ten']);
});
it('dời cả bản vẽ thì hai phần đi theo', () => expect(ra([...demo, ...cat].map((h) => ({ ...h, dang: doi(h.dang, 0, 100) })))).toEqual(['d1', 'ten']));

it('ghép đơn: đúng chỗ thì giữ nguyên, file cắt vẽ riêng đè lên demo thì dời xuống', () => {
  expect(ghepDon(demo, cat).hinh).toEqual([...cat, ...demo]);
  const g = ghepDon(demo, [cn('d1', 5, 5, 90, 50, { nhom: 'A' })]);
  expect(g.cat[0].id).not.toBe('d1');
  expect(g.cat[0].dang).toMatchObject({ x: 5, y: 80, w: 90 });
});
