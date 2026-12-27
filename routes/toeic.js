const express = require("express"), { rateLimit } = require("express-rate-limit");
const Progress = require("../models/Progress"), { Bank, Word, Exam, Run, Media, Report } = require("../models");
const caiDat = require("../lib/cai-dat"), goc = require("../lib/goc"), { loi, need, oid, list, int } = require("../lib/loi");
const r = express.Router();
const OK = { state: "dung", "qs.0": { $exists: true } };
const KEY = /^[a-f0-9]{24}:\d{1,2}$/;

// ans = false: bỏ đáp án (đang làm đề). Part 1, 2 chỉ được nghe nên chữ của đáp án cũng bỏ.
const ra = (s, ans = true) => ({
  id: String(s._id), part: s.part, lv: s.lv, kind: s.kind, form: s.form, bai: s.bai, doc: s.doc, say: s.say, pic: s.pic, au: s.au,
  qs: s.qs.map((q) => (ans ? { type: q.type, q: q.q, opts: q.opts, ans: q.ans, ex: q.ex } : { q: s.part === "2" ? "" : q.q, opts: s.part === "1" || s.part === "2" ? q.opts.map(() => "") : q.opts })),
});
async function kemMedia(sets) {
  const ids = [...new Set(sets.flatMap((s) => [s.pic, s.au]).filter((v) => /^[a-f0-9]{24}$/.test(v || "")))];
  return Object.fromEntries((ids.length ? await Media.find({ _id: { $in: ids } }).lean() : []).map((m) => [String(m._id), { kind: m.kind, file: m.file ? String(m.file) : "", text: m.text || "", voice: m.voice || "" }]));
}
const theoThuTu = async (ids) => { const m = new Map((await Bank.find({ _id: { $in: ids } }).lean()).map((s) => [String(s._id), s])); return ids.map((i) => m.get(String(i))).filter(Boolean); };

r.get("/content", async (req, res) => {
  const [sets, words, p, g] = await Promise.all([Bank.find({ ...OK, rieng: false }).sort({ part: 1, lv: 1, _id: 1 }).lean(), Word.find().sort({ n: 1 }).lean(), Progress.findOne({ user: req.userId }, { done: 1 }).lean(), goc.get()]);
  res.json({ sets: sets.map((s) => ra(s)), goc: { ...g, bai: g.bai.filter((b) => b.on) }, media: await kemMedia([...sets, ...g.tu]), words: words.map(({ _id, __v, ...w }) => w), done: (p && p.done) || {} });
});

// Ghi câu đã luyện. Thống kê của câu chỉ tính lần đầu mỗi người làm.
async function ghiDone(user, l) {
  if (!l.length) return;
  const p = await Progress.findOne({ user }, { done: 1 }).lean(), old = (p && p.done) || {}, set = {}, ops = [];
  for (const { id, i, ok } of l) {
    const k = `${id}:${i}`;
    if (!(k in old) && !(`done.${k}` in set)) ops.push({ updateOne: { filter: { _id: id, [`qs.${i}`]: { $exists: true } }, update: { $inc: { [`qs.${i}.tries`]: 1, [`qs.${i}.right`]: ok } }, timestamps: false } });
    set[`done.${k}`] = ok;
  }
  await Progress.updateOne({ user }, { $set: set }, { upsert: true });
  if (ops.length) await Bank.bulkWrite(ops);
}
r.post("/answer", async (req, res) => {
  const l = list((req.body || {}).list, 50, "Số câu"), sets = new Map((await Bank.find({ _id: { $in: l.map((x) => oid(x.id, "câu hỏi")) } }).lean()).map((s) => [String(s._id), s])), out = [];
  for (const x of l) { const s = sets.get(x.id), q = s && Number.isInteger(x.i) && s.qs[x.i]; if (q) out.push({ id: x.id, i: x.i, ok: x.pick === q.ans ? 1 : 0 }); }
  await ghiDone(req.userId, out);
  res.json({ ok: true });
});
const reportLimit = rateLimit({ windowMs: 15 * 60 * 1000, limit: 20, keyGenerator: (req) => req.userId, standardHeaders: true, legacyHeaders: false, message: { error: "Bạn báo lỗi quá nhiều lần, vui lòng đợi 15 phút." } });
r.post("/report", reportLimit, async (req, res) => {
  const b = req.body || {}, s = await Bank.findById(oid(b.id, "câu hỏi")).lean(), q = s && s.qs[int(b.i, 0, 99, "Thứ tự câu")];
  if (!q) throw loi("Không tìm thấy câu hỏi.", 404);
  await Report.create({ by: req.user._id, byName: req.user.name, kind: "cau", bank: s._id, qi: b.i, title: `Part ${s.part}: ${q.q}`.slice(0, 200), text: need(b.text, 500, "Nội dung báo lỗi") });
  res.status(201).json({ ok: true });
});

/* Đề thi */
const dem = (sets) => sets.reduce((o, s) => { o[s.part] = (o[s.part] || 0) + s.qs.length; return o; }, {});
const runRa = (x) => ({ id: String(x._id), exam: String(x.exam), kind: x.kind, name: x.name, done: x.done, end: x.end, at: x.at || x.createdAt, nghe: x.nghe, doc: x.doc, tv: x.tv, parts: x.parts, types: x.types, wrong: x.wrong, marks: x.marks });
const LIMIT = 15000; // chờ thêm 15 giây cho mạng chậm lúc nộp
function diem(scale, ok, n) { if (!n) return null; const p = (ok / n) * 10, i = Math.min(9, Math.floor(p)); return Math.round((scale[i] + (scale[i + 1] - scale[i]) * (p - i)) / 5) * 5; }
async function nop(run) {
  const sets = await theoThuTu(run.sets), parts = {}, types = {}, done = []; let wrong = 0;
  for (const s of sets) s.qs.forEach((q, i) => {
    const pick = run.picks[`${s._id}:${i}`], ok = pick === q.ans ? 1 : 0, nhom = +s.part <= 4 ? "nghe" : "doc", t = s.part === "tv" ? null : `${nhom}|${s.part}|${q.type || ""}`;
    parts[s.part] = parts[s.part] || [0, 0]; parts[s.part][0] += ok; parts[s.part][1]++;
    if (t) { types[t] = types[t] || [0, 0]; types[t][0] += ok; types[t][1]++; }
    if (!ok) wrong++; if (Number.isInteger(pick)) done.push({ id: String(s._id), i, ok });
  });
  const c = await caiDat.get(), sum = (l) => l.reduce((a, p) => (parts[p] ? [a[0] + parts[p][0], a[1] + parts[p][1]] : a), [0, 0]);
  const typeList = Object.entries(types).map(([k, v]) => [...k.split("|"), ...v]);
  const a = await Run.findOneAndUpdate({ _id: run._id, done: false }, { $set: { done: true, at: new Date(), picks: run.picks, marks: run.marks, nghe: diem(c.scaleNghe, ...sum(["1", "2", "3", "4"])), doc: diem(c.scaleDoc, ...sum(["5", "6", "7"])), tv: parts.tv ? parts.tv[0] : null, parts, types: typeList, wrong } }, { returnDocument: "after" }).lean();
  if (a) await ghiDone(run.user, done);
  return a || Run.findById(run._id).lean();
}
function baiLam(run, b, sets) {
  const len = new Map(sets.map((s) => [String(s._id), s.qs])), picks = {};
  for (const [k, v] of Object.entries(b.picks && typeof b.picks === "object" ? b.picks : {})) { if (!KEY.test(k)) continue; const [id, i] = k.split(":"), q = len.get(id) && len.get(id)[i]; if (q && Number.isInteger(v) && v >= 0 && v < q.opts.length) picks[k] = v; }
  run.picks = picks; run.marks = Array.isArray(b.marks) ? [...new Set(b.marks.filter((k) => typeof k === "string" && KEY.test(k)))].slice(0, 300) : [];
}
const cua = async (req) => { const x = await Run.findOne({ _id: oid(req.params.id, "bài thi"), user: req.userId }).lean(); if (!x) throw loi("Không tìm thấy bài thi.", 404); return x; };
const hetGio = (x) => Date.now() > +new Date(x.end) + LIMIT;
async function guiRun(res, x) {
  const sets = await theoThuTu(x.sets);
  res.json({ run: { ...runRa(x), picks: x.picks }, left: Math.max(0, +new Date(x.end) - Date.now()), sets: sets.map((s) => ra(s, x.done)), media: await kemMedia(sets) });
}
r.get("/exams", async (req, res) => {
  for (const x of await Run.find({ user: req.userId, done: false, end: { $lt: new Date(Date.now() - LIMIT) } }).lean()) await nop(x);
  const [l, runs] = await Promise.all([Exam.find({ open: true }).sort({ createdAt: 1 }).lean(), Run.find({ user: req.userId }, { picks: 0 }).sort({ createdAt: -1 }).limit(100).lean()]);
  const m = new Map((await Bank.find({ _id: { $in: l.flatMap((e) => e.sets) } }, { part: 1, "qs.q": 1 }).lean()).map((s) => [String(s._id), s]));
  res.json({ exams: l.map((e) => { const parts = dem(e.sets.map((i) => m.get(String(i))).filter(Boolean)); return { id: String(e._id), name: e.name, kind: e.kind, min: e.min, parts, n: Object.values(parts).reduce((a, b) => a + b, 0) }; }), runs: runs.map(runRa) });
});
r.post("/exams/:id/start", async (req, res) => {
  const e = await Exam.findOne({ _id: oid(req.params.id, "đề thi"), open: true }).lean();
  if (!e) throw loi("Đề này chưa mở.", 404);
  let x = await Run.findOne({ user: req.userId, exam: e._id, done: false }).lean();
  if (x && hetGio(x)) { await nop(x); x = null; }
  if (!x) x = (await Run.create({ user: req.userId, exam: e._id, kind: e.kind, name: e.name, sets: e.sets, end: new Date(Date.now() + e.min * 6e4) })).toObject();
  await guiRun(res, x);
});
r.get("/runs/:id", async (req, res) => { let x = await cua(req); if (!x.done && hetGio(x)) x = await nop(x); await guiRun(res, x); });
r.put("/runs/:id", async (req, res) => {
  const x = await cua(req);
  if (x.done || hetGio(x)) throw loi("Bài thi đã hết giờ.", 409);
  baiLam(x, req.body || {}, await theoThuTu(x.sets));
  await Run.updateOne({ _id: x._id, done: false }, { $set: { picks: x.picks, marks: x.marks } });
  res.json({ ok: true });
});
r.post("/runs/:id", async (req, res) => {
  let x = await cua(req);
  if (!x.done) { if (!hetGio(x)) baiLam(x, req.body || {}, await theoThuTu(x.sets)); x = await nop(x); }
  await guiRun(res, x);
});

/* Dịch Anh Việt bằng dịch vụ miễn phí MyMemory. Đặt DICH=tat trong .env để tắt. */
const dichLimit = rateLimit({ windowMs: 60 * 60 * 1000, limit: 60, keyGenerator: (req) => req.userId, standardHeaders: true, legacyHeaders: false, message: { error: "Bạn dịch nhiều quá, vui lòng đợi một lát." } });
function chia(t) { // dịch vụ nhận tối đa 500 byte mỗi lần
  const out = []; let cur = "";
  for (const w of t.split(/(?<=[.!?\n])\s*|(?<=\s)/)) { if (cur && Buffer.byteLength(cur + w) > 450) { out.push(cur); cur = ""; } cur += w; }
  return cur.trim() ? [...out, cur] : out;
}
r.post("/translate", dichLimit, async (req, res) => {
  if (process.env.DICH === "tat") throw loi("Phần dịch đang tắt.", 503);
  const b = req.body || {}, c = await caiDat.get(), t = need(b.text, c.dichKyTu, "Đoạn cần dịch"), pair = b.from === "vi" ? "vi|en" : "en|vi", out = [];
  try {
    for (const p of chia(t)) {
      const a = await fetch("https://api.mymemory.translated.net/get?" + new URLSearchParams({ q: p, langpair: pair }), { signal: AbortSignal.timeout(10000) }), j = await a.json();
      if (!a.ok || Number(j.responseStatus) !== 200 || typeof j.responseData.translatedText !== "string") throw new Error("trạng thái " + j.responseStatus);
      out.push(j.responseData.translatedText.trim());
    }
  } catch (e) { console.error("Dịch lỗi:", e.message); throw loi("Dịch vụ dịch đang bận, bạn thử lại sau nhé.", 503); }
  res.json({ text: out.join(" ") });
});
module.exports = r;
module.exports.dem = dem; module.exports.theoThuTu = theoThuTu; module.exports.kemMedia = kemMedia;
