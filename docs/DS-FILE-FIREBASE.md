# Mở đăng nhập, kho font và thư viện demo cho DS File

Khoảng 5 phút. Phần Studio giữ nguyên.

**Đã làm trước đây rồi thì chỉ cần làm lại mục 1**: khu Chờ chốt demo, quyền Admin, phần khách xem demo, phần giữ bản cũ khi lưu đè, 3 kho file cắt và **Kho thiết kế** cần quy tắc mới. Muốn khách vào xem được thì làm thêm mục 6.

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

Cột **Được vào** (chỉ chủ xưởng đổi được):

- **Thiết kế**: vẽ, làm đơn, dùng Thư viện demo và font.
- **Kho cắt Hà Nội / Hồ Chí Minh / Xưởng**: thấy và lấy file của kho đó. Có thêm Thiết kế thì gửi được file vào kho đó.
- Thợ cắt chỉ tích kho cắt, bỏ tích Thiết kế. Tài khoản tạo từ trước vẫn có Thiết kế, chưa có kho nào.

**Nhân viên quên mật khẩu**: bấm **Tạo mật khẩu mới** ở dòng của người đó, app hiện mật khẩu mới một lần. Mục này dùng chìa khóa ở mục 6.

**Email đăng nhập không cần có thật.** Nên đặt dạng `ten@nhanvien.davis.vn` (đừng tạo hộp thư thật cho địa chỉ này). Dùng Gmail riêng của nhân viên thì ai chiếm được Gmail đó cũng lấy lại được mật khẩu qua thư.

Nếu app báo email đã có tài khoản: người đó đăng nhập DS File một lần, gửi anh mã hiện trên màn hình, anh dán vào ô **Mã tài khoản**.

## 4. Đưa font của xưởng vào kho

Chọn một dòng chữ, bấm **Font → Thêm font**, kéo thả các file `.ttf`, `.otf`. Nhìn dòng chữ mẫu: dấu tiếng Việt bị sai thì đổi ô bảng mã.

Font `.Vn…` nên đưa cả bản đuôi **H** (ví dụ `.VnTime` và `.VnTimeH`), vì chữ hoa có dấu nằm ở bản đuôi H.

## 6. Mở mục Xem demo cho khách (làm một lần, khoảng 10 phút)

Khách không đọc thẳng Firebase. Trang Studio hỏi máy chủ, máy chủ kiểm số điện thoại và mã đơn rồi mới trả bản demo. Máy chủ cần một chìa khóa riêng.

**Tạo chìa khóa**

1. Vào https://console.cloud.google.com/iam-admin/serviceaccounts?project=davis-studio
2. Bấm **Create service account**. Tên: `xem-demo`. Bấm **Create and continue**.
3. Ô **Role** chọn **Cloud Datastore User** (chỉ đọc, ghi dữ liệu; không đụng được tài khoản hay ảnh). Bấm **Done**.
4. Bấm vào dòng `xem-demo@…` → tab **Keys** → **Add key → Create new key → JSON → Create**. Một file `.json` tải về máy.

**Dán vào Vercel**

1. Vào https://vercel.com, mở dự án **davis-studio** → **Settings → Environment Variables**.
2. **Key**: `FIREBASE_KHOA`. **Value**: mở file `.json` bằng Notepad, chép toàn bộ, dán vào. Bật **Sensitive**. Chọn **Production** và **Preview**.
3. Bấm **Save**. Sang **Deployments**, bấm dấu ba chấm ở bản mới nhất → **Redeploy**.
4. Xóa file `.json` khỏi máy và khỏi thùng rác.

Không gửi file này qua chat, Zalo, email và không đưa lên GitHub. Nghi bị lộ thì vào lại tab **Keys**, xóa khóa cũ rồi tạo khóa mới.
