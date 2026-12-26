# Thử: dán ảnh vào bản vẽ để đo và vẽ theo

Muốn ảnh đi theo file sang máy khác thì cần dán quy tắc mới một lần: chép hết file [firebase/firestore.rules](../firebase/firestore.rules), vào [Firebase](https://console.firebase.google.com/project/davis-studio/firestore/rules), xóa nội dung cũ, dán vào, bấm **Publish**. Chưa dán thì nét vẽ vẫn lưu như thường, app báo riêng phần ảnh chưa lưu theo được.

1. Chép một ảnh, vào bản vẽ bấm **Ctrl+V** (máy Mac **⌘+V**), hoặc kéo thả file ảnh vào. Ảnh nằm trên bản vẽ, app không tự tách nét.
2. Cắt ảnh, một trong ba cách. Cắt nhầm thì bấm **Bỏ cắt, lấy lại cả ảnh**.
   - Như Corel: vẽ một hình đè lên ảnh, giữ **Shift** chọn cả hình và ảnh, bấm **Giao nhau**. App tạo thêm một ảnh đã cắt; ảnh gốc và hình vẫn còn. Bấm **Cắt trừ** thì khoét ảnh, hình vẫn còn.
   - Bấm **Cắt ảnh theo hình này** ở cột bên phải: cắt thẳng ảnh gốc, không tạo thêm ảnh, hình vẫn còn.
   - Bấm **Cắt ảnh** rồi kéo một khung quanh phần muốn giữ.
3. Nhập **Rộng**, **Cao** theo mm, bấm Enter. Ổ khóa giữa hai ô: đóng thì cạnh kia tự theo, mở thì nhập riêng từng cạnh. Lúc đầu ổ khóa mở, app nhớ lựa chọn này. Rồi vẽ đè lên như thường. Ảnh scan có ghi độ phân giải thì app tự đặt đúng cỡ. Khóa, làm mờ, đặt cỡ theo một đoạn đã biết nằm trong **Thêm lựa chọn**.
   - Ảnh là một đối tượng như hình vẽ: quét chọn chung với hình rồi nhập kích thước, căn **C**, **E**, **L**, **R**, **T**, **B** (cái chọn sau cùng làm mốc), giãn đều, nhóm, xoay, lật, nhân bản, chép, khóa, ẩn.
   - Kéo góc khi vùng chọn có ảnh thì luôn giữ tỉ lệ; kéo nút giữa cạnh thì kéo riêng một cạnh.
4. Bấm **Lưu**, **Lưu vào đơn demo**, đóng tab, mở lại đơn: ảnh vẫn còn.
5. Bấm **Xuất cho RDWorks** và **Ảnh gửi khách**: không được thấy ảnh.
6. Chọn ảnh, bấm **Chuyển thành nét khắc**, rồi **Đưa vào bản vẽ**: nét nằm đúng chỗ và đúng cỡ của ảnh.

## Xếp lớp ảnh và hình
1. Ảnh và hình nằm chung một thứ tự lớp như Corel. Ảnh vừa dán nằm trên cùng, hình vẽ sau đó nằm trên ảnh.
2. Chọn ảnh hoặc hình, bấm **Xếp lớp**: Trên cùng, Lên 1, Xuống 1, Dưới cùng.
3. Hình phải nằm trên ảnh thì mới Giao nhau, Cắt trừ với ảnh được. Ảnh đang nằm trên thì app nhắc đổi lớp.
4. Giữ Alt rồi bấm để chọn đối tượng nằm khuất bên dưới.

## Ảnh đi theo file
1. Lưu bản vẽ có ảnh vào Kho thiết kế hoặc vào đơn, rồi mở ở máy khác: ảnh nằm đúng chỗ, đúng cỡ.
2. Chỉ dời ảnh rồi bấm **Lưu**: app lưu riêng phần ảnh, bản trước của file không bị thay.
3. Hai người cùng thêm ảnh vào một file: ai lưu sau cũng giữ ảnh của người kia.

- Ai mở được file hoặc đơn thì mới thấy ảnh của nó. Khách và thợ cắt không thấy.
- Ảnh trên máy chủ được thu nhẹ, dưới 900 KB mỗi ảnh. Máy đã dán ảnh vẫn giữ bản nét hơn.
- Lấy lại **Bản trước** thì nét vẽ về bản cũ, ảnh giữ như hiện tại.
- Bản vẽ chưa lưu vào kho, đơn hay mẫu demo, hoặc lưu ra file trên máy, thì ảnh chỉ nằm trong máy đó.
- Xóa hẳn đơn, file hoặc mẫu thì ảnh trên máy chủ mất theo.

Ảnh scan phẳng đo chính xác hơn. Ảnh chụp nghiêng hoặc méo ở mép thì số đo sai theo.
