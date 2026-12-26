// Phím tắt theo Corel, cho cả Windows và Mac.
import { hoiForm, thoat } from './chung';

const mac = /Mac|iPhone|iPad/.test(navigator.platform);
export const CTRL = mac ? '⌘' : 'Ctrl', ALT = mac ? 'Option' : 'Alt';
/** Lấy theo vị trí phím: Unikey hoặc phím Option của Mac không làm sai chữ. */
export const phimCua = (e: KeyboardEvent) => (/^Key[A-Z]$/.test(e.code) ? e.code[3].toLowerCase() : e.key.toLowerCase());

const F = mac ? 'fn+' : '';
const BANG: [string, [string, string][]][] = [
  ['Công cụ', [['V', 'Chọn'], [`${F}F10 hoặc A`, 'Shape: bo góc, uốn nét, chỉnh điểm nút'], [`${F}F5 hoặc S`, 'Bút vẽ'], [`${F}F6 hoặc M`, 'Chữ nhật'], [`${F}F7 hoặc O`, 'Hình tròn'], [`${F}F8 hoặc X`, 'Chữ'], ['Y', 'Đa giác'], ['D', 'Đo khoảng cách'], ['Phím cách', 'Đổi qua lại giữa Chọn và công cụ vừa dùng']]],
  ['Sắp xếp', [[`${CTRL}+G`, 'Nhóm'], [`${CTRL}+U`, 'Bỏ nhóm, tách dãy lỗ'], [`${CTRL}+K`, 'Tách rời từng đường, từng lỗ'], [`${CTRL}+L`, 'Gộp thành một hình'], [mac ? 'Control+Q' : 'Ctrl+Q', 'Chuyển hình, chữ thành đường cong'], [`${CTRL}+F9`, 'Contour ra ngoài hoặc vào trong'], [mac ? 'Shift+fn+↑, ↓' : 'Shift+PgUp, PgDn', 'Đưa lên trên cùng, xuống dưới cùng'], [`${CTRL}+] và ${CTRL}+[`, 'Lên một lớp, xuống một lớp'], ['Shift + kéo nút góc', 'To nhỏ đều ra 4 phía, tâm đứng yên'], ['Shift + kéo nút cạnh', 'Giãn đều hai bên'], ['Ctrl + kéo nút góc', 'To nhỏ đúng tỉ lệ, góc đối diện đứng yên'], ['Kéo + chuột phải', 'Nhân bản tới chỗ thả (hoặc bấm + khi đang kéo)'], [`${CTRL}+D`, 'Nhân bản lệch 5 mm'], ['+', 'Nhân bản tại chỗ']]],
  ['Căn hàng, cả ảnh lẫn hình (cái chọn sau cùng làm mốc)', [['L, R, T, B', 'Mép trái, phải, trên, dưới'], ['C', 'Thẳng tâm theo chiều dọc'], ['E', 'Thẳng tâm theo chiều ngang']]],
  ['Giãn đều (cái đầu và cái cuối đứng yên)', [['Shift+E', 'Hàng ngang, tâm cách đều'], ['Shift+C', 'Hàng dọc, tâm cách đều'], ['Shift+P', 'Hàng ngang, khe hở đều'], ['Shift+A', 'Hàng dọc, khe hở đều'], ['Shift+L, R, T, B', 'Theo mép trái, phải, trên, dưới']]],
  ['Sửa', [[`${CTRL}+Z`, 'Hoàn tác'], [`${CTRL}+Shift+Z`, 'Làm lại'], [`${CTRL}+C, X, V`, 'Chép, cắt, dán (dán được cả ảnh)'], [`${CTRL}+A`, 'Chọn tất cả'], [mac ? 'Delete' : 'Delete, Backspace', 'Xóa'], ['Mũi tên, thêm Shift', 'Dời 0,1 mm, dời 1 mm'], [`${CTRL}+bấm`, 'Chọn một đối tượng trong nhóm'], [`${ALT}+bấm`, 'Chọn đối tượng nằm khuất bên dưới'], ['Shift+bấm', 'Chọn thêm'], ['Bấm lại vào đối tượng đang chọn', 'Hiện mũi tên xoay; giữ Ctrl hoặc Shift: từng nấc 15°'], ['Dải màu', 'Chuột trái tô cả khối, chuột phải đổi viền']]],
  ['Xem và file', [[`${ALT}+1 đến 9`, 'Sang tab bản vẽ thứ 1 đến 9'], [`${F}F4`, 'Vừa màn hình'], [`Shift+${F}F2`, 'Phóng vào đối tượng đang chọn'], [`${F}F2, ${F}F3`, 'Phóng to, thu nhỏ'], [`${ALT}+Z`, 'Bật, tắt bắt điểm'], [`${CTRL}+O, ${CTRL}+I`, 'Mở, nhập file (admin)'], [`${CTRL}+S`, 'Lưu'], [`${CTRL}+Shift+S`, 'Lưu thành file mới'], [`${CTRL}+E`, 'Xuất cho RDWorks']]],
];
export const bangPhim = () => void hoiForm('Phím tắt', `<div class="phim">${BANG.map(([t, ds]) => `<section><h3>${t}</h3><dl>${ds.map(([k, v]) => `<dt>${thoat(k)}</dt><dd>${v}</dd>`).join('')}</dl></section>`).join('')}</div><p class="mo nho">Đường gióng: kéo từ thước ra. Bấm đúp để nhập số, kéo trả về thước để xóa.</p>`, ['Đóng']);
