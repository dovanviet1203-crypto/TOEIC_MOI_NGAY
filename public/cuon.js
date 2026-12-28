/* Trang chủ: một câu chuyện của Mun, diễn bằng chuỗi khung hình (public/canh/mun-*, ghép bằng khung-hinh/mun.py).
   1. Phòng: Mun chơi trong nhà. 2. Cuộn xuống: Mun chạy ra khỏi nhà, máy quay lia sang con phố (pho.js), Mun nhảy qua từng món đồ, mỗi món một mức điểm. 3. Chơi cuộn len cạnh câu hỏi. 4. Chỉ nút Đăng ký.
   Thanh cuộn chỉ chọn nơi Mun cần tới. Động tác luôn diễn trọn theo giờ thật, xong cái này mới tới cái sau. */
const CUON = (() => {
  const kep = (v, a = 0, b = 1) => Math.min(b, Math.max(a, v)), hen = (a, b) => a + Math.random() * (b - a), tron = (a, b, k) => a.map((x, i) => x + (b[i] - x) * k), giam = matchMedia("(prefers-reduced-motion: reduce)");
  let land, kho = null, el = {}, chay = false, H = 0, W = 0, truoc = 0;

  /* ---------- Khung hình ---------- */
  const TAM = {}; // tên đoạn -> ảnh lưới đã tải
  const nap = (...ds) => Promise.all(ds.map((t) => TAM[t] || (TAM[t] = new Promise((ok) => { const i = new Image(); i.decoding = "async"; i.onload = () => { i.xong = true; ok(i); }; i.onerror = () => { delete TAM[t]; ok(null); }; i.src = `canh/mun-${t}.webp`; TAM[t + "!"] = i; }))));
  // Một diễn viên: khung vẽ, bóng dưới chân và hàng việc phải làm. Chỗ đứng là [x, y, bề ngang hai tai], tính bằng px của khung chứa
  function dienVien(cha, sau) {
    const cv = document.createElement("canvas"), b = document.createElement("i"), g = cv.getContext("2d"); cv.className = "c-meo"; b.className = "c-bong"; cv.setAttribute("aria-hidden", "true"); b.setAttribute("aria-hidden", "true"); if (sau) sau.before(b, cv); else cha.append(b, cv); let cu = "";
    const a = {
      viec: [], cho: [0, 0, 60], lat: false, thap: false, an: false, khung: 0, ten: "",
      // việc: [tên, chỗ tới hoặc số giây, {toc, nhanh, ngat: cắt ngang được, vong: diễn đủ mấy vòng, thap: đứng sau đồ vật, xong: gọi khi diễn xong}]
      them(...v) { a.viec.push(...v.map(([n, d, o = {}]) => ({ n, d, ...o }))); return a; },
      ranh: () => !a.viec.length || !!a.viec[0].ngat,
      ngat() { a.viec = a.viec.filter((c, i) => !i && !c.ngat && c.n === "nhay"); a.viec.forEach((c) => { delete c.xong; }); return a; }, // cú nhảy đang bay thì bay cho hết
      buoc(dt) {
        if (!a.viec.length) a.them(["ngoi", 1e9, { ngat: true }]); const c = a.viec[0]; if (!c.tu) { c.tu = [...a.cho]; c.t = 0; } c.t += dt; let ten = c.n, i = 0, cao = 0, het = false; const d = kho.mun[ten], u = c.tu, v = c.d;
        if (ten === "chay") { const e = (u[2] + v[2]) / 2, xa = Math.hypot(v[0] - u[0], v[1] - u[1]) / e, toc = c.toc || 5, k = xa < .05 || giam.matches ? 1 : kep(c.t * toc / xa); if (Math.abs(v[0] - u[0]) > 2) a.lat = v[0] < u[0]; a.cho = tron(u, v, k); i = Math.floor(c.t * Math.max(.75, toc / 6) * 1000 / d.ms); het = k >= 1; }
        else if (ten === "nhay") { const f = giam.matches ? d.n - 1 : kep(c.t * 1000 * (c.nhanh || 1.4) / d.ms, 0, d.n - 1), j = Math.min(d.n - 2, Math.floor(f)), q = f - j, noi = (l) => l[j] + (l[j + 1] - l[j]) * q; if (Math.abs(v[0] - u[0]) > 2) a.lat = v[0] < u[0]; const k = noi(d.di); a.cho = [...tron(u, v, k).slice(0, 2), u[2] + (v[2] - u[2]) * kep(k)]; cao = noi(d.len) * (1.45 * a.cho[2] + Math.abs(v[1] - u[1]) * .5); i = Math.round(f); if (c.thap !== undefined && k > .5) a.thap = c.thap; het = f >= d.n - 1; }
        else { i = giam.matches ? 0 : Math.floor(c.t * 1000 / (d.ms * (c.cham || 1))); het = c.vong ? i >= d.n * c.vong || giam.matches : c.t > v; if (het && c.vong) i = d.n - 1; }
        a.ten = ten; a.khung = i % d.n; a.ve(ten, a.khung, cao); if (het) { a.viec.shift(); if (c.xong) c.xong(); }
      },
      ve(ten, i, cao = 0) {
        const d = kho.mun[ten], im = TAM[ten + "!"]; if (!im) nap(ten); if (!im || !im.xong) return; const [x, y, e] = a.cho, s = e / d.e, k = ten + i; if (k !== cu) { cu = k; if (cv.width !== d.w || cv.height !== d.h) { cv.width = d.w; cv.height = d.h; } else g.clearRect(0, 0, d.w, d.h); g.drawImage(im, (i % d.cot) * d.w, Math.floor(i / d.cot) * d.h, d.w, d.h, 0, 0, d.w, d.h); }
        const w = d.w * s, h = d.h * s, mo = a.an ? 0 : 1; cv.style.cssText = `width:${w.toFixed(1)}px;height:${h.toFixed(1)}px;opacity:${mo};z-index:${a.thap ? 1 : 3};transform:translate3d(${(x - (a.lat ? d.w - d.x : d.x) * s).toFixed(1)}px,${(y - cao - d.y * s).toFixed(1)}px,0) scaleX(${a.lat ? -1 : 1})`;
        const xa = kep(cao / (e * 2.6)), bw = e * (ten === "ngoi" || ten === "vui" || ten === "chi" ? 1.5 : 2.2) * (1 - .4 * xa); b.style.cssText = `width:${bw.toFixed(1)}px;height:${(bw * .17).toFixed(1)}px;opacity:${(mo * .4 * (1 - .8 * xa)).toFixed(2)};z-index:${a.thap ? 1 : 2};transform:translate3d(${(x - bw / 2).toFixed(1)}px,${(y - bw * .09).toFixed(1)}px,0)`;
      },
    }; return a;
  }

  /* ---------- Cảnh 1: căn phòng ---------- */
  const PG = { doc: false, w: 0, h: 0, x: 0, y: 0, to: 1 }; let P, F; // P: Mun trong phòng, F: Mun ngoài phố
  const D = (n) => { const d = kho.phong.diem, q = d[PG.doc && /^san\d/.test(n) ? n.replace("san", "sand") : n]; return [q[0] * PG.w, q[1] * PG.h, q[2] * PG.w * (n === "duoi" ? 1 : 1.35 * (n === "saunha" ? 1 : PG.to))]; }, SAN = (k) => tron(D("san0"), D("san1"), k), CHO = ["ke", "ban", "duoi", "ghe", "thung"], THAP = new Set(["duoi", "thung"]);
  function doPhong() {
    const cu = PG.w; W = land.clientWidth; H = innerHeight; const f = kho.phong, goc = f.h - f.them, doc = W / H < 1.05, vuong = W / H < 1.45, k = vuong ? Math.max(.5 * H / goc, W / f.w) : Math.max(W / f.w, H / goc);
    Object.assign(PG, { doc, to: doc ? 1.2 : 1.1, w: f.w * k, h: f.h * k, x: W - f.w * k, y: H - f.h * k }); if (cu && Math.abs(cu - PG.w) > 1) { P.viec = []; P.thap = false; P.cho = SAN(.5); if (canh === "phong") dangRa = false; }
    Object.assign(el.anh.style, { width: PG.w + "px", height: PG.h + "px", left: PG.x + "px", top: PG.y + "px" }); el.canh.style.setProperty("--cay", vuong ? "0px" : Math.max(0, PG.x + PG.w * .158 - Math.max(20, W * .035)).toFixed(0) + "px"); nen();
    CHO.forEach((n, i) => { const [x, y] = D(n), s = kho.phong.diem[n][2] * PG.w, b = $("g-" + i); Object.assign(b.style, { left: x + "px", top: y - s * 1.35 + "px", width: Math.max(44, s * 2.5) + "px" }); }); MQ.k = H / 1000; MQ.moi = true;
  }
  function nen() { if (!kho || !el.nen) return; const t = "canh/phong-" + (document.documentElement.dataset.theme === "dark" ? "toi" : "sang"); if (el.nen.dataset.t === t) return; el.nen.dataset.t = t; el.nen.src = t + ".webp"; el.che.src = t + "-truoc.webp"; }
  function nghi() { // lúc chưa cuộn, Mun tự chơi trong phòng
    if (giam.matches) return P.them(["ngoi", 1e9, { ngat: true }]); const r = Math.random(), di = { toc: 3.8 }, yen = (s) => ["ngoi", s, { ngat: true }];
    if (r < .4) P.them(["chay", SAN(0), di], ["chay", SAN(1), di], ["chay", SAN(hen(.2, .8)), di], yen(hen(2.5, 4)));
    else if (r < .7) P.them(["chay", SAN(1), di], ["nhay", D("ghe")], yen(1.6), ["nhay", D("ban")], yen(hen(2, 3.5)), ["nhay", SAN(.2)]);
    else if (r < .85) P.them(["chay", SAN(hen(.3, .7)), di], ["vui", 0, { vong: 1 }], yen(3));
    else P.them(["chay", SAN(.5), di], ["ngu", 7, { ngat: true }], yen(2));
  }
  // Trò chơi: Mun chạy ra sau kệ sách, khuất hẳn rồi mới gọi xong()
  function tron1(xong) {
    if (!kho || canh !== "phong" || dangRa || giam.matches) { if (P) P.an = true; return xong(); } P.an = false; P.ngat().tron = true; const nup = () => { P.an = true; P.them(["ngoi", 1e9, { ngat: true }]); setTimeout(() => { if (P.tron) { P.tron = false; xong(); } }, 350); };
    if (P.cho[1] < D("san0")[1] - PG.h * .06 || P.thap) P.them(["nhay", SAN(.7), { thap: false }]); P.them(["chay", D("nup"), { xong() { P.thap = true; } }], ["chay", D("saunha"), { xong: nup }]);
  }
  function hien(i) { if (!kho) return; const n = CHO[i]; Object.assign(P, { an: false, cho: D(n), lat: false, thap: THAP.has(n), viec: [] }); P.them(i === 2 ? ["ngoi", 3] : ["vui", 0, { vong: 1 }], ["nhay", SAN(.5), { thap: false }]); }

  /* ---------- Cảnh 2: ra phố, nhảy qua các bậc điểm ---------- */
  const MQ = { k: 1, x: 0, y: 0, moi: true }, TAI = 84; let canh = "phong", dangRa = false, dich = 0, o = 0, theTren = -1; // o: Mun đang đứng ở bậc nào, 0 là trước cửa nhà
  const bacO = (n) => { const [x, y] = PHO.BAC[n - 1]; return [x, y, TAI]; }, CUA = () => [...PHO.CUA, TAI * .86], TRUOC = () => [PHO.BAC[0][0] - 270, PHO.DAT + 8, TAI], nhanh = () => 1.35 * Math.min(2.2, 1 + .5 * Math.max(0, Math.abs(dich - o) - 1));
  function doiCanh(t) { canh = t; el.canh.classList.toggle("ra-pho", t === "pho"); el.pho.inert = t !== "pho"; if (t === "pho") MQ.moi = true; }
  function raKhoiNha() {
    if (G.seek || P.tron) { P.tron = G.tron = G.seek = false; game(LOI_CHOI, "Trốn tìm bằng tiếng Anh"); } dangRa = true; const cao = P.cho[1] < D("san0")[1] - PG.h * .04 || P.thap; P.an = false; P.ngat(); const y = SAN(1);
    if (P.viec.length) { P.viec[0].d = SAN(.6); P.viec[0].thap = false; } else if (cao) P.them(["nhay", SAN(kep((P.cho[0] - SAN(0)[0]) / (y[0] - SAN(0)[0]) + .1, .2, .8)), { thap: false, nhanh: 1.6 }]);
    P.them(["chay", [PG.w + y[2] * 2.4, y[1], y[2]], { toc: 9, xong: () => { if (!dich) return veNha(true); P.an = true; F.viec = []; F.an = false; F.thap = false; F.lat = false; F.cho = CUA(); doiCanh("pho"); F.them(["ngoi", .55], ["chay", TRUOC(), { toc: 7 }], ["nhay", bacO(1), { nhanh: nhanh(), xong: () => toiBac(1) }]); } }]);
  }
  function veNha(quayLai) { dangRa = false; const y = SAN(1); P.viec = []; P.an = false; P.thap = false; P.cho = [PG.w + y[2] * 2.4, y[1], y[2]]; if (!quayLai) doiCanh("phong"); P.them(["ngoi", quayLai ? .05 : .5], ["chay", SAN(.45), { toc: 6 }], ["ngoi", 2.5, { ngat: true }]); }
  function toiBac(n) { o = n; hienThe(); if (n === 6 && dich === 6) F.them(["vui", 0, { vong: 1 }]); }
  function hienThe() { const n = canh === "pho" ? o : 0; el.canh.classList.toggle("co-the", n > 0); if (n === theTren) return; theTren = n; land.querySelectorAll(".p-tu").forEach((b, i) => { b.classList.toggle("on", i === n - 1); b.tabIndex = i === n - 1 ? 0 : -1; }); land.querySelectorAll(".p-bang").forEach((b, i) => b.classList.toggle("on", i === n - 1)); if (n) stepSang(n - 1); }
  function buocPho() { // chọn việc kế tiếp khi Mun đã diễn xong việc đang làm
    if (canh === "phong") { if (dich && !dangRa) raKhoiNha(); else if (!P.viec.length && !dangRa) nghi(); return; }
    if (!F.ranh() || o === dich) return; if (o === 0) return; F.viec = [];
    if (dich > o) F.them(["nhay", bacO(o + 1), { nhanh: nhanh(), xong: () => toiBac(o + 1) }]);
    else if (o > 1) F.them(["nhay", bacO(o - 1), { nhanh: nhanh(), xong: () => toiBac(o - 1) }]);
    else { o = 0; hienThe(); F.them(["nhay", TRUOC(), { nhanh: 1.6 }], ["chay", CUA(), { toc: 8, xong: () => { F.an = true; veNha(); } }]); }
  }
  function mayQuay(dt) {
    const [x, y] = F.cho, k = MQ.k, giua = PG.doc ? .5 : W < 1100 ? .7 : .66, tx = W * giua - x * k, duoi = PG.doc ? el.bang.offsetTop + el.bang.offsetHeight + 56 : 120, ty = Math.max(0, duoi + TAI * 2.35 * k - y * k), q = MQ.moi || giam.matches ? 1 : 1 - Math.exp(-dt * 3.6);
    MQ.x += (tx - MQ.x) * q; MQ.y += (ty - MQ.y) * q; MQ.moi = false; el.the.style.transform = `translate3d(${MQ.x.toFixed(1)}px,${MQ.y.toFixed(1)}px,0) scale(${k.toFixed(4)})`; el.xa.style.transform = `translate3d(${(MQ.x * .3 - W * .1).toFixed(1)}px,${(MQ.y * .5).toFixed(1)}px,0) scale(${k.toFixed(4)})`;
  }
  function canhDau(dt) {
    const r = el.phong.getBoundingClientRect(), xa = r.bottom < 0 || r.top > H, p = kep(-r.top / Math.max(1, r.height - H)); dich = p < .035 ? 0 : 1 + Math.min(5, Math.floor((p - .035) / .965 * 6));
    if (xa || giam.matches) { // khuất màn hình hoặc giảm chuyển động: đặt thẳng vào chỗ, không diễn bù
      if (dich && (canh === "phong" || o !== dich)) { P.viec = []; P.an = true; dangRa = true; F.viec = []; F.an = false; F.lat = false; F.cho = bacO(dich); if (canh !== "pho") doiCanh("pho"); o = dich; MQ.moi = true; hienThe(); } else if (!dich && canh === "pho") { o = 0; F.viec = []; F.an = true; hienThe(); veNha(); P.viec = []; P.cho = SAN(.5); }
      if (xa) return;
    }
    buocPho(); if (canh === "phong" || !P.an) P.buoc(dt); if (canh === "pho") { F.buoc(dt); mayQuay(dt); }
  }
  function stepSang(k) { land.querySelectorAll(".l-step").forEach((b, i) => { b.classList.toggle("on", i === k); b.classList.toggle("da-qua", i < k); b.setAttribute("aria-pressed", i === k); }); const w = $("l-what"); w.innerHTML = `<b>${SYS[k][2]}:</b> ${SYS[k][3]}`; w.classList.remove("doi"); void w.offsetWidth; w.classList.add("doi"); }

  /* ---------- Các cảnh nhỏ bên dưới ---------- */
  const NHO = {}; // tên -> {hop, mun, vao}
  function canhNho(ten, dt, ty, le, dau) { const c = NHO[ten], r = c.hop.getBoundingClientRect(); if (r.top > H || r.bottom < 0) { c.vao = false; c.mun.viec = []; return null; } const e = r.width * le, cho = [r.width * ty, r.height * .92, e]; if (!c.vao) { if (r.bottom > H * 1.05 && r.top > H * .45) { c.mun.an = true; c.mun.cho = cho; return null; } c.vao = true; c.mun.an = false; dau(c.mun, cho, r); } else if (Math.abs(c.rong - r.width) > 1) { c.vao = false; c.mun.viec = []; return null; } c.rong = r.width; c.mun.buoc(dt); return c.mun; }
  const choiLen = (m) => { if (!m.viec.length) m.them(["len", 0, { vong: 1 }]); };
  function canhDuoi(dt) {
    const l = canhNho("len", dt, .42, W < 700 ? .19 : .185, (m, c) => { m.lat = false; m.cho = giam.matches ? c : [-c[2] * 2, c[1], c[2]]; m.them(["chay", c, { toc: 6 }]); }); if (l) choiLen(l);
    canhNho("ngu", dt, .5, .42, (m, c) => { m.cho = c; m.them(["ngu", 1e9]); });
    const h = canhNho("chi", dt, .64, .31, (m, c) => { m.lat = false; m.cho = giam.matches ? c : [-c[2] * 2, c[1], c[2]]; m.them(["chay", c, { toc: 6 }]); }); if (h && !h.viec.length) h.them(["chi", 0, { vong: 1 }]);
    el.dk.classList.toggle("nhan", !!h && h.ten === "chi" && h.khung >= 12 && h.khung <= 25); if (h && giam.matches && h.ten === "chi") h.ve("chi", 16);
  }
  // Trả lời câu thử: đợi Mun vỗ len xong rồi mới mừng
  function mung(dung) { const c = NHO.len; if (c && c.vao && dung) c.mun.them(["vui", 0, { vong: 1 }]); }

  function khung(t) {
    if (!chay) return; if (document.hidden || !document.body.classList.contains("out")) { chay = false; return; } requestAnimationFrame(khung); const dt = Math.min(.05, (t - truoc) / 1000 || .016); truoc = t;
    if (land.clientWidth !== W || innerHeight !== H) doPhong(); canhDau(dt); canhDuoi(dt);
  }
  const hen1 = () => { if (!chay && kho && land && !document.hidden) { chay = true; truoc = performance.now(); requestAnimationFrame(khung); } };
  return {
    hen: hen1, nen, tron: tron1, hien, mung, get tt() { return { canh, o, dich, P: P && [P.ten, P.khung, ...P.cho], F: F && [F.ten, F.khung, ...F.cho], viec: F && F.viec.map((c) => c.n) }; },
    async mo() {
      land = $("land"); const q = (s) => land.querySelector(s);
      el = { phong: $("l-phong"), canh: q(".l-canh"), anh: q(".c-anh"), nen: q(".c-nen"), che: q(".c-che"), bang: $("l-leo"), pho: q(".c-pho"), len: $("c-len"), chi: $("c-chi"), dk: q(".l-dk") };
      if ("IntersectionObserver" in window) { land.classList.add("cuon"); const ob = new IntersectionObserver((l) => l.forEach((e) => { if (e.isIntersecting) { e.target.classList.add("ra"); ob.unobserve(e.target); } }), { root: land, rootMargin: "0px 0px -8% 0px" }); land.querySelectorAll("[data-hien]").forEach((e) => ob.observe(e)); }
      document.addEventListener("visibilitychange", hen1);
      try { const r = await fetch("canh/khung.json"); if (!r.ok) throw 0; kho = await r.json(); if (!kho.mun) throw 0; } catch { return; } // thiếu ảnh thì trang vẫn đọc được, chỉ không có mèo
      land.classList.add("co-meo"); el.pho.innerHTML = PHO.xa() + `<div class="p-khung">${PHO.the(SYS.map((s) => s[1]))}${PHO.chu()}</div>`; el.xa = q(".p-xa"); el.the = q(".p-khung"); el.pho.inert = true;
      P = dienVien(el.anh, el.che); F = dienVien(el.the); F.an = true; for (const t of ["len", "ngu", "chi"]) { const hop = $("c-" + t); NHO[t] = { hop, mun: dienVien(hop), vao: false }; } doPhong(); P.cho = SAN(0); P.them(["chay", SAN(1), { toc: 3.8 }], ["chay", SAN(.4), { toc: 3.8 }], ["ngoi", 3, { ngat: true }]);
      await nap("chay", "ngoi"); hen1(); await nap("nhay"); nap("vui"); const xa = () => { nap("ngu").then(() => nap("len")).then(() => nap("chi")); land.removeEventListener("scroll", xa); }; land.addEventListener("scroll", xa, { passive: true }); setTimeout(xa, 7000);
    },
    toi(k) { const r = el.phong.getBoundingClientRect(), q = .035 + (k + .5) / 6 * .965; land.scrollTo({ top: land.scrollTop + r.top + q * (r.height - innerHeight), behavior: giam.matches ? "auto" : "smooth" }); },
  };
})();
