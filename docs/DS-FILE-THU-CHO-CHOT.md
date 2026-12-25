# Thử khu Chờ chốt demo

Trước khi thử: dán lại quy tắc theo mục 1 của `DS-FILE-FIREBASE.md`.

1. **Tạo đơn.** Mở mẫu trong Thư viện demo, sửa theo khách, bấm **Demo → Tạo đơn demo**. Nhập mã đơn, số điện thoại. Từ đó **Lưu** là lưu vào đơn. Một đơn nhiều món thì thêm đuôi: `12345-2`.
2. **Gửi khách.** Bấm **Demo → Ảnh gửi khách**, chép ảnh dán vào Zalo, bấm **Đánh dấu đã gửi khách**.
3. **Khách sửa hoặc chốt.** Khách làm trên Studio thì trạng thái tự đổi (xem phần dưới). Khách nhắn qua Zalo thì tự đổi trạng thái trong **Chờ chốt demo**. Đã chốt thì bản demo khóa lại.
4. **Cắt.** Bấm **Mở bản vẽ**: có cả demo và phần cắt. Chép phần khắc xuống miếng cắt, quét chọn cụm cần cắt. Xuất cho RDWorks xong, app hỏi đã gửi xưởng chưa; bấm **Đã gửi** thì đơn rời khu chờ.
5. **Chuyển đơn (admin).** Lọc theo người thiết kế, tích chọn, chọn người nhận, bấm **Chuyển đơn**.
6. **Kiểm quyền.** Đăng nhập bằng tài khoản nhân viên: chỉ thấy đơn của mình.

## Phần khách trên Studio

Trước khi thử: làm mục 6 của `DS-FILE-FIREBASE.md`.

1. Đánh dấu đơn **Đã gửi khách**. Chưa đánh dấu thì khách chỉ thấy câu "đang thiết kế".
2. Mở Studio bằng điện thoại, vào **Xem demo**, nhập số điện thoại và mã đơn.
3. Bấm vào chữ khắc để sửa, kéo để dời chỗ. Thử thêm chữ, ghi yêu cầu, gửi kèm ảnh, rồi **Gửi yêu cầu sửa**.
4. Trên DS File, nút **Chờ chốt demo** hiện số đơn cần làm (đếm lại mỗi 2 phút). Bấm **Xem khách gửi**, rồi **Mở bản vẽ**: đã có sẵn phần khách sửa. Kiểm tra, **Lưu**, đánh dấu **Đã gửi khách** lại.
5. Khách tích ô đã kiểm tra kĩ, bấm **Xác nhận demo**. Đơn tự chuyển sang **Khách đã chốt**.

Muốn khách không sửa được một hình (như logo Davis) thì **khóa** hình đó trong DS File. Đường cắt và lỗ khâu luôn khóa với khách.

Nhập sai 12 lần trong 15 phút thì máy đó bị khóa tạm. Một mã đơn hoặc một số điện thoại bị nhập sai 20 lần trong một giờ cũng khóa tạm.
