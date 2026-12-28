/* Bản đồ Paw Town trong lớp TOEIC: chọn nơi, xem truyện, bấm đồ vật để học từ, rồi làm nhiệm vụ. Nội dung nằm ở truyen.js. */
const QUA_NOI = 6, diemNoi = (id) => (X.map && X.map[id]) || 0, xongNoi = (n) => diemNoi(n.id) >= QUA_NOI, xongChuong = (i) => TRUYEN.CHUONG[i].noi.every(xongNoi);
// Chương mở khi xong chương trước, hoặc khi đã chọn mục tiêu từ mức đó trở lên
const moChuong = (i) => i === 0 || X.lv.some((k) => SYS.findIndex((s) => s[0] === k) >= i) || xongChuong(i - 1);
const noiKe = () => TRUYEN.NOI.find((n) => moChuong(n.c) && !xongNoi(n) && (n.c >= SYS.findIndex((s) => s[0] === (X.lv[0] || "mat-goc")))) || TRUYEN.NOI.find((n) => moChuong(n.c) && !xongNoi(n));

function banDoView() {
  const ke = noiKe(), n = TRUYEN.NOI.filter(xongNoi).length, tong = TRUYEN.NOI.length;
  const dai = TRUYEN.CHUONG.map((c, i) => {
    const mo = moChuong(i), nguoc = i % 2, muc = SYS[i][2], cuoi = i === TRUYEN.CHUONG.length - 1;
    // Đường đi uốn: vào ở một bên, qua ba nơi, ra ở bên kia rồi nối xuống chương dưới
    const d = `M${i ? (nguoc ? "96 0V62" : "4 0V62") : (nguoc ? "84 62" : "16 62")}H${cuoi ? (nguoc ? 16 : 84) : (nguoc ? 4 : 96)}${cuoi ? "" : "V100"}`;
    return `<section class="bd-c ${mo ? "" : "khoa"}" style="--m:${c.mau};--d:${c.dat}" aria-label="Chương ${i + 1}: ${esc(c.ten)}"><div class="bd-t"><span class="bd-so">${xongChuong(i) ? I.check : i + 1}</span><div><h3>${esc(c.ten)}</h3><p>${mo ? esc(c.ke) : `Xong chương ${i} hoặc chọn mục tiêu ${muc.toLowerCase()} để mở.`}</p></div><em>${muc}</em></div><div class="bd-v"><svg class="bd-d" viewBox="0 0 100 100" preserveAspectRatio="none" aria-hidden="true"><path class="v" d="${d}"/><path class="g" d="${d}"/></svg>${c.noi.map((x, k) => {
      const xong = xongNoi(x), day = ke && ke.id === x.id; return `<button type="button" class="bd-n ${xong ? "xong" : ""} ${day ? "day" : ""}" id="bd-${x.id}" style="--x:${nguoc ? 84 - k * 34 : 16 + k * 34}%" ${mo ? `data-go="toeic/ban-do/${x.id}"` : "disabled"} aria-label="${esc(x.ten)}${xong ? ", đã xong" : day ? ", nơi tiếp theo" : ""}">${day ? `<span class="bd-m"><picture><source srcset="canh/meo-nho.webp" media="(prefers-reduced-motion: reduce)"><img src="canh/mun-nho.webp" alt=""></picture></span>` : ""}${TRUYEN.nha(mo ? c.dat : "#9aa0ad", x.do[0].h)}<b>${xong ? I.check : mo ? "" : I.lock}${esc(x.ten)}</b></button>`;
    }).join("")}</div></section>`;
  }).join("");
  return `<h2>Thị trấn Paw Town</h2><p class="lead">Đi cùng Mun qua ${tong} nơi, mỗi nơi học 8 từ. Bạn đã xong ${n}/${tong} nơi.</p><div class="row bd-tiep">${ke ? link("bd-ke", "toeic/ban-do/" + ke.id, `${n ? "Đi tiếp" : "Bắt đầu"}: ${ke.ten}`, "pri") : ""}${link("bd-mt", "toeic/muc-tieu", "Chọn mục tiêu")}</div><div class="bd">${dai}</div>`;
}

// Cảnh của một nơi. nut(món, i) trả về [lớp, thuộc tính, nhãn hiện]
function canhNoi(n, nut) {
  const anh = TRUYEN.ANH.canh[n.id];
  return `<div class="noi ${anh ? "that" : ""}" style="--tuong:${n.tuong};--san:${n.san}">${anh ? `<img class="noi-a" src="${esc(anh)}" alt="">` : ""}${n.do.map((d, i) => { const [cl, at, nh] = nut(d, i); return `<button type="button" class="mon-v ${cl}" id="dv-${i}" ${at} style="left:${d.x}%;top:${d.y}%;width:${d.s}%">${TRUYEN.ve(d.h)}${nh ? `<span lang="en">${esc(nh)}</span>` : ""}</button>`; }).join("")}</div>`;
}
const loiNoi = (n) => n.thoai.map(([v, en]) => [["bo", "nau", "cam"].includes(v) ? "Nam" : "Nữ", en]);

function noiView(n) {
  const z = V.bd, c = TRUYEN.CHUONG[n.c], ve = link("bd-ve", "toeic/ban-do", "Về bản đồ"), dau = `<h2>${esc(n.ten)}</h2><p class="lead">Chương ${n.c + 1}: ${esc(c.ten)}. ${esc(n.ke)}</p>`;
  if (!moChuong(n.c)) return dau + empty("lock", "Nơi này chưa mở", `Xong chương ${n.c} hoặc chọn mục tiêu ${SYS[n.c][2].toLowerCase()} để mở.`, link("bd-mt", "toeic/muc-tieu", "Chọn mục tiêu", "pri") + ve);
  if (z) return dau + nhiemVu(n, z, ve);
  const xem = V.mo === undefined ? null : n.do[V.mo], daXem = V.da || new Set();
  return dau + `<div class="thoai">${n.thoai.map(([v, en, vi], i) => `<div class="tl ${i % 2 ? "phai" : ""}">${TRUYEN.vai(v)}<div><small>${TRUYEN.VAI[v][0]}, ${TRUYEN.VAI[v][1].toLowerCase()}</small><p lang="en">${esc(en)}</p>${V.an ? "" : `<p class="vi">${esc(vi)}</p>`}</div></div>`).join("")}</div>${player({ say: loiNoi(n) })}<div class="row small" style="margin-top:0">${btn("bd-an", "bdvi", V.an ? "Hiện nghĩa tiếng Việt" : "Ẩn nghĩa tiếng Việt")}</div>
    <h3>Đồ vật ở đây</h3><p class="note" style="margin:0 0 12px" role="status">${xem ? `<b lang="en">${esc(xem.w)}</b>: ${esc(xem.m)}` : "Bấm vào từng món để nghe tên."}${daXem.size ? ` · ${daXem.size}/${n.do.length} món` : ""}</p>${canhNoi(n, (d, i) => [(V.mo === i ? "chon " : "") + (daXem.has(i) ? "da" : ""), `data-act="bddo" data-arg="${i}" aria-label="${esc(d.w)}, ${esc(d.m)}"`, daXem.has(i) ? d.w : ""])}
    <h3>Từ khóa trong truyện</h3><div class="list">${n.tu.map((t, i) => { const co = X.words.some((w) => w.w.toLowerCase() === t.w.toLowerCase()); return `<div class="item"><span><b><span lang="en">${esc(t.w)}</span> <small style="display:inline">${esc(t.pos)}</small></b><small>${esc(t.m)}<br><span lang="en">${esc(t.ex)}</span><br>${esc(t.vi)}</small></span><button class="ic" id="bs-${i}" data-act="say" data-arg="${esc(t.ex)}" aria-label="Nghe câu có ${esc(t.w)}">${I.sound}</button>${co ? "" : btn("bl-" + i, "bdluu", "Lưu ôn", "", i)}</div>`; }).join("")}</div>
    <div class="row">${btn("bd-lam", "bdlam", diemNoi(n.id) ? `Làm lại nhiệm vụ (cao nhất ${diemNoi(n.id)}/8)` : "Làm nhiệm vụ", "pri")}${ve}</div>`;
}
function nhiemVu(n, z, ve) {
  if (z.i >= z.qs.length) {
    const qua1 = z.ok >= QUA_NOI, ke = noiKe();
    return result(z.ok, z.qs.length, qua1 ? (xongChuong(n.c) && z.moi ? `Xong cả chương ${n.c + 1}!${n.c < TRUYEN.CHUONG.length - 1 ? " Chương tiếp theo đã mở." : " Bạn đã đi hết Paw Town."}` : `Bạn đã xong ${n.ten.toLowerCase()}.`) : `Đúng từ ${QUA_NOI}/${z.qs.length} câu là qua. Xem lại từ rồi thử lần nữa nhé.`, (qua1 && ke ? link("bd-ke", "toeic/ban-do/" + ke.id, "Đi tiếp: " + ke.ten, "pri") : "") + btn("bd-lam", "bdlam", "Làm lại", qua1 ? "" : "pri") + (qua1 ? "" : btn("bd-xem", "bdxem", "Xem lại từ")) + ve);
  }
  const q = z.qs[z.i], p = z.pick, d = p !== undefined, tiep = `<div class="row">${btn("bd-tt", "bdtiep", z.i === z.qs.length - 1 ? "Xem kết quả" : "Câu tiếp", "pri")}</div>`, so = `<small>Câu ${z.i + 1}/${z.qs.length}</small>`;
  if (q.k === "do") { const t = n.do[q.i]; return `<div class="quiz">${so}<p class="q" style="margin:4px 0">Nghe rồi bấm vào đúng món trong hình.</p>${player({ say: [["", t.w]] })}${canhNoi(n, (x, i) => [d ? (i === q.i ? "y" : i === p ? "n" : "") : "", d ? "disabled" : `data-act="bdchon" data-arg="${i}" aria-label="Món ${i + 1}"`, d && (i === q.i || i === p) ? x.w : ""])}${d ? `<div class="exp" role="status"><b>${p === q.i ? "Đúng." : "Chưa đúng."}</b> <span lang="en">${esc(t.w)}</span> là ${esc(t.m)}.</div>${tiep}` : ""}</div>`; }
  return `<div class="quiz">${so}<p class="q" lang="en">${esc(q.q)}</p><div class="opts">${q.opts.map((o, k) => `<button id="o-${k}" data-act="bdchon" data-arg="${k}" ${d ? "disabled" : ""} class="${d ? (k === q.ans ? "y" : k === p ? "n" : "") : ""}"><b>${"ABCD"[k]}</b><span lang="en">${esc(o)}</span></button>`).join("")}</div>${d ? `<div class="exp" role="status"><b>${p === q.ans ? "Đúng." : "Chưa đúng."}</b> ${esc(q.ex)}</div>${tiep}` : ""}</div>`;
}
// 5 câu nghe tìm đồ vật, 3 câu điền từ. Đáp án nhiễu lấy từ khóa khác cùng chương, ưu tiên cùng từ loại
function deNoi(n) {
  const cung = TRUYEN.CHUONG[n.c].noi.flatMap((x) => x.tu);
  return [...shuffle(n.do.map((_, i) => ({ k: "do", i }))), ...shuffle(n.tu.map((t) => { const thuong = (s) => s[0].toLowerCase() + s.slice(1), hoa = t.cau.startsWith("___"), sai = shuffle(cung.filter((x) => x.w !== t.w)).sort((a, b) => (b.pos === t.pos) - (a.pos === t.pos)).slice(0, 3).map((x) => (hoa ? x.w[0].toUpperCase() + x.w.slice(1) : thuong(x.w))), opts = shuffle([t.dien, ...sai]); return { k: "cau", q: t.cau, opts, ans: opts.indexOf(t.dien), ex: `${t.w}: ${t.m}. ${t.vi}`, part: "Từ vựng" }; }))];
}
VIEW["ban-do"] = () => { V.wide = true; const n = TRUYEN.NOI.find((x) => x.id === R.sub); return n ? noiView(n) : banDoView(); };
const noiDay = () => TRUYEN.NOI.find((x) => x.id === R.sub);
Object.assign(ACT, {
  bdvi() { V.an = !V.an; render(); },
  bddo(i) { V.mo = +i; (V.da = V.da || new Set()).add(+i); render(); ACT.say(noiDay().do[i].w); },
  bdluu(i) { const n = noiDay(), t = n.tu[i]; addWord(t.w, t.m, t.ex, "Bản đồ: " + n.ten); shell(); render(); toast("Đã lưu vào Từ cần ôn."); },
  bdlam() { hush(); V = { bd: { qs: deNoi(noiDay()), i: 0, ok: 0 } }; render(); $("view").scrollTop = 0; ACT.play(); },
  bdxem() { hush(); V = {}; render(); $("view").scrollTop = 0; },
  bdchon(k) { const z = V.bd, q = z.qs[z.i]; if (z.pick !== undefined) return; z.pick = +k; const ok = z.pick === (q.k === "do" ? q.i : q.ans); if (ok) z.ok++; if (q.k === "do") nhipDung(ok); else { const { k: _, ...c } = q; track(c, z.pick); } hush(); render(); $("bd-tt").focus(); },
  bdtiep() {
    const z = V.bd, n = noiDay(); hush(); z.i++; delete z.pick;
    if (z.i === z.qs.length) { const cu = diemNoi(n.id); z.moi = cu < QUA_NOI && z.ok >= QUA_NOI; if (z.ok > cu) { X.map = { ...X.map, [n.id]: z.ok }; saveSpace(); } if (z.moi) MEO.phan("gioi", "Mình đi tiếp thôi!"); }
    render(); if (z.i < z.qs.length && z.qs[z.i].k === "do") ACT.play();
  },
});
