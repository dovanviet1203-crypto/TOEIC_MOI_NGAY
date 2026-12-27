const crypto = require("crypto"), express = require("express"), bcrypt = require("bcryptjs");
const User = require("../models/User"), Progress = require("../models/Progress"), Class = require("../models/Class"), { Work } = require("../models");
const { loi, need } = require("../lib/loi"), thu = require("../lib/thu"), caiDat = require("../lib/cai-dat"), xoa = require("../lib/xoa");
const EMAIL = /^[^\s@]+@[^\s@]+\.[^\s@]+$/;
const sha = (s) => crypto.createHash("sha256").update(s).digest("hex");
const matKhau = (p) => { if (typeof p !== "string" || p.length < 6 || p.length > 200) throw loi("Mật khẩu cần ít nhất 6 ký tự."); return p; };
// Tạo đường dẫn đặt lại mật khẩu, dùng được 30 phút và một lần
async function guiDatLai(user) {
  const token = crypto.randomBytes(32).toString("hex");
  await User.updateOne({ _id: user._id }, { $set: { resetHash: sha(token), resetEnd: new Date(Date.now() + 30 * 6e4) } });
  await thu.send(user.email, "Đặt lại mật khẩu TOEIC mỗi ngày", `Chào ${user.name},\n\nBấm vào đường dẫn sau để đặt mật khẩu mới (dùng được trong 30 phút):\n${thu.url}/#/dat-lai/${token}\n\nNếu bạn không yêu cầu, hãy bỏ qua email này.`);
}
function router({ auth, sign, authLimit }) {
  const r = express.Router();
  r.get("/config", async (req, res) => { const c = await caiDat.get(); res.json({ khachCau: c.khachCau, khachThe: c.khachThe, tepMB: c.tepMB, dichKyTu: c.dichKyTu, dangKy: c.dangKy, duyetGV: c.duyetGV, email: thu.ready(), dich: process.env.DICH !== "tat" }); });
  r.post("/auth/register", authLimit, async (req, res) => {
    const { name, email, password, goal, role = "student" } = req.body || {}, c = await caiDat.get();
    if (!c.dangKy) throw loi("Web đang tạm ngừng nhận đăng ký mới.", 403);
    const ten = need(name, 80, "Họ tên");
    if (typeof email !== "string" || !EMAIL.test(email) || email.length > 200) throw loi("Email chưa đúng định dạng.");
    matKhau(password);
    if (role !== "student" && role !== "teacher") throw loi("Vai trò không hợp lệ.");
    const g = goal === "" || goal == null ? undefined : Number(goal);
    if (g !== undefined && !(g >= 10 && g <= 990)) throw loi("Điểm TOEIC từ 10 đến 990.");
    if (await User.exists({ email: email.toLowerCase().trim() })) throw loi("Email này đã được đăng ký.", 409);
    const user = await User.create({ name: ten, email, passwordHash: await bcrypt.hash(password, 10), goal: g, role, pending: role === "teacher" && c.duyetGV });
    await Progress.create({ user: user._id, days: {} });
    res.status(201).json({ token: sign(user), user: user.toPublic() });
  });
  r.post("/auth/login", authLimit, async (req, res) => {
    const { email, password } = req.body || {};
    if (typeof email !== "string" || typeof password !== "string") throw loi("Thiếu email hoặc mật khẩu.");
    const user = await User.findOne({ email: email.toLowerCase().trim() });
    if (!user || !(await bcrypt.compare(password, user.passwordHash))) throw loi("Email hoặc mật khẩu không đúng.", 401);
    if (user.locked) throw loi("Tài khoản đã bị khóa. Bạn liên hệ quản trị viên nhé.", 403);
    res.json({ token: sign(user), user: user.toPublic() });
  });
  // Luôn trả lời giống nhau, để người lạ không dò được email nào đã đăng ký
  r.post("/auth/forgot", authLimit, async (req, res) => {
    if (!thu.ready()) throw loi("Web chưa bật gửi email. Bạn nhờ quản trị viên đặt lại mật khẩu nhé.", 503);
    const e = (req.body || {}).email;
    if (typeof e !== "string" || !EMAIL.test(e)) throw loi("Email chưa đúng định dạng.");
    res.json({ ok: true });
    const user = await User.findOne({ email: e.toLowerCase().trim(), locked: { $ne: true } });
    if (user) guiDatLai(user).catch((x) => console.error("Gửi email lỗi:", x.message));
  });
  r.post("/auth/reset", authLimit, async (req, res) => {
    const { token, password } = req.body || {};
    if (typeof token !== "string" || !/^[a-f0-9]{64}$/.test(token)) throw loi("Đường dẫn không đúng hoặc đã hết hạn.");
    const user = await User.findOneAndUpdate({ resetHash: sha(token), resetEnd: { $gt: new Date() } }, { $set: { passwordHash: await bcrypt.hash(matKhau(password), 10) }, $unset: { resetHash: 1, resetEnd: 1 }, $inc: { ver: 1 } }, { returnDocument: "after" });
    if (!user) throw loi("Đường dẫn không đúng hoặc đã hết hạn.");
    if (user.locked) throw loi("Tài khoản đã bị khóa.", 403);
    res.json({ token: sign(user), user: user.toPublic() });
  });
  r.get("/me", auth, (req, res) => res.json({ user: req.user.toPublic() }));
  r.put("/me/password", authLimit, auth, async (req, res) => {
    const { old, password } = req.body || {};
    if (typeof old !== "string" || !(await bcrypt.compare(old, req.user.passwordHash))) throw loi("Mật khẩu hiện tại không đúng.");
    const user = await User.findOneAndUpdate({ _id: req.user._id, passwordHash: req.user.passwordHash }, { $set: { passwordHash: await bcrypt.hash(matKhau(password), 10) }, $unset: { resetHash: 1, resetEnd: 1 }, $inc: { ver: 1 } }, { returnDocument: "after" });
    if (!user) throw loi("Mật khẩu vừa được đổi ở nơi khác. Bạn đăng nhập lại nhé.", 409);
    res.json({ token: sign(user) });
  });
  r.patch("/me", auth, async (req, res) => {
    const b = req.body || {}, set = {}, u = req.user;
    if (b.name !== undefined) set.name = need(b.name, 80, "Họ tên");
    if (b.email !== undefined && String(b.email).toLowerCase().trim() !== u.email) {
      if (typeof b.email !== "string" || !EMAIL.test(b.email) || b.email.length > 200) throw loi("Email chưa đúng định dạng.");
      if (typeof b.password !== "string" || !(await bcrypt.compare(b.password, u.passwordHash))) throw loi("Đổi email cần nhập đúng mật khẩu hiện tại.", 403);
      set.email = b.email.toLowerCase().trim();
      if (await User.exists({ email: set.email })) throw loi("Email này đã được đăng ký.", 409);
    }
    if (b.avatar !== undefined) { if (b.avatar !== "" && (typeof b.avatar !== "string" || b.avatar.length > 60000 || !/^data:image\/jpeg;base64,[A-Za-z0-9+/=]+$/.test(b.avatar))) throw loi("Ảnh không hợp lệ."); set.avatar = b.avatar; }
    if (b.remind !== undefined) {
      if (b.remind !== "" && !/^([01]\d|2[0-3]):[0-5]\d$/.test(b.remind)) throw loi("Giờ nhắc không hợp lệ.");
      if (b.remind && !thu.ready()) throw loi("Web chưa bật gửi email nên chưa nhắc học được.", 503);
      set.remind = b.remind;
    }
    const user = await User.findByIdAndUpdate(u._id, { $set: set }, { returnDocument: "after", runValidators: true });
    if (set.name) await Promise.all([Class.updateMany({ owner: u._id }, { $set: { ownerName: set.name } }), Class.updateMany({ "members.user": u._id }, { $set: { "members.$[m].name": set.name } }, { arrayFilters: [{ "m.user": u._id }] }), Class.updateMany({ "waiting.user": u._id }, { $set: { "waiting.$[m].name": set.name } }, { arrayFilters: [{ "m.user": u._id }] }), Work.updateMany({ user: u._id }, { $set: { name: set.name } })]);
    res.json({ user: user.toPublic() });
  });
  r.delete("/me", authLimit, auth, async (req, res) => {
    const u = req.user;
    if (typeof (req.body || {}).password !== "string" || !(await bcrypt.compare(req.body.password, u.passwordHash))) throw loi("Mật khẩu hiện tại không đúng.");
    if (u.role === "admin") throw loi("Tài khoản quản trị không xóa được trên web.", 403);
    if (await Class.exists({ owner: u._id, self: false, ended: false, "members.0": { $exists: true } })) throw loi("Bạn đang có lớp còn học viên. Kết thúc hoặc xóa lớp trước nhé.", 409);
    await xoa.nguoi(u._id);
    res.json({ ok: true });
  });
  return r;
}
// Mỗi phút xem ai đến giờ nhắc mà hôm nay chưa học
async function nhacHoc(ngay) {
  if (!thu.ready()) return;
  const d = new Date(), t = String(d.getHours()).padStart(2, "0") + ":" + String(d.getMinutes()).padStart(2, "0"), day = ngay(d), dau = new Date(d.getFullYear(), d.getMonth(), d.getDate());
  for (const u of await User.find({ remind: { $ne: "", $lte: t }, remindDay: { $ne: day }, locked: { $ne: true } }).limit(200)) {
    const old = await User.findOneAndUpdate({ _id: u._id, remindDay: { $ne: day } }, { $set: { remindDay: day } });
    if (!old || !u.remind || (u.lastAt && u.lastAt >= dau)) continue;
    await thu.send(u.email, "Đến giờ học TOEIC rồi", `Chào ${u.name},\n\nHôm nay bạn chưa học. Mở web làm 8 từ và 5 câu nhé:\n${thu.url}\n\nMuốn tắt nhắc học, bạn vào Hồ sơ.`).catch((e) => console.error("Nhắc học lỗi:", e.message));
  }
}
module.exports = { router, guiDatLai, nhacHoc };
