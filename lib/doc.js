// Đọc tệp Excel (.xlsx) thành bảng chữ, và tệp Word (.docx) thành chữ kèm hình.
const JSZip = require("jszip"), mammoth = require("mammoth"), { loi } = require("./loi");
const NANG = 80 * 1024 * 1024; // tổng dung lượng sau khi giải nén
const chu = (s) => s.replace(/&(#x[0-9a-f]+|#\d+|amp|lt|gt|quot|apos|nbsp);/gi, (m, k) => { const t = k.toLowerCase(); if (t[0] === "#") { const n = t[1] === "x" ? parseInt(t.slice(2), 16) : +t.slice(1); return n > 0 && n < 0x110000 ? String.fromCodePoint(n) : ""; } return { amp: "&", lt: "<", gt: ">", quot: '"', apos: "'", nbsp: " " }[t]; });
async function mo(buf, can, ten) {
  if (!Buffer.isBuffer(buf) || !buf.length) throw loi("Tệp đang trống.");
  let z; try { z = await JSZip.loadAsync(buf); } catch { throw loi(`Tệp này không phải ${ten}. Nếu là bản cũ, bạn mở bằng Office rồi lưu lại dạng mới nhé.`, 415); }
  const l = Object.values(z.files); if (l.length > 3000 || l.reduce((a, f) => a + ((f._data && f._data.uncompressedSize) || 0), 0) > NANG) throw loi("Tệp quá lớn sau khi giải nén.", 413);
  if (!l.some((f) => can.test(f.name))) throw loi(`Tệp này không phải ${ten}.`, 415);
  return z;
}
// Các thẻ XML cùng tên. Cắt bỏ phần sau thẻ đóng cuối cùng để tệp hỏng không làm máy chủ dò mãi
const the = (s, ten) => { const n = s.lastIndexOf(`</${ten}>`); return n < 0 ? [] : [...s.slice(0, n + ten.length + 3).matchAll(new RegExp(`<${ten}((?:\\s[^<>]*?)?)(?:/>|>([\\s\\S]*?)</${ten}>)`, "g"))]; };
const cot = (r) => { let n = 0; for (const c of r) n = n * 26 + c.charCodeAt(0) - 64; return n - 1; };
// Trang tính đầu tiên, trả về mảng các dòng, mỗi dòng là mảng chữ
async function excel(buf) {
  const z = await mo(buf, /^xl\/workbook\.xml$/, "Excel .xlsx"), lay = async (n) => { const f = z.file(n); return f ? (await f.async("string")).replace(/<(\/?)\w{1,20}:/g, "<$1") : ""; };
  const nhieu = (s) => the(s, "t").map((m) => chu(m[2] || "")).join("");
  const ss = the((await lay("xl/sharedStrings.xml")).replace(/<rPh\b[^<>]*>[^<]*<t\b[^<>]*>[^<]*<\/t>[^<]*<\/rPh>/g, ""), "si").map((m) => nhieu(m[2] || ""));
  const wb = await lay("xl/workbook.xml"), rel = await lay("xl/_rels/workbook.xml.rels"), rid = (/<sheet\b[^<>]*\br:id="([^"<>]+)"/.exec(wb) || [])[1];
  const lien = (rel.match(/<Relationship\b[^<>]*>/g) || []).find((t) => t.includes(`Id="${rid}"`)), dich = lien && (/Target="([^"]+)"/.exec(lien) || [])[1];
  const xml = await lay(dich ? (dich[0] === "/" ? dich.slice(1) : "xl/" + dich) : "xl/worksheets/sheet1.xml"), rows = [];
  if (!xml) throw loi("Không tìm thấy trang tính trong tệp.");
  for (const r of the(xml, "row")) {
    const o = []; let i = 0;
    for (const c of the(r[2] || "", "c")) {
      const ref = (/\br="([A-Z]{1,3})\d+"/.exec(c[1]) || [])[1], t = (/\bt="(\w+)"/.exec(c[1]) || [])[1], v = (/<v(?: [^<>]*)?>([^<]*)<\/v>/.exec(c[2] || "") || [])[1];
      if (ref) i = cot(ref); if (i > 60) break; while (o.length < i) o.push("");
      o[i++] = (t === "s" ? ss[+v] || "" : t === "inlineStr" ? nhieu(c[2] || "") : v === undefined || t === "e" ? "" : t === "b" ? (v === "1" ? "TRUE" : "FALSE") : chu(v)).replace(/\r\n?/g, "\n").trim();
    }
    if (o.some(Boolean)) rows.push(o); if (rows.length > 5000) throw loi("Trang tính nhiều hơn 5000 dòng.");
  }
  if (!rows.length) throw loi("Trang tính đầu tiên đang trống."); return rows;
}
/* Word thành chữ có dấu nhẹ: "## " là tiêu đề, "- " là gạch đầu dòng, **đậm**, "| a | b |" là bảng.
   Hình thành một phần riêng. Trả về [{ t: "chu", v } | { t: "hinh", buf, ext }] theo đúng thứ tự trong bài. */
async function word(buf, coHinh = true) {
  await mo(buf, /^word\/document\.xml$/, "Word .docx");
  const hinh = [], EXT = { "image/png": ".png", "image/jpeg": ".jpg", "image/gif": ".gif", "image/webp": ".webp" };
  let html; try {
    html = (await mammoth.convertToHtml({ buffer: buf }, { convertImage: mammoth.images.imgElement(async (im) => { const ext = EXT[im.contentType]; if (!coHinh || !ext || hinh.length >= 40) return { src: "bo" }; hinh.push({ t: "hinh", ext, buf: await im.readAsBuffer() }); return { src: "hinh-" + (hinh.length - 1) }; }), styleMap: ["p[style-name='Title'] => h1:fresh", "u => u"] })).value;
  } catch (e) { console.error("Đọc Word lỗi:", e.message); throw loi("Không đọc được tệp Word này. Bạn mở bằng Word, lưu lại rồi thử lần nữa nhé.", 422); }
  const out = [], ds = []; let dong = "", bang = null, dam = 0; const cac = [];
  const day = () => { const s = dong.replace(/\*\*\s*\*\*/g, "").replace(/[ \t\u00a0]+/g, " ").trim(); dong = ""; if (s) cac.push(s); };
  const xong = () => { day(); const v = cac.join("\n").trim(); cac.length = 0; if (v) out.push({ t: "chu", v }); };
  for (const m of html.matchAll(/<(\/?)(\w+)([^>]*)>|([^<]+)/g)) {
    const [, dongThe, ten, tt, text] = m;
    if (text !== undefined) { dong += chu(text); continue; }
    if (bang) { // trong bảng chỉ giữ chữ
      if (ten === "tr" && dongThe) { cac.push("| " + bang.r.map((s) => s.replace(/\s+/g, " ").replace(/\|/g, "/").trim()).join(" | ") + " |"); bang.r = []; } else if (/^t[dh]$/.test(ten) && dongThe) { bang.r.push(dong); dong = ""; } else if (ten === "p" && dongThe) dong += " "; else if (ten === "table") { if (dongThe) { if (!--bang.sau) bang = null; dong = ""; } else bang.sau++; }
      continue;
    }
    if (ten === "table") { day(); bang = { r: [], sau: 1 }; } else if (/^h[1-6]$/.test(ten)) { day(); if (!dongThe) dong = "## "; else if (dong === "## ") dong = ""; } else if (ten === "p") day(); else if (ten === "br") { if (dam) dong += "**"; day(); if (dam) dong = "**"; } else if (ten === "strong") { if (!dong.startsWith("## ")) { dong += "**"; dam = dongThe ? 0 : 1; } } else if (ten === "ol" || ten === "ul") { day(); if (dongThe) ds.pop(); else ds.push({ so: ten === "ol", i: 0 }); } else if (ten === "li") {
      day(); if (!dongThe && ds.length) { const d = ds[ds.length - 1]; d.i++; dong = !d.so ? "- " : ds.filter((x) => x.so).length > 1 && d.i <= 26 ? "ABCDEFGHIJKLMNOPQRSTUVWXYZ"[d.i - 1] + ". " : d.i + ". "; }
    } else if (ten === "img") { const k = /src="hinh-(\d+)"/.exec(tt); if (k) { xong(); out.push(hinh[+k[1]]); } }
  }
  xong(); if (!out.length) throw loi("Tệp Word này không có chữ hoặc hình nào đọc được."); return out;
}
module.exports = { excel, word };
