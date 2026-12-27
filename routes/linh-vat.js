// Linh vật: cá thưởng, cửa hàng, cho ăn. Máy chủ tự tính phần thưởng từ tiến độ đã lưu, không nhận số cá từ trình duyệt.
const express = require("express"), Progress = require("../models/Progress"), Class = require("../models/Class"), { Pet, Run, Work, Seen } = require("../models");
const { loi, need } = require("../lib/loi"), T = require("../public/thuong"), r = express.Router();
const tuDo = (req) => req.user.role !== "student"; // giáo viên và quản trị dùng mọi món, không cần cá
const ra = (p, req) => ({ name: p.name, look: { ...T.MAC, ...p.look }, own: p.own, fish: p.fish, total: p.total, an: p.an, free: tuDo(req) });
async function cua(req) {
  const p = await Pet.findOne({ user: req.userId }).lean(); if (p) return p;
  try { return (await Pet.create({ user: req.user._id })).toObject(); } catch (e) { if (e.code !== 11000) throw e; return Pet.findOne({ user: req.userId }).lean(); }
}
r.get("/", async (req, res) => res.json({ pet: ra(await cua(req), req) }));
// Cộng cá cho mọi việc đã làm mà chưa được thưởng
r.post("/nhan", async (req, res) => {
  let p = await cua(req); if (tuDo(req)) return res.json({ pet: ra(p, req), moi: [] });
  const u = req.user._id, [g, runs, works, seen] = await Promise.all([Progress.findOne({ user: u }, { days: 1, "space.gr": 1 }).lean(), Run.find({ user: u, done: true, wrong: { $exists: true } }, { kind: 1, name: 1, picks: 1, exam: 1 }).lean(), Work.find({ user: u }, { class: 1, item: 1, title: 1, ok: 1, n: 1, thi: 1 }).lean(), Seen.find({ user: u, key: { $not: /^[a-f0-9]{24}$/ } }, { class: 1, key: 1 }).lean()]);
  const bai = new Map(); for (const w of works) { const id = `${w.class}:${w.item}`, b = bai.get(id) || { id, name: w.title, thi: !!w.thi }; b.het = b.het || (w.n > 0 && w.ok >= w.n); bai.set(id, b); }
  const con = seen.filter((s) => !p.got.includes(`bai:${s.class}:${s.key}`)); // chỉ tra tên của bài chưa thưởng
  if (con.length) { const l = await Class.find({ _id: { $in: con.map((s) => s.class) } }, { "topics.items.id": 1, "topics.items.name": 1 }).lean(), ten = new Map(l.flatMap((c) => c.topics.flatMap((t) => t.items.map((x) => [`${c._id}:${x.id}`, x.name])))); for (const s of con) { const id = `${s.class}:${s.key}`; if (ten.has(id) && !bai.has(id)) bai.set(id, { id, name: ten.get(id) }); } }
  // Bài thi phải trả lời ít nhất một nửa mới được thưởng, và mỗi đề chỉ thưởng một lần
  const de = new Map(); for (const x of runs) if (Object.keys(x.picks || {}).length >= (x.kind === "vao" ? 10 : 20)) de.set(String(x.exam), { id: String(x.exam), kind: x.kind, name: x.name });
  const moi = [], co = new Set(p.got);
  for (const [k, n, loiNoi] of T.dat({ days: (g && g.days) || {}, gr: (g && g.space && g.space.gr) || {}, nay: req.app.locals.ngay(new Date()), runs: [...de.values()], bai: [...bai.values()] })) {
    if (co.has(k)) continue; const a = await Pet.findOneAndUpdate({ user: u, got: { $ne: k } }, { $push: { got: k }, $inc: { fish: n, total: n } }, { returnDocument: "after" }).lean(); if (a) { p = a; moi.push({ n, t: loiNoi }); }
  }
  res.json({ pet: ra(p, req), moi });
});
r.post("/mua", async (req, res) => {
  const { o, id } = req.body || {}, m = Object.hasOwn(T.DO, String(o)) && Object.hasOwn(T.DO[o], String(id)) && T.DO[o][id]; if (!m) throw loi("Không có món này.", 404);
  const k = `${o}:${id}`, p = await cua(req); if (tuDo(req) || !m[1] || p.own.includes(k)) throw loi("Bạn đã có món này rồi.", 409);
  const a = await Pet.findOneAndUpdate({ _id: p._id, own: { $ne: k }, fish: { $gte: m[1] } }, { $push: { own: k }, $inc: { fish: -m[1] }, $set: { [`look.${o}`]: id } }, { returnDocument: "after" }).lean();
  if (!a) throw loi(`Cần ${m[1]} cá, bạn đang có ${p.fish}. Học thêm để nhận cá nhé.`, 409); res.json({ pet: ra(a, req) });
});
r.put("/", async (req, res) => {
  const b = req.body || {}, p = await cua(req), set = {};
  if (b.name !== undefined) set.name = need(b.name, 20, "Tên mèo");
  for (const [o, id] of Object.entries(b.look && typeof b.look === "object" ? b.look : {})) {
    if (o === "rieng") { if (!/^#[0-9a-f]{6}$/i.test(id)) throw loi("Màu không hợp lệ."); set["look.rieng"] = id.toLowerCase(); continue; }
    if (!Object.hasOwn(T.DO, o)) throw loi("Không có món này.", 404);
    if (id === "" && !T.BUOC.includes(o)) { set[`look.${o}`] = ""; continue; }
    const m = Object.hasOwn(T.DO[o], String(id)) && T.DO[o][id]; if (!m) throw loi("Không có món này.", 404);
    if (m[1] && !tuDo(req) && !p.own.includes(`${o}:${id}`)) throw loi("Bạn chưa có món này.", 403); set[`look.${o}`] = id;
  }
  res.json({ pet: ra(Object.keys(set).length ? await Pet.findByIdAndUpdate(p._id, { $set: set }, { returnDocument: "after" }).lean() : p, req) });
});
r.post("/an", async (req, res) => {
  const p = await cua(req), gia = tuDo(req) ? 0 : T.AN, a = await Pet.findOneAndUpdate({ _id: p._id, fish: { $gte: gia } }, { $inc: { fish: -gia, an: 1 } }, { returnDocument: "after" }).lean();
  if (!a) throw loi(`Cần ${T.AN} cá để cho ăn. Học thêm để nhận cá nhé.`, 409); res.json({ pet: ra(a, req), lon: T.cap(a.an) > T.cap(p.an) });
});
module.exports = r;
