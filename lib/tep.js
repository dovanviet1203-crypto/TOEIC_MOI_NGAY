// Tệp tải lên, lưu trong MongoDB (GridFS). Chỉ nhận các loại dưới đây và luôn trả về đúng loại đó.
const path = require("path");
const { Readable } = require("stream");
const mongoose = require("mongoose");
const { loi } = require("./loi");
const MIME = { ".pdf": "application/pdf", ".doc": "application/msword", ".docx": "application/vnd.openxmlformats-officedocument.wordprocessingml.document", ".ppt": "application/vnd.ms-powerpoint", ".pptx": "application/vnd.openxmlformats-officedocument.presentationml.presentation", ".png": "image/png", ".jpg": "image/jpeg", ".jpeg": "image/jpeg", ".gif": "image/gif", ".webp": "image/webp", ".mp3": "audio/mpeg", ".m4a": "audio/mp4", ".wav": "audio/wav", ".ogg": "audio/ogg", ".mp4": "video/mp4", ".webm": "video/webm" };
const bucket = () => new mongoose.mongo.GridFSBucket(mongoose.connection.db, { bucketName: "tep" });
const files = () => mongoose.connection.db.collection("tep.files");
const id = (v) => new mongoose.Types.ObjectId(String(v));
const QUOTA = 200 * 1024 * 1024; // mỗi tài khoản

async function luu({ name, buf, owner, cls, media }) {
  const ext = path.extname(name).toLowerCase(), mime = MIME[ext];
  if (!mime) throw loi("Chưa hỗ trợ loại tệp này. Bạn dùng PDF, Word, PowerPoint, ảnh, âm thanh hoặc video MP4 nhé.", 415);
  if (!Buffer.isBuffer(buf) || !buf.length) throw loi("Tệp đang trống.");
  const used = await files().aggregate([{ $match: { "metadata.owner": String(owner) } }, { $group: { _id: null, n: { $sum: "$length" } } }]).toArray();
  if (((used[0] && used[0].n) || 0) + buf.length > QUOTA) throw loi("Bạn đã dùng hết 200 MB lưu trữ. Xóa bớt tệp cũ để tải thêm.", 413);
  const up = bucket().openUploadStream(name, { metadata: { owner: String(owner), classes: cls ? [String(cls)] : [], media: !!media, mime, hidden: false } });
  await new Promise((ok, no) => Readable.from([buf]).pipe(up).on("finish", ok).on("error", no));
  return { id: String(up.id), name, size: buf.length, mime };
}
const xem = (v) => files().findOne({ _id: id(v) });
const xoa = (v) => bucket().delete(id(v)).catch(() => { });
// Lớp bị xóa: tệp chỉ còn dùng ở lớp đó thì xóa theo
async function xoaLop(cls) {
  await files().updateMany({ "metadata.classes": String(cls) }, { $pull: { "metadata.classes": String(cls) } });
  for (const f of await files().find({ "metadata.classes": { $size: 0 }, "metadata.media": false }).toArray()) await xoa(f._id);
}
const chepLop = (from, to) => files().updateMany({ "metadata.classes": String(from) }, { $addToSet: { "metadata.classes": String(to) } });
module.exports = { luu, xem, xoa, xoaLop, chepLop, files, bucket, id };
