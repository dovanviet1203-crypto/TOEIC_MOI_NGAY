const crypto = require("crypto");
const express = require("express");
const mongoose = require("mongoose");
const { rateLimit } = require("express-rate-limit");
const Class = require("../models/Class");
const User = require("../models/User");

const router = express.Router();
const KINDS = ["bai-giang", "the-lat", "cau-hoi", "test", "tai-lieu"];
const ID = /^[a-z0-9]{1,24}$/;
const DAY = /^\d{4}-\d{2}-\d{2}$/;
const ABC = "ABCDEFGHJKMNPQRSTUVWXYZ23456789";
const newCode = () => Array.from({ length: 6 }, () => ABC[crypto.randomInt(ABC.length)]).join("");

class Bad extends Error { constructor(msg, status = 400) { super(msg); this.status = status; this.expose = true; } }
const str = (v, max, what) => {
  if (typeof v !== "string") throw new Bad(`${what} không hợp lệ.`);
  if (v.length > max) throw new Bad(`${what} dài quá ${max} ký tự.`);
  return v.trim();
};
const need = (v, max, what) => { const s = str(v, max, what); if (!s) throw new Bad(`${what} không được để trống.`); return s; };
const list = (v, max, what) => {
  if (!Array.isArray(v)) throw new Bad(`${what} không hợp lệ.`);
  if (v.length > max) throw new Bad(`${what} nhiều nhất là ${max}.`);
  return v.map((x) => { if (x === null || typeof x !== "object") throw new Bad(`${what} không hợp lệ.`); return x; });
};
const ident = (v) => { if (typeof v !== "string" || !ID.test(v)) throw new Bad("Mã nội dung không hợp lệ."); return v; };
const goalOf = (v) => { if (v === null || v === undefined || v === "") return null; const n = Number(v); if (!Number.isInteger(n) || n < 10 || n > 990) throw new Bad("Điểm TOEIC từ 10 đến 990."); return n; };

// Chỉ giữ đúng các trường trang dùng, để học viên không nhận phải nội dung lạ.
function cleanTopics(input) {
  const seen = new Set();
  const once = (v) => { const k = ident(v); if (seen.has(k)) throw new Bad("Nội dung bị trùng mã."); seen.add(k); return k; };
  return list(input, 60, "Số chủ đề").map((t) => ({
    id: once(t.id), name: need(t.name, 200, "Tên chủ đề"),
    items: list(t.items, 100, "Số mục trong chủ đề").map((x) => {
      if (!KINDS.includes(x.kind)) throw new Bad("Chức năng của mục không hợp lệ.");
      const o = { id: once(x.id), kind: x.kind, name: need(x.name, 220, "Tên mục") };
      if ((x.kind === "bai-giang" || x.kind === "tai-lieu") && x.text !== undefined) o.text = str(x.text, 50000, "Nội dung");
      if (x.kind === "the-lat" && x.cards !== undefined) o.cards = list(x.cards, 500, "Số thẻ").map((c) => { if (!Array.isArray(c)) throw new Bad("Thẻ không hợp lệ."); return [need(c[0], 300, "Từ"), need(c[1], 500, "Nghĩa")]; });
      if (x.kind === "cau-hoi" || x.kind === "test") {
        if (x.qs !== undefined) o.qs = list(x.qs, 200, "Số câu hỏi").map((q) => {
          if (!Array.isArray(q.opts) || q.opts.length < 2 || q.opts.length > 4) throw new Bad("Mỗi câu cần từ 2 đến 4 đáp án.");
          const opts = q.opts.map((s) => need(s, 500, "Đáp án"));
          if (!Number.isInteger(q.ans) || q.ans < 0 || q.ans >= opts.length) throw new Bad("Câu hỏi chưa chọn đáp án đúng.");
          return { q: need(q.q, 1000, "Câu hỏi"), opts, ans: q.ans, ex: str(q.ex || "", 1000, "Giải thích") };
        });
        if (x.kind === "test") { const m = Number(x.min ?? 10); if (!Number.isInteger(m) || m < 1 || m > 180) throw new Bad("Thời gian từ 1 đến 180 phút."); o.min = m; }
      }
      return o;
    }),
  }));
}
function cleanTasks(input, topics) {
  const ids = new Set(topics.flatMap((t) => t.items.map((x) => x.id)));
  return list(input, 300, "Số bài giao").filter((t) => ids.has(t.item)).map((t) => {
    if (t.due && !DAY.test(t.due)) throw new Bad("Hạn nộp không hợp lệ.");
    return { id: ident(t.id), item: t.item, due: t.due || "" };
  });
}

// Dữ liệu gửi về: học viên không thấy mã lớp, danh sách lớp, điểm bạn khác và đáp án của test nhanh.
function view(c, userId) {
  const own = String(c.owner) === userId;
  const topics = own ? c.topics : c.topics.map((t) => ({ ...t, items: t.items.map((x) => (x.kind === "test" && x.qs ? { ...x, qs: x.qs.map(({ q, opts }) => ({ q, opts })) } : x)) }));
  return {
    id: String(c._id), owner: String(c.owner), ownerName: c.ownerName, self: c.self, name: c.name, goal: c.goal, rev: c.rev,
    code: own ? c.code || "" : "", topics, tasks: c.tasks, posts: c.posts,
    members: own ? c.members.map((m) => ({ id: String(m.user), name: m.name })) : [],
    scores: own ? c.scores : c.scores.filter((s) => s.uid === userId),
  };
}
const oid = (v) => { if (typeof v !== "string" || !/^[a-f0-9]{24}$/.test(v)) throw new Bad("Không tìm thấy lớp.", 404); return new mongoose.Types.ObjectId(v); };
async function owned(req) {
  const c = await Class.findOne({ _id: oid(req.params.id), owner: req.userId }).lean();
  if (!c) throw new Bad("Không tìm thấy lớp.", 404);
  return c;
}
const account = async (req) => { const u = await User.findById(req.userId).lean(); if (!u) throw new Bad("Tài khoản không còn tồn tại.", 401); return u; };

const joinLimit = rateLimit({ windowMs: 15 * 60 * 1000, limit: 20, keyGenerator: (req) => req.userId, standardHeaders: true, legacyHeaders: false, message: { error: "Bạn nhập mã quá nhiều lần, vui lòng đợi 15 phút." } });

router.get("/", async (req, res) => {
  const l = await Class.find({ $or: [{ owner: req.userId }, { "members.user": req.userId }] }).sort({ createdAt: 1 }).lean();
  res.json({ classes: l.map((c) => view(c, req.userId)) });
});

router.post("/", async (req, res) => {
  const b = req.body || {}, u = await account(req), self = b.self === true;
  if (!self && u.role !== "teacher") throw new Bad("Chỉ giáo viên tạo được lớp có mã.", 403);
  if ((await Class.countDocuments({ owner: u._id })) >= 100) throw new Bad("Bạn đã có 100 lớp, xóa bớt để tạo thêm.");
  const data = { owner: u._id, ownerName: u.name, self, name: need(b.name, 80, "Tên lớp"), goal: goalOf(b.goal) };
  for (let i = 0; ; i++) {
    try {
      const c = await Class.create(self ? data : { ...data, code: newCode() });
      return res.status(201).json({ class: view(c.toObject(), req.userId) });
    } catch (e) { if (e.code !== 11000 || i > 4) throw e; } // trùng mã lớp thì thử mã khác
  }
});

router.post("/join", joinLimit, async (req, res) => {
  const u = await account(req);
  if (u.role === "teacher" || u.role === "admin") throw new Bad("Chỉ học viên vào lớp bằng mã được.", 403);
  const code = str((req.body || {}).code, 20, "Mã lớp").toUpperCase(), c = await Class.findOne({ code, self: false }).lean();
  if (!code || !c) throw new Bad("Không tìm thấy lớp có mã này.", 404);
  await Class.updateOne({ _id: c._id, "members.user": { $ne: u._id }, "members.499": { $exists: false } }, { $push: { members: { user: u._id, name: u.name } } });
  const after = await Class.findOne({ _id: c._id, "members.user": u._id }).lean();
  if (!after) throw new Bad("Lớp đã đủ 500 học viên.");
  res.json({ class: view(after, req.userId) });
});

// Giáo viên sửa tên, chủ đề, bài giao. rev phải khớp bản đang có trên máy chủ.
router.put("/:id", async (req, res) => {
  const b = req.body || {}, _id = oid(req.params.id), topics = cleanTopics(b.topics);
  const set = { name: need(b.name, 80, "Tên lớp"), goal: goalOf(b.goal), topics, tasks: cleanTasks(b.tasks, topics) };
  if (!Number.isInteger(b.rev)) throw new Bad("Thiếu phiên bản lớp.");
  const c = await Class.findOneAndUpdate({ _id, owner: req.userId, rev: b.rev }, { $set: set, $inc: { rev: 1 } }, { returnDocument: "after" }).lean();
  if (!c) { await owned(req); throw new Bad("Lớp vừa được sửa ở nơi khác.", 409); }
  res.json({ rev: c.rev });
});

router.delete("/:id", async (req, res) => { const c = await owned(req); await Class.deleteOne({ _id: c._id, owner: req.userId }); res.json({ ok: true }); });

router.post("/:id/posts", async (req, res) => {
  const c = await owned(req), p = { by: c.ownerName, at: new Date(), text: need((req.body || {}).text, 1000, "Thông báo") };
  await Class.updateOne({ _id: c._id }, { $push: { posts: { $each: [p], $slice: -200 } } });
  res.status(201).json({ post: p });
});

router.delete("/:id/members/:user", async (req, res) => {
  const c = await owned(req);
  await Class.updateOne({ _id: c._id }, { $pull: { members: { user: oid(req.params.user) } } });
  res.json({ ok: true });
});

// Học viên nộp bài: máy chủ chấm. picks[i] là đáp án câu i, null nếu bỏ trống.
router.post("/:id/scores", async (req, res) => {
  const b = req.body || {}, c = await Class.findOne({ _id: oid(req.params.id), "members.user": req.userId }).lean();
  if (!c) throw new Bad("Bạn không ở trong lớp này.", 404);
  const x = c.topics.flatMap((t) => t.items).find((i) => i.id === b.item && i.qs && i.qs.length);
  if (!x) throw new Bad("Bài này không còn trong lớp.", 404);
  if (!Array.isArray(b.picks) || !Array.isArray(b.qs)) throw new Bad("Bài nộp không hợp lệ.");
  if (b.qs.length !== x.qs.length || x.qs.some((q, i) => b.qs[i] !== [q.q, ...q.opts].join("\n"))) throw new Bad("Giáo viên vừa sửa bài này. Bạn mở lại bài để làm bản mới nhé.", 409);
  const s = { uid: req.userId, name: c.members.find((m) => String(m.user) === req.userId).name, item: x.id, title: x.name, ok: x.qs.filter((q, i) => b.picks[i] === q.ans).length, n: x.qs.length, at: new Date() };
  await Class.updateOne({ _id: c._id }, { $push: { scores: { $each: [s], $position: 0, $slice: 3000 } } });
  res.status(201).json({ score: s, qs: x.qs });
});

module.exports = router;
