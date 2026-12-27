# TOEIC mỗi ngày

Web học TOEIC mỗi ngày. Khách xem trang chủ, chơi tìm mèo và làm thử 5 câu; đăng nhập rồi mới vào giao diện lớp học. Tài khoản (học viên hoặc giáo viên) và tiến độ học được lưu trên MongoDB.

- **Lớp TOEIC của hệ thống:** học viên bấm tham gia, làm test thử hoặc chọn mục tiêu (mất gốc, 450 đến 900). Có nghe từ đơn, tìm vị trí, ngữ pháp nền, từ vựng mỗi ngày, Part 1 đến Part 7, chép chính tả, phòng thi có đồng hồ, xem lại bài thi, lộ trình theo ngày thi, từ cần ôn theo lịch giãn cách, sổ lỗi sai và dịch nhanh.
- **Lớp của giáo viên và lớp tự học:** tạo chủ đề, thêm bài giảng, thẻ lật, câu hỏi, test nhanh, bài thi, tài liệu (tải tệp lên). Giao bài có hạn nộp, bảng điểm, nhận xét, xuất Excel, nhân bản và kết thúc lớp.
- **Nhập từ Word và Excel:** bài giảng nhập từ tệp `.docx` (giữ tiêu đề, chữ đậm, bảng, hình và tự tách câu hỏi). Câu hỏi, từ vựng, thẻ lật nhập từ `.xlsx`. Hộp nhập nào cũng có nút tải tệp mẫu.
- **Test và bài thi:** test nhanh gắn với một bài giảng, tạo được từ câu hỏi và thẻ có sẵn trong bài. Bài thi có phiếu riêng: chia phần, đoạn văn, giờ mở và đóng, số lần, điểm đạt. Học viên chỉ nhận đề khi bấm vào thi, máy chủ giữ giờ.
- **Linh vật mèo 3D:** đi lại trên trang, nhìn theo chuột, kéo thả, vuốt ve, cho ăn. Học bài, giữ chuỗi ngày và trả lời đúng liên tiếp thì nhận cá để đổi màu, mua đồ và khung cảnh. Tắt được ở trang Mèo của bạn, tự ẩn khi đang thi.
- **Nền sáng và tối:** mặc định là sáng, lựa chọn được nhớ trên trình duyệt.

Lớp học, bài giao, điểm, mục tiêu và sổ lỗi sai được lưu trên MongoDB nên dùng được trên nhiều máy. Test nhanh do máy chủ chấm, học viên không nhận được đáp án trước khi nộp.

**Quản trị viên** xem số liệu 7 ngày, quản lý người dùng, duyệt giáo viên, xử lý báo cáo, tạm khóa hoặc xóa lớp, sửa phần Mất gốc (bài ngữ pháp, từ có hình, âm gần giống, từ gõ lại, vị trí), soạn kho câu hỏi và từ vựng (nhập được từ Excel), kho âm thanh và hình, đề thi, cài đặt chung và nhật ký. Tài khoản này không đăng ký được trên web, chỉ tạo bằng lệnh:

```bash
npm run tao-admin -- email@cua-ban.com "Tên hiển thị"
```

Mật khẩu được ghi vào `tai-khoan-thu.md` (không đẩy lên GitHub). Chạy lại lệnh với cùng email để đặt lại mật khẩu.

**Cần biết:**

- Quên mật khẩu và nhắc học qua email chỉ chạy khi đã đặt `SMTP_URL` và `MAIL_FROM`.
- Dịch cả câu gửi đoạn chữ người dùng gõ tới dịch vụ MyMemory. Đặt `DICH=tat` để tắt, khi đó chỉ tra được từ có trong kho.
- Phần nghe do trình duyệt đọc bằng giọng máy, trừ khi quản trị viên gắn tệp âm thanh.
- Kho có sẵn một test thử 50 câu và một mini test 100 câu. Đề đầy đủ 200 câu cần soạn thêm câu.

## Công nghệ

- Giao diện: HTML/CSS/JS thuần trong `public/`: `app.js` (phần chung, trang chủ, đăng nhập), `toeic.js` (lớp TOEIC), `lop.js` và `bai-thi.js` (lớp giáo viên và tự học), `quantri.js` và `quantri-goc.js` (quản trị), `meo.js` và `linhvat.js` (mèo 3D và cửa hàng), `cuon.js` (cảnh cuộn leo bậc ở trang chủ), `cham.js`, `thuong.js` (chấm bài, phần thưởng, dùng chung với máy chủ)
- Mèo 3D dùng three.js, đã gói sẵn ở `public/vendor/three.js`. Gói lại bằng `npm run goi-3d`
- Đọc Word bằng mammoth, đọc Excel bằng jszip. Tạo lại tệp mẫu bằng `npm run tao-mau`
- Nội dung ban đầu: `data/`, tự nạp vào database trong lần chạy đầu
- Máy chủ: Node.js + Express 5
- Cơ sở dữ liệu: MongoDB (Atlas) qua Mongoose
- Đăng nhập: mật khẩu băm bằng bcrypt, token JWT (hạn 30 ngày), giới hạn số lần thử đăng nhập

## Chạy trên máy

1. Cài Node.js 18 trở lên.
2. Cài thư viện:
   ```bash
   npm install
   ```
3. Chép `.env.example` thành `.env`, rồi điền:
   - `MONGODB_URI`: chuỗi kết nối MongoDB Atlas (đã thay `<db_password>` bằng mật khẩu thật)
   - `JWT_SECRET`: chuỗi ngẫu nhiên dài, tạo bằng
     `node -e "console.log(require('crypto').randomBytes(48).toString('hex'))"`
   - Không bắt buộc: `SMTP_URL`, `MAIL_FROM`, `APP_URL`, `DICH`, `DB_NAME`, `TZ` (xem chú thích trong `.env.example`)
4. Chạy:
   ```bash
   npm run dev
   ```
5. Mở http://localhost:3000

Trên MongoDB Atlas, nhớ thêm IP máy bạn trong **Network Access**.

## API

Trừ đăng ký, đăng nhập, quên mật khẩu và `/api/config`, mọi đường dẫn đều cần token.

| Nhóm | Mã nguồn | Nội dung |
| --- | --- | --- |
| `/api/auth/*`, `/api/me`, `/api/config` | `routes/tai-khoan.js` | Đăng ký, đăng nhập, quên mật khẩu, hồ sơ |
| `/api/progress`, `/api/space` | `server.js` | Tiến độ và dữ liệu lớp TOEIC của học viên |
| `/api/toeic/*` | `routes/toeic.js` | Nội dung học, đề thi, lượt thi, dịch, báo lỗi |
| `/api/classes/*` | `routes/classes.js` | Lớp, học viên, thông báo, vào thi, nộp bài, nhập Word, nhận xét |
| `/api/linh-vat/*` | `routes/linh-vat.js` | Mèo, phần thưởng, cửa hàng |
| `/api/doc-excel` | `server.js` | Đổi tệp Excel thành bảng chữ |
| `/api/files/*` | `routes/tep.js` | Tải tệp lên và xuống (lưu trong MongoDB) |
| `/api/admin/*` | `routes/admin.js` | Chỉ dành cho quản trị viên |

Máy chủ chấm test nhanh và đề thi. Học viên không nhận được đáp án trước khi nộp, nhưng đề thi có gửi lời thoại xuống trình duyệt để đọc.
