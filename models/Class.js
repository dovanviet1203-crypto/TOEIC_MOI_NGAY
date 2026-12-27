const mongoose = require("mongoose");

// topics: [{ id, name, items: [{ id, kind, name, text? | cards? | qs?, min? }] }]
// tasks: [{ id, item, due }], posts: [{ by, at, text }], scores: [{ uid, name, item, title, ok, n, at }]
// Dữ liệu được làm sạch ở routes/classes.js trước khi lưu.
const classSchema = new mongoose.Schema(
  {
    owner: { type: mongoose.Schema.Types.ObjectId, ref: "User", required: true, index: true },
    ownerName: { type: String, required: true },
    self: { type: Boolean, default: false },
    code: { type: String },
    name: { type: String, required: true, trim: true, maxlength: 80 },
    goal: { type: Number, min: 10, max: 990, default: null },
    topics: { type: Array, default: [] },
    tasks: { type: Array, default: [] },
    posts: { type: Array, default: [] },
    scores: { type: Array, default: [] },
    members: [{ _id: false, user: { type: mongoose.Schema.Types.ObjectId, ref: "User" }, name: String }],
    rev: { type: Number, default: 0 }, // tăng mỗi lần giáo viên sửa, để hai máy không ghi đè lên nhau
  },
  { timestamps: true, minimize: false }
);
classSchema.index({ code: 1 }, { unique: true, partialFilterExpression: { code: { $type: "string" } } });
classSchema.index({ "members.user": 1 });

module.exports = mongoose.model("Class", classSchema);
