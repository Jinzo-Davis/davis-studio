# Sao lưu mỗi đêm từ app về NAS

2 giờ sáng NAS tự chép phần mới của DS File và Davis Studio về thư mục **DS-File-sao-luu**, khóa lại bằng mã của anh. NAS chỉ đọc từ Firebase, không ghi gì lên đó.

Làm một lần, theo đúng thứ tự. Mục 1 đến 3 làm trên máy tính của anh, dùng Chrome bản mới.

## 1. Kiểm NAS

Vào DSM bằng tài khoản quản trị, chụp gửi em hai chỗ:

1. **Control Panel → Info Center**: model và phiên bản DSM.
2. **Storage Manager**: ổ còn trống bao nhiêu. Cần khoảng 60 GB.

Mở **Package Center**, tìm **Container Manager** và cài. Không thấy thì dừng ở đây, báo em.

## 2. Tạo mã khôi phục

1. Giải nén bộ file em gửi, mở **tao-khoa.html** bằng Chrome.
2. Bấm **Tạo mã khôi phục**, rồi **In mã**. In hai bản, cất ở hai nơi khác nhau.
3. Gõ lại mã **từ bản in** vào ô kiểm tra.
4. Bấm **Tải cau-hinh.json**.
5. Chép **Mã báo tình hình**, dùng ở mục 5. Chưa đóng trang này trước khi xong mục 5.

**Mất mã khôi phục thì không ai mở được bản sao.** Không gửi mã cho ai, kể cả em. Không chụp lưu trong điện thoại, không để trên NAS.

## 3. Tạo chìa khóa chỉ đọc cho NAS

1. Vào https://console.cloud.google.com/iam-admin/serviceaccounts?project=davis-studio
2. Bấm **Create service account**, tên `sao-luu-nas`, bấm **Create and continue**.
3. Thêm đúng hai quyền: **Cloud Datastore Viewer** và **Storage Object Viewer**. Bấm **Done**. Không chọn quyền nào có chữ Owner, Editor, User hay Admin.
4. Bấm vào dòng `sao-luu-nas@…` → **Keys → Add key → Create new key → JSON → Create**.
5. Đổi tên file vừa tải thành `khoa-doc.json`.

File này đọc được toàn bộ dữ liệu. Không gửi cho ai, không đưa lên GitHub. Nghi bị lộ thì vào lại tab **Keys** xóa khóa, rồi tạo khóa mới.

## 4. Cài trên NAS

1. **Control Panel → Shared Folder → Create**. Tên `DS-File-sao-luu`. Ở bước quyền: chỉ tài khoản của anh **Read/Write**, mọi người khác và nhóm `users` là **No Access**.
2. Xem **Control Panel → User & Group → administrators**: chỉ nên có anh. Ai trong nhóm này cũng tự mở được thư mục.
3. Chép bốn file vào thư mục đó: `sao-luu.mjs`, `mo-ban-sao.html`, `cau-hinh.json`, `khoa-doc.json`.
4. **Control Panel → Task Scheduler → Create → Scheduled Task → User-defined script**.
   - **General**: tên `Sao luu DS File`, User chọn **root**.
   - **Schedule**: hằng ngày, 02:00.
   - **Task Settings**: tích **Send run details by email**, nhập email của anh, tích thêm **chỉ gửi khi chạy lỗi**. Ô **User-defined script** dán lệnh dưới.

```bash
docker run --rm --name ds-sao-luu -v "/volume1/DS-File-sao-luu:/sao-luu" node:22-alpine node /sao-luu/sao-luu.mjs
```

Thư mục nằm ở ổ khác thì sửa `volume1`. Xem đúng đường dẫn: File Station → chuột phải thư mục → **Properties**.

5. Xóa `khoa-doc.json` khỏi máy tính và khỏi thùng rác, chỉ còn bản trên NAS.

## 5. Cho app nhận báo cáo

1. https://vercel.com → dự án **davis-studio** → **Settings → Environment Variables**. Key `SAO_LUU_MA`, Value dán **Mã báo tình hình**. Bật **Sensitive**, chỉ chọn **Production**. Bấm **Save**.
2. **Deployments** → ba chấm ở bản mới nhất → **Redeploy**.
3. Dán lại toàn bộ `firebase/firestore.rules` vào Firebase → **Rules** → **Publish**.

## 6. Chạy lần đầu

1. **Task Scheduler** → chọn `Sao luu DS File` → **Run**. Lần đầu phải tải cả kho nên lâu, có thể vài giờ. Cứ để NAS chạy.
2. Mở file `nhat-ky.txt` trong thư mục. Dòng cuối phải có chữ **XONG**.
3. Vào app, **Kho thiết kế**: có dòng **Đã sao lưu về NAS lúc…**.

## 7. Diễn tập, bắt buộc

1. Trên máy tính, mở thư mục DS-File-sao-luu, bấm đúp **mo-ban-sao.html**, mở bằng Chrome.
2. Chọn thư mục **DS-File-sao-luu**. Trình duyệt hỏi tải lên thì đồng ý, file không đi đâu cả.
3. Chọn đêm gần nhất, gõ mã **từ bản in**.
4. Tìm 5 file, tải về, mở so với app. Nên có một file nhiều nét, một file có chữ, một file có ảnh, một đơn khách.

Đạt cả 5 thì bản sao mới tính là dùng được. Ba tháng làm lại một lần.

- **Tải về**: đúng file gốc, đưa lại vào app bằng **Đưa file vào kho**.
- **Kèm ảnh**: để xem, có cả ảnh trên bản vẽ.
- **Tải cả danh sách này**: tải hết vào một thư mục anh chọn.

## 8. Lớp thứ hai trên Google

Google Cloud → **Firestore → Databases** → cột **Scheduled backups** → **Edit settings**: hằng ngày, giữ 7 ngày. Báo em trước khi bật để xem lại giá.

## Hằng ngày

| App báo | Việc cần làm |
|---|---|
| Đã sao lưu về NAS lúc… | Không cần làm gì |
| Quá 36 giờ chưa sao lưu | Xem NAS có bật, có mạng; mở Task Scheduler bấm **Run** |
| Sao lưu bị lỗi | Đọc lời báo; chụp gửi em nếu không rõ |
| Nhiều mục bị xóa hơn bình thường | Hỏi xem ai vừa dọn kho. Bản cũ trên NAS vẫn còn |

- Đứt mạng hay mất điện giữa chừng: đêm sau tự chạy tiếp.
- Mỗi tháng một thư mục `bo-…`, giữ 12 tháng. Không đổi tên, không xóa file bên trong.
- Mất toàn bộ app: đừng tạo gì trên Firebase, nhắn em. Có công cụ `khoi-phuc.mjs` đưa cả bản sao lên một dự án mới. Mật khẩu nhân viên không có trong bản sao, phải tạo lại.
