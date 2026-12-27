// Nội dung phần mất gốc: bài ngữ pháp, từ đơn có hình, âm gần giống, từ gõ lại, chỗ mèo trốn.
const { Setting, Media } = require("../models"), MAC = require("../data/mat-goc");
const { loi, str, need, int, list, oid } = require("./loi");
const HINH = ["ladder", "cup", "umbrella", "key", "box", "chair", "sitting", "carrying", "climbing", "pointing", "empty", "full", "stacked", "open"];
const PHAN = { bai: "bài ngữ pháp", tu: "từ có hình", gan: "cặp âm gần giống", go: "từ gõ lại", vitri: "vị trí" };
async function get() { const s = await Setting.findById("goc").lean(); return { ...MAC, rev: 0, ...((s && s.data) || {}) }; }
const dong = (l, f) => l.map((x, i) => { try { return f(x, i); } catch (e) { throw e.expose ? loi(`Dòng ${i + 1}: ${e.message}`) : e; } });
const khac = (l, what) => { if (new Set(l.map((s) => String(s).toLowerCase())).size < l.length) throw loi(`${what} đang bị trùng.`); };
const mang = (v, max, what) => { if (!Array.isArray(v) || v.length > max) throw loi(`${what} không hợp lệ.`); return v; };
const LAM = {
  bai(v) {
    const l = dong(list(v, 40, "Số bài"), (b) => {
      const head = mang(b.head || [], 4, "Đầu bảng").map((s) => need(s, 80, "Tên cột")), rows = mang(b.rows || [], 30, "Bảng").map((r) => mang(r, 4, "Dòng của bảng").map((s) => str(s, 200, "Ô trong bảng")));
      if (rows.length && !head.length) throw loi("Bảng cần tên cột.");
      return { n: int(b.n, 1, 99, "Mã bài"), on: b.on !== false, t: need(b.t, 120, "Tên bài"), lead: str(b.lead || "", 1000, "Lời dẫn"), head, rows: rows.map((r) => head.map((_, i) => r[i] || "")), ex: mang(b.ex || [], 30, "Ví dụ").map((e) => [need((e || [])[0], 300, "Câu ví dụ"), str((e || [])[1] || "", 300, "Câu dịch")]) };
    });
    khac(l.map((b) => b.n), "Mã bài"); return l;
  },
  async tu(v) {
    const l = dong(list(v, 200, "Số từ"), (x) => ({ w: need(x.w, 60, "Từ"), m: need(x.m, 120, "Nghĩa"), nhom: ["danh", "dong", "tinh"].includes(x.nhom) ? x.nhom : "danh", pic: HINH.includes(x.pic) ? x.pic : oid(x.pic, "hình") }));
    khac(l.map((x) => x.w), "Từ");
    const ids = [...new Set(l.map((x) => x.pic).filter((p) => !HINH.includes(p)))];
    if (ids.length && await Media.countDocuments({ _id: { $in: ids }, kind: "hinh" }) !== ids.length) throw loi("Có hình không còn trong kho.", 404);
    return l;
  },
  gan: (v) => dong(mang(v, 200, "Số cặp"), (p) => { const o = ["Từ thứ nhất", "Từ thứ hai", "Nghĩa thứ nhất", "Nghĩa thứ hai"].map((n, i) => need((p || [])[i], 80, n)); if (o[0].toLowerCase() === o[1].toLowerCase()) throw loi("Hai từ phải khác nhau."); return o; }),
  go(v) { const l = dong(mang(v, 300, "Số từ"), (s) => need(s, 60, "Từ")); khac(l, "Từ"); return l; },
  vitri(v) { const l = dong(list(v, 20, "Số vị trí"), (x) => ({ en: need(x.en, 80, "Cụm tiếng Anh"), vi: need(x.vi, 80, "Nghĩa"), x: int(x.x, 0, 680, "Tọa độ ngang"), y: int(x.y, 0, 350, "Tọa độ dọc") })); khac(l.map((x) => x.en), "Vị trí"); return l; },
};
// rev phải khớp bản đang có, để hai quản trị viên không ghi đè nhau
async function save(phan, v, rev) {
  if (!Object.hasOwn(LAM, phan)) throw loi("Phần này không tồn tại.", 404);
  const l = await LAM[phan](v); if (phan !== "bai" && !l.length) throw loi("Cần ít nhất một dòng.");
  const cu = await get(); if (rev !== cu.rev) throw loi("Phần mất gốc vừa được sửa ở nơi khác. Bạn tải lại trang nhé.", 409);
  const set = { [`data.${phan}`]: l, "data.rev": cu.rev + 1 };
  if (!cu.rev) { try { await Setting.create({ _id: "goc", data: { rev: 0 } }); } catch (e) { if (e.code !== 11000) throw e; } }
  const r = await Setting.updateOne({ _id: "goc", "data.rev": cu.rev }, { $set: set });
  if (!r.matchedCount) throw loi("Phần mất gốc vừa được sửa ở nơi khác. Bạn tải lại trang nhé.", 409);
  return get();
}
module.exports = { get, save, PHAN };
