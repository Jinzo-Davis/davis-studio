# Phần đọc .cdr

`cdr.mjs` và `cdr.wasm` dịch từ các thư viện mã nguồn mở bằng `cong-cu/cdr/dich.sh` (có phiên bản và mã kiểm từng gói):

- libcdr 0.1.11, https://github.com/LibreOffice/libcdr, giấy phép MPL 2.0. Có sửa ba chỗ: `cong-cu/cdr/chu-viet.patch` (chữ VNI, TCVN3), `cong-cu/cdr/chu-nhat.patch` (góc bo của hình chữ nhật) và `cong-cu/cdr/anh.patch` (lấy ảnh chèn trong file, đúng góc xoay và lật).
- librevenge 0.0.5, https://sourceforge.net/projects/libwpd, giấy phép MPL 2.0.
- Little CMS 2.16, https://github.com/mm2/Little-CMS, giấy phép MIT.
- zlib (giấy phép zlib), Boost (Boost Software License 1.0).

Giấy phép MPL 2.0: https://www.mozilla.org/MPL/2.0/
File mẫu `loi/thu/mau-libreoffice.cdr` lấy từ bộ thử của LibreOffice (MPL 2.0).
