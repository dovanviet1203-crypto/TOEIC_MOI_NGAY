/* Bài thi trong lớp (phiếu riêng, chia phần, có giờ mở đóng), test đi kèm bài giảng, nhập từ Word và Excel. */
const laThi = (x) => x.kind === "bai-thi", laTest = (x) => x.kind === "test" || laThi(x);
const soCau = (x) => (x.qs ? x.qs.length : x.n || 0);
const SHOWS = [["ngay", "Ngay sau khi nộp"], ["han", "Sau hạn nộp"], ["khong", "Không cho xem"]];
const taiThan = (f) => ({ method: "POST", body: f, headers: { "Content-Type": "application/octet-stream" } });

/* ---------- Chữ có định dạng nhẹ ---------- */
// "## " tiêu đề, "- " gạch đầu dòng, **đậm**, "| a | b |" bảng. Chữ thường vẫn hiện như cũ.
const dam = (s) => esc(s).replace(/\*\*(.+?)\*\*/g, "<strong>$1</strong>");
function dinhDang(v) {
  const out = []; let ul = [], tb = [], p = [];
  const day = () => {
    if (p.length) out.push(`<p>${p.map(dam).join("\n")}</p>`);
    if (ul.length) out.push(`<ul>${ul.map((x) => `<li>${dam(x)}</li>`).join("")}</ul>`);
    if (tb.length) out.push(`<div class="wrapt"><table><thead><tr>${tb[0].map((x) => `<th>${dam(x)}</th>`).join("")}</tr></thead><tbody>${tb.slice(1).map((r) => `<tr>${r.map((x) => `<td>${dam(x)}</td>`).join("")}</tr>`).join("")}</tbody></table></div>`);
    p = []; ul = []; tb = [];
  };
  for (const l of v.split("\n")) {
    const s = l.trim();
    if (/^##\s+\S/.test(s)) { day(); out.push(`<h3>${dam(s.replace(/^##\s+/, ""))}</h3>`); } else if (/^\|.+\|$/.test(s)) { if (p.length || ul.length) day(); tb.push(s.slice(1, -1).split("|").map((x) => x.trim())); } else if (/^[-•]\s+\S/.test(s)) { if (p.length || tb.length) day(); ul.push(s.replace(/^[-•]\s+/, "")); } else if (!s) day(); else { if (ul.length || tb.length) day(); p.push(l); }
  }
  day(); return out.join("");
}

/* ---------- Tách câu hỏi khỏi bài Word ---------- */
const trongDam = (s) => s.replace(/\*\*/g, ""), LA_CAU = /^\s*(?:câu\s*)?\d+\s*[.):]\s*\S/i, LA_DA = /^\*?\s*\(?[A-D][.):]\s*\S/, LA_KEM = /^(?:đáp án|dap an|answer|key|giải thích|giai thich|explanation)\s*[:.]/i;
// Trả về các phần theo đúng thứ tự: đoạn chữ, câu hỏi đọc được (q), và câu đọc chưa được (loi)
function tachCau(v) {
  const L = v.split("\n"), out = []; let chu = []; const day = () => { const s = chu.join("\n").trim(); chu = []; if (s) out.push({ t: "chu", v: s }); };
  for (let i = 0; i < L.length; i++) {
    const s = trongDam(L[i]).trim(); let j = i + 1;
    if (!LA_CAU.test(s)) { chu.push(L[i]); continue; }
    const lien = /\s\*?\(?A[.)]\s.+\s\*?\(?B[.)]\s/.test(s);
    if (!lien) while (j < L.length && j < i + 8 && !LA_DA.test(trongDam(L[j]).trim()) && !LA_CAU.test(trongDam(L[j])) && !/^\s*(##|\|)/.test(L[j])) j++;
    if (!lien && !(j < L.length && /^\*?\s*\(?A[.):]/.test(trongDam(L[j]).trim()))) { chu.push(L[i]); continue; }
    while (j < L.length) { const y = trongDam(L[j]).trim(); if (!y || LA_DA.test(y) || LA_KEM.test(y)) j++; else break; }
    const kh = L.slice(i, j).filter((y) => y.trim()), da = kh.filter((y) => LA_DA.test(trongDam(y).trim())), raw = kh.map((y) => trongDam(y).trim());
    // Chưa đánh dấu đáp án mà chỉ một đáp án in đậm thì đó là đáp án đúng
    if (!raw.some((y) => /^(?:đáp án|dap an|answer|key)\s*[:.]/i.test(y) || /^\*/.test(y) || /\*$/.test(y))) { const d = da.filter((y) => /^\*\*.+\*\*$/.test(y.trim())); if (d.length === 1) raw[kh.indexOf(d[0])] = "*" + trongDam(d[0]).trim(); }
    let q = null, er = ""; try { const r = parseQs(raw.join("\n")); if (r.length === 1) q = r[0]; } catch (e) { er = e.message; }
    day(); out.push(q ? { t: "cau", q, raw: raw.join("\n") } : { t: "chu", v: raw.join("\n"), raw: raw.join("\n"), loi: er || "Câu này chưa đúng mẫu." }); i = j - 1;
  }
  day(); return out;
}
// Bảng câu hỏi từ Excel: kiểu, câu hỏi, A, B, C, D, đáp án đúng, giải thích, điểm
function cauTuBang(rows) {
  const l = rows.filter((r, i) => i || !/^kiểu/i.test(r[0] || "")).map((r, i) => {
    const o = (k) => (r[k] || "").trim(), er = (t) => { throw Error(`Câu ${i + 1}: ${t}`); }, k = o(0).toLowerCase(), pt = o(8) ? +o(8) : 1, b = { q: o(1), ex: o(7), pt }; if (!b.q) er("chưa có câu hỏi."); if (!(Number.isInteger(pt) && pt >= 1 && pt <= 100)) er("điểm từ 1 đến 100.");
    if (/^(ds|đs|đúng)/.test(k)) { const d = o(6).toLowerCase(); if (!/^(đúng|sai|true|false)$/.test(d)) er("đáp án ghi Đúng hoặc Sai."); return { k: "ds", ...b, opts: ["Đúng", "Sai"], ans: /^(đúng|true)$/.test(d) ? 0 : 1 }; }
    if (/^(dien|điền)/.test(k)) { if (!o(6)) er("chưa có đáp án."); return { k: "dien", ...b, ans: o(6) }; }
    if (k && !/^(tn|trắc)/.test(k)) er("kiểu ghi tn, ds hoặc dien.");
    const all = [2, 3, 4, 5].map(o), opts = all.filter(Boolean), dung = all["ABCD".indexOf(o(6).toUpperCase())]; if (opts.length < 2) er("cần ít nhất 2 đáp án."); if (new Set(opts).size < opts.length) er("có hai đáp án giống nhau."); if (!o(6) || !dung) er("đáp án đúng ghi A, B, C hoặc D."); return { k: "tn", ...b, opts, ans: opts.indexOf(dung) };
  });
  if (!l.length) throw Error("Chưa có câu nào."); return l;
}
const docCau = (t) => (/^[^\n]*\t[^\n]*\t/.test(t.trim()) ? cauTuBang(parseTable(t.trim())) : parseQs(t));
const chuWord = async (f) => (await (await call(`/api/classes/${R.s.cls.id}/word?hinh=0`, taiThan(f))).json()).blocks.map((b) => b.v).join("\n");

/* ---------- Thêm câu vào mục đang soạn ---------- */
const secN = (a) => (a && a.sec !== undefined && a.sec !== "" ? +a.sec : undefined);
const xepPhan = (l) => l.map((q, i) => [q, i]).sort((a, b) => (a[0].sec || 0) - (b[0].sec || 0) || a[1] - b[1]).map((y) => y[0]);
function themCau(list, a) {
  if (a && a.bl) { if (V.bl.length + list.length > 100) throw Error("Mỗi bài giảng tối đa 100 phần."); V.bl.push(...list.map((q) => ({ t: "cau", q }))); return render(); }
  const o = R.item.qs || [], s = secN(a); if (o.length + list.length > 200) throw Error("Mỗi mục tối đa 200 câu.");
  const l = [...o, ...list.map((q) => (s === undefined ? q : { ...q, sec: s }))]; setItem({ qs: s === undefined ? l : xepPhan(l) }); render();
}
DEF.qpaste = { t: "Nhập câu hỏi", wide: true, ok: "Thêm câu", f: [["_mau", `<div class="mau1">${I.file}<span><b>Nhập từ Word hoặc Excel</b><small>Tải tệp mẫu, soạn theo rồi chọn ở dưới. Hoặc chép cả bài rồi dán vào ô.</small></span><a class="btn" href="mau/bai-giang-mau.docx" download id="i-mau1">Mẫu Word</a><a class="btn" href="mau/cau-hoi-lop-mau.xlsx" download id="i-mau2">Mẫu Excel</a></div>`, "html"], ["file", "Tệp Word (.docx) hoặc Excel (.xlsx)", "file"], ["t", "Câu hỏi, xem lại trước khi thêm", "area", "", "1. The meeting has been ___ until Monday.\nA. postpone\n*B. postponed\nC. postponing\nD. postpones\nGiải thích: has been + V3", "", 200000]],
  hint: "Đặt dấu * trước đáp án đúng, hoặc in đậm đáp án đúng trong Word, hoặc thêm dòng “Đáp án: B”. Dòng “Giải thích:” không bắt buộc.",
  on() {
    $("i-file").accept = ".docx,.xlsx"; $("i-file").onchange = async (e) => {
      const f = e.target.files[0], ok = $("dok"), er = $("derr"); if (!f) return; er.textContent = ""; ok.disabled = true;
      try {
        if (/\.xlsx$/i.test(f.name)) { if (f.size > 5242880) throw Error("Tệp Excel tối đa 5 MB."); $("i-t").value = bangTu((await (await call("/api/doc-excel", taiThan(f))).json()).rows); } else if (/\.docx$/i.test(f.name)) {
          const l = tachCau(await chuWord(f)).filter((b) => b.raw); if (!l.length) throw Error("Không thấy câu hỏi nào trong tệp. Mỗi câu cần đánh số, đáp án bắt đầu bằng A. B. C. D."); $("i-t").value = l.map((b) => b.raw).join("\n\n");
          const h = l.filter((b) => b.loi).length; er.textContent = h ? `${h} câu cần sửa lại ở ô bên trên trước khi thêm. ${l.find((b) => b.loi).loi}` : "";
        } else throw Error("Bạn chọn tệp .docx hoặc .xlsx nhé. Tệp đời cũ thì mở bằng Office rồi lưu lại dạng mới.");
      } catch (x) { if (x.status === 401) return logout(true); er.textContent = x.message; } ok.disabled = false;
    };
  },
  go(v, a) { const l = docCau(v.t); themCau(l, a); toast("Đã thêm " + l.length + " câu."); } };

/* ---------- Nhập Word vào bài giảng ---------- */
CH.bword = async (el) => {
  const f = el.files[0], v = V, c = R.s.cls; if (!f) return; if (!/\.docx$/i.test(f.name)) return toast("Bạn chọn tệp Word .docx nhé. Tệp .doc thì mở bằng Word rồi lưu lại dạng .docx.");
  readBlocks(); v.wd = "Đang đọc tệp…"; render(); let co = [];
  try {
    const bl = (await (await call(`/api/classes/${c.id}/word`, taiThan(f))).json()).blocks; co = bl.filter((b) => b.f).map((b) => b.f.id);
    const them = bl.flatMap((b) => (b.t === "chu" ? tachCau(b.v).flatMap((y) => (y.t === "cau" ? [{ t: "cau", q: y.q }] : cat20(y.v))) : [b]));
    if (V !== v) { co.forEach((k) => dropFile(c, k)); return; }
    readBlocks(); const cu = v.bl.filter((b) => b.t !== "chu" || b.v.trim()); if (cu.length + them.length > 100) throw Error(`Tệp này tách ra ${them.length} phần, mỗi bài giảng tối đa 100 phần. Bạn chia thành vài bài nhé.`);
    v.bl = [...cu, ...them]; const n = them.filter((b) => b.t === "cau").length, h = them.filter((b) => b.t === "tep").length; toast(`Đã nhập ${f.name}${h ? `, ${h} hình` : ""}${n ? `, ${n} câu hỏi` : ""}. Xem lại rồi bấm đăng.`);
  } catch (e) { co.forEach((k) => dropFile(c, k)); oops(e); }
  v.wd = ""; if (V === v) render();
};
const cat20 = (s) => { const o = []; let b = ""; for (const l of s.split("\n")) { if (b.length + l.length > 18000) { if (b.trim()) o.push(b.trim()); b = ""; } b += l.slice(0, 18000) + "\n"; } if (b.trim()) o.push(b.trim()); return o.map((v) => ({ t: "chu", v })); };

/* ---------- Test gắn với bài giảng ---------- */
const baiGiangs = (c) => items(c).filter((x) => x.kind === "bai-giang");
const testCua = (c, x) => items(c).filter((y) => y.kind === "test" && y.lesson === x.id);
// Câu lấy được từ bài giảng: câu hỏi trong bài và từ ở các bộ thẻ gắn trong bài
function cauTuBai(c, x) {
  const l = (x.blocks || []).filter((b) => b.t === "cau").map((b) => JSON.parse(JSON.stringify(b.q)));
  for (const b of x.blocks || []) { const d = b.t === "the" && items(c).find((y) => y.id === b.item); if (d && meanings(d.cards || []) >= 2) l.push(...makeQuiz(d.cards, 20)); }
  return l.slice(0, 200);
}
function testBox(c, x) {
  const own = isOwner(c), l = testCua(c, x); if (!own && !l.length) return "";
  return `<div class="between" style="margin-top:28px"><h3 style="font-size:18px">Test của bài này</h3>${own ? btn("lt-new", "ltest", I.plus + "Tạo test cho bài này", "pri") : ""}</div>${l.length ? `<div class="list" style="margin-top:10px">${l.map((t) => { const s = own ? null : bestOf(mineOf(c, t.id)); return `<div class="item">${I.check}<span><b>${esc(t.name)}</b><small>${soCau(t)} câu, ${t.min || 10} phút${s ? ` · cao nhất ${s.ok}/${s.n} điểm` : ""}${own && t.on === false ? " · đang ẩn" : ""}</small></span>${link("lt-" + t.id, R.sp + "/" + t.id, own ? "Mở" : s ? "Làm lại" : "Vào làm", own ? "" : "pri")}</div>`; }).join("")}</div>` : `<p class="note">Test sẽ lấy sẵn câu hỏi và thẻ từ trong bài, bạn sửa thêm được.</p>`}`;
}
ACT.ltest = () => { const c = R.s.cls, b = R.item, t = c.topics.find((y) => y.items.includes(b)); if (t.items.length >= 100) return toast("Mỗi chủ đề tối đa 100 mục."); const x = { id: id(), kind: "test", name: ("Test: " + b.name).slice(0, 220), on: !!c.self, lesson: b.id, min: 10, tries: 0, show: "ngay", qs: cauTuBai(c, b) }; t.items.splice(t.items.indexOf(b) + 1, 0, x); saveClass(c); go(R.sp + "/" + x.id); toast(x.qs.length ? `Đã tạo test với ${x.qs.length} câu lấy từ bài.` + (c.self ? "" : " Học viên chưa thấy cho đến khi bạn bật hiện.") : "Đã tạo test. Giờ thêm câu hỏi."); };
ACT.qlesson = () => { const c = R.s.cls, b = items(c).find((y) => y.id === R.item.lesson), co = new Set((R.item.qs || []).map((q) => q.q)), l = b ? cauTuBai(c, b).filter((q) => !co.has(q.q)) : []; if (!l.length) return toast("Bài giảng không còn câu hỏi hay thẻ nào để lấy."); try { themCau(l); toast(`Đã thêm ${l.length} câu.`); } catch (e) { toast(e.message); } };

/* ---------- Soạn bài thi ---------- */
const giaTri = (x) => V.bf || { min: x.min || 60, tries: x.tries ?? 1, pass: x.pass ?? 50, show: x.show || "khong", from: dtLocal(x.from), to: dtLocal(x.to), note: x.note || "", mixQ: x.mixQ, mixA: x.mixA };
document.addEventListener("input", (e) => { const f = e.target.closest && e.target.closest("#bset"); if (f) V.bf = Object.fromEntries(new FormData(f)); });
function soanThi() {
  const x = R.item, c = R.s.cls, v = giaTri(x), l = x.qs || [], secs = x.secs || [], pts = l.reduce((a, q) => a + (q.pt || 1), 0), due = dueOf(c, x.id);
  const hang = secs.map((s, k) => { const q = l.map((y, i) => [y, i]).filter((y) => (y[0].sec || 0) === k); return `<section class="panel phan"><div class="between"><div><small class="note">Phần ${k + 1}</small><h3>${esc(s.name)}</h3></div><span class="ics">${btn("ps-" + k, "psua", "Sửa phần", "", k)}<button class="ic" id="pu-${k}" data-act="plen" data-arg="${k}" ${k ? "" : "disabled"} aria-label="Đưa phần ${k + 1} lên">${I.len}</button><button class="ic" id="px-${k}" data-act="pxoa" data-arg="${k}" aria-label="Xóa phần ${k + 1}">${I.x}</button></span></div>${s.note ? `<p class="note">${esc(s.note)}</p>` : ""}${s.doc ? `<details class="exp"><summary>Đoạn văn của phần</summary><p style="white-space:pre-wrap">${esc(s.doc)}</p></details>` : ""}${q.length ? `<div class="list" style="margin-top:12px">${q.map(([y, i], n) => dongCau(y, i, n + 1, n > 0)).join("")}</div>` : '<p class="note">Phần này chưa có câu.</p>'}<div class="row" style="margin-bottom:0">${btn("pa-" + k, "qadd", I.plus + "Thêm câu", "pri", k)}${btn("pp-" + k, "qpaste", "Nhập từ Word, Excel", "", k)}${items(c).some((d) => d.kind === "the-lat" && meanings(d.cards || []) >= 2) ? btn("pd-" + k, "qdeck", "Lấy từ thẻ lật", "", k) : ""}</div></section>`; }).join("");
  return itemHead(x, `${l.length} câu, ${pts} điểm, ${secs.length} phần`) + `<form id="bset" class="panel form" style="margin:0 0 20px"><h3>Phiếu thi</h3><div class="grid2">${field(["min", "Thời gian làm bài (phút)", "number", "", "", v.min, 3])}${field(["pass", "Đạt từ bao nhiêu % điểm", "number", "", "", v.pass, 3])}${c.self ? "" : field(["from", "Mở đề lúc (để trống là mở luôn)", "datetime-local", "", "", v.from]) + field(["to", "Đóng đề lúc (để trống là không đóng)", "datetime-local", "", "", v.to]) + field(["tries", "Số lần được thi", "select", "", "", v.tries, [[1, "1 lần"], [2, "2 lần"], [3, "3 lần"], [0, "Không giới hạn"]]]) + field(["show", "Cho xem đáp án", "select", "", "", v.show, SHOWS])}</div>${field(["note", "Hướng dẫn làm bài", "area", "", "Ví dụ: Không dùng từ điển. Phần đọc nên làm trong 30 phút.", v.note, 2000])}<div class="row" style="margin:0">${field(["mixQ", "Đảo câu trong từng phần", "check", "", "", v.mixQ])}${field(["mixA", "Đảo thứ tự đáp án", "check", "", "", v.mixA])}</div><p class="err" id="bserr" role="alert"></p><div><button class="btn pri" id="bsok">Lưu phiếu thi</button></div></form><div class="between"><h3 style="font-size:20px">Đề thi</h3>${btn("p-add", "pthem", I.plus + "Thêm phần", secs.length ? "" : "pri")}</div><p class="note">${c.self ? "" : "Học viên chỉ nhận đề khi bấm vào thi. "}Mỗi phần có hướng dẫn, đoạn văn và câu hỏi riêng.</p>${hang || empty("ask", "Đề chưa có phần nào", "Thêm phần đầu tiên, ví dụ “Phần đọc hiểu”, rồi thêm câu hỏi.")}${l.length ? `<div class="row">${btn("b-exam", "exstart", c.self ? "Vào thi" : "Thi thử", c.self ? "pri" : "")}${c.self ? "" : btn("b-give", "assignitem", due ? "Sửa bài giao" : "Giao cho lớp", "pri")}</div>` : ""}`;
}
SUB.bset = (v) => {
  const er = (t) => { $("bserr").textContent = t; }, m = +v.min, p = +v.pass, iso = (d) => (d ? new Date(d).toISOString() : ""); er("");
  if (!(Number.isInteger(m) && m >= 1 && m <= 180)) return er("Thời gian từ 1 đến 180 phút."); if (v.pass === "" || !(Number.isInteger(p) && p >= 0 && p <= 100)) return er("Phần trăm để đạt từ 0 đến 100."); if (v.from && v.to && v.from >= v.to) return er("Giờ đóng đề phải sau giờ mở đề.");
  setItem({ min: m, pass: p, tries: inSelf() ? 0 : +v.tries, show: v.show || "ngay", from: iso(v.from), to: iso(v.to), note: (v.note || "").trim(), mixQ: !!v.mixQ, mixA: !!v.mixA }); delete V.bf; render(); toast("Đã lưu phiếu thi.");
};
DEF.phan = { t: (k) => (k === "" ? "Thêm phần thi" : "Sửa phần thi"), wide: true, ok: "Lưu phần", f(k) { const s = (k !== "" && R.item.secs[+k]) || { name: "", note: "", doc: "" }; return [["name", "Tên phần", "text", "", "Phần 1: Điền từ", s.name, 120], ["note", "Hướng dẫn của phần (không bắt buộc)", "area", "", "Chọn đáp án đúng nhất cho mỗi câu.", s.note, 1000], ["doc", "Đoạn văn dùng chung cho các câu trong phần (không bắt buộc)", "area", "", "", s.doc, 10000]]; },
  go(v, k) { if (!v.name.trim()) throw Error("Bạn đặt tên phần nhé."); const s = { name: v.name.trim(), note: v.note.trim(), doc: v.doc.trim() }, l = [...(R.item.secs || [])]; if (k === "") { if (l.length >= 12) throw Error("Mỗi bài thi tối đa 12 phần."); l.push(s); } else l[+k] = s; setItem({ secs: l }); render(); toast("Đã lưu phần thi."); } };
Object.assign(ACT, {
  pthem: () => popup("phan", ""), psua: (k) => popup("phan", k),
  plen(k) { k = +k; const s = [...R.item.secs]; [s[k - 1], s[k]] = [s[k], s[k - 1]]; setItem({ secs: s, qs: xepPhan((R.item.qs || []).map((q) => ({ ...q, sec: q.sec === k ? k - 1 : q.sec === k - 1 ? k : q.sec }))) }); render(); },
  pxoa(k) { k = +k; const n = (R.item.qs || []).filter((q) => q.sec === k).length; if (!confirm(`Xóa “${R.item.secs[k].name}”${n ? ` và ${n} câu hỏi bên trong` : ""}?`)) return; setItem({ secs: R.item.secs.filter((_, i) => i !== k), qs: (R.item.qs || []).filter((q) => q.sec !== k).map((q) => (q.sec > k ? { ...q, sec: q.sec - 1 } : q)) }); render(); },
});

/* ---------- Học viên vào thi ---------- */
const luotCua = (c, x) => (c.turns || []).find((t) => t.item === x.id);
const datThi = (x, s) => (s.n ? s.ok / s.n * 100 : 0) >= (x.pass ?? 50);
VIEW["bai-thi"] = () => {
  const x = R.item, c = R.s.cls; if (onEx()) return exView(); if (isOwner(c)) return soanThi();
  if (!soCau(x)) return itemHead(x) + soon();
  const mine = mineOf(c, x.id), best = bestOf(mine), due = dueOf(c, x.id), run = luotCua(c, x), nay = Date.now(), chua = x.from && nay < +new Date(x.from), dong = x.to && nay >= +new Date(x.to), het = x.tries && mine.length >= x.tries, tre = due && past(due.due) && !due.late;
  const gio = [x.from && `Mở đề lúc ${at(x.from)}.`, x.to && `Đóng đề lúc ${at(x.to)}.`, due && `Hạn nộp ${at(due.due)}.`].filter(Boolean).join(" "), vao = btn("b-exam", "thivao", run ? "Vào thi tiếp" : best ? "Thi lại" : "Vào thi", "pri");
  return itemHead(x) + `<div class="stats">${[["Số câu", x.n], ["Tổng điểm", x.pts], ["Thời gian", x.min + " phút"], ["Điểm đạt", `từ ${x.pass}%`], ["Số lần thi", x.tries ? `${mine.length}/${x.tries}` : mine.length + " lần"]].map((s) => `<div><span>${s[0]}</span><strong>${s[1]}</strong></div>`).join("")}</div>${x.note ? `<div class="doc" style="margin:0 0 16px">${esc(x.note)}</div>` : ""}<div class="list" style="margin-bottom:16px">${x.secs.map((s, i) => `<div class="item"><span class="so">${i + 1}</span><span><b>${esc(s.name)}</b></span><span class="end">${s.n} câu</span></div>`).join("")}</div>` +
    empty("clock", run ? "Bạn đang trong giờ thi" : best ? `${datThi(x, best) ? "Đạt" : "Chưa đạt"}, ${best.ok}/${best.n} điểm` : chua ? "Chưa đến giờ mở đề" : dong ? "Bài thi đã đóng" : "Sẵn sàng vào thi", (run ? `Đồng hồ vẫn đang chạy, hết giờ lúc ${at(run.end)}.` : `${gio}${het || dong || tre || c.ended ? (het ? " Bạn đã dùng hết số lần thi." : "") : " Đồng hồ chạy ngay khi vào và không dừng khi bạn đóng trang."}`).trim(), run ? vao : c.ended ? "Lớp đã kết thúc." : het || dong || tre ? (mine.length ? link("b-sc", R.sp + "/diem", "Xem điểm", "pri") : tre ? "Đã hết hạn nộp." : "") : chua ? btn("b-moi", "thixem", "Kiểm tra lại") : vao) + `<div class="row">${nextOf(c, x)}</div>`;
};
Object.assign(ACT, {
  thixem() { render(); },
  async thivao() {
    const c = R.s.cls, x = R.item, b = $("b-exam"); if (EX && !EX.done && !EX.own && !onEx() && EX.end > Date.now() && !confirm("Bạn đang làm dở một bài khác, đồng hồ bài đó vẫn chạy. Vẫn vào bài này?")) return;
    if (!luotCua(c, x) && !confirm(`Vào thi “${x.name}”? Bạn có ${x.min} phút, đồng hồ chạy ngay.`)) return; if (b) b.disabled = true;
    try {
      const r = await api(`/api/classes/${c.id}/turns`, { method: "POST", body: { item: x.id } }), end = Date.now() + r.left; c.turns = [...(c.turns || []).filter((t) => t.item !== x.id), { item: x.id, end: new Date(end).toISOString() }];
      if (R.item !== x) return; const old = read(exKey(c, x), null); openEx(r.item, old && old.turn === r.turn && old.h === r.item.h ? { ...old, end, turn: r.turn } : { end, turn: r.turn }); $("view").scrollTop = 0;
    } catch (e) { if (b) b.disabled = false; oops(e); }
  },
});
