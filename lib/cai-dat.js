const { Setting, Log } = require("../models");
// Cài đặt chung, admin sửa trên trang quản trị. scale: điểm ước lượng ở mức đúng 0%, 10%, ... 100%.
const MAC = { khachCau: 5, khachThe: 10, tepMB: 20, dichKyTu: 500, dangKy: true, duyetGV: false,
  scaleNghe: [5, 20, 55, 105, 160, 215, 270, 330, 390, 450, 495], scaleDoc: [5, 15, 45, 90, 140, 195, 250, 310, 370, 435, 495] };
let now = null, at = 0;
async function get() {
  if (!now || Date.now() - at > 30000) { const s = await Setting.findById("chung").lean(); now = { ...MAC, ...((s && s.data) || {}) }; at = Date.now(); }
  return now;
}
async function save(data) { await Setting.updateOne({ _id: "chung" }, { $set: { data } }, { upsert: true }); now = null; return get(); }
const ghi = (user, text) => Log.create({ name: user.name, text: String(text).slice(0, 500) });
module.exports = { get, save, ghi, MAC };
