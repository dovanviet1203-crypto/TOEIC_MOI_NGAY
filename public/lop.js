/* Lớp học của giáo viên và lớp tự học: soạn bài, giao bài, làm bài, bảng điểm. */
const KIND = { "bai-giang": ["Bài giảng", "book", "Chữ, tệp, thẻ và câu hỏi thử theo thứ tự"], "the-lat": ["Thẻ lật", "cards", "Từ, nghĩa và ví dụ để học thuộc"], "cau-hoi": ["Câu hỏi", "ask", "Luyện tập, làm xong câu nào có giải thích câu đó"], test: ["Test nhanh", "check", "Kiểm tra ngắn đi kèm một bài giảng"], "bai-thi": ["Bài thi", "clock", "Đề riêng chia nhiều phần, có giờ mở, giờ đóng và điểm đạt"], "tai-lieu": ["Tài liệu", "file", "Tệp PDF, Word, ảnh, âm thanh hoặc bài đọc"] };
const at = (t) => (t ? new Date(t).toLocaleString("vi-VN", { day: "numeric", month: "numeric", hour: "2-digit", minute: "2-digit" }) : "");
const shape = (c) => c;
async function loadClasses() { const r = await api("/api/classes"); CL = r.classes; WAITS = r.waits; }
const plainClass = ({ dirty, busy, retry, ...c }) => c;
// Lưu lớp: mỗi lớp gửi lần lượt để không đè nhau
const saveClass = (c) => { c.dirty = true; clearTimeout(c.retry); if (!c.busy) pushClass(c); };
const classBody = (c) => ({ name: c.name, desc: c.desc || "", goal: c.goal, approve: !!c.approve, openScores: !!c.openScores, rev: c.rev, topics: c.topics, tasks: c.tasks });
async function pushClass(c) {
  c.busy = true;
  while (c.dirty) {
    c.dirty = false;
    try { c.rev = (await api("/api/classes/" + c.id, { method: "PUT", body: classBody(c) })).rev; } catch (e) {
      c.busy = false; if (e.status === 401) return logout(true);
      if (!e.status || e.status >= 500 || e.status === 429) { c.dirty = true; c.retry = setTimeout(() => pushClass(c), 5000); return toast("Chưa lưu được lên máy chủ, đang thử lại."); }
      try { await loadClasses(); V = {}; render(); } catch { }
      return toast(e.message + " Đã tải lại bản trên máy chủ.");
    }
  }
  c.busy = false;
}
// Lớp tạo từ bản thử đầu tiên (lưu trên trình duyệt): chuyển lên máy chủ một lần
function oldClass(c) {
  const its = [...(c.notes || []).map((n) => ({ id: n.id, kind: n.kind, name: n.title, text: n.text })), ...(c.decks || []).map((d) => ({ id: d.id, kind: "the-lat", name: d.name, cards: d.cards }))];
  return { ...c, topics: c.topics || (its.length ? [{ id: id(), name: "Nội dung", items: its }] : []), tasks: (c.tasks || []).map((t) => ({ id: t.id, item: t.item || t.deck, due: t.due })) };
}
async function moveOld() {
  let n = 0;
  for (const old of read("toeic-classes", []).filter((c) => c.owner === uid())) {
    const o = oldClass(old); let c;
    try { c = (await api("/api/classes", { method: "POST", body: { name: o.name, goal: o.goal, self: !!o.self } })).class; await api("/api/classes/" + c.id, { method: "PUT", body: { ...classBody(o), rev: c.rev } }); write("toeic-classes", read("toeic-classes", []).filter((x) => x.id !== o.id)); n++; } catch { if (c) await api("/api/classes/" + c.id, { method: "DELETE" }).catch(() => { }); }
  }
  if (n) toast("Đã chuyển " + n + " lớp từ trình duyệt lên tài khoản.");
}
// Lấy bản mới khi quay lại trang, trừ khi đang làm bài hoặc soạn dở
const idle = () => S.user && READY && !admin() && !["quiz", "edit", "pos", "g", "ty", "cq", "bl", "bp", "bf"].some((k) => V[k]) && !(TH && !TH.done) && !(EX && (!EX.done || EX.busy)) && !$("dlg").open && !CL.some((c) => c.dirty || c.busy) && ![...document.querySelectorAll("#view input,#view textarea,#view select")].some((e) => e === document.activeElement || (e.type === "radio" || e.type === "checkbox" ? e.checked !== e.defaultChecked : "defaultValue" in e && e.value !== e.defaultValue));
async function refresh() {
  if (!idle()) return;
  try { const old = JSON.stringify([CL.map(plainClass), WAITS]), r = await api("/api/classes"); if (!idle() || old !== JSON.stringify([CL.map(plainClass), WAITS]) || JSON.stringify([r.classes, r.waits]) === old) return; CL = r.classes; WAITS = r.waits; if (!R.land && R.sp !== "toeic") render(); } catch (e) { if (e.status === 401) logout(true); }
}
const myClasses = () => (uid() ? CL : []);
const isOwner = (c) => !!c && c.owner === uid();
const items = (c) => c.topics.flatMap((t) => t.items);
const full = (x) => !!(x.text || x.n || [x.blocks, x.cards, x.qs, x.files].some((l) => l && l.length));
const setItem = (o) => { Object.assign(R.item, o); saveClass(R.s.cls); };
const graded = (x) => laTest(x) || x.kind === "cau-hoi";
const mineOf = (c, k) => c.scores.filter((s) => s.uid === uid() && s.item === k);
const bestOf = (l) => l.reduce((a, b) => (!a || b.ok / b.n > a.ok / a.n ? b : a), null);
const hasSeen = (c, k, u = uid()) => c.seen.some((s) => s.k === k && s.u === u);
const isDone = (c, x) => (graded(x) ? mineOf(c, x.id).length > 0 : hasSeen(c, x.id));
const dueOf = (c, k) => { const l = c.tasks.filter((t) => t.item === k && t.due); return l.length ? l.reduce((a, b) => (a.due > b.due ? a : b)) : null; };
const past = (d) => !!d && new Date(d) < new Date();
const inSelf = () => R.s.cls.self;

function classSpace(k) {
  const c = myClasses().find((x) => x.id === k); if (!c) return null;
  const own = isOwner(c), todo = own ? 0 : c.tasks.filter((t) => { const x = items(c).find((y) => y.id === t.item); return x && !isDone(c, x); }).length;
  return { name: c.name, sub: c.self ? "Lớp tự học" : own ? "Mã lớp " + c.code : "Giáo viên " + c.ownerName, cls: c, cats: [
    ...(c.self ? [] : [["Chung", [["thong-bao", "Thông báo", "bell", ""], ["bai-giao", "Bài được giao", "check", "", todo], ...(own ? [] : [["diem", "Điểm của bạn", "chart", ""], ["ve-lop", "Về lớp này", "user", ""]])]]]),
    ...(c.self && !c.topics.length ? [["", [["bat-dau", "Bắt đầu", "book", "", 0, "trong"]]]] : []),
    ...c.topics.map((t) => [t.name + (t.on === false ? " (đang ẩn)" : ""), t.items.map((x) => [x.id, x.name, KIND[x.kind][1], KIND[x.kind][0], own ? (x.on === false ? "an" : 0) : isDone(c, x) ? "ok" : 0, x.kind, x]), t]),
    ...(own ? [["Quản lý lớp", [...(c.self ? [] : [["hoc-vien", "Học viên", "user", "", c.waiting.length], ["bang-diem", "Bảng điểm", "chart", ""]]), ["cai-dat", "Cài đặt lớp", "gear", ""]]]] : [])] };
}

/* ---------- Hiện một câu hỏi của lớp ---------- */
const QK = { tn: "Trắc nghiệm", ds: "Đúng hay sai", dien: "Điền từ", noi: "Nối cặp" };
const lefts = (q) => q.left || q.pairs.map((p) => p[0]), rights = (q) => q.right || q.pairs.map((p) => p[1]).sort((a, b) => a.localeCompare(b));
const srcOf = (q) => ({ au: q.au, say: q.say ? [["", q.say]] : [] });
const hasPick = (q, p) => (q.k === "dien" ? !!(p && p.trim()) : q.k === "noi" ? Array.isArray(p) && p.some(Boolean) : Number.isInteger(p));
// act: tên hành động khi chọn, show: hiện đúng sai, map: thứ tự đáp án đã đảo, key: tiền tố mã
function answerBox(q, p, { act, show, map, key = "cq" }) {
  if (q.k === "dien") return `<div class="f"><label for="${key}-in">Điền câu trả lời</label><input id="${key}-in" data-in="${act}" autocomplete="off" autocapitalize="off" spellcheck="false" maxlength="300" value="${esc(p || "")}" ${show ? "readonly" : ""}></div>`;
  if (q.k === "noi") return `<div class="pairs">${lefts(q).map((l, i) => { const v = (p || [])[i] || "", ok = show && q.pairs && Cham.norm(v) === Cham.norm(q.pairs[i][1]); return `<label class="${show ? (ok ? "y" : "n") : ""}"><span>${esc(l)}</span><select id="${key}-n${i}" data-ch="${act}" data-arg="${i}" ${show ? "disabled" : ""}><option value="">Chọn</option>${rights(q).map((r) => `<option ${r === v ? "selected" : ""}>${esc(r)}</option>`).join("")}</select></label>`; }).join("")}</div>`;
  return `<div class="opts">${(map || q.opts.map((_, k) => k)).map((k, n) => `<button type="button" id="${key}-o${n}" data-act="${act}" data-arg="${k}" ${show ? "disabled" : ""} aria-pressed="${p === k}" class="${show ? (k === q.ans ? "y" : k === p ? "n" : "") : ""}"><b>${"ABCD"[n]}</b><span>${esc(q.opts[k])}</span>${show && k === q.ans ? "<em>Đáp án đúng</em>" : show && k === p ? "<em>Bạn chọn</em>" : ""}</button>`).join("")}</div>`;
}
const verdict = (q, p) => { const s = Cham.cau(q, p); return `<div class="exp" role="status"><b>${s === 1 ? "Đúng." : s > 0 ? "Đúng một phần." : hasPick(q, p) ? "Chưa đúng." : "Chưa trả lời."}</b> ${s < 1 && (q.k === "dien" || q.k === "noi") ? "Đáp án: " + esc(Cham.dung(q)) + ". " : ""}${esc(q.ex || "")}</div>`; };
const reviewList = (qs, picks) => `<div class="revs">${qs.map((q, i) => `<div class="quiz"><small>Câu ${i + 1} · ${q.pt || 1} điểm</small><p class="q">${esc(q.q)}</p>${q.say || q.au ? btn("rs-" + i, "revsay", I.sound + "Nghe", "", i) : ""}${answerBox(q, picks[i], { act: "none", show: true, key: "r" + i })}${verdict(q, picks[i])}</div>`).join("")}</div>`;

/* ---------- Gửi bài làm ---------- */
async function send(c, x, picks, h) {
  const r = await api("/api/classes/" + c.id + "/scores", { method: "POST", body: { item: x.id, picks: x.qs.map((_, i) => picks[i] ?? null), h } });
  const now1 = CL.find((y) => y.id === c.id); if (now1) { now1.scores.unshift(r.score); now1.turns = (now1.turns || []).filter((t) => t.item !== x.id); } kiemThuong(true); return r;
}
async function markSeen(c, k) { if (isOwner(c) || hasSeen(c, k)) return; await api("/api/classes/" + c.id + "/seen", { method: "POST", body: { key: k } }); c.seen.push({ u: uid(), k }); kiemThuong(true); }

/* ---------- Test nhanh: tự lưu trên máy, đóng trang vẫn làm tiếp được ---------- */
const exKey = (c, x) => `toeic-kt:${uid()}:${c.id}:${x.id}`;
const keepEx = () => { const z = EX; if (z && !z.done && !z.own) write(z.key, { h: z.h, turn: z.turn, end: z.end, picks: z.picks, marks: z.marks, order: z.order, maps: z.maps, i: z.i }); };
// Đảo câu, riêng bài thi thì chỉ đảo trong từng phần
const xepDe = (x, n) => { const l = [...Array(n).keys()]; if (!x.mixQ) return l; return laThi(x) ? x.secs.flatMap((_, k) => shuffle(l.filter((i) => (x.qs[i].sec || 0) === k))) : shuffle(l); };
function openEx(x, old) {
  const c = R.s.cls, n = x.qs.length, own = isOwner(c);
  EX = { cid: c.id, item: x, name: x.name, own, key: exKey(c, x), h: x.h, end: Date.now() + (x.min || 10) * 6e4, picks: [], marks: [], i: 0, order: xepDe(x, n), maps: x.qs.map((q) => (x.mixA && q.k === "tn" ? shuffle(q.opts.map((_, k) => k)) : null)), ...(old || {}) };
  keepEx(); render();
}
const onEx = () => EX && R.sp === EX.cid && R.ch === EX.item.id;
async function submitEx(auto) {
  const z = EX; if (!z || z.busy || z.done) return; hush(); z.auto = auto; z.err = "";
  if (z.own) { z.done = true; z.score = Cham.bai(z.item.qs, z.picks); z.qs = z.item.qs; if (onEx()) render(); return; }
  z.busy = true; if (onEx()) render();
  try { const c = CL.find((y) => y.id === z.cid), r = await send(c || { id: z.cid }, z.item, z.picks, z.h); z.score = r.score; z.qs = r.qs; z.done = true; drop(z.key); } catch (e) { if (e.status === 401) { z.busy = false; return logout(true); } z.err = e.message; z.gone = [403, 404, 409].includes(e.status); if (z.gone) drop(z.key); }
  z.busy = false; if (EX !== z) return; if (onEx()) { render(); $("view").scrollTop = 0; } else toast(z.err ? "Bài chưa nộp được, mở lại bài để thử lần nữa." : "Đã nộp bài.");
}
TICK.push(() => { if (!EX || EX.done || EX.busy || EX.err) return; const s = Math.max(0, (EX.end - Date.now()) / 1000), e = $("ex-clock"); if (e) { e.textContent = mmss(s); e.classList.toggle("hot", s < 60); } if (s <= 0) submitEx(true); });
function exView() {
  const z = EX, x = z.item, n = x.qs.length;
  if (z.err) return empty("wrong", "Chưa nộp được bài", esc(z.err), z.gone ? btn("ex-out", "exout", "Đóng", "pri") : btn("ex-again", "exsend", "Nộp lại", "pri"));
  if (z.busy) return empty("clock", "Đang nộp bài", "Chờ một chút nhé.");
  if (z.done) return `<h2>${esc(x.name)}</h2><p class="lead">${z.auto ? "Hết giờ, bài đã tự nộp." : z.own ? (inSelf() ? "Kết quả của bạn." : "Bản làm thử, không tính vào bảng điểm.") : z.score.late ? "Đã nộp, tính là nộp trễ." : "Đã gửi điểm cho giáo viên."}</p>${result(z.score.ok, z.score.n, (laThi(x) ? (datThi(x, z.score) ? `Đạt, cần từ ${x.pass ?? 50}% điểm. ` : `Chưa đạt, cần từ ${x.pass ?? 50}% điểm. `) : "") + (z.qs ? (laThi(x) ? "" : praise(z.score.ok, z.score.n)) : x.show === "han" ? "Đáp án mở sau hạn nộp, xem ở mục Điểm của bạn." : "Giáo viên không mở đáp án cho bài này."), btn("ex-out", "exout", "Xong", "pri"))}${z.qs ? "<h3>Xem lại từng câu</h3>" + reviewList(z.qs, z.picks) : ""}`;
  const k = z.order[z.i], q = x.qs[k], ph = laThi(x) ? x.secs[q.sec || 0] : null, done = x.qs.filter((y, i) => hasPick(y, z.picks[i])).length;
  return `<div class="exhead"><b>${esc(x.name)}<small>${done}/${n} câu đã trả lời${z.own ? "" : " · tự lưu trên máy này"}</small></b><span id="ex-clock" class="clock" role="timer">${mmss(Math.max(0, (z.end - Date.now()) / 1000))}</span>${btn("ex-sub", "exsubmit", "Nộp bài", "pri")}</div><div class="pal">${z.order.map((o, i) => `${ph && (!i || x.qs[z.order[i - 1]].sec !== x.qs[o].sec) ? `<small class="palp">${esc(x.secs[x.qs[o].sec || 0].name)}</small>` : ""}<button id="e-${i}" data-act="exgo" data-arg="${i}" class="${hasPick(x.qs[o], z.picks[o]) ? "a" : ""}${z.marks[o] ? " m" : ""} ${i === z.i ? "c" : ""}" aria-label="Câu ${i + 1}${z.marks[o] ? ", đánh dấu" : ""}">${i + 1}</button>`).join("")}</div>${ph ? `<div class="phd"><b>${esc(ph.name)}</b>${ph.note ? `<p>${esc(ph.note)}</p>` : ""}${ph.doc ? `<div class="doc">${esc(ph.doc)}</div>` : ""}</div>` : ""}<div class="quiz"><small>Câu ${z.i + 1}/${n} · ${q.pt || 1} điểm</small>${q.say || q.au ? player(srcOf(q)) : ""}<p class="q">${esc(q.q)}</p>${answerBox(q, z.picks[k], { act: "expick", map: z.maps[k] })}<div class="row">${btn("ex-m", "exmark", I.mark + (z.marks[k] ? "Bỏ đánh dấu" : "Đánh dấu"))}</div><div class="row between"><button type="button" class="btn" id="ex-p" data-act="exgo" data-arg="${z.i - 1}" ${z.i ? "" : "disabled"}>Câu trước</button>${z.i < n - 1 ? btn("ex-n", "exgo", "Câu tiếp", "pri", z.i + 1) : btn("ex-e", "exsubmit", "Nộp bài", "pri")}</div></div>`;
}

/* ---------- Các mảnh của mục ---------- */
const itemHead = (x, d) => { const own = isOwner(R.s.cls); return `<div class="headrow"><div><h2>${esc(x.name)}</h2><p class="lead">${KIND[x.kind][0]}${d ? ", " + d : ""}${own && x.on === false ? ". Học viên chưa thấy mục này" : ""}</p></div>${own ? btn("b-item", "edititem", I.gear + "Sửa mục", "", x.id) : ""}</div>`; };
const soon = () => empty("book", "Chưa có nội dung", "Giáo viên đang soạn mục này. Bạn quay lại sau nhé.");
function nextOf(c, x) { const l = items(c), n = l[l.indexOf(x) + 1]; return n ? link("b-nx", R.sp + "/" + n.id, "Mục tiếp: " + esc(n.name)) : ""; }
const doneRow = (c, x, label) => (isOwner(c) && !c.self ? "" : `<div class="row">${isOwner(c) ? "" : hasSeen(c, x.id) ? `<span class="okline">${I.check}Đã học xong</span>` : btn("b-seen", "seen", label, "pri", x.id)}${nextOf(c, x)}</div>`);
const isPic = (f) => /^image\/(png|jpe?g|gif|webp)$/.test(f.mime);
const canSee = (f) => isPic(f) || /^(application\/pdf|audio\/|video\/)/.test(f.mime);
function fileRow(c, f, o = {}) {
  const hid = c.hidden.includes(f.id), n = c.seen.filter((s) => s.k === f.id).length, own = isOwner(c);
  return `<div class="item">${I.file}<span><b>${esc(f.name)}</b><small>${sizeOf(f.size)}${hid ? " · quản trị viên đang ẩn tệp này" : ""}${own && !c.self ? ` · ${n}/${c.members.length} học viên đã mở` : ""}</small></span>${hid && !own ? "" : `${canSee(f) ? btn("fo-" + f.id, "fopen", "Mở", "pri", f.id) : ""}${own || o.dl !== false ? btn("fd-" + f.id, "fdown", "Tải về", "", f.id) : canSee(f) ? "" : '<span class="end">Không cho tải về</span>'}`}${o.del ? btn("fx-" + f.id, "fdel", "Xóa", "", f.id) : ""}${!own && !hid ? `<button class="ic" id="fr-${f.id}" data-act="reportf" data-arg="${f.id}" aria-label="Báo cáo tệp ${esc(f.name)}" title="Báo cáo tệp">${I.flag}</button>` : ""}</div>`;
}
const fileOf = (c, k) => items(c).flatMap((x) => [...(x.files || []), ...(x.blocks || []).filter((b) => b.f).map((b) => b.f)]).find((f) => f.id === k);
const usedIn = (c, k) => JSON.stringify(c.topics).includes(k);
const dropFile = (c, k) => { if (!usedIn(c, k)) api(`/api/files/${k}?lop=${c.id}`, { method: "DELETE" }).catch(() => { }); };
const upBox = (idn, ch, text, accept = "") => `<label class="drop" data-drop="${idn}" for="${idn}">${I.up}<b>${V.up || text}</b><small>Tối đa ${CFG.tepMB} MB mỗi tệp</small><input type="file" id="${idn}" data-ch="${ch}" multiple class="vh" ${accept ? `accept="${accept}"` : ""} ${V.up ? "disabled" : ""}></label>`;

const dongCau = (q, i, so, len) => `<div class="item"><span><b>${so}. ${esc(q.q)}</b><small>${QK[q.k || "tn"]}, ${q.pt || 1} điểm${q.say ? ", hệ thống đọc" : q.au ? ", " + esc(q.au.name) : ""}. Đáp án: ${esc(Cham.dung(q))}</small></span><button class="ic" id="qu-${i}" data-act="qup" data-arg="${i}" ${len ? "" : "disabled"} aria-label="Đưa câu ${so} lên">${I.len}</button>${btn("qe-" + i, "qedit", "Sửa", "", i)}<button class="ic" id="qx-${i}" data-act="qdel" data-arg="${i}" aria-label="Xóa câu ${so}">${I.x}</button></div>`;
function qList(x) {
  const l = x.qs || [], pts = l.reduce((a, q) => a + (q.pt || 1), 0);
  return `<div class="between"><h3 class="sub">${l.length} câu, ${pts} điểm</h3><div class="row" style="margin:0">${btn("q-add", "qadd", I.plus + "Thêm câu", "pri")}${btn("q-paste", "qpaste", "Nhập từ Word, Excel")}${x.lesson ? btn("q-les", "qlesson", "Lấy từ bài giảng") : ""}${items(R.s.cls).some((d) => d.kind === "the-lat" && meanings(d.cards || []) >= 2) ? btn("q-deck", "qdeck", "Lấy từ thẻ lật") : ""}</div></div>` + (l.length ? `<div class="list">${l.map((q, i) => dongCau(q, i, i + 1, i)).join("")}</div>` : empty("ask", "Chưa có câu nào", "Thêm từng câu, nhập từ tệp Word hoặc Excel, hoặc lấy từ bộ thẻ lật."));
}
// Đọc bài dán từ Word: câu hỏi, các dòng A. B. C. D., dấu * trước đáp án đúng hoặc dòng “Đáp án: B”
function parseQs(t) {
  const out = []; let q = null, line = 0; const end = () => { if (!q) return; if (q.opts.length < 2) throw Error(`Câu “${q.q.slice(0, 40)}” cần ít nhất 2 đáp án A, B.`); if (q.opts.length > 4) throw Error(`Câu “${q.q.slice(0, 40)}” có quá 4 đáp án.`); if (!(q.ans >= 0 && q.ans < q.opts.length)) throw Error(`Câu “${q.q.slice(0, 40)}” chưa có đáp án đúng. Thêm dấu * trước đáp án, hoặc dòng “Đáp án: B”.`); if (new Set(q.opts).size < q.opts.length) throw Error(`Câu “${q.q.slice(0, 40)}” có hai đáp án giống nhau.`); out.push(q); q = null; };
  // Cả câu và đáp án nằm trên một dòng thì tách đáp án A xuống dòng riêng
  for (const raw of t.replace(/^(?!\s*\*?\(?[A-D][.)]\s)(.*\S)[ \t]+(\*?\(?A[.)]\s.+\s\*?\(?B[.)]\s.+)$/gm, "$1\n$2").split("\n")) {
    line++; const l = raw.trim(); if (!l) continue; let m;
    if ((m = /^(?:đáp án|dap an|answer|key)\s*[:.]\s*\(?([A-D])/i.exec(l))) { if (!q) throw Error(`Dòng ${line}: có đáp án nhưng chưa có câu hỏi.`); q.ans = "ABCD".indexOf(m[1].toUpperCase()); } else if ((m = /^(?:giải thích|giai thich|explanation)\s*[:.]\s*(.+)/i.exec(l))) { if (q) q.ex = m[1]; } else if (q && (/^(\*?)\s*\(?([A-D])[.):]\s*.+/.test(l))) {
      for (const p of l.split(/\s+(?=\*?\(?[B-D][.):]\s)/)) { m = /^(\*?)\s*\(?([A-D])[.):]\s*(.+?)(\s*\*)?$/.exec(p); if (!m) continue; if ("ABCD".indexOf(m[2]) !== q.opts.length) throw Error(`Dòng ${line}: đáp án ${m[2]} không đúng thứ tự.`); const sao = /^\*\s*\S/.test(m[3]); if (m[1] || m[4] || sao) q.ans = q.opts.length; q.opts.push((sao ? m[3].slice(1) : m[3]).trim()); }
    } else { if (q && !q.opts.length) { q.q += "\n" + l; continue; } end(); q = { k: "tn", q: l.replace(/^(?:câu\s*)?\d+\s*[.):]\s*/i, ""), opts: [], ans: -1, ex: "", pt: 1 }; }
  }
  end(); if (!out.length) throw Error("Chưa đọc được câu nào."); return out;
}

/* ---------- Màn hình ---------- */
const taskWho = (c, t) => (t.to.length ? c.members.filter((m) => t.to.includes(m.id)) : c.members);
Object.assign(VIEW, {
  trong() {
    const c = R.s.cls;
    return `<h2>${c.self ? "Bắt đầu lớp tự học" : "Dựng nội dung cho lớp"}</h2><p class="lead">Chủ đề là một nhóm bài, ví dụ “Tuần 1”. Trong chủ đề bạn thêm các mục dưới đây.</p><div class="list">${Object.values(KIND).map((k) => `<div class="item">${I[k[1]]}<span><b>${k[0]}</b><small>${k[2]}</small></span></div>`).join("")}</div><div class="row">${btn("b-t1", "newtopic", "Tạo chủ đề đầu tiên", "pri")}</div>`;
  },
  "thong-bao"() {
    const c = R.s.cls, own = isOwner(c), l = [...c.posts].sort((a, b) => !!b.pin - !!a.pin || new Date(b.at) - new Date(a.at));
    const state = c.suspended ? `<div class="warn">${I.lock}<span>Quản trị viên đang tạm khóa lớp này.${own ? " Học viên chưa xem được nội dung. Bạn liên hệ quản trị viên nhé." : " Bạn quay lại sau nhé."}</span></div>` : c.ended ? `<div class="warn">${I.clock}<span>Lớp đã kết thúc. ${own ? "Học viên vẫn xem lại được bài, nhưng không nộp thêm." : "Bạn vẫn xem lại được bài và điểm."}</span></div>` : "";
    return (own && !c.topics.length ? VIEW.trong() + "<h3>Thông báo cho lớp</h3>" : `<h2>Thông báo</h2><p class="lead">${esc(c.desc || c.name)}${c.goal ? ` Mục tiêu ${c.goal} điểm.` : ""}</p>`) + state + (own ? `<form class="form panel" id="say" style="margin-bottom:20px;gap:12px"><div class="f"><label for="po-t">Tiêu đề (không bắt buộc)</label><input id="po-t" name="title" maxlength="120" autocomplete="off"></div><div class="f"><label for="post">Nội dung</label><textarea id="post" name="text" maxlength="2000" style="min-height:90px"></textarea></div><div class="between">${CFG.email ? field(["mail", "Gửi kèm email cho học viên", "check"]) : '<small class="note" style="margin:0">Web chưa bật gửi email nên thông báo chỉ hiện trong lớp.</small>'}<button class="btn pri" id="b-post">Đăng</button></div></form>` : "") +
      (l.map((p) => `<div class="msg ${p.pin ? "pin" : ""}"><span class="av">${initial(p.by)}</span><div class="grow"><b>${esc(p.by)}</b><time>${at(p.at)}</time>${p.pin ? `<span class="tag">${I.pin}Đã ghim</span>` : ""}${p.title ? `<h3>${esc(p.title)}</h3>` : ""}<p>${esc(p.text)}</p>${own ? `<div class="row small">${btn("pp-" + p.id, "ppin", p.pin ? "Bỏ ghim" : "Ghim", "", p.id)}${btn("pe-" + p.id, "pedit", "Sửa", "", p.id)}${btn("px-" + p.id, "pdel", "Xóa", "", p.id)}</div>` : ""}</div></div>`).join("") || (c.suspended ? "" : empty("bell", "Chưa có thông báo", own ? "Viết lời chào đầu tiên cho lớp ở khung bên trên." : "Giáo viên đăng gì sẽ hiện ở đây.")));
  },
  "bai-giao"() {
    const c = R.s.cls, own = isOwner(c), add = own && items(c).some(full) ? btn("b-as", "assign", "Giao bài", "pri") : "";
    let l = c.tasks.map((t) => [t, items(c).find((x) => x.id === t.item)]).filter((x) => x[1]).sort((a, b) => (a[0].due || "9").localeCompare(b[0].due || "9"));
    const due = (t) => (t.due ? `Hạn ${at(t.due)}${past(t.due) ? (t.late ? ", đã qua, nhận nộp trễ" : ", đã hết hạn") : t.late ? "" : ", không nhận nộp trễ"}` : "Không có hạn nộp");
    if (own) return `<h2>Bài được giao</h2><p class="lead">Chọn một mục trong lớp, giao cho cả lớp hoặc vài người, đặt hạn nộp.</p>` + (l.length ? `<div class="list">${l.map(([t, x]) => { const who = taskWho(c, t), n = who.filter((m) => (graded(x) ? c.scores.some((s) => s.uid === m.id && s.item === x.id) : hasSeen(c, x.id, m.id))).length; return `<div class="item">${I[KIND[x.kind][1]]}<span><b>${esc(x.name)}</b><small>${KIND[x.kind][0]} · ${t.to.length ? `giao ${who.length} người` : "cả lớp"} · ${due(t)}${x.on === false ? " · mục đang ẩn, học viên chưa thấy" : ""}</small><div class="bar"><i style="width:${who.length ? n / who.length * 100 : 0}%"></i></div></span><span class="end">${n}/${who.length} ${graded(x) ? "đã nộp" : "đã học"}</span>${btn("ae-" + t.id, "assign", "Sửa", "", t.id)}${btn("ax-" + t.id, "unassign", "Gỡ", "", t.id)}</div>`; }).join("")}</div><div class="row">${add}</div>` : empty("check", "Chưa có bài nào", add ? "Giao bài đầu tiên cho lớp." : "Thêm nội dung vào ít nhất một mục trước, rồi giao cho lớp.", add));
    const todo = l.filter(([, x]) => !isDone(c, x)), done = l.filter(([, x]) => isDone(c, x)), tab = V.tab || "con"; l = tab === "con" ? todo : done;
    return `<h2>${todo.length ? todo.length + " bài cần làm" : "Bài được giao"}</h2><p class="lead">Bài gần hạn nhất ở trên cùng.</p>${seg([["con", `Còn phải làm (${todo.length})`], ["xong", `Đã xong (${done.length})`]], tab, "tab", "Lọc bài")}` + (l.length ? `<div class="list">${l.map(([t, x]) => { const s = bestOf(mineOf(c, x.id)); return `<div class="item ${tab === "xong" ? "done" : ""}">${tab === "xong" ? I.check : I[KIND[x.kind][1]]}<span><b>${esc(x.name)}</b><small>${KIND[x.kind][0]} · ${due(t)}${s ? ` · cao nhất ${s.ok}/${s.n} điểm` : ""}</small></span>${link("ad-" + t.id, R.sp + "/" + x.id, tab === "xong" ? "Mở lại" : "Làm bài", tab === "xong" ? "" : "pri")}</div>`; }).join("")}</div>` : empty("check", tab === "con" ? "Không còn bài nào" : "Chưa làm xong bài nào", tab === "con" ? "Giáo viên giao bài mới thì sẽ hiện ở đây." : "Bài làm xong sẽ chuyển sang đây."));
  },
  "ve-lop"() {
    const c = R.s.cls;
    return `<h2>${esc(c.name)}</h2><p class="lead">Giáo viên ${esc(c.ownerName)}, ${c.count} học viên</p>${c.desc ? `<div class="doc">${esc(c.desc)}</div>` : ""}<div class="list" style="margin-top:16px"><div class="item">${I.flag}<span><b>Báo cáo lớp</b><small>Báo cho quản trị viên khi nội dung không phù hợp</small></span>${btn("b-rep", "report", "Báo cáo")}</div><div class="item">${I.out}<span><b>Rời lớp</b><small>Bài đã nộp vẫn lưu ở bảng điểm của giáo viên</small></span>${btn("b-leave", "leave", "Rời lớp", "bad")}</div></div>`;
  },
  "bai-giang"() {
    const x = R.item, c = R.s.cls, own = isOwner(c), l = x.blocks || (x.text ? [{ t: "chu", v: x.text }] : []), decks = items(c).filter((d) => d.kind === "the-lat" && (d.cards || []).length);
    if (own && (V.bl || !l.length)) {
      const bl = V.bl || (V.bl = l.length ? JSON.parse(JSON.stringify(l)) : [{ t: "chu", v: "" }]);
      return itemHead(x) + `<div class="blocks">${bl.map((b, i) => `<div class="blk"><div class="between"><b>${{ chu: "Đoạn chữ", tep: "Tệp", the: "Bộ thẻ", cau: "Câu hỏi thử" }[b.t]}</b><span class="ics"><button class="ic" id="bu-${i}" data-act="bup" data-arg="${i}" ${i ? "" : "disabled"} aria-label="Đưa phần ${i + 1} lên">${I.len}</button><button class="ic" id="bx-${i}" data-act="bdel" data-arg="${i}" aria-label="Xóa phần ${i + 1}">${I.x}</button></span></div>${b.t === "chu" ? `<textarea id="bl-${i}" data-bl="${i}" maxlength="20000" aria-label="Đoạn chữ ${i + 1}" placeholder="Viết nội dung. Đầu dòng gõ ## là tiêu đề, - là gạch đầu dòng, **chữ** là in đậm.">${esc(b.v)}</textarea>` : b.t === "tep" ? `<p>${esc(b.f.name)}, ${sizeOf(b.f.size)}</p>` : b.t === "the" ? `<p>${esc((items(c).find((d) => d.id === b.item) || { name: "Bộ thẻ đã xóa" }).name)}</p>` : `<p>${esc(b.q.q)}</p>${btn("bq-" + i, "bcau", "Sửa câu", "", i)}`}</div>`).join("")}</div><div class="row"><label class="btn pri" for="ba-w" tabindex="0">${I.up}${V.wd || "Nhập từ Word"}</label><input type="file" id="ba-w" data-ch="bword" accept=".docx" class="vh" tabindex="-1" ${V.wd ? "disabled" : ""}><a class="btn" href="mau/bai-giang-mau.docx" download id="ba-mau">Tải mẫu Word</a></div><div class="row">${btn("ba-c", "badd", I.plus + "Đoạn chữ", "", "chu")}<label class="btn" for="ba-f" tabindex="0">${I.file}${V.up || "Hình, âm thanh, tệp"}</label><input type="file" id="ba-f" data-ch="btep" class="vh" tabindex="-1">${btn("ba-q", "bcau", I.ask + "Thêm câu hỏi", "", "")}${btn("ba-qn", "bnhieu", "Nhập nhiều câu")}${decks.map((d) => btn("ba-" + d.id, "bthe", I.cards + esc(d.name), "", d.id)).join("")}</div><p class="err" id="blerr" role="alert"></p><div class="row bar2">${c.self ? btn("b-pub", "bsave", "Lưu bài", "pri", "1") : btn("b-pub", "bsave", x.on === false || !l.length ? "Đăng cho lớp" : "Lưu và đăng", "pri", "1") + btn("b-dra", "bsave", "Lưu nháp", "", "0")}${l.length ? btn("b-cx", "bcancel", "Hủy") : ""}</div>`;
    }
    if (!l.length) return itemHead(x) + soon();
    const st = V.bp || {};
    return itemHead(x) + `<div class="lesson">${l.map((b, i) => {
      if (b.t === "chu") return `<div class="txt">${dinhDang(b.v)}</div>`;
      if (b.t === "tep") { const hid = c.hidden.includes(b.f.id) && !own; return hid ? `<p class="note">Tệp ${esc(b.f.name)} đang bị ẩn.</p>` : isPic(b.f) ? `<figure><img data-file="${b.f.id}" alt="${esc(b.f.name)}"></figure>` : /^audio\//.test(b.f.mime) ? `<div class="item">${I.sound}<span><b>${esc(b.f.name)}</b><small>${sizeOf(b.f.size)}</small></span>${btn("bs-" + i, "bsay", "Nghe", "pri", i)}</div>` : fileRow(c, b.f); }
      if (b.t === "the") { const d = items(c).find((y) => y.id === b.item); return d ? `<button class="item" id="bt-${i}" data-go="${R.sp}/${d.id}">${I.cards}<span><b>${esc(d.name)}</b><small>${(d.cards || []).length} thẻ</small></span><span class="end">Mở bộ thẻ</span></button>` : ""; }
      const s = st[i] || {}; return `<div class="quiz"><small>Câu hỏi thử</small>${b.q.say || b.q.au ? btn("bs-" + i, "bsay", I.sound + "Nghe", "", i) : ""}<p class="q">${esc(b.q.q)}</p>${answerBox(b.q, s.p, { act: "bpick", show: s.show, key: "b" + i }).replace(/data-arg="/g, `data-b="${i}" data-arg="`).replace("data-in=", `data-b="${i}" data-in=`)}${s.show ? verdict(b.q, s.p) : b.q.k === "dien" || b.q.k === "noi" ? `<div class="row">${btn("bc-" + i, "bcheck", "Kiểm tra", "pri", i)}</div>` : ""}</div>`;
    }).join("")}</div>${own ? `<div class="row">${btn("b-edit", "bedit", "Sửa bài", c.self ? "" : "pri")}${nextOf(c, x)}</div>` : doneRow(c, x, "Đã học xong")}${testBox(c, x)}`;
  },
  "tai-lieu"() {
    const x = R.item, c = R.s.cls, own = isOwner(c), fs = x.files || [];
    if (own && V.edit) return `${itemHead(x)}<form id="ed" class="form"><div class="f"><label for="ed-t">Bài đọc, email hoặc đoạn hội thoại</label><textarea id="ed-t" name="text" maxlength="50000" style="min-height:300px">${esc(x.text || "")}</textarea></div><div class="row" style="margin:0"><button class="btn pri" id="edok">Lưu nội dung</button>${btn("edx", "edit", "Hủy")}</div></form>`;
    if (!own && !full(x)) return itemHead(x) + soon();
    return itemHead(x, fs.length ? fs.length + " tệp" : "") + (own ? upBox("f-up", "files", "Kéo tệp vào đây hoặc bấm để chọn") + (c.self ? "" : `<div style="margin:12px 0">${sw("f-dl", "dl", x.dl !== false, "Cho học viên tải tệp về máy")}</div>`) : "") + (fs.length ? `<div class="list" style="margin-top:12px">${fs.map((f) => fileRow(c, f, { dl: x.dl, del: own })).join("")}</div>` : "") + (x.text ? `<div class="doc" style="margin-top:16px">${esc(x.text)}</div>` : "") + (own ? `<div class="row">${btn("b-edit", "edit", x.text ? "Sửa phần chữ" : "Thêm phần chữ")}${x.text ? btn("b-hear", "say", I.sound + "Nghe đọc", "", x.text.slice(0, 5000)) : ""}${c.self ? nextOf(c, x) : ""}</div>` : (x.text ? `<div class="row">${btn("b-hear", "say", I.sound + "Nghe đọc", "", x.text.slice(0, 5000))}</div>` : "") + doneRow(c, x, "Đã đọc xong"));
  },
  "the-lat"() {
    const x = R.item, c = R.s.cls, own = isOwner(c), l = x.cards || [];
    if (V.quiz) return itemHead(x) + runQuiz(btn("z-re", "requiz", "Về bộ thẻ", "pri"));
    if (own && (V.cards || !l.length)) {
      const k = V.cards || (V.cards = l.length ? l.map((y) => [...y]) : [["", "", ""], ["", "", ""], ["", "", ""]]); V.edit = true;
      return itemHead(x) + `<div class="cardrows"><div class="cr hd"><span></span><span>Từ</span><span>Nghĩa</span><span>Ví dụ (không bắt buộc)</span><span></span></div>${k.map((r, i) => `<div class="cr"><span>${i + 1}</span>${["Từ", "Nghĩa", "Ví dụ"].map((n, j) => `<input id="cr-${i}-${j}" data-card="${i}:${j}" value="${esc(r[j] || "")}" maxlength="${j ? 500 : 300}" aria-label="${n} ${i + 1}" placeholder="${n}">`).join("")}<button class="ic" id="cx-${i}" data-act="cdel" data-arg="${i}" aria-label="Xóa thẻ ${i + 1}">${I.x}</button></div>`).join("")}</div><p class="err" id="cerr" role="alert"></p><div class="row">${btn("c-add", "cadd", I.plus + "Thêm dòng")}${btn("c-paste", "cpaste", "Nhập từ Excel")}</div><div class="row bar2">${btn("c-save", "csave", "Lưu thẻ", "pri")}${l.length ? btn("c-cx", "ccancel", "Hủy") : ""}</div>`;
    }
    if (!l.length) return itemHead(x) + soon();
    return `${itemHead(x, l.length + " thẻ")}${flash(l.map((y) => [y[0], y[1], "", y[2]]), "")}<div class="row">${meanings(l) >= 2 ? btn("c-quiz", "cquiz", "Tự kiểm tra") : ""}${own ? btn("b-edit", "cedit", "Sửa thẻ") + (meanings(l) >= 2 ? btn("b-totest", "totest", "Tạo test nhanh từ thẻ") : "") : ""}${S.user.role === "student" && X.toeic ? btn("c-keep", "ckeep", "Lưu thẻ này vào Từ cần ôn") : ""}</div>${doneRow(c, x, "Đã thuộc bộ thẻ")}`;
  },
  "cau-hoi"() {
    const x = R.item, c = R.s.cls, own = isOwner(c), l = x.qs || [], z = V.cq;
    if (z) {
      if (z.i >= l.length) { const s = Cham.bai(l, z.picks); return itemHead(x) + result(s.ok, s.n, z.err ? esc(z.err) : praise(s.ok, s.n) + (own ? "" : z.sent ? " Đã gửi điểm cho giáo viên." : " Đang gửi điểm…"), (z.err ? btn("cq-send", "cqsend", "Gửi lại", "pri") : "") + btn("cq-out", "cqout", "Xong", z.err ? "" : "pri") + btn("cq-re", "practise", "Làm lại")) + (own ? "" : doneRowScore(c, x)); }
      const q = l[z.i], sh = z.show[z.i];
      return itemHead(x) + `<div class="quiz"><small>Câu ${z.i + 1}/${l.length}</small>${q.say || q.au ? player(srcOf(q)) : ""}<p class="q">${esc(q.q)}</p>${answerBox(q, z.picks[z.i], { act: "cqpick", show: sh })}${sh ? verdict(q, z.picks[z.i]) + `<div class="row">${btn("cq-n", "cqnext", z.i === l.length - 1 ? "Xem kết quả" : "Câu tiếp", "pri")}</div>` : q.k === "dien" || q.k === "noi" ? `<div class="row">${btn("cq-c", "cqcheck", "Kiểm tra", "pri")}</div>` : ""}</div>`;
    }
    if (own) return itemHead(x) + qList(x) + (l.length ? `<div class="row">${btn("b-try", "practise", c.self ? "Làm bài" : "Làm thử", c.self ? "pri" : "")}</div>` : "");
    const s = bestOf(mineOf(c, x.id));
    return itemHead(x, l.length + " câu") + (l.length ? empty("ask", s ? `Cao nhất ${s.ok}/${s.n} điểm` : "Sẵn sàng luyện tập", "Trả lời xong câu nào có giải thích câu đó. Làm lại bao nhiêu lần cũng được.", btn("b-try", "practise", s ? "Làm lại" : "Bắt đầu", "pri")) + `<div class="row">${nextOf(c, x)}</div>` : soon());
  },
  test() {
    const x = R.item, c = R.s.cls, own = isOwner(c), l = x.qs || [], mine = mineOf(c, x.id), best = bestOf(mine), due = dueOf(c, x.id), bai = x.lesson && items(c).find((b) => b.id === x.lesson);
    if (onEx()) return exView();
    const showTxt = { ngay: "Xem đáp án ngay sau khi nộp", han: "Đáp án mở sau hạn nộp", khong: "Không mở đáp án" }[x.show || "ngay"];
    if (own) return itemHead(x) + `<form id="tset" class="panel form" style="margin:0 0 20px"><div class="grid2">${field(["min", "Thời gian (phút)", "number", "", "", x.min || 10, 3])}${c.self ? "" : field(["tries", "Số lần được làm", "select", "", "", x.tries || 0, [[0, "Không giới hạn"], [1, "1 lần"], [2, "2 lần"], [3, "3 lần"], [5, "5 lần"]]])}${c.self ? "" : field(["show", "Cho xem đáp án", "select", "", "", x.show || "ngay", [["ngay", "Ngay sau khi nộp"], ["han", "Sau hạn nộp"], ["khong", "Không cho xem"]]])}${field(["pt", "Điểm mỗi câu", "number", "", "Giữ điểm từng câu", "", 3])}${baiGiangs(c).length ? field(["lesson", "Kiểm tra cho bài giảng", "select", "", "", x.lesson || "", [["", "Không gắn bài nào"], ...baiGiangs(c).map((b) => [b.id, b.name])]]) : ""}</div><div class="row" style="margin:0">${field(["mixQ", "Đảo thứ tự câu", "check", "", "", x.mixQ])}${field(["mixA", "Đảo thứ tự đáp án", "check", "", "", x.mixA])}</div><div class="between"><small class="note" style="margin:0">${c.self ? "" : "Làm nhiều lần thì lấy điểm cao nhất. " + (due ? "Hạn nộp " + at(due.due) + "." : "Hạn nộp đặt khi giao bài.")}</small><button class="btn pri" id="tsok">Lưu cài đặt</button></div></form>` + qList(x) + (l.length ? `<div class="row">${btn("b-exam", "exstart", c.self ? "Vào làm bài" : "Làm thử", c.self ? "pri" : "")}${c.self ? "" : btn("b-give", "assignitem", due ? "Sửa bài giao" : "Giao cho lớp", "pri")}</div>` : "");
    if (!l.length) return itemHead(x) + soon();
    const old = read(exKey(c, x), null), run = old && old.h === x.h, left = x.tries ? x.tries - mine.length : 1, shut = due && past(due.due) && !due.late;
    return itemHead(x, bai ? "của bài " + esc(bai.name) : "") + `<div class="stats">${[["Số câu", l.length], ["Thời gian", (x.min || 10) + " phút"], ["Số lần làm", x.tries ? `${mine.length}/${x.tries}` : mine.length + " lần"]].map((s) => `<div><span>${s[0]}</span><strong>${s[1]}</strong></div>`).join("")}</div>` + empty("clock", best ? `Điểm cao nhất ${best.ok}/${best.n}` : run ? "Bạn đang làm dở" : "Test nhanh", `${due ? `Hạn nộp ${at(due.due)}${past(due.due) ? (due.late ? ", nộp bây giờ tính là trễ" : ", đã hết hạn") : ""}. ` : ""}${showTxt}. Bài tự lưu trên máy này, hết giờ tự nộp.`, c.ended ? "Lớp đã kết thúc." : left < 1 && !run ? link("b-sc", R.sp + "/diem", "Xem điểm", "pri") : shut ? "" : btn("b-exam", "exstart", run ? "Làm tiếp" : best ? "Làm lại" : "Vào làm bài", "pri")) + `<div class="row">${bai ? link("b-les", R.sp + "/" + bai.id, "Xem lại bài giảng") : ""}${nextOf(c, x)}</div>`;
  },
  diem() {
    const c = R.s.cls, l = mineOfAll(c), by = items(c).filter((x) => l.some((s) => s.item === x.id)), gone = l.filter((s) => !items(c).some((x) => x.id === s.item)), fb = c.feedback[0];
    if (V.rev) return revView();
    return `<h2>Điểm của bạn</h2><p class="lead">Mỗi bài lấy lần làm cao nhất.</p>${fb ? `<div class="msg pin"><span class="av">${initial(c.ownerName)}</span><div><b>Nhận xét của ${esc(c.ownerName)}</b><time>${at(fb.at)}</time><p>${esc(fb.text)}</p></div></div>` : ""}` + (l.length ? `<div class="list">${by.map((x) => { const w = l.filter((s) => s.item === x.id), b = bestOf(w), due = dueOf(c, x.id), can = !laTest(x) || (x.show || "ngay") === "ngay" || (x.show === "han" && (!due || past(due.due)) && (!x.to || past(x.to))); return `<div class="item">${I[KIND[x.kind][1]]}<span><b>${esc(x.name)}</b><small>Lần ${w.length}${x.tries ? "/" + x.tries : ""}, gần nhất ${at(w[0].at)}${b.late ? ", nộp trễ" : ""}${can ? "" : x.show === "han" ? ". Đáp án mở sau " + at([due && due.due, x.to].filter(Boolean).sort().pop()) : ". Giáo viên không mở đáp án"}</small></span><span class="end"><b class="pt">${b.ok}/${b.n}</b></span>${can ? btn("rv-" + b.id, "revopen", "Xem lại", "", b.id) : ""}</div>`; }).join("")}${gone.map((s) => `<div class="item">${I.check}<span><b>${esc(s.title)}</b><small>Bài đã gỡ khỏi lớp, ${at(s.at)}</small></span><span class="end">${s.ok}/${s.n}</span></div>`).join("")}</div>` : empty("chart", "Chưa có điểm", "Làm xong một bài câu hỏi hoặc test nhanh thì điểm hiện ở đây.")) +
      (c.openScores && c.board.length ? `<h3>Điểm của cả lớp</h3>${boardTable(c.board, items(c).filter((x) => c.board.some((s) => s.item === x.id)))}` : "");
  },
  "bang-diem"() {
    const c = R.s.cls, l = c.scores.filter((x) => x.uid !== c.owner), tab = V.tab || "bang", its = items(c).filter((x) => graded(x) && ((x.qs || []).length || l.some((s) => s.item === x.id)));
    if (V.rev) return revView();
    const head = `<div class="headrow"><div><h2>Bảng điểm</h2><p class="lead">Mỗi bài lấy lần làm cao nhất của từng học viên.</p></div>${l.length ? btn("b-csv", "csv", "Xuất Excel") : ""}</div>${seg([["bang", "Cả lớp"], ["nguoi", "Theo học viên"], ["cau", "Câu hay sai"]], tab, "tab", "Cách xem")}`;
    if (!c.members.length && !l.length) return head + empty("chart", "Chưa có học viên", "Gửi mã lớp cho học viên trước nhé.", link("b-hv", R.sp + "/hoc-vien", "Xem mã lớp", "pri"));
    if (tab === "bang") { V.wide = its.length > 4; return head + (its.length ? boardTable(l, its, c.members) : empty("chart", "Chưa có bài chấm điểm", "Thêm mục Câu hỏi, Test nhanh hoặc Bài thi vào lớp.")); }
    if (tab === "nguoi") {
      const people = [...c.members, ...[...new Map(l.filter((s) => !c.members.some((m) => m.id === s.uid)).map((s) => [s.uid, { id: s.uid, name: s.name + " (đã rời lớp)", gone: true }])).values()]], m = people.find((p) => p.id === V.who) || people[0], w = l.filter((s) => s.uid === m.id), fb = c.feedback.find((f) => f.u === m.id);
      return head + `<div class="f" style="margin-bottom:16px"><label for="who">Học viên</label><select id="who" data-ch="who">${people.map((p) => `<option value="${p.id}" ${p === m ? "selected" : ""}>${esc(p.name)}</option>`).join("")}</select></div>` + (w.length ? `<div class="list">${w.map((s) => `<div class="item"><span><b>${esc(s.title)}</b><small>${at(s.at)}${s.late ? ", nộp trễ" : ""}, sai ${s.wrong.length} câu</small></span><span class="end"><b class="pt">${s.ok}/${s.n}</b></span>${btn("rv-" + s.id, "revopen", "Xem bài", "", s.id)}</div>`).join("")}</div>` : empty("chart", "Chưa nộp bài nào", "Bài nộp sẽ hiện ở đây.")) + (m.gone ? "" : `<form id="fb" class="panel form" style="margin-top:16px" data-u="${m.id}"><div class="f"><label for="fbt">Nhận xét cho ${esc(m.name)}</label><textarea id="fbt" name="text" maxlength="2000" style="min-height:90px" placeholder="Học viên thấy nhận xét này ở mục Điểm của bạn">${esc(fb ? fb.text : "")}</textarea></div><div><button class="btn pri" id="fbok">Lưu nhận xét</button></div></form>`);
    }
    const got = its.filter((x) => l.some((s) => s.item === x.id)), x = got.find((y) => y.id === V.what) || got[0];
    if (!x) return head + empty("chart", "Chưa có bài nộp", "Khi học viên nộp bài, các câu hay sai hiện ở đây.");
    const w = l.filter((s) => s.item === x.id), rows = (x.qs || []).map((q, i) => [q, i, w.filter((s) => s.wrong.includes(i)).length]).filter((r) => r[2]).sort((a, b) => b[2] - a[2]);
    return head + `<div class="f" style="margin-bottom:16px"><label for="what">Bài</label><select id="what" data-ch="what">${got.map((y) => `<option value="${y.id}" ${y === x ? "selected" : ""}>${esc(y.name)}</option>`).join("")}</select></div>` + (rows.length ? `<div class="list">${rows.map(([q, i, n]) => `<div class="item"><span><b>${i + 1}. ${esc(q.q)}</b><small>Đáp án: ${esc(Cham.dung(q))}</small><div class="bar bad"><i style="width:${n / w.length * 100}%"></i></div></span><span class="end">${n}/${w.length} lượt sai</span></div>`).join("")}</div>` : empty("check", "Không ai sai câu nào", `Đã có ${w.length} lượt nộp.`)) + `<p class="note">Tính trên mọi lượt nộp. Sửa câu hỏi sau khi có người nộp thì số này có thể lệch.</p>`;
  },
  "hoc-vien"() {
    const c = R.s.cls, done = (u) => new Set(c.scores.filter((s) => s.uid === u).map((s) => s.item)).size;
    return `<h2>${c.members.length} học viên</h2><p class="lead">${c.approve ? "Học viên nhập mã rồi chờ bạn duyệt." : "Học viên nhập mã là vào lớp ngay."}</p><div class="panel" style="margin-bottom:16px"><div class="between"><span class="code">${esc(c.code)}</span>${btn("b-copy", "copy", "Chép mã", "pri")}</div></div>` + (c.waiting.length ? `<h3>${c.waiting.length} người chờ duyệt</h3><div class="list">${c.waiting.map((m) => `<div class="item">${av(m)}<span><b>${esc(m.name)}</b><small>Xin vào ${at(m.at)}</small></span>${btn("wa-" + m.id, "admit", "Duyệt", "pri", m.id)}${btn("wr-" + m.id, "refuse", "Từ chối", "", m.id)}</div>`).join("")}</div><h3>Trong lớp</h3>` : "") + (c.members.length ? `<div class="list">${c.members.map((m) => `<div class="item">${av(m)}<span><b>${esc(m.name)}</b><small>Đã nộp ${done(m.id)} bài · ${m.last ? "học lần cuối " + at(m.last) : "chưa học lần nào"}</small></span>${btn("mb-" + m.id, "seewho", "Bài làm", "", m.id)}${btn("mx-" + m.id, "kick", "Xóa khỏi lớp", "", m.id)}</div>`).join("")}</div>` : empty("user", "Chưa có ai", "Học viên đăng nhập rồi nhập mã này ở trang Lớp của bạn."));
  },
  "cai-dat"() {
    const c = R.s.cls, row = (t, d, b) => `<div class="item"><span><b>${t}</b><small>${d}</small></span>${b}</div>`;
    return `<h2>Cài đặt lớp</h2><p class="lead">${c.self ? "Lớp tự học chỉ mình bạn thấy." : "Mã lớp " + esc(c.code)}</p><div class="panel"><form id="cset" class="form" style="margin:0">${field(["name", "Tên lớp", "text", "", "", c.name, 80])}${field(["desc", "Mô tả", "area", "", "Lớp học gì, học khi nào", c.desc || "", 500])}${field(["goal", "Mục tiêu điểm (không bắt buộc)", "number", "", "", c.goal || "", 3])}${c.self ? "" : field(["approve", "Phải chờ tôi duyệt mới vào được lớp", "check", "", "", c.approve]) + field(["openScores", "Học viên thấy điểm của nhau", "check", "", "", c.openScores])}<div><button class="btn pri" id="cok">Lưu thay đổi</button></div></form></div>` +
      (c.topics.length ? `<h3>Chủ đề</h3><div class="list">${c.topics.map((t, i) => `<div class="item"><span><b>${esc(t.name)}</b><small>${t.items.length} mục${t.on === false ? ", đang ẩn" : ""}</small></span><button class="ic" id="tu-${t.id}" data-act="topicup" data-arg="${i}" ${i ? "" : "disabled"} aria-label="Đưa ${esc(t.name)} lên">${I.len}</button>${btn("ts-" + t.id, "edittopic", "Sửa", "", t.id)}</div>`).join("")}</div>` : "") +
      `<h3>Lớp</h3><div class="list">${c.self ? "" : row("Đổi mã lớp", "Mã cũ không dùng được nữa, học viên đang học không ảnh hưởng", btn("b-nc", "newcode", "Đổi mã"))}${row("Nhân bản lớp", "Chép chủ đề và bài sang lớp mới, không chép học viên và điểm", btn("b-cp", "copyclass", "Nhân bản"))}${c.self ? "" : row(c.ended ? "Mở lại lớp" : "Kết thúc lớp", c.ended ? "Học viên nộp bài lại được" : "Học viên xem lại được bài nhưng không nộp thêm", btn("b-end", "endclass", c.ended ? "Mở lại" : "Kết thúc"))}${row("Xóa lớp", "Xóa cả bài, tệp và điểm, không lấy lại được", btn("b-dc", "delclass", "Xóa lớp này", "bad"))}</div>`;
  },
});
const mineOfAll = (c) => c.scores.filter((s) => s.uid === uid());
const doneRowScore = (c, x) => `<div class="row">${nextOf(c, x)}</div>`;
function boardTable(l, its, members) {
  const people = members || [...new Map(l.map((s) => [s.uid, { id: s.uid, name: s.name }])).values()];
  return `<div class="wrapt"><table><thead><tr><th>Học viên</th>${its.map((x) => `<th>${esc(x.name)}</th>`).join("")}<th>Trung bình</th></tr></thead><tbody>${people.map((m) => { const b = its.map((x) => bestOf(l.filter((s) => s.uid === m.id && s.item === x.id))), g = b.filter(Boolean); return `<tr><td>${esc(m.name)}</td>${b.map((s) => `<td>${s ? `${s.ok}/${s.n}${s.late ? ' <small class="bad">trễ</small>' : ""}` : '<span class="mut">–</span>'}</td>`).join("")}<td><b>${g.length ? Math.round(g.reduce((a, s) => a + s.ok / s.n, 0) / g.length * 100) + "%" : "–"}</b></td></tr>`; }).join("")}</tbody></table></div>`;
}
function revView() {
  const z = V.rev, s = z.score;
  return `<h2>${esc(s.title)}</h2><p class="lead">${s.uid === uid() ? "" : esc(s.name) + ", "}${at(s.at)}, ${s.ok}/${s.n} điểm</p>${reviewList(z.qs, z.picks)}<div class="row">${btn("rv-x", "revclose", "Quay lại", "pri")}</div>`;
}

/* ---------- Hành động ---------- */
const cPost = async (path, opt, done) => { const c = R.s.cls; try { const r = await api("/api/classes/" + c.id + path, opt); done(r, c); } catch (e) { oops(e); } };
const readBlocks = () => document.querySelectorAll("[data-bl]").forEach((e) => { V.bl[+e.dataset.bl].v = e.value; });
const readCards = () => document.querySelectorAll("[data-card]").forEach((e) => { const [i, j] = e.dataset.card.split(":").map(Number); V.cards[i][j] = e.value; });
async function addFiles(list) {
  const x = R.item, c = R.s.cls, v = V, l = [...list]; if (!l.length || v.up) return;
  if ((x.files || []).length + l.length > 30) return toast("Mỗi mục tối đa 30 tệp.");
  for (const [i, f] of l.entries()) { v.up = `Đang tải ${i + 1}/${l.length}: ${esc(f.name)}`; if (V === v) render(); try { const r = await upload(f, c.id); x.files = [...(x.files || []), r.file]; saveClass(c); } catch (e) { if (e.status === 401) return logout(true); toast(e.message); } }
  v.up = ""; if (V === v) render();
}
const setCq = (p) => { const z = V.cq; z.picks[z.i] = p; };
Object.assign(ACT, {
  none() { }, tab(k) { V = { tab: k }; render(); },
  newclass: (k) => popup("newclass", k), newtopic: () => popup("topic"), edittopic: (k) => popup("topic", k), newitem: (k) => popup("item", { topic: k }), edititem: (k) => popup("item", { item: k }), assign: (k) => popup("assign", { task: k }), assignitem() { const t = R.s.cls.tasks.find((y) => y.item === R.item.id); popup("assign", t ? { task: t.id } : { item: R.item.id }); },
  unassign(k) { const c = R.s.cls; if (!confirm("Gỡ bài này khỏi danh sách được giao? Điểm đã nộp vẫn giữ.")) return; c.tasks = c.tasks.filter((t) => t.id !== k); saveClass(c); render(); },
  topicup(i) { const l = R.s.cls.topics; i = +i; [l[i - 1], l[i]] = [l[i], l[i - 1]]; saveClass(R.s.cls); render(); },
  copy: () => copyText(R.s.cls.code, "Đã chép mã lớp."),
  ppin(k) { const p = R.s.cls.posts.find((y) => y.id === k); return cPost("/posts/" + k, { method: "PATCH", body: { pin: !p.pin } }, () => { p.pin = !p.pin; render(); }); }, pedit: (k) => popup("post", k), pdel(k) { if (confirm("Xóa thông báo này?")) return cPost("/posts/" + k, { method: "DELETE" }, (r, c) => { c.posts = c.posts.filter((p) => p.id !== k); render(); }); },
  admit: (k) => cPost("/members/" + k, { method: "POST" }, (r, c) => { const m = c.waiting.find((w) => w.id === k); c.waiting = c.waiting.filter((w) => w !== m); c.members.push(m); render(); toast("Đã duyệt " + m.name + "."); }), refuse: (k) => cPost("/members/" + k, { method: "DELETE" }, (r, c) => { c.waiting = c.waiting.filter((w) => w.id !== k); render(); }),
  kick(k) { if (confirm("Xóa học viên này khỏi lớp?")) return cPost("/members/" + k, { method: "DELETE" }, (r, c) => { c.members = c.members.filter((m) => m.id !== k); render(); }); },
  seewho(k) { go(R.sp + "/bang-diem"); setTimeout(() => { V = { tab: "nguoi", who: k }; render(); }); },
  newcode() { if (confirm("Đổi mã lớp? Mã cũ sẽ không dùng được nữa.")) return cPost("/code", { method: "POST" }, (r, c) => { c.code = r.code; render(); toast("Mã mới là " + r.code + "."); }); },
  copyclass: () => cPost("/copy", { method: "POST" }, (r) => { CL.push(r.class); go(r.class.id); toast("Đã nhân bản lớp."); }),
  endclass() { const c = R.s.cls; if (c.ended || confirm("Kết thúc lớp? Học viên không nộp thêm bài được, bạn mở lại lúc nào cũng được.")) return cPost("/end", { method: "POST", body: { ended: !c.ended } }, (r) => { c.ended = r.ended; render(); toast(r.ended ? "Lớp đã kết thúc." : "Đã mở lại lớp."); }); },
  delclass() { const c = R.s.cls; if (!confirm(`Xóa lớp “${c.name}” cùng bài, tệp và điểm? Không lấy lại được.`)) return; c.dirty = false; clearTimeout(c.retry); return cPost("", { method: "DELETE" }, () => { CL = CL.filter((x) => x.id !== c.id); go("home"); toast("Đã xóa lớp."); }); },
  leave() { if (confirm("Rời lớp này? Muốn vào lại thì cần mã lớp.")) return cPost("/leave", { method: "POST" }, (r, c) => { CL = CL.filter((x) => x.id !== c.id); go("home"); toast("Đã rời lớp."); }); }, report: () => popup("report"), reportf: (k) => popup("report", k),
  seen: async (k) => { try { await markSeen(R.s.cls, k); render(); toast("Đã lưu."); } catch (e) { oops(e); } },
  fopen(k) { const f = fileOf(R.s.cls, k); return openFile(k, f.name, f.mime).then(() => noteOpen(k)); }, fdown(k) { const f = fileOf(R.s.cls, k); return openFile(k, f.name, f.mime, true).then(() => noteOpen(k)); },
  fdel(k) { if (!confirm("Xóa tệp này?")) return; const c = R.s.cls; setItem({ files: R.item.files.filter((f) => f.id !== k) }); dropFile(c, k); render(); },
  // Soạn bài giảng
  bedit() { V.bl = JSON.parse(JSON.stringify(R.item.blocks || [{ t: "chu", v: R.item.text || "" }])); render(); }, bcancel() { const c = R.s.cls, l = V.bl; V = {}; l.forEach((b) => b.f && dropFile(c, b.f.id)); render(); },
  badd(t) { readBlocks(); V.bl.push({ t, v: "" }); render(); $("bl-" + (V.bl.length - 1)).focus(); }, bthe(k) { readBlocks(); V.bl.push({ t: "the", item: k }); render(); }, bup(i) { readBlocks(); const l = V.bl; i = +i; [l[i - 1], l[i]] = [l[i], l[i - 1]]; render(); }, bdel(i) { readBlocks(); V.bl.splice(+i, 1); render(); },
  bcau(i) { readBlocks(); popup("cau", { q: i === "" ? null : V.bl[+i].q, set(q) { if (i === "") V.bl.push({ t: "cau", q }); else V.bl[+i].q = q; } }); },
  bsave(on) { readBlocks(); const l = V.bl.map((b) => (b.t === "chu" ? { ...b, v: b.v.trim() } : b)).filter((b) => b.t !== "chu" || b.v); if (!l.length) { $("blerr").textContent = "Bạn thêm ít nhất một phần nội dung nhé."; return; } delete R.item.text; setItem({ blocks: l, on: on === "1" }); V = {}; render(); toast(on === "1" ? (inSelf() ? "Đã lưu bài." : "Đã đăng cho lớp.") : "Đã lưu nháp, học viên chưa thấy."); },
  bsay(i) { const b = R.item.blocks[+i]; toggle(b.f ? { au: b.f } : srcOf(b.q)); }, bpick(k, el) { const i = +el.dataset.b; V.bp = V.bp || {}; V.bp[i] = { p: +k, show: true }; render(); }, bcheck(i) { V.bp = V.bp || {}; V.bp[i] = { ...(V.bp[i] || {}), show: true }; render(); },
  // Thẻ lật
  cedit() { V.cards = R.item.cards.map((y) => [...y]); render(); }, ccancel() { V = {}; render(); }, cadd() { readCards(); if (V.cards.length >= 500) return toast("Mỗi mục tối đa 500 thẻ."); V.cards.push(["", "", ""]); render(); $(`cr-${V.cards.length - 1}-0`).focus(); }, cdel(i) { readCards(); V.cards.splice(+i, 1); render(); }, cpaste() { readCards(); popup("cpaste"); },
  csave() { readCards(); const l = V.cards.map((r) => r.map((y) => (y || "").trim())), er = (t) => { $("cerr").textContent = t; }, bad = l.findIndex((r) => r.some(Boolean) && (!r[0] || !r[1])); if (bad >= 0) return er(`Dòng ${bad + 1} cần cả từ và nghĩa.`); const ok = l.filter((r) => r[0]); if (!ok.length) return er("Bạn nhập ít nhất một thẻ nhé."); setItem({ cards: ok }); V = {}; render(); toast("Đã lưu " + ok.length + " thẻ."); },
  cquiz() { V.quiz = { qs: makeQuiz(R.item.cards, 20), i: 0, picks: [] }; render(); }, ckeep() { const y = R.item.cards[V.ci || 0]; addWord(y[0].slice(0, 100), y[1].slice(0, 300), (y[2] || "").slice(0, 300), R.s.cls.name.slice(0, 60), true); toast("Đã lưu vào Từ cần ôn."); },
  totest() { const c = R.s.cls, x = { id: id(), kind: "test", name: ("Test: " + R.item.name).slice(0, 220), on: c.self, min: 10, tries: 0, show: "ngay", qs: makeQuiz(R.item.cards, 20) }; c.topics.find((t) => t.items.includes(R.item)).items.push(x); saveClass(c); go(R.sp + "/" + x.id); toast(c.self ? "Đã tạo test nhanh." : "Đã tạo test nhanh, đang ẩn. Bật hiện ở nút Sửa mục."); },
  // Soạn câu hỏi
  bnhieu() { readBlocks(); popup("qpaste", { bl: true }); }, qadd: (s) => popup("cau", { set(q) { themCau([q], { sec: s }); } }), qedit: (i) => popup("cau", { q: R.item.qs[+i], set(q) { const o = R.item.qs[+i]; R.item.qs[+i] = o.sec === undefined ? q : { ...q, sec: o.sec }; saveClass(R.s.cls); } }), qdel(i) { if (!confirm("Xóa câu này?")) return; setItem({ qs: R.item.qs.filter((_, n) => n !== +i) }); render(); }, qup(i) { const l = R.item.qs; i = +i; [l[i - 1], l[i]] = [l[i], l[i - 1]]; saveClass(R.s.cls); render(); }, qpaste: (s) => popup("qpaste", { sec: s }), qdeck: (s) => popup("qdeck", { sec: s }),
  // Luyện câu hỏi
  practise() { hush(); V = { cq: { i: 0, picks: [], show: [] } }; render(); }, cqpick(k) { setCq(+k); V.cq.show[V.cq.i] = true; render(); $("cq-n").focus(); }, cqcheck() { const z = V.cq; if (!hasPick(R.item.qs[z.i], z.picks[z.i])) return toast("Bạn trả lời trước nhé."); z.show[z.i] = true; render(); $("cq-n").focus(); },
  cqnext() { hush(); const z = V.cq; z.i++; render(); $("view").focus({ preventScroll: true }); if (z.i >= R.item.qs.length && !isOwner(R.s.cls)) return ACT.cqsend(); }, async cqsend() { const z = V.cq, c = R.s.cls; z.err = ""; try { await send(c, R.item, z.picks, R.item.h); z.sent = true; } catch (e) { if (e.status === 401) return logout(true); z.err = e.message; } if (V.cq === z) render(); }, cqout() { V = {}; render(); refresh(); },
  // Test nhanh
  exstart() { const c = R.s.cls, x = R.item; if (EX && !EX.done && !EX.own && !onEx() && EX.end > Date.now() && !confirm("Bạn đang làm dở một bài khác, đồng hồ bài đó vẫn chạy. Vẫn mở bài này?")) return; const old = isOwner(c) ? null : read(exKey(c, x), null); openEx(JSON.parse(JSON.stringify(x)), old && old.h === x.h ? old : null); },
  exgo(i) { hush(); EX.i = +i; keepEx(); render(); }, expick(k) { EX.picks[EX.order[EX.i]] = +k; keepEx(); render(); }, exmark() { const k = EX.order[EX.i]; EX.marks[k] = !EX.marks[k]; keepEx(); render(); }, exsubmit() { const n = EX.item.qs.filter((q, i) => !hasPick(q, EX.picks[i])).length; if (confirm(n ? `Còn ${n} câu chưa làm. Nộp bài luôn?` : "Nộp bài?")) return submitEx(false); }, exsend() { EX.err = ""; return submitEx(EX.auto); }, exout() { EX = null; render(); refresh(); },
  // Điểm
  revopen: (k) => cPost("/scores/" + k, {}, (r) => { V.rev = r; render(); $("view").scrollTop = 0; }), revclose() { delete V.rev; render(); }, revsay(i) { toggle(srcOf((V.rev ? V.rev.qs : EX.qs)[+i])); },
  csv() { const c = R.s.cls, l = c.scores.filter((s) => s.uid !== c.owner), its = items(c).filter((x) => l.some((s) => s.item === x.id)); csv("Bảng điểm " + c.name, [["Học viên", ...its.map((x) => x.name + " (điểm)"), "Trung bình (%)", "Nhận xét"], ...c.members.map((m) => { const b = its.map((x) => bestOf(l.filter((s) => s.uid === m.id && s.item === x.id))), g = b.filter(Boolean); return [m.name, ...b.map((s) => (s ? `${s.ok} trên ${s.n}${s.late ? ", trễ" : ""}` : "")), g.length ? Math.round(g.reduce((a, s) => a + s.ok / s.n, 0) / g.length * 100) : "", (c.feedback.find((f) => f.u === m.id) || {}).text || ""]; })]); },
});
const noteOpen = (k) => { const c = R.s && R.s.cls; if (c && !isOwner(c) && !hasSeen(c, k)) c.seen.push({ u: uid(), k }); };
Object.assign(CH, {
  files: (el) => addFiles(el.files), dl(el) { setItem({ dl: el.checked }); }, who(el) { V.who = el.value; render(); }, what(el) { V.what = el.value; render(); },
  async btep(el) { const f = el.files[0], v = V, c = R.s.cls; if (!f) return; readBlocks(); v.up = "Đang tải…"; render(); try { const r = await upload(f, c.id); if (V === v) { readBlocks(); v.bl.push({ t: "tep", f: r.file }); } } catch (e) { oops(e); } v.up = ""; if (V === v) render(); },
  cqpick(el, i) { const p = [...(V.cq.picks[V.cq.i] || [])]; p[+i] = el.value; setCq(p); }, expick(el, i) { const k = EX.order[EX.i], p = [...(EX.picks[k] || [])]; p[+i] = el.value; EX.picks[k] = p; keepEx(); },
  bpick(el, i) { const b = +el.dataset.b; V.bp = V.bp || {}; const p = [...((V.bp[b] || {}).p || [])]; p[+i] = el.value; V.bp[b] = { p }; },
});
document.addEventListener("input", (e) => { const k = e.target.dataset.in, t = e.target.value; if (k === "cqpick") setCq(t); if (k === "expick") { EX.picks[EX.order[EX.i]] = t; keepEx(); } if (k === "bpick") { V.bp = V.bp || {}; V.bp[+e.target.dataset.b] = { p: t }; } });
document.addEventListener("dragover", (e) => { const d = e.target.closest && e.target.closest("[data-drop]"); if (d) { e.preventDefault(); d.classList.add("over"); } });
document.addEventListener("dragleave", (e) => { const d = e.target.closest && e.target.closest("[data-drop]"); if (d) d.classList.remove("over"); });
document.addEventListener("drop", (e) => { const d = e.target.closest && e.target.closest("[data-drop]"); if (!d) return; e.preventDefault(); d.classList.remove("over"); if (d.dataset.drop === "f-up") addFiles(e.dataTransfer.files); else if (d.dataset.drop === "m-up") addMedia(e.dataTransfer.files); });
Object.assign(SUB, {
  say(v) { if (!v.text.trim()) return toast("Bạn viết nội dung nhé."); const b = $("b-post"); b.disabled = true; return cPost("/posts", { method: "POST", body: { title: v.title, text: v.text, mail: !!v.mail } }, (r, c) => { c.posts.push(r.post); $("say").reset(); render(); toast("Đã đăng thông báo."); }).then(() => { if ($("b-post")) $("b-post").disabled = false; }); },
  ed(v) { setItem({ text: v.text.trim() }); V = {}; render(); toast("Đã lưu."); },
  tset(v) { const m = Math.round(+v.min), pt = Math.round(+v.pt); if (!(m >= 1 && m <= 180)) return toast("Thời gian từ 1 đến 180 phút."); if (v.pt && !(pt >= 1 && pt <= 100)) return toast("Điểm mỗi câu từ 1 đến 100."); setItem({ min: m, tries: +(v.tries || 0), show: v.show || "ngay", mixQ: !!v.mixQ, mixA: !!v.mixA, lesson: v.lesson || undefined, ...(v.pt ? { qs: (R.item.qs || []).map((q) => ({ ...q, pt })) } : {}) }); render(); toast("Đã lưu cài đặt."); },
  cset(v) { const g = v.goal ? +v.goal : null; if (!v.name.trim()) return toast("Tên lớp không được để trống."); if (g !== null && !(g >= 10 && g <= 990 && Number.isInteger(g))) return toast("Điểm TOEIC từ 10 đến 990."); Object.assign(R.s.cls, { name: v.name.trim(), desc: v.desc.trim(), goal: g }, inSelf() ? {} : { approve: !!v.approve, openScores: !!v.openScores }); saveClass(R.s.cls); render(); toast("Đã lưu."); },
  fb(v, el) { const u = el.dataset.u; return cPost("/feedback/" + u, { method: "PUT", body: { text: v.text } }, (r, c) => { c.feedback = c.feedback.filter((f) => f.u !== u); if (v.text.trim()) c.feedback.push({ u, text: v.text.trim(), at: new Date().toISOString() }); toast("Đã lưu nhận xét."); render(); }); },
});

/* ---------- Hộp thoại của lớp ---------- */
const dtLocal = (iso) => { if (!iso) return ""; const d = new Date(iso); return key(d) + "T" + String(d.getHours()).padStart(2, "0") + ":" + String(d.getMinutes()).padStart(2, "0"); };
const extra = (idn, label) => ["_", `<button type="button" class="btn bad" id="${idn}">${label}</button>`, "html"];
Object.assign(DEF, {
  newclass: { t: (s) => (s ? "Tạo lớp tự học" : "Tạo lớp"), ok: "Tạo lớp", f: [["name", "Tên lớp", "text", "", "TOEIC 600 tối thứ Ba", "", 80], ["desc", "Mô tả (không bắt buộc)", "area", "", "Lớp học gì, học khi nào", "", 500], ["goal", "Mục tiêu điểm (không bắt buộc)", "number", "", "600", "", 3]],
    async go(v, s) { if (!v.name.trim()) throw Error("Bạn đặt tên lớp nhé."); const c = (await api("/api/classes", { method: "POST", body: { ...v, goal: v.goal || null, self: !!s } })).class; CL.push(c); go(c.id); if (s) return toast("Đã tạo lớp."); popup("code", c); return false; } },
  code: { t: "Lớp đã tạo xong", ok: "Chép mã lớp", f: (c) => [["_", `<p>Gửi mã này cho học viên. Học viên nhập mã ở trang Lớp của bạn.</p><p class="code" style="margin-top:12px">${esc(c.code)}</p>`, "html"]], go(v, c) { copyText(c.code, "Đã chép mã lớp."); } },
  topic: { t: (k) => (k ? "Sửa chủ đề" : "Tạo chủ đề"), ok: (k) => (k ? "Lưu" : "Tạo chủ đề"), f(k) { const t = k && R.s.cls.topics.find((x) => x.id === k); return [["name", "Tên chủ đề", "text", "", "Tuần 1: Văn phòng", t ? t.name : "", 200], ...(R.s.cls.self ? [] : [["on", "Hiện cho học viên", "check", "", "", t ? t.on !== false : true]]), ...(t ? [extra("t-del", "Xóa chủ đề")] : [])]; },
    on(d, k) { if ($("t-del")) $("t-del").onclick = () => { const c = R.s.cls, t = c.topics.find((x) => x.id === k); if (!confirm(`Xóa chủ đề “${t.name}” và ${t.items.length} mục bên trong?`)) return; c.topics = c.topics.filter((x) => x !== t); c.tasks = c.tasks.filter((a) => !t.items.some((x) => x.id === a.item)); saveClass(c); d.close(); render(); toast("Đã xóa chủ đề."); }; },
    go(v, k) { const c = R.s.cls; if (!v.name.trim()) throw Error("Bạn đặt tên chủ đề nhé."); const on = c.self || !!v.on; if (k) Object.assign(c.topics.find((x) => x.id === k), { name: v.name.trim(), on }); else { if (c.topics.length >= 60) throw Error("Mỗi lớp tối đa 60 chủ đề."); c.topics.push({ id: id(), name: v.name.trim(), on, items: [] }); } saveClass(c); render(); toast(k ? "Đã lưu chủ đề." : "Đã tạo chủ đề. Bấm dấu + để thêm mục."); } },
  item: { t: (a) => (a.item ? "Sửa mục" : "Thêm mục"), ok: (a) => (a.item ? "Lưu" : "Thêm mục"), f(a) { const c = R.s.cls, x = a.item && items(c).find((y) => y.id === a.item), tp = x && c.topics.find((t) => t.items.includes(x)); return [["name", "Tên mục", "text", "", "Từ vựng buổi 1", x ? x.name : "", 200], ...(x ? [["topic", "Chủ đề", "select", "", "", tp.id, c.topics.map((t) => [t.id, t.name])]] : [["kind", "Mục này dùng để", "radio", "", "", "", Object.entries(KIND).map(([k, v]) => [k, v[0], v[2], v[1]])], ["lesson", "Kiểm tra cho bài giảng nào", "select", "", "", a.lesson || "", [["", "Không gắn bài nào"], ...baiGiangs(c).map((b) => [b.id, b.name])]]]), ...(c.self ? [] : [["on", "Hiện cho học viên", "check", "", "", x ? x.on !== false : true]]), ...(x ? [extra("i-up", "Đưa lên trên"), extra("i-del", "Xóa mục")] : [])]; },
    on(d, a) {
      const c = R.s.cls; if (!a.item) { const e = $("i-lesson").closest(".f"), p = () => { e.hidden = !baiGiangs(c).length || new FormData($("df")).get("kind") !== "test"; }; p(); $("df").onchange = p; return; } $("i-up").classList.remove("bad"); const x = items(c).find((y) => y.id === a.item), t = c.topics.find((y) => y.items.includes(x));
      $("i-up").onclick = () => { const i = t.items.indexOf(x); if (!i) return toast("Mục này đang ở trên cùng."); [t.items[i - 1], t.items[i]] = [x, t.items[i - 1]]; saveClass(c); render(); };
      $("i-del").onclick = () => { if (!confirm("Xóa mục này và nội dung bên trong? Điểm đã nộp vẫn giữ.")) return; const fs = [...(x.files || []), ...(x.blocks || []).filter((b) => b.f).map((b) => b.f)]; t.items = t.items.filter((y) => y !== x); c.tasks = c.tasks.filter((y) => y.item !== x.id); saveClass(c); fs.forEach((f) => dropFile(c, f.id)); d.close(); go(R.sp); toast("Đã xóa mục."); };
    },
    go(v, a) { const c = R.s.cls, on = c.self || !!v.on; if (!v.name.trim()) throw Error("Bạn đặt tên mục nhé."); if (a.item) { const x = items(c).find((y) => y.id === a.item), t = c.topics.find((y) => y.items.includes(x)), n = c.topics.find((y) => y.id === v.topic); Object.assign(x, { name: v.name.trim(), on }); if (n && n !== t) { t.items = t.items.filter((y) => y !== x); n.items.push(x); } saveClass(c); render(); return toast("Đã lưu."); } const t = c.topics.find((y) => y.id === a.topic); if (t.items.length >= 100) throw Error("Mỗi chủ đề tối đa 100 mục."); const x = { id: id(), kind: v.kind, name: v.name.trim(), on, ...(v.kind === "test" && v.lesson ? { lesson: v.lesson } : {}), ...(v.kind === "bai-thi" ? { min: 60, tries: c.self ? 0 : 1, show: c.self ? "ngay" : "khong", pass: 50, secs: [{ name: "Phần 1", note: "", doc: "" }], qs: [] } : {}) }; t.items.push(x); saveClass(c); go(R.sp + "/" + x.id); } },
  assign: { t: (a) => (a.task ? "Sửa bài giao" : "Giao bài"), ok: (a) => (a.task ? "Lưu" : "Giao bài"), f(a) { const c = R.s.cls, t = a.task && c.tasks.find((y) => y.id === a.task); return [["item", "Mục", "select", "", "", t ? t.item : a.item || "", items(c).filter(full).map((x) => [x.id, `${KIND[x.kind][0]}: ${x.name}`])], ["who", "Giao cho", "radio", "", "", t && t.to.length ? "vai" : "ca", [["ca", "Cả lớp"], ["vai", "Chọn học viên"]]], ["_", `<div class="ppl" id="ppl">${c.members.map((m) => `<label><input type="checkbox" name="to" value="${m.id}" ${t && t.to.includes(m.id) ? "checked" : ""}>${esc(m.name)}</label>`).join("") || "Lớp chưa có học viên."}</div>`, "html"], ["due", "Hạn nộp (để trống nếu không có hạn)", "datetime-local", "", "", t ? dtLocal(t.due) : ""], ["late", "Vẫn nhận bài nộp trễ", "check", "", "", t ? t.late !== false : true]]; },
    on(d) { const p = () => { $("ppl").hidden = !$("i-who1").checked; }; p(); $("i-who0").onchange = p; $("i-who1").onchange = p; },
    go(v, a, form) { const c = R.s.cls, to = v.who === "vai" ? new FormData(form).getAll("to") : []; if (v.who === "vai" && !to.length) throw Error("Bạn chọn ít nhất một học viên nhé."); if (v.due && isNaN(new Date(v.due))) throw Error("Hạn nộp chưa đúng."); const o = { item: v.item, due: v.due ? new Date(v.due).toISOString() : "", late: !!v.late, to }, t = a.task && c.tasks.find((y) => y.id === a.task); if (t) Object.assign(t, o); else c.tasks.push({ id: id(), ...o }); saveClass(c); if (R.v === "bai-giao") render(); else go(R.sp + "/bai-giao"); toast(t ? "Đã lưu bài giao." : "Đã giao bài."); } },
  post: { t: "Sửa thông báo", ok: "Lưu", f(k) { const p = R.s.cls.posts.find((x) => x.id === k); return [["title", "Tiêu đề", "text", "", "", p.title || "", 120], ["text", "Nội dung", "area", "", "", p.text, 2000]]; }, async go(v, k) { const c = R.s.cls; await api(`/api/classes/${c.id}/posts/${k}`, { method: "PATCH", body: v }); Object.assign(c.posts.find((x) => x.id === k), { title: v.title.trim(), text: v.text.trim() }); render(); toast("Đã lưu."); } },
  report: { t: (f) => (f ? "Báo cáo tệp" : "Báo cáo lớp"), ok: "Gửi báo cáo", f: [["text", "Lý do", "area", "", "Nội dung nào không phù hợp?", "", 500]], hint: "Quản trị viên xem báo cáo này. Giáo viên không biết ai gửi.", async go(v, f) { if (!v.text.trim()) throw Error("Bạn ghi lý do nhé."); await api(`/api/classes/${R.s.cls.id}/report`, { method: "POST", body: { text: v.text, ...(f ? { file: f } : {}) } }); toast("Đã gửi báo cáo."); } },
  cpaste: { t: "Nhập danh sách thẻ", wide: true, ok: "Thêm vào bảng", on: () => importOn(), f: () => [...importField("the-lat-mau.xlsx", "", "").slice(0, 2), ["t", "Hoặc dán vào đây, mỗi dòng một thẻ", "area", "", "invoice - hóa đơn - Please send the invoice.", "", 200000]], hint: "Viết “từ - nghĩa - ví dụ”, hoặc chép thẳng 2, 3 cột từ Excel.", go(v) { const l = v.t.includes("	") ? parseTable(v.t).filter((r, i) => i || !/^(từ|word)$/i.test(r[0])).flatMap((r) => parseCards(r.slice(0, 3).map((x) => x.replace(/\s+/g, " ")).join("	"))) : parseCards(v.t); if (!l.length) throw Error("Chưa có dòng nào."); const k = V.cards.filter((r) => r.some((y) => y.trim())); if (k.length + l.length > 500) throw Error("Mỗi mục tối đa 500 thẻ."); V.cards = [...k, ...l]; render(); toast("Đã thêm " + l.length + " thẻ. Nhớ bấm Lưu thẻ."); } },
  qdeck: { t: "Lấy câu từ thẻ lật", ok: "Thêm câu", f: () => [["deck", "Bộ thẻ", "select", "", "", "", items(R.s.cls).filter((d) => d.kind === "the-lat" && meanings(d.cards || []) >= 2).map((d) => [d.id, `${d.name} (${d.cards.length} thẻ)`])], ["k", "Kiểu câu", "select", "", "", "tn", [["tn", "Chọn nghĩa đúng"], ["dien", "Gõ từ theo nghĩa"], ["noi", "Nối từ với nghĩa, mỗi câu 5 cặp"]]], ["n", "Lấy bao nhiêu thẻ", "number", "", "", 20, 3]],
    go(v, a) {
      const c = items(R.s.cls).find((d) => d.id === v.deck).cards, n = Math.min(+v.n, c.length); if (!(n >= 1)) throw Error("Bạn nhập số thẻ nhé."); let l;
      if (v.k === "tn") l = makeQuiz(c, n); else if (v.k === "dien") l = shuffle(c).slice(0, n).map((y) => ({ k: "dien", q: `Từ tiếng Anh có nghĩa là “${y[1]}”?`, ans: y[0], ex: y[2] ? "Ví dụ: " + y[2] : "", pt: 1 })); else { const seen = new Set(), u = shuffle(c).filter((y) => { const m = Cham.norm(y[1]); return y[0].length <= 200 && y[1].length <= 200 && !seen.has(m) && seen.add(m); }).slice(0, Math.max(2, n)); l = []; for (let i = 0; i < u.length; i += 5) { const p = u.slice(i, i + 5); if (p.length > 1) l.push({ k: "noi", q: "Nối từ với nghĩa đúng", pairs: p.map((y) => [y[0], y[1]]), ex: "", pt: p.length }); } }
      themCau(l, a); toast("Đã thêm " + l.length + " câu.");
    } },
  // Soạn một câu hỏi. a: { q (câu đang sửa), set(q) }
  cau: { t: (a) => (a.q ? "Sửa câu hỏi" : "Thêm câu hỏi"), ok: (a) => (a.q ? "Lưu câu" : "Thêm câu"), wide: true,
    f(a) { const q = a.q || {}; return [["k", "Kiểu câu", "select", "", "", q.k || "tn", Object.entries(QK)], ["q", "Câu hỏi", "area", "", "The meeting has been ___ until Monday.", q.q || "", 1000], ["_", '<div id="qarea"></div>', "html"], ["ex", "Giải thích (không bắt buộc)", "text", "", "", q.ex || "", 1000], ["pt", "Điểm", "number", "", "", q.pt || 1, 3], ["nghe", "Phần nghe", "select", "", "", q.au ? "tep" : q.say ? "doc" : "", [["", "Không có"], ["doc", "Hệ thống đọc chữ"], ["tep", "Tải tệp âm thanh"]]], ["_2", '<div id="qnghe"></div>', "html"]]; },
    on(d, a) {
      const q = a.q || {}, area = () => {
        const k = $("i-k").value, o = q.k === k || (!q.k && k === "tn") ? q : {};
        $("qarea").innerHTML = k === "tn" ? `<fieldset class="f"><legend>Đáp án, chọn ô tròn ở câu đúng</legend><div class="o4">${[0, 1, 2, 3].map((i) => `<div><input type="radio" name="ans" value="${i}" ${i === (o.ans || 0) ? "checked" : ""} aria-label="Đáp án ${"ABCD"[i]} đúng"><input type="text" id="qo-${i}" name="o${i}" maxlength="500" value="${esc((o.opts || [])[i] || "")}" placeholder="${"ABCD"[i]}${i > 1 ? " (có thể để trống)" : ""}" aria-label="Đáp án ${"ABCD"[i]}"></div>`).join("")}</div></fieldset>` : k === "ds" ? field(["dsa", "Câu này", "radio", "", "", o.ans || 0, [[0, "Đúng"], [1, "Sai"]]]) : k === "dien" ? field(["dien", "Đáp án, nhiều cách viết thì ngăn bằng dấu /", "text", "", "color/colour", o.ans || "", 300]) : field(["pairs", "Mỗi dòng một cặp, viết “vế trái = vế phải”", "area", "", "invoice = hóa đơn\nbudget = ngân sách", (o.pairs || []).map((p) => p.join(" = ")).join("\n"), 5000]);
      }, nghe = () => { const k = $("i-nghe").value; $("qnghe").innerHTML = k === "doc" ? field(["say", "Chữ cần đọc", "area", "", "", q.say || "", 500]) : k === "tep" ? `<div class="f"><label for="i-au">${q.au ? "Đang dùng " + esc(q.au.name) + ". Chọn tệp khác nếu muốn đổi" : "Tệp âm thanh"}</label><input type="file" id="i-au" name="au" accept="audio/*"></div>` : ""; };
      area(); nghe(); $("i-k").onchange = area; $("i-nghe").onchange = nghe;
    },
    async go(v, a) {
      const pt = +v.pt, q = { k: v.k, q: v.q.trim(), ex: v.ex.trim(), pt }; if (!q.q) throw Error("Bạn nhập câu hỏi nhé."); if (!(Number.isInteger(pt) && pt >= 1 && pt <= 100)) throw Error("Điểm từ 1 đến 100."); if (!a.q && !V.bl && (R.item.qs || []).length >= 200) throw Error("Mỗi mục tối đa 200 câu.");
      if (v.k === "tn") { const all = [0, 1, 2, 3].map((i) => v["o" + i].trim()), right = all[+v.ans]; q.opts = all.filter(Boolean); if (q.opts.length < 2) throw Error("Cần ít nhất 2 đáp án."); if (!right) throw Error("Đáp án đúng đang để trống."); if (new Set(q.opts).size < q.opts.length) throw Error("Có hai đáp án giống nhau."); q.ans = q.opts.indexOf(right); }
      if (v.k === "ds") { q.opts = ["Đúng", "Sai"]; q.ans = +v.dsa; } if (v.k === "dien") { q.ans = v.dien.trim(); if (!q.ans.split("/").some((y) => Cham.norm(y))) throw Error("Bạn nhập đáp án nhé."); }
      if (v.k === "noi") { q.pairs = v.pairs.split("\n").map((l) => l.trim()).filter(Boolean).map((l, i) => { const p = l.split(/\s*(?:=|\t)\s*/); if (p.length < 2 || !p[0] || !p[1]) throw Error(`Dòng ${i + 1} chưa đúng dạng “vế trái = vế phải”.`); return [p[0], p.slice(1).join(" = ")]; }); if (q.pairs.length < 2 || q.pairs.length > 10) throw Error("Cần từ 2 đến 10 cặp."); if (new Set(q.pairs.map((p) => Cham.norm(p[1]))).size < q.pairs.length) throw Error("Các vế phải cần khác nhau."); }
      if (v.nghe === "doc") { q.say = v.say.trim(); if (!q.say) throw Error("Bạn nhập chữ cần đọc nhé."); } if (v.nghe === "tep") { if (v.au && v.au.size) { if (!/^audio\//.test(v.au.type)) throw Error("Bạn chọn tệp âm thanh nhé."); q.au = (await upload(v.au, R.s.cls.id)).file; } else if (a.q && a.q.au) q.au = a.q.au; else throw Error("Bạn chọn tệp âm thanh nhé."); }
      a.set(q); render(); toast("Đã lưu câu hỏi.");
    } },
});
