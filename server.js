require("dotenv").config();
const path = require("path");
const express = require("express");
const mongoose = require("mongoose");
const bcrypt = require("bcryptjs");
const jwt = require("jsonwebtoken");
const { rateLimit } = require("express-rate-limit");
const User = require("./models/User");
const Progress = require("./models/Progress");

const { MONGODB_URI, JWT_SECRET, PORT = 3000 } = process.env;
if (!MONGODB_URI || MONGODB_URI.includes("<db_password>")) {
  console.error("Thiếu MONGODB_URI trong .env, hoặc chưa thay <db_password> bằng mật khẩu thật.");
  process.exit(1);
}
if (!JWT_SECRET || JWT_SECRET.length < 32) {
  console.error("Thiếu JWT_SECRET (ít nhất 32 ký tự) trong .env.");
  process.exit(1);
}

const app = express();
app.use(express.json({ limit: "1mb" }));
app.use(express.static(path.join(__dirname, "public")));

const EMAIL = /^[^\s@]+@[^\s@]+\.[^\s@]+$/;
const DAY = /^\d{4}-\d{2}-\d{2}$/;
const sign = (u) => jwt.sign({ sub: String(u._id) }, JWT_SECRET, { expiresIn: "30d" });

function auth(req, res, next) {
  const h = req.headers.authorization || "";
  const token = h.startsWith("Bearer ") ? h.slice(7) : null;
  if (!token) return res.status(401).json({ error: "Bạn cần đăng nhập." });
  try {
    req.userId = jwt.verify(token, JWT_SECRET).sub;
    next();
  } catch {
    res.status(401).json({ error: "Phiên đăng nhập đã hết hạn." });
  }
}

// Chỉ giữ lại đúng các trường trang dùng, đúng kiểu dữ liệu.
function cleanDays(input) {
  const out = {};
  if (!input || typeof input !== "object") return out;
  const keys = Object.keys(input).filter((k) => DAY.test(k)).slice(-1000);
  for (const k of keys) {
    const d = input[k] || {};
    const w = {}, a = {}, t = {};
    for (const [i, v] of Object.entries(d.w || {})) if (/^\d{1,3}$/.test(i) && (v === "k" || v === "r")) w[i] = v;
    for (const [i, v] of Object.entries(d.a || {})) if (/^\d{1,3}$/.test(i) && Number.isInteger(v) && v >= 0 && v <= 3) a[i] = v;
    for (const n of ["listen", "read"]) if (typeof (d.t || {})[n] === "boolean") t[n] = d.t[n];
    out[k] = { w, a, t, wd: d.wd === true, qd: d.qd === true };
  }
  return out;
}

const authLimit = rateLimit({ windowMs: 15 * 60 * 1000, limit: 30, standardHeaders: true, legacyHeaders: false,
  message: { error: "Thử quá nhiều lần, vui lòng đợi 15 phút." } });

app.post("/api/auth/register", authLimit, async (req, res) => {
  const { name, email, password, goal } = req.body || {};
  if (!name || typeof name !== "string" || !name.trim()) return res.status(400).json({ error: "Bạn nhập họ tên nhé." });
  if (typeof email !== "string" || !EMAIL.test(email)) return res.status(400).json({ error: "Email chưa đúng định dạng." });
  if (typeof password !== "string" || password.length < 6 || password.length > 200)
    return res.status(400).json({ error: "Mật khẩu cần ít nhất 6 ký tự." });
  const g = goal === "" || goal == null ? undefined : Number(goal);
  if (g !== undefined && !(g >= 10 && g <= 990)) return res.status(400).json({ error: "Điểm TOEIC từ 10 đến 990." });
  if (await User.exists({ email: email.toLowerCase().trim() })) return res.status(409).json({ error: "Email này đã được đăng ký." });
  const user = await User.create({ name: name.trim(), email, passwordHash: await bcrypt.hash(password, 10), goal: g });
  await Progress.create({ user: user._id, days: {} });
  res.status(201).json({ token: sign(user), user: user.toPublic() });
});

app.post("/api/auth/login", authLimit, async (req, res) => {
  const { email, password } = req.body || {};
  if (typeof email !== "string" || typeof password !== "string") return res.status(400).json({ error: "Thiếu email hoặc mật khẩu." });
  const user = await User.findOne({ email: email.toLowerCase().trim() });
  if (!user || !(await bcrypt.compare(password, user.passwordHash)))
    return res.status(401).json({ error: "Email hoặc mật khẩu không đúng." });
  res.json({ token: sign(user), user: user.toPublic() });
});

app.get("/api/me", auth, async (req, res) => {
  const user = await User.findById(req.userId);
  if (!user) return res.status(401).json({ error: "Tài khoản không còn tồn tại." });
  res.json({ user: user.toPublic() });
});

app.get("/api/progress", auth, async (req, res) => {
  const p = await Progress.findOne({ user: req.userId });
  res.json({ days: p ? p.days : {} });
});

app.put("/api/progress", auth, async (req, res) => {
  const days = cleanDays(req.body && req.body.days);
  await Progress.updateOne({ user: req.userId }, { $set: { days } }, { upsert: true });
  res.json({ ok: true });
});

app.use("/api", (req, res) => res.status(404).json({ error: "Không tìm thấy." }));
app.use((err, req, res, next) => {
  console.error(err);
  res.status(500).json({ error: "Lỗi máy chủ, vui lòng thử lại." });
});

mongoose
  .connect(MONGODB_URI, { dbName: "toeic" })
  .then(() => app.listen(PORT, () => console.log(`Đang chạy: http://localhost:${PORT}`)))
  .catch((e) => {
    console.error("Không kết nối được MongoDB:", e.message);
    process.exit(1);
  });
