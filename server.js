require("dotenv").config();
const path = require("path");
const express = require("express");
const mongoose = require("mongoose");
const bcrypt = require("bcryptjs");
const jwt = require("jsonwebtoken");
const { rateLimit } = require("express-rate-limit");
const User = require("./models/User");
const Progress = require("./models/Progress");
const classes = require("./routes/classes");
const admin = require("./routes/admin");

const { MONGODB_URI, JWT_SECRET, PORT = 3000, DB_NAME = "toeic" } = process.env;
if (!MONGODB_URI || MONGODB_URI.includes("<db_password>")) {
  console.error("Thiếu MONGODB_URI trong .env, hoặc chưa thay <db_password> bằng mật khẩu thật.");
  process.exit(1);
}
if (!JWT_SECRET || JWT_SECRET.length < 32) {
  console.error("Thiếu JWT_SECRET (ít nhất 32 ký tự) trong .env.");
  process.exit(1);
}

const app = express();
app.use(express.static(path.join(__dirname, "public")));
app.use("/api/classes", auth, express.json({ limit: "4mb" }), classes);
app.use(express.json({ limit: "1mb" }));
app.use("/api/admin", auth, admin);

const EMAIL = /^[^\s@]+@[^\s@]+\.[^\s@]+$/;
const DAY = /^\d{4}-\d{2}-\d{2}$/;
const sign = (u) => jwt.sign({ sub: String(u._id), v: u.ver || 0 }, JWT_SECRET, { expiresIn: "30d" });

async function auth(req, res, next) {
  const h = req.headers.authorization || "";
  const token = h.startsWith("Bearer ") ? h.slice(7) : null;
  if (!token) return res.status(401).json({ error: "Bạn cần đăng nhập." });
  let t;
  try { t = jwt.verify(token, JWT_SECRET); } catch { return res.status(401).json({ error: "Phiên đăng nhập đã hết hạn." }); }
  const u = await User.findById(t.sub);
  if (!u) return res.status(401).json({ error: "Tài khoản không còn tồn tại." });
  if (u.locked) return res.status(401).json({ error: "Tài khoản đã bị khóa." });
  if ((u.ver || 0) !== (t.v || 0)) return res.status(401).json({ error: "Phiên đăng nhập đã hết hạn." });
  req.user = u;
  req.userId = String(u._id);
  next();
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

// Lớp TOEIC của học viên: đã vào lớp chưa, mục tiêu, kế hoạch, từ đã tra, sổ lỗi sai.
const LEVELS = ["mat-goc", "450", "600", "700", "800", "900"];
const text = (v, max) => (typeof v === "string" ? v.slice(0, max) : "");
function cleanSpace(x) {
  const arr = (v, max) => (Array.isArray(v) ? v.slice(0, max) : []), p = x.plan, count = (v) => (Number.isInteger(v) && v >= 0 && v < 1e6 ? v : 0);
  const err = arr(x.err, 100).filter((e) => e && e.q && Array.isArray(e.q.opts) && Number.isInteger(e.q.ans)).map(({ q, part, n, ok }) => {
    const o = { q: text(q.q, 1000), opts: q.opts.slice(0, 4).map((t) => text(t, 500)), ans: q.ans, ex: text(q.ex, 1000) };
    for (const k of ["doc", "word", "kind"]) if (typeof q[k] === "string") o[k] = q[k].slice(0, 5000);
    for (const k of ["hide", "pics", "script"]) if (q[k] === true) o[k] = true;
    if (Number.isInteger(q.blank)) o.blank = q.blank;
    if (Array.isArray(q.say)) o.say = q.say.slice(0, 30).filter(Array.isArray).map((l) => [text(l[0], 40), text(l[1], 1000)]);
    return { q: o, part: text(part, 60), n: count(n), ok: count(ok) };
  });
  return { toeic: x.toeic === true, lv: LEVELS.filter((k) => arr(x.lv, 10).includes(k)), plan: p && typeof p === "object" ? { date: DAY.test(p.date) ? p.date : "", min: [15, 30, 45, 60].includes(p.min) ? p.min : 30 } : null, tr: arr(x.tr, 50).map((t) => text(t, 500)).filter(Boolean), err };
}

const authLimit = rateLimit({ windowMs: 15 * 60 * 1000, limit: 30, standardHeaders: true, legacyHeaders: false,
  message: { error: "Thử quá nhiều lần, vui lòng đợi 15 phút." } });

app.post("/api/auth/register", authLimit, async (req, res) => {
  const { name, email, password, goal, role = "student" } = req.body || {};
  if (!name || typeof name !== "string" || !name.trim()) return res.status(400).json({ error: "Bạn nhập họ tên nhé." });
  if (typeof email !== "string" || !EMAIL.test(email)) return res.status(400).json({ error: "Email chưa đúng định dạng." });
  if (typeof password !== "string" || password.length < 6 || password.length > 200)
    return res.status(400).json({ error: "Mật khẩu cần ít nhất 6 ký tự." });
  if (role !== "student" && role !== "teacher") return res.status(400).json({ error: "Vai trò không hợp lệ." });
  const g = goal === "" || goal == null ? undefined : Number(goal);
  if (g !== undefined && !(g >= 10 && g <= 990)) return res.status(400).json({ error: "Điểm TOEIC từ 10 đến 990." });
  if (await User.exists({ email: email.toLowerCase().trim() })) return res.status(409).json({ error: "Email này đã được đăng ký." });
  const user = await User.create({ name: name.trim(), email, passwordHash: await bcrypt.hash(password, 10), goal: g, role });
  await Progress.create({ user: user._id, days: {} });
  res.status(201).json({ token: sign(user), user: user.toPublic() });
});

app.post("/api/auth/login", authLimit, async (req, res) => {
  const { email, password } = req.body || {};
  if (typeof email !== "string" || typeof password !== "string") return res.status(400).json({ error: "Thiếu email hoặc mật khẩu." });
  const user = await User.findOne({ email: email.toLowerCase().trim() });
  if (!user || !(await bcrypt.compare(password, user.passwordHash)))
    return res.status(401).json({ error: "Email hoặc mật khẩu không đúng." });
  if (user.locked) return res.status(403).json({ error: "Tài khoản đã bị khóa. Bạn liên hệ quản trị viên nhé." });
  res.json({ token: sign(user), user: user.toPublic() });
});

app.put("/api/me/password", authLimit, auth, async (req, res) => {
  const { old, password } = req.body || {};
  if (typeof old !== "string" || !(await bcrypt.compare(old, req.user.passwordHash))) return res.status(400).json({ error: "Mật khẩu hiện tại không đúng." });
  if (typeof password !== "string" || password.length < 6 || password.length > 200) return res.status(400).json({ error: "Mật khẩu cần ít nhất 6 ký tự." });
  const user = await User.findOneAndUpdate({ _id: req.user._id, passwordHash: req.user.passwordHash }, { $set: { passwordHash: await bcrypt.hash(password, 10) }, $inc: { ver: 1 } }, { returnDocument: "after" });
  if (!user) return res.status(409).json({ error: "Mật khẩu vừa được đổi ở nơi khác. Bạn đăng nhập lại nhé." });
  res.json({ token: sign(user) });
});

app.get("/api/me", auth, (req, res) => res.json({ user: req.user.toPublic() }));

app.get("/api/progress", auth, async (req, res) => {
  const p = await Progress.findOne({ user: req.userId });
  res.json({ days: p ? p.days : {}, space: (p && p.space) || null });
});

app.put("/api/progress", auth, async (req, res) => {
  const days = cleanDays(req.body && req.body.days);
  await Progress.updateOne({ user: req.userId }, { $set: { days } }, { upsert: true });
  res.json({ ok: true });
});

app.put("/api/space", auth, async (req, res) => {
  if (!req.body || typeof req.body.space !== "object" || !req.body.space) return res.status(400).json({ error: "Dữ liệu không hợp lệ." });
  await Progress.updateOne({ user: req.userId }, { $set: { space: cleanSpace(req.body.space) } }, { upsert: true });
  res.json({ ok: true });
});

app.use("/api", (req, res) => res.status(404).json({ error: "Không tìm thấy." }));
app.use((err, req, res, next) => {
  if (err.type === "entity.too.large") return res.status(413).json({ error: "Nội dung quá lớn, bạn chia bớt sang lớp khác nhé." });
  if (err.status >= 400 && err.status < 500) return res.status(err.status).json({ error: err.expose && !err.type ? err.message : "Yêu cầu không hợp lệ." });
  console.error(err);
  res.status(500).json({ error: "Lỗi máy chủ, vui lòng thử lại." });
});

mongoose
  .connect(MONGODB_URI, { dbName: DB_NAME })
  .then(() => app.listen(PORT, () => console.log(`Đang chạy: http://localhost:${PORT}`)))
  .catch((e) => {
    console.error("Không kết nối được MongoDB:", e.message);
    process.exit(1);
  });
