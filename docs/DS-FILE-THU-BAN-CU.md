# Thử giữ bản cũ khi lưu đè

**Trước khi thử:** đưa bản app mới vào bản chính, rồi mới dán quy tắc `firebase/firestore.rules` (cách dán: mục 1 trong DS-FILE-FIREBASE.md). Dán trước thì app cũ không lưu đè được mẫu demo và đơn.

## Mẫu demo
1. Mở **Demo**, **Thư viện demo**, bấm **Sửa mẫu gốc** ở một mẫu nháp. Sửa, bấm **Lưu**, làm hai lần.
2. Vào lại Thư viện demo, bấm **Bản cũ** dưới mẫu đó: thấy hai bản trước, có ảnh, giờ, người lưu, người thay.
3. **Mở xem**: bản cũ mở ra tab riêng, không ảnh hưởng mẫu.
4. **Khôi phục**: bản cũ thành bản đang dùng. Bản vừa bị thay cũng vào danh sách.

## Đơn khách
Trong **Chờ chốt demo**, mỗi đơn có nút **Bản cũ**, gồm cả demo và file cắt. Khách đã chốt demo thì phải chuyển đơn về "Khách cần sửa" mới khôi phục demo được.

Đang mở bản vẽ thì bấm **Demo**, **Bản cũ của bản đang mở**.

## File trên NAS
Lưu đè file .svg thì nội dung trước đó được giữ trong máy đang dùng 7 ngày: **Mở**, **Bản tự lưu**, dòng "Trước khi lưu đè".

## Cần nhớ
- Quy tắc trên máy chủ bắt buộc giữ bản cũ mỗi lần lưu đè; nhân viên không sửa, không xóa được bản cũ.
- Bản cũ có từ lúc dán quy tắc mới trở đi. Những lần lưu đè trước đó không lấy lại được.
- Admin xóa hẳn mẫu hoặc đơn thì không khôi phục được từ app. Thùng rác thuộc bước sau.
