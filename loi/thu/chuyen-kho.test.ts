import { describe, expect, it } from 'vitest';
import { chonCap, cungFile, docDau, ghiDau, maSo, soKho, uocTien, xet, type NguonNas, type TrongKho } from '../chuyen-kho';

const n = (id: string, ten: string, sua = 1e12, co = 100): NguonNas => ({ id, duong: ['Ví'], ten, co, sua });
const t = (id: string, o: Partial<TrongKho> = {}): TrongKho => ({ id, ten: id, tm: 'm1', ban: 'b1', nguon: `${id}.cdr`, goc: ghiDau({ co: 100, sua: 1e12 }, 'b1'), xoa: '', ...o });

describe('chuyển kho', () => {
  it('mã cố định theo đường dẫn, dấu tiếng Việt gõ kiểu nào cũng như nhau', async () => {
    const a = await maSo('tep', 'Ví da', 'V8');
    expect(a).toMatch(/^[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}$/);
    expect(await maSo('tep', 'Ví da'.normalize('NFD'), 'V8')).toBe(a);
    expect(await maSo('muc', 'Ví da', 'V8')).not.toBe(a);
    expect(await maSo('tep', 'Ví', 'da', 'V8')).not.toBe(await maSo('tep', 'Ví da', 'V8'));
  });
  it('dấu file nguồn', () => {
    expect(docDau(ghiDau({ co: 5, sua: 7.6 }, 'x-y'))).toEqual({ co: 5, sua: 8, ban: 'x-y' });
    expect(docDau('')).toBeNull();
    const a = { co: 5, sua: 1e12 };
    expect(cungFile(a, { co: 5, sua: 1e12 + 1900 })).toBe(true);
    expect(cungFile(a, { co: 5, sua: 1e12 + 7 * 3_600_000 - 900 })).toBe(true); // lệch múi giờ
    expect(cungFile(a, { co: 5, sua: 1e12 + 60_000 })).toBe(false);
    expect(cungFile(a, { co: 5, sua: 1e12 + 48 * 3_600_000 })).toBe(false);
    expect(cungFile(a, { co: 6, sua: 1e12 })).toBe(false);
  });
  it('.cdr và .svg cùng tên: lấy file mới hơn', () => {
    const r = chonCap([n('a', 'V8.cdr', 1e12), n('a', 'V8.dxf', 1e12 + 10_000), n('a', 'V8.svg', 1e12 + 9e6), n('b', 'V9.svg'), n('b', 'V9.cdr', 1e12 + 1000)]);
    expect(r.lay.map((x) => x.ten)).toEqual(['V8.svg', 'V9.cdr']);
    expect(r.kem.map((k) => `${k.n.ten}>${k.vi.ten}`)).toEqual(['V8.cdr>V8.svg', 'V8.dxf>V8.svg', 'V9.svg>V9.cdr']);
  });
  it('việc cần làm với từng file', () => {
    const k = soKho([t('cu'), t('sua'), t('hai', { ban: 'b2' }), t('rac', { xoa: 'rac' }), t('x', { ten: 'V8-1', goc: '', nguon: '' }), t('mat')]);
    const v = (q: NguonNas, muc: string | null = 'm1', co: string[] = []) => xet(q, muc, k, new Set(co)).viec;
    expect(v(n('cu', 'cu.cdr'))).toBe('xong');
    expect(v(n('sua', 'sua.cdr', 1e12 + 5e6 + 60_000))).toBe('nasSua');
    expect(v(n('hai', 'hai.cdr', 1e12, 101))).toBe('caHai');
    expect(v(n('rac', 'rac.cdr'))).toBe('rac');
    expect(v(n('q', 'v8-1.cdr'))).toBe('trung');
    expect(v(n('q', 'V81.cdr'))).toBe('moi');
    expect(v(n('q', 'v8-1.cdr'), null)).toBe('moi');
    expect(v(n('q', 'L2_MacBook-Air.local_Aug-09-112336-2024_Conflict.cdr'))).toBe('dongBo');
    expect(v(n('q', 'Conflict.cdr'))).toBe('moi');
    expect(v(n('q', 'mat.cdr'))).toBe('chuyenCho'); // đường dẫn cũ không còn trên NAS
    expect(v(n('q', 'mat.cdr'), 'm1', ['mat'])).toBe('moi'); // bản chép thật ở thư mục khác
  });
  it('1 GB đầu miễn phí', () => { expect(uocTien(2 ** 29)).toBe(0); expect(uocTien(5 * 2 ** 30)).toBeCloseTo(0.72); });
});
