// Thanh trên cùng, dùng chung cho mọi màn.
import { thoat } from './chung';
import { toi } from './dang-nhap';
import { nhanDon } from './man-don';

/** Khu làm việc trên thanh trên cùng; `ve` là màn vẽ. */
export type Khu = 've' | 'khotk' | 'don' | 'kho';
const KHU: [Khu, () => string][] = [['ve', () => 'Bản vẽ'], ['khotk', () => 'Kho thiết kế'], ['don', nhanDon], ['kho', () => 'Kho cắt']];
/** Màn vẽ gắn việc theo id, các màn khác đi qua `data-di` (xem main.ts). */
const nav = (dang: Khu) => `<nav class="di" aria-label="Khu làm việc">${KHU.map(([k, ten]) => `<button${k === dang ? ' aria-current="page" data-khu="' + k + '"' : k === 've' ? ' id="ve"' : dang === 've' ? ` id="${k}"` : ` data-di="${k}"`}${k === 'kho' && !toi!.kho.length ? ' hidden' : ''}>${ten()}</button>`).join('')}</nav>`;
const TEN = '<strong aria-label="DS File"><i>DS</i>File</strong>';
export const dauKhu = (dang: Khu, phai = '', giua = '') => `<header class="dau">${TEN}${nav(dang)}<div class="ten">${giua}</div>${phai}</header>`;
/** Màn phụ: chỉ có nút quay lại và tên màn. `lui` trống là không có chỗ để quay lại. */
export const dauMan = (ten: string, phai = '', lui = 'Quay lại', them = '') => `<header class="dau">${TEN}${lui ? `<button id="ve" class="lui"><svg viewBox="0 0 24 24" aria-hidden="true"><path d="M15 5l-7 7 7 7"/></svg>${lui}</button>` : ''}<div class="ten"><span>${thoat(ten)}</span>${them}</div>${phai}</header>`;
