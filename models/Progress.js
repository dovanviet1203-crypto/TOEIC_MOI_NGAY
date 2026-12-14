const mongoose = require("mongoose");

// Một tài liệu cho mỗi người dùng. "days" có dạng:
// { "2026-12-15": { w: { "12": "k" }, a: { "3": 1 }, t: { listen: true }, wd: false, qd: true } }
const progressSchema = new mongoose.Schema(
  {
    user: { type: mongoose.Schema.Types.ObjectId, ref: "User", required: true, unique: true },
    days: { type: Object, default: {} },
  },
  { timestamps: true, minimize: false }
);

module.exports = mongoose.model("Progress", progressSchema);
