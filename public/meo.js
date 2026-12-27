/* Linh vật mèo 3D: dựng hình, chuyển động, tương tác. Chỉ dùng một khung vẽ, lúc đi lại dưới đáy trang, lúc đứng trên sân khấu ở trang Mèo của bạn. */
const MEO = (() => {
  const T = Thuong, tinh = matchMedia("(prefers-reduced-motion: reduce)"), kep = (v, a, b) => Math.min(b, Math.max(a, v)), hen = (a, b) => a + Math.random() * (b - a);
  let G3 = null, loading = null, hong = false, ren, scene, cam, den, san, cat, look = { ...T.MAC }, thuLook = null;
  let box, hit, say, menu, cv, W = 0, H = 0, sanKhau = null, sayT, menuT;
  const chuot = { x: -1, y: -1, t: 0 };

  /* ---------- Dựng hình ---------- */
  const TU = { // các tư thế: thân, đầu, chân trước, chân sau, đuôi
    dung: { by: .95, bz: 0, bp: 0, hy: 1.62, hz: .82, hp: 0, fy: .82, fz: .5, fx: .25, fr: 0, ky: .82, kz: -.5, kx: .3, kr: 0, ty: 1.08, tz: -.74, tr: -.75, tc: .07, ts: 0, nz: -.28 },
    ngoi: { by: .82, bz: -.12, bp: -.95, hy: 1.95, hz: .34, hp: 0, fy: .84, fz: .5, fx: .23, fr: 0, ky: .34, kz: -.2, kx: .44, kr: -1.35, ty: .2, tz: -.66, tr: -1.5, tc: .02, ts: .2, nz: -.02 },
    nam: { by: .5, bz: 0, bp: 0, hy: .8, hz: .86, hp: .2, fy: .24, fz: .6, fx: .3, fr: -1.4, ky: .3, kz: -.3, kx: .46, kr: -1.4, ty: .22, tz: -.7, tr: -1.52, tc: .01, ts: .3, nz: -.3 },
    treo: { by: 1.2, bz: -.05, bp: -1.35, hy: 2.2, hz: .15, hp: .1, fy: 1.6, fz: .32, fx: .34, fr: -.75, ky: .72, kz: .1, kx: .28, kr: -.45, ty: .5, tz: -.3, tr: -2.5, tc: .05, ts: 0, nz: .02 },
    cui: { by: .88, bz: 0, bp: .16, hy: .95, hz: 1.08, hp: .55, fy: .76, fz: .55, fx: .28, fr: -.12, ky: .82, kz: -.5, kx: .3, kr: 0, ty: 1.1, tz: -.7, tr: -.3, tc: .05, ts: 0, nz: -.3 },
    vuon: { by: .84, bz: -.05, bp: .42, hy: .92, hz: 1.02, hp: -.1, fy: .4, fz: .75, fx: .28, fr: -1.15, ky: .86, kz: -.5, kx: .3, kr: .1, ty: 1.3, tz: -.66, tr: -.2, tc: -.03, ts: 0, nz: -.3 },
  };
  const mem = (a, b, x) => { const t = kep((x - a) / (b - a), 0, 1); return t * t * (3 - 2 * t); };
  function dung() {
    const { Group, Mesh, MeshPhysicalMaterial, MeshStandardMaterial, MeshBasicMaterial, SphereGeometry, CapsuleGeometry, ConeGeometry, CylinderGeometry, TorusGeometry, Color, Float32BufferAttribute } = G3;
    const long = new MeshPhysicalMaterial({ vertexColors: true, roughness: .82, sheen: .7, sheenRoughness: .45, sheenColor: new Color("#ffe9d2") });
    const den1 = new MeshStandardMaterial({ color: "#1d1a22", roughness: .25 }), hong1 = new MeshStandardMaterial({ color: "#f08f9b", roughness: .6 }), trang1 = new MeshBasicMaterial({ color: "#ffffff" }), net = new MeshBasicMaterial({ color: "#4a3335" }), rau = new MeshBasicMaterial({ color: "#fff8ee", transparent: true, opacity: .9 }), ma = new MeshBasicMaterial({ color: "#ff7d8c", transparent: true, opacity: .28 }), luoi = new MeshStandardMaterial({ color: "#b33b4d", roughness: .7 });
    const iris = [0, 1].map(() => new MeshStandardMaterial({ color: "#5fbf6a", roughness: .18, emissive: "#000000", emissiveIntensity: .35 }));
    const son = [], add = (p, geo, mat, x = 0, y = 0, z = 0, sx = 1, sy = 1, sz = 1) => { const m = new Mesh(geo, mat); m.position.set(x, y, z); m.scale.set(sx, sy, sz); m.castShadow = mat === long; p.add(m); return m; };
    // phần có lông: nhớ lại để tô màu theo kiểu lông, tọa độ tính trong khung của bộ phận
    const lg = (loai, p, geo, ...a) => { const m = add(p, geo, long, ...a); son.push([loai, m]); return m; };
    const goc = new Group(), than = new Group(), dau = new Group(), co = new Group(), lung = new Group(); goc.add(than, dau, co);
    lg("than", than, new SphereGeometry(1, 72, 48), 0, 0, 0, .56, .53, .84); than.add(lung);
    lg("dau", dau, new SphereGeometry(1, 96, 72), 0, 0, 0, .8, .69, .7);
    [-1, 1].forEach((s) => { lg("ma", dau, new SphereGeometry(.3, 32, 24), s * .42, -.2, .28, 1.05, .86, .9); });
    const tai = [-1, 1].map((s) => { const g = new Group(); g.position.set(s * .46, .5, .02); g.rotation.z = -s * .34; const e = lg("tai", g, new ConeGeometry(.33, .5, 40, 10), 0, .12, 0, 1, 1, .5); e.rotation.y = .4; add(g, new ConeGeometry(.22, .35, 32), hong1, 0, .09, .1, 1, 1, .4); dau.add(g); return g; });
    const mat = [-1, 1].map((s, i) => {
      const g = new Group(), mo = new Group(); g.scale.setScalar(1.2); g.position.set(s * .3, .05, .585); g.rotation.y = s * .38; g.rotation.x = -.03;
      add(mo, new SphereGeometry(.185, 40, 32), den1, 0, 0, -.012, 1, 1.1, .5); add(mo, new SphereGeometry(.17, 40, 32), iris[i], 0, 0, .012, 1, 1.1, .5);
      const con = new Group(); add(con, new SphereGeometry(.105, 32, 24), den1, 0, 0, .06, .92, 1.25, .5); add(con, new SphereGeometry(.043, 16, 12), trang1, -.045, .075, .108, 1, 1, .5); add(con, new SphereGeometry(.02, 12, 10), trang1, .05, -.06, .1, 1, 1, .5); mo.add(con);
      const cung = new Mesh(new TorusGeometry(.12, .02, 10, 28, Math.PI), net); cung.position.z = .075; g.add(mo, cung); dau.add(g); return { g, mo, con, cung };
    });
    [-1, 1].forEach((s) => {
      lg("mom", dau, new SphereGeometry(.17, 32, 24), s * .1, -.2, .6, 1, .78, .85); add(dau, new SphereGeometry(.11, 20, 16), ma, s * .52, -.13, .49, 1.1, .7, .35).rotation.y = s * .75;
      const c = add(dau, new TorusGeometry(.055, .012, 8, 20, Math.PI), net, s * .054, -.19, .752); c.rotation.z = Math.PI;
      for (let i = 0; i < 3; i++) { const w = add(dau, new CylinderGeometry(.006, .003, .46, 6), rau, s * .5, -.16 - i * .06, .56); w.rotation.set(0, 0, s * (Math.PI / 2 + .16 - i * .16)); w.rotation.y = s * -.35; }
    });
    add(dau, new SphereGeometry(.06, 20, 16), hong1, 0, -.105, .755, 1.15, .75, .6); const mieng = add(dau, new SphereGeometry(.075, 20, 16), luoi, 0, -.265, .7, 1, .01, .5);
    const chan = (truoc) => [-1, 1].map((s) => { const g = new Group(); if (!truoc) lg("dui", g, new SphereGeometry(.34, 32, 24), 0, -.02, .02, .72, 1.05, 1.1); lg("chan", g, new CapsuleGeometry(.155, .5, 12, 28), 0, -.34, 0); lg("ban", g, new SphereGeometry(.19, 32, 24), 0, -.67, .05, 1, .78, 1.2); goc.add(g); return g; });
    const truoc = chan(true), sau = chan(false), duoi = []; let p = new Group(); goc.add(p); const goD = p;
    for (let i = 0; i < 16; i++) { const g = i ? new Group() : p; if (i) { g.position.y = .1; p.add(g); } const r = .135 - i * .0035; lg("duoi" + i, g, new SphereGeometry(r, 24, 18), 0, .05, 0, 1, 1.15, 1); duoi.push(g); p = g; }
    // Tô lông
    const son1 = (lk) => {
      const B = new Color(lk.long === "rieng" ? lk.rieng : T.DO.long[lk.long][2]), hsl = {}; B.getHSL(hsl); const toi = hsl.l < .32, K = new Color("#ffffff").lerp(B, toi ? .06 : .14), D = toi ? B.clone().lerp(new Color("#ffffff"), .16) : B.clone().multiplyScalar(.5), S = new Color("#40332f"), kieu = lk.van, X = new Color("#ffffff").lerp(B, .32), c = new Color(), dom = (a, b, d) => Math.sin(a * 3.1 + 1) + Math.sin(b * 3.7 + 2.2) + Math.sin(d * 2.6 + .4);
      for (const [loai, m] of son) {
        const geo = m.geometry, v = geo.attributes.position, col = new Float32Array(v.count * 3), so = loai.startsWith("duoi") ? +loai.slice(4) : -1;
        for (let i = 0; i < v.count; i++) {
          const x = v.getX(i) * m.scale.x + m.position.x, y = v.getY(i) * m.scale.y + m.position.y, z = v.getZ(i) * m.scale.z + m.position.z; let van = 0, sang = 0;
          c.copy(kieu === "xiem" ? X : kieu === "tamthe" ? K : B);
          if (kieu === "van") {
            if (loai === "dau") { for (const k of [-.19, 0, .19]) van = Math.max(van, (1 - mem(.025, .055, Math.abs(x - k * (1 + y)))) * mem(.2, .34, y)); van = Math.max(van, mem(.35, .75, Math.sin(y * 21 + 1)) * mem(.52, .64, Math.abs(x)) * mem(.45, .25, z)); van = Math.max(van, mem(.3, .7, Math.sin(y * 16)) * mem(.1, -.2, z)); }
            if (loai === "than") van = mem(.35, .75, Math.sin(z * 13 + Math.abs(x) * 2)) * mem(-.18, .05, y); if (loai === "chan" || loai === "dui") van = mem(.45, .8, Math.sin(y * 17)); if (so >= 0) van = so % 4 > 1 ? 1 : 0;
          }
          if (kieu === "tamthe") { const n = dom(x * 1.5 + (so >= 0 ? so * .5 : 0), y * 1.4, z * 1.5); if (n > .75) c.copy(B); else if (n < -.55) c.copy(S); }
          if (kieu === "xiem") { if (loai === "dau") c.lerp(S, .82 * (1 - mem(.26, .56, Math.hypot(x, y + .1))) * mem(.1, .4, z)); if (loai === "tai" || so >= 0) c.lerp(S, .85); if (loai === "chan" || loai === "ban") c.lerp(S, .85 * mem(-.3, -.6, y)); if (loai === "mom") c.lerp(S, .8); } else {
            if (loai === "mom" || loai === "ma" && kieu !== "tron" && z > .3) sang = loai === "mom" ? 1 : mem(-.12, -.28, y) * mem(.3, .45, z); if (loai === "dau") sang = mem(-.12, -.3, y) * mem(.25, .5, z); if (loai === "than") sang = mem(-.12, -.34, y + (z > .3 ? -(z - .3) * .9 : 0)) * (kieu === "tron" ? .5 : 1);
            if (kieu === "tat") { if (loai === "ban") sang = 1; if (loai === "chan") sang = mem(-.28, -.36, y); if (so > 12) sang = 1; }
          }
          c.lerp(D, van * .85); c.lerp(K, sang); col[i * 3] = c.r; col[i * 3 + 1] = c.g; col[i * 3 + 2] = c.b;
        }
        geo.setAttribute("color", new Float32BufferAttribute(col, 3));
      }
      const e = lk.mat === "hai" ? ["#4aa3f0", "#eeb52c"] : [T.DO.mat[lk.mat][2], T.DO.mat[lk.mat][2]]; iris.forEach((m, i) => { m.color.set(e[i]); m.emissive.set(e[i]); }); ma.opacity = toi ? .4 : .26; net.color.set(toi || kieu === "xiem" ? "#17131a" : "#4a3335");
    };
    return { goc, than, dau, co, lung, tai, mat, truoc, sau, duoi, goD, mieng, son1, do: {}, canh: null };
  }
  // Đồ mặc. Trả về nhóm hình đặt theo tọa độ của đầu, cổ hoặc lưng
  function mon(o, id) {
    const { Group, Mesh, MeshStandardMaterial, MeshPhysicalMaterial, SphereGeometry, CapsuleGeometry, ConeGeometry, CylinderGeometry, TorusGeometry, BoxGeometry, Shape, ExtrudeGeometry, PlaneGeometry, DoubleSide } = G3, g = new Group();
    const M = (c, r = .6, m = 0) => new MeshStandardMaterial({ color: c, roughness: r, metalness: m }), a = (geo, mat, x = 0, y = 0, z = 0, sx = 1, sy = 1, sz = 1, rx = 0, ry = 0, rz = 0, p = g) => { const e = new Mesh(geo, mat); e.position.set(x, y, z); e.scale.set(sx, sy, sz); e.rotation.set(rx, ry, rz); e.castShadow = true; p.add(e); return e; }, cau = (r) => new SphereGeometry(r, 32, 24), vang = M("#f5c23a", .28, .55);
    const no = (c, p = g) => { const m = M(c, .5); [-1, 1].forEach((s) => a(new ConeGeometry(.17, .3, 28), m, s * .17, 0, 0, 1, 1, .5, 0, 0, s * Math.PI / 2, p)); a(cau(.08), M(c, .4), 0, 0, .04, 1, 1, .8, 0, 0, 0, p); };
    if (o === "dau") {
      if (id === "no") { no("#e8455f"); g.position.set(.42, .56, .32); g.rotation.set(-.3, .2, -.45); g.scale.setScalar(1.15); }
      if (id === "sinhnhat") { a(new ConeGeometry(.29, .72, 40), M("#5f6df0"), 0, .3); ["#ffd25e", "#ff7d8c", "#74e0b8"].forEach((c, i) => a(new TorusGeometry(.25 - i * .085, .025, 10, 36), M(c), 0, .02 + i * .22, 0, 1, 1, 1, Math.PI / 2)); a(cau(.09), M("#ffd25e"), 0, .68); g.position.set(0, .64, 0); g.rotation.z = -.1; }
      if (id === "len") { const m = M("#d8494f", .95); a(new SphereGeometry(.62, 40, 24, 0, Math.PI * 2, 0, Math.PI / 2), m, 0, 0, 0, 1, .82, 1); a(new TorusGeometry(.6, .095, 16, 48), M("#fff3e2", .95), 0, .02, 0, 1, 1, 1, Math.PI / 2); a(cau(.14), M("#fff3e2", 1), 0, .56); g.position.set(0, .34, -.06); g.rotation.x = -.14; g.scale.setScalar(.98); }
      if (id === "totnghiep") { const m = M("#272a3d", .7); a(new CylinderGeometry(.36, .4, .26, 36), m); a(new BoxGeometry(1, .05, 1), m, 0, .15, 0, 1, 1, 1, 0, Math.PI / 4); a(cau(.04), vang, 0, .19); a(new CylinderGeometry(.014, .014, .5, 8), vang, .25, .185, .25, 1, 1, 1, Math.PI / 2, 0, -Math.PI / 4); a(new CylinderGeometry(.02, .055, .26, 12), vang, .46, .05, .46); g.position.set(0, .7, 0); g.rotation.set(.12, 0, -.08); }
      if (id === "tainghe") { const m = M("#3f4bd0", .35), n = M("#23263b", .8); a(new TorusGeometry(.8, .055, 14, 48, Math.PI), m, 0, .02); [-1, 1].forEach((s) => { a(new CylinderGeometry(.22, .22, .16, 32), m, s * .83, -.02, 0, 1, 1, 1, 0, 0, Math.PI / 2); a(new TorusGeometry(.16, .07, 14, 32), n, s * .75, -.02, 0, 1, 1, 1, 0, Math.PI / 2); }); g.position.set(0, 0, .02); }
      if (id === "vuongmien") { a(new CylinderGeometry(.34, .3, .2, 40, 1, true), Object.assign(vang.clone(), { side: DoubleSide })); a(new TorusGeometry(.3, .03, 10, 40), vang, 0, -.1, 0, 1, 1, 1, Math.PI / 2); for (let i = 0; i < 6; i++) { const t = i / 6 * Math.PI * 2; a(new ConeGeometry(.085, .22, 16), vang, Math.sin(t) * .33, .19, Math.cos(t) * .33); a(cau(.035), M(i % 2 ? "#e8455f" : "#4aa3f0", .15), Math.sin(t) * .345, .31, Math.cos(t) * .345); } a(cau(.06), M("#e8455f", .15), 0, 0, .33, 1, 1.2, .5); g.position.set(0, .73, .02); g.rotation.x = -.06; }
    }
    if (o === "kinh") { const v = id === "ram", m = M(v ? "#15161f" : "#3a3140", .3); [-1, 1].forEach((s) => { a(new TorusGeometry(.215, .026, 12, 40), m, s * .285, .02, .75, 1, 1, 1, 0, s * .3); a(cau(.21), v ? M("#1b1d2e", .08, .3) : new MeshPhysicalMaterial({ color: "#dff1ff", transparent: true, opacity: .16, roughness: .05 }), s * .285, .02, .745, 1, 1, .12, 0, s * .3).castShadow = v; a(new CylinderGeometry(.018, .018, .56, 8), m, s * .63, .05, .47, 1, 1, 1, Math.PI / 2, 0, s * -.6); }); a(new CylinderGeometry(.02, .02, .13, 8), m, 0, .05, .785, 1, 1, 1, 0, 0, Math.PI / 2); }
    if (o === "co") {
      if (id === "chuong") { a(new TorusGeometry(.47, .06, 14, 48), M("#e2404f", .55), 0, 0, 0, 1, 1, 1, Math.PI / 2); a(cau(.13), vang, 0, -.1, .52); a(new TorusGeometry(.125, .016, 8, 28), M("#a97514", .4, .4), 0, -.1, .52, 1, 1, 1, Math.PI / 2); a(cau(.03), M("#3a2a10"), 0, -.17, .62); }
      if (id === "khan") { const m = M("#3a8fd6", .95), n = M("#f7f3e8", .95); a(new TorusGeometry(.44, .15, 18, 48), m, 0, 0, 0, 1, 1, 1.05, Math.PI / 2); a(new CapsuleGeometry(.12, .42, 8, 20), m, .22, -.33, .5, 1, 1, .5, -.12, 0, .12); a(new CylinderGeometry(.123, .123, .07, 20), n, .25, -.42, .515, 1, 1, .52, -.12, 0, .12); a(new CylinderGeometry(.123, .123, .07, 20), n, .235, -.28, .5, 1, 1, .52, -.12, 0, .12); }
      if (id === "noco") { const n = new Group(); no("#4f5bdd", n); n.position.set(0, -.05, .55); n.scale.setScalar(1.15); g.add(n); a(new TorusGeometry(.46, .035, 12, 48), M("#4f5bdd"), 0, 0, 0, 1, 1, 1, Math.PI / 2); }
    }
    if (o === "lung") {
      if (id === "balo") { const m = M("#f0703c", .7), n = M("#c9522a", .7); a(cau(.42), m, 0, .66, -.05, .95, .62, 1.05); a(cau(.28), n, 0, .84, -.12, .95, .5, .95); [-1, 1].forEach((s) => a(new TorusGeometry(.5, .045, 10, 40, Math.PI), n, s * .25, .12, .1, 1.05, 1.05, 1, 0, 0, 0)); a(cau(.045), vang, 0, .97, .06); }
      if (id === "choang") { const ge = new PlaneGeometry(1.5, 1.75, 24, 24), v = ge.attributes.position; for (let i = 0; i < v.count; i++) { const x = v.getX(i), y = v.getY(i), t = (.875 - y) / 1.75, rong = .55 + t * .65, u = x / .75; v.setXYZ(i, Math.sin(u * 1.25) * .62 * rong, Math.cos(u * 1.25) * .62 - (1 - Math.cos(u * 1.25)) * .1 + .03 + Math.sin(u * 9) * .02 * t, .55 - t * 1.55); } ge.computeVertexNormals(); a(ge, Object.assign(M("#b3263f", .75), { side: DoubleSide })); a(cau(.07), vang, 0, .62, .54); }
      if (id === "canh") { const s = new Shape(); s.moveTo(0, 0); s.bezierCurveTo(.2, .55, .75, .85, 1.2, .72); s.bezierCurveTo(1.12, .56, 1.1, .5, 1.02, .46); s.bezierCurveTo(1.06, .36, 1, .3, .84, .24); s.bezierCurveTo(.86, .12, .74, .06, .58, .06); s.bezierCurveTo(.5, -.08, .2, -.16, 0, 0); const ge = new ExtrudeGeometry(s, { depth: .05, bevelEnabled: true, bevelSize: .03, bevelThickness: .03, bevelSegments: 4, curveSegments: 20 }), m = M("#ffffff", .55); g.userData.canh = [-1, 1].map((k) => { const w = new Group(); a(ge, m, 0, 0, 0, k, 1, 1); if (k < 0) m.side = DoubleSide; w.add(g.children[g.children.length - 1]); w.position.set(k * .16, .42, .12); g.add(w); return w; }); }
    }
    return g;
  }
  function mac(lk, ep) {
    const cu = cat.lk || {}; cat.lk = { ...lk };
    if (ep || ["long", "van", "mat", "rieng"].some((k) => cu[k] !== lk[k])) cat.son1(lk);
    for (const [o, cha] of [["dau", cat.dau], ["kinh", cat.dau], ["co", cat.co], ["lung", cat.lung]]) {
      if (cu[o] === lk[o] && !ep) continue; if (cat.do[o]) { cha.remove(cat.do[o]); cat.do[o].traverse((x) => { if (x.geometry) { x.geometry.dispose(); x.material.dispose(); } }); cat.do[o] = null; }
      if (o === "lung") cat.canh = null; if (lk[o]) { const g = mon(o, lk[o]); cat.do[o] = g; cha.add(g); if (g.userData.canh) cat.canh = g.userData.canh; }
    }
    // mũ trùm thì ép tai xuống một chút
    cat.epTai = { len: .34, totnghiep: .2, tainghe: .12 }[lk.dau] || 0;
  }

  /* ---------- Chuyển động ---------- */
  const N = { ...TU.ngoi }, M1 = { yaw: 0, dy: 0, dp: 0, mo: 1, cuoi: 0, buon: 0, mieng: 0, vay: 0, liem: 0, bep: 0, nghieng: 0, lac: 0 };
  let st = { n: "ngoi", t: 0, d: 4 }, x = 0, xd = 0, y = 0, vy = 0, buoc = 0, tg = 0, chop = 2, taiT = 3, xoay = 0, xoayV = 0, keo = null, vui = 0, last = 0, chay = false, bo = 0;
  const co = () => (sanKhau ? 0 : W < 700 ? 118 : 168), gioi = () => { const m = co() * .36, l = document.body.classList.contains("on") && W > 760 ? (document.body.classList.contains("home") || document.body.classList.contains("guest") ? 20 : 262) : 0; return [l + m, W - m]; };
  const lam = (n, d = 3) => { st = { n, t: 0, d }; };
  const ban = () => typeof V !== "undefined" && !!(V.quiz || V.g || V.ty || V.pos); // đang làm bài thì mèo ngồi yên ở góc
  function nghi() { // chọn việc tiếp theo
    if (sanKhau) return lam(["ngoi", "ngoi", "liem", "vay", "dung", "vuon"][Math.floor(Math.random() * 6)], hen(3, 6));
    const [a, b] = gioi(); if (tinh.matches) { x = b; return lam("ngoi", 6); }
    if (ban()) { if (Math.abs(x - b) > 30) { xd = b; return lam("chay", 9); } return lam(Math.random() < .2 ? "liem" : "ngoi", hen(4, 8)); }
    if (performance.now() - chuot.t > 75e3) return lam("ngu", 20);
    const r = Math.random();
    if (r < .22 && chuot.y > innerHeight * .55 && chuot.x > a && chuot.x < b) { xd = chuot.x; return lam("chay", 6); }
    if (r < .6) { xd = kep(x + hen(-1, 1) * Math.min(520, b - a), a, b); return lam("di", 12); }
    lam(r < .76 ? "ngoi" : r < .86 ? "liem" : r < .93 ? "vuon" : "vay", hen(3, 6));
  }
  function nhip(dt) {
    tg += dt; st.t += dt; const n = st.n, [ga, gb] = gioi(), di = n === "di" || n === "chay";
    let tu = { ngoi: "ngoi", dung: "dung", di: "dung", chay: "dung", ngu: "nam", keo: "treo", roi: "treo", nhay: "dung", an: "cui", vuon: "vuon", liem: "ngoi", vay: "ngoi", buon: "ngoi", mung: "ngoi", vuot: "ngoi" }[n] || "ngoi", yaw = 0, mieng1 = 0, lac = 0;
    if (di && !sanKhau) { const v = n === "chay" ? 215 : 74, k = xd - x; if (Math.abs(k) < 5 || st.t > st.d) nghi(); else { const s = Math.sign(k), nhanh = v * co() / 168; x += s * Math.min(Math.abs(k), nhanh * dt); yaw = s * 1.22; buoc += dt * (n === "chay" ? 15 : 7.5); } }
    if (n === "keo") yaw = Math.sin(tg * 3) * .12; if (n === "roi") { vy -= 2300 * dt; y += vy * dt; if (y <= 0) { y = 0; bo = vy < -500 ? .34 : .2; vy = 0; lam("dung", .5); } }
    if (n === "nhay") { const k = (st.t % .52) / .52; M1.dy = Math.sin(k * Math.PI) * .62; if (st.t >= st.d) { M1.dy = 0; bo = .2; lam("mung", 1.4); } } else M1.dy *= Math.exp(-dt * 10);
    if (st.t > st.d && !["di", "chay", "keo", "roi", "nhay"].includes(st.n)) nghi();
    if (st.n === "ngu" && !sanKhau && st.t > 2.5 && performance.now() - chuot.t < 400) { lam("vuon", 1.6); }
    if (n === "an") mieng1 = Math.abs(Math.sin(st.t * 11)); if (n === "meo") mieng1 = 1;
    const e = 1 - Math.exp(-dt * (n === "keo" ? 14 : 7.5)), P1 = TU[tu]; for (const k in P1) N[k] += (P1[k] - N[k]) * e;
    if (sanKhau) { if (!keo) { xoayV *= Math.exp(-dt * 2.5); xoay += xoayV * dt; if (Math.abs(xoayV) < .15) xoay += (Math.round(xoay / 6.2832) * 6.2832 - xoay) * (1 - Math.exp(-dt * 1.6)); } yaw = xoay; M1.yaw = yaw; } else { let d = yaw - M1.yaw; M1.yaw += d * (1 - Math.exp(-dt * 8)); }
    // đầu và mắt nhìn theo chuột
    let ny = 0, np = 0; if (chuot.x >= 0 && !["ngu", "an", "keo", "roi", "liem"].includes(n) && cv) { const r = cv.getBoundingClientRect(), dx = chuot.x - (r.left + r.width / 2), dy = chuot.y - (r.top + r.height * .42); ny = Math.atan2(dx, 330) * (di ? .5 : 1) - (sanKhau ? 0 : yaw * .35); np = Math.atan2(dy, 420) * .8; }
    const f = (k, v, s = 8) => { M1[k] += (v - M1[k]) * (1 - Math.exp(-dt * s)); };
    f("lac", kep(ny, -.85, .85)); f("dp", kep(np, -.45, .4)); f("cuoi", ["mung", "vuot", "nhay"].includes(n) ? 1 : 0, 12); f("buon", n === "buon" ? 1 : 0); f("mieng", n === "nhay" ? .8 : mieng1, 20); f("vay", n === "vay" ? 1 : 0); f("liem", n === "liem" ? 1 : 0); f("bep", n === "buon" ? .8 : n === "chay" ? .4 : 0);
    chop -= dt; let nham = n === "ngu" ? 1 : n === "liem" ? .75 : 0; if (chop < 0) { nham = 1; if (chop < -.13) chop = hen(1.6, 5); } M1.mo += ((1 - nham) - M1.mo) * (1 - Math.exp(-dt * 26));
    bo *= Math.exp(-dt * 7); const tho = Math.sin(tg * (n === "ngu" ? 1.7 : 2.6)) * (n === "ngu" ? .035 : .014), nen = 1 - bo * Math.cos(tg * 24) * (bo > .01 ? 1 : 0), A = n === "chay" ? .95 : .5, c = cat;
    c.goc.rotation.y = M1.yaw; c.goc.position.y = M1.dy; c.goc.scale.set((1 + (1 - nen) * .5) * lon, nen * lon, (1 + (1 - nen) * .5) * lon);
    const nun = di ? Math.abs(Math.sin(buoc)) * (n === "chay" ? .1 : .045) : 0;
    c.than.position.set(0, N.by + nun, N.bz); c.than.rotation.set(N.bp + (n === "chay" ? Math.sin(buoc) * .1 : 0), 0, di ? Math.sin(buoc) * .04 : 0); c.than.scale.set(1 + tho, 1 + tho, 1);
    const an = n === "an" ? Math.abs(Math.sin(st.t * 5.5)) * .1 : 0;
    c.dau.position.set(M1.liem * .06, N.hy + nun * 1.2 + tho * 1.4 - an - M1.buon * .16 - M1.liem * .16, N.hz + M1.buon * .1); c.dau.rotation.set(N.hp + M1.dp + M1.buon * .42 + M1.liem * (.35 + Math.sin(tg * 9) * .09), M1.lac + M1.liem * -.35, Math.sin(tg * .9) * .04 + M1.cuoi * Math.sin(tg * 7) * .1 + M1.vay * .14);
    c.co.position.set(0, c.dau.position.y - .56, c.dau.position.z + N.nz + .02); c.co.rotation.x = N.bp * -.12 + .1;
    [0, 1].forEach((i) => {
      const s = i ? 1 : -1, ph = i ? Math.PI : 0, F = c.truoc[i], K = c.sau[i], w = di ? A : 0, tr = n === "keo" || n === "roi" ? Math.sin(tg * 6 + ph) * .28 : 0;
      F.position.set(s * N.fx, N.fy + nun, N.fz); F.rotation.set(N.fr + Math.sin(buoc + ph) * w + tr, 0, 0); F.children[0].position.y = -.34; K.position.set(s * N.kx, N.ky + nun, N.kz); K.rotation.set(N.kr + Math.sin(buoc + ph + (n === "chay" ? .7 : Math.PI)) * w - tr, s * (tu === "ngoi" || tu === "nam" ? .25 : 0) * (N.kr < -.5 ? 1 : 0), 0);
      if (i) { const v = M1.vay, l = M1.liem; F.position.y += v * .3 + l * .22; F.position.x += v * .3 - l * .02; F.rotation.x += v * -2.5 + l * -2.15; F.rotation.z = v * (.62 + Math.sin(tg * 9) * .28) + l * -.25; }
    });
    // đuôi: sóng chạy từ gốc ra ngọn
    c.goD.position.set(0, N.ty + nun, N.tz); const vs = n === "nhay" || n === "mung" ? 9 : di ? 5 : n === "ngu" ? .8 : 2.1, va = n === "mung" ? .13 : n === "ngu" ? .015 : .07;
    c.duoi.forEach((g, i) => { const u = i / 15; g.rotation.x = (i ? N.tc * (1 + u) : N.tr) + Math.sin(tg * vs * .7 - i * .35) * va * .35 * u; g.rotation.z = N.ts * (i ? .62 : .4) + Math.sin(tg * vs - i * .42) * va * (.3 + u); });
    taiT -= dt; if (taiT < -.25) taiT = hen(1.5, 6); c.tai.forEach((g, i) => { const s = i ? 1 : -1; g.rotation.z = -s * (.34 + M1.bep * .75 + c.epTai) + (taiT < 0 && i ? Math.sin(taiT * 50) * .16 : 0); g.rotation.x = -M1.bep * .5; g.rotation.y = s * M1.bep * .4; });
    c.mat.forEach((m, i) => { const kin = Math.max(1 - M1.mo, M1.cuoi); m.mo.visible = kin < .82; m.mo.scale.y = Math.max(.08, 1 - kin) * (1 - M1.buon * .25); m.cung.visible = !m.mo.visible; const cu = M1.cuoi > .5; m.cung.rotation.z = cu ? 0 : Math.PI; m.cung.position.y = cu ? -.05 : .03; m.con.position.set(kep(M1.lac * .09, -.045, .045), kep(-M1.dp * .1, -.04, .04), 0); m.g.rotation.z = (i ? 1 : -1) * M1.buon * -.3; });
    c.mieng.scale.y = .01 + M1.mieng * 1.1; if (c.canh) c.canh.forEach((w, i) => { const s = i ? 1 : -1; w.rotation.set(0, s * .55, s * (.12 + Math.sin(tg * (n === "nhay" || n === "roi" ? 17 : 3)) * .2)); });
  }
  function dat() {
    if (sanKhau || !box) return; const k = co(), [a, b] = gioi(); if (st.n !== "keo") x = kep(x, a, b);
    box.style.transform = `translate3d(${(x - k / 2).toFixed(1)}px,${(-y).toFixed(1)}px,0)`; san.material.opacity = .24 * (1 - Math.min(1, y / 90)) * (1 - M1.dy * .5);
  }
  const anDi = () => document.hidden || !box || (sanKhau ? !sanKhau.isConnected : box.hidden);
  function vong(t) {
    if (!chay) return; requestAnimationFrame(vong); if (anDi()) { last = t; return; }
    const cho = st.n === "ngu" ? 48 : tinh.matches && !sanKhau ? 90 : 0; if (t - last < cho) return; const dt = Math.min(.05, (t - last) / 1000 || .016); last = t;
    nhip(dt); dat(); ren.render(scene, cam);
  }
  function kichCo() {
    W = innerWidth; if (!ren) return; const w = sanKhau ? sanKhau.clientWidth : co(), h = sanKhau ? sanKhau.clientHeight : co(); if (!w || !h) return;
    ren.setPixelRatio(Math.min(2, devicePixelRatio || 1)); ren.setSize(w, h, true); ong(w / h, sanKhau);
  }
  function ong(ti, sk) { cam.aspect = ti; cam.fov = sk ? 27 : 28; cam.position.set(0, sk ? 2.5 : 2.3, sk ? 8.6 * Math.max(1, .9 / ti) : 9); cam.lookAt(0, sk ? 1.5 : 1.6, 0); cam.updateProjectionMatrix(); }

  /* ---------- Ảnh nhỏ của từng món cho cửa hàng ---------- */
  const ANH = new Map();
  function anh(o, id) {
    const k = [o, id, look.long, look.rieng, look.van, look.mat].join(); if (ANH.has(k)) return ANH.get(k); if (!ren) return "";
    const lk = { ...T.MAC, long: look.long, rieng: look.rieng, van: look.van, mat: look.mat, [o]: id }, cu = [cat.lk, { ...N }, { ...M1 }, st, tg, san.visible, cam.fov], d = o === "lung";
    mac(lk); Object.assign(N, d ? TU.dung : TU.ngoi); Object.assign(M1, { yaw: d ? -2.25 : o === "co" || o === "van" ? -.3 : -.35, dy: 0, dp: 0, mo: 1, cuoi: 0, buon: 0, mieng: 0, vay: 0, liem: 0, bep: 0, lac: 0 }); const sk = sanKhau; sanKhau = null; st = { n: "ngoi", t: 0, d: 9 }; if (d) st.n = "dung"; const chopCu = chop; chop = 3; const yw = M1.yaw; nhip(0); M1.yaw = yw; cat.goc.rotation.y = yw; san.visible = false;
    ren.setPixelRatio(1); ren.setSize(176, 176, false); cam.aspect = 1; const [cy, z] = d || o === "van" || o === "long" ? [1.35, 6.9] : o === "co" ? [1.55, 5] : [2.1, 4.7]; cam.fov = 24; cam.position.set(0, cy + .5, z); cam.lookAt(0, cy, 0); cam.updateProjectionMatrix(); ren.render(scene, cam); const u = cv.toDataURL("image/png"); ANH.set(k, u);
    sanKhau = sk; mac(cu[0]); Object.assign(N, cu[1]); Object.assign(M1, cu[2]); st = cu[3]; tg = cu[4]; san.visible = cu[5]; chop = chopCu; kichCo(); return u;
  }

  /* ---------- Lời nói, trái tim, tương tác ---------- */
  function noi(t, giay = 4) { if (!say) return; say.textContent = t; say.classList.add("on"); clearTimeout(sayT); sayT = setTimeout(() => say.classList.remove("on"), giay * 1000); }
  const HAT = { tim: '<path fill="#ff5d78" d="M12 21S3 14.500 3 8.500A4.700 4.700 0 0 1 12 6a4.700 4.700 0 0 1 9 2.500C21 14.500 12 21 12 21z"/>', ca: '<path fill="#5aa9f2" d="M2 12c3-6 11-7 15-1.500L22 7v10l-5-3.500C13 19 5 18 2 12z"/><circle cx="7" cy="11" r="1.300" fill="#12304f"/>', sao: '<path fill="#ffc83d" d="m12 2 3 6.500 7 .800-5.200 4.800 1.400 7L12 17.600 5.800 21l1.400-7L2 9.300l7-.800z"/>', zz: '<path d="M6 6h9l-9 11h9" fill="none" stroke="#7c86ee" stroke-width="3"/>' };
  function hat(k, n = 5) { if (tinh.matches) return; const h = sanKhau || box; if (!h) return; for (let i = 0; i < n; i++) { const s = document.createElement("i"); s.className = "m-hat"; s.innerHTML = `<svg viewBox="0 0 24 24">${HAT[k]}</svg>`; s.style.cssText = `left:${hen(28, 66)}%;top:${hen(18, 42)}%;--dx:${hen(-46, 46).toFixed(0)}px;--dy:${hen(-100, -50).toFixed(0)}px;--q:${hen(-50, 50).toFixed(0)}deg;animation-delay:${(i * .07).toFixed(2)}s`; h.append(s); setTimeout(() => s.remove(), 1700); } }
  const NOI = ["Meo!", "Gãi thêm chút nữa đi.", "Dễ chịu ghê.", "Học thêm một câu nữa nhé.", "Mình ngồi đây học cùng bạn."];
  function vuot() { if (!cat) return; chuot.t = performance.now(); lam("vuot", 1.8); hat("tim", 5); if (Math.random() < .5) noi(NOI[Math.floor(Math.random() * NOI.length)]); }
  function phan(k, loi) { // phản ứng theo việc học
    if (!cat || an) return; chuot.t = performance.now(); if (st.n === "keo") return;
    if (k === "dung") lam("mung", 1.4); if (k === "sai") lam("buon", 1.8); if (k === "gioi" || k === "thuong") { lam("nhay", k === "gioi" ? 1.04 : 1.56); hat(k === "gioi" ? "sao" : "ca", 7); } if (k === "an") { lam("an", 2.4); hat("ca", 3); setTimeout(() => { if (st.n !== "keo") { lam("mung", 1.6); hat("tim", 5); } }, 2400); } if (k === "ngu") { lam("ngu", 12); hat("zz", 3); } if (k === "nhay") lam("nhay", 1.04); if (k === "vay") lam("vay", 3.4); if (k === "vuon") lam("vuon", 2.4); if (loi) noi(loi);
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
    if (cat) return true; if (hong) return false; return (loading = loading || (async () => {
      try {
        G3 = await import("./vendor/three.js"); cv = document.createElement("canvas"); cv.className = "m-cv"; cv.setAttribute("aria-hidden", "true");
        ren = new G3.WebGLRenderer({ canvas: cv, alpha: true, antialias: true, powerPreference: "low-power" }); ren.outputColorSpace = G3.SRGBColorSpace; ren.shadowMap.enabled = true; ren.shadowMap.type = G3.PCFShadowMap; scene = new G3.Scene(); cam = new G3.PerspectiveCamera(28, 1, .1, 40);
        scene.add(new G3.HemisphereLight("#ffffff", "#e8c9b4", 2.5)); den = new G3.DirectionalLight("#fff1dc", 2.4); den.position.set(-2.4, 6, 4.5); den.castShadow = true; den.shadow.mapSize.set(1024, 1024); Object.assign(den.shadow.camera, { left: -2.6, right: 2.6, top: 3.4, bottom: -2.2, near: 1, far: 14 }); den.shadow.normalBias = .04; den.shadow.radius = 5; scene.add(den); const vien = new G3.DirectionalLight("#a9c4ff", 1.6); vien.position.set(3.5, 3, -4); scene.add(vien);
        san = new G3.Mesh(new G3.PlaneGeometry(14, 14), new G3.ShadowMaterial({ opacity: .24 })); san.rotation.x = -Math.PI / 2; san.receiveShadow = true; scene.add(san); cat = dung(); scene.add(cat.goc); mac(thuLook || look, true); x = W ? W - 120 : innerWidth - 120; chay = true; requestAnimationFrame(vong); return true;
      } catch (e) { console.warn("Không vẽ được mèo 3D:", e.message); hong = true; return false; }
    })());
  }
  // Gọi sau mỗi lần vẽ trang: đặt khung vẽ đúng chỗ
  async function dongBo() {
    if (!box) khung(); W = innerWidth; const cho = () => document.getElementById("san-meo"), thi = (typeof TH !== "undefined" && TH && !TH.done && ["test-thu", "thi"].includes(R.v)) || (typeof EX !== "undefined" && EX && !EX.done && R.item && EX.item.id === R.item.id);
    if (!cho() && (an || thi)) { box.hidden = true; sanKhau = null; return; }
    if (!await tai()) { const c = cho(); if (c && !c.querySelector(".meo")) c.insertAdjacentHTML("afterbegin", P.cat); if (!c && !an) { box.hidden = false; box.classList.add("phang"); if (!box.querySelector(".meo")) box.insertAdjacentHTML("afterbegin", P.cat); } return; }
    const c = cho(); if (c) { if (cv.parentNode !== c) { c.prepend(cv); if (!c.dataset.tay) { c.dataset.tay = "1"; tay(c); } } if (sanKhau !== c) { const moi = !sanKhau; sanKhau = c; y = 0; box.hidden = true; if (moi) { xoay = 0; xoayV = 0; lam("vay", 2.6); } } kichCo(); ren.render(scene, cam); } else { const doi = !!sanKhau || cv.parentNode !== box; sanKhau = null; thuLook = null; if (doi) { box.prepend(cv); mac(look); M1.yaw = 0; } box.hidden = an; kichCo(); dat(); }
  }
  return {
    dongBo, anh, phan, noi, hat, tai, vuot: () => vuot(), get san() { return !!cat; }, get hong() { return hong; }, get an() { return an; }, get tt() { return { ...st, x, y }; },
    look(l) { look = { ...T.MAC, ...l }; thuLook = null; if (cat) mac(look); }, thu(l) { thuLook = l ? { ...look, ...l } : null; if (cat) mac(thuLook || look); },
    ban, cap(n) { lon = .86 + n * .035; },
    an1(b) { an = b; try { b ? localStorage.setItem("toeic-meo", "an") : localStorage.removeItem("toeic-meo"); } catch { } dongBo(); },
  };
})();
