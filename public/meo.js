/* Mun, linh vật mèo đen: diễn bằng chuỗi khung hình trong canh/, đổi màu lông và đeo đồ ngay trên khung vẽ. Chỉ dùng một khung vẽ, lúc đi lại dưới đáy trang, lúc đứng trên sân khấu ở trang Mèo của bạn. */
const MEO = (() => {
  const T = Thuong, tinh = matchMedia("(prefers-reduced-motion: reduce)"), kep = (v, a, b) => Math.min(b, Math.max(a, v)), hen = (a, b) => a + Math.random() * (b - a);
  let D = null, loading = null, hong = false, look = { ...T.MAC }, thuLook = null, mac = { ...T.MAC };
  let box, hit, say, menu, cv, G, W = 0, sanKhau = null, sayT, menuT;
  const chuot = { x: -1, y: -1, t: 0 }, HINH = {}, DANG = {}, S = 76 / 160; // tọa độ đeo đồ đo theo đơn vị mà bề ngang hai tai = 76, tấm hình vẽ hai tai = 160px

  /* ---------- Nạp hình, đổi màu ---------- */
  const anh1 = (u) => new Promise((ok, loi) => { const i = new Image(); i.onload = () => ok(i); i.onerror = () => loi(Error("Thiếu hình " + u)); i.src = u; });
  const nap = (...l) => Promise.all(l.map((t) => (DANG[t] = DANG[t] || anh1(`canh/mun-${t}.webp`).then((a) => { HINH[t] = a; }, (e) => { DANG[t] = null; throw e; }))));
  const khungMoi = (w, h = w) => { const c = document.createElement("canvas"); c.width = w; c.height = h; return c; };
  const rgb = (h) => [1, 3, 5].map((i) => parseInt(h.slice(i, i + 2), 16)), tron = (a, b, t) => a.map((v, i) => v + (b[i] - v) * t);
  const TO = new Map(); // khung đã tô, theo bộ lông đang mặc
  const maLong = (l) => [l.long, l.long === "rieng" ? l.rieng : "", l.van, l.mat].join(), goc = (l) => l.long === "den" && l.van === "tat" && l.mat === "trang", sangCua = (c) => c[0] * .3 + c[1] * .6 + c[2] * .1;
  // Tô lại một khung. Hình gốc chỉ có viền (sáng khoảng 30), lông (55), mảng sáng (187) và lòng trắng, nên suy thẳng ra chỗ nào tô màu gì
  function to(ten, i, l) {
    const k = ten + i + "|" + maLong(l); if (TO.has(k)) return TO.get(k);
    const d = D[ten], { w: O, h: C } = d, c = khungMoi(O, C), g = c.getContext("2d", { willReadFrequently: true }); g.drawImage(HINH[ten], i % d.cot * O, Math.floor(i / d.cot) * C, O, C, 0, 0, O, C);
    const im = g.getImageData(0, 0, O, C), p = im.data, [hx, hy] = d.neo[i], mat = d.nham.includes(i) ? [] : d.mat[i], dat = d.y * S, kieu = l.van, B = rgb(l.long === "rieng" ? l.rieng : T.DO.long[l.long][2]), sang = sangCua(B), KEM = [255, 248, 236], NAU = [59, 45, 41];
    const V = sang < 80 ? tron(B, [255, 255, 255], .2) : B.map((v) => v * .55), X = tron(KEM, B, .26), VIEN = sang < 80 ? [22, 22, 32] : B.map((v) => v * .25), SANG = kieu === "tron" ? tron(B, KEM, .12) : kieu === "xiem" ? NAU : kieu === "tamthe" ? KEM : l.long === "den" ? [187, 186, 202] : [255, 251, 244];
    const e = l.mat === "trang" ? null : (l.mat === "hai" ? ["#4aa3f0", "#eeb52c"] : [T.DO.mat[l.mat][2], T.DO.mat[l.mat][2]]).map((h) => tron(rgb(h), [255, 255, 255], .22)), giua = mat.length > 1 ? (mat[0][0] + mat[1][0]) / 2 : 1e4, xm = mat.length > 1 ? giua : hx;
    // Màu chỉ phụ thuộc độ sáng nên tính sẵn 256 bậc cho mỗi màu lông; kiểu lông chỉ còn việc trộn hai bảng theo k
    const bang = (c1, c2) => Array.from({ length: 256 }, (_, v) => (v < 55 ? tron(VIEN, c1, Math.pow(kep((v - 28) / 27, 0, 1), .6)) : tron(c1, c2, kep((v - 55) / 132, 0, 1))));
    const B1 = kieu === "xiem" ? bang(X, tron(X, NAU, .2)) : bang(B, SANG), B2 = kieu === "van" ? bang(V, SANG) : kieu === "xiem" || kieu === "tamthe" ? bang(NAU, kieu === "xiem" ? NAU : SANG) : null, B3 = kieu === "tamthe" ? bang(KEM, SANG) : null;
    const [m0, m1, m2, m3] = mat.reduce((a, [x, y, rx, ry]) => [Math.min(a[0], x - rx * 1.4), Math.min(a[1], y - ry * 1.4), Math.max(a[2], x + rx * 1.4), Math.max(a[3], y + ry * 1.4)], [1e4, 1e4, -1, -1]);
    for (let y = 0, q = 0; y < C; y++) for (let x = 0; x < O; x++, q += 4) {
      if (!p[q + 3]) continue; const r = p[q], b = p[q + 2], lu = r * .3 + p[q + 1] * .6 + b * .1, x1 = x * S, y1 = y * S, u = x1 - hx, w = y1 - hy; let mt = false;
      if (x1 > m0 && x1 < m2 && y1 > m1 && y1 < m3) for (const [mx, my, rx, ry] of mat) { const a = (x1 - mx) / (rx + .6), b1 = (y1 - my) / (ry + .6), h = a * a + b1 * b1; if (h < 1 || (h < 1.7 && lu > 205)) { mt = true; break; } }
      if (mt) { if (e) { const n = e[x1 < giua ? 0 : 1]; for (let j = 0; j < 3; j++) p[q + j] *= n[j] / 255; } continue; }
      if (r - b > 25 || lu > 222) continue; // lưỡi, mũi hồng, răng
      let L1 = B1, k = 0;
      if (kieu === "van") { const dau1 = u * u + w * w < 1444; k = kep(((dau1 ? (w < -14 ? Math.sin(u * .62) : Math.sin(w * .5 + 1) * (u < -12 ? 1 : 0)) : Math.sin(u * .4 + w * .16 + Math.sin(w * .12) * .9)) - .35) * 3, 0, .85); }
      else if (kieu === "tamthe") { const n = Math.sin(u * .07 + 1) + Math.sin(w * .085 + 2.2) + Math.sin((u + w) * .045 + .4); if (n < -.35) L1 = B2; else if (n <= .62) L1 = B3; }
      else if (kieu === "xiem") k = .84 * Math.max(kep((34 - Math.sqrt((x1 - xm) ** 2 + (w - 8) ** 2)) / 14, 0, 1), kep((-24 - w) / 8, 0, 1) * kep((56 - Math.abs(u)) / 8, 0, 1), kep((y1 - dat + 18) / 10, 0, 1));
      const v = L1[lu | 0], z = k ? B2[lu | 0] : v; p[q] = v[0] + (z[0] - v[0]) * k; p[q + 1] = v[1] + (z[1] - v[1]) * k; p[q + 2] = v[2] + (z[2] - v[2]) * k;
    }
    g.putImageData(im, 0, 0); if (TO.size > 90) TO.delete(TO.keys().next().value); TO.set(k, c); return c;
  }
  function than(g, ten, i, l) { const { w, h, cot } = D[ten]; if (goc(l)) g.drawImage(HINH[ten], i % cot * w, Math.floor(i / cot) * h, w, h, 0, 0, w * S, h * S); else g.drawImage(to(ten, i, l), 0, 0, w * S, h * S); }

  /* ---------- Đồ đeo: gốc ở chỗ đeo ---------- */
  const DEN = "#1b181d", duong = new Map(), dg = (s) => { let p = duong.get(s); if (!p) duong.set(s, p = new Path2D(s)); return p; };
  const hinh = (g, s, mau, net = 1.8) => { const p = dg(s); if (mau) { g.fillStyle = mau; g.fill(p); } if (net) { g.strokeStyle = DEN; g.lineWidth = net; g.stroke(p); } };
  const tronO = (g, x, y, rx, ry, mau, net = 1.8) => { g.beginPath(); g.ellipse(x, y, rx, ry, 0, 0, 7); if (mau) { g.fillStyle = mau; g.fill(); } if (net) { g.strokeStyle = DEN; g.lineWidth = net; g.stroke(); } };
  const bo = (g, mau, dam) => { hinh(g, "M0 0C-6-11-17-12-18-6-19 0-18 7-15 9-10 10-4 5 0 0z", mau); hinh(g, "M0 0C6-11 17-12 18-6 19 0 18 7 15 9 10 10 4 5 0 0z", mau); tronO(g, 0, 0, 4.2, 4.6, dam); };
  // Chỗ đeo theo dáng: [x, y so với tâm đầu, góc nghiêng]. f nhìn thẳng, c ngồi chếch, q s a b xoay dần ra sau, r chạy nhảy, n ngủ
  const CHO = {
    dau: { f: [0, -35, 0], c: [-13, -36, -7], q: [2, -37, 4], s: [2, -37, 4], a: [-2, -36, 0], b: [0, -36, 0], r: [-19, -32, -10], n: [-15, -30, -6] },
    co: { f: [0, 34, 0, 18], c: [-13, 38, 0, 17], q: [1, 38, 0, 17], s: [2, 38, 4, 17], a: [0, 38, 0, 18], b: [0, 38, 0, 18], r: [-31, 22, 52, 16], n: [-36, 14, 60, 15] },
    lung: { f: [0, 62, 0], c: [-47, 58, 12], q: [-32, 60, 10], s: [-38, 62, 14], a: [-6, 62, 6], b: [0, 62, 0], r: [-78, 14, 78], n: [-70, -4, 82] },
  };
  const MON = {
    no(g) { g.translate(13, 3); g.rotate(.3); bo(g, "#f0506e", "#c22f4d"); },
    sinhnhat(g) { hinh(g, "M-14 6Q0 11 14 6L1-32z", "#5b8def"); g.save(); g.clip(dg("M-14 6Q0 11 14 6L1-32z")); g.strokeStyle = "#ffd257"; g.lineWidth = 4; for (const y of [-19, -7, 5]) { g.beginPath(); g.moveTo(-18, y + 5); g.lineTo(18, y - 5); g.stroke(); } g.restore(); hinh(g, "M-14 6Q0 11 14 6L1-32z"); tronO(g, 1, -33, 5, 5, "#ff7d9c"); },
    len(g) { hinh(g, "M-23 8C-25-12-13-22 0-22S25-12 23 8z", "#e8556b"); hinh(g, "M-25 5Q0-2 25 5L25 13Q0 6-25 13z", "#fff3ea"); g.strokeStyle = "#c93d55"; g.lineWidth = 1.4; for (const x of [-11, 0, 11]) { g.beginPath(); g.moveTo(x, 0); g.lineTo(x * .6, -18); g.stroke(); } tronO(g, 0, -25, 6.5, 6.5, "#fff3ea"); },
    totnghiep(g) { hinh(g, "M-17-3V8Q0 14 17 8V-3z", "#2c3266"); hinh(g, "M0-19 33-8 0 4-33-8z", "#3a4290"); g.strokeStyle = "#ffc83d"; g.lineWidth = 2.2; g.beginPath(); g.moveTo(0, -8); g.quadraticCurveTo(18, -7, 25, -3); g.lineTo(25, 9); g.stroke(); hinh(g, "M22 8h6l1.500 9h-9z", "#ffc83d", 1.2); },
    vuongmien(g) { hinh(g, "M-19 7-23-15-10-5 0-21 10-5 23-15 19 7Q0 12-19 7z", "#ffc93c"); for (const [x, y, m] of [[-23, -16, "#ff6f8e"], [0, -22, "#5aa9f2"], [23, -16, "#ff6f8e"]]) tronO(g, x, y, 3, 3, m, 1.4); tronO(g, 0, 2, 3.4, 3.4, "#e8455f", 1.2); },
    chuong(g, r) { vong(g, r, "#e2404f", 5); hinh(g, "M-6 6a6 6 0 0 1 12 0q0 5 2 7H-8q2-2 2-7z", "#ffc93c", 1.5); tronO(g, 0, 14, 2, 2, "#8a5b12", 1); },
    khan(g, r) { hinh(g, "M4 3 15 2 18 31 6 33z", "#3a8fd6"); hinh(g, "M5.500 18 16.500 17 17 23 6 24z", "#fff3e2", 1); vong(g, r, "#3a8fd6", 11); },
    noco(g, r) { vong(g, r, "#4f5bdd", 4); g.translate(0, 6); g.scale(.72, .72); bo(g, "#5f6df0", "#3a44b8"); },
  };
  const vong = (g, r, mau, day) => { for (const [m, d] of [[DEN, day + 3], [mau, day]]) { g.strokeStyle = m; g.lineWidth = d; g.beginPath(); g.moveTo(-r, -4); g.quadraticCurveTo(0, 9, r, -4); g.stroke(); } };
  function lungVe(g, id, d, t) {
    const canh1 = (k) => { g.save(); g.scale(k, 1); g.rotate(Math.sin(t * 5) * .1); hinh(g, "M2 6C10-14 30-34 58-30 56-23 54-20 50-17 52-12 48-8 42-6 43-1 37 3 30 3 26 9 12 14 2 6z", "#ffffff"); g.strokeStyle = "#b9c3da"; g.lineWidth = 1.5; for (const s of ["M14-1C24-14 36-20 48-19", "M18 4C26-4 32-7 41-7"]) g.stroke(dg(s)); g.restore(); };
    if (id === "canh") { if ("fb".includes(d)) { canh1(1); canh1(-1); } else if ("rn".includes(d)) { g.rotate(-78 * Math.PI / 180); g.translate(14, 6); g.rotate(.7); canh1(-1); } else canh1(-1); }
    if (id === "balo") { if (d === "f") { hinh(g, "M-29-18Q-29-28-19-28H19Q29-28 29-18V22H-29z", "#f0703c"); return; } if (d === "b") { hinh(g, "M-21-20Q-21-28-12-28H12Q21-28 21-20V18Q21 24 14 24H-14Q-21 24-21 18z", "#f0703c"); hinh(g, "M-14 0H14V15Q14 18 11 18H-11Q-14 18-14 15z", "#d95a29"); tronO(g, 0, 4, 2.5, 2.5, "#ffc93c", 1); return; } hinh(g, "M-20-14Q-20-24-9-24L4-22 4 20-10 20Q-20 20-20 11z", "#f0703c"); hinh(g, "M-20-1Q-26-1-26 5V12Q-25 17-20 16z", "#d95a29"); }
    if (id === "choang") { const v = Math.sin(t * 3) * 3; if (d === "f") return hinh(g, "M-20-24Q-34 10-42 40Q0 52 42 40Q34 10 20-24z", "#b3263f"); if (d === "c") return hinh(g, `M30-30Q4-26-8-6Q-20 14-${(30 + v).toFixed(0)} 38Q-10 48 14 40Q20 6 34-20z`, "#b3263f"); if (d === "b" || d === "a") { hinh(g, "M-19-27Q-28 8-36 40Q0 50 36 40Q28 8 19-27z", "#b3263f"); g.strokeStyle = "#8c1a30"; g.lineWidth = 2; g.stroke(dg("M-8-18Q-12 12-14 38M8-18Q12 12 14 38")); return; } hinh(g, `M12-26Q-10-22-22 6Q-30 24-${(40 + v).toFixed(0)} 40Q-18 48 2 38Q-2 6 16-20z`, "#b3263f"); }
  }
  const luiTruoc = (d) => "ab".includes(d); // quay lưng thì đồ sau lưng nằm trước thân
  function dat1(g, o, n, f) { const [x, y, q, r] = CHO[o][n[2]]; g.save(); g.translate(n[0], n[1]); if (o !== "lung") g.rotate(n[3] * Math.PI / 180); g.translate(x, y); g.rotate(q * Math.PI / 180); f(r); g.restore(); }
  // Vẽ một khung mèo kèm đồ, gốc là góc trên trái của ô. nham: 0 mở mắt, 1 nhắm, 2 cười tít, .5 lim dim
  function ve(g, ten, i, l, { nham = 0, t = 0 } = {}) {
    const d = D[ten], [hx0, hy0, dg0, ng0] = d.neo[i], trai = dg0[0] === "-", n = [hx0, hy0, trai ? dg0[1] : dg0, ng0], mat = trai ? d.mat[i].map(([x, y, a, b]) => [2 * hx0 - x, y, a, b]).reverse() : d.mat[i], nguoc = () => { if (trai) { g.translate(2 * hx0, 0); g.scale(-1, 1); } }; // quay trái thì đeo đồ như quay phải rồi lật gương
    g.lineJoin = g.lineCap = "round"; g.save(); nguoc(); const lung = () => l.lung && dat1(g, "lung", n, () => lungVe(g, l.lung, n[2], t)); if (!luiTruoc(n[2])) lung(); nguoc(); than(g, ten, i, l); nguoc(); if (luiTruoc(n[2])) lung(); if (d.nham.includes(i)) nham = 0;
    if (nham && mat.length) { const mau = long1(l); for (const [x, y, rx, ry] of mat) { g.save(); if (nham < 1) { const m = y - ry + ry * nham * 2; g.beginPath(); g.moveTo(x - rx - 3, y - ry - 4); g.lineTo(x + rx + 3, y - ry - 4); g.lineTo(x + rx + 3, m - 3); g.lineTo(x - rx - 3, m + 4); g.clip(); } g.beginPath(); g.ellipse(x, y, rx + 1.4, ry + 1.4, 0, 0, 7); g.fillStyle = mau; g.fill(); g.restore(); const [m, y1, w] = nham < 1 ? [0, y - ry + ry * nham * 2, rx] : [nham > 1 ? -1 : 1, y + 2, rx + .5]; g.strokeStyle = nen1(l) ? "#f3efe9" : DEN; g.lineWidth = 2; g.beginPath(); const ng = nham < 1 ? 3 : 0; g.moveTo(x - w, y1 + ng); g.quadraticCurveTo(x, y1 + m * 6, x + w, y1 - ng); g.stroke(); } }
    if (l.co) dat1(g, "co", n, (r) => MON[l.co](g, r));
    if (l.kinh && mat.length) { const ram = l.kinh === "ram", R = Math.min(13.5, mat[0][3] + 1.5); g.strokeStyle = nen1(l) ? "#f0c04a" : DEN; if (ram) g.strokeStyle = "#0d0c10"; g.lineWidth = 2.4; const o = mat.map(([x, y, rx]) => [x, y + 1, Math.max(4, Math.min(R, rx * 1.45 + 2.5)), R]); if (o[1] && "srcq".includes(n[2])) o[1][2] = Math.min(o[1][2], 7); for (const [x, y, a, b] of o) { g.beginPath(); g.ellipse(x, y, a, b, 0, 0, 7); g.fillStyle = ram ? "#15161fee" : "#dff1ff3d"; g.fill(); g.stroke(); if (ram) { g.save(); g.strokeStyle = "#ffffff70"; g.lineWidth = 1.8; g.beginPath(); g.moveTo(x - a * .5, y - b * .1); g.lineTo(x - a * .1, y - b * .6); g.stroke(); g.restore(); } } g.beginPath(); if (o[1]) { g.moveTo(o[0][0] + o[0][2], o[0][1] - 2); g.lineTo(o[1][0] - o[1][2], o[1][1] - 2); } g.moveTo(o[0][0] - o[0][2], o[0][1] - 2); g.lineTo(o[0][0] - o[0][2] - (n[2] === "f" ? 8 : 15), o[0][1] - 5); if (n[2] === "f") { g.moveTo(o[1][0] + o[1][2], o[1][1] - 2); g.lineTo(o[1][0] + o[1][2] + 8, o[1][1] - 5); } g.stroke(); }
    if (l.dau === "tainghe") { const thang = "fb".includes(n[2]), [hx, hy] = n, lt = "crn".includes(n[2]) ? -33 : -12; g.lineWidth = 7; for (const [m, w] of [[DEN, 7], ["#4a55c9", 4]]) { g.strokeStyle = m; g.lineWidth = w; g.beginPath(); if (thang) { g.moveTo(hx - 38, hy + 2); g.bezierCurveTo(hx - 36, hy - 50, hx + 36, hy - 50, hx + 38, hy + 2); } else { g.moveTo(hx + lt, hy + 4); g.bezierCurveTo(hx + lt - 5, hy - 26, hx + lt + 8, hy - 44, hx + lt + 24, hy - 38); } g.stroke(); } for (const x of thang ? [hx - 38, hx + 38] : [hx + lt]) { tronO(g, x, hy + 5, thang ? 7 : 11, 13, "#6f7bf5"); if (!thang) tronO(g, x, hy + 5, 5.5, 7, "#3a44b8", 1.2); } }
    else if (l.dau) dat1(g, "dau", n, () => MON[l.dau](g));
    g.restore();
  }
  const long1 = (l) => (l.van === "xiem" ? "#4f3f3a" : l.van === "tamthe" ? "#fff8ec" : l.long === "rieng" ? l.rieng : T.DO.long[l.long][2]), nen1 = (l) => { const [r, g, b] = rgb(long1(l)); return r * .3 + g * .6 + b * .1 < 95; };

  /* ---------- Chuyển động ---------- */
  let st = { n: "ngoi", t: 0, d: 4 }, x = 0, xd = 0, y = 0, vy = 0, buoc = 0, tg = 0, xoay = 0, xoayV = 0, keo = null, last = 0, chay = false, nun = 0, huong = -1;
  const co = () => (sanKhau ? 0 : W < 700 ? 118 : 168), gioi = () => { const m = co() * .36, l = document.body.classList.contains("on") && W > 760 ? (document.body.classList.contains("home") || document.body.classList.contains("guest") ? 20 : 262) : 0; return [l + m, W - m]; };
  const lam = (n, d = 3) => { st = { n, t: 0, d }; const h = { ngu: "ngu", vuon: "nhay" }[n]; if (h && !HINH[h]) nap(h).catch(() => { }); }; // hai tấm hình ít dùng thì tới lúc cần mới nạp
  const ban = () => typeof V !== "undefined" && !!(V.quiz || V.g || V.ty || V.pos || V.bd); // đang làm bài thì mèo ngồi yên ở góc
  function nghi() { // chọn việc tiếp theo
    if (Math.random() < .3) huong = -huong;
    if (sanKhau) return lam(["ngoi", "ngoi", "liem", "vay", "dung", "vuon"][Math.floor(Math.random() * 6)], hen(3, 6));
    const [a, b] = gioi(); if (tinh.matches) { x = b; return lam("ngoi", 6); }
    if (ban()) { if (Math.abs(x - b) > 30) { xd = b; return lam("chay", 9); } return lam(Math.random() < .2 ? "liem" : "ngoi", hen(4, 8)); }
    if (performance.now() - chuot.t > 75e3) return lam("ngu", 20);
    const r = Math.random();
    if (r < .22 && chuot.y > innerHeight * .55 && chuot.x > a && chuot.x < b) { xd = chuot.x; return lam("chay", 6); }
    if (r < .6) { xd = kep(x + hen(-1, 1) * Math.min(520, b - a), a, b); return lam("di", 12); }
    lam(r < .76 ? "ngoi" : r < .86 ? "liem" : r < .93 ? "vuon" : "vay", hen(3, 6));
  }
  const lap = (ten) => Math.floor(tg * 1000 / D[ten].ms) % D[ten].n, qualai = (a, b, k) => a + Math.round(Math.abs((k % 2 + 2) % 2 - 1) * (b - a)); // chạy vòng, và chạy tới chạy lui giữa hai khung
  // Tính một bước, trả về khung cần vẽ
  function nhip(dt) {
    tg += dt; st.t += dt; const [ga, gb] = gioi(); let n = st.n;
    if ((n === "di" || n === "chay") && !sanKhau) { const v = (n === "chay" ? 235 : 92) * co() / 168, k = xd - x; if (Math.abs(k) < 5 || st.t > st.d) nghi(); else { huong = Math.sign(k); x += huong * Math.min(Math.abs(k), v * dt); buoc += dt * (n === "chay" ? 25 : 13); } }
    if (n === "roi") { vy -= 2300 * dt; y += vy * dt; if (y <= 0) { y = 0; nun = vy < -500 ? .3 : .18; vy = 0; lam("dung", .6); } }
    if (n === "nhay" && st.t >= st.d) { nun = .2; lam("mung", 1.4); }
    if (st.t > st.d && !["di", "chay", "keo", "roi", "nhay"].includes(st.n)) nghi();
    if (st.n === "ngu" && !sanKhau && st.t > 2.5 && performance.now() - chuot.t < 400) lam("vuon", 1.6);
    n = st.n; nun *= Math.exp(-dt * 7); const nhun = nun > .01 ? nun * Math.cos(tg * 24) : 0, yen = tinh.matches;
    // nhìn theo chuột khi đang rảnh
    if (["ngoi", "dung", "vuot"].includes(n) && chuot.x >= 0 && cv && performance.now() - chuot.t < 6000) { const r = cv.getBoundingClientRect(), dx = chuot.x - r.left - r.width / 2; if (Math.abs(dx) > 90) huong = Math.sign(dx); }
    if (sanKhau && !keo) { xoayV *= Math.exp(-dt * 2.5); xoay += xoayV * dt; if (Math.abs(xoayV) < .15) xoay += (Math.round(xoay / 6.2832) * 6.2832 - xoay) * (1 - Math.exp(-dt * 1.6)); }
    const K = { ten: "ngoi", i: yen ? 0 : lap("ngoi"), dy: 0, q: 0, sx: 1 + nhun * .5, sy: 1 - nhun, nham: 0, h: huong }, k = kep(st.t / st.d, 0, 1);
    if (sanKhau && HINH.xoay) { const N = D.xoay.n, v = ((Math.round(xoay / 6.2832 * N) % N) + N) % N; if (v || keo) { K.ten = "xoay"; K.i = v; K.h = 1; return K; } }
    if (n === "di" || n === "chay") { K.ten = "chay"; K.i = Math.floor(buoc) % D.chay.n; }
    else if (n === "keo") { K.ten = "vui"; K.i = yen ? 13 : qualai(12, 15, tg * 3); K.q = yen ? 0 : Math.sin(tg * 5) * .1; }
    else if (n === "roi") { K.ten = "vui"; K.i = 10; }
    else if (n === "nhay") { K.ten = "vui"; K.i = yen ? 13 : 5 + Math.floor(k * 19); }
    else if (n === "mung") { K.ten = "vui"; K.i = yen ? 9 : 7 + Math.floor(k * 15); }
    else if (n === "vuot") { K.nham = 2; K.q = yen ? 0 : Math.sin(tg * 6) * .035; }
    else if (n === "vay") { K.ten = "chi"; K.i = yen ? 16 : st.t < .55 ? 5 + Math.floor(st.t / .55 * 9) : st.t > st.d - .5 ? 25 + Math.floor(kep((st.t - st.d + .5) / .5, 0, .99) * 7) : qualai(14, 20, st.t * 2.4); }
    else if (n === "liem") K.nham = 1;
    else if (n === "vuon") { K.ten = "nhay"; const m = k < .25 ? k / .25 : k > .8 ? (1 - k) / .2 : 1; K.i = Math.round(m * 6); K.nham = m === 1 ? 1 : 0; if (m === 1 && !yen) K.sx *= 1 + .07 * Math.sin((k - .25) / .55 * Math.PI); }
    else if (n === "an") { K.q = .07 + (yen ? 0 : Math.abs(Math.sin(st.t * 8)) * .06); K.ca = kep(1 - k, 0, 1); }
    else if (n === "ngu") { K.ten = "ngu"; K.i = yen ? 0 : lap("ngu"); }
    else if (n === "buon") { K.nham = .3; K.sy *= .96; K.le = true; }
    return K;
  }
  function veHinh(K) {
    const r = cv.width / cv.clientWidth || 1, w = cv.width / r, h = cv.height / r, [o, cx, cy] = sanKhau ? [Math.min(h * .88, w * .85) * lon, w / 2, h * .92] : [co() * 1.06 * lon, w / 2, h - co() * .145], d = D[K.ten], s = o / 184;
    G.setTransform(r, 0, 0, r, 0, 0); G.clearRect(0, 0, w, h); const xa = 1 - Math.min(1, y / 90), mo = .22 * xa * (1 - Math.min(.5, K.dy / 60)); if (mo > .01) { G.fillStyle = `rgba(20,14,34,${mo})`; G.beginPath(); G.ellipse(cx, cy - 1, (K.ten === "chay" || K.ten === "ngu" ? 68 : 46) * s * (1 - K.dy / 90), 6 * s, 0, 0, 7); G.fill(); }
    G.translate(cx, cy - K.dy * s); G.rotate(K.q * K.h); G.scale(s * K.h * K.sx, s * K.sy); G.translate(-d.x * S, -d.y * S); ve(G, K.ten, K.i, mac, { nham: K.nham, t: tg });
    if (K.ca) { G.save(); G.translate(d.neo[K.i][0] + 34, d.y * S - 8); G.scale(K.ca * .5 + .5, K.ca * .5 + .5); hinh(G, "M-16 0C-9-10 4-10 10-2L19-8V8L10 2C4 10-9 10-16 0z", "#5aa9f2"); tronO(G, -8, -2, 1.5, 1.5, DEN, 0); G.restore(); }
    if (K.le) { const m = d.mat[K.i][0]; if (m) { const k = st.t * 1.1 % 1; G.globalAlpha = 1 - k; G.translate(m[0] + 2, m[1] + m[3] + k * 26); hinh(G, "M0-5C4 0 4 5 0 5S-4 0 0-5z", "#7cc4ff", 1); G.globalAlpha = 1; } }
  }
  function dat() { if (sanKhau || !box) return; const k = co(), [a, b] = gioi(); if (st.n !== "keo") x = kep(x, a, b); box.style.transform = `translate3d(${(x - k / 2).toFixed(1)}px,${(-y).toFixed(1)}px,0)`; }
  const anDi = () => document.hidden || !box || (sanKhau ? !sanKhau.isConnected : box.hidden);
  function buocVe(dt) { let K = nhip(dt); if (!HINH[K.ten]) K = { ...K, ten: "ngoi", i: 0, ca: 0 }; dat(); veHinh(K); }
  function vong1(t) { if (!chay) return; requestAnimationFrame(vong1); if (anDi()) { last = t; return; } if (t - last < (tinh.matches ? 120 : st.n === "ngu" ? 48 : 0)) return; const dt = Math.min(.05, (t - last) / 1000 || .016); last = t; buocVe(dt); }
  function kichCo() {
    W = innerWidth; if (!cv) return; const w = sanKhau ? sanKhau.clientWidth : Math.round(co() * 1.7), h = sanKhau ? sanKhau.clientHeight : Math.round(co() * 1.3); if (!w || !h) return;
    const r = Math.min(2, Math.max(1.5, devicePixelRatio || 1)); cv.style.width = w + "px"; cv.style.height = h + "px"; const a = Math.round(w * r), b = Math.round(h * r); if (cv.width !== a || cv.height !== b) { cv.width = a; cv.height = b; }
  }

  /* ---------- Ảnh nhỏ của từng món cho cửa hàng ---------- */
  const ANH = new Map();
  function anh(o, id) {
    if (!HINH.xoay) return ""; const l = { ...T.MAC, long: look.long, rieng: look.rieng, van: look.van, mat: look.mat, [o]: id }, k = [o, id, maLong(l)].join(); if (ANH.has(k)) return ANH.get(k);
    // [khung, tâm x, tâm y, bề rộng vùng cắt]
    const [i, x, y, w] = o === "lung" ? [18, 100, 98, 190] : o === "van" ? [4, 92, 92, 190] : o === "co" ? [0, 97, 96, 100] : o === "kinh" ? [0, 97, 64, 96] : [0, 97, 38, 106], c = khungMoi(176), g = c.getContext("2d"), s = 176 / w;
    g.scale(s, s); g.translate(w / 2 - x, w / 2 - y); ve(g, "xoay", i, l, { t: 0 }); const u = c.toDataURL("image/png"); ANH.set(k, u); return u;
  }

  /* ---------- Lời nói, trái tim, tương tác ---------- */
  function noi(t, giay = 4) { if (!say) return; say.textContent = t; say.classList.add("on"); clearTimeout(sayT); sayT = setTimeout(() => say.classList.remove("on"), giay * 1000); }
  const HAT = { tim: '<path fill="#ff5d78" d="M12 21S3 14.500 3 8.500A4.700 4.700 0 0 1 12 6a4.700 4.700 0 0 1 9 2.500C21 14.500 12 21 12 21z"/>', ca: '<path fill="#5aa9f2" d="M2 12c3-6 11-7 15-1.500L22 7v10l-5-3.500C13 19 5 18 2 12z"/><circle cx="7" cy="11" r="1.300" fill="#12304f"/>', sao: '<path fill="#ffc83d" d="m12 2 3 6.500 7 .800-5.200 4.800 1.400 7L12 17.600 5.800 21l1.400-7L2 9.300l7-.800z"/>', zz: '<path d="M6 6h9l-9 11h9" fill="none" stroke="#7c86ee" stroke-width="3"/>' };
  function hat(k, n = 5) { if (tinh.matches) return; const h = sanKhau || box; if (!h) return; for (let i = 0; i < n; i++) { const s = document.createElement("i"); s.className = "m-hat"; s.innerHTML = `<svg viewBox="0 0 24 24">${HAT[k]}</svg>`; s.style.cssText = `left:${hen(28, 66)}%;top:${hen(18, 42)}%;--dx:${hen(-46, 46).toFixed(0)}px;--dy:${hen(-100, -50).toFixed(0)}px;--q:${hen(-50, 50).toFixed(0)}deg;animation-delay:${(i * .07).toFixed(2)}s`; h.append(s); setTimeout(() => s.remove(), 1700); } }
  const NOI = ["Meo!", "Gãi thêm chút nữa đi.", "Dễ chịu ghê.", "Học thêm một câu nữa nhé.", "Mình ngồi đây học cùng bạn."];
  function vuot() { if (!D) return; chuot.t = performance.now(); lam("vuot", 1.8); hat("tim", 5); if (Math.random() < .5) noi(NOI[Math.floor(Math.random() * NOI.length)]); }
  function phan(k, loi) { // phản ứng theo việc học
    if (!D || an) return; chuot.t = performance.now(); if (st.n === "keo") return;
    if (sanKhau) xoay = xoayV = 0; if (k === "dung") lam("mung", 1.4); if (k === "sai") lam("buon", 1.8); if (k === "gioi" || k === "thuong") { lam("nhay", k === "gioi" ? 1.04 : 1.56); hat(k === "gioi" ? "sao" : "ca", 7); } if (k === "an") { lam("an", 2.4); hat("ca", 3); setTimeout(() => { if (st.n !== "keo") { lam("mung", 1.6); hat("tim", 5); } }, 2400); } if (k === "ngu") { lam("ngu", 12); hat("zz", 3); } if (k === "nhay") lam("nhay", 1.04); if (k === "vay") lam("vay", 3.4); if (k === "vuon") lam("vuon", 2.4); if (loi) noi(loi);
  }
  let lon = .86; let an = false; try { an = localStorage.getItem("toeic-meo") === "an"; } catch { }
  const hienMenu = (b) => { clearTimeout(menuT); menu.classList.toggle("on", b); if (b) menuT = setTimeout(() => { if (!menu.contains(document.activeElement) && !menu.matches(":hover")) menu.classList.remove("on"); else hienMenu(true); }, 4500); };
  function tay(el) { // kéo mèo đi chỗ khác, hoặc xoay mèo trên sân khấu
    el.addEventListener("pointerdown", (e) => { if (e.button) return; keo = { id: e.pointerId, x: e.clientX, y: e.clientY, x0: x, y0: y, xoay, di: false, lx: e.clientX, lt: e.timeStamp }; el.setPointerCapture(e.pointerId); });
    el.addEventListener("pointermove", (e) => { if (!keo || e.pointerId !== keo.id) return; const dx = e.clientX - keo.x, dy = e.clientY - keo.y; if (!keo.di && Math.hypot(dx, dy) < 7) return; if (!keo.di) { keo.di = true; hienMenu(false); if (!sanKhau) { lam("keo", 1e9); noi("Ơ, đi đâu vậy?", 2); } } if (sanKhau) { xoay = keo.xoay + dx * .011; const d = Math.max(8, e.timeStamp - keo.lt); xoayV = kep((e.clientX - keo.lx) * .011 / d * 1000, -9, 9); keo.lx = e.clientX; keo.lt = e.timeStamp; } else { x = kep(keo.x0 + dx, 40, innerWidth - 40); y = kep(keo.y0 - dy + 14, 0, innerHeight - co() * .8); } });
    const tha = () => { if (!keo) return; const d = keo.di; keo = null; el.dataset.keo = d ? "1" : ""; if (d && !sanKhau) { vy = 0; lam("roi", 1e9); } }; el.addEventListener("pointerup", tha); el.addEventListener("pointercancel", tha);
    el.addEventListener("click", () => { if (el.dataset.keo) { el.dataset.keo = ""; return; } vuot(); if (!sanKhau) hienMenu(true); });
  }
  addEventListener("pointermove", (e) => { chuot.x = e.clientX; chuot.y = e.clientY; chuot.t = performance.now(); }, { passive: true });
  ["keydown", "pointerdown"].forEach((k) => addEventListener(k, () => { chuot.t = performance.now(); }, { passive: true }));
  addEventListener("resize", () => { kichCo(); });

  function khung() {
    box = document.createElement("div"); box.id = "meo"; box.hidden = true;
    box.innerHTML = `<div class="m-say" role="status"></div><div class="m-menu"><button type="button" data-act="mfeed">Cho ăn</button><button type="button" data-go="home/linh-vat">Thay đồ</button><button type="button" data-act="mhide">Ẩn mèo</button></div><button type="button" class="m-hit" aria-label="Vuốt ve mèo. Giữ và kéo để bế mèo đi chỗ khác"></button>`;
    document.body.append(box); [say, menu, hit] = box.children; tay(hit); hit.addEventListener("mouseenter", () => { if (st.n === "ngoi" || st.n === "di") lam("dung", 1.5); });
  }
  async function tai() {
    if (chay) return true; if (hong) return false; return (loading = loading || (async () => {
      try {
        const r = await fetch("canh/khung.json"); if (!r.ok) throw Error("Thiếu khung.json"); D = (await r.json()).mun; await nap("ngoi", "chay"); nap("vui", "chi").catch(() => { });
        cv = document.createElement("canvas"); cv.className = "m-cv"; cv.setAttribute("aria-hidden", "true"); G = cv.getContext("2d"); x = (W || innerWidth) - 120; chay = true; requestAnimationFrame(vong1); return true;
      } catch (e) { console.warn("Không tải được hình mèo:", e.message); D = null; hong = true; return false; }
    })());
  }
  // Gọi sau mỗi lần vẽ trang: đặt khung vẽ đúng chỗ
  async function dongBo() {
    if (!box) khung(); W = innerWidth; const cho = () => document.getElementById("san-meo"), thi = (typeof TH !== "undefined" && TH && !TH.done && ["test-thu", "thi"].includes(R.v)) || (typeof EX !== "undefined" && EX && !EX.done && R.item && EX.item.id === R.item.id);
    const giau = () => !cho() && (an || thi || R.land || (R.v === "ban-do" && !R.sub)); if (giau()) { box.hidden = true; sanKhau = null; return; }
    if (!await tai()) { const c = cho(); if (c && !c.querySelector(".meo")) c.insertAdjacentHTML("afterbegin", P.cat); if (!c && !an) { box.hidden = false; box.classList.add("phang"); if (!box.querySelector(".meo")) box.insertAdjacentHTML("afterbegin", P.cat); } return; }
    if (giau()) { box.hidden = true; return; } // trang có thể đã đổi trong lúc tải hình
    if (cho()) await nap("xoay").catch(() => { });
    const c = cho(); if (c) { if (cv.parentNode !== c) { c.prepend(cv); if (!c.dataset.tay) { c.dataset.tay = "1"; tay(c); } } if (sanKhau !== c) { const moi = !sanKhau; sanKhau = c; y = 0; box.hidden = true; if (moi) { xoay = 0; xoayV = 0; lam("vay", 2.6); } } kichCo(); buocVe(0); } else { const doi = !!sanKhau || cv.parentNode !== box; sanKhau = null; thuLook = null; if (doi) { box.prepend(cv); mac = look; huong = -1; } box.hidden = an; kichCo(); buocVe(0); }
  }
  return {
    dongBo, anh, ve, phan, noi, hat, tai, vuot: () => vuot(), get san() { return chay; }, get hong() { return hong; }, get an() { return an; }, get tt() { return { ...st, x, y }; },
    look(l) { look = { ...T.MAC, ...l }; thuLook = null; mac = look; }, thu(l) { thuLook = l ? { ...look, ...l } : null; mac = thuLook || look; },
    ban, cap(n) { lon = .86 + n * .035; },
    an1(b) { an = b; try { b ? localStorage.setItem("toeic-meo", "an") : localStorage.removeItem("toeic-meo"); } catch { } dongBo(); },
  };
})();
