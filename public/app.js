{
const $ = (id) => document.getElementById(id);
const esc = (s) => String(s ?? "").replace(/[&<>"']/g, (c) => "&#" + c.charCodeAt(0) + ";");
const SV = (d) => `<svg viewBox="0 0 24 24" aria-hidden="true">${d}</svg>`;
const I = {
  hash: SV('<path d="M5 9h15M4 15h15M10 4 8 20M16 4l-2 16"/>'), lock: SV('<rect x="5" y="11" width="14" height="9" rx="2"/><path d="M8 11V8a4 4 0 0 1 8 0v3"/>'),
  plus: SV('<path d="M12 5v14M5 12h14"/>'), menu: SV('<path d="M4 7h16M4 12h16M4 17h16"/>'), panel: SV('<rect x="3" y="5" width="18" height="14" rx="2"/><path d="M15 5v14"/>'),
  cards: SV('<rect x="3" y="7" width="13" height="13" rx="2"/><path d="M8 4h11a2 2 0 0 1 2 2v10"/>'), check: SV('<path d="m5 12 5 5 9-10"/>'), out: SV('<path d="M10 4H5v16h5M14 8l5 4-5 4M19 12H9"/>'),
  bell: SV('<path d="M6 16V11a6 6 0 0 1 12 0v5l2 2H4zM10 21h4"/>'), doc: SV('<path d="M6 3h8l4 4v14H6zM14 3v4h4M9 12h6M9 16h6"/>'), book: SV('<path d="M12 6c-2-2-5-2-8-2v14c3 0 6 0 8 2 2-2 5-2 8-2V4c-3 0-6 0-8 2zM12 6v14"/>'),
  chart: SV('<path d="M5 20V11M12 20V4M19 20v-6"/>'), sound: SV('<path d="M4 10v4h4l5 4V6L8 10zM17 9a4 4 0 0 1 0 6"/>'), x: SV('<path d="M6 6l12 12M18 6 6 18"/>'), tool: SV('<path d="M4 20h4L19 9l-4-4L4 16zM13 7l4 4"/>'),
  ask: SV('<circle cx="12" cy="12" r="9"/><path d="M9.500 9.500a2.500 2.500 0 1 1 3.500 2.300c-.700.300-1 .800-1 1.700M12 17h.01"/>'), clock: SV('<circle cx="12" cy="13" r="8"/><path d="M12 9v4l2.500 2M9 2h6"/>'), target: SV('<circle cx="12" cy="12" r="9"/><circle cx="12" cy="12" r="5"/><circle cx="12" cy="12" r="1"/>'), cal: SV('<rect x="4" y="5" width="16" height="15" rx="2"/><path d="M4 10h16M8 3v4M16 3v4"/>'), mark: SV('<path d="M6 4h12v16l-6-4-6 4z"/>'), wrong: SV('<circle cx="12" cy="12" r="9"/><path d="m9 9 6 6M15 9l-6 6"/>'), user: SV('<circle cx="12" cy="8" r="4"/><path d="M4 21a8 8 0 0 1 16 0"/>'), gear: SV('<path d="M4 7h9M17 7h3M4 12h3M11 12h9M4 17h9M17 17h3"/><circle cx="15" cy="7" r="2"/><circle cx="9" cy="12" r="2"/><circle cx="15" cy="17" r="2"/>'),
  sun: SV('<circle cx="12" cy="12" r="4"/><path d="M12 2v2M12 20v2M4.900 4.900l1.400 1.400M17.700 17.700l1.400 1.400M2 12h2M20 12h2M4.900 19.100l1.400-1.400M17.700 6.300l1.400-1.400"/>'), moon: SV('<path d="M21 13a9 9 0 1 1-10-10 7 7 0 0 0 10 10z"/>'),
};

/* ---------- Tiến độ học mỗi ngày (đồng bộ với máy chủ) ---------- */
const TASKS = [["words", "Học 8 từ vựng", 1], ["quiz", "Làm 5 câu Part 5", 1], ["listen", "Nghe 15 phút (Part 1–4)", 0], ["read", "Đọc 1 bài Part 7", 0]];
const key = (d) => d.getFullYear() + "-" + String(d.getMonth() + 1).padStart(2, "0") + "-" + String(d.getDate()).padStart(2, "0");
const now = new Date(), TK = key(now);
const dayN = Math.floor(Date.UTC(now.getFullYear(), now.getMonth(), now.getDate()) / 864e5);
const pick = (arr, n, salt) => { const s = (dayN * n + salt) % arr.length; return Array.from({ length: n }, (_, i) => (s + i) % arr.length); };
const words = pick(W, 8, 0), qs = pick(Q, 5, 3);
const read = (k, f) => { try { return JSON.parse(localStorage.getItem(k)) || f; } catch { return f; } };
const write = (k, v) => { try { localStorage.setItem(k, JSON.stringify(v)); } catch { toast("Trình duyệt không cho lưu dữ liệu."); } };
let S = read("toeic-daily", {});
if (!S.days) S = { days: {} };
const today = () => S.days[TK] || (S.days[TK] = { w: {}, a: {}, t: {} });
function save() {
  const d = today();
  d.wd = words.every((i) => d.w[i] === "k"); d.qd = qs.every((i) => i in d.a);
  write("toeic-daily", S); push();
}
function status(k) {
  const d = S.days[k]; if (!d) return 0;
  if (d.wd && d.qd) return 2;
  return d.wd || d.qd || Object.keys(d.w || {}).length || Object.keys(d.a || {}).length || Object.values(d.t || {}).some(Boolean) ? 1 : 0;
}
function streak() {
  let s = 0; const d = new Date(now); if (status(TK) !== 2) d.setDate(d.getDate() - 1);
  while (status(key(d)) === 2) { s++; d.setDate(d.getDate() - 1); }
  return s;
}
const known = () => words.filter((i) => today().w[i] === "k").length;
const answered = () => qs.filter((i) => i in today().a).length;
const percent = () => { const t = today().t; return Math.round((known() / 8 * .35 + answered() / 5 * .35 + (t.listen ? .15 : 0) + (t.read ? .15 : 0)) * 100); };

/* ---------- Máy chủ ---------- */
const getTok = () => { try { return localStorage.getItem("toeic-token"); } catch { return null; } };
const setTok = (t) => { try { t ? localStorage.setItem("toeic-token", t) : localStorage.removeItem("toeic-token"); } catch { } };
async function api(url, opt = {}) {
  const t = getTok();
  let r; try { r = await fetch(url, { ...opt, headers: { "Content-Type": "application/json", ...(t ? { Authorization: "Bearer " + t } : {}) }, body: opt.body && JSON.stringify(opt.body) }); } catch { throw new Error("Không kết nối được máy chủ."); }
  let j = {}; try { j = await r.json(); } catch { }
  if (!r.ok) { const e = new Error(j.error || "Không kết nối được máy chủ."); e.status = r.status; throw e; }
  return j;
}
let pushT;
function push() {
  if (!getTok() || !S.user) return;
  clearTimeout(pushT);
  pushT = setTimeout(() => api("/api/progress", { method: "PUT", body: { days: S.days } }).catch((e) => { if (e.status === 401) logout(true); }), 800);
}
// Lấy tiến độ, lớp TOEIC và các lớp về. Gọi sau khi đăng nhập và khi mở trang.
let READY = true, LERR = "";
async function sync() {
  const { days, space: sp } = await api("/api/progress");
  for (const [k, d] of Object.entries(days || {})) { const x = S.days[k]; S.days[k] = x ? { ...d, w: { ...x.w, ...d.w }, a: { ...x.a, ...d.a }, t: { ...x.t, ...d.t }, wd: x.wd || d.wd, qd: x.qd || d.qd } : d; }
  save();
  // Bản trên máy chỉ được giữ khi còn thay đổi chưa gửi lên.
  if (sp && !X.dirty) { X = { ...newX(), ...sp }; X.err.forEach(({ q }) => { const o = P.part1.find((y) => y.opts.join() === q.opts.join()); if (o) q.pic = o.pic; }); write("toeic-space:" + uid(), X); } else if (X.toeic || X.dirty) saveSpace();
  await moveOld(); CL = await fetchClasses(); READY = true; LERR = "";
}
async function boot() {
  if (!getTok()) { S.user = null; loadSpace(); save(); return render(); }
  READY = false; LERR = ""; loadSpace(); render();
  try { S.user = (await api("/api/me")).user; loadSpace(); await sync(); } catch (e) { if (e.status === 401) return logout(true); LERR = e.message; }
  render();
}
async function logout(expired) {
  if (!expired && CL.some((c) => c.dirty || c.busy) && !confirm("Có thay đổi chưa lưu lên máy chủ. Vẫn đăng xuất?")) return;
  clearTimeout(pushT); clearTimeout(spaceT); CL.forEach((c) => { c.dirty = false; clearTimeout(c.retry); });
  // Gửi nốt tiến độ lên máy chủ rồi mới xóa bản trên máy. Gửi không được thì ghi lại chủ của tiến độ, để tài khoản khác không bị dính.
  let sent = false;
  if (!expired) try { if (X.dirty) await pushSpace(); await api("/api/progress", { method: "PUT", body: { days: S.days } }); sent = true; } catch { }
  if (sent) S.days = {}; else S.owner = uid();
  setTok(null); S.user = null; CL = []; READY = true; save(); loadSpace(); EX = null; clearInterval(exT); go("");
  toast(expired ? "Phiên đăng nhập hết hạn, mời bạn đăng nhập lại." : "Bạn đã đăng xuất.");
}

/* ---------- Lớp học: lưu trên máy chủ qua /api/classes ---------- */
const uid = () => (S.user ? String(S.user.id) : null);
const teacher = () => !!S.user && S.user.role === "teacher";
const admin = () => !!S.user && S.user.role === "admin";
const ROLE = { student: "Học viên", teacher: "Giáo viên", admin: "Quản trị" };
const id = () => Math.random().toString(36).slice(2, 9);
// Chức năng của một mục trong lớp
const KIND = {
  "bai-giang": ["Bài giảng", "book", "Trang bài học có chữ, ví dụ"], "the-lat": ["Thẻ lật", "cards", "Danh sách từ và nghĩa để lật"],
  "cau-hoi": ["Câu hỏi", "ask", "Luyện từng câu, có giải thích ngay"], test: ["Test nhanh", "clock", "Tính giờ, nộp bài mới biết điểm"], "tai-lieu": ["Tài liệu", "doc", "Dán bài đọc, email, đoạn hội thoại"],
};
let CL = [], X;
const newX = () => ({ toeic: false, lv: [], plan: null, tr: [], err: [] });
function loadSpace() { X = { ...newX(), ...(uid() ? read("toeic-space:" + uid(), {}) : {}) }; }
// Lớp TOEIC của học viên: giữ một bản trên máy, gửi lên máy chủ sau mỗi thay đổi.
let spaceT;
function saveSpace() { if (!uid()) return; X.dirty = true; write("toeic-space:" + uid(), X); clearTimeout(spaceT); spaceT = setTimeout(() => pushSpace().catch((e) => { if (e.status === 401) logout(true); }), 600); }
async function pushSpace() {
  const x = X; x.dirty = false; // sửa thêm trong lúc gửi thì cờ này bật lại
  const { dirty, ...body } = x;
  try { await api("/api/space", { method: "PUT", body: { space: { ...body, err: x.err.map((e) => ({ ...e, q: { ...e.q, pic: undefined } })) } } }); } catch (e) { x.dirty = true; throw e; }
  if (X === x && uid()) write("toeic-space:" + uid(), X);
}

const at = (t) => new Date(t).toLocaleString("vi-VN", { day: "numeric", month: "numeric", hour: "2-digit", minute: "2-digit" });
const shape = (c) => ({ ...c, posts: c.posts.map((p) => ({ ...p, at: at(p.at) })), scores: c.scores.map((x) => ({ ...x, at: at(x.at) })) });
const fetchClasses = async () => (await api("/api/classes")).classes.map(shape);
// Lưu tên, chủ đề, bài giao của một lớp. Mỗi lớp gửi lần lượt để không đè nhau.
const saveClass = (c) => { c.dirty = true; clearTimeout(c.retry); if (!c.busy) pushClass(c); };
const classBody = (c) => ({ name: c.name, goal: c.goal, rev: c.rev, topics: c.topics, tasks: c.tasks });
async function pushClass(c) {
  c.busy = true;
  while (c.dirty) {
    c.dirty = false;
    try { c.rev = (await api("/api/classes/" + c.id, { method: "PUT", body: classBody(c) })).rev; } catch (e) {
      c.busy = false;
      if (e.status === 401) return logout(true);
      if (!e.status || e.status >= 500 || e.status === 429) { c.dirty = true; c.retry = setTimeout(() => pushClass(c), 5000); return toast("Chưa lưu được lên máy chủ, đang thử lại."); }
      try { CL = await fetchClasses(); V = {}; render(); } catch { }
      return toast(e.message + " Đã tải lại bản trên máy chủ.");
    }
  }
  c.busy = false;
}
// Lớp tạo từ bản thử (lưu trên trình duyệt): chuyển lên máy chủ một lần.
function oldClass(c) {
  const its = [...(c.notes || []).map((n) => ({ id: n.id, kind: n.kind, name: n.title, text: n.text })), ...(c.decks || []).map((d) => ({ id: d.id, kind: "the-lat", name: d.name, cards: d.cards }))];
  return { ...c, topics: c.topics || (its.length ? [{ id: id(), name: "Nội dung", items: its }] : []), tasks: (c.tasks || []).map((t) => ({ id: t.id, item: t.item || t.deck, due: t.due })) };
}
async function moveOld() {
  let n = 0;
  for (const old of read("toeic-classes", []).filter((c) => c.owner === uid())) {
    const o = oldClass(old); let c;
    try {
      c = (await api("/api/classes", { method: "POST", body: { name: o.name, goal: o.goal, self: !!o.self } })).class;
      await api("/api/classes/" + c.id, { method: "PUT", body: { ...classBody(o), rev: c.rev } });
      write("toeic-classes", read("toeic-classes", []).filter((x) => x.id !== o.id)); n++;
    } catch { if (c) await api("/api/classes/" + c.id, { method: "DELETE" }).catch(() => { }); }
  }
  if (n) toast("Đã chuyển " + n + " lớp từ trình duyệt lên tài khoản.");
}
// Lấy bản mới của lớp khi quay lại trang, trừ khi đang làm bài hoặc đang soạn dở.
const idle = () => S.user && READY && !V.quiz && !V.edit && !V.pos && !(EX && !EX.done) && !(EX && EX.wait) && !$("dlg").open && !CL.some((c) => c.dirty || c.busy) && ![...document.querySelectorAll("#view input,#view textarea")].some((e) => e === document.activeElement || (e.type === "radio" ? e.checked !== e.defaultChecked : e.value !== e.defaultValue));
async function refresh() {
  if (!idle()) return;
  try { const revs = CL.map((c) => c.id + c.rev).join(), l = await fetchClasses(); if (!idle() || revs !== CL.map((c) => c.id + c.rev).join()) return; if (JSON.stringify(l) !== JSON.stringify(CL.map(({ dirty, busy, retry, ...c }) => c))) { CL = l; if (!R.land && R.sp !== "toeic") render(); } } catch (e) { if (e.status === 401) logout(true); }
}

const SYS = [
  ["mat-goc", "Mất gốc", "Mất gốc", "Nghe từ đơn có hình, tìm vị trí, ngữ pháp nền tảng."],
  ["450", "450", "450 điểm", "Làm quen đủ 7 Part, câu hỏi Wh- và ngữ pháp cơ bản."],
  ["600", "600", "600 điểm", "Tình huống công việc quen thuộc, từ loại, câu hỏi chi tiết."],
  ["700", "700", "700 điểm", "Tránh bẫy lặp âm, đọc nhanh hơn, Part 3 và Part 4."],
  ["800", "800", "800 điểm", "Đoạn kép, đoạn ba, câu suy luận và câu có hình."],
  ["900", "900", "900 điểm", "Giữ độ chính xác khi thi dài, câu hàm ý khó."],
];
const lvl = () => X.lv.find((k) => k !== "mat-goc");
const learn = (part) => (lvl() ? `toeic/${lvl()}-${part}` : "toeic/muc-tieu");

/* ---------- Các lớp và mục bên trong ---------- */
const myClasses = () => (uid() ? CL : []);
const isOwner = (c) => !!c && c.owner === uid();
const items = (c) => c.topics.flatMap((t) => t.items);
const full = (x) => (x.text ? true : x.cards ? x.cards.length > 0 : !!(x.qs && x.qs.length));
// Mỗi mục: [id trên đường dẫn, tên, icon, mô tả, số đếm, màn hình, dữ liệu]
function space(k) {
  const solo = (n, l) => ({ name: n, solo: true, cats: [["", l]] });
  if (k === "thu") return solo("Làm thử", [["cau-hoi", "Làm thử", "ask", "5 câu Part 5", 0, "part-5"]]);
  if (k === "home" && admin()) return { name: "Quản trị", sub: "Toàn hệ thống", cats: [["", [["tong-quan", "Tổng quan", "chart", ""], ["nguoi-dung", "Người dùng", "user", ""], ["cac-lop", "Lớp học", "book", ""], ["ho-so", "Hồ sơ", "gear", ""]]]] };
  if (k === "home") return solo("Lớp của bạn", [["lop", "Lớp của bạn", "book", ""], ["ho-so", "Hồ sơ", "user", ""]]);
  if (k === "toeic" && !teacher() && X.toeic) {
    const kinds = (s) => s[0] === "mat-goc" ? [["nghe-tu", "Nghe từ đơn", "sound"], ["vi-tri", "Tìm vị trí", "target"], ["ngu-phap", "Ngữ pháp nền", "book"]] : [["tu-vung", "Từ vựng", "cards", s[0] === lvl() ? (known() === 8 ? "ok" : 8 - known()) : 0], ["luyen-nghe", "Luyện nghe", "sound"], ["luyen-doc", "Luyện đọc", "book"], ["thi", "Thi thử", "clock"]];
    return { name: "TOEIC", sub: "Lớp của hệ thống", cats: [
      ["Bắt đầu", [["thong-bao", "Thông báo", "bell", "", 0, "chao"], ["test", "Test thử", "check", "Không bắt buộc"], ["muc-tieu", "Chọn mục tiêu", "target", ""]]],
      ...SYS.filter((s) => X.lv.includes(s[0])).map((s) => [s[2], kinds(s).map(([v, n, ic, b]) => [s[0] + "-" + v, n, ic, s[2], b || 0, v])]),
      ["Của bạn", [["lo-trinh", "Lộ trình", "cal", ""], ["so-tu", "Từ cần ôn", "mark", ""], ["so-loi", "Sổ lỗi sai", "wrong", "", X.err.length], ["dich", "Dịch", "book", ""]]]] };
  }
  const c = myClasses().find((x) => x.id === k); if (!c) return null;
  const own = isOwner(c);
  return { name: c.name, sub: c.self ? "Lớp tự học" : own ? "Mã lớp " + c.code : "Giáo viên " + c.ownerName, cls: c, cats: [
    ...(c.self ? [] : [["Chung", [["thong-bao", "Thông báo", "bell", ""], ["bai-giao", "Bài được giao", "check", ""], ...(own ? [] : [["diem", "Điểm của bạn", "chart", ""]])]]]),
    ...(c.self && !c.topics.length ? [["", [["bat-dau", "Bắt đầu", "book", "", 0, "trong"]]]] : []),
    ...c.topics.map((t) => [t.name, t.items.map((x) => [x.id, x.name, KIND[x.kind][1], KIND[x.kind][0], 0, x.kind, x]), t]),
    ...(own ? [["Quản lý lớp", [...(c.self ? [] : [["hoc-vien", "Học viên", "user", ""], ["bang-diem", "Bảng điểm", "chart", ""]]), ["cai-dat", "Cài đặt lớp", "gear", ""]]]] : [])] };
}

let R = {}, V = {};
const SUBS = { "luyen-nghe": ["part-1", "part-2", "part-3", "part-4"], "luyen-doc": ["part-5", "part-6", "part-7"], "tu-vung": ["tu-test"] };
function route() {
  let [sp, ch, sub] = location.hash.slice(2).split("/").map((x) => { try { return decodeURIComponent(x); } catch { return ""; } });
  if (!S.user && sp !== "thu") { R = { land: true, sp: "" }; return; }
  let s = space(sp || "home");
  if (!s) { sp = "home"; s = space("home"); }
  const all = s.cats.flatMap((c) => c[1]);
  const c = all.find((x) => x[0] === ch) || (s.cls && s.cls.self ? all.find((x) => x[6]) : null) || all[0], view = c[5] || c[0];
  R = { sp: sp || "home", ch: c[0], sub, s, c, item: c[6], v: (SUBS[view] || []).includes(sub) ? sub : view };
}
const here = () => R.sp + "/" + R.ch;
function go(h) { if (location.hash === "#/" + h) { V = {}; render(); } else location.hash = "#/" + h; }

/* ---------- Sáng và tối ---------- */
const dark = () => document.documentElement.dataset.theme === "dark";
const themeLabel = () => (dark() ? "Chuyển sang nền sáng" : "Chuyển sang nền tối");
const themeBtn = (idn) => `<button class="ic" id="${idn}" data-act="theme" data-theme-btn title="${themeLabel()}" aria-label="${themeLabel()}">${dark() ? I.sun : I.moon}</button>`;
function paintTheme() {
  document.querySelectorAll("[data-theme-btn]").forEach((b) => { b.innerHTML = dark() ? I.sun : I.moon; b.title = themeLabel(); b.setAttribute("aria-label", themeLabel()); });
  document.querySelector("meta[name=theme-color]").content = R.land ? (dark() ? "#262b5e" : "#4f5bdd") : dark() ? "#2e3037" : "#ffffff";
}

/* ---------- Vẽ khung ---------- */
const initial = (n) => esc((String(n).trim()[0] || "?").toUpperCase());
const short = (n) => esc(n.trim().split(/\s+/).slice(0, 3).map((w) => w[0]).join("").toUpperCase());
function sv(k, label, inner) { return `<button class="sv ${R.sp === k ? "on" : ""}" id="sv-${esc(k)}" data-go="${esc(k)}" title="${esc(label)}" aria-label="${esc(label)}" ${R.sp === k ? 'aria-current="true"' : ""}>${inner}</button>`; }
function shell() {
  const t = teacher(), u = S.user, own = isOwner(R.s.cls);
  $("rail").innerHTML = u && admin() ? sv("home", "Quản trị", "Q") : u ? (!t && X.toeic ? sv("toeic", "Lớp TOEIC", "T") : "") + myClasses().map((c) => sv(c.id, c.name, short(c.name))).join("") + `<button class="sv add" id="sv-add" data-go="home" title="Thêm lớp" aria-label="Thêm lớp">${I.plus}</button>` : "";
  $("sname").textContent = R.s.name; $("ssub").textContent = R.s.sub || "";
  const topic = (tp) => (own && tp ? `<button class="ic" id="ta-${tp.id}" data-act="newitem" data-arg="${tp.id}" aria-label="Thêm mục vào ${esc(tp.name)}" title="Thêm mục">${I.plus}</button>` : "");
  $("chans").innerHTML = R.s.cats.map(([n, l, tp], i) => (own && i === R.s.cats.length - 1 ? `<button class="addt" id="b-topic" data-act="newtopic">${I.plus}Tạo chủ đề</button>` : "") + (n ? `<div class="cat"><span>${esc(n)}</span>${topic(tp)}</div>` : "") + l.map(([c, name, ic, , b]) => `<button class="ch ${R.ch === c ? "on" : ""}" id="ch-${c}" data-go="${esc(R.sp)}/${c}" ${R.ch === c ? 'aria-current="page"' : ""}>${I[ic]}${esc(name)}${b ? (b === "ok" ? '<i class="ok">Xong</i>' : `<i>${b}</i>`) : ""}</button>`).join("") + (tp && !l.length ? `<button class="ch" id="te-${tp.id}" ${own ? `data-act="newitem" data-arg="${tp.id}"` : "disabled"}>${own ? I.plus + "Thêm mục đầu tiên" : "Chưa có mục nào"}</button>` : "")).join("");
  const who = u ? `<button class="who" id="b-who" data-go="home/ho-so"><span class="av">${initial(u.name)}</span><div><b>${esc(u.name)}</b><span class="r">${ROLE[u.role]}</span></div></button>` : "";
  $("me").innerHTML = who + themeBtn("b-th");
  $("tools").innerHTML = R.s.solo ? themeBtn("b-th2") + (u ? `<button class="ic" id="b-pro" data-go="home/ho-so" aria-label="Hồ sơ" title="Hồ sơ"><span class="av">${initial(u.name)}</span></button>` : `<button class="btn" id="b-back" data-go="">Về trang chủ</button><button class="btn pri" id="b-up" data-act="register">Đăng ký</button>`) : "";
  $("title").innerHTML = I[R.c[2]] + esc(R.c[1]); $("desc").textContent = R.c[3] || "";
  $("menu").hidden = !u;
  document.title = R.c[1] + " · " + R.s.name;
}

/* ---------- Các mảnh dùng lại ---------- */
const empty = (ic, t, p, btn = "") => `<div class="empty">${I[ic]}<b>${t}</b><p>${p}</p>${btn ? `<div class="row">${btn}</div>` : ""}</div>`;
const btn = (idn, act, label, cls = "", arg = "") => `<button class="btn ${cls}" id="${idn}" data-act="${act}" data-arg="${esc(arg)}">${label}</button>`;
function flash(list, foot) {
  const i = V.ci || 0, c = list[i];
  return `<button class="card" id="card" data-act="flip" aria-label="Lật thẻ, thẻ ${i + 1} trên ${list.length}"><span class="flip"><span class="face"><small>${i + 1}/${list.length}</small><strong>${esc(c[0])}</strong>${c[2] ? `<small>${esc(c[2])}</small>` : ""}<small>Bấm để xem nghĩa</small></span><span class="face b"><strong>${esc(c[1])}</strong>${c[3] ? `<span>${esc(c[3])}</span>` : ""}</span></span></button>
  <div class="row">${btn("b-prev", "prev", "Trước")}<button class="btn" id="b-say" data-act="say" data-arg="${esc(c[0])}">${I.sound}Nghe</button>${foot}${btn("b-next", "next", "Sau")}</div>`;
}
const shuffle = (a) => { a = [...a]; for (let i = a.length - 1; i > 0; i--) { const j = Math.floor(Math.random() * (i + 1)); [a[i], a[j]] = [a[j], a[i]]; } return a; };
const meanings = (cards) => new Set(cards.map((c) => c[1].trim().toLowerCase())).size;
function makeQuiz(cards, n) {
  return shuffle(cards).slice(0, n).map((c) => {
    const seen = new Set([c[1].trim().toLowerCase()]);
    const wrong = shuffle(cards).filter((x) => { const m = x[1].trim().toLowerCase(); return !seen.has(m) && seen.add(m); }).slice(0, 3);
    const opts = shuffle([c, ...wrong]).map((x) => x[1]);
    return { q: `“${c[0]}” nghĩa là gì?`, opts, ans: opts.indexOf(c[1]), ex: c[3] ? `Ví dụ: ${c[3]}` : `${c[0]} = ${c[1]}` };
  });
}
function question(q, pickd, i, n, back) {
  const d = pickd !== undefined;
  return `<div class="quiz"><small>Câu ${i + 1}/${n}</small>${q.pic || ""}${q.doc ? docHTML(q) : ""}${q.say ? player(i) : ""}<p class="q">${esc(q.q)}</p><div class="opts ${q.pics ? "pics" : ""}">${q.opts.map((o, k) => `<button id="o-${k}" data-act="answer" data-arg="${k}" ${d ? "disabled" : ""} class="${d ? (k === q.ans ? "y" : k === pickd ? "n" : "") : ""}"><b>${"ABCD"[k]}</b><span>${q.pics ? P.art(o) + (d ? esc(o) : "") : q.hide && !d ? "Nghe để chọn" : esc(o)}</span>${d && k === q.ans ? "<em>Đáp án đúng</em>" : d && k === pickd ? "<em>Bạn chọn</em>" : ""}</button>`).join("")}</div>${d ? `<div class="exp" role="status"><b>${pickd === q.ans ? "Đúng." : "Chưa đúng."}</b> ${esc(q.ex || "")}</div>${q.script ? `<details class="exp"><summary>Xem lời thoại</summary>${script(q.say)}</details>` : ""}` : ""}<div class="row">${back && i ? btn("q-back", "qback", "Câu trước") : ""}${d ? btn("q-next", "qnext", i === n - 1 ? "Xem kết quả" : "Câu tiếp", "pri") : ""}</div></div>`;
}
const docHTML = (q) => `<div class="doc">${esc(q.doc).replace(/\((\d)\)/g, (m, n) => (q.blank ? `<mark class="${+n === q.blank ? "on" : ""}">(${n})</mark>` : m))}</div>`;
const script = (l) => l.map(([w, t]) => `<p>${w ? `<b>${esc(w)}:</b> ` : ""}${esc(t)}</p>`).join("");
let RATE = 1;
const player = () => `<div class="player">${btn("b-play", "play", I.sound + "Nghe", "pri")}<div class="seg" role="group" aria-label="Tốc độ">${[.75, 1, 1.25].map((x) => `<button id="r-${x * 100}" data-act="rate" data-arg="${x}" aria-pressed="${RATE === x}">${String(x).replace(".", ",")}×</button>`).join("")}</div></div>`;
const result = (ok, n, txt, b) => `<div class="empty"><div class="score">${ok}/${n}</div><p>${txt}</p><div class="row">${b}</div></div>`;
function runQuiz(again) {
  const z = V.quiz;
  if (z.i < z.qs.length) return question(z.qs[z.i], z.picks[z.i], z.i, z.qs.length);
  const ok = z.qs.filter((q, i) => q.ans === z.picks[i]).length;
  return result(ok, z.qs.length, ok === z.qs.length ? "Đúng hết. Rất tốt!" : "Xem lại câu sai rồi thử lần nữa nhé.", "").replace('<div class="row"></div>', (z.fail ? `<p class="err" role="alert">Chưa gửi được điểm: ${esc(z.fail)}</p>` : "") + `<div class="row">${z.fail ? btn("z-send", "sendquiz", "Gửi lại điểm", "pri") : ""}${again}</div>`);
}

const back = () => `<button class="btn" id="b-hub" data-go="${here()}">Quay lại</button>`;
const hub = (t, d, l, ic) => `<h2>${t}</h2><p class="lead">${d}</p><div class="list">${l.map((x) => `<button class="item" id="h-${x[0]}" data-go="${here()}/${x[0]}">${I[ic]}<span><b>${x[1]}</b><small>${x[2]}</small></span></button>`).join("")}</div>`;
const itemHead = (x, d) => `<h2>${esc(x.name)}</h2><p class="lead">${KIND[x.kind][0]}${d ? ", " + d : ""}</p>`;
const soon = () => empty("book", "Chưa có nội dung", "Giáo viên đang soạn mục này. Bạn quay lại sau nhé.");
const delBtn = `<button class="btn" id="b-del" data-act="delitem">Xóa mục</button>`;
const scoreTable = (l, all) => `<div class="wrapt"><table><thead><tr>${all ? "<th>Học viên</th>" : ""}<th>Bài</th><th>Đúng</th><th>Lúc</th></tr></thead><tbody>${l.map((x) => `<tr>${all ? `<td>${esc(x.name)}</td>` : ""}<td>${esc(x.title)}</td><td>${x.ok}/${x.n}</td><td>${esc(x.at)}</td></tr>`).join("")}</tbody></table></div>`;
function textView(hint) {
  const x = R.item, own = isOwner(R.s.cls);
  if (own && (V.edit || !x.text)) return `${itemHead(x)}<form id="ed" class="form"><div class="f"><label for="ed-t">${hint}</label><textarea id="ed-t" name="text" maxlength="50000" style="min-height:300px">${esc(x.text || "")}</textarea></div><p class="err" id="ederr" role="alert"></p><div class="row" style="margin:0"><button class="btn pri" id="edok">Lưu nội dung</button>${x.text ? btn("edx", "edit", "Hủy") : ""}</div></form>`;
  if (!x.text) return itemHead(x) + soon();
  return `${itemHead(x)}<div class="doc">${esc(x.text)}</div>${own ? `<div class="row">${btn("b-edit", "edit", "Sửa nội dung")}${delBtn}</div>` : ""}`;
}
// Khung soạn câu hỏi, dùng cho mục Câu hỏi và Test nhanh
function builder(x) {
  const l = x.qs || [], decks = items(R.s.cls).filter((d) => d.kind === "the-lat" && meanings(d.cards || []) >= 4);
  return (l.length ? `<div class="list" style="margin-bottom:16px">${l.map((q, i) => `<div class="item"><span><b>${i + 1}. ${esc(q.q)}</b><small>Đáp án đúng: ${esc(q.opts[q.ans])}</small></span>${btn("qx-" + i, "delq", "Xóa", "", i)}</div>`).join("")}</div>` : "") +
    `<div class="panel"><h3>Thêm câu hỏi</h3><form id="qf" class="form"><div class="f"><label for="qq">Câu hỏi</label><input id="qq" name="q" maxlength="500" placeholder="The meeting has been ___ until Monday."></div><fieldset class="f"><legend>Đáp án, chọn ô tròn ở câu đúng</legend><div class="o4">${[0, 1, 2, 3].map((i) => `<div><input type="radio" name="ans" value="${i}" ${i ? "" : "checked"} aria-label="Đáp án ${"ABCD"[i]} đúng"><input type="text" id="qo-${i}" name="o${i}" maxlength="200" placeholder="${"ABCD"[i]}${i > 1 ? " (có thể để trống)" : ""}" aria-label="Đáp án ${"ABCD"[i]}"></div>`).join("")}</div></fieldset><div class="f"><label for="qe">Giải thích (không bắt buộc)</label><input id="qe" name="ex" maxlength="500"></div><p class="err" id="qerr" role="alert"></p><div><button class="btn pri" id="qok">Thêm câu</button></div></form></div>${decks.length ? `<div class="panel"><h3>Lấy câu từ thẻ lật</h3><div class="row">${decks.map((d) => btn("dk-" + d.id, "fromdeck", esc(d.name), "", d.id)).join("")}</div></div>` : ""}`;
}
/* ---------- Màn hình ---------- */
const taskList = () => `<div class="list">${TASKS.map(([k, l, auto]) => {
  const d = today(), done = k === "words" ? known() === 8 : k === "quiz" ? answered() === 5 : d.t[k];
  if (auto) return `<button class="item ${done ? "done" : ""}" id="t-${k}" data-go="${learn(k === "words" ? "tu-vung" : "luyen-doc/part-5")}">${done ? I.check : I.hash}<span><b>${l}</b><small>${lvl() ? "Mục tiêu " + lvl() + " điểm" : "Chọn mục tiêu trước"}</small></span><span class="end">${k === "words" ? known() + "/8 từ" : answered() + "/5 câu"}</span></button>`;
  return `<label class="item"><input type="checkbox" id="t-${k}" data-task="${k}" ${done ? "checked" : ""}><span><b>${l}</b><small>Học bên ngoài, tự đánh dấu</small></span></label>`;
}).join("")}</div>`;
const parts = (z) => { const m = new Map(); z.qs.forEach((q, i) => { const x = m.get(q.part) || [q.part, 0, 0]; x[2]++; if (q.ans === z.picks[i]) x[1]++; m.set(q.part, x); }); return [...m.values()]; };
const bars = (l) => `<div class="list">${l.map((x) => `<div class="item"><span><b>${x[0]}</b><div class="bar"><i style="width:${x[1] / x[2] * 100}%"></i></div></span><span class="end">${x[1]}/${x[2]} câu</span></div>`).join("")}</div>`;
let EX = null, exT;
const left = () => Math.max(0, Math.round((EX.end - Date.now()) / 1000));
const clock = () => { const s = left(); return Math.floor(s / 60) + ":" + String(s % 60).padStart(2, "0"); };
const pal = (z) => `<div class="pal" aria-label="Danh sách câu">${z.qs.map((q, i) => `<button id="e-${i}" data-act="ego" data-arg="${i}" class="${z.done ? (z.picks[i] === q.ans ? "y" : "n") : (z.picks[i] !== undefined ? "a" : "") + (z.marks[i] ? " m" : "")} ${i === z.i ? "c" : ""}" aria-label="Câu ${i + 1}${z.marks[i] ? ", đánh dấu" : ""}">${i + 1}</button>`).join("")}</div>`;
function finish(auto) { clearInterval(exT); EX.done = true; EX.auto = auto; hush(); if (EX.item && !isOwner(EX.cls)) return turnin(); else if (!EX.item) EX.qs.forEach((q, i) => track(q, EX.picks[i])); if (R.ch === EX.at) render(); else toast("Hết giờ, bài đã tự nộp."); }
function examView() {
    const z = EX;
    if (z.wait) return z.err ? empty("wrong", "Chưa nộp được bài", esc(z.err), (z.gone ? "" : btn("e-again", "turnin", "Nộp lại", "pri")) + btn("e-new", "exit", "Bỏ bài này")) : empty("clock", "Đang nộp bài", "Chờ máy chủ chấm điểm một chút.");
    const n = z.qs.length, q = z.qs[z.i];
    if (z.done) {
      const ok = z.qs.filter((q, i) => q.ans === z.picks[i]).length;
      if (z.look) return `<h2>Xem lại ${q.part || "bài làm"}</h2><p class="lead">Bấm số câu để chuyển.</p>${pal(z)}${question(q, z.picks[z.i] ?? -1, z.i, n).replace(/<button class="btn pri" id="q-next".*?<\/button>/, "")}<div class="row">${btn("e-res", "look", "Về kết quả")}</div>`;
      return `<div class="hero"><div><h2>Đúng ${ok}/${n} câu</h2><p>${z.auto ? "Hết giờ, bài đã tự nộp." : "Bạn đã nộp bài."}${z.item ? "" : " Câu sai đã vào Sổ lỗi sai."}</p></div>${btn("e-look", "look", "Xem lại từng câu")}</div>${z.qs[0].part ? `<h3>Theo từng Part</h3>${bars(parts(z))}` : ""}<div class="row">${btn("e-new", "exit", "Xong")}</div>`;
    }
    const heard = z.heard[z.i];
    return `<div class="exhead"><b>${q.part ? esc(q.part) + ", câu" : "Câu"} ${z.i + 1}/${n}</b><span id="clock" role="timer">${clock()}</span>${btn("e-sub", "submit", "Nộp bài", "pri")}</div>${pal(z)}<div class="quiz">${q.pic || ""}${q.doc ? docHTML(q) : ""}${q.say ? `<div class="player"><button class="btn pri" id="e-play" data-act="once" ${heard ? "disabled" : ""}>${I.sound}${heard ? "Đã phát" : "Nghe một lần"}</button></div>` : ""}<p class="q">${esc(q.q)}</p><div class="opts">${q.opts.map((o, k) => `<button id="o-${k}" data-act="choose" data-arg="${k}" aria-pressed="${z.picks[z.i] === k}"><b>${"ABCD"[k]}</b><span>${q.hide ? "Đáp án " + "ABCD"[k] : esc(o)}</span></button>`).join("")}</div><div class="row">${btn("e-prev", "eprev", "Câu trước")}${btn("e-mark", "emark", z.marks[z.i] ? "Bỏ đánh dấu" : "Đánh dấu xem lại")}${btn("e-next", "enext", "Câu sau")}</div></div>`;
}
function placement() {
    if (!V.quiz) return `<h2>Test thử</h2><p class="lead">Không bắt buộc. Làm xong, trang gợi ý mức nên bắt đầu. Bản đầy đủ gồm 50 câu, bản mẫu này có ${P.place.length} câu.</p><div class="list">${[["cards", "Từ vựng", "10 câu, 3 phút", "Xác định mức từ A1 đến B2"], ["sound", "Nghe", "20 câu, 12 phút", "Part 1 đến Part 4, nhớ bật loa"], ["book", "Đọc", "20 câu, 12 phút", "Part 5 đến Part 7"]].map((x) => `<div class="item">${I[x[0]]}<span><b>${x[1]}</b><small>${x[3]}</small></span><span class="end">${x[2]}</span></div>`).join("")}</div><div class="row">${btn("b-test", "placement", "Bắt đầu bản mẫu", "pri")}<button class="btn" id="b-skip" data-go="toeic/muc-tieu">Bỏ qua, tự chọn mục tiêu</button></div>`;
    const z = V.quiz, n = z.qs.length;
    if (z.i < n) return `<h2>${z.qs[z.i].part}</h2><div class="bar" style="margin:12px 0 20px"><i style="width:${z.i / n * 100}%"></i></div>${question(z.qs[z.i], z.picks[z.i], z.i, n)}`;
    const by = parts(z), ok = z.qs.filter((q, i) => q.ans === z.picks[i]).length, weak = [...by].sort((a, b) => a[1] / a[2] - b[1] / b[2])[0];
    const lv = by[0][1] < 2 ? 0 : ok / n < .5 ? 1 : ok / n < .75 ? 2 : ok / n < 1 ? 3 : 4, c = SYS[lv];
    return `<div class="hero"><div><h2>Nên bắt đầu ở mức ${c[2].toLowerCase()}</h2><p>Đúng ${ok}/${n} câu.${ok < n ? ` Phần cần luyện nhất: ${weak[0]}.` : ""}</p></div>${X.lv.includes(c[0]) ? `<button class="btn" id="b-cls" data-go="toeic/${c[0]}-${lv ? "tu-vung" : "nghe-tu"}">Vào học</button>` : btn("b-cls", "lv", "Thêm vào lớp", "", c[0])}</div><h3>Kết quả từng phần</h3>${bars(by)}<p class="note">Bản mẫu quá ngắn để ước lượng điểm. Bản đầy đủ sẽ hiện khoảng điểm Nghe và Đọc.</p><div class="row"><button class="btn pri" id="b-goal" data-go="toeic/muc-tieu">Chọn mức khác</button>${btn("z-re", "requiz", "Làm lại")}</div>`;
}
const VIEW = {
  ...Object.fromEntries([["part-1", "Part 1: tả hình", "Nhìn hình, nghe 4 câu, chọn câu đúng."], ["part-2", "Part 2: hỏi đáp", "Đề thi không in chữ, nên đáp án chỉ hiện sau khi bạn chọn."], ["part-3", "Part 3: hội thoại", "Đọc trước 3 câu hỏi rồi mới nghe."], ["part-4", "Part 4: bài nói", "Đọc trước 3 câu hỏi rồi mới nghe."], ["part-6", "Part 6: điền vào đoạn văn", "Đọc cả đoạn trước, rồi chọn từng chỗ trống."], ["part-7", "Part 7: đọc hiểu", "Nhận ra dạng đoạn văn trước, rồi mới trả lời câu hỏi."]].map(([k, t, d]) => [k, () => {
    const L = P[k.replace("-", "")];
    if (!V.quiz) V.quiz = { qs: L, i: 0, picks: [], pre: k === "part-3" || k === "part-4" };
    return `<h2>${t}</h2><p class="lead">${d}</p>` + (V.quiz.pre ? `<div class="quiz"><small>Đọc trước câu hỏi</small><ol class="pre">${L.map((q) => `<li><b>${esc(q.q)}</b><br>${q.opts.map(esc).join(" / ")}</li>`).join("")}</ol>${btn("b-ready", "ready", "Tôi đã đọc, bắt đầu nghe", "pri")}</div>` : runQuiz(btn("z-re", "requiz", "Làm lại", "pri") + back()));
  }])),
  "nghe-tu"() {
    const k = P.sets[R.sub] ? R.sub : "danh";
    if (!V.quiz) V.quiz = { qs: P.wordsOf(k), i: 0, picks: [] };
    return `<h2>Nghe từ đơn</h2><p class="lead">Bấm Nghe, rồi chọn hình đúng với từ.</p><div class="seg wide">${[["danh", "Danh từ"], ["dong", "Động từ"], ["tinh", "Tính từ"]].map((x) => `<button id="s-${x[0]}" data-go="${here()}/${x[0]}" aria-pressed="${k === x[0]}">${x[1]}</button>`).join("")}</div>${runQuiz(btn("z-re", "requiz", "Làm lại", "pri"))}`;
  },
  "vi-tri"() {
    const z = V.pos || (V.pos = { i: 0, order: shuffle(P.spots.map((_, i) => i)), ok: 0 }), n = P.spots.length;
    if (z.i >= n) return "<h2>Tìm vị trí</h2><p class=\"lead\"></p>" + result(z.ok, n, z.ok === n ? "Bạn tìm đúng hết ngay lần đầu." : "Nghe lại các giới từ rồi thử lần nữa nhé.", btn("v-re", "respot", "Chơi lại", "pri"));
    const t = z.order[z.i], s = P.spots[t], d = z.pick !== undefined;
    return `<h2>Tìm vị trí</h2><p class="lead">Con mèo đang trốn. Nghe câu mô tả rồi bấm vào đúng chỗ trong hình.</p><div class="quiz"><small>Câu ${z.i + 1}/${n}</small><div style="margin-top:8px">${player()}</div><div class="scene">${P.room}${P.spots.map((p, i) => `<button class="spot ${d && i === t ? "y" : d && i === z.pick ? "n" : ""}" id="p-${i}" data-act="spot" data-arg="${i}" ${d ? "disabled" : ""} aria-label="Vị trí ${i + 1}" style="left:${p[1] / 6.8}%;top:${p[2] / 3.5}%">${d && i === t ? P.cat : ""}</button>`).join("")}</div>${d ? `<div class="exp" role="status"><b>${z.pick === t ? "Đúng." : "Chưa đúng."}</b> The cat is <b>${s[0]}</b>: con mèo ở ${s[3]}.</div><div class="row">${btn("v-next", "nextspot", z.i === n - 1 ? "Xem kết quả" : "Câu tiếp", "pri")}</div>` : ""}</div>`;
  },
  "ngu-phap"() {
    const g = P.grammar;
    if (R.sub !== "1") return `<h2>Ngữ pháp nền tảng</h2><p class="lead">Học theo thứ tự. Đúng từ 7/10 câu là xong một bài.</p><div class="list">${g.list.map((x, i) => `<button class="item" id="gp-${i}" ${i ? "disabled" : `data-go="${here()}/1"`}>${i ? I.lock : I.book}<span><b>Bài ${i + 1}. ${x}</b><small>${i ? "Đang soạn" : "Bản mẫu, 4 câu luyện"}</small></span></button>`).join("")}</div>`;
    if (V.quiz) return `<h2>Luyện tập bài 1</h2><p class="lead">${g.list[0]}</p>${runQuiz(btn("z-re", "requiz", "Xem lại bài học", "pri"))}`;
    return `<h2>${g.list[0]}</h2><p class="lead">Biết loại từ thì đoán được chỗ trống cần gì, kể cả khi chưa hiểu cả câu.</p><div class="wrapt"><table><thead><tr><th>Loại từ</th><th>Đứng ở đâu</th><th>Ví dụ</th></tr></thead><tbody>${g.rows.map((x) => `<tr>${x.map((y) => `<td>${y}</td>`).join("")}</tr>`).join("")}</tbody></table></div><h3>Ví dụ</h3><div class="list">${g.ex.map((x, i) => `<div class="item"><span><b>${esc(x[0])}</b><small>${esc(x[1])}</small></span><button class="ic" id="gs-${i}" data-act="say" data-arg="${esc(x[0])}" aria-label="Nghe câu ${i + 1}">${I.sound}</button></div>`).join("")}</div><div class="row">${btn("b-prac", "practice", "Làm bài luyện", "pri")}<button class="btn" id="b-list" data-go="${here()}">Danh sách bài</button></div>`;
  },
  /* --- Trang lớp của bạn --- */
  lop() {
    const l = myClasses(), t = teacher(), n = esc(S.user.name.trim().split(" ").pop());
    const tiles = (!t && X.toeic ? `<button class="tile" id="c-toeic" data-go="toeic"><b>TOEIC</b><span>Lớp của hệ thống. ${X.lv.length ? "Đang học " + SYS.filter((s) => X.lv.includes(s[0])).map((s) => s[2].toLowerCase()).join(", ") + "." : "Chưa chọn mục tiêu."}</span><em>Vào học</em></button>` : "") + l.map((c) => `<button class="tile" id="c-${c.id}" data-go="${c.id}"><b>${esc(c.name)}</b><span>${c.self ? "Lớp tự học" : isOwner(c) ? c.members.length + " học viên" : "Giáo viên " + esc(c.ownerName)} · ${items(c).length} mục</span><em>${isOwner(c) && !c.self ? "Mã " + esc(c.code) : "Vào lớp"}</em></button>`).join("");
    if (t) return `<h2>Chào ${n}</h2><p class="lead">Tạo lớp, dựng chủ đề và mục, rồi gửi mã cho học viên.</p>` + (l.length ? `<div class="tiles">${tiles}</div><div class="row">${btn("b-new", "newclass", "Tạo lớp mới", "pri")}</div>` : empty("book", "Bạn chưa có lớp nào", "Lớp đầu tiên chỉ cần một cái tên. Nội dung thêm sau cũng được.", btn("b-new", "newclass", "Tạo lớp", "pri")));
    return `<h2>Chào ${n}</h2><p class="lead">${tiles ? "Rê chuột vào mép trái để đổi lớp nhanh." : "Bạn chưa vào lớp nào. Tham gia lớp TOEIC để bắt đầu."}</p>` + (X.toeic ? "" : `<div class="hero" style="margin-bottom:16px"><div><h2>Lớp TOEIC</h2><p>Test thử, chọn mục tiêu từ mất gốc đến 900 điểm, rồi học theo từng Part.</p></div>${btn("b-toeic", "jointoeic", "Tham gia lớp")}</div>`) + (tiles ? `<div class="tiles">${tiles}</div>` : "") +
      `<div class="two" style="margin-top:28px"><div class="panel"><h3>Vào lớp của giáo viên</h3><form id="jf" class="form" style="gap:8px"><div class="join"><input id="jcode" maxlength="6" placeholder="Mã 6 ký tự" aria-label="Mã lớp" autocomplete="off"><button class="btn pri" id="jok">Vào lớp</button></div><p class="err" id="jerr" role="alert"></p><small class="note" style="margin:0">Giáo viên xem mã ở mục Học viên trong lớp.</small></form></div><div class="panel"><h3>Tự học bằng tài liệu của bạn</h3><p class="note" style="margin-top:12px;font-size:15px">Tạo chủ đề, thẻ lật và test nhanh cho riêng mình.</p><div class="row">${btn("b-self", "newclass", "Tạo lớp tự học", "", "self")}</div></div></div>`;
  },
  "ho-so"() {
    const u = S.user;
    return `<h2>Hồ sơ</h2><p class="lead">Tài khoản ${ROLE[u.role].toLowerCase()}</p><div class="list"><div class="item"><span class="av">${initial(u.name)}</span><span><b>${esc(u.name)}</b><small>${esc(u.email)}</small></span></div><div class="item">${dark() ? I.moon : I.sun}<span><b>Giao diện</b><small>Đang dùng nền ${dark() ? "tối" : "sáng"}</small></span>${btn("p-th", "theme", dark() ? "Chuyển sang sáng" : "Chuyển sang tối")}</div><div class="item">${I.lock}<span><b>Mật khẩu</b><small>Đổi xong, các máy khác phải đăng nhập lại</small></span>${btn("b-pass", "pass", "Đổi mật khẩu")}</div><div class="item">${I.out}<span><b>Đăng xuất</b><small>${admin() ? "Thoát khỏi máy này" : "Tiến độ học vẫn được giữ trên tài khoản"}</small></span>${btn("b-out", "logout", "Đăng xuất")}</div></div>${admin() ? "" : `<div class="row"><button class="btn" id="p-back" data-go="home">Về lớp của bạn</button></div>`}`;
  },
  /* --- Quản trị --- */
  "tong-quan": () => adView("stats", "Tổng quan", (d) => `<h2>Tổng quan</h2><p class="lead">${d.fresh ? d.fresh + " tài khoản mới trong 7 ngày qua." : "7 ngày qua chưa có tài khoản mới."}</p><div class="stats">${[["Học viên", d.students], ["Giáo viên", d.teachers], ["Lớp của giáo viên", d.classes], ["Lượt nộp bài", d.done], ["Lớp tự học", d.solo], ["Tài khoản bị khóa", d.locked]].map((x) => `<div><span>${x[0]}</span><strong>${x[1].toLocaleString("vi-VN")}</strong></div>`).join("")}</div><h3>Đăng ký gần đây</h3>${d.latest.length ? `<div class="list">${d.latest.map(adUser).join("")}</div>` : empty("user", "Chưa có tài khoản nào", "Khi có người đăng ký, tên hiện ở đây.")}`),
  "nguoi-dung"() {
    if (R.sub) return adView("users/" + encodeURIComponent(R.sub), "Người dùng", ({ user: u, classes: l }) => {
      const ad = u.role === "admin", to = u.role === "teacher" ? "student" : "teacher";
      return `<h2>${esc(u.name)}</h2><p class="lead">${esc(u.email)}<br>${ROLE[u.role]}, đăng ký ngày ${day(u.at)}${u.locked ? ", đang bị khóa" : ""}</p>` + (V.pw ? `<div class="panel" role="status" style="margin-bottom:16px"><h3>Mật khẩu tạm</h3><p class="note" style="margin:6px 0 12px;font-size:15px">Chỉ hiện một lần. Gửi cho ${esc(u.name)} và nhắc đổi lại trong Hồ sơ.</p><div class="row" style="margin:0;justify-content:space-between"><span class="pw">${esc(V.pw)}</span>${btn("b-cpw", "adcopy", "Chép mật khẩu", "pri")}</div></div>` : "") +
        (ad ? `<p class="note" style="font-size:15px">Tài khoản quản trị chỉ sửa được bằng lệnh trên máy chủ.</p>` : `<div class="list"><div class="item">${I.user}<span><b>Vai trò</b><small>Đang là ${ROLE[u.role].toLowerCase()}</small></span>${btn("ad-role", "adrole", "Đổi thành " + ROLE[to].toLowerCase(), "", to)}</div><div class="item">${I.mark}<span><b>Mật khẩu</b><small>Tạo mật khẩu tạm khi người dùng quên</small></span>${btn("ad-pw", "adpw", "Đặt lại mật khẩu")}</div><div class="item">${I.lock}<span><b>${u.locked ? "Đang bị khóa" : "Đang hoạt động"}</b><small>${u.locked ? "Người này không đăng nhập được" : "Khóa thì người này bị đăng xuất ngay"}</small></span>${btn("ad-lock", "adlock", u.locked ? "Mở khóa" : "Khóa tài khoản", u.locked ? "pri" : "")}</div></div>`) +
        `<h3>${u.role === "teacher" ? "Lớp đang có" : "Lớp đang học"}</h3>` + (l.length ? `<div class="list">${l.map((c) => `<button class="item" id="uc-${c.id}" data-go="home/cac-lop/${c.id}">${I.book}<span><b>${esc(c.name)}</b><small>${c.own ? "Chủ lớp" : "Học viên trong lớp"}</small></span></button>`).join("")}</div>` : `<p class="note" style="font-size:15px">Chưa có lớp nào.</p>`) + `<div class="row"><button class="btn" id="b-adb" data-go="home/nguoi-dung">Về danh sách</button></div>`;
    });
    const f = AF.users;
    return `<h2>Người dùng</h2><p class="lead">Bấm vào một người để đổi vai trò, đặt lại mật khẩu hoặc khóa.</p>${adSearch("users", "Tên hoặc email")}<div class="seg wide" role="group" aria-label="Lọc theo loại" style="margin-bottom:16px">${[["", "Tất cả"], ["student", "Học viên"], ["teacher", "Giáo viên"], ["locked", "Bị khóa"]].map((x) => `<button id="af-${x[0] || "all"}" data-act="adfilter" data-arg="${x[0]}" aria-pressed="${f.role === x[0]}">${x[1]}</button>`).join("")}</div>` +
      adView("users?" + new URLSearchParams(f), "", (d) => (d.list.length ? `<div class="list">${d.list.map(adUser).join("")}</div>${adPages("users", d, "người")}` : empty("user", "Không có ai khớp", "Thử tên khác hoặc chọn Tất cả.")));
  },
  "cac-lop"() {
    if (R.sub) return adView("classes/" + encodeURIComponent(R.sub), "Lớp học", ({ class: c }) => `<h2>${esc(c.name)}</h2><p class="lead">Giáo viên ${esc(c.ownerName)}, mã ${esc(c.code)}, tạo ngày ${day(c.at)}<br>${c.members} học viên, ${c.scores} lượt nộp bài</p>` +
      (c.posts.length ? `<h3>Thông báo</h3>${c.posts.map((p) => `<div class="msg"><span class="av">${initial(p.by)}</span><div><b>${esc(p.by)}</b><time>${esc(at(p.at))}</time><p>${esc(p.text)}</p></div></div>`).join("")}` : "") +
      `<h3>Nội dung</h3>${c.topics.map((t) => `<div class="panel"><h3>${esc(t.name)}</h3>${t.items.map((x) => `<details class="exp"><summary>${esc(x.name)} (${KIND[x.kind][0].toLowerCase()})</summary>${x.text ? `<div class="doc">${esc(x.text)}</div>` : x.cards && x.cards.length ? x.cards.map((k) => `<p><b>${esc(k[0])}</b>: ${esc(k[1])}</p>`).join("") : x.qs && x.qs.length ? x.qs.map((q, i) => `<p><b>${i + 1}. ${esc(q.q)}</b><br>${q.opts.map((o, n) => esc("ABCD"[n] + ". " + o) + (n === q.ans ? " (đúng)" : "")).join("<br>")}${q.ex ? "<br>Giải thích: " + esc(q.ex) : ""}</p>`).join("") : "<p>Chưa có nội dung.</p>"}</details>`).join("") || '<p class="note">Chưa có mục nào.</p>'}</div>`).join("") || '<p class="note" style="font-size:15px">Lớp chưa có chủ đề nào.</p>'}<div class="row"><button class="btn" id="b-adb" data-go="home/cac-lop">Về danh sách</button><button class="btn" id="b-ado" data-go="home/nguoi-dung/${c.owner}">Xem giáo viên</button>${btn("ad-del", "addel", "Xóa lớp", "bad")}</div>`);
    return `<h2>Lớp học</h2><p class="lead">Lớp do giáo viên tạo. Lớp tự học là của riêng học viên nên không hiện ở đây.</p>${adSearch("classes", "Tên lớp, giáo viên hoặc mã")}` +
      adView("classes?" + new URLSearchParams(AF.classes), "", (d) => (d.list.length ? `<div class="list">${d.list.map((c) => `<button class="item" id="cl-${c.id}" data-go="home/cac-lop/${c.id}">${I.book}<span><b>${esc(c.name)}</b><small>Giáo viên ${esc(c.ownerName)} · ${c.members} học viên · ${c.scores} lượt nộp</small></span><span class="end">${esc(c.code)}</span></button>`).join("")}</div>${adPages("classes", d, "lớp")}` : empty("book", AF.classes.q ? "Không có lớp nào khớp" : "Chưa có lớp nào", AF.classes.q ? "Thử tên hoặc mã khác." : "Khi giáo viên tạo lớp, lớp hiện ở đây.")));
  },
  /* --- Lớp TOEIC --- */
  chao() {
    const m = (t, b) => `<div class="msg"><span class="av">T</span><div><b>TOEIC</b><p>${t}</p>${b ? `<div class="row" style="margin-top:8px">${b}</div>` : ""}</div></div>`;
    return `<h2>Chào mừng bạn vào lớp TOEIC</h2><p class="lead">Đọc nhanh rồi bắt đầu học.</p>` + m("Muốn biết mình đang ở mức nào thì làm test thử. Không bắt buộc.", `<button class="btn ${X.lv.length ? "" : "pri"}" id="b-t" data-go="toeic/test">Làm test thử</button>`) + m("Đã biết mình cần bao nhiêu điểm thì chọn thẳng mục tiêu. Các mục học của mức đó sẽ hiện ở thanh bên trái.", `<button class="btn" id="b-m" data-go="toeic/muc-tieu">Chọn mục tiêu</button>`) + (X.lv.length ? m(`Bạn đang học ${SYS.filter((s) => X.lv.includes(s[0])).map((s) => s[2].toLowerCase()).join(", ")}.`, `<button class="btn pri" id="b-l" data-go="toeic/${lvl() ? lvl() + "-tu-vung" : "mat-goc-nghe-tu"}">Học tiếp</button>`) : "");
  },
  "muc-tieu"() {
    return `<h2>Bạn muốn đạt bao nhiêu điểm?</h2><p class="lead">Chọn mức nào, các mục học của mức đó hiện ở thanh bên trái. Chọn nhiều mức cũng được.</p><div class="list">${SYS.map((s) => { const on = X.lv.includes(s[0]); return `<div class="item ${on ? "done" : ""}">${on ? I.check : I.target}<span><b>${s[2]}</b><small>${s[3]}</small></span>${on ? `<button class="btn pri" id="lg-${s[0]}" data-go="toeic/${s[0]}-${s[0] === "mat-goc" ? "nghe-tu" : "tu-vung"}">Vào học</button>` : ""}${btn("lv-" + s[0], "lv", on ? "Bỏ chọn" : "Chọn", on ? "" : "pri", s[0])}</div>`; }).join("")}</div><p class="note">Bản mẫu: các mức điểm đang dùng chung một bộ từ và câu hỏi.</p>`;
  },
  "luyen-nghe": () => hub("Luyện nghe", "Bắt đầu từ Part 1 nếu bạn mới học.", [["part-1", "Part 1: tả hình", "Nhìn hình, chọn câu mô tả đúng"], ["part-2", "Part 2: hỏi đáp", "Nghe câu hỏi, chọn câu trả lời"], ["part-3", "Part 3: hội thoại", "Hai người nói chuyện, 3 câu hỏi"], ["part-4", "Part 4: bài nói", "Thông báo, tin nhắn, 3 câu hỏi"]], "sound"),
  "luyen-doc": () => hub("Luyện đọc", "Mỗi ngày 5 câu Part 5, thêm một đoạn Part 6 hoặc Part 7.", [["part-5", "Part 5: điền từ", answered() === 5 ? "Hôm nay đã xong 5 câu" : `Hôm nay còn ${5 - answered()} câu`], ["part-6", "Part 6: điền đoạn văn", "4 chỗ trống trong một đoạn"], ["part-7", "Part 7: đọc hiểu", "Nhận dạng đoạn rồi trả lời"]], "book"),
  "lo-trinh"() {
    const p = X.plan || { date: "", min: 30 }, days = p.date ? Math.ceil((new Date(p.date + "T00:00") - new Date(TK + "T00:00")) / 864e5) : 0;
    const st = new Date(now); st.setDate(st.getDate() - ((now.getDay() + 6) % 7) - 21);
    let cal = ["T2", "T3", "T4", "T5", "T6", "T7", "CN"].map((x) => `<span class="w">${x}</span>`).join("");
    for (let n = 0; n < 28; n++) { const d = new Date(st); d.setDate(st.getDate() + n); const k = key(d), s = status(k); cal += `<span class="${s === 2 ? "h" : s ? "p" : ""} ${k === TK ? "t" : ""}" title="${k}">${d > now ? "" : d.getDate()}</span>`; }
    return `<h2>${days > 0 ? `Còn ${days} ngày đến ngày thi` : "Lộ trình của bạn"}</h2><p class="lead">${days > 0 ? `Mỗi ngày ${p.min} phút, tổng khoảng ${Math.round(days * p.min / 60)} giờ học.` : "Đặt ngày thi để biết còn bao nhiêu thời gian."}</p><h3>Việc hôm nay, xong ${percent()}%</h3>${taskList()}<div class="two" style="margin-top:28px"><div class="panel"><h3>Chuỗi ngày học</h3><div class="streak" style="margin:12px 0"><strong>${streak()}</strong><span>ngày liên tiếp</span></div><div class="cal">${cal}</div><p class="note">Xanh đậm: học đủ. Xanh nhạt: học một phần.</p></div><div class="panel"><h3>Kế hoạch</h3><form id="plan" class="form"><div class="f"><label for="pd">Ngày thi dự kiến</label><input type="date" id="pd" name="date" min="${TK}" value="${esc(p.date)}"></div><fieldset class="f"><legend>Thời gian học mỗi ngày</legend><div class="pick">${[15, 30, 45, 60].map((g) => `<label><input type="radio" name="min" id="pm-${g}" value="${g}" ${+p.min === g ? "checked" : ""}>${g} phút</label>`).join("")}</div></fieldset><div><button class="btn pri" id="pok">Lưu kế hoạch</button></div></form></div></div>`;
  },
  "so-loi"() {
    if (V.quiz) return `<h2>Làm lại câu sai</h2><p class="lead">Đúng 2 lần thì câu tự rời khỏi sổ.</p>${runQuiz(btn("z-re", "requiz", "Về sổ lỗi sai", "pri"))}`;
    return `<h2>${X.err.length ? X.err.length + " câu cần làm lại" : "Sổ lỗi sai"}</h2><p class="lead">Câu bạn làm sai trong lớp TOEIC tự vào đây. Làm đúng 2 lần thì câu rời khỏi sổ.</p>` + (X.err.length ? `<div class="row" style="margin:0 0 16px">${btn("b-redo", "redo", `Làm lại ${Math.min(10, X.err.length)} câu`, "pri")}</div><div class="list">${X.err.map((e) => `<div class="item">${e.q.say ? I.sound : I.book}<span><b>${esc(e.q.q)}</b><small>${esc(e.part)}. Đáp án đúng: ${esc(e.q.word || e.q.opts[e.q.ans])}</small></span><span class="end">${e.ok ? "Đã đúng 1 lần" : `Sai ${e.n} lần`}</span></div>`).join("")}</div>` : empty("check", "Chưa có câu sai", "Làm bài nghe, đọc hoặc thi thử. Câu nào sai sẽ tự lưu vào đây."));
  },
  /* --- Lớp của giáo viên và lớp tự học --- */
  trong: () => `<h2>Dựng khung bài học trước</h2><p class="lead">Nội dung thêm sau, từng mục một.</p><ol class="pre"><li><b>Tạo chủ đề</b><br>Ví dụ: Buổi 1, Từ vựng, Ôn tập.</li><li><b>Thêm mục vào chủ đề</b><br>Mỗi mục chọn một chức năng: bài giảng, thẻ lật, câu hỏi, test nhanh hoặc tài liệu.</li><li><b>Đưa nội dung vào mục</b><br>Soạn trực tiếp hoặc dán từ tài liệu của bạn.</li></ol><div class="row">${btn("b-ft", "newtopic", "Tạo chủ đề đầu tiên", "pri")}</div>`,
  "thong-bao"() {
    const c = R.s.cls, own = isOwner(c);
    return (own && !c.topics.length ? VIEW.trong() + "<h3>Thông báo cho lớp</h3>" : `<h2>Thông báo</h2><p class="lead">${esc(c.name)}${c.goal ? `, mục tiêu ${esc(c.goal)} điểm` : ""}</p>`) + (c.posts.map((p) => `<div class="msg"><span class="av">${initial(p.by)}</span><div><b>${esc(p.by)}</b><time>${esc(p.at)}</time><p>${esc(p.text)}</p></div></div>`).join("") || empty("bell", "Chưa có thông báo", own ? "Viết lời chào đầu tiên cho lớp ở ô bên dưới." : "Giáo viên đăng gì sẽ hiện ở đây.")) + (own ? `<form class="say" id="say"><input id="post" maxlength="1000" placeholder="Nhắn cho cả lớp" aria-label="Nhắn cho cả lớp" autocomplete="off"><button class="btn pri" id="b-post">Đăng</button></form>` : "");
  },
  "bai-giao"() {
    const c = R.s.cls, own = isOwner(c), add = own && items(c).some(full) ? btn("b-as", "assign", "Giao bài", "pri") : "";
    const l = c.tasks.map((t) => [t, items(c).find((x) => x.id === t.item)]).filter((x) => x[1]);
    return `<h2>Bài được giao</h2><p class="lead">${own ? "Chọn một mục trong lớp, đặt hạn nộp." : "Làm trước hạn nộp. Điểm được gửi cho giáo viên."}</p>` + (l.length ? `<div class="list">${l.map(([t, x]) => { const mine = c.scores.find((s) => s.uid === uid() && s.item === x.id), n = new Set(c.scores.filter((s) => s.item === x.id).map((s) => s.uid)).size, graded = x.kind === "test" || x.kind === "cau-hoi"; return `<div class="item ${mine ? "done" : ""}">${mine ? I.check : I[KIND[x.kind][1]]}<span><b>${esc(x.name)}</b><small>${KIND[x.kind][0]} · ${t.due ? "Hạn " + t.due.split("-").reverse().join("/") + (t.due < TK ? " (đã qua)" : "") : "Không có hạn nộp"}${mine ? ` · Đúng ${mine.ok}/${mine.n}` : ""}${own && graded ? ` · ${n}/${c.members.length} đã nộp` : ""}</small></span>${own ? btn("ax-" + t.id, "unassign", "Gỡ", "", t.id) : `<button class="btn ${mine ? "" : "pri"}" id="ad-${t.id}" data-go="${R.sp}/${x.id}">${mine ? "Làm lại" : "Mở bài"}</button>`}</div>`; }).join("")}</div><div class="row">${add}</div>` : empty("check", "Chưa có bài nào", own ? (add ? "Giao bài đầu tiên cho lớp." : "Thêm nội dung vào ít nhất một mục trước, rồi giao cho lớp.") : "Giáo viên giao bài thì sẽ hiện ở đây.", add));
  },
  "bai-giang": () => textView("Viết nội dung một buổi học. Xuống dòng để tách đoạn."),
  "tai-lieu": () => textView("Dán bài đọc, email hoặc đoạn hội thoại. Tải tệp PDF, Word sẽ có sau."),
  "the-lat"() {
    const x = R.item, own = isOwner(R.s.cls), l = x.cards || [];
    if (own && (V.edit || !l.length)) return `${itemHead(x)}<form id="ed" class="form"><div class="f"><label for="ed-c">Mỗi dòng một cặp: từ - nghĩa</label><textarea id="ed-c" name="cards" style="min-height:260px" placeholder="invoice - hóa đơn&#10;budget - ngân sách">${esc(l.map((c) => c[0] + " - " + c[1]).join("\n"))}</textarea></div><p class="err" id="ederr" role="alert"></p><div class="row" style="margin:0"><button class="btn pri" id="edok">Lưu thẻ</button>${l.length ? btn("edx", "edit", "Hủy") : ""}</div></form>`;
    if (!l.length) return itemHead(x) + soon();
    return `${itemHead(x, l.length + " thẻ")}${flash(l, "")}${own ? `<div class="row">${btn("b-edit", "edit", "Sửa thẻ")}${meanings(l) >= 4 ? btn("b-totest", "totest", "Tạo test nhanh từ thẻ") : ""}${delBtn}</div>` : ""}`;
  },
  "cau-hoi"() {
    const x = R.item, own = isOwner(R.s.cls), l = x.qs || [];
    if (V.quiz) return `${itemHead(x)}${runQuiz(btn("z-re", "requiz", "Xong", "pri"))}`;
    if (own) return itemHead(x, l.length + " câu") + builder(x) + `<div class="row">${l.length ? btn("b-try", "practise", "Làm thử") : ""}${delBtn}</div>`;
    return itemHead(x, l.length + " câu") + (l.length ? empty("ask", "Sẵn sàng luyện tập", "Chọn đáp án xong có giải thích ngay.", btn("b-try", "practise", "Bắt đầu", "pri")) : soon());
  },
  test() {
    if (R.sp === "toeic") return placement();
    const x = R.item, own = isOwner(R.s.cls), l = x.qs || [], min = x.min || 10;
    if (EX && EX.at === R.ch) return examView();
    const mine = R.s.cls.scores.filter((s) => s.uid === uid() && s.item === x.id);
    if (own) return itemHead(x, `${l.length} câu, ${min} phút`) + `<form id="tmin" class="join" style="margin-bottom:16px;align-items:center"><label for="tm">Thời gian làm bài (phút)</label><input id="tm" name="min" type="number" min="1" max="180" value="${min}" style="flex:0 1 110px"><button class="btn" id="tmok">Lưu</button></form>` + builder(x) + `<div class="row">${l.length ? btn("b-exam", "startitem", R.s.cls.self ? "Vào làm bài" : "Làm thử", R.s.cls.self ? "pri" : "") : ""}${delBtn}</div>`;
    return itemHead(x, `${l.length} câu, ${min} phút`) + (l.length ? empty("clock", mine.length ? `Lần gần nhất: đúng ${mine[0].ok}/${mine[0].n}` : "Test nhanh", "Hết giờ bài tự nộp. Nộp xong mới xem được đáp án.", btn("b-exam", "startitem", mine.length ? "Làm lại" : "Vào làm bài", "pri")) : soon());
  },
  diem() { const l = R.s.cls.scores.filter((x) => x.uid === uid()); return `<h2>Điểm của bạn</h2><p class="lead">Mỗi lần làm xong là một dòng, mới nhất ở trên.</p>` + (l.length ? scoreTable(l) : empty("chart", "Chưa có điểm", "Làm xong một bài câu hỏi hoặc test nhanh thì điểm hiện ở đây.")); },
  "bang-diem"() { const l = R.s.cls.scores.filter((x) => x.uid !== R.s.cls.owner); return `<h2>Bảng điểm</h2><p class="lead">Mỗi lần học viên làm xong là một dòng, mới nhất ở trên.</p>` + (l.length ? scoreTable(l, true) : empty("chart", "Chưa có kết quả", "Khi học viên làm câu hỏi hoặc test nhanh, điểm hiện ở đây.")); },
  "hoc-vien"() { const c = R.s.cls; return `<h2>${c.members.length} học viên</h2><p class="lead">Gửi mã lớp để học viên tự vào.</p><div class="panel" style="margin-bottom:16px"><div class="row" style="margin:0;justify-content:space-between"><span class="code">${esc(c.code)}</span>${btn("b-copy", "copy", "Chép mã", "pri")}</div></div>` + (c.members.length ? `<div class="list">${c.members.map((m) => `<div class="item"><span class="av" style="flex:none">${initial(m.name)}</span><span style="flex:1"><b>${esc(m.name)}</b><small>Đã làm ${new Set(c.scores.filter((s) => s.uid === m.id).map((s) => s.item)).size} bài</small></span>${btn("mx-" + m.id, "kick", "Xóa khỏi lớp", "", m.id)}</div>`).join("")}</div>` : empty("user", "Chưa có ai", "Học viên đăng nhập rồi nhập mã này ở trang Lớp của bạn.")); },
  "cai-dat"() { const c = R.s.cls; return `<h2>Cài đặt lớp</h2><p class="lead">${c.self ? "Lớp tự học chỉ mình bạn thấy." : "Mã lớp " + esc(c.code)}</p><div class="panel"><form id="cset" class="form" style="margin:0"><div class="f"><label for="cn">Tên lớp</label><input id="cn" name="name" maxlength="80" value="${esc(c.name)}"></div><div class="f"><label for="cg">Mục tiêu điểm (không bắt buộc)</label><input id="cg" name="goal" type="number" min="10" max="990" value="${esc(c.goal || "")}"></div><div><button class="btn pri" id="cok">Lưu thay đổi</button></div></form></div>${c.topics.length ? `<div class="panel"><h3>Chủ đề</h3><div class="list" style="margin-top:12px">${c.topics.map((t) => `<div class="item" style="background:var(--main)"><span><b>${esc(t.name)}</b><small>${t.items.length} mục</small></span>${btn("tx-" + t.id, "deltopic", "Xóa", "", t.id)}</div>`).join("")}</div></div>` : ""}<div class="panel"><h3>Xóa lớp</h3><p class="note" style="margin:6px 0 0;font-size:15px">Xóa cả bài và điểm trong lớp, không lấy lại được.</p><div class="row">${btn("b-dc", "delclass", "Xóa lớp này")}</div></div>`; },
  thi() {
    if (EX && EX.at === R.ch) return examView();
    return `<h2>Thi thử</h2><p class="lead">Phần nghe chỉ phát một lần. Đáp án hiện sau khi nộp bài.</p><div class="list"><div class="item">${I.check}<span><b>Đề mẫu</b><small>${P.exam.length} câu, đủ kiểu Part 1, 2, 3, 5, 6, 7</small></span><span class="end">8 phút</span>${btn("b-exam", "exam", "Vào thi", "pri")}</div><div class="item">${I.lock}<span><b>Đề mini</b><small>100 câu, đang soạn</small></span><span class="end">60 phút</span></div><div class="item">${I.lock}<span><b>Đề đầy đủ</b><small>200 câu, đang soạn</small></span><span class="end">120 phút</span></div></div>`;
  },
  dich() {
    const r = V.tr;
    return `<h2>Dịch nhanh</h2><p class="lead">Bản mẫu mới tra được ${W.length} từ trong kho. Dịch cả câu sẽ nối dịch vụ dịch sau.</p><form id="tr" class="form"><div class="f"><label for="tx">Từ hoặc câu tiếng Anh, tiếng Việt</label><textarea id="tx" maxlength="500" style="min-height:110px" placeholder="Ví dụ: invoice, ngân sách">${esc(V.tx || "")}</textarea><small>Tối đa 500 ký tự</small></div><div><button class="btn pri" id="tok">Dịch</button></div></form>` + (r ? `<h3>Kết quả</h3>` + (r.length ? `<div class="list">${r.map((i) => `<div class="item"><span><b>${esc(W[i][0])}</b><small>${esc(W[i][1])} ${esc(W[i][2])}<br>${esc(W[i][3])}</small></span><button class="ic" id="ts-${i}" data-act="say" data-arg="${esc(W[i][0])}" aria-label="Nghe ${esc(W[i][0])}">${I.sound}</button>${btn("tk-" + i, "keep", "Lưu ôn", "", i)}</div>`).join("")}</div>` : empty("book", "Chưa có trong kho từ", "Thử một từ khác, ví dụ deadline hoặc hợp đồng.")) : "") + (X.tr.length ? `<h3>Đã tra gần đây</h3><div class="row">${X.tr.slice(0, 10).map((t, i) => btn("th-" + i, "again", esc(t), "", t)).join("")}</div>` : "");
  },
  "so-tu"() {
    const l = [...new Set(Object.values(S.days).flatMap((d) => Object.entries(d.w || {}).filter((e) => e[1] === "r").map((e) => +e[0])))].filter((i) => W[i]);
    return `<h2>Từ cần ôn</h2><p class="lead">Từ bạn từng bấm “Ôn lại” khi lật thẻ.</p>` + (l.length ? `<div class="list">${l.map((i) => `<div class="item"><span><b>${esc(W[i][0])}</b><small>${esc(W[i][2])}</small></span><button class="ic" id="say-${i}" data-act="say" data-arg="${esc(W[i][0])}" aria-label="Nghe ${esc(W[i][0])}">${I.sound}</button></div>`).join("")}</div>` : empty("cards", "Chưa có từ nào", "Khi học thẻ, bấm “Ôn lại” ở từ chưa nhớ để lưu vào đây.", `<button class="btn pri" id="b-goto" data-go="${learn("tu-vung")}">Học từ hôm nay</button>`));
  },
  "tu-vung"() {
    const d = today(), l = words.map((i) => [W[i][0], W[i][2], W[i][1], W[i][3]]);
    return `<h2>Từ vựng hôm nay</h2><p class="lead">Đã nhớ ${known()}/8 từ. Nhớ đủ 8 từ là xong phần này.</p>${flash(l, btn("b-again", "mark", "Ôn lại", "", "r") + btn("b-know", "mark", "Nhớ rồi", "pri", "k"))}<div class="dots" aria-hidden="true">${words.map((w, n) => `<i class="${d.w[w] || ""} ${n === (V.ci || 0) ? "c" : ""}"></i>`).join("")}</div><div class="row"><button class="btn" id="b-wt" data-go="${here()}/tu-test">Kiểm tra 8 từ này</button></div>`;
  },
  "tu-test"() {
    if (!V.quiz) V.quiz = { qs: makeQuiz(words.map((i) => [W[i][0], W[i][2], "", W[i][3]]), 8), i: 0, picks: [] };
    return `<h2>Kiểm tra từ</h2><p class="lead">Chọn nghĩa đúng của 8 từ hôm nay.</p>${runQuiz(btn("z-re", "requiz", "Làm lại", "pri") + back())}`;
  },
  "part-5"() {
    const d = today(); if (V.qi === undefined) { const f = qs.findIndex((i) => !(i in d.a)); V.qi = f < 0 ? 5 : f; }
    const h = `<h2>Part 5 hôm nay</h2><p class="lead">Điền từ vào câu. Chọn xong có giải thích ngay.</p>`;
    if (V.qi >= 5) { const ok = qs.filter((i) => d.a[i] === Q[i][2]).length; return h + result(ok, 5, ok === 5 ? "Đúng hết. Rất tốt!" : "Xem lại câu sai để nhớ lâu hơn.", btn("p-re", "review", "Xem lại từ câu 1") + (S.user ? back() : btn("p-up", "register", "Đăng ký để học tiếp", "pri"))); }
    const q = Q[qs[V.qi]]; return h + question({ q: q[0], opts: q[1], ans: q[2], ex: q[3] }, d.a[qs[V.qi]], V.qi, 5, true);
  },
};
/* ---------- Quản trị: tải dữ liệu theo từng màn ---------- */
const AF = { users: { q: "", role: "", page: 1 }, classes: { q: "", page: 1 } };
const day = (t) => (t ? new Date(t).toLocaleDateString("vi-VN") : "chưa rõ");
const adUser = (u) => `<button class="item" id="u-${u.id}" data-go="home/nguoi-dung/${u.id}"><span class="av" style="flex:none">${initial(u.name)}</span><span style="flex:1"><b>${esc(u.name)}</b><small>${esc(u.email)}</small></span><span class="end">${u.locked ? "Bị khóa" : ROLE[u.role]}</span></button>`;
const adSearch = (k, ph) => `<form class="join" id="adq" data-k="${k}" style="margin-bottom:12px"><input id="aq" name="q" type="search" maxlength="100" value="${esc(AF[k].q)}" placeholder="${ph}" aria-label="${ph}"><button class="btn pri" id="aqok">Tìm</button></form>`;
const adPages = (k, d, w) => `<div class="row" style="justify-content:space-between"><span class="note" style="margin:0">${d.total} ${w}${d.pages > 1 ? `, trang ${d.page}/${d.pages}` : ""}</span>${d.pages > 1 ? `<div class="row" style="margin:0"><button class="btn" id="pg-p" data-act="adpage" data-arg="${d.page - 1}" ${d.page < 2 ? "disabled" : ""}>Trước</button><button class="btn" id="pg-n" data-act="adpage" data-arg="${d.page + 1}" ${d.page >= d.pages ? "disabled" : ""}>Sau</button></div>` : ""}</div>`;
// Vẽ từ dữ liệu của đúng đường dẫn. Chưa có thì tải rồi vẽ lại.
function adView(url, title, draw) {
  if (!V.ad || V.ad.url !== url) {
    const z = V.ad = { url };
    api("/api/admin/" + url).then((d) => { z.d = d; }, (e) => { if (e.status === 401) return logout(true); z.err = e.message; }).then(() => { if (V.ad === z && S.user) render(); });
  }
  if (V.ad.d) return draw(V.ad.d);
  return (title ? `<h2>${title}</h2>` : "") + (V.ad.err ? empty("wrong", "Chưa tải được", esc(V.ad.err), btn("b-adr", "adretry", "Thử lại", "pri")) : '<p class="lead" role="status">Đang tải…</p>');
}
async function adDo(path, opt, done) {
  const z = V.ad;
  try { const d = await api("/api/admin/" + path, opt); if (V.ad === z) done(d); } catch (e) { if (e.status === 401) return logout(true); toast(e.message); }
}
function render() {
  const f = document.activeElement && document.activeElement.id;
  route();
  document.body.classList.toggle("out", !!R.land); document.body.classList.toggle("on", !R.land); document.body.classList.toggle("guest", !S.user); document.body.classList.toggle("home", !!R.s && !!R.s.solo);
  if (R.land) { landing(); document.title = "TOEIC mỗi ngày"; return paintTheme(); }
  if (!READY) { R = { ...R, sp: "home", s: space("home"), ch: "lop", v: "lop", c: space("home").cats[0][1][0] }; document.body.classList.add("home"); }
  shell(); paintTheme();
  $("view").innerHTML = `<div class="in">${READY ? VIEW[R.v]() : LERR ? empty("wrong", "Chưa tải được lớp của bạn", esc(LERR), btn("b-boot", "boot", "Thử lại", "pri")) : '<p class="lead" role="status">Đang tải lớp của bạn…</p>'}</div>`;
  if (f && $(f) && !$(f).disabled) $(f).focus({ preventScroll: true });
}

/* ---------- Hộp thoại ---------- */
const DEF = {
  login: { t: "Đăng nhập", ok: "Đăng nhập", f: [["email", "Email", "email", "email"], ["password", "Mật khẩu", "password", "current-password"]], alt: ["register", "Chưa có tài khoản? Đăng ký"],
    async go(v) { if (!v.email || !v.password) throw Error("Bạn nhập email và mật khẩu nhé."); await signed(await api("/api/auth/login", { method: "POST", body: v })); toast("Đăng nhập thành công."); } },
  register: { t: "Tạo tài khoản", ok: "Đăng ký", f: [["role"], ["name", "Họ và tên", "text", "name"], ["email", "Email", "email", "email"], ["password", "Mật khẩu (từ 6 ký tự)", "password", "new-password"]], alt: ["login", "Đã có tài khoản? Đăng nhập"],
    async go(v) {
      if (!v.name.trim()) throw Error("Bạn nhập họ tên nhé."); if (!/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(v.email)) throw Error("Email chưa đúng định dạng."); if (v.password.length < 6) throw Error("Mật khẩu cần ít nhất 6 ký tự.");
      await signed(await api("/api/auth/register", { method: "POST", body: v })); toast("Tạo tài khoản thành công.");
    } },
  pass: { t: "Đổi mật khẩu", ok: "Đổi mật khẩu", f: [["old", "Mật khẩu hiện tại", "password", "current-password"], ["password", "Mật khẩu mới (từ 6 ký tự)", "password", "new-password"]],
    async go(v) { if (v.password.length < 6) throw Error("Mật khẩu mới cần ít nhất 6 ký tự."); setTok((await api("/api/me/password", { method: "PUT", body: v })).token); toast("Đã đổi mật khẩu."); } },
  newclass: { t: (a) => (a ? "Tạo lớp tự học" : "Tạo lớp"), ok: "Tạo lớp", f: [["name", "Tên lớp", "text"], ["goal", "Mục tiêu điểm (không bắt buộc)", "number"]],
    async go(v, self) {
      if (!v.name.trim()) throw Error("Bạn đặt tên lớp nhé."); if (v.goal && !(+v.goal >= 10 && +v.goal <= 990)) throw Error("Điểm TOEIC từ 10 đến 990.");
      if (v.name.trim().length > 80) throw Error("Tên lớp tối đa 80 ký tự.");
      const c = shape((await api("/api/classes", { method: "POST", body: { name: v.name.trim(), goal: +v.goal || null, self: !!self } })).class);
      CL.push(c); go(c.id); toast(self ? "Đã tạo lớp." : "Đã tạo lớp, mã " + c.code + ".");
    } },
  newtopic: { t: "Tạo chủ đề", ok: "Tạo chủ đề", f: [["name", "Tên chủ đề", "text", "", "Buổi 1: Part 2 cơ bản"]],
    go(v) { if (!v.name.trim()) throw Error("Bạn đặt tên chủ đề nhé."); const t = { id: id(), name: v.name.trim(), items: [] }; R.s.cls.topics.push(t); saveClass(R.s.cls); render(); setTimeout(() => open("newitem", t.id)); } },
  newitem: { t: (a) => "Thêm mục vào " + esc(R.s.cls.topics.find((t) => t.id === a).name), ok: "Thêm mục", f: [["name", "Tên mục", "text"], ["kind"]],
    go(v, a) { if (!v.name.trim()) throw Error("Bạn đặt tên mục nhé."); const x = { id: id(), kind: v.kind, name: v.name.trim() }; R.s.cls.topics.find((t) => t.id === a).items.push(x); saveClass(R.s.cls); go(R.sp + "/" + x.id); } },
  assign: { t: "Giao bài cho lớp", ok: "Giao bài", f: [["item", "Mục trong lớp", "item"], ["due", "Hạn nộp (không bắt buộc)", "date"]],
    go(v) { if (v.due && v.due < TK) throw Error("Hạn nộp phải từ hôm nay trở đi."); R.s.cls.tasks.push({ id: id(), item: v.item, due: v.due }); saveClass(R.s.cls); render(); toast("Đã giao bài."); } },
};
async function signed(r) { setTok(r.token); S.user = r.user; if (S.owner && S.owner !== uid()) S.days = {}; delete S.owner; loadSpace(); READY = false; try { await sync(); } catch (e) { LERR = e.message; } go("home"); }
function open(kind, arg, why) {
  const D = DEF[kind], d = $("dlg");
  d.innerHTML = `<button class="ic x" id="dx" aria-label="Đóng">${I.x}</button><h2 id="dt">${typeof D.t === "function" ? D.t(arg) : D.t}</h2>${why ? `<p class="lead" style="margin-bottom:0">${esc(why)}</p>` : ""}<form id="df" novalidate>${D.f.map(([k, l, t, ac, ph]) => k === "kind" ? `<fieldset class="f"><legend>Mục này dùng để làm gì?</legend><div class="kinds">${Object.entries(KIND).map(([v, x], i) => `<label><input type="radio" name="kind" id="i-k${i}" value="${v}" ${i ? "" : "checked"}>${I[x[1]]}<span>${x[0]}<small>${x[2]}</small></span></label>`).join("")}</div></fieldset>` : k === "role" ? `<fieldset class="f"><legend>Bạn là</legend><div class="pick"><label><input type="radio" name="role" id="i-hv" value="student" checked>Học viên</label><label><input type="radio" name="role" id="i-gv" value="teacher">Giáo viên</label></div></fieldset>` : `<div class="f"><label for="i-${k}">${l}</label>${t === "item" ? `<select id="i-${k}" name="${k}">${items(R.s.cls).filter(full).map((x) => `<option value="${x.id}">${esc(x.name)}</option>`).join("")}</select>` : t === "area" ? `<textarea id="i-${k}" name="${k}" placeholder="${esc(ph)}"></textarea>` : `<input id="i-${k}" name="${k}" type="${t}" autocomplete="${ac || "off"}" maxlength="200">`}</div>`).join("")}${D.hint ? `<small class="note" style="margin:0">${D.hint}</small>` : ""}<p class="err" id="derr" role="alert"></p><button class="btn pri" id="dok">${D.ok}</button></form>${D.alt ? `<button class="link" id="dalt">${D.alt[1]}</button>` : ""}`;
  if (!d.open) d.showModal();
  d.querySelector("form input:not([type=radio]),form select").focus();
  $("dx").onclick = () => d.close();
  if (D.alt) $("dalt").onclick = () => open(D.alt[0], null, why);
  $("df").onsubmit = async (e) => {
    e.preventDefault(); $("derr").textContent = ""; const b = $("dok"); b.disabled = true;
    try { await D.go(Object.fromEntries(new FormData(e.target)), arg); d.close(); } catch (x) { $("derr").textContent = x.message; b.disabled = false; }
  };
}
let toastT;
function toast(t) { const e = $("toast"); e.textContent = t; e.classList.add("on"); clearTimeout(toastT); toastT = setTimeout(() => e.classList.remove("on"), 2800); }

/* ---------- Sổ lỗi sai và điểm trong lớp ---------- */
const PART = { "part-1": "Part 1", "part-2": "Part 2", "part-3": "Part 3", "part-4": "Part 4", "part-5": "Part 5", "part-6": "Part 6", "part-7": "Part 7", "nghe-tu": "Nghe từ đơn", "ngu-phap": "Ngữ pháp", "tu-test": "Từ vựng" };
function track(q, pickd) {
  if (R.sp !== "toeic" || R.v === "test") return;
  const same = (e) => e.q.q === q.q && e.q.opts.join() === q.opts.join(), old = X.err.find(same);
  if (pickd === q.ans) { if (!old) return; if (++old.ok >= 2) X.err = X.err.filter((e) => e !== old); }
  else if (old) { old.n++; old.ok = 0; } else X.err = [{ q, part: q.part || PART[R.v] || "Bài luyện", n: 1, ok: 0 }, ...X.err].slice(0, 100);
  saveSpace();
}
// Gửi bài cho máy chủ chấm. Trả về cả đáp án đúng.
async function send(c, x, l, picks) {
  const r = await api("/api/classes/" + c.id + "/scores", { method: "POST", body: { item: x.id, picks: l.map((_, i) => picks[i] ?? null), qs: l.map((q) => [q.q, ...q.opts].join("\n")) } });
  const now = CL.find((y) => y.id === c.id); if (now) now.scores.unshift({ ...r.score, at: at(r.score.at) });
  return r;
}
async function turnin() {
  const z = EX, show = () => { if (EX === z && R.ch === z.at) render(); };
  z.wait = true; z.err = ""; show();
  try { z.qs = (await send(z.cls, z.item, z.qs, z.picks)).qs; z.wait = false; } catch (e) { if (e.status === 401) return logout(true); z.err = e.message; z.gone = e.status === 404 || e.status === 409; }
  if (EX === z && R.ch !== z.at) toast(z.err ? "Bài chưa nộp được, mở lại bài để thử lần nữa." : "Đã nộp bài."); show();
}
async function sendQuiz() {
  const z = V.quiz; z.fail = "";
  try { await send(R.s.cls, R.item, z.qs, z.picks); } catch (e) { if (e.status === 401) return logout(true); z.fail = e.message; if (V.quiz === z) render(); }
}
function startExam(l, min, item) {
  if (EX && !EX.done && EX.at !== R.ch && !confirm("Bạn đang có bài chưa nộp. Bỏ bài đó để làm bài mới?")) return;
  EX = { at: R.ch, cls: R.s.cls, item, qs: l, i: 0, picks: [], marks: [], heard: [], end: Date.now() + min * 6e4 };
  clearInterval(exT); exT = setInterval(() => { if (!left()) return finish(true); if ($("clock")) $("clock").textContent = clock(); }, 500); render();
}
const setItem = (o) => { Object.assign(R.item, o); saveClass(R.s.cls); };

/* ---------- Trang chủ: trò tìm mèo, bậc điểm, câu thử ---------- */
const HIDE = [["on top of the shelf", "trên nóc kệ"], ["on the table", "trên bàn"], ["under the table", "dưới bàn"], ["on the chair", "trên ghế"], ["in the box", "trong thùng"]];
const G = { at: 3, seek: false };
function game(hint) {
  document.querySelector(".l-room").classList.toggle("rest", !G.seek);
  HIDE.forEach((_, i) => { const b = $("g-" + i), y = !G.seek && i === G.at; if (b.classList.contains("y") !== y) { b.classList.toggle("y", y); b.innerHTML = y ? P.cat : ""; } });
  $("g-text").textContent = "The cat is " + HIDE[G.at][0] + ".";
  $("g-next").hidden = G.seek; if (hint) $("g-hint").textContent = hint;
}
function landing() {
  if ($("l-steps").innerHTML) return;
  document.querySelector(".l-play").innerHTML = I.sound; game(); stepTo(2); tryQ();
}
function stepTo(n) {
  $("l-steps").innerHTML = SYS.map((s, i) => `<button class="l-step ${i === n ? "on" : ""}" id="ls-${i}" style="--n:${i}" data-act="lstep" data-arg="${i}" aria-pressed="${i === n}">${s[1]}${i === n ? P.cat : ""}</button>`).join("");
  $("l-what").innerHTML = `<b>${SYS[n][2]}:</b> ${SYS[n][3]}`;
}
const TRY = { q: "The meeting has been ___ until next Monday.", opts: ["postpone", "postponed", "postponing"], ans: 1, ex: "Sau “has been” cần V3, vì cuộc họp bị hoãn." };
function tryQ(p) { $("l-try").innerHTML = question(TRY, p, 0, 1).replace("<small>Câu 1/1</small>", "<small>Part 5, thử một câu</small>").replace(/data-act="answer"/g, 'data-act="ltry"').replace(/id="o-/g, 'id="lo-').replace(/<button class="btn pri" id="q-next".*?<\/button>/, '<button class="btn pri" id="l-more" data-go="thu">Làm thử 5 câu</button>'); }

/* ---------- Hành động ---------- */
const hush = () => window.speechSynthesis && speechSynthesis.cancel();
function talk(lines, rate = RATE) {
  if (!window.speechSynthesis) return toast("Trình duyệt này không đọc được.");
  hush(); const names = [...new Set(lines.map((l) => l[0]))], letter = (x) => /^[A-D]$/.test(x);
  lines.forEach(([w, t]) => { const u = new SpeechSynthesisUtterance(letter(w) ? w + ". " + t : t); u.lang = "en-US"; u.rate = rate; if (names.length > 1 && !letter(w)) u.pitch = w === "Nam" ? .7 : 1.2; speechSynthesis.speak(u); });
}
const plain = (t) => t.toLowerCase().normalize("NFD").replace(/[\u0300-\u036f]/g, "").replace(/đ/g, "d").trim();
function translate(t) {
  const k = plain(t); if (!k) return toast("Bạn nhập từ cần dịch nhé.");
  V.tx = t; V.tr = W.map((_, i) => i).filter((i) => plain(W[i][0]) === k || (k.length > 1 && (plain(W[i][0]).startsWith(k) || (" " + plain(W[i][2]).replace(/[^a-z0-9]+/g, " ") + " ").includes(" " + k + " ")))).slice(0, 8);
  X.tr = [t.trim(), ...X.tr.filter((x) => x !== t.trim())].slice(0, 50); saveSpace(); render();
}
const listLen = () => (R.v === "tu-vung" ? 8 : ((R.item || {}).cards || [0]).length);
const step = (n) => { const l = listLen(); V.ci = ((V.ci || 0) + n + l) % l; render(); };
const ACT = {
  login: () => open("login"), register: () => open("register"), logout: () => logout(),
  theme() { const d = !dark(); document.documentElement.dataset.theme = d ? "dark" : "light"; try { localStorage.setItem("toeic-theme", d ? "dark" : "light"); } catch { } if (R.land) paintTheme(); else render(); },
  gsay: () => talk([["", "The cat is " + HIDE[G.at][0] + "."]]),
  gnext() { let n; do n = Math.floor(Math.random() * HIDE.length); while (n === G.at); G.at = n; G.seek = true; game("Nghe rồi bấm chỗ mèo trốn"); ACT.gsay(); $("g-0").focus({ preventScroll: true }); },
  gspot(i) { if (!G.seek) return +i === G.at ? ACT.gnext() : $("g-next").focus(); if (+i === G.at) { G.seek = false; $("g-next").textContent = "Chơi tiếp"; return game("Đúng rồi, mèo ở " + HIDE[G.at][1]); } const b = $("g-" + i); b.classList.remove("n"); void b.offsetWidth; b.classList.add("n"); $("g-hint").textContent = "Không có ở đây, thử chỗ khác nhé"; },
  lstep(n) { stepTo(+n); $("ls-" + n).focus({ preventScroll: true }); }, ltry(n) { tryQ(+n); $("l-more").focus({ preventScroll: true }); },
  jointoeic() { X.toeic = true; saveSpace(); go("toeic"); toast("Đã vào lớp TOEIC."); },
  lv(k) { const s = SYS.find((x) => x[0] === k), on = X.lv.includes(k); X.lv = on ? X.lv.filter((x) => x !== k) : [...X.lv, k]; saveSpace(); render(); toast(on ? "Đã bỏ " + s[2].toLowerCase() + "." : s[2] + " đã hiện ở thanh bên."); },
  redo() { V.quiz = { qs: X.err.slice(0, 10).map((e) => ({ ...e.q, part: e.part })), i: 0, picks: [] }; render(); },
  newclass: (a) => open("newclass", a), newtopic: () => open("newtopic"), newitem: (t) => open("newitem", t),
  edit() { V.edit = !V.edit; render(); }, practise() { V.quiz = { qs: R.item.qs, i: 0, picks: [] }; render(); }, startitem() { startExam(R.item.qs, R.item.min || 10, R.item); },
  delq(i) { setItem({ qs: R.item.qs.filter((_, n) => n !== +i) }); render(); },
  fromdeck(k) { const d = items(R.s.cls).find((x) => x.id === k), l = makeQuiz(d.cards, 20); if ((R.item.qs || []).length + l.length > 200) return toast("Mỗi mục tối đa 200 câu."); setItem({ qs: [...(R.item.qs || []), ...l] }); render(); toast("Đã thêm " + l.length + " câu."); },
  totest() { const c = R.s.cls, x = { id: id(), kind: "test", name: "Test: " + R.item.name, min: 10, qs: makeQuiz(R.item.cards, 20) }; c.topics.find((t) => t.items.includes(R.item)).items.push(x); saveClass(c); go(R.sp + "/" + x.id); toast("Đã tạo test nhanh."); },
  delitem() { if (!confirm("Xóa mục này và nội dung bên trong?")) return; const c = R.s.cls, k = R.item.id; c.topics.forEach((t) => { t.items = t.items.filter((x) => x.id !== k); }); c.tasks = c.tasks.filter((t) => t.item !== k); saveClass(c); go(R.sp); },
  deltopic(k) { const c = R.s.cls, t = c.topics.find((x) => x.id === k); if (!confirm(`Xóa chủ đề “${t.name}” và ${t.items.length} mục bên trong?`)) return; c.topics = c.topics.filter((x) => x !== t); c.tasks = c.tasks.filter((a) => !t.items.some((x) => x.id === a.item)); saveClass(c); render(); },
  async delclass() { if (!confirm("Xóa lớp này? Không lấy lại được.")) return; const c = R.s.cls; try { c.dirty = false; clearTimeout(c.retry); await api("/api/classes/" + c.id, { method: "DELETE" }); } catch (e) { return toast(e.message); } CL = CL.filter((x) => x.id !== c.id); go("home"); toast("Đã xóa lớp."); },
  turnin, boot, async sendquiz() { V.quiz.fail = ""; render(); await sendQuiz(); if (V.quiz && !V.quiz.fail) toast("Đã gửi điểm."); },
  async kick(k) { const c = R.s.cls; if (!confirm("Xóa học viên này khỏi lớp?")) return; try { await api("/api/classes/" + c.id + "/members/" + k, { method: "DELETE" }); } catch (e) { return toast(e.message); } c.members = c.members.filter((m) => m.id !== k); render(); },
  play() { if (V.pos) return talk([["", "The cat is " + P.spots[V.pos.order[V.pos.i]][0] + "."]]); const z = V.quiz || EX; talk(z.qs[z.i].say); },
  rate(x) { RATE = +x; render(); }, ready() { V.quiz.pre = false; render(); ACT.play(); },
  spot(i) { const z = V.pos; z.pick = +i; if (z.pick === z.order[z.i]) z.ok++; render(); $("v-next").focus(); },
  nextspot() { V.pos.i++; delete V.pos.pick; render(); if (V.pos.i < P.spots.length) ACT.play(); }, respot() { V.pos = null; render(); },
  practice() { V.quiz = { qs: P.grammar.qs, i: 0, picks: [] }; render(); }, placement() { V.quiz = { qs: P.place, i: 0, picks: [] }; render(); },
  again(t) { translate(t); }, keep(i) { const w = today().w; if (w[i] !== "k") w[i] = "r"; save(); render(); toast("Đã lưu vào Từ cần ôn."); },
  assign: () => open("assign"), unassign(k) { const c = R.s.cls; c.tasks = c.tasks.filter((t) => t.id !== k); saveClass(c); render(); },
  exam() { startExam(P.exam, 8); },
  choose(k) { EX.picks[EX.i] = +k; render(); }, ego(i) { hush(); EX.i = +i; render(); }, eprev() { ACT.ego(Math.max(0, EX.i - 1)); }, enext() { ACT.ego(Math.min(EX.qs.length - 1, EX.i + 1)); },
  emark() { EX.marks[EX.i] = !EX.marks[EX.i]; render(); }, once() { EX.heard[EX.i] = true; talk(EX.qs[EX.i].say, 1); render(); },
  submit() { const n = EX.qs.filter((_, i) => EX.picks[i] === undefined).length; if (confirm(n ? `Còn ${n} câu chưa làm. Nộp bài luôn?` : "Nộp bài?")) finish(false); },
  look() { EX.look = !EX.look; EX.i = 0; render(); }, exit() { EX = null; render(); },
  flip: () => $("card").classList.toggle("on"), prev: () => step(-1), next: () => step(1),
  mark(v) { today().w[words[V.ci || 0]] = v; save(); if ((V.ci || 0) < 7) V.ci = (V.ci || 0) + 1; render(); if (known() === 8 && v === "k") toast("Xong 8 từ hôm nay."); },
  say(t) { if (!window.speechSynthesis) return toast("Trình duyệt này không đọc được."); const u = new SpeechSynthesisUtterance(t); u.lang = "en-US"; speechSynthesis.cancel(); speechSynthesis.speak(u); },
  answer(n) { n = +n; if (R.v === "part-5") { const q = Q[qs[V.qi]]; today().a[qs[V.qi]] = n; save(); track({ q: q[0], opts: q[1], ans: q[2], ex: q[3] }, n); } else { const z = V.quiz; z.picks[z.i] = n; track(z.qs[z.i], n); } render(); $("q-next").focus(); },
  qnext() {
    hush();
    if (R.v === "part-5") V.qi++; else {
      const z = V.quiz, c = R.s.cls; z.i++;
      if (z.i === z.qs.length && c && !isOwner(c)) sendQuiz();
    }
    render(); $("view").focus({ preventScroll: true });
  },
  qback() { V.qi--; render(); }, review() { V.qi = 0; render(); }, requiz() { V.quiz = null; render(); },
  pass: () => open("pass"), adretry() { V.ad = null; render(); },
  adfilter(k) { AF.users.role = k; AF.users.page = 1; render(); }, adpage(n) { AF[R.ch === "cac-lop" ? "classes" : "users"].page = +n; render(); $("view").scrollTop = 0; },
  adrole(k) { const u = V.ad.d.user; if (confirm(`Đổi ${u.name} thành ${ROLE[k].toLowerCase()}?`)) return adDo("users/" + u.id, { method: "PATCH", body: { role: k } }, (d) => { V.ad.d.user = d.user; render(); toast("Đã đổi vai trò."); }); },
  adlock() { const u = V.ad.d.user; if (u.locked || confirm(`Khóa tài khoản ${u.name}? Người này sẽ bị đăng xuất ngay.`)) return adDo("users/" + u.id, { method: "PATCH", body: { locked: !u.locked } }, (d) => { V.ad.d.user = d.user; render(); toast(d.user.locked ? "Đã khóa tài khoản." : "Đã mở khóa."); }); },
  adpw() { const u = V.ad.d.user; if (confirm(`Đặt lại mật khẩu của ${u.name}? Mật khẩu cũ sẽ không dùng được nữa.`)) return adDo("users/" + u.id + "/password", { method: "POST" }, (d) => { V.pw = d.password; render(); $("b-cpw").focus(); }); },
  adcopy: () => navigator.clipboard.writeText(V.pw).then(() => toast("Đã chép mật khẩu."), () => toast("Không chép được, bạn chép tay nhé.")),
  addel() { const c = V.ad.d.class; if (confirm(`Xóa lớp “${c.name}” cùng bài và điểm của ${c.members} học viên? Không lấy lại được.`)) return adDo("classes/" + c.id, { method: "DELETE" }, () => { go("home/cac-lop"); toast("Đã xóa lớp."); }); },
  copy: () => navigator.clipboard.writeText(R.s.cls.code).then(() => toast("Đã chép mã lớp."), () => toast("Không chép được, bạn chép tay nhé.")),
};
const nav = (on) => document.body.classList.toggle("nav", on);
document.addEventListener("click", (e) => {
  const b = e.target.closest("[data-go],[data-act]"); if (!b || b.disabled) return;
  if (b.dataset.act) { nav(false); ACT[b.dataset.act](b.dataset.arg); return; }
  if (!b.classList.contains("sv")) nav(false);
  go(b.dataset.go);
});
document.addEventListener("change", (e) => { const k = e.target.dataset.task; if (k) { today().t[k] = e.target.checked; save(); render(); } });
document.addEventListener("submit", (e) => {
  if (e.target.id === "tr") { e.preventDefault(); return translate($("tx").value); }
  const f = e.target.id, v = Object.fromEntries(new FormData(e.target));
  if (f === "adq") { e.preventDefault(); const a = AF[e.target.dataset.k]; a.q = v.q.trim(); a.page = 1; V.ad = null; return render(); }
  if (f === "plan") { e.preventDefault(); if (v.date && v.date <= TK) return toast("Ngày thi phải sau hôm nay."); X.plan = { date: v.date, min: +v.min }; saveSpace(); render(); return toast("Đã lưu kế hoạch."); }
  if (f === "jf") {
    e.preventDefault(); const b = $("jok"); b.disabled = true; $("jerr").textContent = "";
    return api("/api/classes/join", { method: "POST", body: { code: $("jcode").value.trim() } }).then((r) => { const c = shape(r.class); CL = [...CL.filter((x) => x.id !== c.id), c]; go(c.id); toast("Đã vào lớp " + c.name + "."); }, (x) => { b.disabled = false; $("jerr").textContent = x.message; });
  }
  if (f === "cset") { e.preventDefault(); if (!v.name.trim()) return toast("Tên lớp không được để trống."); Object.assign(R.s.cls, { name: v.name.trim(), goal: +v.goal || null }); saveClass(R.s.cls); render(); return toast("Đã lưu."); }
  if (f === "tmin") { e.preventDefault(); const m = Math.round(+v.min); if (!(m >= 1 && m <= 180)) return toast("Thời gian từ 1 đến 180 phút."); setItem({ min: m }); render(); return toast("Đã lưu thời gian."); }
  if (f === "ed") {
    e.preventDefault(); const er = (t) => { $("ederr").textContent = t; };
    if ("text" in v) { if (!v.text.trim()) return er("Bạn nhập nội dung nhé."); setItem({ text: v.text.trim() }); } else {
      const lines = v.cards.split("\n").map((l) => l.trim()).filter(Boolean), cards = [];
      for (const [i, l] of lines.entries()) { const m = l.match(/^(.+?)\s*(?:\t|\s[-–—]\s)\s*(.+)$/); if (!m) return er(`Dòng ${i + 1} chưa đúng dạng “từ - nghĩa” (có dấu cách hai bên gạch).`); cards.push([m[1].trim(), m[2].trim()]); }
      if (!cards.length) return er("Bạn nhập ít nhất một thẻ nhé."); if (cards.length > 500) return er("Mỗi mục tối đa 500 thẻ."); if (cards.some((c) => c[0].length > 300 || c[1].length > 500)) return er("Từ tối đa 300 ký tự, nghĩa tối đa 500 ký tự."); setItem({ cards });
    }
    V = {}; render(); return toast("Đã lưu.");
  }
  if (f === "qf") {
    e.preventDefault(); const er = (t) => { $("qerr").textContent = t; }, all = [0, 1, 2, 3].map((i) => v["o" + i].trim()), right = all[+v.ans], opts = all.filter(Boolean);
    if (!v.q.trim()) return er("Bạn nhập câu hỏi nhé."); if (opts.length < 2) return er("Cần ít nhất 2 đáp án."); if (!right) return er("Đáp án đúng đang để trống."); if (new Set(opts).size < opts.length) return er("Có hai đáp án giống nhau.");
    if ((R.item.qs || []).length >= 200) return er("Mỗi mục tối đa 200 câu.");
    setItem({ qs: [...(R.item.qs || []), { q: v.q.trim(), opts, ans: opts.indexOf(right), ex: v.ex.trim() }] }); render(); $("qq").focus(); return toast("Đã thêm câu hỏi.");
  }
  if (e.target.id !== "say") return; e.preventDefault();
  const t = $("post").value.trim(); if (!t) return;
  const c = R.s.cls, b = $("b-post"); b.disabled = true;
  api("/api/classes/" + c.id + "/posts", { method: "POST", body: { text: t } }).then((r) => { (CL.find((x) => x.id === c.id) || c).posts.push({ ...r.post, at: at(r.post.at) }); if (R.v === "thong-bao") { render(); $("post").focus(); } }, (x) => { b.disabled = false; toast(x.message); });
});
document.addEventListener("keydown", (e) => {
  if (e.key === "Escape") nav(false);
  if ($("dlg").open || e.target.closest("input,textarea") || !$("card")) return;
  if (e.key === "ArrowLeft") step(-1); if (e.key === "ArrowRight") step(1);
});
$("menu").innerHTML = I.menu; $("menu").onclick = () => nav(true); $("scrim").onclick = () => nav(false);
addEventListener("hashchange", () => { hush(); V = {}; render(); $("view").scrollTop = 0; refresh(); });
document.addEventListener("visibilitychange", () => { if (!document.hidden) refresh(); });
addEventListener("beforeunload", (e) => { if (CL.some((c) => c.dirty || c.busy)) e.preventDefault(); });

boot();
}
