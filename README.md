# TOEIC mỗi ngày

Web tự học TOEIC mỗi ngày: 8 từ vựng dạng thẻ lật có phát âm, 5 câu Part 5 có giải thích tiếng Việt, chuỗi ngày học, lịch 4 tuần và danh sách việc cần làm. Có tài khoản (đăng ký / đăng nhập) và tiến độ được lưu trên MongoDB, nên học trên máy nào cũng giữ được.

## Công nghệ

- Giao diện: HTML/CSS/JS thuần, trong `public/index.html`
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
| POST | `/api/auth/register` | Đăng ký `{ name, email, password, goal? }` |
| POST | `/api/auth/login` | Đăng nhập `{ email, password }` |
| GET | `/api/me` | Thông tin tài khoản (cần token) |
| GET | `/api/progress` | Lấy tiến độ học (cần token) |
| PUT | `/api/progress` | Lưu tiến độ `{ days }` (cần token) |

Dữ liệu nằm trong database `toeic`, gồm 2 collection: `users` và `progresses`.
