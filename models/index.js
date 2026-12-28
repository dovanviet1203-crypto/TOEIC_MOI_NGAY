// Các bảng phụ. User, Progress và Class nằm ở tệp riêng.
const mongoose = require("mongoose");
const { Schema, model } = mongoose;
const ref = (r) => ({ type: Schema.Types.ObjectId, ref: r });

// Một lần học viên nộp bài trong lớp
const work = new Schema({ class: ref("Class"), user: ref("User"), name: String, item: String, title: String, ok: Number, n: Number, wrong: [Number], picks: Schema.Types.Mixed, h: String, late: Boolean, thi: Boolean, at: { type: Date, default: Date.now } }, { minimize: false });
work.index({ class: 1, item: 1, user: 1 });
// Học viên đã mở tệp, học xong bài giảng hoặc thuộc bộ thẻ
const seen = new Schema({ class: ref("Class"), user: ref("User"), key: String, at: { type: Date, default: Date.now } });
seen.index({ class: 1, user: 1, key: 1 }, { unique: true });
// Một lần vào phòng thi của bài thi trong lớp. Máy chủ giữ giờ kết thúc, mỗi người chỉ có một lượt đang mở
const turn = new Schema({ class: ref("Class"), user: ref("User"), item: String, at: { type: Date, default: Date.now }, end: Date, done: { type: Boolean, default: false } });
turn.index({ class: 1, item: 1, user: 1 }, { unique: true, partialFilterExpression: { done: false } });
turn.index({ class: 1, user: 1 });
// Linh vật. got: mã các phần thưởng đã nhận, own: món đã mua dạng "ô:món", an: số lần được cho ăn
const pet = new Schema({ user: { ...ref("User"), unique: true }, name: { type: String, default: "Mèo Mun" }, look: { type: Schema.Types.Mixed, default: {} }, own: { type: [String], default: [] }, got: { type: [String], default: [] }, fish: { type: Number, default: 0 }, total: { type: Number, default: 0 }, an: { type: Number, default: 0 } }, { timestamps: true, minimize: false });
// Người dùng có vào học trong ngày
const day = new Schema({ user: ref("User"), day: String });
day.index({ day: 1, user: 1 }, { unique: true });

// Kho TOEIC. Một mục gồm một câu lẻ, hoặc một đoạn nghe/đọc kèm nhiều câu.
const bank = new Schema({
  part: { type: String, enum: ["1", "2", "3", "4", "5", "6", "7", "np", "tv"], required: true, index: true },
  lv: { type: Number, default: 450 }, kind: { type: String, default: "" }, form: { type: String, enum: ["don", "kep", "ba"], default: "don" }, bai: Number,
  doc: { type: String, default: "" }, say: { type: [[String]], default: [] }, pic: { type: String, default: "" }, au: { type: String, default: "" },
  state: { type: String, enum: ["dung", "nhap", "loi"], default: "dung" }, rieng: { type: Boolean, default: false },
  qs: [{ _id: false, type: { type: String }, q: String, opts: [String], ans: Number, ex: String, tries: { type: Number, default: 0 }, right: { type: Number, default: 0 } }],
}, { timestamps: true });
const word = new Schema({ n: { type: Number, unique: true }, w: { type: String, required: true }, pos: String, m: { type: String, required: true }, ex: String, vi: String, lv: { type: Number, default: 450 }, cum: { type: Boolean, default: false } });
const exam = new Schema({ name: { type: String, required: true }, min: Number, kind: { type: String, enum: ["vao", "mini", "day", "tudo"], default: "tudo" }, sets: [ref("Bank")], open: { type: Boolean, default: false } }, { timestamps: true });
const run = new Schema({ user: { ...ref("User"), index: true }, exam: ref("Exam"), kind: String, name: String, sets: [ref("Bank")], picks: { type: Schema.Types.Mixed, default: {} }, marks: { type: [String], default: [] }, end: Date, done: { type: Boolean, default: false }, at: Date, nghe: Number, doc: Number, tv: Number, parts: Schema.Types.Mixed, types: Schema.Types.Mixed, wrong: Number }, { timestamps: true, minimize: false });
const media = new Schema({ name: String, kind: { type: String, enum: ["am-thanh", "hinh", "giong"] }, file: ref("File"), size: Number, text: String, voice: String }, { timestamps: true });

const report = new Schema({ by: ref("User"), byName: String, kind: { type: String, enum: ["lop", "cau"] }, class: ref("Class"), file: String, fileName: String, bank: ref("Bank"), qi: Number, title: String, text: String, open: { type: Boolean, default: true }, result: String, at: { type: Date, default: Date.now } });
const log = new Schema({ name: String, text: String, at: { type: Date, default: Date.now, index: true } });
const setting = new Schema({ _id: String, data: Schema.Types.Mixed });

module.exports = { Turn: model("Turn", turn), Pet: model("Pet", pet), Work: model("Work", work), Seen: model("Seen", seen), Day: model("Day", day), Bank: model("Bank", bank), Word: model("Word", word), Exam: model("Exam", exam), Run: model("Run", run), Media: model("Media", media), Report: model("Report", report), Log: model("Log", log), Setting: model("Setting", setting) };
