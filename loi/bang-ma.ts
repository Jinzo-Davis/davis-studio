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
