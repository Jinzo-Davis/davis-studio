# Chuyển kho NAS vào Kho thiết kế

App chỉ đọc NAS, không sửa và không xóa gì trên đó. Chỉ chủ xưởng và admin thấy nút này. Dùng Chrome hoặc Edge trên máy tính đã nối NAS.

## 1. Dán quy tắc mới (một lần)
1. Mở file [firebase/firestore.rules](../firebase/firestore.rules), chép hết.
2. Vào [Firebase](https://console.firebase.google.com/project/davis-studio/firestore/rules), xóa nội dung cũ, dán vào, bấm **Publish**.

Quét thử thì chưa cần bước này.

## 2. Quét thử
1. Vào **Kho thiết kế**, bấm **Chuyển từ thư mục**, rồi **Chọn thư mục trên NAS**. Chọn thư mục chứa tất cả các dòng sản phẩm.
2. Ở **Thư mục này là**, chọn **Cả kho, mỗi thư mục con là một dòng sản phẩm**, bấm **Quét**.
3. Bấm **Tải bảng .csv** ở cuối bảng rồi gửi cho Claude. Bảng chỉ có tên dòng sản phẩm, số file và dung lượng.

Chờ chốt chi phí xong mới chuyển cả kho.

## 3. Chuyển thử một dòng nhỏ
Chọn dòng dưới 1.000 file và dưới 300 MB ở cột **Vào kho còn**, để nằm trong gói miễn phí.

1. Bấm **Xem và chuyển**, chọn **Mẫu gốc** hoặc **Đơn cũ**, bấm **Chuyển**.
2. Để cửa sổ mở tới khi xong. Mất mạng thì App tự chờ rồi làm tiếp. Lỡ tắt máy thì mở lại, **Quét**, bấm **Chuyển**: file đã vào không bị trùng.
3. Xem dòng đối soát: **số file trên NAS = đã vào kho + không đổi được + bỏ qua**. Nền xanh là khớp.
4. Bấm **Kiểm ngẫu nhiên 20 file**: App đọc lại từ NAS và từ kho rồi so từng nét, từng ảnh. Việc này kiểm phần lưu trữ, chưa thay được việc nhìn. Anh nên mở vài file so với Corel.

### Ảnh chèn trong file .cdr
Ảnh trong file Corel vào kho cùng bản vẽ, đúng chỗ, đúng cỡ, đúng phần đã cắt. App thu nhẹ ảnh trước khi lưu. Ảnh không bao giờ vào file cắt.

Dòng đã chuyển trước khi có phần này (như Laptop): mở dòng đó, **Quét lại NAS**, bấm **Lấy ảnh cho … file**. Nét vẽ giữ nguyên, bấm lại không bị trùng ảnh. File đã được sửa trong App thì App chỉ nêu tên, không tự đặt ảnh vào.

Ảnh nào chưa đọc được thì file vẫn vào kho và có dấu **Cần xem lại**.

### Lỡ chuyển thư mục không cần
Trong **Kho thiết kế**, mở đúng thư mục đó, bấm **Xóa thư mục**. Mọi file bên trong vào Thùng rác, lấy lại được. NAS không bị đụng tới, và lần quét sau App không tự đưa lại.

Sau này thiếu file nào thì mở thư mục cần để, bấm **Đưa file vào kho** và chọn file (tối đa 100 file mỗi lần).

## 4. Bật gói trả theo dùng (Blaze)
Cần trước khi chuyển cả kho, vì gói miễn phí chỉ chứa 1 GB và ghi 20.000 lần mỗi ngày (khoảng 4.000 đến 5.000 file).

1. Vào [Firebase](https://console.firebase.google.com/project/davis-studio/usage/details), bấm **Modify plan**, chọn **Blaze**.
2. Gắn thẻ theo hướng dẫn của Google. **Không gửi thông tin thẻ cho ai, kể cả trong chat này.**
3. Khi được hỏi, đặt cảnh báo ngân sách **5 USD** mỗi tháng.

Cảnh báo chỉ gửi email, Firebase không tự ngắt khi vượt mức.

## 5. Chuyển hẳn từng dòng
1. Hẹn nhân viên ngừng lưu vào dòng đó trên NAS.
2. Bấm **Quét lại NAS** lần cuối. Có nhóm **Đã sửa trên NAS sau khi chuyển** thì bấm **Cập nhật các file này**. Có nhóm **Chưa chuyển** thì bấm **Chuyển**.
3. Đặt thư mục đó trên NAS thành chỉ đọc. Từ đây mở và lưu dòng này trong App.

Chưa xóa file nào trên NAS: việc sao lưu tự động từ App về NAS nằm ở đợt 4.

## Các nhóm trong danh sách
| Nhóm | Cách xử lý |
|---|---|
| Không đổi được | File vẫn ở NAS. Mở bằng Corel, lưu lại, quét lại, bấm **Thử lại** hoặc **Chuyển** |
| Cả NAS và App đều đã sửa | App không ghi đè. **Thêm thành file mới** để có cả hai mà so |
| Trên NAS đã đổi tên hoặc chuyển thư mục | Đã có trong kho ở chỗ khác. Chỉ bấm **Vẫn chuyển** nếu cần thêm một file |
| Trong kho đã có file cùng tên | File đưa vào kho bằng tay trước đó, App giữ nguyên |
| Bản trùng do Synology Drive tự tạo | Tên có chữ Conflict, có khi hai máy cùng sửa một file. App không tự chuyển. So với file chính bằng Corel, cần giữ thì bấm **Vẫn chuyển** |
| Đã bỏ vào thùng rác trong App | Không tự đưa lại. Cần thì lấy lại từ Thùng rác |

Nhật ký ẩn sẵn các dòng chuyển kho để vẫn thấy việc của nhân viên. Muốn xem thì chọn Việc là **Chuyển kho từ NAS**.
