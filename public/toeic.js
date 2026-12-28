/* Lớp TOEIC của hệ thống: từ vựng, nghe, đọc, ngữ pháp, thi, sổ lỗi, lộ trình, dịch. */
const PNAME = { 1: "Part 1: tả hình", 2: "Part 2: hỏi đáp", 3: "Part 3: hội thoại", 4: "Part 4: bài nói", 5: "Part 5: điền từ", 6: "Part 6: điền đoạn văn", 7: "Part 7: đọc hiểu" };
const TIP = {
  "Từ loại": "Nhìn từ đứng ngay trước và sau chỗ trống. Trước danh từ là tính từ, sau động từ thường là trạng từ, sau the hoặc my là danh từ.", "Thì": "Tìm từ chỉ thời gian trước: yesterday, since, by the time, every, next.", "Giới từ": "Học theo cụm: by Friday, on the second floor, responsible for.", "Liên từ": "Sau liên từ là một mệnh đề có động từ. Sau despite, because of, during là cụm danh từ.", "Bị động": "Hỏi: chủ ngữ tự làm hay bị làm? Bị làm thì dùng be + V3.", "Đại từ": "Trước danh từ dùng my, their. Sau động từ hoặc giới từ dùng me, them. Tự làm dùng himself.", "So sánh": "Có than thì dùng so sánh hơn. Có the … in/of/ever thì dùng so sánh nhất. as … as dùng từ gốc.", "Mệnh đề quan hệ": "Người dùng who, vật dùng which hoặc that, sở hữu dùng whose, sau giới từ không dùng that.", "V-ing, to V": "Nhớ theo động từ: consider, avoid + V-ing; hope, agree, plan + to V. Sau giới từ luôn là V-ing.", "Từ vựng": "Dịch câu trước, rồi xem từ nào hay đi cùng danh từ ngay sau chỗ trống.",
  When: "Chờ nghe mốc thời gian. Coi chừng câu trả lời bằng địa điểm.", Where: "Chờ nghe nơi chốn. Có khi người đáp chỉ sang một người khác.", Who: "Chờ nghe tên, chức vụ hoặc tên phòng ban.", Why: "Lý do không phải lúc nào cũng có because.", How: "Nghe từ ngay sau how: long, often, many, much.", "Yes/No": "Câu trả lời đúng hay bỏ luôn yes, no và nói thẳng thông tin.", "Câu trần thuật": "Không phải câu hỏi. Chọn câu phản ứng hợp tình huống nhất.",
  "Chi tiết": "Gạch từ khóa trong câu hỏi, tìm chỗ nói về nó rồi so nghĩa, không so chữ.", "Suy luận": "Đáp án không nằm nguyên văn. Loại câu không có bằng chứng.", "Mục đích": "Đọc hai câu đầu và tiêu đề.", "Nối thông tin": "Một nửa câu trả lời nằm ở đoạn này, nửa kia ở đoạn khác. Tìm tên, ngày hoặc số tiền có ở cả hai.", "Chèn câu": "Xem câu đó nhắc lại điều gì: this, these, yours, then.", "Mục đích câu nói": "Đọc tin nhắn ngay trước đó.", "Vấn đề": "Nghe chỗ có but, however, unfortunately, isn't working.", "Yêu cầu": "Nghe could you, please, remember to.", "Việc tiếp theo": "Nghe câu cuối: I'll, let me, first.", "Chủ đề": "Nghe câu đầu tiên.", "Nơi chốn": "Gom các từ chỉ nơi chốn: gate, register, prescription.",
};
const KINDS5 = ["Từ loại", "Thì", "Giới từ", "Liên từ", "Bị động", "Đại từ", "So sánh", "Mệnh đề quan hệ", "V-ing, to V", "Từ vựng"], KINDS2 = ["When", "Where", "Who", "Why", "How", "Yes/No", "Câu trần thuật"];
const setsOf = (p, lv = R.lv || 450) => (CT ? CT.sets.filter((s) => s.part === String(p) && s.lv <= lv) : []);
const doneQ = (s) => s.qs.filter((_, i) => s.id + ":" + i in CT.done).length;
const countOf = (l) => [l.reduce((a, s) => a + doneQ(s), 0), l.reduce((a, s) => a + s.qs.length, 0)];
// Câu chưa làm lên trước, rồi đến câu từng sai, sau cùng là câu đã đúng
const order = (l) => shuffle(l).map((s) => [s, doneQ(s) < s.qs.length ? 0 : s.qs.every((_, i) => CT.done[s.id + ":" + i]) ? 2 : 1]).sort((a, b) => a[1] - b[1] || b[0].lv - a[0].lv).map((x) => x[0]);
const qsOf = (s) => s.qs.map((q, i) => ({ ...q, id: s.id + ":" + i, part: s.part === "np" ? "Ngữ pháp" : s.part === "tv" ? "Từ vựng" : "Part " + s.part, ...(s.pic ? { pic: s.pic } : {}), ...(s.au ? { au: s.au } : {}), ...(s.say && s.say.length ? { say: s.say } : {}), ...(s.doc ? { doc: s.doc } : {}), ...(s.part === "1" || s.part === "2" ? { hide: true } : {}), ...(s.part === "3" || s.part === "4" ? { script: true } : {}), ...(s.part === "6" ? { blank: i + 1, q: q.q || `Chọn đáp án cho chỗ trống (${i + 1})` } : {}) }));

/* ---------- Ghi câu đã làm, sổ lỗi sai ---------- */
let ansQ = [], ansT;
async function flushAns() { const l = ansQ; ansQ = []; if (l.length) try { await api("/api/toeic/answer", { method: "POST", body: { list: l.slice(0, 50) } }); if (l.length > 50) { ansQ = [...l.slice(50), ...ansQ]; return flushAns(); } } catch (e) { if (e.status === 401) return logout(true); if (!e.status || e.status >= 500) ansQ = [...l, ...ansQ]; } }
function errBook(q, ok) {
  const old = X.err.find((e) => (q.id && e.q.id === q.id) || (e.q.q === q.q && e.q.opts.join() === q.opts.join()));
  if (ok) { if (!old) return; if (++old.ok >= 2) X.err = X.err.filter((e) => e !== old); } else if (old) { old.n++; old.ok = 0; } else X.err = [{ q, part: q.part || "Bài luyện", n: 1, ok: 0 }, ...X.err].slice(0, 100);
  saveSpace();
}
function track(q, pick) {
  const ok = pick === q.ans; errBook(q, ok); nhipDung(ok);
  if (q.id && CT) { const [sid, i] = q.id.split(":"); CT.done[q.id] = ok ? 1 : 0; ansQ.push({ id: sid, i: +i, pick }); clearTimeout(ansT); ansT = setTimeout(flushAns, 1200); }
  if (q.part === "Part 5") { today().p5 = (today().p5 || 0) + 1; save(); if (today().p5 === 5) toast("Xong 5 câu Part 5 hôm nay."); }
}
const more = (q) => (q.id ? `<div class="row small">${btn("q-word", "saveword", I.mark + "Lưu từ mới")}${btn("q-bad", "badq", I.flag + "Báo lỗi câu này", "", q.id)}</div>` : "");
const tipBox = (t) => (TIP[t] ? `<details class="exp"><summary>Mẹo dạng ${esc(t)}</summary><p>${TIP[t]}</p></details>` : "");
const quizOpt = (o) => { const z = V.quiz, q = z && z.qs[z.i]; return { more: q ? tipBox(q.type) + more(q) : "", ...o }; };
const quizOf = (qs, o) => ({ qs, i: 0, picks: [], track: true, t0: Date.now(), ...o });
const noSets = (p) => empty("book", "Mức này chưa có câu", "Kho câu hỏi đang được thêm. Bạn chọn phần khác nhé.", back());

/* ---------- Từ cần ôn ---------- */
const GAP = [1, 2, 4, 7, 15, 30];
function addWord(w, m, ex, src, own) {
  const k = w.trim().toLowerCase(), old = X.words.find((x) => x.w.toLowerCase() === k);
  if (old) { Object.assign(old, { due: TK, box: 0, miss: old.miss + (own ? 0 : 1) }, own ? { m, ex: ex || old.ex, own: true } : {}); } else X.words.unshift({ w: w.trim(), m, ex: ex || "", src, own: !!own, miss: own ? 0 : 1, box: 0, due: TK });
  saveSpace(); return !old;
}
function grade(w, ok) { if (ok) { w.due = w.box >= 6 ? "" : plus(GAP[Math.min(w.box, 5)]); w.box = Math.min(6, w.box + 1); } else { w.miss++; w.box = 0; w.due = plus(1); } saveSpace(); }

/* ---------- Bài nhóm: một đoạn nghe hoặc đọc, nhiều câu ---------- */
function groupView(p) {
  const nghe = p < 5, all = setsOf(p), forms = p === 7 ? [["", "Tất cả"], ["don", "Đoạn đơn"], ["kep", "Đoạn kép"], ["ba", "Đoạn ba"]].filter((f) => !f[0] || all.some((s) => s.form === f[0])) : [];
  if (!all.length) return `<h2>${PNAME[p]}</h2>` + noSets(p);
  const z = V.g || (V.g = { l: order(all.filter((s) => !V.form || s.form === V.form)), i: 0, picks: [], st: nghe ? "pre" : "kind", t0: Date.now(), ok: 0, n: 0 });
  const [d, n] = countOf(all), head = `<h2>${PNAME[p]}</h2><p class="lead">${{ 3: "Đọc trước 3 câu hỏi rồi mới nghe. Cả 3 câu nằm trong cùng một đoạn.", 4: "Đọc trước 3 câu hỏi rồi mới nghe. Một người nói từ đầu đến cuối.", 6: "Nhận dạng đoạn, chọn từng chỗ trống, rồi nghe lại cả đoạn.", 7: "Nhìn bố cục để đoán dạng trong 10 giây, rồi mới trả lời câu hỏi." }[p]} Đã làm ${d}/${n} câu.</p>` + (forms.length > 2 ? seg(forms, V.form || "", "gform", "Loại đoạn") : "");
  const s = z.l[z.i];
  if (!s) return head + result(z.ok, z.n, praise(z.ok, z.n || 1), btn("g-re", "gagain", "Luyện tiếp", "pri") + back());
  const qs = z.qs || (z.qs = qsOf(s)), left = qs.filter((_, i) => z.picks[i] === undefined).length, full = !left, step = p === 6 ? `<ol class="steps">${["Nhận dạng đoạn", "Đọc lướt cả đoạn", "Chọn từng chỗ trống", "Nghe lại cả đoạn"].map((t, i) => `<li class="${i === (z.st === "kind" ? 0 : z.st === "read" ? 1 : full ? 3 : 2) ? "on" : ""}">${t}</li>`).join("")}</ol>` : "";
  const top = `<small>Đoạn ${z.i + 1}/${z.l.length}${full || !nghe && z.st !== "kind" ? ` · ${esc(s.kind || PNAME[p].split(": ")[1])}` : ""} · mức ${s.lv}</small>`;
  if (z.st === "pre") return head + `<div class="quiz">${top}<h3 class="sub">Đọc trước câu hỏi</h3><ol class="pre">${qs.map((q) => `<li><b>${esc(q.q)}</b><br>${q.opts.map(esc).join(" / ")}</li>`).join("")}</ol>${btn("b-ready", "ready", "Tôi đã đọc, bắt đầu nghe", "pri")}</div>`;
  if (z.st === "kind") {
    if (!z.kinds) { const o = [...new Set([...CT.sets.filter((x) => x.part === "7" || x.part === "6").map((x) => x.kind), "Hóa đơn", "Tin tuyển dụng", "Bài báo"])].filter((k) => k && k !== s.kind); z.kinds = shuffle([s.kind, ...shuffle(o).slice(0, 3)]); z.t0 = Date.now(); }
    const g = z.kpick, late = g === -1;
    return head + `<div class="quiz">${step}${top}${g === undefined ? `<div class="between"><b class="sub">Đây là dạng đoạn văn nào?</b><span class="tick" data-clock="g">10 giây</span></div>` : ""}<div class="docs ${s.form !== "don" ? "multi" : ""}">${docHTML({ doc: s.doc })}</div><div class="opts two2">${z.kinds.map((k, i) => `<button id="gk-${i}" data-act="gkind" data-arg="${i}" ${g !== undefined ? "disabled" : ""} class="${g !== undefined ? (k === s.kind ? "y" : i === g ? "n" : "") : ""}"><span>${esc(k)}</span></button>`).join("")}</div>${g !== undefined ? `<div class="exp" role="status"><b>${late ? "Hết 10 giây." : z.kinds[g] === s.kind ? "Đúng." : "Chưa đúng."}</b> Đây là ${esc(s.kind.toLowerCase())}. Biết dạng đoạn rồi thì đoán được thông tin nằm ở đâu.</div><div class="row">${btn("g-go", "gread", p === 6 ? "Đọc cả đoạn" : "Xem câu hỏi", "pri")}</div>` : ""}</div>`;
  }
  if (z.st === "read") return head + `<div class="quiz">${step}${top}<p class="q">Đọc lướt cả đoạn, chưa cần chọn đáp án. Đoạn này viết cho ai, để làm gì?</p>${docHTML({ doc: s.doc, blank: -1 })}<div class="row">${btn("g-go", "gdo", "Đã đọc, điền chỗ trống", "pri")}</div></div>`;
  const fill = p === 6 ? qs.map((q, i) => (z.picks[i] === undefined ? "" : q.opts[full ? q.ans : z.picks[i]])) : null, doc = s.doc ? `<div class="docs ${s.form !== "don" ? "multi" : ""}">${docHTML({ doc: s.doc, fill, blank: p === 6 ? 9 : 0 })}</div>` : "";
  return head + `<div class="quiz">${step}<div class="between">${top}${p === 7 ? `<span class="tick" data-clock="gt">${mmss((Date.now() - z.t0) / 1000)}</span>` : ""}</div>${nghe ? player({ say: s.say, au: s.au }) : doc}${qs.map((q, i) => { const pk = z.picks[i], dd = full || (p > 5 && pk !== undefined); return `<fieldset class="gq"><legend>${i + 1}. ${esc(q.q)}</legend><div class="opts">${q.opts.map((o, k) => `<button id="gq-${i}-${k}" data-act="gpick" data-arg="${i}:${k}" ${dd ? "disabled" : ""} aria-pressed="${pk === k}" class="${dd ? (k === q.ans ? "y" : k === pk ? "n" : "") : ""}"><b>${"ABCD"[k]}</b><span>${esc(o)}</span></button>`).join("")}</div>${dd ? explain({ ...q, script: false }, pk) : p === 7 ? `<details class="exp"><summary>Gợi ý</summary><p>Dạng câu: ${esc(q.type)}. ${TIP[q.type] || "Gạch từ khóa trong câu hỏi rồi tìm trong đoạn."}</p></details>` : ""}</fieldset>`; }).join("")}` +
    (full ? (nghe ? `<details class="exp" open><summary>Lời thoại</summary>${script(s.say)}</details><p class="note">Mẹo: đáp án đúng thường nói lại ý trong bài bằng từ khác. Từ giống hệt trong bài hay là bẫy.</p>` : "") + `<div class="row">${p === 6 ? btn("g-hear", "ghear", I.sound + "Nghe cả đoạn") : ""}${btn("q-word", "saveword", I.mark + "Lưu từ mới")}${btn("q-bad", "badq", I.flag + "Báo lỗi", "", qs[0].id)}${btn("g-next", "gnextset", z.i === z.l.length - 1 ? "Xem kết quả" : "Đoạn tiếp", "pri")}</div>` : nghe ? `<p class="note">Trả lời đủ ${qs.length} câu rồi mới hiện đáp án và lời thoại.</p>` : "") + `</div>`;
}
TICK.push(() => {
  const z = V.g, q = V.quiz;
  if (z && z.st === "kind" && z.kpick === undefined && R.v === "part-6" | R.v === "part-7") { const s = 10 - (Date.now() - z.t0) / 1000, e = document.querySelector('[data-clock="g"]'); if (e) { e.textContent = Math.max(0, Math.ceil(s)) + " giây"; if (s <= 0) { z.kpick = -1; render(); } } }
  if (z && z.st === "do") { const e = document.querySelector('[data-clock="gt"]'); if (e && z.picks.filter((x) => x !== undefined).length < z.qs.length) e.textContent = mmss((Date.now() - z.t0) / 1000); }
  if (q && q.per && q.i < q.qs.length && q.picks[q.i] === undefined) { const s = q.per - (Date.now() - q.t0) / 1000, e = document.querySelector('[data-clock="q"]'); if (e) e.textContent = Math.max(0, Math.ceil(s)) + " giây"; if (s <= 0) { q.picks[q.i] = -1; if (q.track) track(q.qs[q.i], -1); render(); } }
});

/* ---------- Từ đơn: âm gần giống, chép chính tả ---------- */
const wordQs = (nhom) => { const l = CT.goc.tu, cung = l.filter((x) => x.nhom === nhom); return shuffle(cung).slice(0, 8).map((x) => { const sai = shuffle([...cung, ...l]).filter((y, i, a) => y.w !== x.w && a.findIndex((v) => v.w === y.w) === i), gan = sai.filter((y) => y.nhom === nhom), o = shuffle([x, ...[...gan, ...sai.filter((y) => y.nhom !== nhom)].slice(0, 3)]); return { q: "Chọn hình đúng với từ bạn nghe", say: [["", x.w]], opts: o.map((y) => y.w), pics: true, hinh: o.map((y) => y.pic), ans: o.indexOf(x), ex: `${x.w}: ${x.m}.`, part: "Nghe từ đơn" }; }); };
const npSets = (n) => CT.sets.filter((s) => s.part === "np" && s.bai === n);
const clean = (s) => s.toLowerCase().replace(/[’‘]/g, "'").replace(/[^a-z0-9' ]+/g, " ").replace(/\s+/g, " ").trim();
// So câu gõ với câu gốc theo từng từ (dãy con chung dài nhất)
function diffWords(src, typed) {
  const a = src.split(/\s+/), k = a.map(clean), b = clean(typed).split(" ").filter(Boolean), n = a.length, m = b.length, t = Array.from({ length: n + 1 }, () => Array(m + 1).fill(0));
  for (let i = n - 1; i >= 0; i--) for (let j = m - 1; j >= 0; j--) t[i][j] = k[i] === b[j] ? t[i + 1][j + 1] + 1 : Math.max(t[i + 1][j], t[i][j + 1]);
  const out = []; let i = 0, j = 0; while (i < n) { if (j < m && k[i] === b[j]) { out.push([a[i], true]); i++; j++; } else if (j < m && t[i][j + 1] >= t[i + 1][j]) j++; else { out.push([a[i], !k[i]]); i++; } } return out;
}
const dictList = (lv) => shuffle([...setsOf(2, lv).map((s) => s.qs[0].q), ...[...setsOf(3, lv), ...setsOf(4, lv)].flatMap((s) => s.say.flatMap((l) => l[1].match(/[^.!?]+[.!?]+/g) || []))].map((t) => t.trim()).filter((t) => { const n = t.split(" ").length; return n >= 4 && n <= 14; })).slice(0, 10);

/* ---------- Lộ trình ---------- */
const WEEK = ["Thứ Hai", "Thứ Ba", "Thứ Tư", "Thứ Năm", "Thứ Sáu", "Thứ Bảy", "Chủ nhật"], TOPICS = ["Văn phòng và lịch họp", "Mua hàng, giao hàng", "Du lịch, khách sạn", "Tuyển dụng, nhân sự", "Thông báo, sự kiện", "Tài chính, hợp đồng"];
const lastRun = () => (RUNS || []).find((r) => r.done && r.parts);
function weakest() { // Part yếu nhất theo bài thi gần nhất, hoặc theo sổ lỗi sai
  const r = lastRun(); if (r) { const l = Object.entries(r.parts).filter(([p]) => p !== "tv").sort((a, b) => a[1][0] / a[1][1] - b[1][0] / b[1][1])[0]; if (l && l[1][0] < l[1][1]) return [+l[0], `${r.name} đúng ${l[1][0]}/${l[1][1]} câu`]; }
  const m = {}; X.err.forEach((e) => { const p = /^Part (\d)/.exec(e.part); if (p) m[p[1]] = (m[p[1]] || 0) + 1; }); const t = Object.entries(m).sort((a, b) => b[1] - a[1])[0]; return t && t[1] > 1 ? [+t[0], `sổ lỗi đang có ${t[1]} câu`] : null;
}
let RUNS = null, EXAMS = null, exErr = "", exBusy = false;
async function loadExams() { if (exBusy) return; exBusy = true; try { const r = await api("/api/toeic/exams"); RUNS = r.runs; EXAMS = r.exams; exErr = ""; } catch (e) { if (e.status === 401) { exBusy = false; return logout(true); } exErr = e.message; } exBusy = false; if (R.sp === "toeic" && ["thi", "test-thu", "lo-trinh"].includes(R.v) && !$("dlg").open) render(); }
const needExams = () => { if (EXAMS) return ""; if (!exErr) loadExams(); return exErr ? empty("wrong", "Chưa tải được đề thi", esc(exErr), btn("ex-re", "exretry", "Thử lại", "pri")) : '<p class="lead" role="status">Đang tải…</p>'; };

/* ---------- Phòng thi ---------- */
const partName = (p) => (p === "tv" ? "Từ vựng" : "Part " + p);
const NGHE = ["1", "2", "3", "4"];
function openRun(r) {
  const qs = r.sets.flatMap((s, si) => s.qs.map((q, i) => ({ ...qsOf({ ...s, qs: s.qs })[i], si, sp: s.part }))), old = read("toeic-run:" + r.run.id, {});
  Object.assign(MEDIA, r.media);
  TH = { ...r.run, media: r.media, sets: r.sets, qs, picks: { ...(old.picks || {}), ...(r.run.done ? {} : {}), ...(r.run.done ? r.run.picks : old.at ? {} : r.run.picks) }, marks: new Set(old.marks && !r.run.done ? old.marks : r.run.marks || []), i: 0, heard: old.heard ?? -1, end: Date.now() + r.left, dirty: false };
  if (!TH.done) { const f = qs.findIndex((q) => TH.picks[q.id] === undefined); TH.i = f < 0 ? 0 : f; } else drop("toeic-run:" + TH.id);
}
const keepRun = () => { TH.dirty = true; write("toeic-run:" + TH.id, { picks: TH.picks, marks: [...TH.marks], heard: TH.heard, at: Date.now() }); clearTimeout(TH.t); TH.t = setTimeout(() => saveRun().catch(() => { }), 1500); };
async function saveRun() { const z = TH; if (!z || z.done || !z.dirty) return; z.dirty = false; try { await api("/api/toeic/runs/" + z.id, { method: "PUT", body: { picks: z.picks, marks: [...z.marks] } }); z.off = false; } catch (e) { z.dirty = true; if (e.status === 401) return logout(true); z.off = !e.status || e.status >= 500; if (z.off && TH === z) { clearTimeout(z.t); z.t = setTimeout(() => saveRun().catch(() => { }), 8000); } } const s = $("th-net"); if (s) s.textContent = z.off ? "Mất mạng, bài đang lưu trên máy này" : "Đã lưu"; }
async function submitRun(auto) {
  const z = TH; if (!z || z.busy) return; z.busy = true; z.err = ""; hush(); clearTimeout(z.t); if (onRun()) render();
  try { const r = await api("/api/toeic/runs/" + z.id, { method: "POST", body: { picks: z.picks, marks: [...z.marks] } }); if (TH !== z) return; openRun(r); TH.fresh = true; TH.auto = auto; RUNS = null; TH.qs.forEach((q) => { const p = TH.picks[q.id]; CT.done[q.id] = p === q.ans ? 1 : 0; if (q.sp !== "tv") errBook(q, p === q.ans); }); doneTask("listen"); doneTask("read"); kiemThuong(true); } catch (e) { z.busy = false; if (e.status === 401) return logout(true); z.err = e.message; }
  if (onRun()) { render(); $("view").scrollTop = 0; } else toast(z.err ? "Bài thi chưa nộp được, mở lại Thi thử để nộp." : "Hết giờ, bài thi đã tự nộp.");
}
const onRun = () => TH && R.sp === "toeic" && R.v === (TH.kind === "vao" ? "test-thu" : "thi");
TICK.push(() => { if (!TH || TH.done) return; const s = Math.max(0, (TH.end - Date.now()) / 1000), e = $("th-clock"); if (e) { e.textContent = mmss(s); e.classList.toggle("hot", s < 300); } if (s <= 0 && !TH.busy && !TH.err) submitRun(true); });
// Phần nghe chạy liên tục từ đoạn đầu đến đoạn cuối, không tua lại
const ngheSets = () => TH.sets.map((s, i) => [s, i]).filter(([s]) => NGHE.includes(s.part)).map((x) => x[1]);
function playFrom(k) {
  const z = TH, l = ngheSets(); if (!z || z.done || k >= l.length) { if (z) z.live = false; if (onRun()) render(); return; }
  const si = l[k], s = z.sets[si], first = z.qs.findIndex((q) => q.si === si); z.live = true; z.heard = k; z.i = first; keepRun(); if (onRun()) render();
  const gap = s.part === "1" || s.part === "2" ? 5 : 8 * s.qs.length;
  start({ say: s.say, au: s.au }, () => { if (TH !== z || z.done) return; z.gapT = setTimeout(() => { if (TH === z && !z.done && z.live) playFrom(k + 1); }, gap * 1000); });
}
function runView() {
  const z = TH, n = z.qs.length, q = z.qs[z.i];
  if (z.err) return empty("wrong", "Chưa nộp được bài", esc(z.err) + " Câu trả lời vẫn còn trên máy này.", btn("th-re", "thsend", "Nộp lại", "pri"));
  if (z.busy) return empty("clock", "Đang chấm bài", "Chờ một chút nhé.");
  const vao = z.kind === "vao", l = ngheSets(), nghe = NGHE.includes(q.sp), done = z.qs.filter((x) => z.picks[x.id] !== undefined).length, group = z.qs.filter((x) => x.si === q.si), one = group.length === 1, wait = nghe && z.heard < l.indexOf(q.si);
  const by = [...new Set(z.qs.map((x) => x.sp))];
  const pal = `<div class="thpal">${by.map((p) => `<div><b>${partName(p)}</b><div class="pal">${z.qs.map((x, i) => (x.sp === p ? `<button id="th-${i}" data-act="thgo" data-arg="${i}" class="${z.picks[x.id] !== undefined ? "a" : ""}${z.marks.has(x.id) ? " m" : ""} ${x.si === q.si ? "c" : ""}" aria-label="Câu ${i + 1}${z.marks.has(x.id) ? ", đánh dấu" : ""}">${i + 1}</button>` : "")).join("")}</div></div>`).join("")}</div>`;
  const box = l.length && z.heard < l.length - 1 && !z.live ? `<div class="panel lis"><div><b>${z.heard < 0 ? "Phần nghe" : "Nghe tiếp phần còn lại"}</b><p class="note" style="margin:4px 0 0">Phát liên tục đến hết, mỗi đoạn một lần, không tua lại được. Bật loa trước khi bấm.</p></div>${btn("th-lis", "thlisten", I.sound + (z.heard < 0 ? "Bắt đầu nghe" : "Nghe tiếp"), "pri")}</div>` : z.live ? `<div class="panel lis on"><b>${I.sound}Đang phát ${partName(z.sets[l[z.heard]].part)}, đoạn ${z.heard + 1}/${l.length}</b><div class="bar pl"><i id="pl-bar" style="width:${plPos()}%"></i></div></div>` : "";
  V.wide = !vao;
  const body = `<div class="quiz">${nghe ? "" : ""}${picHTML(q.pic)}${q.doc ? `<div class="docs ${q.doc.includes("\n=====\n") ? "multi" : ""}">${docHTML({ doc: q.doc, blank: q.sp === "6" ? z.qs.indexOf(q) - z.qs.indexOf(group[0]) + 1 : 0, fill: q.sp === "6" ? group.map((g) => g.opts[z.picks[g.id]] || "") : null })}</div>` : ""}${wait && q.sp !== "3" && q.sp !== "4" ? `<p class="note">Câu này trả lời khi nghe tới.</p>` : ""}${group.map((g) => { const i = z.qs.indexOf(g); return `<fieldset class="gq ${one ? "one" : ""}"><legend>${i + 1}. ${esc(g.sp === "1" ? "Chọn câu mô tả đúng hình" : g.sp === "2" ? "Chọn câu trả lời phù hợp" : g.q)}</legend><div class="opts ${g.hide ? "abc" : ""}">${g.opts.map((o, k) => `<button id="tp-${i}-${k}" data-act="thpick" data-arg="${i}:${k}" aria-pressed="${z.picks[g.id] === k}"><b>${"ABCD"[k]}</b>${g.hide ? "" : `<span>${esc(o)}</span>`}</button>`).join("")}</div><div class="row small">${btn("tm-" + i, "thmark", I.mark + (z.marks.has(g.id) ? "Bỏ đánh dấu" : "Đánh dấu"), "", i)}${vao && z.picks[g.id] === undefined && one ? btn("ts-" + i, "thskip", "Không biết, bỏ qua", "", i) : z.picks[g.id] !== undefined ? btn("tc-" + i, "thclear", "Bỏ chọn", "", i) : ""}</div></fieldset>`; }).join("")}<div class="row between">${btn("th-prev", "thstep", "Trước", "", -1)}${btn("th-next", "thstep", "Sau", "pri", 1)}</div></div>`;
  return `<div class="exhead"><b>${esc(z.name)}<small>${done}/${n} câu đã trả lời · <span id="th-net">${z.off ? "Mất mạng, bài đang lưu trên máy này" : "Tự lưu"}</span></small></b><span id="th-clock" class="clock" role="timer">${mmss(Math.max(0, (z.end - Date.now()) / 1000))}</span>${btn("th-sub", "thsubmit", "Nộp bài", "pri")}</div>${box}${vao ? `<div class="bar" style="margin:8px 0 16px"><i style="width:${(z.i + 1) / n * 100}%"></i></div><h3 class="sub">${partName(q.sp)}${q.sp === "tv" ? " · khoảng 3 phút" : nghe ? " · cả phần nghe khoảng 12 phút" : " · cả phần đọc khoảng 12 phút"}</h3>${body}` : `<div class="room2"><div>${body}</div><aside>${pal}</aside></div>`}`;
}
const range = (n) => (n == null ? "" : Math.max(10, n - 30) + "–" + Math.min(990, n + 30));
const levelOf = (t) => (t < 300 ? 0 : t < 480 ? 1 : t < 620 ? 2 : t < 720 ? 3 : t < 820 ? 4 : 5);
const partLink = (p, lv = lvl() || 450) => (p === "tv" ? `toeic/${lv}-tu-vung` : `toeic/${lv}-luyen-${NGHE.includes(String(p)) ? "nghe" : "doc"}/part-${p}`);
function runDone() {
  const z = TH, vao = z.kind === "vao", tot = (z.nghe || 0) + (z.doc || 0), both = z.nghe != null && z.doc != null;
  if (z.look) return lookView();
  const weak = (z.types || []).filter((t) => t[3] < t[4]).map((t) => ({ part: t[1], type: t[2], ok: t[3], n: t[4] })).sort((a, b) => a.ok / a.n - b.ok / b.n || b.n - a.n).slice(0, 3);
  const lv = SYS[levelOf(tot)], start = SYS[Math.max(levelOf(tot), z.tv != null && z.tv < 4 ? 0 : 0)], tv = z.tv == null ? "" : z.tv < 3 ? "A1" : z.tv < 6 ? "A2" : z.tv < 9 ? "B1" : "B2";
  const cell = (a, b, c) => `<div><span>${a}</span><strong>${b}</strong><small>${c}</small></div>`;
  return `<div class="hero"><div><p>${z.auto ? "Hết giờ, bài đã tự nộp. " : ""}Điểm ước lượng</p><h2 class="big">${both ? range(tot) : `Đúng ${z.qs.length - z.wrong}/${z.qs.length}`}</h2>${vao && both ? `<p>Nên bắt đầu ở mức ${start[2].toLowerCase()}.</p>` : ""}</div>${vao ? (X.lv.includes(start[0]) ? link("b-cls", `toeic/${start[0]}-${start[0] === "mat-goc" ? "nghe-tu" : "tu-vung"}`, "Vào học " + start[2].toLowerCase()) : btn("b-cls", "lv", `Thêm ${start[2].toLowerCase()} vào lớp`, "", start[0])) : btn("th-look", "thlook", "Xem lại từng câu")}</div><div class="stats" style="margin-top:12px">${z.nghe != null ? cell("Nghe", z.nghe, "trên 495") : ""}${z.doc != null ? cell("Đọc", z.doc, "trên 495") : ""}${tv ? cell("Từ vựng", tv, `đúng ${z.tv}/10 câu`) : cell("Câu sai", z.wrong, "đã vào Sổ lỗi sai")}</div>` +
    `<h3>${weak.length ? "Nên luyện tiếp" : "Không sai câu nào"}</h3>${weak.length ? `<div class="list">${weak.map((w, i) => `<div class="item">${I[NGHE.includes(w.part) ? "sound" : "book"]}<span><b>Part ${w.part}: ${esc(w.type)}</b><small>Đúng ${w.ok}/${w.n}. ${TIP[w.type] || ""}</small></span>${link("wk-" + i, partLink(w.part), "Luyện")}</div>`).join("")}</div>` : '<p class="lead">Rất tốt. Thử một đề dài hơn nhé.</p>'}<h3>Theo từng Part</h3><div class="list">${Object.entries(z.parts || {}).map(([p, [ok, n]]) => `<div class="item"><span><b>${partName(p)}</b><div class="bar"><i style="width:${ok / n * 100}%"></i></div></span><span class="end">${ok}/${n} câu</span></div>`).join("")}</div><p class="note">Điểm ước lượng từ số câu đúng, chỉ để tham khảo. Điểm thi thật có thể khác.</p><div class="row">${vao ? btn("th-look", "thlook", "Xem lại từng câu") : ""}${btn("th-exit", "thexit", vao ? "Xong" : "Về danh sách đề")}${vao ? link("b-goal", "toeic/muc-tieu", "Chọn mức khác") : ""}</div>`;
}
function lookView() {
  const z = TH, f = z.f || "sai", l = z.qs.map((q, i) => i).filter((i) => (f === "sai" ? z.picks[z.qs[i].id] !== z.qs[i].ans : f === "dau" ? z.marks.has(z.qs[i].id) : true)), cur = l.includes(z.i) ? z.i : l[0], q = z.qs[cur];
  return `<h2>Xem lại bài</h2><p class="lead">${esc(z.name)}, ${at(z.at)}</p>${seg([["tat", "Tất cả"], ["sai", "Câu sai"], ["dau", "Đã đánh dấu"]], f, "thf", "Lọc câu")}${l.length ? `<div class="pal">${l.map((i) => `<button id="lk-${i}" data-act="thgo" data-arg="${i}" class="${z.picks[z.qs[i].id] === z.qs[i].ans ? "y" : "n"} ${i === cur ? "c" : ""}" aria-label="Câu ${i + 1}">${i + 1}</button>`).join("")}</div>${question({ ...q, script: !!(q.say && q.sp !== "1") }, z.picks[q.id] ?? -1, cur, z.qs.length, { tag: true, next: false, more: tipBox(q.type) + more(q) })}` : empty("check", f === "sai" ? "Không có câu sai" : "Chưa đánh dấu câu nào", "Chọn Tất cả để xem cả bài.")}<div class="row">${btn("th-res", "thlook", "Về kết quả")}</div>`;
}

Object.assign(VIEW, {
  chao() {
    const m = (t, b) => `<div class="msg"><span class="av">T</span><div><b>TOEIC</b><p>${t}</p>${b ? `<div class="row" style="margin-top:8px">${b}</div>` : ""}</div></div>`;
    return `<h2>Chào mừng bạn vào lớp TOEIC</h2><p class="lead">Đọc nhanh rồi bắt đầu học.</p>` + m("Muốn biết mình đang ở mức nào thì làm test thử. Không bắt buộc.", link("b-t", "toeic/test", "Làm test thử", X.lv.length ? "" : "pri")) + m("Muốn học từ theo truyện thì đi cùng Mun qua thị trấn Paw Town.", link("b-bd", "toeic/ban-do", "Mở bản đồ")) + m("Đã biết mình cần bao nhiêu điểm thì chọn thẳng mục tiêu. Các mục học của mức đó sẽ hiện ở thanh bên trái.", link("b-m", "toeic/muc-tieu", "Chọn mục tiêu")) + (X.lv.length ? m(`Bạn đang học ${SYS.filter((s) => X.lv.includes(s[0])).map((s) => s[2].toLowerCase()).join(", ")}.`, link("b-l", `toeic/${lvl() ? lvl() + "-tu-vung" : "mat-goc-nghe-tu"}`, "Học tiếp", "pri") + link("b-lt", "toeic/lo-trinh", "Xem lộ trình")) : "");
  },
  "muc-tieu": () => `<h2>Bạn muốn đạt bao nhiêu điểm?</h2><p class="lead">Chọn mức nào, các mục học của mức đó hiện ở thanh bên trái. Chọn nhiều mức cũng được.</p><div class="list">${SYS.map((s) => { const on = X.lv.includes(s[0]), n = s[0] === "mat-goc" ? "" : ` ${CT.sets.filter((x) => +x.part && x.lv <= +s[0]).reduce((a, x) => a + x.qs.length, 0)} câu, ${CT.words.filter((w) => w.lv <= +s[0]).length} từ.`; return `<div class="item ${on ? "done" : ""}">${on ? I.check : I.target}<span><b>${s[2]}</b><small>${s[3]}${n}</small></span>${on ? link("lg-" + s[0], `toeic/${s[0]}-${s[0] === "mat-goc" ? "nghe-tu" : "tu-vung"}`, "Vào học", "pri") : ""}${btn("lv-" + s[0], "lv", on ? "Bỏ chọn" : "Chọn", on ? "" : "pri", s[0])}</div>`; }).join("")}</div><p class="note">Mức cao gồm cả câu của các mức thấp hơn.</p>`,
  /* --- Mất gốc --- */
  "nghe-tu"() {
    const m = V.m || "hinh", co = [["danh", "Danh từ"], ["dong", "Động từ"], ["tinh", "Tính từ"]].filter((x) => CT.goc.tu.some((w) => w.nhom === x[0])), k = co.some((x) => x[0] === V.k) ? V.k : co[0][0];
    const top = `<h2>Nghe từ đơn</h2><p class="lead">${{ hinh: "Bấm Nghe, rồi chọn hình đúng với từ.", gan: "Hai từ nghe gần giống nhau. Bạn nghe được từ nào?", go: "Nghe rồi gõ lại từ vừa nghe." }[m]}</p>${seg([["hinh", "Chọn hình"], ["gan", "Âm gần giống"], ["go", "Gõ lại từ"]], m, "ntmode", "Kiểu luyện")}`;
    if (m === "go") return top + typing(V.ty || (V.ty = { l: shuffle(CT.goc.go).slice(0, 8), i: 0, ok: 0 }), "Từ");
    if (!V.quiz) V.quiz = m === "gan" ? quizOf(shuffle(CT.goc.gan).slice(0, 8).map((p) => { const a = Math.random() < .5 ? 0 : 1; return { q: "Bạn nghe được từ nào?", say: [["", p[a]]], opts: [p[0], p[1]], ans: a, ex: `${p[0]}: ${p[2]}. ${p[1]}: ${p[3]}.`, part: "Nghe từ đơn" }; }), { track: false }) : quizOf(wordQs(k), { track: false });
    return top + (m === "hinh" ? chips(co, k, "ntkind", "Loại từ") : "") + runQuiz(btn("z-re", "requiz", "Làm lại", "pri"));
  },
  "vi-tri"() {
    const z = V.pos || (V.pos = { i: 0, order: shuffle(CT.goc.vitri.map((_, i) => i)), ok: 0 }), n = CT.goc.vitri.length;
    if (z.i >= n) return "<h2>Tìm vị trí</h2><p class=\"lead\"></p>" + result(z.ok, n, z.ok === n ? "Bạn tìm đúng hết ngay lần đầu." : "Nghe lại các giới từ rồi thử lần nữa nhé.", btn("v-re", "respot", "Chơi lại", "pri"));
    const t = z.order[z.i], s = CT.goc.vitri[t], d = z.pick !== undefined;
    return `<h2>Tìm vị trí</h2><p class="lead">Con mèo đang trốn. Nghe câu mô tả rồi bấm vào đúng chỗ trong hình.</p><div class="quiz"><small>Câu ${z.i + 1}/${n}</small><div style="margin-top:8px">${player({ say: [["", "The cat is " + s.en + "."]] })}</div><div class="scene">${P.room}${CT.goc.vitri.map((p, i) => `<button class="spot ${d && i === t ? "y" : d && i === z.pick ? "n" : ""}" id="p-${i}" data-act="spot" data-arg="${i}" ${d ? "disabled" : ""} aria-label="Vị trí ${i + 1}" style="left:${p.x / 6.8}%;top:${p.y / 3.5}%">${d && i === t ? P.cat : ""}</button>`).join("")}</div>${d ? `<div class="exp" role="status"><b>${z.pick === t ? "Đúng." : "Chưa đúng."}</b> The cat is <b>${esc(s.en)}</b>: con mèo ở ${esc(s.vi)}.</div><div class="row">${btn("v-next", "nextspot", z.i === n - 1 ? "Xem kết quả" : "Câu tiếp", "pri")}</div>` : ""}</div>`;
  },
  "ngu-phap"() {
    const GR = CT.goc.bai, n = +R.sub, g = GR[n - 1], ma = (i) => GR[i - 1].n, pass = (i) => (X.gr[ma(i)] || 0) >= 7, can = (i) => i === 1 || pass(i - 1) || pass(i);
    if (!GR.length) return "<h2>Ngữ pháp nền tảng</h2>" + noSets();
    if (!g || !can(n)) return `<h2>Ngữ pháp nền tảng</h2><p class="lead">Học theo thứ tự. Đúng từ 7/10 câu là qua bài và mở bài tiếp theo.</p><div class="list">${GR.map((x, i) => `<button class="item ${pass(i + 1) ? "done" : ""}" id="gp-${i}" ${can(i + 1) ? `data-go="${here()}/${i + 1}"` : "disabled"}>${pass(i + 1) ? I.check : can(i + 1) ? I.book : I.lock}<span><b>Bài ${i + 1}. ${esc(x.t)}</b><small>${X.gr[x.n] !== undefined ? `Điểm cao nhất ${X.gr[x.n]}/10` : can(i + 1) ? `${Math.min(10, npSets(x.n).length)} câu luyện` : `Qua bài ${i} để mở`}</small></span></button>`).join("")}</div>`;
    if (V.quiz) { const z = V.quiz, ok = z.qs.filter((q, i) => q.ans === z.picks[i]).length; return `<h2>Luyện tập bài ${n}</h2><p class="lead">${esc(g.t)}</p>${runQuiz((ok / z.qs.length >= .7 && n < GR.length ? link("gp-next", here() + "/" + (n + 1), "Học bài " + (n + 1), "pri") : "") + btn("z-re", "requiz", "Xem lại bài học") + link("b-list", here(), "Danh sách bài"))}`; }
    return `<h2>${esc(g.t)}</h2><p class="lead">${esc(g.lead)}</p>${g.rows.length ? `<div class="wrapt"><table><thead><tr>${g.head.map((x) => `<th>${esc(x)}</th>`).join("")}</tr></thead><tbody>${g.rows.map((x) => `<tr>${x.map((y) => `<td>${esc(y)}</td>`).join("")}</tr>`).join("")}</tbody></table></div>` : ""}${g.ex.length ? `<h3>Ví dụ</h3><div class="list">${g.ex.map((x, i) => `<div class="item"><span><b>${esc(x[0])}</b><small>${esc(x[1])}</small></span><button class="ic" id="gs-${i}" data-act="say" data-arg="${esc(x[0])}" aria-label="Nghe câu ${i + 1}">${I.sound}</button></div>`).join("")}</div>` : ""}<div class="row">${btn("b-prac", "practice", `Làm ${Math.min(10, npSets(g.n).length)} câu luyện`, "pri")}${link("b-list", here(), "Danh sách bài")}</div>`;
  },
  /* --- Từ vựng --- */
  "tu-vung"() {
    const l = todayWords(R.lv), d = today(), n = known(R.lv);
    if (!l.length) return "<h2>Từ vựng hôm nay</h2>" + empty("cards", "Mức này chưa có từ", "Kho từ đang được thêm.");
    return `<h2>Từ vựng hôm nay</h2><p class="lead">Đã nhớ ${n}/${l.length} từ. Từ bấm “Ôn lại sau” sẽ vào mục Từ cần ôn.</p>${flash(l.map((w) => [w.w, w.m, w.pos, w.ex, w.vi]), btn("b-again", "mark", "Ôn lại sau", "", "r") + btn("b-know", "mark", "Đã nhớ", "pri", "k"))}<div class="dots" aria-hidden="true">${l.map((w, i) => `<i class="${d.w[w.n] || ""} ${i === (V.ci || 0) ? "c" : ""}"></i>`).join("")}</div><div class="row">${link("b-wt", here() + "/tu-test", "Kiểm tra 8 từ này")}${link("b-ct", here() + "/cum-tu", "Cụm từ hay đi cùng")}</div>`;
  },
  "tu-test"() {
    if (!V.quiz) V.quiz = quizOf(makeQuiz(todayWords(R.lv).map((w) => [w.w, w.m, w.ex]), 8).map((q) => ({ ...q, part: "Từ vựng" })));
    return `<h2>Kiểm tra từ</h2><p class="lead">Chọn nghĩa đúng của 8 từ hôm nay.</p>${runQuiz(btn("z-re", "requiz", "Làm lại", "pri") + back())}`;
  },
  "cum-tu"() {
    const l = CT.words.filter((w) => w.cum && w.lv <= R.lv).sort((a, b) => b.lv - a.lv);
    return `<h2>Cụm từ hay đi cùng</h2><p class="lead">Nhớ cả cụm thì làm Part 5 và Part 7 nhanh hơn.</p><div class="list">${l.map((w) => `<div class="item"><span><b>${esc(w.w)}</b><small>${esc(w.m)}<br><span lang="en">${esc(w.ex)}</span></small></span><button class="ic" id="cs-${w.n}" data-act="say" data-arg="${esc(w.ex || w.w)}" aria-label="Nghe ${esc(w.w)}">${I.sound}</button>${btn("ck-" + w.n, "keep", "Lưu ôn", "", w.n)}</div>`).join("")}</div><div class="row">${back()}</div>`;
  },
  "so-tu"() {
    if (V.on) { const l = V.list, w = l[V.ci || 0]; if (!w) return `<h2>Ôn từ</h2><p class="lead"></p>` + result(V.good, l.length, "Từ đã nhớ sẽ quay lại sau vài ngày, từ quên quay lại ngày mai.", btn("w-done", "wdone", "Về danh sách", "pri")); return `<h2>Ôn từ</h2><p class="lead">Nhớ nghĩa trong đầu trước rồi mới lật thẻ.</p>${flash(l.map((x) => [x.w, x.m, "", x.ex]), "").replace(/<div class="row">[\s\S]*$/, "")}<div class="row"><button class="btn" id="b-say" data-act="say" data-arg="${esc(w.w)}">${I.sound}Nghe</button>${btn("w-no", "wgrade", "Quên", "", 0)}${btn("w-ok", "wgrade", "Đã nhớ", "pri", 1)}</div>`; }
    const t = V.tab || "han", due = X.words.filter(isDue), l = t === "han" ? due : t === "them" ? X.words.filter((w) => w.own) : X.words;
    return `<h2>${due.length ? due.length + " từ cần ôn hôm nay" : "Từ cần ôn"}</h2><p class="lead">Nhớ một lần thì hôm sau hỏi lại, nhớ tiếp thì cách xa hơn: 2, 4, 7, 15 rồi 30 ngày.</p><div class="row" style="margin:0 0 16px">${due.length ? btn("w-go", "wstart", "Ôn ngay", "pri") : ""}${btn("w-add", "addword", I.plus + "Thêm từ")}</div>${seg([["han", "Đến hạn hôm nay"], ["tat", "Tất cả"], ["them", "Từ tự thêm"]], t, "wtab", "Lọc từ")}` +
      (l.length ? `<div class="list">${l.slice(0, 200).map((w) => { const i = X.words.indexOf(w); return `<div class="item"><span><b>${esc(w.w)}</b><small>${esc(w.m)}<br>${esc(w.src || "Tự thêm")}${w.miss ? ` · quên ${w.miss} lần` : ""} · ${w.due ? (isDue(w) ? "ôn hôm nay" : "ôn lại " + vn(w.due)) : "đã thuộc"}</small></span><button class="ic" id="ws-${i}" data-act="say" data-arg="${esc(w.w)}" aria-label="Nghe ${esc(w.w)}">${I.sound}</button>${isDue(w) ? btn("wk-" + i, "wknow", "Đã nhớ", "", i) : ""}<button class="ic" id="wx-${i}" data-act="wdel" data-arg="${i}" aria-label="Xóa ${esc(w.w)}">${I.x}</button></div>`; }).join("")}</div>` : empty("cards", t === "han" ? "Hôm nay không có từ nào đến hạn" : "Chưa có từ nào", "Bấm “Ôn lại sau” khi học thẻ, hoặc tự thêm từ bạn gặp.", lvl() ? link("b-goto", learn("tu-vung"), "Học từ hôm nay", "pri") : ""));
  },
  /* --- Nghe, đọc --- */
  "luyen-nghe": () => hubParts("Luyện nghe", "Bắt đầu từ Part 1 nếu bạn mới học.", [1, 2, 3, 4], ["Nhìn hình, chọn câu mô tả đúng", "Nghe câu hỏi, chọn câu trả lời", "Hai người nói chuyện, 3 câu hỏi", "Thông báo, tin nhắn, 3 câu hỏi"]) + `<h3>Luyện thêm</h3><div class="list"><button class="item" id="h-chep" data-go="${here()}/chep">${I.edit}<span><b>Chép chính tả</b><small>Nghe một câu, gõ lại, rồi nhại theo</small></span></button></div>`,
  "luyen-doc": () => hubParts("Luyện đọc", "Mỗi ngày 5 câu Part 5, thêm một đoạn Part 6 hoặc Part 7.", [5, 6, 7], [answered() >= 5 ? "Hôm nay đã xong 5 câu" : `Hôm nay còn ${5 - answered()} câu`, "4 chỗ trống trong một đoạn", "Đoạn đơn, đoạn kép, đoạn ba"]) + `<h3>Cụm từ hay đi cùng</h3><div class="list">${CT.words.filter((w) => w.cum && w.lv <= R.lv).slice(-3).map((w) => `<div class="item"><span><b>${esc(w.w)}</b><small>${esc(w.m)}</small></span></div>`).join("")}</div><div class="row">${link("h-cum", `toeic/${R.lv}-tu-vung/cum-tu`, "Xem tất cả cụm từ")}</div>`,
  "part-1"() {
    const l = setsOf(1); if (!l.length) return "<h2>Part 1</h2>" + noSets();
    if (!V.quiz) V.quiz = quizOf(order(l).slice(0, 10).flatMap(qsOf), { end: () => doneTask("listen") });
    return `<h2>${PNAME[1]}</h2><p class="lead">Nhìn hình trước, đoán từ sẽ nghe, rồi bấm Nghe.</p>` + runQuiz(btn("z-re", "requiz", "Luyện tiếp", "pri") + back(), quizOpt());
  },
  "part-2"() {
    const all = setsOf(2), f = V.f || ""; if (!all.length) return "<h2>Part 2</h2>" + noSets();
    if (!V.quiz) V.quiz = quizOf(order(all.filter((s) => !f || s.kind === f)).slice(0, 10).flatMap(qsOf), { end: () => doneTask("listen"), hear: [] });
    const z = V.quiz, q = z.qs[z.i], h = `<h2>${PNAME[2]}</h2><p class="lead">Đề thi không in chữ, nên câu và đáp án chỉ hiện sau khi bạn trả lời.</p>${chips([["", "Trộn dạng"], ...KINDS2.filter((k) => all.some((s) => s.kind === k)).map((k) => [k, k])], f, "pfilter", "Dạng câu hỏi")}`;
    if (q && z.hear[z.i] === undefined) return h + `<div class="quiz"><small>Câu ${z.i + 1}/${z.qs.length}</small>${player(q)}<p class="q">Bạn nghe được từ để hỏi nào?</p><div class="opts two2">${KINDS2.map((k, i) => `<button id="hk-${i}" data-act="hear" data-arg="${k}"><span>${k === "Yes/No" ? "Yes/No, lựa chọn" : k}</span></button>`).join("")}</div></div>`;
    return h + (q && z.picks[z.i] === undefined ? `<p class="exp" role="status"><b>${z.hear[z.i] === q.type ? "Đúng dạng rồi." : "Nghe lại nhé."}</b> Đây là câu ${esc(q.type)}. ${TIP[q.type] || ""}</p>` : "") + runQuiz(btn("z-re", "requiz", "Luyện tiếp", "pri") + back(), quizOpt());
  },
  "part-3": () => groupView(3), "part-4": () => groupView(4), "part-6": () => groupView(6), "part-7": () => groupView(7),
  chep() {
    const z = V.ty || (V.ty = { l: dictList(R.lv), i: 0, ok: 0, cau: true });
    return `<h2>Chép chính tả</h2><p class="lead">Nghe rồi gõ lại cả câu. Nghe bao nhiêu lần cũng được.</p>` + typing(z, "Câu") + `<div class="row">${back()}</div>`;
  },
  "part-5"() {
    const all = setsOf(5), f = V.f || "", h = `<h2>${PNAME[5]}</h2><p class="lead">Chọn xong có giải thích ngay. Hôm nay đã làm ${today().p5 || 0} câu, mục tiêu 5 câu.</p>`;
    if (!all.length) return h + noSets();
    const l = all.filter((s) => !f || s.kind === f);
    if (!V.quiz) return h + `<h3 class="sub">Dạng câu</h3>${chips([["", `Trộn dạng (${all.length})`], ...KINDS5.map((k) => [k, all.filter((s) => s.kind === k).length]).filter((x) => x[1]).map(([k, n]) => [k, `${k} (${n})`])], f, "pfilter", "Dạng câu")}<h3 class="sub">Thời gian</h3>${seg([["0", "Không tính giờ"], ["30", "30 giây mỗi câu"]], V.per || 0, "p5per", "Thời gian")}${f && TIP[f] ? `<p class="exp">${TIP[f]}</p>` : ""}<div class="row">${btn("p5-go", "p5go", `Bắt đầu ${Math.min(10, l.length)} câu`, "pri")}${back()}</div>`;
    const z = V.quiz, q = z.qs[z.i], m = z.marks || (z.marks = {});
    if (!q) { const mk = Object.keys(m).filter((k) => m[k]); return h + runQuiz(btn("z-re", "requiz", "Luyện tiếp", "pri") + (mk.length ? btn("p5-mk", "p5marks", `Làm lại ${mk.length} câu đánh dấu`) : "") + back()); }
    return h + runQuiz("", quizOpt({ back: true, time: `<div class="between"><span>${q.type ? esc(z.picks[z.i] !== undefined ? q.type : "") : ""}</span>${z.per && z.picks[z.i] === undefined ? '<span class="tick" data-clock="q"></span>' : ""}</div>`, foot: "", more: tipBox(q.type) + more(q) })) + `<div class="row">${btn("p5-m", "p5mark", I.mark + (m[z.i] ? "Bỏ đánh dấu" : "Đánh dấu câu này"))}</div>`;
  },
  /* --- Thi --- */
  "test-thu"() {
    if (TH && TH.kind === "vao") return TH.done ? runDone() : runView();
    const w = needExams(); if (w) return "<h2>Test thử</h2>" + w;
    const e = EXAMS.find((x) => x.kind === "vao"), old = e && RUNS.filter((r) => r.kind === "vao" && r.done), dở = e && RUNS.find((r) => r.kind === "vao" && !r.done);
    if (!e) return "<h2>Test thử</h2>" + empty("check", "Test thử đang tạm đóng", "Bạn chọn thẳng mục tiêu nhé.", link("b-skip", "toeic/muc-tieu", "Chọn mục tiêu", "pri"));
    const c = (l) => l.reduce((a, p) => a + (e.parts[p] || 0), 0);
    return `<h2>Test thử</h2><p class="lead">Không bắt buộc. Làm khoảng ${e.min} phút, trang ước lượng điểm và gợi ý mức nên bắt đầu.</p><div class="list">${[["cards", "Từ vựng", c(["tv"]), "3 phút", "Xác định mức từ A1 đến B2"], ["sound", "Nghe", c(NGHE), "12 phút", "Part 1 đến Part 4, nhớ bật loa"], ["book", "Đọc", c(["5", "6", "7"]), "12 phút", "Part 5 đến Part 7"]].map((x) => `<div class="item">${I[x[0]]}<span><b>${x[1]}</b><small>${x[4]}</small></span><span class="end">${x[2]} câu, ${x[3]}</span></div>`).join("")}</div><p class="note">Câu nào không biết thì bấm bỏ qua, đừng đoán. Đáp án hiện sau khi xong.</p><div class="row">${btn("b-test", "thstart", dở ? "Làm tiếp bài dở" : "Bắt đầu", "pri", e.id)}${link("b-skip", "toeic/muc-tieu", "Bỏ qua, tự chọn mục tiêu")}</div>` + (old.length ? `<h3>Các lần trước</h3>${runTable(old)}` : "");
  },
  thi() {
    if (TH && TH.kind !== "vao") return TH.done ? runDone() : runView();
    const w = needExams(); if (w) return "<h2>Thi thử</h2>" + w;
    const l = EXAMS.filter((e) => e.kind !== "vao"), done = RUNS.filter((r) => r.kind !== "vao" && r.done);
    return `<h2>Thi thử</h2><p class="lead">Phần nghe phát liên tục, không tua lại. Đáp án hiện sau khi nộp bài.</p>` + (l.length ? `<div class="list">${l.map((e) => { const run = RUNS.find((r) => r.exam === e.id && !r.done), n = done.filter((r) => r.exam === e.id).length; return `<div class="item">${n ? I.check : I.clock}<span><b>${esc(e.name)}</b><small>${e.n} câu, ${e.min} phút${n ? ` · đã thi ${n} lần` : ""}${run ? " · đang làm dở, đồng hồ vẫn chạy" : ""}</small></span>${btn("ex-" + e.id, "thstart", run ? "Làm tiếp" : n ? "Thi lại" : "Vào thi", "pri", e.id)}</div>`; }).join("")}</div>` : empty("clock", "Chưa có đề nào mở", "Đề mới sẽ hiện ở đây.")) + (l.some((e) => e.kind === "day") ? "" : '<p class="note">Đề đầy đủ 200 câu đang được soạn.</p>') + `<h3>Các lần trước</h3>` + (done.length ? runTable(done) : '<p class="lead">Thi xong một đề thì điểm Nghe, Đọc và tổng hiện ở đây.</p>');
  },
  /* --- Của bạn --- */
  "lo-trinh"() {
    if (!EXAMS && !exErr) loadExams();
    const p = X.plan || { date: "", min: 30 }, days = p.date ? Math.ceil((new Date(p.date + "T00:00") - new Date(TK + "T00:00")) / 864e5) : 0, lv = lvl(), wk = weakest();
    const st = new Date(now); st.setDate(st.getDate() - ((now.getDay() + 6) % 7)); const w0 = new Date(st), c0 = new Date(st); c0.setDate(c0.getDate() - 21);
    let cal = ["T2", "T3", "T4", "T5", "T6", "T7", "CN"].map((x) => `<span class="w">${x}</span>`).join("");
    for (let n = 0; n < 28; n++) { const d = new Date(c0); d.setDate(c0.getDate() + n); const k = key(d), s = dayDone(k); cal += `<span class="${s === 2 ? "h" : s ? "p" : ""} ${k === TK ? "t" : ""}" title="${k}">${d > now ? "" : d.getDate()}</span>`; }
    const base = [5, 2, 7, 3, 6, 4], plan = wk ? base.map((x, i) => (i === 3 || (i === 5 && !base.slice(0, 5).includes(wk[0])) ? wk[0] : x)) : base, wn = Math.floor((dayN + 3) / 7), extra = p.min >= 45 ? " + 10 câu sổ lỗi" : "", few = p.min <= 15;
    const week = WEEK.map((t, i) => { const d = new Date(w0); d.setDate(w0.getDate() + i); const k = key(d), s = dayDone(k), mini = i === 6; return `<div class="item ${s === 2 ? "done" : ""} ${k === TK ? "now" : ""}">${s === 2 ? I.check : I.cal}<span><b>${t}, ${d.getDate()}/${d.getMonth() + 1}</b><small>${mini ? "Mini test hoặc ôn lại cả tuần" : `${few ? "8 từ" : `8 từ + ${plan[i] === 5 && i ? 15 : 5} câu Part 5`}${plan[i] !== 5 ? " + Part " + plan[i] : few ? " + Part 5" : i ? "" : " + Part 1"}${extra}`}</small></span>${lv ? link("wd-" + i, mini ? "toeic/thi" : partLink(plan[i] === 5 && !few && !i ? 1 : plan[i], lv), k === TK ? "Học" : "Xem", k === TK ? "pri" : "") : ""}</div>`; }).join("");
    return `<h2>${days > 0 ? `Còn ${days} ngày đến ngày thi` : "Lộ trình của bạn"}</h2><p class="lead">${lv ? `Mục tiêu ${lv} điểm. ` : ""}${days > 0 ? `Mỗi ngày ${p.min} phút, tổng khoảng ${Math.round(days * p.min / 60)} giờ học.` : "Đặt ngày thi để biết còn bao nhiêu thời gian."}</p>` + (lv ? "" : `<div class="row" style="margin:0 0 20px">${link("lt-m", "toeic/muc-tieu", "Chọn mục tiêu", "pri")}</div>`) + `<h3>Việc hôm nay, xong ${percent()}%</h3><div class="list">${TASKS.map(([k, l, to]) => { const d = taskDone(k); return `<button class="item ${d ? "done" : ""}" id="t-${k}" data-go="${learn(to)}">${d ? I.check : I.hash}<span><b>${l}</b></span><span class="end">${k === "words" ? known() + "/8 từ" : k === "quiz" ? answered() + "/5 câu" : d ? "Xong" : "Chưa làm"}</span></button>`; }).join("")}</div><h3>Tuần này: ${TOPICS[wn % TOPICS.length].toLowerCase()}</h3>${wk ? `<p class="lead" style="margin-bottom:12px">Thêm Part ${wk[0]} vào tuần này vì ${esc(wk[1])}.</p>` : ""}<div class="list">${week}</div><div class="two" style="margin-top:28px"><div class="panel"><h3>Chuỗi ngày học</h3><div class="streak" style="margin:12px 0"><strong>${streak()}</strong><span>ngày liên tiếp</span></div><div class="cal">${cal}</div><p class="note">Xanh đậm: đủ 8 từ và 5 câu Part 5. Xanh nhạt: học một phần.</p></div><div class="panel"><h3>Kế hoạch</h3><form id="plan" class="form"><div class="f"><label for="pg">Mục tiêu điểm</label><select id="pg" name="lv">${SYS.slice(1).map((s) => `<option value="${s[0]}" ${s[0] === lv ? "selected" : ""}>${s[2]}</option>`).join("")}</select></div><div class="f"><label for="pd">Ngày thi dự kiến</label><input type="date" id="pd" name="date" min="${TK}" value="${esc(p.date)}"></div><fieldset class="f"><legend>Thời gian học mỗi ngày</legend><div class="pick">${[15, 30, 45, 60].map((g) => `<label><input type="radio" name="min" id="pm-${g}" value="${g}" ${+p.min === g ? "checked" : ""}>${g} phút</label>`).join("")}</div></fieldset><div><button class="btn pri" id="pok">Lưu kế hoạch</button></div></form></div></div>`;
  },
  "so-loi"() {
    if (V.quiz) return `<h2>Làm lại câu sai</h2><p class="lead">Đúng 2 lần thì câu tự rời khỏi sổ.</p>${runQuiz(btn("z-re", "requiz", "Về sổ lỗi sai", "pri"), { ...quizOpt(), tag: true })}`;
    const by = [...new Set(X.err.map((e) => e.part))].sort(), f = by.includes(V.f) ? V.f : "", l = X.err.filter((e) => !f || e.part === f);
    return `<h2>${X.err.length ? X.err.length + " câu cần làm lại" : "Sổ lỗi sai"}</h2><p class="lead">Câu bạn làm sai trong lớp TOEIC tự vào đây. Làm đúng 2 lần thì câu rời khỏi sổ.</p>` + (X.err.length ? (by.length > 1 ? chips([["", `Tất cả (${X.err.length})`], ...by.map((p) => [p, `${esc(p)} (${X.err.filter((e) => e.part === p).length})`])], f, "pfilter", "Lọc theo phần") : "") + `<div class="row" style="margin:0 0 16px">${btn("b-redo", "redo", `Làm lại ${Math.min(10, l.length)} câu`, "pri")}</div><div class="list">${l.map((e) => `<div class="item">${e.q.say ? I.sound : I.book}<span><b>${esc(e.q.q)}</b><small>${esc(e.part)}${e.q.type ? ", " + esc(e.q.type) : ""}. Đáp án đúng: ${esc(e.q.word || e.q.opts[e.q.ans])}</small></span><span class="end">${e.ok ? "Đã đúng 1 lần" : `Sai ${e.n} lần`}</span></div>`).join("")}</div>` : empty("check", "Chưa có câu sai", "Làm bài nghe, đọc hoặc thi thử. Câu nào sai sẽ tự lưu vào đây."));
  },
  dich() {
    const en = V.en !== false, r = V.tr;
    return `<h2>Dịch nhanh</h2><p class="lead">Dịch cả câu Anh Việt, rồi lưu từ mới để ôn.</p><form id="tr" class="form" style="gap:12px"><div class="between"><b>${en ? "Tiếng Anh sang tiếng Việt" : "Tiếng Việt sang tiếng Anh"}</b>${btn("tr-sw", "trswap", "Đổi chiều")}</div><div class="f"><label for="tx" class="vh">Đoạn cần dịch</label><textarea id="tx" name="t" maxlength="${CFG.dichKyTu}" style="min-height:130px" placeholder="${en ? "Dán câu tiếng Anh vào đây" : "Nhập câu tiếng Việt vào đây"}">${esc(V.tx || "")}</textarea><small>Tối đa ${CFG.dichKyTu} ký tự. ${CFG.dich ? "Chữ bạn nhập được gửi tới dịch vụ dịch MyMemory, đừng dán thông tin riêng tư." : "Web đang tắt phần dịch cả câu, chỉ tra được từ có trong kho."}</small></div><p class="err" role="alert">${esc(V.trErr || "")}</p><div><button class="btn pri" id="tok" ${V.trBusy ? "disabled" : ""}>${V.trBusy ? "Đang dịch…" : "Dịch"}</button></div></form>` +
      (r ? `<h3>Kết quả</h3>${r.b ? `<div class="panel"><p class="big2" lang="${r.en ? "vi" : "en"}">${esc(r.b)}</p><div class="row">${btn("tr-say", "say", I.sound + "Nghe tiếng Anh", "", r.en ? r.a : r.b)}${btn("tr-cp", "trcopy", "Chép")}${btn("tr-sv", "trsave", "Lưu vào từ cần ôn")}</div></div>` : ""}${r.words.length ? `<h3>Từ đáng lưu</h3><div class="list">${r.words.map((w) => `<div class="item"><span><b>${esc(w.w)}</b><small>${esc(w.pos || "")} ${esc(w.m)}</small></span><button class="ic" id="ts-${w.n}" data-act="say" data-arg="${esc(w.w)}" aria-label="Nghe ${esc(w.w)}">${I.sound}</button>${btn("tk-" + w.n, "keep", "Lưu ôn", "", w.n)}</div>`).join("")}</div>` : r.b ? "" : empty("book", "Chưa có trong kho từ", "Thử một từ khác nhé.")}` : "") +
      (X.tr.length ? `<div class="between" style="margin-top:28px"><h3 style="font-size:18px">Dịch gần đây</h3>${btn("tr-cl", "trclear", "Xóa hết")}</div><div class="list" style="margin-top:10px">${X.tr.slice(0, 10).map((t, i) => `<button class="item" id="th-h${i}" data-act="tragain" data-arg="${i}"><span><b>${esc(t.a)}</b>${t.b ? `<small>${esc(t.b)}</small>` : ""}</span></button>`).join("")}</div>` : "");
  },
});
const runTable = (l) => `<div class="wrapt"><table><thead><tr><th>Đề</th><th>Ngày</th><th>Nghe</th><th>Đọc</th><th>Tổng</th><th></th></tr></thead><tbody>${l.map((r) => `<tr><td>${esc(r.name)}</td><td>${at(r.at)}</td><td>${r.nghe ?? "–"}</td><td>${r.doc ?? "–"}</td><td><b>${(r.nghe || 0) + (r.doc || 0)}</b></td><td>${btn("rv-" + r.id, "threview", "Xem lại", "", r.id)}</td></tr>`).join("")}</tbody></table></div>`;
const hubParts = (t, d, ps, ds) => `<h2>${t}</h2><p class="lead">${d}</p><div class="list">${ps.map((p, i) => { const [a, n] = countOf(setsOf(p)); return `<button class="item ${n && a === n ? "done" : ""}" id="h-${p}" data-go="${here()}/part-${p}">${I[p < 5 ? "sound" : "book"]}<span><b>${PNAME[p]}</b><small>${ds[i]}</small><div class="bar"><i style="width:${n ? a / n * 100 : 0}%"></i></div></span><span class="end">${a}/${n} câu</span></button>`; }).join("")}</div>`;
// Khung gõ lại từ hoặc câu vừa nghe
function typing(z, unit) {
  const n = z.l.length, t = z.l[z.i]; if (!n) return noSets(); if (z.i >= n) return result(z.ok, n, praise(z.ok, n), btn("ty-re", "tyagain", "Làm bài mới", "pri"));
  const d = z.typed !== undefined, w = d ? diffWords(t, z.typed) : [], good = w.filter((x) => x[1]).length;
  return `<div class="quiz"><small>${unit} ${z.i + 1}/${n}</small>${player({ say: [["", t]] })}<form id="ty" class="form" style="gap:12px"><div class="f"><label for="tyt">Bạn nghe được gì?</label><input id="tyt" name="t" autocomplete="off" autocapitalize="off" spellcheck="false" maxlength="300" value="${esc(z.typed || "")}" ${d ? "readonly" : ""}></div>${d ? "" : `<div class="row" style="margin:0"><button class="btn pri" id="tyok">Kiểm tra</button>${btn("ty-skip", "tyskip", "Xem đáp án")}</div>`}</form>${d ? `<div class="exp" role="status"><b>Đúng ${good}/${w.length} từ.</b><p class="dict" lang="en">${w.map(([x, ok]) => `<span class="${ok ? "y" : "n"}">${esc(x)}</span>`).join(" ")}</p></div>${z.cau ? `<div class="exp"><b>Nhại theo câu này</b><p>Nghe lại, đọc to theo rồi so giọng của bạn. Bản ghi chỉ nằm trên máy bạn.</p><div class="row">${btn("rec", "rec", REC ? "Dừng ghi" : "Ghi âm", REC ? "bad" : "")}${z.rec ? `<audio controls src="${z.rec}"></audio>` : ""}</div></div>` : ""}<div class="row">${btn("ty-next", "tynext", z.i === n - 1 ? "Xem kết quả" : "Tiếp", "pri")}</div>` : ""}</div>`;
}
let REC = null;
const stopRec = () => { if (REC) { REC.stop(); REC = null; } };
async function doTranslate(t) {
  t = t.trim(); if (!t) return; const en = V.en !== false, v = V, find = (s) => { const k = " " + clean(s) + " "; return CT.words.filter((w) => k.includes(" " + clean(w.w) + " ") || (!w.cum && new RegExp(" " + clean(w.w).replace(/e$/, "") + "(e?s|e?d|ing) ").test(k))).slice(0, 8); };
  v.tx = t; v.trErr = ""; const plain = (s) => s.toLowerCase().trim(), one = CT.words.filter((w) => (en ? plain(w.w) === plain(t) : plain(w.m).split(/[,;]\s*/).includes(plain(t))));
  if (!CFG.dich) { v.tr = { a: t, b: "", en, words: one.length ? one : en ? find(t) : [] }; return render(); }
  v.trBusy = true; render();
  try { const b = (await api("/api/toeic/translate", { method: "POST", body: { text: t, from: en ? "en" : "vi" } })).text; v.tr = { a: t, b, en, words: [...new Set([...one, ...find(en ? t : b)])] }; X.tr = [{ a: t, b, en }, ...X.tr.filter((x) => x.a !== t)].slice(0, 30); saveSpace(); } catch (e) { if (e.status === 401) return logout(true); v.trErr = e.message; if (one.length) v.tr = { a: t, b: "", en, words: one }; }
  v.trBusy = false; if (V === v) render();
}
const newG = () => { const f = V.form; V.g = null; V.form = f; };
Object.assign(ACT, {
  jointoeic() { X.toeic = true; saveSpace(); go("toeic"); toast("Đã vào lớp TOEIC."); },
  lv(k) { const s = SYS.find((x) => x[0] === k), on = X.lv.includes(k); X.lv = on ? X.lv.filter((x) => x !== k) : [...X.lv, k]; X.lv.sort((a, b) => SYS.findIndex((x) => x[0] === a) - SYS.findIndex((x) => x[0] === b)); saveSpace(); render(); toast(on ? "Đã bỏ " + s[2].toLowerCase() + "." : s[2] + " đã hiện ở thanh bên."); },
  mark(v) { const w = todayWords(R.lv)[V.ci || 0]; today().w[w.n] = v; if (v === "r") addWord(w.w, w.m, w.ex, "Thẻ từ vựng"); save(); if ((V.ci || 0) < todayWords(R.lv).length - 1) V.ci = (V.ci || 0) + 1; render(); if (known(R.lv) === 8 && v === "k") toast("Xong 8 từ hôm nay."); },
  keep(n) { const w = CT.words.find((x) => x.n === +n); toast(addWord(w.w, w.m, w.ex, w.cum ? "Cụm từ" : "Kho từ") ? "Đã lưu vào Từ cần ôn." : "Từ này đã có, đặt lại ôn hôm nay."); shell(); },
  wtab(k) { V.tab = k; render(); }, wstart() { V.list = shuffle(X.words.filter(isDue)).slice(0, 30); V.on = true; V.ci = 0; V.good = 0; render(); }, wgrade(ok) { grade(V.list[V.ci], +ok); V.good += +ok; V.ci++; hush(); render(); }, wdone() { V = {}; render(); },
  wknow(i) { grade(X.words[i], true); render(); }, wdel(i) { X.words.splice(+i, 1); saveSpace(); render(); }, addword: () => popup("word"), saveword: () => popup("word"), badq: (k) => popup("badq", k),
  ntmode(k) { hush(); V = { m: k }; render(); }, ntkind(k) { hush(); V = { m: "hinh", k }; render(); },
  spot(i) { const z = V.pos; z.pick = +i; const ok = z.pick === z.order[z.i]; if (ok) z.ok++; nhipDung(ok); render(); $("v-next").focus(); }, nextspot() { V.pos.i++; delete V.pos.pick; render(); if (V.pos.i < CT.goc.vitri.length) ACT.play(); }, respot() { V.pos = null; render(); },
  practice() { const n = CT.goc.bai[+R.sub - 1].n; V.quiz = quizOf(shuffle(npSets(n)).slice(0, 10).flatMap(qsOf), { end(ok) { const diem = Math.round(ok / this.qs.length * 10); if (diem > (X.gr[n] ?? -1)) { X.gr[n] = diem; saveSpace(); } } }); if (!V.quiz.qs.length) { V.quiz = null; return toast("Bài này chưa có câu luyện."); } render(); },
  redo() { const l = X.err.filter((e) => !V.f || e.part === V.f); V.quiz = quizOf(l.slice(0, 10).map((e) => ({ ...e.q, part: e.part }))); render(); },
  pfilter(k) { hush(); const p = V.per; V = { f: k, per: p }; render(); }, p5per(k) { V.per = +k; render(); }, p5go() { V.quiz = quizOf(order(setsOf(5).filter((s) => !V.f || s.kind === V.f)).slice(0, 10).flatMap(qsOf), { per: V.per || 0 }); render(); },
  p5mark() { const z = V.quiz; z.marks[z.i] = !z.marks[z.i]; render(); }, p5marks() { const z = V.quiz; V.quiz = quizOf(z.qs.filter((_, i) => z.marks[i]), { per: z.per }); render(); },
  hear(k) { const z = V.quiz; z.hear[z.i] = k; render(); },
  gform(k) { V = { form: k }; render(); }, gagain() { newG(); render(); }, ready() { V.g.st = "do"; V.g.t0 = Date.now(); render(); ACT.play(); },
  gkind(i) { V.g.kpick = +i; render(); $("g-go").focus(); }, gread() { V.g.st = R.v === "part-6" ? "read" : "do"; V.g.t0 = Date.now(); render(); $("view").scrollTop = 0; }, gdo() { V.g.st = "do"; render(); },
  gpick(a) { const z = V.g, [i, k] = a.split(":").map(Number); z.picks[i] = k; const all = z.qs.every((_, n) => z.picks[n] !== undefined), nghe = !z.l[z.i].doc; if (!nghe) track(z.qs[i], k); if (all) { if (nghe) z.qs.forEach((q, n) => track(q, z.picks[n])); z.ok += z.qs.filter((q, n) => q.ans === z.picks[n]).length; z.n += z.qs.length; doneTask(nghe ? "listen" : "read"); } render(); },
  gnextset() { const z = V.g; hush(); Object.assign(z, { i: z.i + 1, picks: [], qs: null, kinds: null, kpick: undefined, st: R.v === "part-3" || R.v === "part-4" ? "pre" : "kind", t0: Date.now() }); render(); $("view").scrollTop = 0; $("view").focus({ preventScroll: true }); },
  ghear() { const z = V.g; toggle({ say: [["", z.l[z.i].doc.replace(/\((\d)\)/g, (m, n) => z.qs[n - 1].opts[z.qs[n - 1].ans])]] }); },
  tyskip() { V.ty.typed = ""; render(); }, tynext() { stopRec(); const z = V.ty; z.i++; delete z.typed; if (z.rec) URL.revokeObjectURL(z.rec); delete z.rec; if (z.i === z.l.length && z.cau) doneTask("listen"); hush(); render(); if ($("tyt")) { $("tyt").focus(); ACT.play(); } }, tyagain() { V.ty = null; render(); },
  async rec() {
    if (REC) return stopRec(); if (!navigator.mediaDevices || !window.MediaRecorder) return toast("Trình duyệt này không ghi âm được."); hush(); const z = V.ty;
    try { const st = await navigator.mediaDevices.getUserMedia({ audio: true }), m = new MediaRecorder(st), l = []; m.ondataavailable = (e) => l.push(e.data); m.onstop = () => { st.getTracks().forEach((t) => t.stop()); if (V.ty === z && z.typed !== undefined) { z.rec = URL.createObjectURL(new Blob(l, { type: m.mimeType })); render(); } }; m.start(); REC = m; setTimeout(() => { if (REC === m) stopRec(); }, 30000); render(); } catch { toast("Bạn cần cho phép dùng micro để ghi âm."); }
  },
  trswap() { const t = $("tx").value; V = { en: V.en === false, tx: V.tr && V.tr.b && t === V.tx ? V.tr.b : t }; render(); }, tragain(i) { const t = X.tr[i]; V = { en: t.en }; doTranslate(t.a); $("view").scrollTop = 0; }, trclear() { X.tr = []; saveSpace(); render(); },
  trcopy: () => copyText(V.tr.b, "Đã chép bản dịch."), trsave() { const r = V.tr, w = (r.en ? r.a : r.b).slice(0, 100), m = (r.en ? r.b : r.a).slice(0, 300); addWord(w, m, "", "Dịch", true); shell(); toast("Đã lưu vào Từ cần ôn."); },
  exretry() { exErr = ""; render(); }, async thstart(k) { if (TH && !TH.done && TH.exam !== k && !confirm("Bạn đang có bài thi khác chưa nộp, đồng hồ bài đó vẫn chạy. Vẫn vào bài này?")) return; hush(); try { if (TH && !TH.done) await saveRun(); openRun(await api("/api/toeic/exams/" + k + "/start", { method: "POST" })); RUNS = null; EXAMS = null; render(); } catch (e) { oops(e); } },
  async threview(k) { try { openRun(await api("/api/toeic/runs/" + k)); render(); $("view").scrollTop = 0; } catch (e) { oops(e); } },
  thgo(i) { TH.i = +i; render(); }, thstep(d) { const z = TH, si = z.qs[z.i].si + +d; if (si < 0 || si >= z.sets.length) return +d > 0 ? ACT.thsubmit() : undefined; z.i = z.qs.findIndex((q) => q.si === si); render(); $("view").scrollTop = 0; },
  thpick(a) { const [i, k] = a.split(":").map(Number), z = TH; z.picks[z.qs[i].id] = k; keepRun(); if (z.kind === "vao" && !z.live && z.qs.filter((q) => q.si === z.qs[i].si).length === 1 && z.i < z.qs.length - 1) setTimeout(() => { if (TH === z && z.i === i && !z.done) ACT.thstep(1); }, 250); render(); },
  thclear(i) { delete TH.picks[TH.qs[i].id]; keepRun(); render(); }, thskip() { ACT.thstep(1); }, thmark(i) { const k = TH.qs[i].id; TH.marks.has(k) ? TH.marks.delete(k) : TH.marks.add(k); keepRun(); render(); }, thlisten() { playFrom(TH.heard + 1); },
  thsubmit() { const n = TH.qs.filter((q) => TH.picks[q.id] === undefined).length; if (confirm(n ? `Còn ${n} câu chưa làm. Nộp bài luôn?` : "Nộp bài?")) { clearTimeout(TH.gapT); submitRun(false); } }, thsend() { TH.err = ""; submitRun(false); },
  thlook() { TH.look = !TH.look; hush(); render(); $("view").scrollTop = 0; }, thf(k) { TH.f = k; TH.look = true; render(); }, thexit() { TH = null; render(); },
});
Object.assign(SUB, {
  ty(v) { if (!v.t.trim()) return toast("Bạn gõ lại câu vừa nghe nhé."); const z = V.ty; z.typed = v.t; if (diffWords(z.l[z.i], v.t).every((x) => x[1])) z.ok++; hush(); render(); $("ty-next").focus(); },
  tr: (v) => doTranslate(v.t),
  plan(v) { if (v.date && v.date <= TK) return toast("Ngày thi phải sau hôm nay."); X.plan = { date: v.date, min: +v.min }; if (!X.lv.includes(v.lv)) { X.lv = [...X.lv.filter((k) => k === "mat-goc" || +k < +v.lv), v.lv]; } X.lv = X.lv.filter((k) => k === "mat-goc" || +k >= +v.lv); saveSpace(); render(); toast("Đã lưu kế hoạch."); },
});
Object.assign(DEF, {
  word: { t: "Thêm từ cần ôn", ok: "Lưu từ", f: () => { const s = String(window.getSelection()).trim(); return [["w", "Từ hoặc cụm từ tiếng Anh", "text", "", "", s.length < 60 ? s : "", 100], ["m", "Nghĩa tiếng Việt", "text", "", "", "", 300], ["ex", "Ví dụ (không bắt buộc)", "text", "", "", "", 300]]; }, go(v) { if (!v.w.trim() || !v.m.trim()) throw Error("Bạn nhập cả từ và nghĩa nhé."); addWord(v.w, v.m.trim(), v.ex.trim(), "Tự thêm", true); if (R.v === "so-tu") render(); else shell(); toast("Đã lưu từ."); } },
  badq: { t: "Báo lỗi câu này", ok: "Gửi báo lỗi", f: [["text", "Câu này sai ở đâu?", "area", "", "Ví dụ: đáp án C cũng đúng", "", 500]], async go(v, k) { if (!v.text.trim()) throw Error("Bạn mô tả lỗi một chút nhé."); const [sid, i] = k.split(":"); await api("/api/toeic/report", { method: "POST", body: { id: sid, i: +i, text: v.text } }); toast("Cảm ơn bạn. Quản trị viên sẽ xem câu này."); } },
});
addEventListener("hashchange", stopRec);
