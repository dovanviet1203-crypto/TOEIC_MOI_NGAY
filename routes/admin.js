const crypto = require("crypto"), express = require("express"), bcrypt = require("bcryptjs");
const User = require("../models/User"), Class = require("../models/Class"), Progress = require("../models/Progress");
const { Work, Day, Bank, Word, Exam, Run, Media, Report, Log } = require("../models");
const caiDat = require("../lib/cai-dat"), goc = require("../lib/goc"), thu = require("../lib/thu"), tep = require("../lib/tep"), xoa = require("../lib/xoa"), { ghi } = caiDat;
const { loi, str, need, int, list, oid, like } = require("../lib/loi"), { guiDatLai } = require("./tai-khoan"), { dem, theoThuTu } = require("./toeic");

// Mọi đường dẫn ở đây đã qua auth, req.user là tài khoản đang đăng nhập.
const router = express.Router();
router.use((req, res, next) => (req.user.role === "admin" ? next() : res.status(403).json({ error: "Chỉ quản trị viên dùng được phần này." })));
const PAGE = 20, OPEN = { self: false }; // lớp tự học là của riêng học viên, quản trị viên không xem
const pageOf = (v) => Math.min(100000, Math.max(1, parseInt(v, 10) || 1));
const trang = (l, total, page) => ({ list: l, total, page, pages: Math.max(1, Math.ceil(total / PAGE)) });
const person = (u) => ({ id: String(u._id), name: u.name, email: u.email, role: u.role || "student", locked: !!u.locked, lockWhy: u.lockWhy || "", lockAt: u.lockAt || null, pending: !!u.pending, last: u.lastAt || null, at: u.createdAt });
const VAITRO = { student: "học viên", teacher: "giáo viên" };

router.get("/stats", async (req, res) => {
  const week = new Date(Date.now() - 7 * 864e5), ngay = Array.from({ length: 7 }, (_, i) => req.app.locals.ngay(new Date(Date.now() - (6 - i) * 864e5)));
  const [students, teachers, locked, fresh, classes, solo, works, runs, latest, day, active, pending, lop, cau, nhap] = await Promise.all([
    User.countDocuments({ role: { $nin: ["teacher", "admin"] } }), User.countDocuments({ role: "teacher" }), User.countDocuments({ locked: true }),
    User.countDocuments({ createdAt: { $gte: week }, role: { $ne: "admin" } }), Class.countDocuments(OPEN), Class.countDocuments({ self: true }),
    Work.countDocuments({ at: { $gte: week } }), Run.countDocuments({ done: true, at: { $gte: week } }), User.find({ role: { $ne: "admin" } }).sort({ createdAt: -1 }).limit(5).lean(),
    Day.aggregate([{ $match: { day: { $in: ngay } } }, { $group: { _id: "$day", n: { $sum: 1 } } }]), Day.distinct("user", { day: { $in: ngay } }),
    User.countDocuments({ pending: true }), Report.countDocuments({ kind: "lop", open: true }), Report.countDocuments({ kind: "cau", open: true }), Bank.countDocuments({ state: "nhap" })]);
  const n = new Map(day.map((d) => [d._id, d.n]));
  res.json({ students, teachers, locked, fresh, classes, solo, works, runs, active: active.length, days: ngay.map((d) => ({ day: d, n: n.get(d) || 0 })), todo: { pending, lop, cau, nhap }, latest: latest.map(person) });
});

/* Người dùng */
function locNguoi(query) {
  const f = {}, q = like(query.q);
  if (q) f.$or = [{ name: q }, { email: q }];
  if (["student", "teacher", "admin"].includes(query.role)) f.role = query.role;
  if (query.role === "locked") f.locked = true;
  if (query.role === "pending") f.pending = true;
  return f;
}
router.get("/users", async (req, res) => {
  const f = locNguoi(req.query), page = pageOf(req.query.page);
  const [l, total] = await Promise.all([User.find(f).sort({ createdAt: -1, _id: 1 }).skip((page - 1) * PAGE).limit(PAGE).lean(), User.countDocuments(f)]);
  res.json(trang(l.map(person), total, page));
});
router.get("/users-export", async (req, res) => { const l = await User.find(locNguoi(req.query)).sort({ createdAt: -1 }).limit(20000).lean(); await ghi(req.user, `Xuất danh sách ${l.length} người dùng`); res.json({ list: l.map(person) }); });
router.get("/users/:id", async (req, res) => {
  const u = await User.findById(oid(req.params.id, "tài khoản")).lean();
  if (!u) throw loi("Không tìm thấy tài khoản.", 404);
  const [l, days, runs, works, p] = await Promise.all([Class.find({ ...OPEN, $or: [{ owner: u._id }, { "members.user": u._id }] }, { name: 1, owner: 1 }).sort({ createdAt: 1 }).lean(), Day.find({ user: u._id }).sort({ day: -1 }).limit(30).lean(),
    Run.find({ user: u._id, done: true }, { name: 1, nghe: 1, doc: 1, at: 1 }).sort({ at: -1 }).limit(10).lean(), Work.countDocuments({ user: u._id }), Progress.findOne({ user: u._id }, { done: 1 }).lean()]);
  res.json({ user: person(u), classes: l.map((c) => ({ id: String(c._id), name: c.name, own: String(c.owner) === String(u._id) })), days: days.map((d) => d.day), runs: runs.map((x) => ({ name: x.name, nghe: x.nghe, doc: x.doc, at: x.at })), works, done: Object.keys((p && p.done) || {}).length });
});
// Tài khoản quản trị chỉ sửa được bằng lệnh trên máy chủ, không sửa qua web.
async function target(req) {
  const u = await User.findById(oid(req.params.id, "tài khoản"));
  if (!u) throw loi("Không tìm thấy tài khoản.", 404);
  if (u.role === "admin") throw loi("Không sửa được tài khoản quản trị từ trang web.", 403);
  return u;
}
router.patch("/users/:id", async (req, res) => {
  const u = await target(req), b = req.body || {}, set = {}, inc = {}, viec = [];
  if (b.role !== undefined) {
    if (b.role !== "student" && b.role !== "teacher") throw loi("Vai trò không hợp lệ.");
    if (b.role === "student" && u.role === "teacher") { const n = await Class.countDocuments({ ...OPEN, owner: u._id }); if (n) throw loi(`Giáo viên này đang có ${n} lớp. Xóa các lớp đó trước khi đổi thành học viên.`, 409); }
    set.role = b.role; set.pending = false; viec.push(`Đổi vai trò ${u.email} thành ${VAITRO[b.role]}`);
  }
  if (b.pending !== undefined) { if (b.pending !== false) throw loi("Trạng thái duyệt không hợp lệ."); set.pending = false; viec.push(`Duyệt giáo viên ${u.email}`); }
  if (b.locked !== undefined) {
    if (typeof b.locked !== "boolean") throw loi("Trạng thái khóa không hợp lệ.");
    set.locked = b.locked; set.lockWhy = b.locked ? str(b.why || "", 300, "Lý do") : ""; set.lockAt = b.locked ? new Date() : null;
    if (b.locked) inc.ver = 1; // mở khóa rồi thì phiên cũ vẫn phải đăng nhập lại
    viec.push((b.locked ? "Khóa " : "Mở khóa ") + u.email + (set.lockWhy ? `, lý do: ${set.lockWhy}` : ""));
  }
  if (!viec.length) throw loi("Không có gì để thay đổi.");
  const after = await User.findOneAndUpdate({ _id: u._id, role: { $ne: "admin" } }, { $set: set, $inc: inc }, { returnDocument: "after", runValidators: true }).lean();
  if (!after) throw loi("Không tìm thấy tài khoản.", 404);
  for (const v of viec) await ghi(req.user, v);
  res.json({ user: person(after) });
});
// Mật khẩu tạm chỉ trả về một lần, máy chủ chỉ giữ bản đã mã hóa.
router.post("/users/:id/password", async (req, res) => {
  const u = await target(req), password = "toeic-" + crypto.randomBytes(5).toString("hex");
  await User.updateOne({ _id: u._id, role: { $ne: "admin" } }, { $set: { passwordHash: await bcrypt.hash(password, 10) }, $unset: { resetHash: 1, resetEnd: 1 }, $inc: { ver: 1 } });
  await ghi(req.user, `Tạo mật khẩu tạm cho ${u.email}`);
  res.set("Cache-Control", "no-store").json({ password });
});
router.post("/users/:id/reset-mail", async (req, res) => {
  const u = await target(req);
  if (!thu.ready()) throw loi("Web chưa bật gửi email. Bạn dùng mật khẩu tạm nhé.", 503);
  await guiDatLai(u).catch((e) => { console.error("Gửi email lỗi:", e.message); throw loi("Không gửi được email. Bạn kiểm tra lại cài đặt SMTP.", 503); });
  await ghi(req.user, `Gửi email đặt lại mật khẩu cho ${u.email}`); res.json({ ok: true });
});

/* Lớp và báo cáo */
router.get("/classes", async (req, res) => {
  const f = { ...OPEN }, q = like(req.query.q), page = pageOf(req.query.page), st = req.query.state;
  if (q) f.$or = [{ name: q }, { ownerName: q }, { code: q }];
  if (st === "ended") f.ended = true; if (st === "suspended") f.suspended = true; if (st === "on") Object.assign(f, { ended: { $ne: true }, suspended: { $ne: true } });
  const [l, total] = await Promise.all([Class.find(f, { name: 1, ownerName: 1, code: 1, createdAt: 1, ended: 1, suspended: 1, "members.user": 1 }).sort({ createdAt: -1, _id: 1 }).skip((page - 1) * PAGE).limit(PAGE).lean(), Class.countDocuments(f)]);
  res.json(trang(l.map((c) => ({ id: String(c._id), name: c.name, ownerName: c.ownerName, code: c.code, at: c.createdAt, ended: !!c.ended, suspended: !!c.suspended, members: c.members.length })), total, page));
});
const oneClass = async (req) => { const c = await Class.findOne({ _id: oid(req.params.id, "lớp"), ...OPEN }).lean(); if (!c) throw loi("Không tìm thấy lớp.", 404); return c; };
router.get("/classes/:id", async (req, res) => {
  const c = await oneClass(req), [scores, files] = await Promise.all([Work.countDocuments({ class: c._id }), tep.files().find({ "metadata.classes": String(c._id) }).toArray()]);
  res.json({ class: { id: String(c._id), name: c.name, desc: c.desc, code: c.code, owner: String(c.owner), ownerName: c.ownerName, at: c.createdAt, ended: c.ended, suspended: c.suspended, members: c.members.length, scores, topics: c.topics, posts: c.posts, files: files.map((f) => ({ id: String(f._id), name: f.filename, size: f.length, mime: f.metadata.mime, hidden: !!f.metadata.hidden })) } });
});
const baoGV = async (owner, tieuDe, noiDung) => { const u = await User.findById(owner, { email: 1 }).lean(); if (u && thu.ready()) await thu.send(u.email, tieuDe, noiDung).catch((e) => console.error("Báo giáo viên lỗi:", e.message)); };
router.patch("/classes/:id", async (req, res) => {
  const c = await oneClass(req), b = req.body || {};
  if (typeof b.suspended !== "boolean") throw loi("Trạng thái lớp không hợp lệ.");
  await Class.updateOne({ _id: c._id }, { $set: { suspended: b.suspended } });
  await ghi(req.user, `${b.suspended ? "Tạm khóa" : "Mở lại"} lớp ${c.name} của ${c.ownerName}`);
  if (b.suspended) await baoGV(c.owner, `Lớp ${c.name} đang bị tạm khóa`, `Quản trị viên đã tạm khóa lớp ${c.name}. Học viên chưa xem được nội dung. Bạn liên hệ quản trị viên để biết thêm.`);
  res.json({ ok: true });
});
router.delete("/classes/:id", async (req, res) => { const c = await oneClass(req); await xoa.lop(c._id); await ghi(req.user, `Xóa lớp ${c.name} của ${c.ownerName}`); res.json({ ok: true }); });
router.patch("/files/:id", async (req, res) => {
  const f = await tep.xem(oid(req.params.id, "tệp")), hidden = (req.body || {}).hidden;
  if (!f || f.metadata.media) throw loi("Không tìm thấy tệp.", 404);
  if (typeof hidden !== "boolean") throw loi("Trạng thái tệp không hợp lệ.");
  await tep.files().updateOne({ _id: f._id }, { $set: { "metadata.hidden": hidden } });
  await ghi(req.user, `${hidden ? "Ẩn" : "Hiện lại"} tệp ${f.filename}`);
  if (hidden) await baoGV(f.metadata.owner, "Một tệp của bạn đang bị ẩn", `Quản trị viên đã ẩn tệp ${f.filename}. Học viên không mở được tệp này.`);
  res.json({ ok: true });
});
router.get("/reports", async (req, res) => {
  const open = req.query.open !== "0", f = { open }, page = pageOf(req.query.page);
  if (["lop", "cau"].includes(req.query.kind)) f.kind = req.query.kind;
  const [l, total] = await Promise.all([Report.find(f).sort({ at: -1 }).skip((page - 1) * PAGE).limit(PAGE).lean(), Report.countDocuments(f)]);
  res.json(trang(l.map((x) => ({ id: String(x._id), byName: x.byName, kind: x.kind, class: x.class ? String(x.class) : "", file: x.file || "", fileName: x.fileName || "", bank: x.bank ? String(x.bank) : "", qi: x.qi, title: x.title, text: x.text, open: x.open, result: x.result || "", at: x.at })), total, page));
});
router.post("/reports/:id", async (req, res) => {
  const result = (req.body || {}).result; if (!["Đã xử lý", "Bỏ qua"].includes(result)) throw loi("Kết quả không hợp lệ.");
  const x = await Report.findOneAndUpdate({ _id: oid(req.params.id, "báo cáo"), open: true }, { $set: { open: false, result } }).lean();
  if (!x) throw loi("Báo cáo này đã được xử lý.", 409);
  await ghi(req.user, `${result} báo cáo về ${x.title}`); res.json({ ok: true });
});

/* Kho câu hỏi */
const PARTS = ["1", "2", "3", "4", "5", "6", "7", "np", "tv"], LV = [450, 600, 700, 800, 900], HINH = ["office", "room", "ladder", "cup", "umbrella", "key", "box", "chair", "sitting", "carrying", "climbing", "pointing", "empty", "full", "stacked", "open"];
const mucOf = (v) => { if (!LV.includes(Number(v))) throw loi("Mức điểm cần là 450, 600, 700, 800 hoặc 900."); return Number(v); };
async function mediaOf(v, kinds, what) { if (!v) return ""; if (!(await Media.exists({ _id: oid(v, what), kind: { $in: kinds } }))) throw loi(`Không tìm thấy ${what}.`, 404); return v; }
async function cleanBank(b, old) {
  if (!PARTS.includes(b.part)) throw loi("Part không hợp lệ.");
  const o = { part: b.part, lv: mucOf(b.lv), kind: str(b.kind || "", 80, "Dạng"), form: ["don", "kep", "ba"].includes(b.form) ? b.form : "don", doc: str(b.doc || "", 10000, "Đoạn văn"), state: ["dung", "nhap", "loi"].includes(b.state) ? b.state : "nhap", rieng: b.rieng === true };
  if (b.part === "np") { o.bai = int(b.bai, 1, 99, "Số bài ngữ pháp"); if (!(await goc.get()).bai.some((x) => x.n === o.bai)) throw loi("Không có bài ngữ pháp này."); }
  o.say = list(b.say || [], 40, "Số lời thoại").map((l) => { if (!Array.isArray(l)) throw loi("Lời thoại không hợp lệ."); return [str(l[0] || "", 40, "Người nói"), need(l[1], 1000, "Lời thoại")]; });
  o.pic = HINH.includes(b.pic) ? b.pic : await mediaOf(b.pic, ["hinh"], "hình"); o.au = await mediaOf(b.au, ["am-thanh", "giong"], "âm thanh");
  const n = b.part === "2" || b.part === "np" ? 3 : 4;
  o.qs = list(b.qs, 10, "Số câu").map((q, i) => {
    if (!Array.isArray(q.opts) || q.opts.length !== n) throw loi(`Part này cần ${n} đáp án mỗi câu.`);
    const opts = q.opts.map((t) => need(t, 500, "Đáp án")); if (new Set(opts).size < n) throw loi("Các đáp án cần khác nhau.");
    const c = { type: str(q.type || o.kind, 80, "Dạng câu"), q: b.part === "6" ? str(q.q || "", 1000, "Câu hỏi") : need(q.q, 1000, "Câu hỏi"), opts, ans: int(q.ans, 0, n - 1, "Đáp án đúng"), ex: str(q.ex || "", 1000, "Giải thích") };
    const cu = old && old.qs[i], giu = cu && cu.q === c.q && cu.ans === c.ans; return { ...c, tries: giu ? cu.tries : 0, right: giu ? cu.right : 0 };
  });
  if (!o.qs.length) throw loi("Cần ít nhất một câu hỏi.");
  if (["1", "2", "5", "np", "tv"].includes(b.part) && o.qs.length > 1) throw loi("Part này mỗi mục chỉ có một câu.");
  if (b.part === "1" && !o.pic) throw loi("Part 1 cần một hình.");
  if ((b.part === "3" || b.part === "4") && !o.say.length && !o.au) throw loi("Phần nghe cần lời đọc hoặc âm thanh.");
  if ((b.part === "6" || b.part === "7") && !o.doc) throw loi("Part này cần đoạn văn.");
  if (b.part === "6") o.qs.forEach((_, i) => { if (!o.doc.includes(`(${i + 1})`)) throw loi(`Đoạn văn thiếu chỗ trống (${i + 1}).`); });
  if (b.part === "1") o.say = o.qs[0].opts.map((t, i) => ["ABCD"[i], t]);
  if (b.part === "2") o.say = [["", o.qs[0].q], ...o.qs[0].opts.map((t, i) => ["ABC"[i], t])];
  return o;
}
const bankRa = (s, bao) => ({ id: String(s._id), part: s.part, lv: s.lv, kind: s.kind, form: s.form, bai: s.bai, doc: s.doc, say: s.say, pic: s.pic, au: s.au, state: s.state, rieng: s.rieng, bao: bao || 0, qs: s.qs });
router.get("/bank", async (req, res) => {
  const f = {}, q = like(req.query.q), page = pageOf(req.query.page), part = req.query.part, st = req.query.state, baoCao = await Report.aggregate([{ $match: { kind: "cau", open: true } }, { $group: { _id: "$bank", n: { $sum: 1 } } }]);
  if (part === "nghe") f.part = { $in: ["1", "2", "3", "4"] }; else if (part === "doc") f.part = { $in: ["5", "6", "7"] }; else if (PARTS.includes(part)) f.part = part;
  if (LV.includes(+req.query.lv)) f.lv = +req.query.lv;
  if (st === "loi") f.$and = [{ $or: [{ state: "loi" }, { _id: { $in: baoCao.map((x) => x._id) } }] }]; else if (["dung", "nhap"].includes(st)) f.state = st;
  if (q) f.$or = [{ "qs.q": q }, { "qs.opts": q }, { doc: q }, { kind: q }];
  const [l, total] = await Promise.all([Bank.find(f).sort({ _id: -1 }).skip((page - 1) * PAGE).limit(PAGE).lean(), Bank.countDocuments(f)]), n = new Map(baoCao.map((x) => [String(x._id), x.n]));
  res.json(trang(l.map((s) => bankRa(s, n.get(String(s._id)))), total, page));
});
router.get("/bank/:id", async (req, res) => { const s = await Bank.findById(oid(req.params.id, "câu hỏi")).lean(); if (!s) throw loi("Không tìm thấy câu hỏi.", 404); res.json({ item: bankRa(s) }); });
router.post("/bank", async (req, res) => { const s = await Bank.create(await cleanBank(req.body || {})); await ghi(req.user, `Thêm câu Part ${s.part}: ${s.qs[0].q.slice(0, 80)}`); res.status(201).json({ item: bankRa(s.toObject()) }); });
// Nhập nhiều câu một lần. Có dòng sai thì không nhập dòng nào và báo rõ dòng.
router.post("/bank-import", async (req, res) => {
  const l = list((req.body || {}).list, 500, "Số dòng"), out = [];
  for (let i = 0; i < l.length; i++) { try { if (l[i].part !== "5" && l[i].part !== "np" && l[i].part !== "tv" && l[i].part !== "2") throw loi("Chỉ nhập được Part 2, Part 5, ngữ pháp và từ vựng test."); out.push(await cleanBank(l[i])); } catch (e) { throw e.expose ? loi(`Dòng ${i + 1}: ${e.message}`) : e; } }
  if (!out.length) throw loi("Chưa có dòng nào."); await Bank.insertMany(out); await ghi(req.user, `Nhập ${out.length} câu hỏi`); res.status(201).json({ n: out.length });
});
router.put("/bank/:id", async (req, res) => {
  const old = await Bank.findById(oid(req.params.id, "câu hỏi")).lean(); if (!old) throw loi("Không tìm thấy câu hỏi.", 404);
  const o = await cleanBank(req.body || {}, old);
  if ((o.part !== old.part || o.qs.length !== old.qs.length) && (await Exam.exists({ sets: old._id }) || await Run.exists({ sets: old._id }))) throw loi("Câu này đang nằm trong đề nên không đổi Part hay số câu được.", 409);
  const s = await Bank.findByIdAndUpdate(old._id, { $set: o, ...(o.bai ? {} : { $unset: { bai: 1 } }) }, { returnDocument: "after", runValidators: true }).lean();
  await ghi(req.user, `Sửa câu Part ${s.part}: ${s.qs[0].q.slice(0, 80)}`); res.json({ item: bankRa(s) });
});
router.delete("/bank/:id", async (req, res) => {
  const id = oid(req.params.id, "câu hỏi");
  if (await Exam.exists({ sets: id }) || await Run.exists({ sets: id })) throw loi("Câu này đang nằm trong đề hoặc bài đã thi. Bạn chuyển sang nháp thay vì xóa nhé.", 409);
  const s = await Bank.findByIdAndDelete(id).lean(); if (!s) throw loi("Không tìm thấy câu hỏi.", 404);
  await Report.deleteMany({ bank: id }); await ghi(req.user, `Xóa câu Part ${s.part}: ${s.qs[0].q.slice(0, 80)}`); res.json({ ok: true });
});
/* Mất gốc */
const demCau = async () => Object.fromEntries((await Bank.aggregate([{ $match: { part: "np", state: "dung" } }, { $group: { _id: "$bai", n: { $sum: 1 } } }])).map((x) => [x._id, x.n]));
router.get("/goc", async (req, res) => { const [g, cau] = await Promise.all([goc.get(), demCau()]); res.json({ goc: g, cau }); });
router.put("/goc/:phan", async (req, res) => {
  const b = req.body || {}, k = req.params.phan;
  if (k === "bai" && Array.isArray(b.list)) { const giu = new Set(b.list.map((x) => x && x.n)); for (const x of (await goc.get()).bai) if (!giu.has(x.n)) { const n = await Bank.countDocuments({ part: "np", bai: x.n }); if (n) throw loi(`Bài “${x.t}” còn ${n} câu luyện. Xóa các câu đó trước, hoặc tắt hiện bài.`, 409); } }
  const g = await goc.save(k, b.list, b.rev); await ghi(req.user, `Sửa phần mất gốc: ${goc.PHAN[k]}`); res.json({ goc: g, cau: await demCau() });
});
router.get("/goc/bai/:n", async (req, res) => { const l = await Bank.find({ part: "np", bai: int(req.params.n, 1, 99, "Mã bài") }).sort({ _id: 1 }).limit(200).lean(); res.json({ list: l.map((s) => bankRa(s)) }); });

/* Từ vựng */
const cleanWord = (b) => ({ w: need(b.w, 80, "Từ"), pos: str(b.pos || "", 20, "Loại từ"), m: need(b.m, 200, "Nghĩa"), ex: str(b.ex || "", 300, "Ví dụ"), vi: str(b.vi || "", 300, "Câu dịch"), lv: mucOf(b.lv), cum: b.cum === true });
const wordRa = (w) => ({ id: String(w._id), n: w.n, w: w.w, pos: w.pos, m: w.m, ex: w.ex, vi: w.vi, lv: w.lv, cum: w.cum });
async function themTu(l) { for (let i = 0; ; i++) { const top = await Word.findOne().sort({ n: -1 }).lean(), n = top ? top.n + 1 : 0; if (n + l.length > 99999) throw loi("Kho từ đã đầy."); try { return await Word.insertMany(l.map((w, k) => ({ ...w, n: n + k }))); } catch (e) { if (e.code !== 11000 || i > 3) throw e; } } }
router.get("/words", async (req, res) => {
  const f = {}, q = like(req.query.q), page = pageOf(req.query.page); if (q) f.$or = [{ w: q }, { m: q }]; if (LV.includes(+req.query.lv)) f.lv = +req.query.lv; if (req.query.cum) f.cum = req.query.cum === "1";
  const [l, total] = await Promise.all([Word.find(f).sort({ n: -1 }).skip((page - 1) * PAGE).limit(PAGE).lean(), Word.countDocuments(f)]); res.json(trang(l.map(wordRa), total, page));
});
router.post("/words", async (req, res) => {
  const l = list((req.body || {}).list, 1000, "Số từ").map((w, i) => { try { return cleanWord(w); } catch (e) { throw e.expose ? loi(`Dòng ${i + 1}: ${e.message}`) : e; } });
  if (!l.length) throw loi("Chưa có từ nào."); await themTu(l); await ghi(req.user, l.length > 1 ? `Nhập ${l.length} từ vựng` : `Thêm từ ${l[0].w}`); res.status(201).json({ n: l.length });
});
router.put("/words/:id", async (req, res) => { const w = await Word.findByIdAndUpdate(oid(req.params.id, "từ"), { $set: cleanWord(req.body || {}) }, { returnDocument: "after" }).lean(); if (!w) throw loi("Không tìm thấy từ.", 404); await ghi(req.user, `Sửa từ ${w.w}`); res.json({ item: wordRa(w) }); });
router.delete("/words/:id", async (req, res) => { const w = await Word.findByIdAndDelete(oid(req.params.id, "từ")).lean(); if (!w) throw loi("Không tìm thấy từ.", 404); await ghi(req.user, `Xóa từ ${w.w}`); res.json({ ok: true }); });

/* Âm thanh và hình */
router.get("/media", async (req, res) => {
  const f = {}, q = like(req.query.q); if (q) f.name = q; if (["am-thanh", "hinh", "giong"].includes(req.query.kind)) f.kind = req.query.kind;
  const l = await Media.find(f).sort({ _id: -1 }).limit(300).lean(), ids = l.map((m) => String(m._id)), g = await goc.get(), dung = await Bank.find({ $or: [{ pic: { $in: ids } }, { au: { $in: ids } }] }, { pic: 1, au: 1 }).lean();
  res.json({ list: l.map((m) => ({ id: String(m._id), name: m.name, kind: m.kind, file: m.file ? String(m.file) : "", size: m.size || 0, text: m.text || "", voice: m.voice || "", used: g.tu.filter((x) => x.pic === String(m._id)).length + dung.filter((s) => s.pic === String(m._id) || s.au === String(m._id)).length })) });
});
router.post("/media/voice", async (req, res) => {
  const b = req.body || {}; if (!["en-US", "en-GB", "en-AU"].includes(b.voice)) throw loi("Giọng đọc không hợp lệ.");
  const m = await Media.create({ name: need(b.name, 120, "Tên"), kind: "giong", text: need(b.text, 3000, "Chữ cần đọc"), voice: b.voice }); await ghi(req.user, `Tạo giọng đọc ${m.name}`); res.status(201).json({ ok: true });
});
router.delete("/media/:id", async (req, res) => {
  const id = oid(req.params.id, "tệp"); if (await Bank.exists({ $or: [{ pic: id }, { au: id }] }) || (await goc.get()).tu.some((x) => x.pic === id)) throw loi("Tệp này đang được dùng trong câu hỏi.", 409);
  const m = await Media.findByIdAndDelete(id).lean(); if (!m) throw loi("Không tìm thấy tệp.", 404); if (m.file) await tep.xoa(m.file); await ghi(req.user, `Xóa ${m.name}`); res.json({ ok: true });
});

/* Đề thi. Đề mini và đề đầy đủ phải đủ số câu từng Part mới mở được. */
const CAN = { mini: { 1: 3, 2: 14, 3: 18, 4: 15, 5: 16, 6: 8, 7: 26 }, day: { 1: 6, 2: 25, 3: 39, 4: 30, 5: 30, 6: 16, 7: 54 } };
const examRa = (e, sets) => ({ id: String(e._id), name: e.name, min: e.min, kind: e.kind, open: e.open, need: CAN[e.kind] || null, parts: dem(sets), sets: e.sets.map(String) });
router.get("/exams", async (req, res) => {
  const l = await Exam.find().sort({ createdAt: 1 }).lean(), m = new Map((await Bank.find({ _id: { $in: l.flatMap((e) => e.sets) } }, { part: 1, "qs.q": 1 }).lean()).map((s) => [String(s._id), s]));
  const runs = new Map((await Run.aggregate([{ $match: { done: true } }, { $group: { _id: "$exam", n: { $sum: 1 } } }])).map((x) => [String(x._id), x.n]));
  res.json({ list: l.map((e) => ({ ...examRa(e, e.sets.map((i) => m.get(String(i))).filter(Boolean)), runs: runs.get(String(e._id)) || 0 })) });
});
router.get("/exams/:id", async (req, res) => { const e = await Exam.findById(oid(req.params.id, "đề thi")).lean(); if (!e) throw loi("Không tìm thấy đề thi.", 404); const s = await theoThuTu(e.sets); res.json({ exam: examRa(e, s), items: s.map((x) => bankRa(x)) }); });
async function cleanExam(b, id) {
  const kind = ["vao", "mini", "day", "tudo"].includes(b.kind) ? b.kind : "tudo", raw = Array.isArray(b.sets) ? b.sets : []; if (raw.length > 300) throw loi("Đề có nhiều mục quá.");
  const sets = await theoThuTu([...new Set(raw.map((x) => oid(x, "câu hỏi")))]), thu = { tv: 0, 1: 1, 2: 2, 3: 3, 4: 4, 5: 5, 6: 6, 7: 7 };
  if (sets.some((s) => s.part === "np")) throw loi("Câu ngữ pháp nền không dùng trong đề thi.");
  sets.sort((x, y) => thu[x.part] - thu[y.part]);
  const o = { name: need(b.name, 120, "Tên đề"), kind, min: int(b.min, 5, 240, "Thời gian (phút)"), open: b.open === true, sets: sets.map((s) => s._id) }, co = dem(sets);
  if (o.open) {
    if (!sets.length) throw loi("Đề chưa có câu nào nên chưa mở được.");
    const xau = sets.filter((s) => s.state !== "dung").length; if (xau) throw loi(`Còn ${xau} mục đang nháp hoặc bị lỗi nên chưa mở được.`);
    const thieu = Object.entries(CAN[kind] || {}).filter(([p, n]) => (co[p] || 0) !== n); if (thieu.length) throw loi("Chưa đúng số câu: " + thieu.map(([p, n]) => `Part ${p} có ${co[p] || 0}, cần ${n}`).join("; ") + ".");
    if (kind === "vao" && await Exam.exists({ kind: "vao", open: true, _id: { $ne: id } })) throw loi("Chỉ một Test thử được mở. Bạn đóng bài cũ trước nhé.", 409);
  }
  return [o, sets];
}
router.post("/exams", async (req, res) => { const [o, s] = await cleanExam(req.body || {}, null), e = await Exam.create(o); await ghi(req.user, `Tạo đề ${e.name}`); res.status(201).json({ exam: examRa(e, s) }); });
router.put("/exams/:id", async (req, res) => { const id = oid(req.params.id, "đề thi"), [o, s] = await cleanExam(req.body || {}, id), e = await Exam.findByIdAndUpdate(id, { $set: o }, { returnDocument: "after" }).lean(); if (!e) throw loi("Không tìm thấy đề thi.", 404); await ghi(req.user, `Sửa đề ${e.name}, ${e.open ? "đang mở" : "đang đóng"}`); res.json({ exam: examRa(e, s) }); });
router.delete("/exams/:id", async (req, res) => { const e = await Exam.findByIdAndDelete(oid(req.params.id, "đề thi")).lean(); if (!e) throw loi("Không tìm thấy đề thi.", 404); await ghi(req.user, `Xóa đề ${e.name}`); res.json({ ok: true }); });

/* Cài đặt, nhật ký */
router.get("/settings", async (req, res) => res.json({ settings: await caiDat.get(), email: thu.ready() }));
router.put("/settings", async (req, res) => {
  const b = req.body || {}, thang = (v, what) => { if (!Array.isArray(v) || v.length !== 11) throw loi(`${what} cần 11 mốc.`); const l = v.map((x) => int(x, 5, 495, what)); if (l.some((x, i) => x % 5 || (i && x < l[i - 1]))) throw loi(`${what} phải tăng dần và chia hết cho 5.`); return l; };
  const data = { khachCau: int(b.khachCau, 1, 25, "Số câu khách làm thử"), khachThe: int(b.khachThe, 1, 50, "Số thẻ khách tạo thử"), tepMB: int(b.tepMB, 1, 20, "Dung lượng tệp (MB)"), dichKyTu: int(b.dichKyTu, 50, 2000, "Độ dài đoạn dịch"), dangKy: b.dangKy === true, duyetGV: b.duyetGV === true, scaleNghe: thang(b.scaleNghe, "Bảng điểm Nghe"), scaleDoc: thang(b.scaleDoc, "Bảng điểm Đọc") };
  const s = await caiDat.save(data); await ghi(req.user, "Sửa cài đặt chung"); res.json({ settings: s });
});
router.get("/logs", async (req, res) => {
  const f = {}, q = like(req.query.q), page = pageOf(req.query.page), D = /^\d{4}-\d{2}-\d{2}$/; if (q) f.$or = [{ name: q }, { text: q }];
  const a = D.test(req.query.from) && new Date(req.query.from + "T00:00:00"), z = D.test(req.query.to) && new Date(req.query.to + "T23:59:59.999");
  if ((a && !isNaN(a)) || (z && !isNaN(z))) f.at = { ...(a && !isNaN(a) ? { $gte: a } : {}), ...(z && !isNaN(z) ? { $lte: z } : {}) };
  const [l, total] = await Promise.all([Log.find(f).sort({ at: -1 }).skip((page - 1) * PAGE).limit(PAGE).lean(), Log.countDocuments(f)]); res.json(trang(l.map((x) => ({ name: x.name, text: x.text, at: x.at })), total, page));
});
module.exports = router;
