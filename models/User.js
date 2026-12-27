const mongoose = require("mongoose");

const userSchema = new mongoose.Schema(
  {
    name: { type: String, required: true, trim: true, maxlength: 80 },
    email: { type: String, required: true, unique: true, lowercase: true, trim: true, maxlength: 200 },
    passwordHash: { type: String, required: true },
    role: { type: String, enum: ["student", "teacher", "admin"], default: "student" },
    locked: { type: Boolean, default: false },
    ver: { type: Number, default: 0 }, // tăng khi đổi mật khẩu hoặc bị khóa, để các phiên cũ hết hiệu lực
    goal: { type: Number, min: 10, max: 990 },
  },
  { timestamps: true }
);

userSchema.methods.toPublic = function () {
  return { id: this._id, name: this.name, email: this.email, role: this.role || "student", goal: this.goal ?? null };
};

module.exports = mongoose.model("User", userSchema);
