// Nạp kho TOEIC vào MongoDB khi kho còn trống. Đã có nội dung thì không động vào.
const fs = require("fs"), path = require("path");
const { Bank, Word, Exam } = require("../models");
const A = require("../data/luyen-tap"), B = require("../data/de-mini"), T = require("../data/tu-vung"), G = require("../data/ngu-phap");
const doi = (l) => l.map(([type, q, opts, ans, ex]) => ({ type, q, opts, ans, ex }));
const noi = (s) => { const i = s.indexOf("|"); return [s.slice(0, i), s.slice(i + 1)]; };
function kho(d, rieng) {
  const o = [];
  for (const [pic, lv, opts, ans, ex] of d.p1) o.push({ part: "1", lv, pic, say: opts.map((t, i) => ["ABCD"[i], t]), qs: [{ type: "Tả hình", q: "Nghe 4 câu, chọn câu mô tả đúng hình", opts, ans, ex }] });
  for (const [type, lv, q, opts, ans, ex] of d.p2) o.push({ part: "2", lv, kind: type, say: [["", q], ...opts.map((t, i) => ["ABC"[i], t])], qs: [{ type, q, opts, ans, ex }] });
  for (const p of ["3", "4"]) for (const g of d["p" + p]) o.push({ part: p, lv: g.lv, say: g.say.map(noi), qs: doi(g.qs) });
  for (const [type, lv, q, opts, ans, ex] of d.p5) o.push({ part: "5", lv, kind: type, qs: [{ type, q, opts, ans, ex }] });
  for (const p of ["6", "7"]) for (const g of d["p" + p]) o.push({ part: p, lv: g.lv, kind: g.kind, form: g.form || "don", doc: g.doc, qs: doi(g.qs) });
  return o.map((x) => ({ ...x, rieng }));
}
module.exports = async function nap() {
  if (await Bank.estimatedDocumentCount()) return;
  const { W, Q } = new Function(fs.readFileSync(path.join(__dirname, "../public/data.js"), "utf8") + ";return {W,Q}")();
  const p5 = Q.map(([q, opts, ans, ex], i) => ({ part: "5", lv: A.L25[i], kind: A.T25[i], qs: [{ type: A.T25[i], q, opts, ans, ex }] }));
  const np = G.flatMap((l, b) => l.map(([q, dung, sai, ex], i) => { const opts = [...sai]; opts.splice((i * 2 + b) % 3, 0, dung); return { part: "np", lv: 450, bai: b + 1, qs: [{ type: "Bài " + (b + 1), q, opts, ans: opts.indexOf(dung), ex }] }; }));
  const tv = A.tv.map(([muc, w, opts, ans]) => ({ part: "tv", lv: 450, kind: muc, rieng: true, qs: [{ type: muc, q: `“${w}” nghĩa là gì?`, opts, ans, ex: `${w}: ${opts[ans]}.` }] }));
  const a = await Bank.insertMany([...kho(A, false), ...p5, ...np, ...tv]), b = await Bank.insertMany(kho(B, true));
  const lay = (part, n, f = () => true) => a.filter((x) => x.part === part && f(x)).slice(0, n);
  const deu = (l, n) => { const m = new Map(); l.forEach((x) => m.set(x.kind, [...(m.get(x.kind) || []), x])); const o = []; for (let i = 0; o.length < n && i < 20; i++) for (const g of m.values()) if (g[i] && o.length < n) o.push(g[i]); return o; };
  const vao = [...lay("tv", 10), ...lay("1", 3), ...deu(lay("2", 99), 8), ...lay("3", 2), ...lay("4", 1), ...deu(lay("5", 99), 10), ...lay("6", 1), ...lay("7", 1), ...lay("7", 1, (x) => x.form === "kep")];
  await Exam.create({ name: "Test thử", kind: "vao", min: 27, sets: vao.map((x) => x._id), open: true });
  await Exam.create({ name: "Mini test số 1", kind: "mini", min: 60, sets: b.map((x) => x._id), open: true });
  if (!(await Word.estimatedDocumentCount())) {
    const tu = [...W.map((x, i) => ({ w: x[0], pos: x[1], m: x[2], ex: x[3], vi: T.VI[i], lv: T.LV[i] })), ...T.MORE.map((x) => ({ w: x[0], pos: x[1], m: x[2], ex: x[3], vi: x[4], lv: x[5] })), ...T.CUM.map((x) => ({ w: x[0], pos: "cụm từ", m: x[1], ex: x[2], vi: x[3], lv: x[4], cum: true }))];
    await Word.insertMany(tu.map((x, n) => ({ ...x, n })));
  }
  console.log("Đã nạp kho TOEIC lần đầu.");
};
