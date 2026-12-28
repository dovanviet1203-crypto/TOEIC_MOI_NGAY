require("dotenv").config();
process.env.TZ = process.env.TZ || "Asia/Ho_Chi_Minh"; // giờ nhắc học và "hôm nay" tính theo giờ Việt Nam
const path = require("path");
const express = require("express");
const mongoose = require("mongoose");
const jwt = require("jsonwebtoken");
const { rateLimit } = require("express-rate-limit");
const User = require("./models/User");
const Progress = require("./models/Progress");
const { Day } = require("./models");
const classes = require("./routes/classes");
const admin = require("./routes/admin");
const toeic = require("./routes/toeic");
const files = require("./routes/tep");
const linhVat = require("./routes/linh-vat");
const doc = require("./lib/doc");
const taiKhoan = require("./routes/tai-khoan");
const nap = require("./lib/nap");

const { MONGODB_URI, JWT_SECRET, PORT = 3000, DB_NAME = "toeic" } = process.env;
if (!MONGODB_URI || MONGODB_URI.includes("<db_password>")) {
  console.error("Thiếu MONGODB_URI trong .env, hoặc chưa thay <db_password> bằng mật khẩu thật.");
  process.exit(1);
}
if (!JWT_SECRET || JWT_SECRET.length < 32) {
  console.error("Thiếu JWT_SECRET (ít nhất 32 ký tự) trong .env.");
  process.exit(1);
}

const authLimit = rateLimit({ windowMs: 15 * 60 * 1000, limit: 30, standardHeaders: true, legacyHeaders: false, message: { error: "Thử quá nhiều lần, vui lòng đợi 15 phút." } });
const sign = (u) => jwt.sign({ sub: String(u._id), v: u.ver || 0 }, JWT_SECRET, { expiresIn: "30d" });
const two = (n) => String(n).padStart(2, "0"), ngay = (d) => `${d.getFullYear()}-${two(d.getMonth() + 1)}-${two(d.getDate())}`;

const app = express();
app.locals.ngay = ngay;
app.use(express.static(path.join(__dirname, "public")));
app.use("/api/files", auth, files); // nhận nguyên tệp nên phải đứng trước phần đọc JSON
app.use("/api/classes", auth, express.json({ limit: "4mb" }), classes);
app.use(express.json({ limit: "1mb" }));
app.use("/api", taiKhoan.router({ auth, sign, authLimit }));
app.use("/api/toeic", auth, toeic);
app.use("/api/admin", auth, admin);
app.use("/api/linh-vat", auth, linhVat);
// Đổi tệp Excel thành các dòng chữ, dùng cho mọi chỗ nhập từ Excel
const docLimit = rateLimit({ windowMs: 15 * 60 * 1000, limit: 60, keyGenerator: (req) => req.userId, standardHeaders: true, legacyHeaders: false, message: { error: "Bạn tải tệp nhiều quá, vui lòng đợi 15 phút." } });
app.post("/api/doc-excel", auth, docLimit, express.raw({ type: () => true, limit: "5mb" }), async (req, res) => res.json({ rows: await doc.excel(req.body) }));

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
  // Ghi nhận hôm nay có vào học, nhiều nhất 10 phút một lần
  const now = new Date();
  if (!u.lastAt || now - u.lastAt > 10 * 60 * 1000 || ngay(u.lastAt) !== ngay(now)) {
    await User.updateOne({ _id: u._id }, { $set: { lastAt: now } });
    if (u.role !== "admin") await Day.updateOne({ user: u._id, day: ngay(now) }, { $setOnInsert: { user: u._id } }, { upsert: true }).catch(() => { });
  }
  req.user = u;
  req.userId = String(u._id);
  next();
}

// Chỉ giữ lại đúng các trường trang dùng, đúng kiểu dữ liệu.
const DAY = /^\d{4}-\d{2}-\d{2}$/;
function cleanDays(input) {
  const out = {};
  if (!input || typeof input !== "object") return out;
  for (const k of Object.keys(input).filter((k) => DAY.test(k)).slice(-1000)) {
    const d = input[k] || {}, w = {}, a = {}, t = {};
    for (const [i, v] of Object.entries(d.w || {})) if (/^\d{1,5}$/.test(i) && (v === "k" || v === "r")) w[i] = v;
    for (const [i, v] of Object.entries(d.a || {})) if (/^\d{1,3}$/.test(i) && Number.isInteger(v) && v >= 0 && v <= 3) a[i] = v;
    for (const n of ["listen", "read"]) if (typeof (d.t || {})[n] === "boolean") t[n] = d.t[n];
    out[k] = { w, a, t, p5: Number.isInteger(d.p5) && d.p5 > 0 ? Math.min(d.p5, 1000) : 0, wd: d.wd === true, qd: d.qd === true, cb: Number.isInteger(d.cb) && d.cb > 0 ? Math.min(d.cb, 1000) : 0 };
  }
  return out;
}

// Lớp TOEIC của học viên: đã vào lớp chưa, mục tiêu, kế hoạch, từ cần ôn, bài ngữ pháp đã qua, đoạn đã dịch, sổ lỗi sai.
const LEVELS = ["mat-goc", "450", "600", "700", "800", "900"];
const text = (v, max) => (typeof v === "string" ? v.slice(0, max) : "");
const NOI = new Set(require("./public/truyen").NOI.map((n) => n.id)); // các nơi trên bản đồ Paw Town
function cleanSpace(x) {
  const arr = (v, max) => (Array.isArray(v) ? v.slice(0, max) : []), p = x.plan, count = (v) => (Number.isInteger(v) && v >= 0 && v < 1e6 ? v : 0);
  const err = arr(x.err, 100).filter((e) => e && e.q && Array.isArray(e.q.opts) && Number.isInteger(e.q.ans)).map(({ q, part, n, ok }) => {
    const o = { q: text(q.q, 1000), opts: q.opts.slice(0, 4).map((t) => text(t, 500)), ans: q.ans, ex: text(q.ex, 1000) };
    for (const k of ["doc", "word", "kind", "type", "pic", "au", "id"]) if (typeof q[k] === "string") o[k] = q[k].slice(0, 5000);
    for (const k of ["hide", "pics", "script"]) if (q[k] === true) o[k] = true;
    if (Number.isInteger(q.blank)) o.blank = q.blank;
    if (Array.isArray(q.say)) o.say = q.say.slice(0, 30).filter(Array.isArray).map((l) => [text(l[0], 40), text(l[1], 1000)]);
    return { q: o, part: text(part, 60), n: count(n), ok: count(ok) };
  });
  const words = arr(x.words, 1500).filter((w) => w && typeof w.w === "string" && w.w.trim() && typeof w.m === "string").map((w) => ({ w: text(w.w, 100), m: text(w.m, 300), ex: text(w.ex, 300), src: text(w.src, 60), own: w.own === true, miss: count(w.miss), box: Math.min(count(w.box), 6), due: DAY.test(w.due) ? w.due : "" }));
  const gr = {};
  for (const [k, v] of Object.entries(x.gr && typeof x.gr === "object" ? x.gr : {})) if (/^[1-9]\d?$/.test(k) && Number.isInteger(v) && v >= 0 && v <= 10) gr[k] = v;
  const map = {};
  for (const [k, v] of Object.entries(x.map && typeof x.map === "object" ? x.map : {})) if (NOI.has(k) && Number.isInteger(v) && v >= 1 && v <= 8) map[k] = v;
  const tr = arr(x.tr, 30).map((t) => (typeof t === "string" ? { a: text(t, 2000), b: "", en: true } : t && { a: text(t.a, 2000), b: text(t.b, 4000), en: t.en !== false })).filter((t) => t && t.a);
  return { toeic: x.toeic === true, lv: LEVELS.filter((k) => arr(x.lv, 10).includes(k)), plan: p && typeof p === "object" ? { date: DAY.test(p.date) ? p.date : "", min: [15, 30, 45, 60].includes(p.min) ? p.min : 30 } : null, words, gr, map, tr, err };
}

app.get("/api/progress", auth, async (req, res) => {
  const p = await Progress.findOne({ user: req.userId });
  res.json({ days: p ? p.days : {}, space: (p && p.space) || null });
});
app.put("/api/progress", auth, async (req, res) => {
  await Progress.updateOne({ user: req.userId }, { $set: { days: cleanDays(req.body && req.body.days) } }, { upsert: true });
  res.json({ ok: true });
});
app.put("/api/space", auth, async (req, res) => {
  if (!req.body || typeof req.body.space !== "object" || !req.body.space) return res.status(400).json({ error: "Dữ liệu không hợp lệ." });
  await Progress.updateOne({ user: req.userId }, { $set: { space: cleanSpace(req.body.space) } }, { upsert: true });
  res.json({ ok: true });
});

app.use("/api", (req, res) => res.status(404).json({ error: "Không tìm thấy." }));
app.use((err, req, res, next) => {
  if (res.headersSent) return next(err);
  if (err.type === "entity.too.large") return res.status(413).json({ error: "Nội dung quá lớn, bạn chia bớt sang lớp khác nhé." });
  if (err.status >= 400 && err.expose && !err.type) return res.status(err.status).json({ error: err.message });
  if (err.status >= 400 && err.status < 500) return res.status(err.status).json({ error: "Yêu cầu không hợp lệ." });
  console.error(err);
  res.status(500).json({ error: "Lỗi máy chủ, vui lòng thử lại." });
});

mongoose
  .connect(MONGODB_URI, { dbName: DB_NAME })
  .then(nap)
  .then(() => app.listen(PORT, () => {
    console.log(`Đang chạy: http://localhost:${PORT}`);
    setInterval(() => taiKhoan.nhacHoc(ngay).catch((e) => console.error("Nhắc học lỗi:", e.message)), 60 * 1000).unref();
  }))
  .catch((e) => {
    console.error("Không khởi động được:", e.message);
    process.exit(1);
  });
