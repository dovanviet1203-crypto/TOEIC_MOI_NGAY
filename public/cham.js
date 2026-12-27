// Chấm câu hỏi của lớp. Dùng chung cho máy chủ (bài nộp) và trang web (làm thử).
// Kiểu câu: tn (trắc nghiệm), ds (đúng sai), dien (điền từ, nhiều đáp án cách nhau bằng /), noi (nối cặp)
const Cham = (() => {
  const norm = (s) => String(s ?? "").normalize("NFC").toLowerCase().replace(/[’‘]/g, "'").replace(/\s+/g, " ").trim().replace(/[.?!,;:]+$/, "").trim();
  function cau(q, p) {
    if (q.k === "dien") return norm(p) && String(q.ans).split("/").some((a) => norm(a) === norm(p)) ? 1 : 0;
    if (q.k === "noi") return Array.isArray(p) ? q.pairs.filter((x, i) => typeof p[i] === "string" && norm(p[i]) === norm(x[1])).length / q.pairs.length : 0;
    return p === q.ans ? 1 : 0;
  }
  function bai(qs, picks) {
    let ok = 0, n = 0; const wrong = [];
    qs.forEach((q, i) => { const s = cau(q, picks[i]), pt = q.pt || 1; n += pt; ok += s * pt; if (s < 1) wrong.push(i); });
    return { ok: Math.round(ok * 100) / 100, n, wrong };
  }
  const dung = (q) => (q.k === "dien" ? String(q.ans).split("/")[0].trim() : q.k === "noi" ? q.pairs.map((x) => x.join(" = ")).join("; ") : q.opts[q.ans]);
  return { cau, bai, dung, norm };
})();
if (typeof module !== "undefined") module.exports = Cham;
