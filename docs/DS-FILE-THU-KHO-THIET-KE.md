# Thử Kho thiết kế chung (đợt 2)

NAS vẫn dùng như cũ trong lúc thử. App chỉ đọc file anh chọn, không sửa hay xóa gì trên NAS.

## 1. Dán quy tắc mới vào Firebase
1. Mở [firebase/firestore.rules](../firebase/firestore.rules), chép toàn bộ nội dung.
2. Vào [Firebase Console](https://console.firebase.google.com), chọn dự án của Studio, mở **Firestore Database**, thẻ **Rules**.
3. Xóa hết nội dung cũ, dán nội dung mới, bấm **Publish**.

App và quy tắc phải đi cùng nhau. App mới mà quy tắc cũ, hoặc ngược lại, thì không lưu đè được; bản vẽ trên màn hình vẫn còn nguyên.

## 2. Đưa file vào
1. Bấm **Kho thiết kế** trên thanh trên cùng.
2. Đứng ở **Mẫu gốc**, bấm **Thư mục mới**, đặt tên ví dụ `Ví da`.
3. Bấm **Đưa file vào kho** (chỉ admin và chủ xưởng thấy nút này), chọn các file `.cdr` (giữ Ctrl để chọn nhiều file, tối đa 100 file mỗi lần).
4. Xong thì bấm **Về Kho thiết kế**. File có dấu vàng "Cần xem lại" cũng nằm trong mục **Cần xem lại** bên trái.

Không cần thêm font trước. File thiếu font vẫn vào kho bình thường và kho không cảnh báo. Lúc mở file, app mới hiện bảng **File này thiếu font** để chọn font khác thay. App nhớ font đã chọn trên máy đó, file sau thiếu đúng font ấy thì điền sẵn. Chữ chưa thay font thì không xuất đi cắt.

Bốn kiểu hiện ở góc phải: **Biểu tượng**, **Danh sách**, **Cột**, **Thư viện**. Ở Cột và Thư viện, bấm một lần để xem, bấm đúp để mở, phím mũi tên để sang file kế.

## 3. Dùng hằng ngày
| Muốn | Bấm |
|---|---|
| Làm đơn từ mẫu có sẵn | **Mở**, thêm phần của khách, rồi **Lưu**, **Lưu vào đơn demo**. Từ đó bản vẽ thuộc về đơn, file trong kho không đổi |
| Sửa chính mẫu đó | Admin: **Mở**, sửa, **Lưu**, **Lưu vào Kho thiết kế**. Nhân viên chỉ lưu đè được file do chính mình lưu gần nhất |
| Lưu thành mẫu khác | **Lưu**, **Lưu thành file mới** |
| Lưu bản mới vẽ | **Lưu**, đặt tên, chọn thư mục |
| Lấy lại bản trước khi lưu đè | **Khác**, rồi **Lấy lại bản trước** |
| Đổi tên, chuyển thư mục | **Khác**, rồi **Đổi tên, chuyển thư mục** |
| Bỏ file | **Khác**, rồi **Bỏ vào thùng rác** |

Hai người cùng sửa một file thì người lưu sau được hỏi, không ai đè mất phần của ai mà không biết.

Kho giữ **một** bản trước cho mỗi file. Một người bấm Lưu nhiều lần trong 12 giờ tính là một lần sửa, nên bản giữ lại vẫn là bản có trước khi người đó bắt đầu.

## 4. Ai làm được gì
| Việc | Thợ cắt | Người thiết kế | Admin | Chủ xưởng |
|---|---|---|---|---|
| Xem, mở, sửa, lưu vào kho | Không | Được | Được | Được |
| Đưa file từ máy tính (kể cả ổ NAS) vào, mở và lưu ra máy tính | Không | Không | Được | Được |
| Xuất file cho RDWorks | Không | Được | Được | Được |
| Bỏ vào và lấy lại từ thùng rác | Không | Được | Được | Được |
| Đổi tên, chuyển, xóa thư mục trống | Không | Không | Được | Được |
| Xóa hẳn | Không | Không | Không | Được |
| Xem nhật ký | Không | Không | Không | Được |

## 5. Nhật ký
Trong Kho thiết kế, chủ xưởng bấm **Nhật ký**. Đầu trang là số file mỗi người đã mở, bên dưới là từng việc.

- Máy chủ chỉ trả bản vẽ sau khi đã ghi tên người mở. Ảnh nhỏ trong danh sách thì xem được mà không ghi.
- Lần xuất ra máy do app ghi lại, người rành kỹ thuật có thể né. Lúc mất mạng, lần xuất cũng có thể không ghi được.
- Người mở được file thì vẫn chụp màn hình hoặc xuất ra được. Nhật ký để lại dấu vết, chưa chặn hẳn.

## 6. Nên thử
1. Mở 10 file vừa đưa vào, so với bản Corel.
2. Mở một file, sửa, lưu hai lần, rồi lấy lại bản trước.
3. Hai máy cùng mở một file, lưu ở cả hai máy.
4. Bỏ một file vào thùng rác bằng tài khoản nhân viên, lấy lại, rồi xem nhật ký.
