# Chuyển giao: App thiết kế file cắt laser (thay CorelDraw) + kết hợp Davis Studio

Dec 23, 2026 · @jinzo

## Mục tiêu và bối cảnh

Davis cần một phần mềm vẽ file cắt và khắc laser dùng nội bộ, thay CorelDraw (bản quyền đắt), chạy được trên cả MacBook và Windows. Phần mềm này sẽ được ghép chung với Davis Studio (app cho khách tự thiết kế khắc) thành một hệ thống.

Tên gọi: **DS File** là app thiết kế file cắt dùng nội bộ; **Davis Studio** là app cho khách, và cũng là tên chung của cả hệ thống.

Nền tảng dữ liệu: **dùng Firebase** (gói Blaze) cho cả Studio và DS File: Firestore, Storage, Authentication, Cloud Functions. Không chuyển sang Supabase; Supabase (dự án davis-orders, gói Pro) giữ cho dữ liệu đơn hàng, nối qua API khi cần.

- Người dùng: khoảng 10 người trong xưởng và bộ phận thiết kế.
- Sản phẩm thiết kế không cố định: ví, dây đồng hồ, bao da điện thoại, bao chìa khóa, combo nhiều lớp…
- File thiết kế dùng chung hiện lưu trên NAS Synology DS224+ của công ty, mọi người vào lấy file để làm.
- Hình thức đề xuất: web app mở bằng trình duyệt (khuyến nghị Chrome), không phải cài đặt.
- Nguyên tắc làm việc: anh Jinzo duyệt từng bước, chỉ bắt đầu viết code khi anh nói “làm”.

## Quy trình xưởng hiện tại và quy ước màu

Người thiết kế vẽ trong CorelDraw (file .cdr), thợ xuất file ra .ai rồi đưa vào RDWorks để cắt và khắc. Màu nét là cách duy nhất để RDWorks tách lớp, nên app mới phải giữ đúng mã màu.

| Màu | Mã CMYK trong Corel | Ý nghĩa |
| --- | --- | --- |
| Xanh lá | 100-0-100-0 | Khắc (tên, số điện thoại, logo, ảnh) |
| Đen | 0-0-0-100 | Cắt trước: lỗ khâu, chi tiết bên trong |
| Đỏ | 0-100-100-0 | Cắt viền ngoài (cắt sau) |
| Hồng/tím | 0-100-0-0 | Đánh dấu vật liệu khác (Mex…) cho thợ phân biệt |
| Chữ đen to | 0-0-0-100 | Ghi chú cho thợ: màu da, độ dày; không cắt |

- Thứ tự chạy (khắc trước, đen, rồi đỏ) và công suất, tốc độ đều do thợ chỉnh trên RDWorks. App vẽ chỉ có nhiệm vụ gán đúng màu.
- Lỗ khâu luôn là lỗ tròn. Trong các file mẫu, lỗ có đường kính 0,5 mm, bước khoảng 3,25 mm, nhưng app không được đặt sẵn thông số này (xem phần Phạm vi).

## Phạm vi app thiết kế file cắt

App là một trình vẽ vector gọn, đủ dùng cho file cắt da, không phải bản sao toàn bộ CorelDraw.

Chức năng đã thống nhất:

1. Vẽ hình cơ bản (chữ nhật bo góc, tròn, đa giác) và bút vẽ đường cong, chỉnh từng điểm nút.
2. Nhập kích thước chính xác theo mm; có thước, lưới, bắt điểm.
3. Ghép, cắt, trừ hình (như Weld/Trim trong Corel).
4. Tạo đường song song cách viền X mm (như Contour).
5. Rải lỗ tròn dọc theo một đường bất kỳ: người thiết kế tự nhập đường kính, bước lỗ, khoảng cách tới viền; app chia đều để lỗ đầu và lỗ cuối khớp nhau, rồi hiện số lỗ và bước thực tế sau khi chia.
6. Bảng màu nhanh: đỏ, đen, xanh lá, hồng, giữ đúng mã CMYK ở bảng trên.
7. Chữ với font tiếng Việt, chuyển thành đường cong khi xuất.
8. Nhập ảnh PNG/JPG để khắc theo hai cách: trace ra vector (logo, chữ, hình nét) hoặc xử lý ảnh điểm (tách nền, đen trắng, dither) cho ảnh chụp.
9. Mở và lưu file trên NAS; định dạng lưu đề xuất là SVG.
10. Nhập file cũ: .cdr (đã thử thành công), SVG, DXF.
11. Xuất file cho RDWorks: .ai và .dxf (kiểu nào chính thức sẽ chốt sau buổi cắt thử).
12. Cảnh báo đường cắt chưa khép kín.

Đã loại khỏi phạm vi:

- Không đặt sẵn thông số lỗ khâu mặc định; xưởng tự chỉnh từng file.
- Không quy định thứ tự cắt hay khắc trong app; việc này làm trên RDWorks.
- Không làm các tính năng đồ họa chung của Corel (dàn trang, hiệu ứng, chỉnh ảnh).

## Kỹ thuật đã kiểm chứng

Đọc được 6 file .cdr thật của xưởng với đúng hình, màu và kích thước. Đã xuất thử 2 mẫu (File 10 bao S24 Ultra, File 9 dây đồng hồ) ra 3 kiểu file; đang chờ thợ mở bằng RDWorks và cắt thử.

**Đọc file .cdr**

- File là CorelDraw bản 17–22 (dạng zip). Đọc bằng thư viện mã nguồn mở libcdr (lệnh `cdr2xhtml`), ra SVG.
- Đơn vị toạ độ là point (1 pt = 25,4/72 mm), trục Y hướng xuống, không có transform.
- libcdr đổi màu CMYK của Corel ra RGB: #e30016 = đỏ, #1b1918 = đen, #009035 = xanh lá, #e30079 = hồng, #102a83 = xanh dương. Khi xuất phải đổi ngược về CMYK thuần.
- Kiểm tra kích thước: miếng lót S24 Ultra ra đúng 79 × 162,3 mm; lỗ khâu Ø 0,5 mm, 524 lỗ trong File 10.
- libcdr viết bằng C++. Muốn đọc .cdr trong trình duyệt thì biên dịch sang WebAssembly, hoặc chạy chuyển đổi hàng loạt một lần cho cả kho mẫu trên NAS.

**Xuất file cho RDWorks (bản thử)**

| File | Cách làm |
| --- | --- |
| `_AI8.ai` | Illustrator 8 dạng PostScript, tự viết. Màu nét dùng toán tử `K`, màu tô `k` (CMYK). Chữ và logo có lỗ rỗng là compound path `*u … *U`, các đường con được đảo chiều xen kẽ theo độ lồng để phần rỗng không bị tô kín. |
| `_PDF.ai` | .ai kiểu mới (PDF), vẽ bằng cairo, màu RGB thuần. |
| `.dxf` | DXF R12, đơn vị mm, lỗ tròn xuất thành CIRCLE, đường cong chia thành polyline khoảng 0,2 mm mỗi đoạn, mỗi màu một layer (DO, DEN, XANH, HONG) với màu ACI 1/7/3/6. |

Script Python dùng để tạo các file này (`convert.py`) được gửi kèm; khi viết app sẽ chuyển logic xuất file sang JavaScript.

Kết quả cắt thử ngày 24/12/2026: hai file `_AI8.ai` (File 10 S24 Ultra, File 9 dây đồng hồ) mở được trong RDWorks, cắt và khắc đúng kích thước. **Chốt định dạng xuất chính thức là AI8**; DXF giữ làm dự phòng. Trên RDWorks đường viền liền, khép kín. Khi mở file AI8 bằng CorelDraw thì viền bị tách thành nhiều đoạn rời ở chỗ nối đoạn thẳng và đường cong; không ảnh hưởng vì xưởng không mở file xuất bằng Corel.

## Kết hợp với Davis Studio

Hai app ghép được, và lợi ích lớn nhất là thiết kế khắc của khách tự thành lớp khắc trong file sản xuất, người thiết kế không phải vẽ lại trong Corel. Điều kiện là hai app dùng chung một hệ toạ độ theo mm và chung phần xử lý vector.

*Diagram: Thiết kế của khách đi thẳng vào file cắt, không phải vẽ lại (Luồng dữ liệu giữa DS File, Firebase và Davis Studio)*

DS File · Vẽ file cắt theo mm · Ghép lớp khắc của khách · Kiểm tra rồi xuất .ai\
Firebase · Mẫu sản phẩm theo mm · Đơn thiết kế của khách\
Davis Studio · Khách chọn mẫu, màu da · Đặt chữ, ảnh khắc\
đăng mẫu\
mở đơn\
lấy mẫu\
lưu đơn\
xuất .ai\
RDWorks, máy laser\
Thư viện lõi dùng chung · Hình học theo mm · SVG · xuất .ai/.dxf · chữ thành đường cong · trace ảnh

DS File tạo mẫu cắt và đăng lên Firebase; khách thiết kế trên Studio; DS File mở đơn, ghép lớp khắc và xuất .ai cho RDWorks.

Davis Studio hiện tại (theo ghi chép trước): repo GitHub `Jinzo-Davis/davis-studio`, chạy trên Vercel, dùng Firebase Firestore, Storage và Authentication cho trang quản trị. Khách chọn mẫu sản phẩm, màu da (ảnh da thật), nhập chữ nhiều font, tải ảnh hoặc chọn mẫu khắc có sẵn, đặt tự do trên sản phẩm, rồi xuất ảnh gửi Davis. Cần đọc mã nguồn để biết framework và thư viện canvas đang dùng.

Kiến trúc đề xuất:

- **Chung một repo, hai khu vực**: Studio cho khách (công khai) và DS File (có đăng nhập), dùng chung một thư viện lõi.
- **Thư viện lõi dùng chung**: hình học theo mm, đọc/ghi SVG, xuất .ai và .dxf, chữ thành đường cong (ví dụ opentype.js), trace ảnh ra vector.
- **Mẫu sản phẩm sinh ra từ DS File**: mỗi mẫu gồm file cắt thật (đỏ, đen) theo mm, ảnh mockup, và mặt trong/mặt ngoài; đăng lên Firebase để Studio dùng.
- **Studio lưu thiết kế dạng vector theo mm**, không chỉ xuất ảnh: vị trí, cỡ chữ, font, ảnh đã xử lý.
- **DS File mở đơn thiết kế của khách**: ghép lớp khắc (xanh lá) vào file cắt của mẫu, người thiết kế kiểm tra, rồi xuất .ai cho RDWorks.

Những thay đổi cần làm trong Studio:

- Mẫu sản phẩm phải có kích thước thật theo mm và đường viền cắt, thay vì chỉ có ảnh.
- Font trên Studio phải là file font thật để chuyển thành đường cong giống hệt khi khắc.
- Ảnh khách tải lên cần qua bước trace hoặc xử lý ảnh điểm trước khi vào file khắc.
- Thêm luồng lưu đơn thiết kế (Firestore) bên cạnh việc xuất ảnh gửi Zalo/Messenger.

## Demo cho khách tự chỉnh trên Studio

Người thiết kế làm demo trên DS File; khách vào Studio bằng số điện thoại và mã đơn để tự thêm hình, thêm chữ, đổi vị trí, rồi xác nhận. Ảnh demo hiện gửi khách gồm hình sản phẩm tô xám, viền và lỗ khâu, chữ khắc, logo Davis, tên màu da và câu lưu ý về việc xác nhận demo; DS File tự tạo ảnh này từ file thiết kế.

1. Người thiết kế bấm “Tạo demo”: app sinh ảnh demo và mã đơn.
2. Khách nhập số điện thoại và mã đơn trên Studio, sửa lớp khắc.
3. Khách bấm “Xác nhận demo”: app lưu thời điểm và nội dung đã xác nhận, sau đó khóa.
4. Xưởng nhận thông báo, kiểm tra, xuất .ai đi cắt.

- Khách chỉ sửa được lớp khắc; đường cắt, lỗ khâu, logo Davis bị khóa. Người thiết kế chọn thêm chi tiết nào được sửa.
- Chữ hoặc ảnh lấn ra ngoài đường khâu: chỉ cảnh báo, không chặn.
- Mã đơn ngẫu nhiên, khó đoán (có thể dùng mã đơn Haravan + số điện thoại); giới hạn số lần nhập sai.
- Lưu lịch sử các lần khách sửa.
- Demo phải lưu trên Firebase vì khách truy cập qua internet; file làm việc nội bộ có thể vẫn ở NAS.

## Kho mẫu bao da điện thoại (làm sau)

Chỉ áp dụng cho bao da điện thoại; sản phẩm khác thiết kế nhanh nên không cần kho mẫu. Không gấp, làm sau các phần chính.

- Mỗi mẫu dựng một lần kèm quy luật: kích thước da theo máy cộng phần dư, bo góc, khấc, đường khâu cách viền, thông số lỗ (lưu trong từng mẫu, do người thiết kế đặt).
- Thư viện máy: mỗi máy lưu kích thước, bo góc, hình cụm camera vẽ chuẩn một lần; nhập tên máy hoặc kích thước, chọn mẫu, app tự vẽ file.
- Cần hỏi khi làm: các kiểu bao da làm nhiều nhất, phần dư so với máy và có đổi theo độ dày da không, nguồn số liệu máy (bản vẽ hãng hay đo tay).

## Lộ trình và việc tiếp theo

Việc viết code làm trong mục Code của Claude, nối thẳng vào repo `Jinzo-Davis/davis-studio`, vì cần chạy thử, sửa nhiều file và đẩy lên GitHub/Vercel.

1. **Đã xong 24/12: cắt thử thành công, chốt xuất file AI8**.
2. **Đọc repo Davis Studio**: nắm framework, thư viện canvas, cấu trúc dữ liệu mẫu; chốt cách tổ chức thư viện lõi dùng chung.
3. **Phác giao diện DS File** để anh Jinzo duyệt trước khi viết.
4. **DS File giai đoạn 1**: vẽ, kích thước mm, ghép/cắt hình, đường song song, rải lỗ, bảng màu, mở/lưu SVG, nhập .cdr/SVG/DXF, xuất .ai/.dxf.
5. **Giai đoạn 2**: chữ thành đường cong, trace ảnh, xử lý ảnh điểm, thư viện mẫu, đăng mẫu sang Studio.
6. **Nối Studio và luồng demo cho khách tự chỉnh**: Studio lưu thiết kế vector theo mm; DS File mở đơn và ghép lớp khắc.
7. **Chuyển kho mẫu .cdr cũ trên NAS** sang SVG.

Sau cùng, khi có thời gian: kho mẫu bao da điện thoại.

Câu hỏi còn mở:

- DS File chạy chung Vercel với Studio (cần internet, có đăng nhập) hay cài trên NAS qua Web Station (chỉ dùng trong mạng nội bộ)?
- File làm việc nội bộ lưu NAS hay Firebase? (Demo và mẫu gửi sang Studio bắt buộc ở Firebase.)
- Ai trong xưởng được quyền đăng mẫu sang Studio?
- Có cần file AI8 mở được liền mạch cả trong CorelDraw không? (Hiện chỉ cần RDWorks.)
