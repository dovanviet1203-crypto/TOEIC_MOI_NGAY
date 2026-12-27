# TOEIC mỗi ngày

Web học TOEIC mỗi ngày. Khách xem trang chủ, chơi tìm mèo và làm thử 5 câu; đăng nhập rồi mới vào giao diện lớp học. Tài khoản (học viên hoặc giáo viên) và tiến độ học được lưu trên MongoDB.

- **Lớp TOEIC của hệ thống:** học viên bấm tham gia, làm test thử hoặc chọn mục tiêu (mất gốc, 450 đến 900). Các mục học của mức đã chọn hiện ở thanh bên, cùng lộ trình, từ cần ôn, sổ lỗi sai và dịch.
- **Lớp của giáo viên và lớp tự học:** tạo chủ đề, thêm mục, chọn chức năng (bài giảng, thẻ lật, câu hỏi, test nhanh, tài liệu) rồi thêm nội dung.
- **Nền sáng và tối:** mặc định là sáng, lựa chọn được nhớ trên trình duyệt.

Lớp học, bài giao, điểm, mục tiêu và sổ lỗi sai được lưu trên MongoDB nên dùng được trên nhiều máy. Test nhanh do máy chủ chấm, học viên không nhận được đáp án trước khi nộp.

**Quản trị viên** xem số liệu chung, tìm người dùng, đổi vai trò, khóa tài khoản, đặt lại mật khẩu, xem và xóa lớp của giáo viên. Tài khoản này không đăng ký được trên web, chỉ tạo bằng lệnh:

```bash
npm run tao-admin -- email@cua-ban.com "Tên hiển thị"
```

Mật khẩu được ghi vào `tai-khoan-thu.md` (không đẩy lên GitHub). Chạy lại lệnh với cùng email để đặt lại mật khẩu.

**Chưa có:** tự lấy lại mật khẩu qua email, quản lý câu hỏi hệ thống, tải tệp PDF/Word, dịch cả câu. Các mức điểm đang dùng chung một bộ nội dung mẫu.

## Công nghệ

- Giao diện: HTML/CSS/JS thuần trong `public/`: `index.html` (khung), `style.css`, `app.js` (màn hình và xử lý), `data.js` (từ vựng, câu hỏi), `practice.js` (nội dung mẫu cho nghe, đọc, ngữ pháp, thi thử)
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
4. Chạy:
   ```bash
   npm run dev
   ```
5. Mở http://localhost:3000

Trên MongoDB Atlas, nhớ thêm IP máy bạn trong **Network Access**.

## API

| Phương thức | Đường dẫn | Mô tả |
| --- | --- | --- |
| POST | `/api/auth/register` | Đăng ký `{ name, email, password, role?, goal? }`, `role` là `student` (mặc định) hoặc `teacher` |
| POST | `/api/auth/login` | Đăng nhập `{ email, password }` |
| GET | `/api/me` | Thông tin tài khoản (cần token) |
| GET | `/api/progress` | Lấy tiến độ học và lớp TOEIC `{ days, space }` (cần token) |
| PUT | `/api/progress` | Lưu tiến độ `{ days }` (cần token) |
| PUT | `/api/me/password` | Đổi mật khẩu `{ old, password }`, các phiên khác hết hiệu lực |
| PUT | `/api/space` | Lưu lớp TOEIC của học viên: mục tiêu, kế hoạch, sổ lỗi sai `{ space }` |
| GET | `/api/classes` | Các lớp của tôi. Học viên chỉ thấy điểm của mình |
| POST | `/api/classes` | Tạo lớp `{ name, goal?, self? }`, `self` là lớp tự học |
| POST | `/api/classes/join` | Vào lớp bằng mã `{ code }` |
| PUT | `/api/classes/:id` | Chủ lớp lưu `{ name, goal, topics, tasks, rev }`, `rev` cũ thì trả 409 |
| DELETE | `/api/classes/:id` | Chủ lớp xóa lớp |
| POST | `/api/classes/:id/posts` | Chủ lớp đăng thông báo `{ text }` |
| DELETE | `/api/classes/:id/members/:user` | Chủ lớp xóa học viên |
| POST | `/api/classes/:id/scores` | Học viên nộp bài, máy chủ chấm `{ item, picks, qs }` |
| GET | `/api/admin/stats` | Số liệu chung (các đường dẫn `/api/admin` chỉ dành cho quản trị viên) |
| GET | `/api/admin/users`, `/api/admin/users/:id` | Tìm và xem người dùng `?q=&role=&page=` |
| PATCH | `/api/admin/users/:id` | Đổi vai trò, khóa hoặc mở khóa `{ role, locked }` |
| POST | `/api/admin/users/:id/password` | Đặt lại mật khẩu, trả về mật khẩu tạm một lần |
| GET, DELETE | `/api/admin/classes`, `/api/admin/classes/:id` | Xem và xóa lớp của giáo viên |

Dữ liệu nằm trong database `toeic`, gồm 3 collection: `users`, `progresses` và `classes`. Đặt `DB_NAME` trong `.env` nếu muốn dùng database khác, ví dụ khi chạy thử.
