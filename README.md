# Privacy Clip PWA

## Mở dự án
1. Giải nén `Privacy-Clip-PWA.zip`.
2. Mở VS Code → **File → Open Folder** → chọn thư mục `Privacy-Clip-PWA`.
3. Chạy bằng máy chủ local, ví dụ extension **Live Server** trong VS Code.
4. Mở URL `http://localhost:...` mà Live Server cung cấp.

Không mở trực tiếp `index.html` bằng `file://`. Service Worker và cài đặt PWA cần HTTPS hoặc localhost.

## Các tệp
- `index.html`: ứng dụng Privacy Clip gốc, giữ nguyên từ tệp được cung cấp.
- `manifest.json`: thông tin cài đặt PWA.
- `sw.js`: Service Worker, lưu app shell và tài nguyên GET đã tải; không lưu request API/đăng nhập.
- `icon.svg`, `icon-192.png`, `icon-512.png`: biểu tượng ứng dụng.

## Cài đặt
- Chrome/Edge trên máy tính: mở ứng dụng qua localhost hoặc HTTPS, chọn biểu tượng Install trên thanh địa chỉ (nếu trình duyệt hiển thị).
- Android: mở bằng Chrome → menu → **Install app** hoặc **Add to Home screen**.
- iPhone/iPad: mở bằng Safari → Share → **Add to Home Screen**.

## Lưu ý offline
Lần đầu cần Internet để tải các thư viện CDN, font và mô hình được tải theo nhu cầu. Service Worker chỉ lưu các tài nguyên GET sau khi tải thành công. Các tính năng cần API, tài khoản, AI trực tuyến hoặc tài nguyên chưa từng tải sẽ không hoạt động đầy đủ khi offline.
