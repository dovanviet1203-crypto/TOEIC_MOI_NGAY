const crypto = require("crypto"), express = require("express"), mongoose = require("mongoose");
const { rateLimit } = require("express-rate-limit");
const Class = require("../models/Class"), User = require("../models/User"), { Work, Seen, Report, Turn } = require("../models");
const Cham = require("../public/cham"), tep = require("../lib/tep"), doc = require("../lib/doc"), caiDat = require("../lib/cai-dat"), thu = require("../lib/thu"), xoa = require("../lib/xoa");
const { loi, str, need, int, list, oid } = require("../lib/loi");

const router = express.Router();
const KINDS = ["bai-giang", "the-lat", "cau-hoi", "test", "bai-thi", "tai-lieu"];
const laThi = (x) => x.kind === "bai-thi", laTest = (x) => x.kind === "test" || laThi(x);
const ID = /^[a-z0-9]{1,24}$/, ABC = "ABCDEFGHJKMNPQRSTUVWXYZ23456789";
const newCode = () => Array.from({ length: 6 }, () => ABC[crypto.randomInt(ABC.length)]).join("");
const newId = () => crypto.randomBytes(5).toString("hex");
const ident = (v) => { if (typeof v !== "string" || !ID.test(v)) throw loi("Mã nội dung không hợp lệ."); return v; };
const goalOf = (v) => (v === null || v === undefined || v === "" ? null : int(v, 10, 990, "Điểm TOEIC"));
const tepOf = (f) => ({ id: oid(f && f.id, "tệp"), name: need(f.name, 200, "Tên tệp"), size: int(f.size, 0, 1e9, "Dung lượng"), mime: str(f.mime, 120, "Loại tệp") });
const dueOf = (v, what = "Hạn nộp") => { if (!v) return ""; const d = new Date(v); if (typeof v !== "string" || isNaN(d)) throw loi(`${what} không hợp lệ.`); return d.toISOString(); };

function cleanQ(q) {
  const k = q.k || "tn", o = { k, q: need(q.q, 1000, "Câu hỏi"), ex: str(q.ex || "", 1000, "Giải thích"), pt: q.pt === undefined ? 1 : int(q.pt, 1, 100, "Điểm mỗi câu") };
  if (k === "tn" || k === "ds") {
    if (!Array.isArray(q.opts) || q.opts.length < 2 || q.opts.length > 4) throw loi("Mỗi câu cần từ 2 đến 4 đáp án.");
    o.opts = q.opts.map((s) => need(s, 500, "Đáp án"));
    if (!Number.isInteger(q.ans) || q.ans < 0 || q.ans >= o.opts.length) throw loi("Câu hỏi chưa chọn đáp án đúng.");
    o.ans = q.ans;
  } else if (k === "dien") { o.ans = need(q.ans, 300, "Đáp án"); if (!o.ans.split("/").some((a) => Cham.norm(a))) throw loi("Đáp án không được để trống."); } else if (k === "noi") {
    if (!Array.isArray(q.pairs) || q.pairs.length < 2 || q.pairs.length > 10) throw loi("Câu nối cần từ 2 đến 10 cặp.");
    o.pairs = q.pairs.map((p) => { if (!Array.isArray(p)) throw loi("Cặp nối không hợp lệ."); return [need(p[0], 200, "Vế trái"), need(p[1], 200, "Vế phải")]; });
    if (new Set(o.pairs.map((p) => Cham.norm(p[1]))).size < o.pairs.length) throw loi("Các vế phải cần khác nhau.");
  } else throw loi("Kiểu câu hỏi không hợp lệ.");
  if (q.say) o.say = str(q.say, 500, "Câu đọc");
  if (q.au) o.au = tepOf(q.au);
  return o;
}
function cleanItem(x, once) {
  if (!KINDS.includes(x.kind)) throw loi("Chức năng của mục không hợp lệ.");
  const o = { id: once(x.id), kind: x.kind, name: need(x.name, 220, "Tên mục"), on: x.on !== false };
  if (x.kind === "bai-giang") {
    if (x.blocks !== undefined) o.blocks = list(x.blocks, 100, "Số phần trong bài").map((b) => {
      if (b.t === "chu") return { t: "chu", v: need(b.v, 20000, "Đoạn chữ") };
      if (b.t === "tep") return { t: "tep", f: tepOf(b.f) };
      if (b.t === "the") return { t: "the", item: ident(b.item) };
      if (b.t === "cau") return { t: "cau", q: cleanQ(b.q || {}) };
      throw loi("Phần này của bài giảng không hợp lệ.");
    }); else if (x.text) o.blocks = [{ t: "chu", v: need(x.text, 20000, "Nội dung") }];
  }
  if (x.kind === "tai-lieu") {
    if (x.text) o.text = str(x.text, 50000, "Nội dung");
    if (x.files !== undefined) o.files = list(x.files, 30, "Số tệp").map(tepOf);
    o.dl = x.dl !== false;
  }
  if (x.kind === "the-lat" && x.cards !== undefined) o.cards = list(x.cards, 500, "Số thẻ").map((c) => { if (!Array.isArray(c)) throw loi("Thẻ không hợp lệ."); return [need(c[0], 300, "Từ"), need(c[1], 500, "Nghĩa"), str(c[2] || "", 500, "Ví dụ")]; });
  if (x.kind === "cau-hoi" || laTest(x)) { if (x.qs !== undefined) o.qs = list(x.qs, 200, "Số câu hỏi").map(cleanQ); }
  if (laThi(x)) { // bài thi: phiếu thi riêng, chia phần, có giờ mở và giờ đóng
    o.note = str(x.note || "", 2000, "Hướng dẫn làm bài"); o.pass = x.pass === undefined ? 50 : int(x.pass, 0, 100, "Phần trăm để đạt");
    o.from = dueOf(x.from, "Giờ mở đề"); o.to = dueOf(x.to, "Giờ đóng đề"); if (o.from && o.to && o.from >= o.to) throw loi("Giờ đóng đề phải sau giờ mở đề.");
    o.secs = list(x.secs || [], 12, "Số phần thi").map((s) => ({ name: need(s.name, 120, "Tên phần thi"), note: str(s.note || "", 1000, "Hướng dẫn của phần"), doc: str(s.doc || "", 10000, "Đoạn văn của phần") }));
    if (o.qs) { if (o.qs.length && !o.secs.length) throw loi("Bài thi cần ít nhất một phần."); o.qs = o.qs.map((q, i) => ({ ...q, sec: int(x.qs[i].sec, 0, o.secs.length - 1, "Phần của câu hỏi") })).sort((a, b) => a.sec - b.sec); }
  }
  if (x.kind === "test" && x.lesson) o.lesson = ident(x.lesson); // test đi kèm một bài giảng
  if (laTest(x)) {
    o.min = x.min === undefined ? (laThi(x) ? 60 : 10) : int(x.min, 1, 180, "Thời gian (phút)");
    o.tries = x.tries === undefined ? (laThi(x) ? 1 : 0) : int(x.tries, 0, 20, "Số lần làm"); // 0 là không giới hạn
    o.mixQ = x.mixQ === true; o.mixA = x.mixA === true;
    o.show = ["ngay", "han", "khong"].includes(x.show) ? x.show : laThi(x) ? "khong" : "ngay";
  }
  return o;
}
function cleanTopics(input) {
  const seen = new Set(), once = (v) => { const k = ident(v); if (seen.has(k)) throw loi("Nội dung bị trùng mã."); seen.add(k); return k; };
  const l = list(input, 60, "Số chủ đề").map((t) => ({ id: once(t.id), name: need(t.name, 200, "Tên chủ đề"), on: t.on !== false, items: list(t.items, 100, "Số mục trong chủ đề").map((x) => cleanItem(x, once)) }));
  const bai = new Set(l.flatMap((t) => t.items.filter((x) => x.kind === "bai-giang").map((x) => x.id)));
  l.forEach((t) => t.items.forEach((x) => { if (x.lesson && !bai.has(x.lesson)) delete x.lesson; })); return l;
}
const itemsOf = (c) => c.topics.flatMap((t) => t.items);
function cleanTasks(input, topics, members) {
  const ids = new Set(topics.flatMap((t) => t.items.map((x) => x.id))), who = new Set(members.map((m) => String(m.user)));
  return list(input, 300, "Số bài giao").filter((t) => ids.has(t.item)).map((t) => ({ id: ident(t.id), item: t.item, due: dueOf(t.due), late: t.late !== false, to: Array.isArray(t.to) && t.to.length ? t.to.filter((u) => who.has(u)).slice(0, 500) : [] }));
}
// Mọi tệp gắn vào lớp phải là tệp của chính giáo viên và thuộc lớp này
async function checkFiles(topics, cls, owner) {
  const q = (x) => (x.au ? [x.au.id] : []), ids = [...new Set(topics.flatMap((t) => t.items.flatMap((x) => [...(x.files || []).map((f) => f.id), ...(x.qs || []).flatMap(q), ...(x.blocks || []).flatMap((b) => (b.f ? [b.f.id] : b.q ? q(b.q) : []))])))];
  if (ids.length && (await tep.files().countDocuments({ _id: { $in: ids.map(tep.id) }, "metadata.owner": owner, "metadata.classes": String(cls) })) !== ids.length) throw loi("Có tệp không còn trên máy chủ. Bạn tải lại tệp đó nhé.");
}
const dau = (x) => crypto.createHash("sha1").update(JSON.stringify(x.qs || [])).digest("hex").slice(0, 12);
const cuaToi = (c, item, uid) => c.tasks.filter((t) => t.item === item && (!t.to.length || t.to.includes(uid)));
const hanCua = (c, item, uid) => { const l = cuaToi(c, item, uid).filter((t) => t.due); return l.length ? l.reduce((a, b) => (a.due > b.due ? a : b)) : null; };
function thayDapAn(c, x, uid) { if (!laTest(x) || !x.show || x.show === "ngay") return true; if (x.show === "khong") return false; const t = hanCua(c, x.id, uid), d = [t && t.due, x.to].filter(Boolean); return d.every((v) => new Date(v) < new Date()); }
// Đề thi chỉ gửi khi học viên vào phòng thi, trước đó chỉ cho biết số câu
const chiaDe = (x) => { const { qs, secs, ...o } = x; return { ...o, n: qs.length, pts: qs.reduce((a, q) => a + (q.pt || 1), 0), secs: (secs || []).map((s, i) => ({ name: s.name, n: qs.filter((q) => q.sec === i).length })) }; };
const giau = (q, i) => { const { ans, ex, pairs, ...o } = q; if (pairs) { o.left = pairs.map((p) => p[0]); o.right = pairs.map((p) => p[1]).sort((a, b) => dauChu(a + i).localeCompare(dauChu(b + i))); } return o; };
const dauChu = (s) => crypto.createHash("md5").update(s).digest("hex");
const nopRa = (w) => ({ id: String(w._id), uid: String(w.user), name: w.name, item: w.item, title: w.title, ok: w.ok, n: w.n, wrong: w.wrong, late: !!w.late, at: w.at });

async function views(l, uid) {
  if (!l.length) return [];
  const ids = l.map((c) => c._id), mine = l.filter((c) => String(c.owner) === uid), people = [...new Set(mine.flatMap((c) => [...c.members, ...c.waiting].map((m) => String(m.user))))];
  const [works, seen, users, an, turns] = await Promise.all([Work.find({ class: { $in: ids } }, { picks: 0 }).sort({ at: -1 }).limit(20000).lean(), Seen.find({ class: { $in: ids } }).lean(), User.find({ _id: { $in: people } }, { lastAt: 1, avatar: 1 }).lean(), tep.files().find({ "metadata.classes": { $in: ids.map(String) }, "metadata.hidden": true }, { projection: { "metadata.classes": 1 } }).toArray(), Turn.find({ class: { $in: ids }, user: uid, done: false }).lean()]);
  const info = new Map(users.map((u) => [String(u._id), u]));
  return l.map((c) => {
    const own = String(c.owner) === uid, k = String(c._id), hide = c.suspended && !own;
    const who = (m) => ({ id: String(m.user), name: m.name, at: m.at, last: (info.get(String(m.user)) || {}).lastAt || null, avatar: (info.get(String(m.user)) || {}).avatar || "" });
    const topics = hide ? [] : own ? c.topics.map((t) => ({ ...t, items: t.items.map((x) => (x.qs ? { ...x, h: dau(x) } : x)) })) : c.topics.filter((t) => t.on !== false).map((t) => ({ ...t, items: t.items.filter((x) => x.on !== false).map((x) => (x.qs ? (laThi(x) ? chiaDe(x) : { ...x, h: dau(x), qs: x.kind === "test" ? x.qs.map(giau) : x.qs }) : x)) }));
    const ws = works.filter((w) => String(w.class) === k), sn = seen.filter((s) => String(s.class) === k);
    return {
      id: k, owner: String(c.owner), ownerName: c.ownerName, self: c.self, name: c.name, desc: c.desc || "", goal: c.goal, rev: c.rev, ended: c.ended, suspended: c.suspended, approve: c.approve, openScores: c.openScores,
      code: own ? c.code || "" : "", topics, tasks: hide ? [] : own ? c.tasks : c.tasks.filter((t) => !t.to.length || t.to.includes(uid)).map(({ to, ...t }) => ({ ...t, to: [] })), posts: hide ? [] : c.posts,
      count: c.members.length, members: own ? c.members.map(who) : [], waiting: own ? c.waiting.map(who) : [],
      scores: ws.filter((w) => own || String(w.user) === uid).map(nopRa),
      board: !own && c.openScores ? ws.map((w) => ({ uid: String(w.user), name: w.name, item: w.item, title: w.title, ok: w.ok, n: w.n, late: !!w.late, at: w.at })) : [],
      hidden: an.filter((f) => f.metadata.classes.includes(k)).map((f) => String(f._id)),
      seen: sn.filter((s) => own || String(s.user) === uid).map((s) => ({ u: String(s.user), k: s.key })),
      turns: turns.filter((t) => String(t.class) === k).map((t) => ({ item: t.item, end: t.end })),
      feedback: c.feedback.filter((f) => own || String(f.user) === uid).map((f) => ({ u: String(f.user), text: f.text, at: f.at })),
    };
  });
}
const view = async (c, uid) => (await views([c], uid))[0];
async function owned(req) { const c = await Class.findOne({ _id: oid(req.params.id, "lớp"), owner: req.userId }).lean(); if (!c) throw loi("Không tìm thấy lớp.", 404); return c; }
const joined = async (req) => { const c = await Class.findOne({ _id: oid(req.params.id, "lớp"), "members.user": req.userId }).lean(); if (!c || c.suspended) throw loi("Bạn không ở trong lớp này.", 404); return c; };
const joinLimit = rateLimit({ windowMs: 15 * 60 * 1000, limit: 20, keyGenerator: (req) => req.userId, standardHeaders: true, legacyHeaders: false, message: { error: "Bạn nhập mã quá nhiều lần, vui lòng đợi 15 phút." } });
const reportLimit = rateLimit({ windowMs: 15 * 60 * 1000, limit: 10, keyGenerator: (req) => req.userId, standardHeaders: true, legacyHeaders: false, message: { error: "Bạn báo cáo quá nhiều lần, vui lòng đợi 15 phút." } });
async function taoLop(data) { for (let i = 0; ; i++) try { return await Class.create(data.self ? data : { ...data, code: newCode() }); } catch (e) { if (e.code !== 11000 || i > 4) throw e; } }
async function duocTao(req, self) {
  const u = req.user;
  if (!self && u.role !== "teacher") throw loi("Chỉ giáo viên tạo được lớp có mã.", 403);
  if (!self && u.pending) throw loi("Tài khoản giáo viên của bạn đang chờ duyệt.", 403);
  if ((await Class.countDocuments({ owner: u._id })) >= 100) throw loi("Bạn đã có 100 lớp, xóa bớt để tạo thêm.");
}

router.get("/", async (req, res) => {
  const [l, w] = await Promise.all([Class.find({ $or: [{ owner: req.userId }, { "members.user": req.userId }] }).sort({ createdAt: 1 }).lean(), Class.find({ "waiting.user": req.userId }, { name: 1, ownerName: 1 }).lean()]);
  res.json({ classes: await views(l, req.userId), waits: w.map((c) => ({ id: String(c._id), name: c.name, ownerName: c.ownerName })) });
});
router.post("/", async (req, res) => {
  const b = req.body || {}, self = b.self === true;
  await duocTao(req, self);
  const c = await taoLop({ owner: req.user._id, ownerName: req.user.name, self, name: need(b.name, 80, "Tên lớp"), desc: str(b.desc || "", 500, "Mô tả"), goal: goalOf(b.goal) });
  res.status(201).json({ class: await view(c.toObject(), req.userId) });
});
router.post("/join", joinLimit, async (req, res) => {
  const u = req.user;
  if (u.role !== "student") throw loi("Chỉ học viên vào lớp bằng mã được.", 403);
  const code = str((req.body || {}).code, 20, "Mã lớp").toUpperCase(), c = code && await Class.findOne({ code, self: false }).lean();
  if (!c || c.suspended) throw loi("Không tìm thấy lớp có mã này.", 404);
  if (c.ended) throw loi("Lớp này đã kết thúc.", 409);
  const inside = c.members.some((m) => String(m.user) === req.userId);
  if (!inside && c.approve) {
    await Class.updateOne({ _id: c._id, "waiting.user": { $ne: u._id }, "waiting.499": { $exists: false } }, { $push: { waiting: { user: u._id, name: u.name } } });
    return res.status(202).json({ waiting: { id: String(c._id), name: c.name, ownerName: c.ownerName } });
  }
  await Class.updateOne({ _id: c._id, "members.user": { $ne: u._id }, "members.499": { $exists: false } }, { $push: { members: { user: u._id, name: u.name } }, $pull: { waiting: { user: u._id } } });
  const after = await Class.findOne({ _id: c._id, "members.user": u._id }).lean();
  if (!after) throw loi("Lớp đã đủ 500 học viên.");
  res.json({ class: await view(after, req.userId) });
});
// Học viên tự rời lớp hoặc hủy yêu cầu vào lớp. Bài đã nộp vẫn giữ cho giáo viên.
router.post("/:id/leave", async (req, res) => { await Class.updateOne({ _id: oid(req.params.id, "lớp") }, { $pull: { members: { user: req.user._id }, waiting: { user: req.user._id } } }); res.json({ ok: true }); });

// Giáo viên sửa lớp. rev phải khớp bản đang có trên máy chủ.
router.put("/:id", async (req, res) => {
  const b = req.body || {}, c = await owned(req), topics = cleanTopics(b.topics);
  if (!Number.isInteger(b.rev)) throw loi("Thiếu phiên bản lớp.");
  await checkFiles(topics, c._id, req.userId);
  const set = { name: need(b.name, 80, "Tên lớp"), desc: str(b.desc || "", 500, "Mô tả"), goal: goalOf(b.goal), approve: b.approve === true, openScores: b.openScores === true, topics, tasks: cleanTasks(b.tasks, topics, c.members) };
  const a = await Class.findOneAndUpdate({ _id: c._id, owner: req.userId, rev: b.rev }, { $set: set, $inc: { rev: 1 } }, { returnDocument: "after" }).lean();
  if (!a) throw loi("Lớp vừa được sửa ở nơi khác.", 409);
  res.json({ rev: a.rev });
});
router.delete("/:id", async (req, res) => { const c = await owned(req); await xoa.lop(c._id); res.json({ ok: true }); });
router.post("/:id/code", async (req, res) => {
  const c = await owned(req); if (c.self) throw loi("Lớp tự học không có mã.");
  for (let i = 0; ; i++) try { const code = newCode(); await Class.updateOne({ _id: c._id }, { $set: { code } }); return res.json({ code }); } catch (e) { if (e.code !== 11000 || i > 4) throw e; }
});
router.post("/:id/copy", async (req, res) => {
  const c = await owned(req); await duocTao(req, c.self);
  const n = await taoLop({ owner: c.owner, ownerName: c.ownerName, self: c.self, name: (c.name.slice(0, 70) + " (bản sao)"), desc: c.desc, goal: c.goal, approve: c.approve, openScores: c.openScores, topics: c.topics });
  await tep.chepLop(c._id, n._id);
  res.status(201).json({ class: await view(n.toObject(), req.userId) });
});
router.post("/:id/end", async (req, res) => { const c = await owned(req), ended = (req.body || {}).ended === true; await Class.updateOne({ _id: c._id }, { $set: { ended } }); res.json({ ended }); });

/* Thông báo */
router.post("/:id/posts", async (req, res) => {
  const c = await owned(req), b = req.body || {}, p = { id: newId(), by: c.ownerName, at: new Date(), title: str(b.title || "", 120, "Tiêu đề"), text: need(b.text, 2000, "Thông báo"), pin: false };
  if (b.mail === true && !thu.ready()) throw loi("Web chưa bật gửi email nên chưa gửi kèm được.", 503);
  await Class.updateOne({ _id: c._id }, { $push: { posts: { $each: [p], $slice: -200 } } });
  res.status(201).json({ post: p });
  if (b.mail === true) for (const u of await User.find({ _id: { $in: c.members.map((m) => m.user) }, locked: { $ne: true } }, { email: 1 }).lean()) await thu.send(u.email, `${c.name}: ${p.title || "thông báo mới"}`, `${p.text}\n\n${c.ownerName}\nMở lớp: ${thu.url}/#/${c._id}`).catch((e) => console.error("Gửi thông báo lỗi:", e.message));
});
router.patch("/:id/posts/:pid", async (req, res) => {
  const c = await owned(req), b = req.body || {}, set = {};
  if (b.pin !== undefined) set["posts.$.pin"] = b.pin === true;
  if (b.text !== undefined) { set["posts.$.text"] = need(b.text, 2000, "Thông báo"); set["posts.$.title"] = str(b.title || "", 120, "Tiêu đề"); }
  const r = Object.keys(set).length && await Class.updateOne({ _id: c._id, "posts.id": ident(req.params.pid) }, { $set: set });
  if (!r || !r.matchedCount) throw loi("Không tìm thấy thông báo.", 404); res.json({ ok: true });
});
router.delete("/:id/posts/:pid", async (req, res) => { const c = await owned(req); await Class.updateOne({ _id: c._id }, { $pull: { posts: { id: ident(req.params.pid) } } }); res.json({ ok: true }); });

/* Học viên */
router.post("/:id/members/:user", async (req, res) => {
  const c = await owned(req), u = oid(req.params.user, "học viên"), w = c.waiting.find((m) => String(m.user) === u);
  if (!w) throw loi("Học viên này không còn chờ duyệt.", 404);
  const r = await Class.updateOne({ _id: c._id, "waiting.user": u, "members.user": { $ne: u }, "members.499": { $exists: false } }, { $pull: { waiting: { user: u } }, $push: { members: { user: u, name: w.name } } });
  if (!r.modifiedCount) throw loi("Lớp đã đủ 500 học viên."); res.json({ ok: true });
});
router.delete("/:id/members/:user", async (req, res) => {
  const c = await owned(req), u = new mongoose.Types.ObjectId(oid(req.params.user, "học viên"));
  await Class.updateOne({ _id: c._id }, { $pull: { members: { user: u }, waiting: { user: u }, feedback: { user: u } } }); res.json({ ok: true });
});
router.put("/:id/feedback/:user", async (req, res) => {
  const c = await owned(req), user = oid(req.params.user, "học viên"), text = str((req.body || {}).text, 2000, "Nhận xét");
  if (!c.members.some((m) => String(m.user) === user)) throw loi("Không tìm thấy học viên.", 404);
  await Class.updateOne({ _id: c._id }, { $pull: { feedback: { user } } });
  if (text) await Class.updateOne({ _id: c._id }, { $push: { feedback: { user, text, at: new Date() } } });
  res.json({ ok: true });
});

/* Vào phòng thi của một bài thi. Đang có lượt mở thì trả lại đúng lượt đó, kể cả khi đã hết giờ, để nộp nốt bài. */
router.post("/:id/turns", async (req, res) => {
  const c = await joined(req), uid = req.userId, k = ident((req.body || {}).item), x = c.topics.filter((t) => t.on !== false).flatMap((t) => t.items).find((i) => i.id === k && i.on !== false && laThi(i) && i.qs && i.qs.length);
  if (!x) throw loi("Bài thi này không còn trong lớp.", 404);
  if (c.ended) throw loi("Lớp đã kết thúc nên không vào thi được.", 409);
  let t = await Turn.findOne({ class: c._id, user: uid, item: k, done: false }).lean(); const nay = Date.now();
  if (!t) {
    if (x.from && nay < +new Date(x.from)) throw loi("Bài thi chưa đến giờ mở.", 403);
    if (x.to && nay >= +new Date(x.to)) throw loi("Bài thi đã đóng.", 403);
    const han = hanCua(c, k, uid); if (han && !han.late && new Date(han.due) < new Date()) throw loi("Bài này đã hết hạn nộp.", 403);
    if (x.tries && (await Turn.countDocuments({ class: c._id, user: uid, item: k })) >= x.tries) throw loi(`Bạn đã thi đủ ${x.tries} lần.`, 403);
    const end = new Date(Math.min(nay + x.min * 6e4, x.to ? +new Date(x.to) : Infinity));
    try { t = (await Turn.create({ class: c._id, user: uid, item: k, end })).toObject(); } catch (e) { if (e.code !== 11000) throw e; t = await Turn.findOne({ class: c._id, user: uid, item: k, done: false }).lean(); if (!t) throw loi("Bạn thử vào lại nhé.", 409); }
  }
  res.json({ item: { ...x, h: dau(x), qs: x.qs.map(giau) }, turn: String(t._id), left: Math.max(0, +new Date(t.end) - Date.now()) });
});
/* Nhập Word cho bài giảng: trả về các đoạn chữ và hình đã lưu, trình duyệt ghép vào bài đang soạn. ?hinh=0 thì chỉ lấy chữ. */
const wordLimit = rateLimit({ windowMs: 15 * 60 * 1000, limit: 30, keyGenerator: (req) => req.userId, standardHeaders: true, legacyHeaders: false, message: { error: "Bạn nhập Word nhiều quá, vui lòng đợi 15 phút." } });
router.post("/:id/word", wordLimit, async (req, res, next) => { req.lop = await owned(req); const c = await caiDat.get(); express.raw({ type: () => true, limit: c.tepMB * 1024 * 1024 })(req, res, (e) => next(e && e.type === "entity.too.large" ? loi(`Tệp quá lớn, tối đa ${c.tepMB} MB.`, 413) : e)); }, async (req, res) => {
  const l = await doc.word(req.body, req.query.hinh !== "0"), out = [], da = []; let i = 0;
  try { for (const b of l) { if (b.t === "chu") { out.push(b); continue; } const f = await tep.luu({ name: `hinh-${++i}${b.ext}`, buf: b.buf, owner: req.userId, cls: String(req.lop._id) }); da.push(f.id); out.push({ t: "tep", f }); } } catch (e) { for (const k of da) await tep.xoa(k); throw e; }
  res.json({ blocks: out });
});

/* Bài làm. picks[i] là câu trả lời của câu i, null nếu bỏ trống. h là dấu của bản đề đang làm. */
router.post("/:id/scores", async (req, res) => {
  const b = req.body || {}, c = await joined(req), uid = req.userId;
  if (c.ended) throw loi("Lớp đã kết thúc nên không nộp thêm bài được.", 409);
  const t = c.topics.find((y) => y.on !== false && y.items.some((i) => i.id === b.item)), x = t && t.items.find((i) => i.id === b.item && i.on !== false && i.qs && i.qs.length);
  if (!x) throw loi("Bài này không còn trong lớp.", 404);
  if (!Array.isArray(b.picks) || b.picks.length > x.qs.length) throw loi("Bài nộp không hợp lệ.");
  if (b.h !== dau(x)) throw loi("Giáo viên vừa sửa bài này. Bạn mở lại bài để làm bản mới nhé.", 409);
  if (!laThi(x) && x.tries && (await Work.countDocuments({ class: c._id, user: uid, item: x.id })) >= x.tries) throw loi(`Bạn đã làm đủ ${x.tries} lần.`, 403);
  const han = hanCua(c, x.id, uid), luot = laThi(x) ? await Turn.findOne({ class: c._id, user: uid, item: x.id, done: false }).lean() : null;
  if (laThi(x) && !luot) throw loi("Bạn chưa vào phòng thi, hoặc bài này đã nộp rồi.", 409);
  const tre = !!han && new Date(han.due) < new Date(), late = tre || (!!luot && Date.now() > +new Date(luot.end) + 30000); // chờ thêm 30 giây cho mạng chậm
  if (tre && !han.late && !luot) throw loi("Bài này đã hết hạn nộp.", 403);
  const picks = x.qs.map((q, i) => { const p = b.picks[i]; return q.k === "dien" ? (typeof p === "string" ? p.slice(0, 300) : null) : q.k === "noi" ? (Array.isArray(p) ? q.pairs.map((_, k) => (typeof p[k] === "string" ? p[k].slice(0, 200) : null)) : null) : Number.isInteger(p) ? p : null; });
  if (luot && !(await Turn.updateOne({ _id: luot._id, done: false }, { $set: { done: true } })).modifiedCount) throw loi("Bài này đã nộp rồi.", 409);
  const w = await Work.create({ thi: laThi(x), class: c._id, user: uid, name: c.members.find((m) => String(m.user) === uid).name, item: x.id, title: x.name, ...Cham.bai(x.qs, picks), picks, h: dau(x), late });
  res.status(201).json({ score: nopRa(w), qs: thayDapAn(c, x, uid) ? x.qs : null });
});
router.get("/:id/scores/:work", async (req, res) => {
  const c = await Class.findOne({ _id: oid(req.params.id, "lớp"), $or: [{ owner: req.userId }, { "members.user": req.userId, suspended: false }] }).lean(), own = c && String(c.owner) === req.userId;
  const w = c && await Work.findOne({ _id: oid(req.params.work, "bài nộp"), class: c._id, ...(own ? {} : { user: req.userId }) }).lean(), x = w && itemsOf(c).find((i) => i.id === w.item);
  if (!w) throw loi("Không tìm thấy bài nộp.", 404);
  if (!x || w.h !== dau(x)) throw loi("Bài này đã được sửa sau khi nộp nên không xem lại từng câu được.", 409);
  if (!own && !thayDapAn(c, x, req.userId)) throw loi(x.show === "khong" ? "Giáo viên không mở đáp án cho bài này." : "Đáp án mở sau hạn nộp.", 403);
  res.json({ score: nopRa(w), picks: w.picks, qs: x.qs });
});
// Đánh dấu đã học xong bài giảng hoặc đã thuộc bộ thẻ
router.post("/:id/seen", async (req, res) => {
  const c = await joined(req), key = ident((req.body || {}).key);
  if (!itemsOf(c).some((x) => x.id === key)) throw loi("Mục này không còn trong lớp.", 404);
  await Seen.updateOne({ class: c._id, user: req.userId, key }, { $setOnInsert: { at: new Date() } }, { upsert: true }); res.json({ ok: true });
});
router.post("/:id/report", reportLimit, async (req, res) => {
  const c = await joined(req), b = req.body || {}, text = need(b.text, 500, "Lý do");
  const f = b.file && itemsOf(c).flatMap((x) => [...(x.files || []), ...(x.blocks || []).filter((k) => k.f).map((k) => k.f)]).find((y) => y.id === b.file);
  await Report.create({ by: req.user._id, byName: req.user.name, kind: "lop", class: c._id, title: c.name, file: f ? f.id : undefined, fileName: f ? f.name : undefined, text });
  res.status(201).json({ ok: true });
});
module.exports = router;
