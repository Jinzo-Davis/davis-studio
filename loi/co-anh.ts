// Cỡ thật của ảnh scan: đọc độ phân giải ghi trong file. Ảnh chụp cũng hay ghi một con số nhưng không có nghĩa, nên bỏ qua.

/** Số điểm ảnh trên một inch, hoặc null nếu file không ghi hoặc không đáng tin. */
export function dpiAnh(b: ArrayBuffer): number | null {
  const v = new DataView(b), dpi = v.byteLength < 24 ? null : v.getUint32(0) === 0x89504e47 ? dpiPng(v) : v.getUint16(0) === 0xffd8 ? dpiJpg(v) : null;
  // Dưới 150 là số mặc định của màn hình và phần mềm, không phải cỡ thật.
  return dpi !== null && dpi >= 149 && dpi <= 4800 ? Math.round(dpi) : null;
}
function dpiPng(v: DataView): number | null {
  for (let i = 8; i + 21 <= v.byteLength; i += 12 + v.getUint32(i)) {
    const ten = v.getUint32(i + 4);
    if (ten === 0x70485973) return v.getUint8(i + 16) === 1 && v.getUint32(i + 8) === v.getUint32(i + 12) ? v.getUint32(i + 8) * 0.0254 : null; // pHYs
    if (ten === 0x49444154) return null; // IDAT
  }
  return null;
}
function dpiJpg(v: DataView): number | null {
  let ra: number | null = null;
  for (let i = 2; i + 4 < v.byteLength && v.getUint8(i) === 0xff; i += 2 + v.getUint16(i + 2)) {
    const m = v.getUint8(i + 1);
    if (m === 0xda) break;
    if (m === 0xe0 && i + 16 <= v.byteLength && v.getUint32(i + 4) === 0x4a464946) {
      const dv = v.getUint8(i + 11), x = v.getUint16(i + 12), y = v.getUint16(i + 14);
      if (x === y && dv) ra ??= dv === 1 ? x : x * 2.54;
    }
    if (m === 0xe1 && i + 18 <= v.byteLength && v.getUint32(i + 4) === 0x45786966) {
      const e = docExif(v, i + 10);
      if (e.mayAnh) return null;
      ra = e.dpi ?? ra;
    }
  }
  return ra;
}
function docExif(v: DataView, goc: number): { mayAnh: boolean; dpi: number | null } {
  const nho = v.getUint16(goc) === 0x4949, n2 = (o: number) => v.getUint16(goc + o, nho), n4 = (o: number) => v.getUint32(goc + o, nho);
  const the = (ifd: number) => { const ra = new Map<number, number>(); if (ifd) for (let i = 0, n = n2(ifd); i < n; i++) ra.set(n2(ifd + 2 + i * 12), ifd + 2 + i * 12); return ra; };
  try {
    const chinh = the(n4(4)), con = chinh.get(0x8769), chup = con === undefined ? new Map<number, number>() : the(n4(con + 8));
    const so = (t: number) => { const o = chinh.get(t); if (o === undefined) return 0; const p = n4(o + 8), d = n4(p + 4); return d ? n4(p) / d : 0; };
    const x = so(0x11a), y = so(0x11b), dv = chinh.get(0x128), cm = dv !== undefined && n2(dv + 8) === 3;
    // Có thời gian phơi sáng hoặc khẩu độ: ảnh từ máy ảnh, điện thoại.
    return { mayAnh: chup.has(0x829a) || chup.has(0x829d), dpi: x && x === y ? x * (cm ? 2.54 : 1) : null };
  } catch { return { mayAnh: false, dpi: null }; }
}
