// Xuất DXF R12 (dự phòng cho .ai). Đơn vị mm, mỗi màu một lớp, lỗ tròn thành CIRCLE.
import { chiaNho, khungCua, laChi, tamLo, thanhDuong, type Hinh } from './hinh-hoc';
import { mauCua, type MauId } from './mau';

export function xuatDxf(tat: Hinh[]): string {
  const ds = tat.filter((h) => !laChi(h)); // chốt chặn cuối: đường chỉ demo không bao giờ ra file cắt
  const k = khungCua(ds);
  if (!k) throw new Error('Bản vẽ chưa có hình nào để xuất.');
  const o: string[] = [];
  const g = (...a: (string | number)[]) => { for (let i = 0; i < a.length; i += 2) o.push(String(a[i]), String(a[i + 1])); };
  const n = (v: number) => (v + 0).toFixed(6);
  const X = (x: number) => n(x - k.x), Y = (y: number) => n(k.y + k.h - y);
  const bang = new Map<MauId, { lop: string; aci: number }>(), dung = new Set([1, 3, 6, 7]);
  // Màu tự chọn không có số sẵn: cấp số riêng, để hai màu không bao giờ chung một số.
  for (const m of [...new Set(ds.map((h) => h.mau))].sort((a, b) => +!mauCua(a).aci - +!mauCua(b).aci)) {
    let { lop, aci } = mauCua(m);
    if (!aci) for (aci = 11; dung.has(aci) && aci < 249; aci++);
    dung.add(aci);
    bang.set(m, { lop, aci });
  }
  const mau = [...bang.values()];

  g(0, 'SECTION', 2, 'HEADER', 9, '$ACADVER', 1, 'AC1009', 9, '$INSUNITS', 70, 4, 0, 'ENDSEC');
  g(0, 'SECTION', 2, 'TABLES');
  g(0, 'TABLE', 2, 'LTYPE', 70, 1, 0, 'LTYPE', 2, 'CONTINUOUS', 70, 0, 3, 'Solid line', 72, 65, 73, 0, 40, '0.0', 0, 'ENDTAB');
  g(0, 'TABLE', 2, 'LAYER', 70, mau.length + 1, 0, 'LAYER', 2, '0', 70, 0, 62, 7, 6, 'CONTINUOUS');
  for (const m of mau) g(0, 'LAYER', 2, m.lop, 70, 0, 62, m.aci, 6, 'CONTINUOUS');
  g(0, 'ENDTAB', 0, 'ENDSEC', 0, 'SECTION', 2, 'ENTITIES');
  for (const h of ds) {
    const m = bang.get(h.mau)!, d = h.dang;
    const tron = (x: number, y: number, r: number) => g(0, 'CIRCLE', 8, m.lop, 62, m.aci, 10, X(x), 20, Y(y), 30, n(0), 40, n(r));
    if (d.loai === 'tron' && Math.abs(d.w - d.h) < 1e-6) tron(d.x + d.w / 2, d.y + d.h / 2, d.w / 2);
    else if (d.loai === 'lo') for (const c of tamLo(d).tam) tron(c.x, c.y, d.dia / 2);
    else for (const p of thanhDuong(d)) {
      const diem = chiaNho(p);
      if (p.kin) diem.pop();
      g(0, 'POLYLINE', 8, m.lop, 62, m.aci, 66, 1, 10, n(0), 20, n(0), 30, n(0), 70, p.kin ? 1 : 0);
      for (const z of diem) g(0, 'VERTEX', 8, m.lop, 62, m.aci, 10, X(z.x), 20, Y(z.y), 30, n(0));
      g(0, 'SEQEND', 8, m.lop);
    }
  }
  g(0, 'ENDSEC', 0, 'EOF');
  return o.join('\r\n') + '\r\n';
}
