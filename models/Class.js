const mongoose = require("mongoose");
const id = { type: mongoose.Schema.Types.ObjectId, ref: "User" };

// topics: [{ id, name, on, items: [{ id, kind, name, on, ... }] }], tasks: [{ id, item, due, to, late }]
// posts: [{ id, by, at, title, text, pin }]. Dữ liệu được làm sạch ở routes/classes.js trước khi lưu.
const classSchema = new mongoose.Schema(
  {
    owner: { ...id, required: true, index: true },
    ownerName: { type: String, required: true },
    self: { type: Boolean, default: false },
    code: { type: String },
    name: { type: String, required: true, trim: true, maxlength: 80 },
    desc: { type: String, default: "", maxlength: 500 },
    goal: { type: Number, min: 10, max: 990, default: null },
    approve: { type: Boolean, default: false }, // phải chờ giáo viên duyệt
    openScores: { type: Boolean, default: false }, // học viên thấy điểm của nhau
    ended: { type: Boolean, default: false },
    suspended: { type: Boolean, default: false }, // quản trị viên tạm khóa
    topics: { type: Array, default: [] },
    tasks: { type: Array, default: [] },
    posts: { type: Array, default: [] },
    members: [{ _id: false, user: id, name: String, at: { type: Date, default: Date.now } }],
    waiting: [{ _id: false, user: id, name: String, at: { type: Date, default: Date.now } }],
    feedback: [{ _id: false, user: id, text: String, at: Date }],
    rev: { type: Number, default: 0 }, // tăng mỗi lần giáo viên sửa, để hai máy không ghi đè lên nhau
  },
  { timestamps: true, minimize: false }
);
classSchema.index({ code: 1 }, { unique: true, partialFilterExpression: { code: { $type: "string" } } });
classSchema.index({ "members.user": 1 });
classSchema.index({ "waiting.user": 1 });

module.exports = mongoose.model("Class", classSchema);
