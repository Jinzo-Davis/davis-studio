// Bốn màu quy ước của xưởng. RDWorks tách lớp theo màu nên CMYK phải thuần tuyệt đối.
export type MauId = 'do' | 'den' | 'xanh' | 'hong';

export interface Mau {
  ten: string;
  dung: string;
  /** Mã RGB libcdr sinh ra từ bảng CMYK của Corel; cũng là màu trên màn hình và trong .svg. */
  hex: string;
  cmyk: [number, number, number, number];
  lop: string;
  aci: number;
}

export const MAU: Record<MauId, Mau> = {
  do: { ten: 'Đỏ', dung: 'Cắt viền ngoài', hex: '#e30016', cmyk: [0, 1, 1, 0], lop: 'DO', aci: 1 },
  den: { ten: 'Đen', dung: 'Cắt trước, lỗ', hex: '#1b1918', cmyk: [0, 0, 0, 1], lop: 'DEN', aci: 7 },
  xanh: { ten: 'Xanh lá', dung: 'Khắc', hex: '#009035', cmyk: [1, 0, 1, 0], lop: 'XANH', aci: 3 },
  hong: { ten: 'Hồng', dung: 'Vật liệu khác', hex: '#e30079', cmyk: [0, 1, 0, 0], lop: 'HONG', aci: 6 },
};

export const MAU_IDS = Object.keys(MAU) as MauId[];
