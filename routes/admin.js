const crypto = require("crypto");
const express = require("express");
const bcrypt = require("bcryptjs");
const User = require("../models/User");
const Class = require("../models/Class");

// Mọi đường dẫn ở đây đã qua auth, req.user là tài khoản đang đăng nhập.
const router = express.Router();
router.use((req, res, next) => (req.user.role === "admin" ? next() : res.status(403).json({ error: "Chỉ quản trị viên dùng được phần này." })));

const PAGE = 20;
const fail = (status, msg) => Object.assign(new Error(msg), { status, expose: true });
const oid = (v, what) => { if (!/^[a-f0-9]{24}$/.test(v)) throw fail(404, `Không tìm thấy ${what}.`); return v; };
const like = (v) => { const s = typeof v === "string" ? v.trim().slice(0, 100) : ""; return s ? new RegExp(s.replace(/[.*+?^${}()|[\]\\]/g, "\\$&"), "i") : null; };
const pageOf = (v) => Math.min(100000, Math.max(1, parseInt(v, 10) || 1));
const person = (u) => ({ id: String(u._id), name: u.name, email: u.email, role: u.role || "student", locked: !!u.locked, at: u.createdAt });
const OPEN = { self: false }; // lớp tự học là của riêng học viên, quản trị viên không xem

router.get("/stats", async (req, res) => {
  const week = new Date(Date.now() - 7 * 864e5);
  const [students, teachers, locked, fresh, classes, solo, done, latest] = await Promise.all([
    User.countDocuments({ role: { $nin: ["teacher", "admin"] } }), User.countDocuments({ role: "teacher" }), User.countDocuments({ locked: true }),
    User.countDocuments({ createdAt: { $gte: week }, role: { $ne: "admin" } }), Class.countDocuments(OPEN), Class.countDocuments({ self: true }),
    Class.aggregate([{ $match: OPEN }, { $group: { _id: null, n: { $sum: { $size: "$scores" } } } }]),
    User.find({ role: { $ne: "admin" } }).sort({ createdAt: -1 }).limit(5).lean(),
  ]);
  res.json({ students, teachers, locked, fresh, classes, solo, done: done[0] ? done[0].n : 0, latest: latest.map(person) });
});

router.get("/users", async (req, res) => {
  const f = {}, q = like(req.query.q), page = pageOf(req.query.page);
  if (q) f.$or = [{ name: q }, { email: q }];
  if (["student", "teacher", "admin"].includes(req.query.role)) f.role = req.query.role;
  if (req.query.role === "locked") f.locked = true;
  const [l, total] = await Promise.all([User.find(f).sort({ createdAt: -1, _id: 1 }).skip((page - 1) * PAGE).limit(PAGE).lean(), User.countDocuments(f)]);
  res.json({ list: l.map(person), total, page, pages: Math.max(1, Math.ceil(total / PAGE)) });
});

router.get("/users/:id", async (req, res) => {
  const u = await User.findById(oid(req.params.id, "tài khoản")).lean();
  if (!u) throw fail(404, "Không tìm thấy tài khoản.");
  const l = await Class.find({ ...OPEN, $or: [{ owner: u._id }, { "members.user": u._id }] }, { name: 1, owner: 1 }).sort({ createdAt: 1 }).lean();
  res.json({ user: person(u), classes: l.map((c) => ({ id: String(c._id), name: c.name, own: String(c.owner) === String(u._id) })) });
});

// Tài khoản quản trị chỉ sửa được bằng lệnh trên máy chủ, không sửa qua web.
async function target(req) {
  const u = await User.findById(oid(req.params.id, "tài khoản"));
  if (!u) throw fail(404, "Không tìm thấy tài khoản.");
  if (u.role === "admin") throw fail(403, "Không sửa được tài khoản quản trị từ trang web.");
  return u;
}

router.patch("/users/:id", async (req, res) => {
  const u = await target(req), b = req.body || {}, set = {}, inc = {};
  if (b.role !== undefined) {
    if (b.role !== "student" && b.role !== "teacher") throw fail(400, "Vai trò không hợp lệ.");
    if (b.role === "student" && u.role === "teacher") {
      const n = await Class.countDocuments({ ...OPEN, owner: u._id });
      if (n) throw fail(409, `Giáo viên này đang có ${n} lớp. Xóa các lớp đó trước khi đổi thành học viên.`);
    }
    set.role = b.role;
  }
  if (b.locked !== undefined) {
    if (typeof b.locked !== "boolean") throw fail(400, "Trạng thái khóa không hợp lệ.");
    set.locked = b.locked;
    if (b.locked) inc.ver = 1; // mở khóa rồi thì phiên cũ vẫn phải đăng nhập lại
  }
  if (!Object.keys(set).length) throw fail(400, "Không có gì để thay đổi.");
  const after = await User.findOneAndUpdate({ _id: u._id, role: { $ne: "admin" } }, { $set: set, $inc: inc }, { returnDocument: "after", runValidators: true }).lean();
  if (!after) throw fail(404, "Không tìm thấy tài khoản.");
  res.json({ user: person(after) });
});

// Mật khẩu tạm chỉ trả về một lần, máy chủ chỉ giữ bản đã mã hóa.
router.post("/users/:id/password", async (req, res) => {
  const u = await target(req), password = "toeic-" + crypto.randomBytes(5).toString("hex");
  await User.updateOne({ _id: u._id, role: { $ne: "admin" } }, { $set: { passwordHash: await bcrypt.hash(password, 10) }, $inc: { ver: 1 } });
  res.set("Cache-Control", "no-store").json({ password });
});

router.get("/classes", async (req, res) => {
  const f = { ...OPEN }, q = like(req.query.q), page = pageOf(req.query.page);
  if (q) f.$or = [{ name: q }, { ownerName: q }, { code: q }];
  const [l, total] = await Promise.all([
    Class.aggregate([{ $match: f }, { $sort: { createdAt: -1, _id: 1 } }, { $skip: (page - 1) * PAGE }, { $limit: PAGE },
      { $project: { name: 1, ownerName: 1, code: 1, createdAt: 1, members: { $size: "$members" }, scores: { $size: "$scores" }, topics: { $size: "$topics" } } }]),
    Class.countDocuments(f)]);
  res.json({ list: l.map(({ _id, createdAt, ...c }) => ({ ...c, id: String(_id), at: createdAt })), total, page, pages: Math.max(1, Math.ceil(total / PAGE)) });
});

const oneClass = async (req) => { const c = await Class.findOne({ _id: oid(req.params.id, "lớp"), ...OPEN }).lean(); if (!c) throw fail(404, "Không tìm thấy lớp."); return c; };
router.get("/classes/:id", async (req, res) => {
  const c = await oneClass(req);
  res.json({ class: { id: String(c._id), name: c.name, code: c.code, owner: String(c.owner), ownerName: c.ownerName, at: c.createdAt, members: c.members.length, scores: c.scores.length, topics: c.topics, posts: c.posts } });
});
router.delete("/classes/:id", async (req, res) => { const c = await oneClass(req); await Class.deleteOne({ _id: c._id }); res.json({ ok: true }); });

module.exports = router;
