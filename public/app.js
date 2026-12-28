const $ = (id) => document.getElementById(id);
const esc = (s) => String(s ?? "").replace(/[&<>"']/g, (c) => "&#" + c.charCodeAt(0) + ";");
const SV = (d) => `<svg viewBox="0 0 24 24" aria-hidden="true">${d}</svg>`;
const I = {
  hash: SV('<path d="M5 9h15M4 15h15M10 4 8 20M16 4l-2 16"/>'), lock: SV('<rect x="5" y="11" width="14" height="9" rx="2"/><path d="M8 11V8a4 4 0 0 1 8 0v3"/>'),
  plus: SV('<path d="M12 5v14M5 12h14"/>'), menu: SV('<path d="M4 7h16M4 12h16M4 17h16"/>'), panel: SV('<rect x="3" y="5" width="18" height="14" rx="2"/><path d="M15 5v14"/>'),
  cards: SV('<rect x="3" y="7" width="13" height="13" rx="2"/><path d="M8 4h11a2 2 0 0 1 2 2v10"/>'), check: SV('<path d="m5 12 5 5 9-10"/>'), out: SV('<path d="M10 4H5v16h5M14 8l5 4-5 4M19 12H9"/>'),
  bell: SV('<path d="M6 16V11a6 6 0 0 1 12 0v5l2 2H4zM10 21h4"/>'), doc: SV('<path d="M6 3h8l4 4v14H6zM14 3v4h4M9 12h6M9 16h6"/>'), book: SV('<path d="M12 6c-2-2-5-2-8-2v14c3 0 6 0 8 2 2-2 5-2 8-2V4c-3 0-6 0-8 2zM12 6v14"/>'),
  map: SV('<path d="M4 6l5-2 6 2 5-2v14l-5 2-6-2-5 2zM9 4v14M15 6v14"/>'), chart: SV('<path d="M5 20V11M12 20V4M19 20v-6"/>'), sound: SV('<path d="M4 10v4h4l5 4V6L8 10zM17 9a4 4 0 0 1 0 6"/>'), x: SV('<path d="M6 6l12 12M18 6 6 18"/>'), tool: SV('<path d="M4 20h4L19 9l-4-4L4 16zM13 7l4 4"/>'),
  ask: SV('<circle cx="12" cy="12" r="9"/><path d="M9.500 9.500a2.500 2.500 0 1 1 3.500 2.300c-.700.300-1 .800-1 1.700M12 17h.01"/>'), clock: SV('<circle cx="12" cy="13" r="8"/><path d="M12 9v4l2.500 2M9 2h6"/>'), target: SV('<circle cx="12" cy="12" r="9"/><circle cx="12" cy="12" r="5"/><circle cx="12" cy="12" r="1"/>'), cal: SV('<rect x="4" y="5" width="16" height="15" rx="2"/><path d="M4 10h16M8 3v4M16 3v4"/>'), mark: SV('<path d="M6 4h12v16l-6-4-6 4z"/>'), wrong: SV('<circle cx="12" cy="12" r="9"/><path d="m9 9 6 6M15 9l-6 6"/>'), user: SV('<circle cx="12" cy="8" r="4"/><path d="M4 21a8 8 0 0 1 16 0"/>'), gear: SV('<path d="M4 7h9M17 7h3M4 12h3M11 12h9M4 17h9M17 17h3"/><circle cx="15" cy="7" r="2"/><circle cx="9" cy="12" r="2"/><circle cx="15" cy="17" r="2"/>'),
  sun: SV('<circle cx="12" cy="12" r="4"/><path d="M12 2v2M12 20v2M4.900 4.900l1.400 1.400M17.700 17.700l1.400 1.400M2 12h2M20 12h2M4.900 19.100l1.400-1.400M17.700 6.300l1.400-1.400"/>'), moon: SV('<path d="M21 13a9 9 0 1 1-10-10 7 7 0 0 0 10 10z"/>'),
};
Object.assign(I, { edit: I.tool, pin: SV('<path d="M9 3h6l-1 7 4 4H6l4-4zM12 14v7"/>'), file: SV('<path d="M6 3h8l4 4v14H6zM14 3v4h4"/>'), len: SV('<path d="M12 19V5M6 11l6-6 6 6"/>'), up: SV('<path d="M12 16V4M7 9l5-5 5 5M4 20h16"/>'), eye: SV('<path d="M2 12s4-7 10-7 10 7 10 7-4 7-10 7S2 12 2 12z"/><circle cx="12" cy="12" r="3"/>'), off: SV('<path d="M4 4l16 16M9.500 5.300A10 10 0 0 1 12 5c6 0 10 7 10 7a17 17 0 0 1-3 3.600M6 7.500A17 17 0 0 0 2 12s4 7 10 7c1.500 0 2.900-.400 4.100-1"/>'), flag: SV('<path d="M5 21V4h13l-3 4 3 4H5"/>') });

/* ---------- Tiến độ học mỗi ngày (đồng bộ với máy chủ) ---------- */
const TASKS = [["words", "Học 8 từ vựng", "tu-vung"], ["quiz", "Làm 5 câu Part 5", "luyen-doc/part-5"], ["listen", "Làm một bài nghe", "luyen-nghe"], ["read", "Đọc một đoạn Part 6 hoặc Part 7", "luyen-doc/part-7"]];
const key = (d) => d.getFullYear() + "-" + String(d.getMonth() + 1).padStart(2, "0") + "-" + String(d.getDate()).padStart(2, "0");
const now = new Date(), TK = key(now);
const dayN = Math.floor(Date.UTC(now.getFullYear(), now.getMonth(), now.getDate()) / 864e5);
const plus = (n) => { const d = new Date(now); d.setDate(d.getDate() + n); return key(d); };
const vn = (k) => (k ? k.slice(0, 10).split("-").reverse().join("/") : "");
const read = (k, f) => { try { return JSON.parse(localStorage.getItem(k)) || f; } catch { return f; } };
const write = (k, v) => { try { localStorage.setItem(k, JSON.stringify(v)); } catch { toast("Trình duyệt không cho lưu dữ liệu."); } };
const drop = (k) => { try { localStorage.removeItem(k); } catch { } };
let S = read("toeic-daily", {});
if (!S.days) S = { days: {} };
const today = () => S.days[TK] || (S.days[TK] = { w: {}, a: {}, t: {}, p5: 0 });
// CT: kho TOEIC lấy từ máy chủ, CFG: cài đặt chung của web
let CT = null, CFG = { khachCau: 5, khachThe: 10, tepMB: 20, dichKyTu: 500, dangKy: true, email: false, dich: true };
// 8 từ hôm nay theo mức: ưu tiên từ chưa thuộc ở các ngày trước, giữ nguyên trong cả ngày
const W8 = {};
function todayWords(lv = lvl() || 450) {
  if (!CT) return [];
  if (W8[lv]) return W8[lv];
  const old = new Set(Object.entries(S.days).filter(([k]) => k < TK).flatMap(([, d]) => Object.entries(d.w || {}).filter((e) => e[1] === "k").map((e) => +e[0])));
  const pool = CT.words.filter((w) => !w.cum && w.lv <= +lv), turn = (l) => l.map((_, i) => l[(i + dayN * 8) % l.length]);
  return (W8[lv] = [...turn(pool.filter((w) => !old.has(w.n))), ...turn(pool.filter((w) => old.has(w.n)))].slice(0, 8));
}
const known = (lv) => todayWords(lv).filter((w) => today().w[w.n] === "k").length;
const answered = () => Math.min(5, Math.max(today().p5 || 0, Object.keys(today().a || {}).length));
function save() {
  const d = today();
  if (CT) { d.wd = d.wd || known() === 8; d.qd = d.qd || answered() >= 5; }
  write("toeic-daily", S); push();
}
function dayDone(k) {
  const d = S.days[k]; if (!d) return 0;
  if (d.wd && d.qd) return 2;
  return d.wd || d.qd || d.p5 || Object.keys(d.w || {}).length || Object.keys(d.a || {}).length || Object.values(d.t || {}).some(Boolean) ? 1 : 0;
}
function streak() {
  let s = 0; const d = new Date(now); if (dayDone(TK) !== 2) d.setDate(d.getDate() - 1);
  while (dayDone(key(d)) === 2) { s++; d.setDate(d.getDate() - 1); }
  return s;
}
const taskDone = (k) => (k === "words" ? known() === 8 : k === "quiz" ? answered() >= 5 : !!today().t[k]);
const percent = () => Math.round((known() / 8 * .35 + answered() / 5 * .35 + (today().t.listen ? .15 : 0) + (today().t.read ? .15 : 0)) * 100);
function doneTask(k) { if (!today().t[k]) { today().t[k] = true; save(); } }

/* ---------- Máy chủ ---------- */
const getTok = () => { try { return localStorage.getItem("toeic-token"); } catch { return null; } };
const setTok = (t) => { try { t ? localStorage.setItem("toeic-token", t) : localStorage.removeItem("toeic-token"); } catch { } };
async function call(url, opt) {
  const t = getTok(); let r;
  try { r = await fetch(url, { ...opt, headers: { ...opt.headers, ...(t ? { Authorization: "Bearer " + t } : {}) } }); } catch { throw new Error("Không kết nối được máy chủ."); }
  if (!r.ok) { let j = {}; try { j = await r.json(); } catch { } const e = new Error(j.error || "Không kết nối được máy chủ."); e.status = r.status; throw e; }
  return r;
}
const api = async (url, opt = {}) => (await call(url, { ...opt, headers: { "Content-Type": "application/json" }, body: opt.body && JSON.stringify(opt.body) })).json();
// Lỗi chung khi gọi máy chủ: hết phiên thì đăng xuất, còn lại báo ra màn hình
const oops = (e) => { if (e.status === 401) logout(true); else toast(e.message); };
async function upload(file, cls) {
  if (file.size > CFG.tepMB * 1048576) throw Error(`${file.name} lớn hơn ${CFG.tepMB} MB.`);
  return (await call("/api/files", { method: "POST", body: file, headers: { "Content-Type": "application/octet-stream", "X-Ten": encodeURIComponent(file.name), ...(cls ? { "X-Lop": cls } : {}) } })).json();
}
const BLOB = new Map();
function fileURL(fid) { if (!BLOB.has(fid)) { const p = call("/api/files/" + fid, {}).then((r) => r.blob()).then((b) => URL.createObjectURL(b)); BLOB.set(fid, p); p.catch(() => BLOB.delete(fid)); } return BLOB.get(fid); }
async function openFile(fid, name, mime, save1) {
  const w = !save1 && /^(application\/pdf|image\/|audio\/|video\/)/.test(mime) ? window.open("", "_blank") : null;
  try { const u = await fileURL(fid); if (w) { w.location = u; return; } const a = document.createElement("a"); a.href = u; a.download = name; a.click(); } catch (e) { if (w) w.close(); oops(e); }
}
// Tải một bảng về máy, mở được bằng Excel. Ô bắt đầu bằng = + - @ được thêm dấu ' để Excel không chạy như công thức.
function csv(name, rows) {
  const cell = (v) => { let s = String(v ?? ""); if (/^[=+\-@\t\r]/.test(s) && !/^-?\d+([.,]\d+)?$/.test(s)) s = "'" + s; return '"' + s.replace(/"/g, '""') + '"'; };
  const a = document.createElement("a"); a.href = URL.createObjectURL(new Blob(["\ufeff" + rows.map((r) => r.map(cell).join(",")).join("\r\n")], { type: "text/csv;charset=utf-8" })); a.download = name.replace(/[\\/:*?"<>|]/g, "-") + ".csv"; a.click(); setTimeout(() => URL.revokeObjectURL(a.href), 5000);
}
const sizeOf = (n) => (n > 1048576 ? (n / 1048576).toFixed(1).replace(".", ",") + " MB" : Math.max(1, Math.round(n / 1024)) + " KB");
let pushT;
function push() {
  if (!getTok() || !S.user) return;
  clearTimeout(pushT);
  pushT = setTimeout(() => api("/api/progress", { method: "PUT", body: { days: S.days } }).then(() => kiemThuong(), (e) => { if (e.status === 401) logout(true); }), 800);
}
// Lấy kho TOEIC, tiến độ và các lớp về. Gọi sau khi đăng nhập và khi mở trang.
let READY = true, LERR = "";
async function sync() {
  const [{ days, space: sp }, ct] = await Promise.all([api("/api/progress"), S.user.role === "student" ? api("/api/toeic/content") : null, taiPet()]);
  CT = ct; if (ct) Object.assign(MEDIA, ct.media); Object.keys(W8).forEach((k) => delete W8[k]);
  for (const [k, d] of Object.entries(days || {})) { const x = S.days[k]; S.days[k] = x ? { ...d, w: { ...x.w, ...d.w }, a: { ...x.a, ...d.a }, t: { ...x.t, ...d.t }, p5: Math.max(x.p5 || 0, d.p5 || 0), wd: x.wd || d.wd, qd: x.qd || d.qd, cb: Math.max(x.cb || 0, d.cb || 0) } : d; }
  // Bản trên máy chỉ được giữ khi còn thay đổi chưa gửi lên.
  if (sp && !X.dirty) { X = { ...newX(), ...sp }; write("toeic-space:" + uid(), X); } else if (X.toeic || X.dirty) saveSpace();
  X.tr = X.tr.map((t) => (typeof t === "string" ? { a: t, b: "", en: true } : t));
  if (CT) oldMarks();
  save(); await moveOld(); await loadClasses(); READY = true; LERR = "";
}
// Dữ liệu bản cũ: từ bấm “Ôn lại” chỉ nằm trong ngày học, câu Part 1 trong sổ lỗi chưa có hình
function oldMarks() {
  if (!X.words.length) {
    const l = [...new Set(Object.values(S.days).flatMap((d) => Object.entries(d.w || {}).filter((e) => e[1] === "r").map((e) => +e[0])))].map((n) => CT.words.find((w) => w.n === n)).filter(Boolean);
    if (l.length) { X.words = l.map((w) => ({ w: w.w, m: w.m, ex: w.ex, src: "Thẻ từ vựng", own: false, miss: 1, box: 0, due: TK })); saveSpace(); }
  }
  X.err.forEach(({ q }) => { if (q.hide && !q.pic) { const s = CT.sets.find((y) => y.part === "1" && y.qs[0].opts.join() === q.opts.join()); if (s) q.pic = s.pic; } });
}
async function boot() {
  try { CFG = { ...CFG, ...(await api("/api/config")) }; } catch { }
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
  if (!expired) try { if (X.dirty) await pushSpace(); if (TH && !TH.done) await saveRun(); await api("/api/progress", { method: "PUT", body: { days: S.days } }); sent = true; } catch { }
  if (sent) S.days = {}; else S.owner = uid();
  setTok(null); S.user = null; CL = []; WAITS = []; CT = null; READY = true; save(); loadSpace(); EX = null; TH = null; hush(); BLOB.forEach((p) => p.then(URL.revokeObjectURL, () => { })); BLOB.clear(); go("");
  toast(expired ? "Phiên đăng nhập hết hạn, mời bạn đăng nhập lại." : "Bạn đã đăng xuất.");
}

const uid = () => (S.user ? String(S.user.id) : null);
const teacher = () => !!S.user && S.user.role === "teacher";
const admin = () => !!S.user && S.user.role === "admin";
const ROLE = { student: "Học viên", teacher: "Giáo viên", admin: "Quản trị" };
const id = () => Math.random().toString(36).slice(2, 9);
/* ---------- Lớp TOEIC của học viên: giữ một bản trên máy, gửi lên máy chủ sau mỗi thay đổi ---------- */
let X, CL = [], WAITS = [], spaceT, EX = null, TH = null;
const newX = () => ({ toeic: false, lv: [], plan: null, words: [], gr: {}, map: {}, tr: [], err: [] });
function loadSpace() { X = { ...newX(), ...(uid() ? read("toeic-space:" + uid(), {}) : {}) }; }
function saveSpace() { if (!uid()) return; X.dirty = true; write("toeic-space:" + uid(), X); clearTimeout(spaceT); spaceT = setTimeout(() => pushSpace().catch((e) => { if (e.status === 401) logout(true); }), 600); }
async function pushSpace() {
  const x = X; x.dirty = false; // sửa thêm trong lúc gửi thì cờ này bật lại
  const { dirty, ...body } = x;
  try { await api("/api/space", { method: "PUT", body: { space: body } }); } catch (e) { x.dirty = true; throw e; }
  if (X === x && uid()) write("toeic-space:" + uid(), X); kiemThuong();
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
// Mỗi mục: [id trên đường dẫn, tên, icon, mô tả, số đếm, màn hình, dữ liệu]
function space(k) {
  const solo = (n, l) => ({ name: n, solo: true, cats: [["", l]] });
  if (k === "thu") return solo("Làm thử", [["cau-hoi", "Làm thử", "ask", CFG.khachCau + " câu Part 5", 0, "thu-cau"], ["the-lat", "Tạo thẻ thử", "cards", "Tối đa " + CFG.khachThe + " thẻ", 0, "thu-the"]]);
  if (k === "home" && admin()) return { name: "Quản trị", sub: "Toàn hệ thống", cats: [["Theo dõi", [["tong-quan", "Tổng quan", "chart", ""], ["nguoi-dung", "Người dùng", "user", ""], ["cac-lop", "Lớp và báo cáo", "book", ""], ["nhat-ky", "Nhật ký", "clock", ""]]], ["Nội dung TOEIC", [["mat-goc", "Mất gốc", "target", "", 0, "goc-ad"], ["cau-hoi", "Câu hỏi", "ask", "", 0, "kho"], ["tu-vung", "Từ vựng", "cards", "", 0, "kho-tu"], ["media", "Âm thanh và hình", "sound", ""], ["de-thi", "Đề thi", "check", ""]]], ["Hệ thống", [["cai-dat", "Cài đặt", "gear", "", 0, "cai-dat-web"], ["linh-vat", "Linh vật", "target", ""], ["ho-so", "Hồ sơ", "user", ""]]]] };
  if (k === "home") return solo("Lớp của bạn", [["lop", "Lớp của bạn", "book", ""], ["linh-vat", "Mèo của bạn", "target", ""], ["ho-so", "Hồ sơ", "user", ""]]);
  if (k === "toeic" && S.user.role === "student" && X.toeic) {
    const kinds = (s) => s[0] === "mat-goc" ? [["nghe-tu", "Nghe từ đơn", "sound"], ["vi-tri", "Tìm vị trí", "target"], ["ngu-phap", "Ngữ pháp nền", "book"]] : [["tu-vung", "Từ vựng", "cards", s[0] === lvl() && CT ? (known() === 8 ? "ok" : 8 - known()) : 0], ["luyen-nghe", "Luyện nghe", "sound"], ["luyen-doc", "Luyện đọc", "book"]];
    return { name: "TOEIC", sub: "Lớp của hệ thống", cats: [
      ["Bắt đầu", [["thong-bao", "Thông báo", "bell", "", 0, "chao"], ["ban-do", "Bản đồ", "map", "Học từ theo truyện"], ["test", "Test thử", "check", "Không bắt buộc", 0, "test-thu"], ["muc-tieu", "Chọn mục tiêu", "target", ""]]],
      ...SYS.filter((s) => X.lv.includes(s[0])).map((s) => [s[2], kinds(s).map(([v, n, ic, b]) => [s[0] + "-" + v, n, ic, s[2], b || 0, v])]),
      ["Của bạn", [["lo-trinh", "Lộ trình", "cal", ""], ["thi", "Thi thử", "clock", ""], ["so-tu", "Từ cần ôn", "mark", "", X.words.filter(isDue).length], ["so-loi", "Sổ lỗi sai", "wrong", "", X.err.length], ["dich", "Dịch", "book", ""]]]] };
  }
  return classSpace(k);
}
const isDue = (w) => w.due && w.due <= TK;

let R = {}, V = {};
const SUBS = { "luyen-nghe": ["part-1", "part-2", "part-3", "part-4", "chep"], "luyen-doc": ["part-5", "part-6", "part-7"], "tu-vung": ["tu-test", "cum-tu"] };
function route() {
  let [sp, ch, sub] = location.hash.slice(2).split("/").map((x) => { try { return decodeURIComponent(x); } catch { return ""; } });
  if (sp === "dat-lai") { R = { land: true, sp: "", reset: ch }; return; }
  if (!S.user && sp !== "thu") { R = { land: true, sp: "" }; return; }
  let s = space(sp || "home");
  if (!s) { sp = "home"; s = space("home"); }
  const all = s.cats.flatMap((c) => c[1]);
  const c = all.find((x) => x[0] === ch) || (s.cls && s.cls.self ? all.find((x) => x[6]) : null) || all[0], view = c[5] || c[0];
  R = { sp: sp || "home", ch: c[0], sub, s, c, item: c[6], v: (SUBS[view] || []).includes(sub) ? sub : view, lv: +(/^\d+/.exec(c[0]) || [450])[0] };
}
const here = () => R.sp + "/" + R.ch;
function go(h) { if (location.hash === "#/" + h || (!h && !location.hash)) { V = {}; render(); } else location.hash = "#/" + h; }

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
const av = (u) => `<span class="av">${u.avatar ? `<img src="${esc(u.avatar)}" alt="">` : initial(u.name)}</span>`;
const short = (n) => esc(n.trim().split(/\s+/).slice(0, 3).map((w) => w[0]).join("").toUpperCase());
function sv(k, label, inner) { return `<button class="sv ${R.sp === k ? "on" : ""}" id="sv-${esc(k)}" data-go="${esc(k)}" title="${esc(label)}" aria-label="${esc(label)}" ${R.sp === k ? 'aria-current="true"' : ""}>${inner}</button>`; }
function shell() {
  const t = teacher(), u = S.user, own = isOwner(R.s.cls);
  $("rail").innerHTML = u && admin() ? sv("home", "Quản trị", "Q") : u ? (!t && X.toeic ? sv("toeic", "Lớp TOEIC", "T") : "") + myClasses().map((c) => sv(c.id, c.name, short(c.name))).join("") + `<button class="sv add" id="sv-add" data-go="home" title="Thêm lớp" aria-label="Thêm lớp">${I.plus}</button>${sv("home/linh-vat", "Mèo của bạn", P.cat)}` : "";
  $("sname").textContent = R.s.name; $("ssub").textContent = R.s.sub || "";
  const topic = (tp) => (own && tp ? `<button class="ic" id="te1-${tp.id}" data-act="edittopic" data-arg="${tp.id}" aria-label="Sửa chủ đề ${esc(tp.name)}" title="Sửa chủ đề">${tp.on === false ? I.off : I.edit}</button><button class="ic" id="ta-${tp.id}" data-act="newitem" data-arg="${tp.id}" aria-label="Thêm mục vào ${esc(tp.name)}" title="Thêm mục">${I.plus}</button>` : "");
  const more = own && !R.s.cls.ended;
  $("chans").innerHTML = R.s.cats.map(([n, l, tp], i) => (more && i === R.s.cats.length - 1 ? `<button class="addt" id="b-topic" data-act="newtopic">${I.plus}Tạo chủ đề</button>` : "") + (n ? `<div class="cat"><span>${esc(n)}</span>${topic(tp)}</div>` : "") + l.map(([c, name, ic, , b, , x]) => `<button class="ch ${R.ch === c ? "on" : ""} ${tp && (tp.on === false || x.on === false) ? "dim" : ""}" id="ch-${c}" data-go="${esc(R.sp)}/${c}" ${R.ch === c ? 'aria-current="page"' : ""}>${I[ic]}${esc(name)}${b ? (b === "ok" ? '<i class="ok">Xong</i>' : b === "an" ? '<i class="ok hid">Đang ẩn</i>' : `<i>${b}</i>`) : ""}</button>`).join("") + (tp && !l.length ? `<button class="ch" id="te-${tp.id}" ${own ? `data-act="newitem" data-arg="${tp.id}"` : "disabled"}>${own ? I.plus + "Thêm mục đầu tiên" : "Chưa có mục nào"}</button>` : "")).join("");
  $("me").innerHTML = (u ? `<button class="who" id="b-who" data-go="home/ho-so">${av(u)}<div><b>${esc(u.name)}</b><span class="r">${ROLE[u.role]}</span></div></button>` : "") + themeBtn("b-th");
  $("tools").innerHTML = chipHTML() + (R.s.solo ? themeBtn("b-th2") + (u ? `<button class="ic" id="b-pro" data-go="home/ho-so" aria-label="Hồ sơ" title="Hồ sơ">${av(u)}</button>` : `<button class="btn" id="b-back" data-go="">Về trang chủ</button><button class="btn pri" id="b-up" data-act="register">Đăng ký</button>`) : "");
  $("title").innerHTML = I[R.c[2]] + esc(R.c[1]); $("desc").textContent = R.c[3] || "";
  $("menu").hidden = !u;
  document.title = R.c[1] + " · " + R.s.name;
}

/* ---------- Các mảnh dùng lại ---------- */
const empty = (ic, t, p, btn = "") => `<div class="empty">${I[ic]}<b>${t}</b><p>${p}</p>${btn ? `<div class="row">${btn}</div>` : ""}</div>`;
const btn = (idn, act, label, cls = "", arg = "") => `<button type="button" class="btn ${cls}" id="${idn}" data-act="${act}" data-arg="${esc(arg)}">${label}</button>`;
const link = (idn, to, label, cls = "") => `<button type="button" class="btn ${cls}" id="${idn}" data-go="${esc(to)}">${label}</button>`;
const seg = (l, cur, act, label) => `<div class="seg wide" role="group" aria-label="${label}">${l.map((x) => `<button type="button" id="sg-${act}-${esc(x[0]) || "all"}" data-act="${act}" data-arg="${esc(x[0])}" aria-pressed="${String(cur) === String(x[0])}">${x[1]}</button>`).join("")}</div>`;
const chips = (l, cur, act, label) => `<div class="chips" role="group" aria-label="${label}">${l.map((x, i) => `<button type="button" id="cp-${act}-${i}" data-act="${act}" data-arg="${esc(x[0])}" aria-pressed="${String(cur) === String(x[0])}">${x[1]}</button>`).join("")}</div>`;
const sw = (idn, ch, on, label, arg = "") => `<label class="sw"><input type="checkbox" id="${idn}" data-ch="${ch}" data-arg="${esc(arg)}" ${on ? "checked" : ""}><i></i><span>${label}</span></label>`;
function flash(list, foot) {
  const i = Math.min(V.ci || 0, list.length - 1), c = list[i];
  return `<button class="card" id="card" data-act="flip" aria-label="Lật thẻ, thẻ ${i + 1} trên ${list.length}"><span class="flip"><span class="face"><small>${i + 1}/${list.length}</small><strong>${esc(c[0])}</strong>${c[2] ? `<small>${esc(c[2])}</small>` : ""}<small>Bấm để xem nghĩa</small></span><span class="face b"><strong>${esc(c[1])}</strong>${c[3] ? `<span lang="en">${esc(c[3])}</span>` : ""}${c[4] ? `<span class="vi">${esc(c[4])}</span>` : ""}</span></span></button>
  <div class="row">${btn("b-prev", "prev", "Trước")}<button class="btn" id="b-say" data-act="say" data-arg="${esc(c[0])}">${I.sound}Nghe</button>${foot}${btn("b-next", "next", "Sau")}</div>`;
}
const shuffle = (a) => { a = [...a]; for (let i = a.length - 1; i > 0; i--) { const j = Math.floor(Math.random() * (i + 1)); [a[i], a[j]] = [a[j], a[i]]; } return a; };
const meanings = (cards) => new Set(cards.map((c) => c[1].trim().toLowerCase())).size;
function makeQuiz(cards, n) { // thẻ: [từ, nghĩa, ví dụ]
  return shuffle(cards).slice(0, n).map((c) => {
    const seen = new Set([c[1].trim().toLowerCase()]);
    const wrong = shuffle(cards).filter((x) => { const m = x[1].trim().toLowerCase(); return !seen.has(m) && seen.add(m); }).slice(0, 3);
    const opts = shuffle([c, ...wrong]).map((x) => x[1]);
    return { k: "tn", q: `“${c[0]}” nghĩa là gì?`, opts, ans: opts.indexOf(c[1]), ex: c[2] ? `Ví dụ: ${c[2]}` : `${c[0]} = ${c[1]}`, pt: 1 };
  });
}
// Hình của câu hỏi: tên hình vẽ sẵn, hoặc mã hình tải lên (được nạp sau khi vẽ xong)
function picHTML(v) {
  if (!v) return ""; if (v === "room") return P.room; if (v === "office") return P.office; if (P.has(v)) return `<div class="pic1">${P.art(v)}</div>`;
  const m = MEDIA[v]; return `<img class="art" alt="Hình của câu hỏi" data-file="${esc(m ? m.file : v)}">`;
}
const hydrate = () => document.querySelectorAll("img[data-file]:not([src])").forEach((e) => { e.src = "data:,"; fileURL(e.dataset.file).then((u) => { e.src = u; }, () => { e.alt = "Không tải được hình"; }); });
const docHTML = (q) => q.doc.split(/\n=====\n/).map((t) => `<div class="doc">${esc(t).replace(/\((\d)\)/g, (m, n) => { if (!q.blank && !q.fill) return m; const f = q.fill && q.fill[n - 1]; return `<mark class="${+n === q.blank ? "on" : ""}">${f ? esc(f) : `(${n})`}</mark>`; })}</div>`).join("");
const script = (l) => l.map(([w, t]) => `<p>${w ? `<b>${esc(w)}:</b> ` : ""}${esc(t)}</p>`).join("");
// q: { q, opts, ans, ex } và tùy chọn: say, au, pic, doc, blank, hide (ẩn chữ đáp án), pics (đáp án là hình), script, part, type, id
function question(q, pickd, i, n, o = {}) {
  const d = pickd !== undefined, nghe = q.hide && q.part === "Part 2" && !d;
  return `<div class="quiz"><small>Câu ${i + 1}/${n}${q.part && o.tag ? ` · ${esc(q.part)}` : ""}</small>${o.time || ""}${picHTML(q.pic)}${q.doc ? docHTML(q) : ""}${q.say || q.au ? player(q) : ""}<p class="q">${nghe ? "Nghe câu hỏi, chọn câu trả lời" : esc(q.q)}</p><div class="opts ${q.pics ? "pics" : ""}">${q.opts.map((x, k) => `<button id="o-${k}" data-act="answer" data-arg="${k}" ${d ? "disabled" : ""} class="${d ? (k === q.ans ? "y" : k === pickd ? "n" : "") : ""}"><b>${"ABCD"[k]}</b><span>${q.pics ? (q.hinh ? picHTML(q.hinh[k]) : P.art(x)) + (d ? esc(x) : "") : q.hide && !d ? "Nghe để chọn" : esc(x)}</span>${d && k === q.ans ? "<em>Đáp án đúng</em>" : d && k === pickd ? "<em>Bạn chọn</em>" : ""}</button>`).join("")}</div>${d ? explain(q, pickd) + (o.more || "") : ""}<div class="row">${o.back && i ? btn("q-back", "qback", "Câu trước") : ""}${!d && o.foot ? o.foot : ""}${d && o.next !== false ? btn("q-next", "qnext", i === n - 1 ? "Xem kết quả" : "Câu tiếp", "pri") : ""}</div></div>`;
}
const explain = (q, p) => `<div class="exp" role="status"><b>${p === q.ans ? "Đúng." : p === -1 ? "Chưa trả lời." : "Chưa đúng."}</b> ${esc(q.ex || "")}</div>${q.script ? `<details class="exp"><summary>Xem lời thoại</summary>${script(q.say)}</details>` : ""}`;
const result = (ok, n, txt, b) => `<div class="empty kq">${n && ok / n >= .7 ? `<div class="phao" aria-hidden="true">${"<i></i>".repeat(14)}</div>` : ""}<div class="saos" aria-hidden="true">${[.4, .7, 1].map((m) => `<svg viewBox="0 0 24 24" class="${n && ok / n >= m ? "on" : ""}"><path d="m12 2 3 6.500 7 .800-5.200 4.800 1.400 7L12 17.600 5.800 21l1.400-7L2 9.300l7-.800z"/></svg>`).join("")}</div><div class="score">${ok}/${n}</div><p>${txt}</p><div class="row">${b}</div></div>`;
const praise = (ok, n) => (ok === n ? "Đúng hết. Rất tốt!" : ok / n >= .7 ? "Khá lắm. Xem lại câu sai để nhớ lâu hơn." : "Xem lại câu sai rồi thử lần nữa nhé.");
function runQuiz(again, o) {
  const z = V.quiz;
  if (z.i < z.qs.length) return question(z.qs[z.i], z.picks[z.i], z.i, z.qs.length, o);
  const ok = z.qs.filter((q, i) => q.ans === z.picks[i]).length;
  return result(ok, z.qs.length, praise(ok, z.qs.length), again);
}
const back = () => link("b-hub", here(), "Quay lại");

/* ---------- Trình phát: đọc bằng giọng của trình duyệt, hoặc phát tệp âm thanh ---------- */
let RATE = 1, PL = null, SRC = null;
const MEDIA = {}; // hình và âm thanh trong kho: { mã: { kind, file, text, voice } }
const player = (q) => { SRC = q; return `<div class="player">${btn("b-play", "play", playText(), "pri")}${btn("b-b5", "back5", "Lùi 5 giây")}<div class="seg" role="group" aria-label="Tốc độ">${[.75, 1, 1.25].map((x) => `<button type="button" id="r-${x * 100}" data-act="rate" data-arg="${x}" aria-pressed="${RATE === x}">${String(x).replace(".", ",")}×</button>`).join("")}</div><div class="bar pl"><i id="pl-bar" style="width:${plPos()}%"></i></div></div>`; };
const playText = () => I.sound + (PL && PL.on ? "Dừng" : PL && PL.key === srcKey(SRC) && (PL.i || (PL.el && PL.el.currentTime)) ? "Nghe tiếp" : "Nghe");
const srcKey = (q) => (q ? JSON.stringify([q.say, q.au]) : "");
const est = (s) => (s.t.length / 14 + .5) / RATE;
function plPos() {
  if (!PL) return 0; if (PL.el) return PL.el.duration ? PL.el.currentTime / PL.el.duration * 100 : 0;
  const all = PL.segs.reduce((a, s) => a + est(s), 0), done = PL.segs.slice(0, PL.i).reduce((a, s) => a + est(s), 0);
  return Math.min(100, (done + (PL.on && PL.i < PL.segs.length ? Math.min(est(PL.segs[PL.i]), (Date.now() - PL.t0) / 1000) : 0)) / all * 100);
}
function plPaint() { const b = $("pl-bar"), p = $("b-play"); if (b) b.style.width = plPos() + "%"; if (p && SRC) p.innerHTML = playText(); }
function hush() { const p = PL; PL = null; if (p) { p.on = false; clearTimeout(p.wd); if (p.el) p.el.pause(); } if (window.speechSynthesis) speechSynthesis.cancel(); }
function segsOf(say, lang = "en-US") {
  const names = [...new Set(say.map((l) => l[0]))], letter = (x) => /^[A-D]$/.test(x), many = names.length > 1;
  return say.flatMap(([w, t]) => (letter(w) ? [w + ". " + t] : t.match(/[^.!?]+[.!?]*\s*/g) || [t]).filter((x) => x.trim()).map((x) => ({ t: x, lang, pitch: many && !letter(w) && w ? (w === "Nam" ? .7 : 1.2) : 1 })));
}
// Âm thanh của câu: tệp trong lớp ({id, name}), mục trong kho âm thanh, hoặc lời đọc
async function start(q, end) {
  hush(); const p = PL = { key: srcKey(q), i: 0, on: true, end }; let f = q.au && typeof q.au === "object" ? q.au.id : "", m = typeof q.au === "string" && MEDIA[q.au];
  if (m && m.file) f = m.file;
  if (f) {
    try { const u = await fileURL(f); if (PL !== p) return; p.el = new Audio(u); p.el.playbackRate = RATE; p.el.onended = () => fin(p); if (p.on) await p.el.play(); } catch (e) { if (PL !== p) return; p.on = false; plPaint(); toast(e.message || "Không phát được âm thanh."); if (end) end(); }
    return plPaint();
  }
  p.segs = m ? segsOf([["", m.text]], m.voice) : segsOf(q.say || [], q.lang);
  if (!window.speechSynthesis || !p.segs.length) { PL = null; toast("Trình duyệt này không đọc được."); if (end) end(); return; }
  speak(p); plPaint();
}
function fin(p) { if (PL !== p) return; PL = null; plPaint(); if (p.end) p.end(); }
function speak(p) {
  if (p.i >= p.segs.length) return fin(p);
  const s = p.segs[p.i], tok = p.tok = {}, u = new SpeechSynthesisUtterance(s.t); u.lang = s.lang; u.rate = RATE; u.pitch = s.pitch; p.t0 = Date.now();
  const v = speechSynthesis.getVoices().find((x) => x.lang.replace("_", "-") === s.lang); if (v) u.voice = v;
  const next = () => { if (PL !== p || p.tok !== tok || !p.on) return; clearTimeout(p.wd); p.i++; speak(p); };
  u.onend = next; u.onerror = next; clearTimeout(p.wd); p.wd = setTimeout(next, est(s) * 2500 + 5000); // có máy không báo khi đọc xong
  speechSynthesis.speak(u);
}
function toggle(q) {
  if (!PL || PL.key !== srcKey(q)) return start(q);
  PL.on = !PL.on; if (PL.el) PL.on ? PL.el.play() : PL.el.pause(); else { PL.tok = null; speechSynthesis.cancel(); clearTimeout(PL.wd); if (PL.on) speak(PL); } plPaint();
}
const sayWord = (t, lang) => start({ say: [["", t]], lang });

/* ---------- Đồng hồ chung, chạy nửa giây một lần ---------- */
const mmss = (s) => Math.floor(s / 60) + ":" + String(Math.floor(s % 60)).padStart(2, "0");
const TICK = [];
setInterval(() => { if (PL && PL.on) { const b = $("pl-bar"); if (b) b.style.width = plPos() + "%"; } TICK.forEach((f) => f()); }, 500);

/* ---------- Vẽ trang ---------- */
const VIEW = {}, ACT = {}, CH = {}, SUB = {}, DEF = {};
function render() {
  const f = document.activeElement && document.activeElement.id;
  route(); SRC = null;
  document.body.classList.toggle("out", !!R.land); document.body.classList.toggle("on", !R.land); document.body.classList.toggle("guest", !S.user); document.body.classList.toggle("home", !!R.s && !!R.s.solo);
  if (R.land) { landing(); CUON.hen(); document.title = "TOEIC mỗi ngày"; paintTheme(); if (R.reset && !$("dlg").open) popup("reset", R.reset); sauVe(); return; }
  if (!READY) { const s = { name: "Lớp của bạn", solo: true, cats: [["", [["lop", "Lớp của bạn", "book", ""]]]] }; R = { ...R, sp: "home", s, ch: "lop", v: "lop", c: s.cats[0][1][0] }; document.body.classList.add("home"); }
  shell(); paintTheme(); const fid = FID; FID = "v";
  $("view").innerHTML = `<div class="in ${(V.wide = false, "")}">${READY ? VIEW[R.v]() : LERR ? empty("wrong", "Chưa tải được lớp của bạn", esc(LERR), btn("b-boot", "boot", "Thử lại", "pri")) : '<p class="lead" role="status">Đang tải lớp của bạn…</p>'}</div>`;
  FID = fid; $("view").firstChild.classList.toggle("wide", !!V.wide); hydrate();
  if (f && $(f) && !$(f).disabled) $(f).focus({ preventScroll: true });
  const vt = location.hash; $("view").classList.toggle("moi", vt !== VT); VT = vt; sauVe();
}
let VT = null; // đường dẫn của lần vẽ trước: chỉ chạy chuyển động vào trang khi đổi trang
Object.assign(VIEW, {
  lop() {
    const l = myClasses(), t = teacher(), n = esc(S.user.name.trim().split(" ").pop());
    const tag = (c) => (c.suspended ? "Đang bị tạm khóa" : c.ended ? "Đã kết thúc" : isOwner(c) && !c.self ? (c.waiting.length ? c.waiting.length + " người chờ duyệt" : "Mã " + esc(c.code)) : "Vào lớp");
    const tiles = (!t && X.toeic ? `<button class="tile" id="c-toeic" data-go="toeic"><i class="bia">${BIA[1]}</i><b>TOEIC</b><span>Lớp của hệ thống. ${X.lv.length ? "Đang học " + SYS.filter((s) => X.lv.includes(s[0])).map((s) => s[2].toLowerCase()).join(", ") + "." : "Chưa chọn mục tiêu."}</span><em>Vào học</em></button>` : "") + l.map((c) => `<button class="tile" id="c-${c.id}" data-go="${c.id}"><i class="bia">${biaOf(c.id)}</i><b>${esc(c.name)}</b><span>${c.self ? "Lớp tự học" : isOwner(c) ? c.members.length + " học viên" : "Giáo viên " + esc(c.ownerName)} · ${items(c).length} mục${c.desc ? `<br>${esc(c.desc.slice(0, 90))}` : ""}</span><em class="${c.ended || c.suspended ? "m" : ""}">${tag(c)}</em></button>`).join("");
    if (t) return `<h2>Chào ${n}</h2><p class="lead">Tạo lớp, dựng chủ đề và mục, rồi gửi mã cho học viên.</p>` + (S.user.pending ? empty("clock", "Tài khoản đang chờ duyệt", "Quản trị viên duyệt xong thì bạn tạo lớp được.", btn("b-boot", "boot", "Kiểm tra lại")) : l.length ? `<div class="tiles">${tiles}</div><div class="row">${btn("b-new", "newclass", "Tạo lớp mới", "pri")}</div>` : empty("book", "Bạn chưa có lớp nào", "Lớp đầu tiên chỉ cần một cái tên. Nội dung thêm sau cũng được.", btn("b-new", "newclass", "Tạo lớp", "pri")));
    return `<h2>Chào ${n}</h2><p class="lead">${tiles ? "Rê chuột vào mép trái để đổi lớp nhanh." : "Bạn chưa vào lớp nào. Tham gia lớp TOEIC để bắt đầu."}</p>` + (X.toeic ? "" : `<div class="hero" style="margin-bottom:16px"><div><h2>Lớp TOEIC</h2><p>Test thử, chọn mục tiêu từ mất gốc đến 900 điểm, rồi học theo từng Part.</p></div>${btn("b-toeic", "jointoeic", "Tham gia lớp")}</div>`) + (tiles ? `<div class="tiles">${tiles}</div>` : "") +
      (WAITS.length ? `<h3>Đang chờ giáo viên duyệt</h3><div class="list">${WAITS.map((w) => `<div class="item">${I.clock}<span><b>${esc(w.name)}</b><small>Giáo viên ${esc(w.ownerName)}</small></span>${btn("wx-" + w.id, "unwait", "Hủy yêu cầu", "", w.id)}</div>`).join("")}</div>` : "") +
      `<div class="two" style="margin-top:28px"><div class="panel"><h3>Vào lớp của giáo viên</h3><form id="jf" class="form" style="gap:8px"><div class="join"><input id="jcode" name="code" maxlength="6" placeholder="Mã 6 ký tự" aria-label="Mã lớp" autocomplete="off"><button class="btn pri" id="jok">Vào lớp</button></div><p class="err" id="jerr" role="alert"></p><small class="note" style="margin:0">Giáo viên xem mã ở mục Học viên trong lớp.</small></form></div><div class="panel"><h3>Tự học bằng tài liệu của bạn</h3><p class="note" style="margin-top:12px;font-size:15px">Tạo chủ đề, thẻ lật và test nhanh cho riêng mình.</p><div class="row">${btn("b-self", "newclass", "Tạo lớp tự học", "", "self")}</div></div></div>`;
  },
  "ho-so"() {
    const u = S.user, row = (ic, t, d, b) => `<div class="item">${ic}<span><b>${t}</b><small>${d}</small></span>${b}</div>`;
    return `<h2>Hồ sơ</h2><p class="lead">Tài khoản ${ROLE[u.role].toLowerCase()}</p><div class="hero pro">${av(u)}<div><h2>${esc(u.name)}</h2><p>${esc(u.email)}</p></div><label class="btn" for="p-av" tabindex="0">Đổi ảnh</label><input type="file" id="p-av" data-ch="avatar" accept="image/*" class="vh" tabindex="-1">${u.avatar ? btn("p-avx", "noavatar", "Bỏ ảnh") : ""}</div><div class="list" style="margin-top:16px">` +
      row(I.user, "Họ tên và email", "Tên này hiện trong lớp và bảng điểm", btn("p-ed", "editme", "Sửa")) +
      (admin() ? "" : row(I.bell, "Nhắc học mỗi ngày", CFG.email ? (u.remind ? `Gửi email lúc ${u.remind} nếu hôm đó bạn chưa học` : "Đang tắt") : "Web chưa bật gửi email nên chưa nhắc được", CFG.email ? `<form id="nhac" class="join"><input type="time" name="t" aria-label="Giờ nhắc" value="${esc(u.remind || "20:00")}"><button class="btn" id="nhacok">${u.remind ? "Lưu giờ" : "Bật nhắc"}</button>${u.remind ? btn("nhacx", "noremind", "Tắt") : ""}</form>` : "")) +
      row(dark() ? I.moon : I.sun, "Giao diện", `Đang dùng nền ${dark() ? "tối" : "sáng"}`, btn("p-th", "theme", dark() ? "Chuyển sang sáng" : "Chuyển sang tối")) + row(I.lock, "Mật khẩu", "Đổi xong, các máy khác phải đăng nhập lại", btn("b-pass", "pass", "Đổi mật khẩu")) + row(I.out, "Đăng xuất", admin() ? "Thoát khỏi máy này" : "Tiến độ học vẫn được giữ trên tài khoản", btn("b-out", "logout", "Đăng xuất")) +
      (admin() ? "" : row(I.x, "Xóa tài khoản", teacher() ? "Xóa cả lớp và tài liệu bạn đã tạo" : "Xóa cả tiến độ, điểm và lớp tự học", btn("b-delme", "delme", "Xóa tài khoản", "bad"))) + `</div>${admin() ? "" : `<div class="row">${link("p-back", "home", "Về lớp của bạn")}</div>`}`;
  },
  /* --- Khách làm thử --- */
  "thu-cau"() {
    const n = Math.min(CFG.khachCau, Q.length), z = V.quiz || (V.quiz = { qs: Q.map((_, i) => Q[(i + dayN) % Q.length]).slice(0, n).map(([q, opts, ans, ex]) => ({ q, opts, ans, ex })), i: 0, picks: [] });
    return guestTabs() + `<h2>Làm thử Part 5</h2><p class="lead">Điền từ vào câu. Chọn xong có giải thích ngay.</p>` + runQuiz(btn("z-re", "requiz", "Làm lại") + (S.user ? "" : btn("p-up", "register", "Đăng ký để học tiếp", "pri")));
  },
  "thu-the"() {
    const l = GUEST;
    return guestTabs() + `<h2>Tạo thẻ lật thử</h2><p class="lead">Nhập tối đa ${CFG.khachThe} thẻ, mỗi dòng một từ và nghĩa. Thẻ chỉ giữ trong lần mở trang này.</p>` + (l.length && !V.edit ? flash(l, "") + `<div class="row">${btn("b-edit", "edit", "Sửa thẻ")}${btn("p-up", "register", "Đăng ký để lưu bộ thẻ", "pri")}</div>` : `<form id="gthe" class="form"><div class="f"><label for="gt">Thẻ của bạn</label><textarea id="gt" name="t" style="min-height:220px" placeholder="invoice - hóa đơn&#10;budget - ngân sách">${esc(l.map((c) => c.slice(0, 2).join(" - ")).join("\n"))}</textarea></div><p class="err" id="gterr" role="alert"></p><div><button class="btn pri" id="gtok">Tạo thẻ</button></div></form>`);
  },
});
let GUEST = [];
const guestTabs = () => `<div class="seg wide">${[["cau-hoi", "Làm câu hỏi"], ["the-lat", "Tạo thẻ lật"]].map((x) => `<button id="gt-${x[0]}" data-go="thu/${x[0]}" aria-pressed="${R.ch === x[0]}">${x[1]}</button>`).join("")}</div>`;
// Đọc danh sách thẻ: mỗi dòng "từ - nghĩa - ví dụ", hoặc dán hai, ba cột từ Excel
function parseCards(t) {
  return t.split("\n").map((l) => l.trim()).filter(Boolean).map((l, i) => { const p = (l.includes("\t") ? l.split("\t") : l.split(/\s[-–—]\s/)).map((x) => x.trim()); if (!p[0] || !p[1]) throw Error(`Dòng ${i + 1} chưa đúng dạng “từ - nghĩa” (có dấu cách hai bên gạch).`); if (p[0].length > 300 || p[1].length > 500) throw Error(`Dòng ${i + 1} dài quá.`); return [p[0], p[1], p.slice(2).join(" - ").slice(0, 500)]; });
}

/* ---------- Hộp thoại ---------- */
const mail = (v) => { if (!/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(v)) throw Error("Email chưa đúng định dạng."); };
Object.assign(DEF, {
  login: { t: "Đăng nhập", ok: "Đăng nhập", f: [["email", "Email", "email", "email"], ["password", "Mật khẩu", "password", "current-password"]], alt: [["forgot", "Quên mật khẩu?"], ["register", "Chưa có tài khoản? Đăng ký"]],
    async go(v) { if (!v.email || !v.password) throw Error("Bạn nhập email và mật khẩu nhé."); await signed(await api("/api/auth/login", { method: "POST", body: v })); toast("Đăng nhập thành công."); } },
  register: { t: "Tạo tài khoản", ok: "Đăng ký", f: [["role"], ["name", "Họ và tên", "text", "name"], ["email", "Email", "email", "email"], ["password", "Mật khẩu (từ 6 ký tự)", "password", "new-password"]], alt: [["login", "Đã có tài khoản? Đăng nhập"]],
    async go(v) {
      if (!v.name.trim()) throw Error("Bạn nhập họ tên nhé."); mail(v.email); if (v.password.length < 6) throw Error("Mật khẩu cần ít nhất 6 ký tự.");
      await signed(await api("/api/auth/register", { method: "POST", body: v })); toast("Tạo tài khoản thành công.");
    } },
  forgot: { t: "Quên mật khẩu", ok: "Gửi đường dẫn", f: [["email", "Email đã đăng ký", "email", "email"]], hint: "Đường dẫn đặt lại mật khẩu dùng được trong 30 phút.", alt: [["login", "Về đăng nhập"]],
    async go(v) { mail(v.email); await api("/api/auth/forgot", { method: "POST", body: v }); toast("Nếu email này đã đăng ký, đường dẫn đang được gửi tới hộp thư."); } },
  reset: { t: "Đặt mật khẩu mới", ok: "Lưu mật khẩu", f: [["password", "Mật khẩu mới (từ 6 ký tự)", "password", "new-password"]], shut: () => history.replaceState(null, "", "#/"),
    async go(v, token) { if (v.password.length < 6) throw Error("Mật khẩu cần ít nhất 6 ký tự."); const r = await api("/api/auth/reset", { method: "POST", body: { token, password: v.password } }); history.replaceState(null, "", "#/"); await signed(r); toast("Đã đặt mật khẩu mới."); } },
  pass: { t: "Đổi mật khẩu", ok: "Đổi mật khẩu", f: [["old", "Mật khẩu hiện tại", "password", "current-password"], ["password", "Mật khẩu mới (từ 6 ký tự)", "password", "new-password"]],
    async go(v) { if (v.password.length < 6) throw Error("Mật khẩu mới cần ít nhất 6 ký tự."); setTok((await api("/api/me/password", { method: "PUT", body: v })).token); toast("Đã đổi mật khẩu."); } },
  editme: { t: "Sửa hồ sơ", ok: "Lưu", f: () => [["name", "Họ và tên", "text", "name", "", S.user.name], ["email", "Email", "email", "email", "", S.user.email], ["password", "Mật khẩu hiện tại (chỉ cần khi đổi email)", "password", "current-password"]],
    async go(v) { if (!v.name.trim()) throw Error("Bạn nhập họ tên nhé."); mail(v.email); S.user = (await api("/api/me", { method: "PATCH", body: v })).user; render(); toast("Đã lưu hồ sơ."); } },
  delme: { t: "Xóa tài khoản", ok: "Xóa vĩnh viễn", bad: true, hint: "Mọi dữ liệu học của bạn bị xóa và không lấy lại được.", f: [["password", "Nhập mật khẩu để xác nhận", "password", "current-password"]],
    async go(v) { await api("/api/me", { method: "DELETE", body: v }); S.days = {}; drop("toeic-space:" + uid()); X.dirty = false; X = newX(); setTok(null); S.user = null; CL = []; CT = null; save(); go(""); toast("Đã xóa tài khoản."); } },
});
async function signed(r) { setTok(r.token); S.user = r.user; if (S.owner && S.owner !== uid()) S.days = {}; delete S.owner; loadSpace(); READY = false; try { await sync(); } catch (e) { LERR = e.message; } go("home"); }
let FID = "v"; // mã trường trên trang bắt đầu bằng v, trong hộp thoại bằng i, để không trùng nhau
// Trường: [tên, nhãn, kiểu, autocomplete, gợi ý, giá trị, lựa chọn]
function field([k, l, t, ac, ph, val = "", opts]) {
  if (k === "role") return `<fieldset class="f"><legend>Bạn là</legend><div class="kinds"><label><input type="radio" name="role" id="i-hv" value="student" checked>${I.user}<span>Học viên<small>Học lớp TOEIC có sẵn, vào lớp giáo viên, tự tạo bài</small></span></label><label><input type="radio" name="role" id="i-gv" value="teacher">${I.book}<span>Giáo viên<small>${CFG.duyetGV ? "Tạo lớp và soạn bài. Cần quản trị viên duyệt trước" : "Tạo lớp, soạn bài giảng, giao bài và chấm điểm"}</small></span></label></div></fieldset>`;
  if (t === "html") return l;
  if (t === "check") return `<label class="sw"><input type="checkbox" name="${k}" id="${FID}-${k}" value="1" ${val ? "checked" : ""}><i></i><span>${l}</span></label>`;
  if (t === "radio") return `<fieldset class="f"><legend>${l}</legend><div class="kinds">${opts.map(([v, a, b, ic], i) => `<label><input type="radio" name="${k}" id="${FID}-${k}${i}" value="${esc(v)}" ${String(v) === String(val) || (val === "" && !i) ? "checked" : ""}>${ic ? I[ic] : ""}<span>${a}${b ? `<small>${b}</small>` : ""}</span></label>`).join("")}</div></fieldset>`;
  return `<div class="f"><label for="${FID}-${k}">${l}</label>${t === "select" ? `<select id="${FID}-${k}" name="${k}">${opts.map(([v, a]) => `<option value="${esc(v)}" ${String(v) === String(val) ? "selected" : ""}>${esc(a)}</option>`).join("")}</select>` : t === "area" ? `<textarea id="${FID}-${k}" name="${k}" placeholder="${esc(ph)}" maxlength="${opts || 5000}">${esc(val)}</textarea>` : `<input id="${FID}-${k}" name="${k}" type="${t}" autocomplete="${ac || "off"}" placeholder="${esc(ph || "")}" value="${esc(val)}" maxlength="${opts || 200}" ${t === "number" ? 'inputmode="numeric"' : ""}>`}</div>`;
}
function popup(kind, arg, why) {
  FID = "i"; const D = DEF[kind], d = $("dlg"), shut = () => { d.close(); if (D.shut) D.shut(); };
  if (kind === "register" && !CFG.dangKy) return toast("Web đang tạm ngừng nhận đăng ký mới.");
  d.className = D.wide ? "wide" : "";
  d.innerHTML = `<button class="ic x" id="dx" aria-label="Đóng">${I.x}</button><h2 id="dt">${typeof D.t === "function" ? D.t(arg) : D.t}</h2>${why ? `<p class="lead" style="margin-bottom:0">${esc(why)}</p>` : ""}<form id="df" novalidate>${(typeof D.f === "function" ? D.f(arg) : D.f).map(field).join("")}${D.hint ? `<small class="note" style="margin:0">${typeof D.hint === "function" ? D.hint(arg) : D.hint}</small>` : ""}<p class="err" id="derr" role="alert"></p>${D.ok ? `<button class="btn ${D.bad ? "bad" : "pri"}" id="dok">${typeof D.ok === "function" ? D.ok(arg) : D.ok}</button>` : ""}</form>${(D.alt || []).map((a, i) => `<button class="link" id="dalt${i}">${a[1]}</button>`).join("")}`;
  if (!d.open) d.showModal();
  const first = d.querySelector("form input:not([type=radio]):not([type=checkbox]):not([type=file]),form select,form textarea"); if (first) first.focus();
  $("dx").onclick = shut; d.oncancel = () => { if (D.shut) D.shut(); };
  (D.alt || []).forEach((a, i) => { $("dalt" + i).onclick = () => { if (D.shut) D.shut(); popup(a[0], null, why); }; });
  if (D.on) D.on(d, arg);
  $("df").onsubmit = async (e) => {
    e.preventDefault(); $("derr").textContent = ""; const b = $("dok"); if (b) b.disabled = true;
    try { if (await D.go(Object.fromEntries(new FormData(e.target)), arg, e.target) !== false) d.close(); else if (b) b.disabled = false; } catch (x) { $("derr").textContent = x.message; if (b) b.disabled = false; }
  };
}
// Nhập từ Excel: ô chọn tệp, tệp mẫu tải về, và ô dán. Tệp .xlsx được máy chủ đổi thành bảng chữ.
const bangTu = (rows) => rows.map((r) => r.map((c) => (/[\t\n"]/.test(c) ? '"' + c.replace(/"/g, '""') + '"' : c)).join("\t")).join("\n");
const importField = (mau, hint, ph, max = 2000000) => [["_mau", `<div class="mau1">${I.file}<span><b>Chưa có tệp?</b><small>Tải tệp mẫu về, điền theo rồi chọn lại ở dưới.</small></span><a class="btn" href="mau/${mau}" download id="i-mau">Tải mẫu Excel</a></div>`, "html"], ["file", "Tệp Excel (.xlsx) hoặc CSV", "file"], ["t", hint, "area", "", ph, "", max]];
const importOn = () => { $("i-file").accept = ".xlsx,.csv,.tsv,.txt"; $("i-file").onchange = async (e) => { const f = e.target.files[0]; if (!f) return; const ok = $("dok"); $("derr").textContent = ""; ok.disabled = true; try { if (/\.xlsx$/i.test(f.name)) { if (f.size > 5242880) throw Error("Tệp Excel tối đa 5 MB."); $("i-t").value = bangTu((await (await call("/api/doc-excel", { method: "POST", body: f, headers: { "Content-Type": "application/octet-stream" } })).json()).rows); } else if (/\.xls$/i.test(f.name)) throw Error("Đây là Excel đời cũ (.xls). Bạn lưu lại dạng .xlsx rồi chọn lại nhé."); else $("i-t").value = (await f.text()).replace(/^\ufeff/, ""); } catch (x) { if (x.status === 401) return logout(true); $("derr").textContent = x.message; } ok.disabled = false; }; };
let toastT;
function toast(t) { const e = $("toast"); e.textContent = t; e.classList.add("on"); clearTimeout(toastT); toastT = setTimeout(() => e.classList.remove("on"), 3200); }
const copyText = (t, ok) => navigator.clipboard.writeText(t).then(() => toast(ok), () => toast("Không chép được, bạn chép tay nhé."));

/* ---------- Trang chủ: trò tìm mèo, bậc điểm, câu thử ---------- */
const HIDE = [["on top of the shelf", "trên nóc kệ"], ["on the table", "trên bàn"], ["under the table", "dưới bàn"], ["on the chair", "trên ghế"], ["in the box", "trong thùng"]];
const G = { at: 3, seek: false };
function game(hint, chu) {
  $("l-phong").classList.toggle("tim", G.seek); HIDE.forEach((_, i) => { $("g-" + i).disabled = !G.seek; });
  const t = $("g-text"); t.textContent = chu || "The cat is " + HIDE[G.at][0] + "."; t.lang = chu ? "vi" : "en"; document.querySelector(".l-play").hidden = !!chu;
  $("g-next").hidden = G.seek || G.tron; $("g-hint").textContent = hint;
}
const LOI_CHOI = "Nghe câu tiếng Anh rồi bấm chỗ mèo trốn";
function landing() {
  if ($("l-steps").innerHTML) return;
  document.querySelector(".l-play").innerHTML = I.sound; game(LOI_CHOI, "Trốn tìm bằng tiếng Anh"); stepTo(0); tryQ(); town(0); CUON.mo();
}
function stepTo(n) {
  $("l-steps").innerHTML = SYS.map((s, i) => `<button class="l-step ${i === n ? "on" : ""}" id="ls-${i}" style="--n:${i}" data-act="lstep" data-arg="${i}" aria-pressed="${i === n}">${s[1]}</button>`).join("");
  $("l-what").innerHTML = `<b>${SYS[n][2]}:</b> ${SYS[n][3]}`;
}
const TRY = { q: "The meeting has been ___ until next Monday.", opts: ["postpone", "postponed", "postponing"], ans: 1, ex: "Sau “has been” cần V3, vì cuộc họp bị hoãn." };
function tryQ(p) { $("l-try").innerHTML = question(TRY, p, 0, 1).replace("<small>Câu 1/1</small>", "<small>Part 5, thử một câu</small>").replace(/data-act="answer"/g, 'data-act="ltry"').replace(/id="o-/g, 'id="lo-').replace(/<button type="button" class="btn pri" id="q-next".*?<\/button>/, '<button class="btn pri" id="l-more" data-go="thu">Làm thử 5 câu</button>'); }

// Paw Town thu nhỏ: chọn chương, bấm đồ vật để nghe tên
function town(n) {
  const c = TRUYEN.CHUONG[n]; $("l-chuong").innerHTML = TRUYEN.CHUONG.map((x, i) => `<button class="l-ch ${i === n ? "on" : ""}" id="lc-${i}" data-act="lchuong" data-arg="${i}" aria-pressed="${i === n}">${TRUYEN.nha(x.mau, x.noi[0].do[0].h)}<small>${SYS[i][2]}</small><b>${x.ten}</b></button>`).join("");
  $("l-town").innerHTML = `<p class="l-ke">${c.ke}</p><div class="l-noi">${c.noi.map((o, j) => `<div style="--mau:${c.mau};--i:${j}"><h3>${o.ten} <span lang="en">${o.en}</span></h3><div class="l-mon">${o.do.map((d, k) => `<button id="lm-${j}-${k}" data-act="lmon" data-arg="${j}-${k}" aria-label="Nghe từ ${d.w}, nghĩa là ${d.m}">${TRUYEN.ve(d.h)}<b lang="en">${d.w}</b><span>${d.m}</span></button>`).join("")}</div></div>`).join("")}</div>`;
}

/* ---------- Hành động chung ---------- */
const listLen = () => (R.v === "tu-vung" ? todayWords(R.lv).length : R.v === "thu-the" ? GUEST.length : V.list ? V.list.length : ((R.item || {}).cards || [0]).length);
const step = (n) => { const l = listLen(); V.ci = ((V.ci || 0) + n + l) % l; hush(); render(); };
Object.assign(ACT, {
  boot, login: () => popup("login"), register: () => popup("register"), logout: () => logout(), pass: () => popup("pass"), editme: () => popup("editme"), delme: () => popup("delme"),
  theme() { const d = !dark(); document.documentElement.dataset.theme = d ? "dark" : "light"; try { localStorage.setItem("toeic-theme", d ? "dark" : "light"); } catch { } if (R.land) { paintTheme(); CUON.nen(); } else render(); },
  gsay: () => sayWord("The cat is " + HIDE[G.at][0] + "."),
  gnext() { let n; do n = Math.floor(Math.random() * HIDE.length); while (n === G.at); G.at = n; G.tron = true; game("Đợi chút, mèo sắp gọi bạn", "Mèo đang đi trốn…"); CUON.tron(() => { G.tron = false; G.seek = true; game("Bấm chỗ mèo trốn trong phòng"); ACT.gsay(); $("g-0").focus({ preventScroll: true }); }); },
  gspot(i) { if (!G.seek) return; if (+i === G.at) { G.seek = false; CUON.hien(+i); $("g-next").textContent = "Chơi tiếp"; return game("Đúng rồi, mèo ở " + HIDE[G.at][1]); } const b = $("g-" + i); b.classList.remove("n"); void b.offsetWidth; b.classList.add("n"); $("g-hint").textContent = "Không có ở đây, thử chỗ khác nhé"; },
  lstep(n) { CUON.toi(+n); }, lchuong(n) { town(+n); $("lc-" + n).focus({ preventScroll: true }); }, lmon(a) { const b = $("lm-" + a); document.querySelectorAll(".l-mon .on").forEach((x) => x.classList.remove("on")); void b.offsetWidth; b.classList.add("on"); sayWord(b.querySelector("b").textContent); },
  ltry(n) { tryQ(+n); CUON.mung(+n === TRY.ans); $("l-more").focus({ preventScroll: true }); },
  play: () => toggle(SRC), back5() { if (!PL) return start(SRC); if (PL.el) { PL.el.currentTime = Math.max(0, PL.el.currentTime - 5); return plPaint(); } let t = 5 - (PL.on ? (Date.now() - PL.t0) / 1000 : 0); while (t > 0 && PL.i > 0) t -= est(PL.segs[--PL.i]); PL.on = true; PL.tok = null; speechSynthesis.cancel(); speak(PL); plPaint(); },
  rate(x) { RATE = +x; if (PL && PL.el) PL.el.playbackRate = RATE; else if (PL && PL.on) { PL.tok = null; speechSynthesis.cancel(); speak(PL); } document.querySelectorAll(".player .seg button").forEach((b) => b.setAttribute("aria-pressed", +b.dataset.arg === RATE)); },
  say: (t) => sayWord(t), flip: () => $("card").classList.toggle("on"), prev: () => step(-1), next: () => step(1), edit() { V.edit = !V.edit; render(); },
  answer(n) { const z = V.quiz; if (z.picks[z.i] !== undefined) return; z.picks[z.i] = +n; if (z.track) track(z.qs[z.i], +n); else nhipDung(+n === z.qs[z.i].ans, !!S.user); render(); if ($("q-next")) $("q-next").focus(); },
  qnext() { hush(); const z = V.quiz; z.i++; z.t0 = Date.now(); if (z.i === z.qs.length && z.end) z.end(z.qs.filter((q, i) => q.ans === z.picks[i]).length); render(); $("view").focus({ preventScroll: true }); },
  qback() { hush(); V.quiz.i--; render(); }, requiz() { V.quiz = null; render(); },
  async unwait(k) { try { await api("/api/classes/" + k + "/leave", { method: "POST" }); WAITS = WAITS.filter((w) => w.id !== k); render(); } catch (e) { oops(e); } },
  async noavatar() { try { S.user = (await api("/api/me", { method: "PATCH", body: { avatar: "" } })).user; render(); } catch (e) { oops(e); } },
  async noremind() { try { S.user = (await api("/api/me", { method: "PATCH", body: { remind: "" } })).user; render(); toast("Đã tắt nhắc học."); } catch (e) { oops(e); } },
});
Object.assign(CH, {
  async avatar(el) {
    const f = el.files[0]; if (!f) return;
    try {
      const im = await createImageBitmap(f), c = document.createElement("canvas"), m = Math.min(im.width, im.height); c.width = c.height = 128;
      const g = c.getContext("2d"); g.fillStyle = "#fff"; g.fillRect(0, 0, 128, 128); g.drawImage(im, (im.width - m) / 2, (im.height - m) / 2, m, m, 0, 0, 128, 128);
      S.user = (await api("/api/me", { method: "PATCH", body: { avatar: c.toDataURL("image/jpeg", .85) } })).user; render(); toast("Đã đổi ảnh.");
    } catch (e) { if (e.status) oops(e); else toast("Không đọc được ảnh này."); }
  },
});
Object.assign(SUB, {
  async nhac(v) { try { S.user = (await api("/api/me", { method: "PATCH", body: { remind: v.t } })).user; render(); toast("Sẽ nhắc bạn lúc " + v.t + "."); } catch (e) { oops(e); } },
  gthe(v) { try { const l = parseCards(v.t); if (!l.length) throw Error("Bạn nhập ít nhất một thẻ nhé."); if (l.length > CFG.khachThe) throw Error(`Bản thử tối đa ${CFG.khachThe} thẻ. Đăng ký để tạo nhiều hơn.`); GUEST = l.map((c) => [c[0], c[1], "", c[2]]); V = {}; render(); } catch (e) { $("gterr").textContent = e.message; } },
  async jf(v) {
    const b = $("jok"); b.disabled = true; $("jerr").textContent = "";
    try { const r = await api("/api/classes/join", { method: "POST", body: { code: v.code.trim() } }); if (r.waiting) { WAITS = [...WAITS.filter((w) => w.id !== r.waiting.id), r.waiting]; render(); return toast("Đã gửi yêu cầu, chờ giáo viên duyệt."); } const c = shape(r.class); CL = [...CL.filter((x) => x.id !== c.id), c]; go(c.id); toast("Đã vào lớp " + c.name + "."); } catch (x) { b.disabled = false; $("jerr").textContent = x.message; if (x.status === 401) logout(true); }
  },
});
const nav = (on) => document.body.classList.toggle("nav", on);
document.addEventListener("click", (e) => {
  const b = e.target.closest("[data-go],[data-act]"); if (!b || b.disabled) return;
  if (b.dataset.act) { nav(false); ACT[b.dataset.act](b.dataset.arg, b); return; }
  if (!b.classList.contains("sv")) nav(false);
  go(b.dataset.go);
});
document.addEventListener("change", (e) => { const f = CH[e.target.dataset.ch]; if (f) f(e.target, e.target.dataset.arg); });
document.addEventListener("submit", (e) => { const f = SUB[e.target.id]; if (!f) return; e.preventDefault(); f(Object.fromEntries(new FormData(e.target)), e.target); });
document.addEventListener("keydown", (e) => {
  if (e.key === "Escape") nav(false);
  if (e.key === "Enter" && e.target.matches("label.btn")) e.target.click();
  if ($("dlg").open || e.target.closest("input,textarea,select") || !$("card")) return;
  if (e.key === "ArrowLeft") step(-1); if (e.key === "ArrowRight") step(1);
});
$("menu").innerHTML = I.menu; $("menu").onclick = () => nav(true); $("scrim").onclick = () => nav(false);
addEventListener("hashchange", () => { if (TH && TH.live) { TH.live = false; clearTimeout(TH.gapT); } hush(); V = {}; render(); $("view").scrollTop = 0; refresh(); });
document.addEventListener("visibilitychange", () => { if (!document.hidden) refresh(); });
addEventListener("beforeunload", (e) => { if (CL.some((c) => c.dirty || c.busy)) e.preventDefault(); });
