const express = require("express"), Class = require("../models/Class"), { Seen, Media } = require("../models");
const { loi, need, oid } = require("../lib/loi"), tep = require("../lib/tep"), caiDat = require("../lib/cai-dat");
const r = express.Router();
// Gửi nguyên nội dung tệp. Tên và lớp nằm trong header vì tên có dấu.
r.post("/", async (req, res, next) => { const c = await caiDat.get(); req.max = c.tepMB; express.raw({ type: () => true, limit: c.tepMB * 1024 * 1024 })(req, res, (e) => (e ? next(e.type === "entity.too.large" ? loi(`Tệp quá lớn, tối đa ${c.tepMB} MB.`, 413) : e) : next())); }, async (req, res) => {
  let name; try { name = need(decodeURIComponent(req.headers["x-ten"] || ""), 200, "Tên tệp").replace(/[\\/\u0000-\u001f]/g, "_"); } catch { throw loi("Tên tệp không hợp lệ."); }
  const cls = req.headers["x-lop"];
  if (cls) { if (!(await Class.exists({ _id: oid(cls, "lớp"), owner: req.userId }))) throw loi("Không tìm thấy lớp.", 404); } else if (req.user.role !== "admin") throw loi("Chỉ chủ lớp tải tệp lên được.", 403);
  const f = await tep.luu({ name, buf: req.body, owner: req.userId, cls, media: !cls });
  if (!cls) {
    if (!/^(image|audio)\//.test(f.mime)) { await tep.xoa(f.id); throw loi("Kho này chỉ nhận ảnh và âm thanh."); }
    return res.status(201).json({ media: await Media.create({ name, kind: f.mime.startsWith("image/") ? "hinh" : "am-thanh", file: f.id, size: f.size }) });
  }
  res.status(201).json({ file: f });
});
r.get("/:id", async (req, res) => {
  const f = await tep.xem(oid(req.params.id, "tệp")), m = f && f.metadata;
  if (!f) throw loi("Không tìm thấy tệp.", 404);
  const boss = req.user.role === "admin" || m.owner === req.userId;
  if (!boss && !m.media) {
    const c = await Class.findOne({ _id: { $in: m.classes }, "members.user": req.userId, suspended: false }, { _id: 1 }).lean();
    if (!c) throw loi("Không tìm thấy tệp.", 404);
    if (m.hidden) throw loi("Tệp này đang bị quản trị viên ẩn.", 403);
    await Seen.updateOne({ class: c._id, user: req.userId, key: String(f._id) }, { $setOnInsert: { at: new Date() } }, { upsert: true }).catch(() => { });
  }
  res.set({ "Content-Type": m.mime, "Content-Length": String(f.length), "X-Content-Type-Options": "nosniff", "Content-Disposition": "attachment", "Cache-Control": "private, max-age=3600" });
  tep.bucket().openDownloadStream(f._id).on("error", () => res.destroy()).pipe(res);
});
r.delete("/:id", async (req, res) => {
  const f = await tep.xem(oid(req.params.id, "tệp"));
  if (!f || f.metadata.media || f.metadata.owner !== req.userId) throw loi("Không tìm thấy tệp.", 404);
  const cls = String(req.query.lop || "");
  if (f.metadata.classes.some((c) => c !== cls)) await tep.files().updateOne({ _id: f._id }, { $pull: { "metadata.classes": cls } }); else await tep.xoa(f._id);
  res.json({ ok: true });
});
module.exports = r;
