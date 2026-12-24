# Mở đăng nhập, kho font và thư viện demo cho DS File

Khoảng 5 phút. Phần Studio giữ nguyên.

**Đã làm trước đây rồi thì chỉ cần làm lại mục 1**: khu Chờ chốt demo và quyền Admin cần quy tắc mới.

## 1. Dán quy tắc bảo mật mới

1. Vào https://console.firebase.google.com, chọn dự án **davis-studio**.
2. Bên trái chọn **Build → Firestore Database**, mở tab **Rules**.
3. Chép nội dung đang có ra một file để phòng khi cần quay lại.
4. Xóa hết, dán toàn bộ nội dung file `firebase/firestore.rules` trong repo.
5. Kiểm tra dòng `request.auth.token.email in [...]` đúng email quản trị của anh, rồi bấm **Publish**.

Không cần đổi gì ở **Storage**: font được lưu trong Firestore.

## 2. Đăng nhập

Mở DS File, đăng nhập bằng email và mật khẩu quản trị đang dùng cho trang quản trị Studio. Quên mật khẩu thì bấm **Quên mật khẩu**.

Trước khi dán quy tắc, tài khoản quản trị vẫn vào và vẽ được. Trang Nhân viên, kho font chung và thư viện demo thì chưa chạy.

## 3. Tạo tài khoản cho nhân viên

Góc trên phải bấm **Quản trị → Nhân viên**. Nhập tên, email, bấm **Tạo tài khoản**, rồi gửi mật khẩu tạm cho người đó. Ai nghỉ việc thì bấm **Khóa**.

Cột **Quyền**: *Nhân viên* chỉ thấy đơn demo của mình; *Admin* thấy hết đơn, chuyển đơn cho người khác, xóa mẫu demo và font. Chỉ chủ xưởng tạo, khóa tài khoản và đổi quyền.

Nếu app báo email đã có tài khoản: người đó đăng nhập DS File một lần, gửi anh mã hiện trên màn hình, anh dán vào ô **Mã tài khoản**.

## 4. Đưa font của xưởng vào kho

Chọn một dòng chữ, bấm **Font → Thêm font**, kéo thả các file `.ttf`, `.otf`. Nhìn dòng chữ mẫu: dấu tiếng Việt bị sai thì đổi ô bảng mã.

Font `.Vn…` nên đưa cả bản đuôi **H** (ví dụ `.VnTime` và `.VnTimeH`), vì chữ hoa có dấu nằm ở bản đuôi H.
