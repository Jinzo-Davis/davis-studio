// Xuất Illustrator 8 (PostScript). Giữ đúng cấu trúc của write_ai8 trong cong-cu/convert.py,
// là bản đã cắt thử thành công trên RDWorks ngày 24/12/2026.
import { khongDau, khungCua, laChi, PT_MM, thanhDuong, type Diem, type DuongCon, type Hinh } from './hinh-hoc';
import { mauCua } from './mau';

const NET_PT = 0.216;
const LE_PT = 10;

export function xuatAi8(tat: Hinh[], tieuDe: string): string {
  const ds = tat.filter((h) => !laChi(h)); // chốt chặn cuối: đường chỉ demo không bao giờ ra file cắt
  const k = khungCua(ds);
  if (!k) throw new Error('Bản vẽ chưa có hình nào để xuất.');
  const P = (z: Diem) => `${((z.x - k.x) / PT_MM + LE_PT).toFixed(4)} ${((k.y + k.h - z.y) / PT_MM + LE_PT).toFixed(4)}`;
  const W = k.w / PT_MM + 2 * LE_PT, H = k.h / PT_MM + 2 * LE_PT;
  const ten = khongDau(tieuDe).replace(/[()\\]/g, ' ');
  let o = '%!PS-Adobe-3.0 \n%%Creator: Adobe Illustrator(R) 8.0\n%%AI8_CreatorVersion: 8.0\n'
    + `%%For: (Davis) ()\n%%Title: (${ten})\n%%CreationDate: () ()\n`
    + `%%BoundingBox: 0 0 ${Math.ceil(W)} ${Math.ceil(H)}\n`
    + `%%HiResBoundingBox: 0 0 ${W.toFixed(4)} ${H.toFixed(4)}\n`
    + '%%DocumentProcessColors: Cyan Magenta Yellow Black\n%AI5_FileFormat 4.0\n%AI3_ColorUsage: Color\n'
    + `%AI3_TemplateBox: ${(W / 2).toFixed(1)} ${(H / 2).toFixed(1)} ${(W / 2).toFixed(1)} ${(H / 2).toFixed(1)}\n`
    + `%AI3_TileBox: 0 0 ${W.toFixed(1)} ${H.toFixed(1)}\n%AI3_DocumentPreview: None\n`
    + `%AI5_ArtSize: ${W.toFixed(4)} ${H.toFixed(4)}\n%AI5_RulerUnits: 1\n%AI5_ArtFlags: 0 0 0 1 0 0 1 0 0\n`
    + '%AI5_TargetResolution: 800\n%AI5_NumLayers: 1\n%AI8_OpenToView: 0 0 1 1 1 1 1 0 0 0 0 0 0 1 0 1 1 0\n'
    + '%AI5_OpenViewLayers: 7\n%%PageOrigin:0 0\n%%EndComments\n%%BeginProlog\n%%EndProlog\n%%BeginSetup\n%%EndSetup\n'
    + '%AI5_BeginLayer\n1 1 1 1 0 0 0 79 128 255 0 100 Lb\n(Layer 1) Ln\n0 A\n';
  const net = (h: Hinh) => mauCua(h.mau).cmyk.map((c) => c.toFixed(4)).join(' ') + ` K\n0 i 0 J 0 j ${NET_PT.toFixed(4)} w 4 M []0 d\n`;
  const ve = (p: DuongCon) => `${P(p.dau)} m\n` + p.doan.map((s) => (s.loai === 'L' ? `${P(s.d)} l\n` : `${P(s.a)} ${P(s.b)} ${P(s.d)} c\n`)).join('') + (p.kin ? 's\n' : 'S\n');
  for (const h of ds) {
    const p = thanhDuong(h.dang);
    // Lỗ khâu: mỗi lỗ một hình riêng. Hình nhiều đường khác: gộp trong *u … *U.
    if (h.dang.loai === 'lo') o += p.map((q) => net(h) + ve(q)).join('');
    else if (p.length > 1) o += `${net(h)}*u\n${p.map(ve).join('')}*U\n`;
    else o += net(h) + p.map(ve).join('');
  }
  return o + 'LB\n%AI5_EndLayer--\n%%PageTrailer\ngsave annotatepage grestore showpage\n%%Trailer\n%%EOF\n';
}
