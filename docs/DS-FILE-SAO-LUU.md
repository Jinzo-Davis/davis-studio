# Sao lưu mỗi đêm từ app về NAS

2 giờ sáng NAS tự chép phần mới của DS File và Davis Studio về thư mục **DS-File-sao-luu**. NAS chỉ đọc từ Firebase, không ghi gì lên đó.

Làm một lần, theo đúng thứ tự. Bản sao **không mã hóa**: ai vào được thư mục này là đọc được hết, gồm cả tên và số điện thoại khách. Vì vậy chỉ mình anh được vào.

## 1. Kiểm NAS

Vào DSM bằng tài khoản quản trị, chụp gửi em hai chỗ:

1. **Control Panel → Info Center**: model và phiên bản DSM.
2. **Storage Manager**: ổ còn trống bao nhiêu. Cần khoảng 60 GB.

Mở **Package Center**, tìm **Container Manager** và cài. Không thấy thì dừng ở đây, báo em.

## 2. Tạo chìa khóa chỉ đọc cho NAS

1. Vào https://console.cloud.google.com/iam-admin/serviceaccounts?project=davis-studio
2. Bấm **Create service account**, tên `sao-luu-nas`, bấm **Create and continue**.
3. Thêm đúng hai quyền: **Cloud Datastore Viewer** và **Storage Object Viewer**. Bấm **Done**. Không chọn quyền nào có chữ Owner, Editor, User hay Admin.
4. Bấm vào dòng `sao-luu-nas@…` → **Keys → Add key → Create new key → JSON → Create**.
5. Đổi tên file vừa tải thành `khoa-doc.json`.

File này đọc được toàn bộ dữ liệu. Không gửi cho ai, không đưa lên GitHub. Nghi bị lộ thì vào lại tab **Keys** xóa khóa, rồi tạo khóa mới.

## 3. Cài trên NAS

1. **Control Panel → Shared Folder → Create**. Tên `DS-File-sao-luu`. Bỏ tích **Enable Recycle Bin** nếu có.
   - Bước mã hóa: chọn bỏ qua, không mã hóa.
   - Bước **Configure advanced settings**: chỉ tích **Enable data checksum**. Không tích nén file, không tích quota.
   - Bước quyền: tài khoản của anh tích **Read/Write**, các nhân viên khác tích **No Access**. Nhóm `users` **để trống cả ba ô**: tài khoản của anh cũng nằm trong nhóm này, tích No Access là khóa luôn anh.
2. Xem **Control Panel → User & Group → administrators**: chỉ nên có anh. Ai trong nhóm này cũng tự mở được thư mục.
3. Chép ba file vào thư mục đó: `sao-luu.mjs`, `mo-ban-sao.html`, `khoa-doc.json`.
4. **Control Panel → Task Scheduler → Create → Scheduled Task → User-defined script**.
   - **General**: tên `Sao luu DS File`, User chọn **root**.
   - **Schedule**: hằng ngày, 02:00.
   - **Task Settings**: tích **Send run details by email**, nhập email của anh, tích thêm **chỉ gửi khi chạy lỗi**. Ô **User-defined script** dán lệnh dưới.

```bash
docker run --rm --name ds-sao-luu -v "/volume1/DS-File-sao-luu:/sao-luu" node:22-alpine node /sao-luu/sao-luu.mjs
```

Thư mục nằm ở ổ khác thì sửa `volume1`. Xem đúng đường dẫn: File Station → chuột phải thư mục → **Properties**.

5. Xóa `khoa-doc.json` khỏi máy tính và khỏi thùng rác, chỉ còn bản trên NAS.

## 4. Chạy lần đầu

1. **Task Scheduler** → chọn `Sao luu DS File` → **Run**. Lần đầu phải tải cả kho nên lâu, có thể vài giờ. Cứ để NAS chạy.
2. Mở file `nhat-ky.txt` trong thư mục. Phải có dòng chữ **XONG**. Dòng **Không báo được về app** lúc này là bình thường, làm xong mục 6 sẽ hết.

## 5. Diễn tập, bắt buộc

1. Trên máy tính, mở thư mục DS-File-sao-luu, bấm đúp **mo-ban-sao.html**, mở bằng Chrome.
2. Chọn thư mục **DS-File-sao-luu**. Trình duyệt hỏi tải lên thì đồng ý, file không đi đâu cả.
3. Chọn đêm gần nhất, bấm **Mở bản sao**.
4. Tìm 5 file, tải về, mở so với app. Nên có một file nhiều nét, một file có chữ, một file có ảnh, một đơn khách, một file cắt.

Đạt cả 5 thì bản sao mới tính là dùng được, rồi mới làm mục 6. Ba tháng làm lại một lần.

- **Tải về**: đúng file gốc, đưa lại vào app bằng **Đưa file vào kho**.
- **Kèm ảnh**: để xem, có cả ảnh trên bản vẽ.
- **Tải cả danh sách này**: tải hết vào một thư mục anh chọn.

## 6. Cho app nhận báo cáo và tự dọn kho cắt

Từ lúc làm xong mục này, mỗi đêm sao lưu xong app sẽ dọn file cắt cũ. Vì vậy **chỉ làm khi diễn tập đã đạt**.

1. https://vercel.com → dự án **davis-studio** → **Settings → Environment Variables**. Key `SAO_LUU_MA`, Value dán dãy chữ số trong file `ma-bao.txt` ở thư mục DS-File-sao-luu (tự có sau lần chạy đầu). Bật **Sensitive**, chỉ chọn **Production**. Bấm **Save**.
2. **Deployments** → ba chấm ở bản mới nhất → **Redeploy**.
3. Dán lại toàn bộ `firebase/firestore.rules` vào Firebase → **Rules** → **Publish**.
4. Vào Task Scheduler bấm **Run** lần nữa. Trong app, **Kho thiết kế** phải có dòng **Đã sao lưu về NAS lúc…**.

## 7. Lớp thứ hai trên Google

Google Cloud → **Firestore → Databases** → cột **Scheduled backups** → **Edit settings**: hằng ngày, giữ 7 ngày. Báo em trước khi bật để xem lại giá.

## Tự dọn kho cắt

- Chỉ dọn file **đã cắt xong** hoặc **đã bị bản mới thay** quá 7 ngày. File chờ cắt, đang cắt thì không đụng tới.
- Chỉ dọn sau khi NAS báo sao lưu xong. NAS tắt hay lỗi thì không dọn gì.
- Dòng lịch sử và ảnh nhỏ vẫn còn trong mục **Đã cắt**.
- Cần lại file: gửi lại từ bản vẽ, hoặc mở `mo-ban-sao.html`, chọn đêm **trước ngày dọn**, chọn loại file cắt. NAS giữ 12 tháng.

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
