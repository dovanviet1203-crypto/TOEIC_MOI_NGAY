// Tạo tài khoản quản trị, hoặc đặt lại mật khẩu nếu email đó đã là quản trị viên.
// Cách dùng: npm run tao-admin -- email@cua-ban.com "Tên hiển thị"
require("dotenv").config({ quiet: true });
const crypto = require("crypto"), fs = require("fs"), path = require("path");
const mongoose = require("mongoose"), bcrypt = require("bcryptjs");
const User = require("../models/User");

const email = (process.argv[2] || "").trim().toLowerCase(), name = (process.argv[3] || "Quản trị viên").trim();
const FILE = path.join(__dirname, "..", "tai-khoan-thu.md");

(async () => {
  if (!/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(email)) throw Error('Thiếu email. Ví dụ: npm run tao-admin -- email@cua-ban.com "Tên"');
  await mongoose.connect(process.env.MONGODB_URI, { dbName: process.env.DB_NAME || "toeic" });
  const old = await User.findOne({ email });
  if (old && old.role !== "admin") throw Error("Email này đang là tài khoản học viên hoặc giáo viên, bạn dùng email khác nhé.");
  const password = "admin-" + crypto.randomBytes(8).toString("hex"), passwordHash = await bcrypt.hash(password, 10);
  if (old) await User.updateOne({ _id: old._id }, { $set: { passwordHash, locked: false }, $inc: { ver: 1 } });
  else await User.create({ name, email, passwordHash, role: "admin" });
  const line = `| Quản trị | ${old ? old.name : name} | ${email} | ${password} |`;
  const now = fs.existsSync(FILE) ? fs.readFileSync(FILE, "utf8").trimEnd().split("\n").filter((l) => !l.includes(`| ${email} |`)) : ["# Tài khoản thử", "", "Chỉ nằm trên máy này, không đẩy lên GitHub.", "", "| Vai trò | Tên | Email | Mật khẩu |", "|---|---|---|---|"];
  fs.writeFileSync(FILE, [...now, line].join("\n") + "\n");
  console.log(`${old ? "Đã đặt lại mật khẩu" : "Đã tạo tài khoản quản trị"} ${email}. Mật khẩu nằm trong tai-khoan-thu.md.`);
})().catch((e) => { console.error(e.message); process.exitCode = 1; }).finally(() => mongoose.disconnect());
