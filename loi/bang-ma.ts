// Đổi chữ Unicode sang bảng mã cũ của font VNI (VNI-…) và TCVN3 (.Vn…).
export type BangMa = 'unicode' | 'vni' | 'tcvn3';

// Bảng TCVN3 (ABC): thứ tự chữ khớp thứ tự mã.
const T3 = new Map<string, string>();
const MA_T3 = 'b5b6b7b8b9bbbcbdbec6c7c8c9cacbcccecfd0d1d2d3d4d5d6d7d8dcdddedfe1e2e3e4e5e6e7e8e9eaebecedeeeff1f2f3f4f5f6f7f8f9fafbfcfdfea8a9aaabacadaea1a2a3a4a5a6a7';
'àảãáạằẳẵắặầẩẫấậèẻẽéẹềểễếệìỉĩíịòỏõóọồổỗốộờởỡớợùủũúụừửữứựỳỷỹýỵăâêôơưđĂÂÊÔƠƯĐ'.split('').forEach((c, i) =>
  T3.set(c, String.fromCharCode(parseInt(MA_T3.slice(i * 2, i * 2 + 2), 16))));

const VNI = new Map<string, string>();
{
  const them = (thuong: string, ma: string) => { VNI.set(thuong, ma); VNI.set(thuong.toUpperCase(), ma.toUpperCase()); };
  const nhom = (chu: string, goc: string, dau: string) => chu.split('').forEach((c, i) => them(c, goc + dau[i]));
  // sắc, huyền, hỏi, ngã, nặng
  nhom('áàảãạ', 'a', 'ùøûõï'); nhom('ấầẩẫậ', 'a', 'áàåãä'); nhom('ắằẳẵặ', 'a', 'éèúüë');
  nhom('éèẻẽẹ', 'e', 'ùøûõï'); nhom('ếềểễệ', 'e', 'áàåãä');
  nhom('óòỏõọ', 'o', 'ùøûõï'); nhom('ốồổỗộ', 'o', 'áàåãä'); nhom('ớờởỡợ', 'ô', 'ùøûõï');
  nhom('úùủũụ', 'u', 'ùøûõï'); nhom('ứừửữự', 'ö', 'ùøûõï'); nhom('ýỳỷỹ', 'y', 'ùøûõ');
  nhom('íìỉĩị', '', 'íìæóò');
  for (const [c, m] of [['â', 'aâ'], ['ă', 'aê'], ['ê', 'eâ'], ['ô', 'oâ'], ['ơ', 'ô'], ['ư', 'ö'], ['ỵ', 'î'], ['đ', 'ñ']]) them(c, m);
}
export const CHU_VIET = [...VNI.keys()];

/** Mã của một chữ (đã chuẩn hoá NFC) trong bảng mã cũ; null là bảng mã không có chữ này. */
export function maCu(c: string, bang: 'vni' | 'tcvn3'): string | null {
  return (bang === 'vni' ? VNI : T3).get(c) ?? (c.charCodeAt(0) < 0x80 ? c : null);
}

/** Font TCVN3 đuôi "H" (.VnTimeH) vẽ chữ hoa ở vị trí của chữ thường. */
export const laFontHoa = (ten: string) => /^\.vn.*h$/i.test(ten.trim());
/** Đoán bảng mã theo tên font và các ký tự font có. */
export function doanBangMa(ten: string, co: (ma: number) => boolean): BangMa {
  if (/^\.vn/i.test(ten.trim())) return 'tcvn3';
  if (/^\s*vni/i.test(ten) && !co(0x1eef)) return 'vni';
  return 'unicode';
}

// ---- Chiều ngược lại: đọc chữ gõ bằng font VNI, TCVN3 trong file cũ.
/** Windows tiếng Việt (bảng mã 1258) đọc các byte này thành chữ khác; đưa về đúng byte trước khi tra. */
const BYTE_1258 = new Map([...'\u0102\u0300\u0110\u0309\u01a0\u01af\u0303\u0103\u0301\u0111\u0323\u01a1\u01b0\u20ab'].map((c, i) => [c, String.fromCharCode([0xc3, 0xcc, 0xd0, 0xd2, 0xd5, 0xdd, 0xde, 0xe3, 0xec, 0xf0, 0xf2, 0xf5, 0xfd, 0xfe][i])]));
const nguoc = (m: Map<string, string>) => new Map([...m].map(([c, ma]) => [ma, c]));
const NGUOC = { vni: nguoc(VNI), tcvn3: nguoc(T3) };
export function veUnicode(chu: string, bang: 'vni' | 'tcvn3', fontHoa = false): string {
  const b = [...chu].map((c) => BYTE_1258.get(c) ?? (c >= '\uf020' && c <= '\uf0ff' ? String.fromCharCode(c.charCodeAt(0) - 0xf000) : c)), m = NGUOC[bang];
  let ra = '';
  for (let i = 0; i < b.length; i++) {
    const hai = i + 1 < b.length ? m.get(b[i] + b[i + 1]) ?? m.get(b[i] + (b[i] === b[i].toUpperCase() ? b[i + 1].toUpperCase() : b[i + 1])) : undefined;
    if (hai) { ra += hai; i++; } else ra += m.get(b[i]) ?? b[i];
  }
  return fontHoa ? ra.toUpperCase() : ra;
}
