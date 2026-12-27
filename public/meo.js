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
    phong: { by: 1, bz: 0, bp: -.38, hy: 1.86, hz: .74, hp: .05, fy: .98, fz: .5, fx: .25, fr: -1.25, ky: .86, kz: -.5, kx: .28, kr: .95, ty: 1, tz: -.72, tr: -1.2, tc: .03, ts: 0, nz: -.2 },
    vuon: { by: .84, bz: -.05, bp: .42, hy: .92, hz: 1.02, hp: -.1, fy: .4, fz: .75, fx: .28, fr: -1.15, ky: .86, kz: -.5, kx: .3, kr: .1, ty: 1.3, tz: -.66, tr: -.2, tc: -.03, ts: 0, nz: -.3 },
  };
  const mem = (a, b, x) => { const t = kep((x - a) / (b - a), 0, 1); return t * t * (3 - 2 * t); };
  // Khối mềm: mô tả bằng khoảng cách tới bề mặt, hòa các khối vào nhau rồi ép lưới cầu lên bề mặt đó
  const cau0 = (p, c, r) => Math.hypot(p[0] - c[0], p[1] - c[1], p[2] - c[2]) - r;
  const bau = (p, c, r) => { const x = p[0] - c[0], y = p[1] - c[1], z = p[2] - c[2], a = Math.hypot(x / r[0], y / r[1], z / r[2]), b = Math.hypot(x / r[0] ** 2, y / r[1] ** 2, z / r[2] ** 2); return b < 1e-6 ? -Math.min(...r) : a * (a - 1) / b; };
  const hoa = (a, b, k) => { const h = Math.max(k - Math.abs(a - b), 0) / k; return Math.min(a, b) - h * h * k / 4; }, khoet = (a, b, k) => -hoa(-a, b, k);
  const MATV = [.265, .015, .565];
  const KH = {
    dau: (p) => { const q = [Math.abs(p[0]), p[1], p[2]]; let d = bau(q, [0, 0, 0], [.745, .63, .64]); d = hoa(d, cau0(q, [.4, -.2, .24], .3), .16); d = hoa(d, bau(q, [0, -.03, .5], [.12, .16, .16]), .12); d = hoa(d, cau0(q, [.075, -.205, .59], .115), .07); d = hoa(d, cau0(q, [0, -.3, .5], .12), .08); return khoet(d, cau0(q, MATV, .192), .035); },
    than: (p) => hoa(hoa(bau(p, [0, -.02, 0], [.5, .47, .74]), cau0(p, [0, .04, .36], .42), .2), bau(p, [0, -.03, -.36], [.53, .49, .46]), .2),
    dui: (p) => bau(p, [0, 0, 0], [.22, .34, .36]),
    ban: (p) => { let d = bau(p, [0, 0, 0], [.165, .125, .19]); for (const [x, z] of [[-.105, .125], [-.037, .17], [.037, .17], [.105, .125]]) d = hoa(d, bau(p, [x, -.02, z], [.052, .078, .08]), .022); return d; },
  };
  const matDo = (f, d, xa = 1.4) => { let t = xa; for (let i = 0; i < 90; i++) { const s = f([d[0] * t, d[1] * t, d[2] * t]); t -= s * .8; if (Math.abs(s) < 1e-4) break; } return [d[0] * t, d[1] * t, d[2] * t]; };
  const phap = (f, p) => { const e = .004, g = [0, 1, 2].map((i) => { const a = [...p], b = [...p]; a[i] += e; b[i] -= e; return f(a) - f(b); }), l = Math.hypot(...g) || 1; return g.map((x) => x / l); };
  const LOP = { nho: 12, to: 22 }; // số lớp lông: mèo nhỏ dưới đáy trang và mèo lớn trên sân khấu
  function dung() {
    const { Group, Mesh, InstancedMesh, BufferAttribute, MeshStandardMaterial, MeshBasicMaterial, ShaderMaterial, SphereGeometry, TorusGeometry, TubeGeometry, CatmullRomCurve3, Vector3, Color, BufferGeometry, Matrix4, Quaternion, Euler } = G3;
    const V3 = (a) => new Vector3(...a), uL = { n: { value: LOP.to }, gio: { value: 0 }, day: { value: 30 } };
    // Lông: vẽ chồng nhiều lớp vỏ, lớp càng ngoài càng thưa
    const long = new MeshStandardMaterial({ vertexColors: true, roughness: .95 });
    long.onBeforeCompile = (s) => {
      s.uniforms.uN = uL.n; s.uniforms.uGio = uL.gio; s.uniforms.uDay = uL.day;
      s.vertexShader = "attribute vec3 aGoc;attribute vec3 aChai;attribute float aDai;uniform float uN;uniform float uGio;varying float vH;varying float vD;varying vec3 vG;\n" + s.vertexShader.replace("#include <begin_vertex>", `vH=float(gl_InstanceID)/(uN-1.);vD=aDai;vG=aGoc;
        vec3 lay=aChai+vec3(sin(uGio*1.7+aGoc.y*5.),0.,cos(uGio*1.3+aGoc.x*5.))*.1;
        vec3 transformed=position+normal*aDai*vH*(1.-.22*vH)+lay*aDai*vH*vH*.75;`);
      s.fragmentShader = `uniform float uDay;varying float vH;varying float vD;varying vec3 vG;
        float bam(vec3 p){p=fract(p*.3183099+.1);p*=17.;return fract(p.x*p.y*p.z*(p.x+p.y+p.z));}
        float nh(vec3 x){vec3 i=floor(x),f=fract(x);f=f*f*(3.-2.*f);return mix(mix(mix(bam(i),bam(i+vec3(1,0,0)),f.x),mix(bam(i+vec3(0,1,0)),bam(i+vec3(1,1,0)),f.x),f.y),mix(mix(bam(i+vec3(0,0,1)),bam(i+vec3(1,0,1)),f.x),mix(bam(i+vec3(0,1,1)),bam(i+vec3(1,1,1)),f.x),f.y),f.z);}
        ` + s.fragmentShader.replace("#include <color_fragment>", `#include <color_fragment>
        float soi=nh(vG*uDay),cum=nh(vG*uDay*.3);
        if(vH>0.&&(vD<.004||soi*.92+cum*.16<vH*.84+.08))discard;
        float co=smoothstep(.004,.03,vD);
        diffuseColor.rgb*=mix(1.,mix(.72,1.1,vH)*(.93+.14*cum),co);`);
    };
    const bong = new MeshBasicMaterial({ colorWrite: false, depthWrite: false }), I4 = new Matrix4(), son = [], LG = [];
    const gan = (geo, goc3, chai, dai) => { geo.setAttribute("aGoc", new BufferAttribute(goc3, 3)); geo.setAttribute("aChai", new BufferAttribute(chai, 3)); geo.setAttribute("aDai", new BufferAttribute(dai, 1)); geo.setAttribute("color", new BufferAttribute(new Float32Array(goc3.length), 3)); };
    const phu = (loai, cha, geo) => { const m = new InstancedMesh(geo, long, LOP.to); for (let i = 0; i < LOP.to; i++) m.setMatrixAt(i, I4); m.frustumCulled = false; m.receiveShadow = true; const b = new Mesh(geo, bong); b.castShadow = true; b.frustumCulled = false; cha.add(m, b); LG.push(m); son.push([loai, geo]); return geo; };
    // ép lưới cầu lên khối mềm; dai: độ dài lông tại một điểm; chai: hướng lông rủ
    const khoi = (loai, cha, f, nx, ny, dai, chai) => {
      const geo = new SphereGeometry(1, nx, ny), v = geo.attributes.position, n = geo.attributes.normal, D = new Float32Array(v.count), C = new Float32Array(v.count * 3);
      for (let i = 0; i < v.count; i++) { const p = matDo(f, [v.getX(i), v.getY(i), v.getZ(i)]), g = phap(f, p); v.setXYZ(i, ...p); n.setXYZ(i, ...g); D[i] = dai(p, g); let c = chai(p); const k = c[0] * g[0] + c[1] * g[1] + c[2] * g[2]; c = c.map((x, j) => x - k * g[j]); const l = Math.hypot(...c) || 1; C.set(c.map((x) => x / Math.max(l, .3)), i * 3); }
      gan(geo, new Float32Array(v.array), C, D); return phu(loai, cha, geo);
    };
    // ống lông uốn theo đường cong, tính lại mỗi khung hình: chân, cổ, đuôi
    const ong1 = (loai, cha, nr, ns, bk, dai, dl) => {
      const geo = new BufferGeometry(), N0 = (nr + 1) * (ns + 1), P0 = new Float32Array(N0 * 3), n0 = new Float32Array(N0 * 3), G0 = new Float32Array(N0 * 3), C0 = new Float32Array(N0 * 3), D0 = new Float32Array(N0), ix = [], lech = son.length * 3.7;
      for (let i = 0; i <= nr; i++) for (let j = 0; j <= ns; j++) { const k = i * (ns + 1) + j, a = j / ns * Math.PI * 2, r = bk(i / nr); G0.set([Math.sin(a) * r, lech - i / nr * dl, Math.cos(a) * r], k * 3); D0[k] = dai(i / nr); if (i < nr && j < ns) ix.push(k, k + ns + 1, k + 1, k + 1, k + ns + 1, k + ns + 2); }
      geo.setAttribute("position", new BufferAttribute(P0, 3)); geo.setAttribute("normal", new BufferAttribute(n0, 3)); gan(geo, G0, C0, D0); geo.setIndex(ix); phu(loai, cha, geo); geo.userData = { lech, dl };
      const t = new Vector3(), u = new Vector3(), w = new Vector3();
      return (diem) => { // diem(s): điểm trên đường cong, s từ 0 tới 1
        u.set(1, 0, 0); let a = diem(0), b;
        for (let i = 0; i <= nr; i++) {
          const s = i / nr; b = diem(Math.min(1, s + .5 / nr)); a = diem(Math.max(0, s - .5 / nr)); t.set(b[0] - a[0], b[1] - a[1], b[2] - a[2]).normalize(); u.addScaledVector(t, -u.dot(t)).normalize(); w.crossVectors(u, t); const p = diem(s), r = bk(s);
          for (let j = 0; j <= ns; j++) { const k = (i * (ns + 1) + j) * 3, x = Math.sin(j / ns * Math.PI * 2), z = Math.cos(j / ns * Math.PI * 2), nx = u.x * x + w.x * z, ny = u.y * x + w.y * z, nz = u.z * x + w.z * z; n0[k] = nx; n0[k + 1] = ny; n0[k + 2] = nz; P0[k] = p[0] + nx * r; P0[k + 1] = p[1] + ny * r; P0[k + 2] = p[2] + nz * r; C0[k] = t.x; C0[k + 1] = t.y; C0[k + 2] = t.z; }
        }
        geo.attributes.position.needsUpdate = geo.attributes.normal.needsUpdate = geo.attributes.aChai.needsUpdate = true;
      };
    };
    const goc = new Group(), than = new Group(), dau = new Group(), co = new Group(), lung = new Group(); goc.add(than, dau, co); than.add(lung);
    const xaMat = (p) => Math.hypot(Math.abs(p[0]) - MATV[0], p[1] - MATV[1], (p[2] - MATV[2]) * .6);
    khoi("dau", dau, KH.dau, 112, 84, (p) => { const m = mem(.185, .3, xaMat(p)) || (p[2] < .2 ? 1 : 0), mom = mem(.1, .34, Math.hypot(p[0], p[1] + .2, (p[2] - .66) * .8)); return (.022 + .05 * mem(.2, .6, Math.abs(p[0])) + .035 * mem(.3, -.2, p[2]) + .025 * mem(-.1, -.4, p[1])) * m * (.35 + .65 * mom) * (p[2] > 0 ? mem(.19, .22, xaMat(p)) : 1); }, (p) => [p[0] * 1.2, p[1] * .7 - .15, -.7]);
    khoi("than", than, KH.than, 60, 44, (p) => .075 + .035 * mem(.1, -.3, p[1]) + .03 * mem(.3, .6, p[2]), (p) => [0, -.55, -1]);
    // tai: lá cong, mặt trước lõm và hồng, viền có lông
    const tai = [-1, 1].map((s) => {
      const g = new Group(); g.position.set(s * .43, .44, 0); g.rotation.z = -s * .34; dau.add(g); const geo = new SphereGeometry(1, 40, 30), v = geo.attributes.position, D = new Float32Array(v.count), C = new Float32Array(v.count * 3), uv = geo.attributes.uv;
      for (let i = 0; i < v.count; i++) { const h = uv.getY(i), a = uv.getX(i) * Math.PI * 2, x = -Math.cos(a), z = Math.sin(a), w = .3 * Math.pow(1 - Math.pow(h, 2.1), .62) * (1 + .1 * Math.sin(h * 3.1)), tr = z > 0, lom = tr ? (1 - x * x) : 0; v.setXYZ(i, x * w + s * .05 * h * h, -.1 + h * .53, z * .1 * (1 - h * .7) - lom * .13 * Math.sin(Math.min(1, h * 1.15) * Math.PI) - x * x * -.05 * (1 - h) + .03); const trong = tr ? mem(.86, .62, Math.abs(x)) : 0; D[i] = .05 * (1 - trong) + trong * .075 * mem(.42, .1, h); C.set([-s * .3 * trong, tr ? .9 : 1, 0], i * 3); }
      geo.computeVertexNormals(); const A = new Float32Array(v.array); for (let i = 0; i < A.length; i += 3) { const z = Math.sin(uv.getX(i / 3) * Math.PI * 2); A[i] += s * 7; geo.userData[i / 3] = z; } gan(geo, A, C, D); geo.userData.tai = Array.from({ length: v.count }, (_, i) => { const a = uv.getX(i) * Math.PI * 2; return [Math.sin(a) > 0 ? mem(.88, .66, Math.abs(Math.cos(a))) : 0, uv.getY(i)]; }); phu("tai", g, geo); return g;
    });
    // Mắt: con nguoi, vân mống mắt và đốm sáng vẽ bằng shader trên một quả cầu
    const mat = [-1, 1].map((s) => {
      const g = new Group(); g.position.set(s * MATV[0], MATV[1], .475); g.rotation.set(0, s * .2, s * .1); dau.add(g);
      const u = { mau: { value: new Color("#5fbf6a") }, nhin: { value: new Vector3(0, 0, 1) }, nguoi: { value: .5 } }, um = { uMau: u.mau, uNhin: u.nhin, uCo: u.nguoi };
      const qua = new Mesh(new SphereGeometry(.222, 48, 36), new ShaderMaterial({ uniforms: um, vertexShader: "varying vec3 vP;varying vec3 vN;varying vec3 vV;void main(){vP=normalize(position);vec4 m=modelViewMatrix*vec4(position,1.);vN=normalize(normalMatrix*normal);vV=normalize(-m.xyz);gl_Position=projectionMatrix*m;}", fragmentShader: `uniform vec3 uMau;uniform vec3 uNhin;uniform float uCo;varying vec3 vP;varying vec3 vN;varying vec3 vV;
        void main(){vec3 g=normalize(uNhin),n=normalize(vN);float r=acos(clamp(dot(normalize(vP),g),-1.,1.));vec3 d=normalize(vP)-g;float a=atan(d.y,d.x);
        float tia=.5+.5*sin(a*46.+sin(a*9.)*3.);vec3 c=mix(uMau*1.25+.06,uMau*.42,smoothstep(.4,1.,r));c+=uMau*.35*tia*smoothstep(uCo,uCo+.12,r)*smoothstep(.86,.55,r);
        c+=(uMau*.9+.12)*smoothstep(.1,-.75,d.y)*smoothstep(uCo-.02,uCo+.25,r)*.75;c*=1.-.4*smoothstep(.15,.8,d.y);
        c=mix(vec3(.012,.01,.016),c,smoothstep(uCo-.025,uCo+.035,r));c=mix(c,vec3(.02,.014,.016),smoothstep(.9,1.02,r));
        vec3 l=normalize(vec3(-.42,.55,1.));float s1=smoothstep(.952,.966,dot(n,normalize(l+vec3(0.,0.,.45))));float s2=smoothstep(.985,.992,dot(n,normalize(vec3(.36,-.3,1.))));
        c=mix(c,vec3(1.),s1*.97);c=mix(c,vec3(1.),s2*.6);c+=vec3(.45,.6,.9)*pow(1.-max(dot(n,vV),0.),3.)*.35;gl_FragColor=vec4(c,1.);
        #include <colorspace_fragment>
        }` })); g.add(qua);
      const miM = new MeshStandardMaterial({ color: "#f39a45", roughness: .95 }), mi = new Mesh(new SphereGeometry(.232, 40, 24, 0, Math.PI * 2, 0, Math.PI / 2), miM), mid = new Mesh(new SphereGeometry(.23, 40, 24, 0, Math.PI * 2, 0, Math.PI / 2), miM); mid.rotation.x = Math.PI; g.add(mi, mid);
      const cung = new Mesh(new TorusGeometry(.13, .021, 10, 32, Math.PI * .86), new MeshBasicMaterial({ color: "#3b2624" })); cung.position.z = .224; g.add(cung); return { g, u, mi, mid, miM, cung };
    });
    const hong1 = new MeshStandardMaterial({ color: "#ee8d95", roughness: .38 }), net = new MeshBasicMaterial({ color: "#4a2f2e" }), rau = new MeshBasicMaterial({ color: "#fffaf2", transparent: true, opacity: .92 }), luoi = new MeshStandardMaterial({ color: "#c9485a", roughness: .5 });
    // mũi hình tim nhỏ, miệng ôm theo mõm
    const mg = new SphereGeometry(1, 32, 24), mv = mg.attributes.position, fm = (p) => hoa(hoa(cau0(p, [.032, .014, 0], .026), cau0(p, [-.032, .014, 0], .026), .03), cau0(p, [0, -.016, .006], .022), .045); for (let i = 0; i < mv.count; i++) mv.setXYZ(i, ...matDo(fm, [mv.getX(i), mv.getY(i), mv.getZ(i)], .2)); mg.computeVertexNormals();
    const tren = (x, y, len = .012) => { const p = matDo(KH.dau, ((a) => { const l = Math.hypot(...a); return a.map((k) => k / l); })([x, y, .68])), n = phap(KH.dau, p); return V3(p.map((k, i) => k + n[i] * len)); };
    const mui = new Mesh(mg, hong1); mui.position.copy(tren(0, -.125, .014)); mui.rotation.x = -.12; dau.add(mui);
    const day = (ds, r) => { const m = new Mesh(new TubeGeometry(new CatmullRomCurve3(ds), 24, r, 8), net); dau.add(m); return m; };
    day([tren(0, -.16), tren(0, -.185), tren(0, -.212)], .007); [-1, 1].forEach((s) => day([tren(0, -.21), tren(s * .03, -.24), tren(s * .075, -.246), tren(s * .115, -.222)], .0075));
    const mieng = new Mesh(new SphereGeometry(.055, 24, 18), luoi); mieng.position.copy(tren(0, -.262, -.012)); dau.add(mieng);
    [-1, 1].forEach((s) => { for (let i = 0; i < 4; i++) { const g0 = tren(s * (.13 + (i % 2) * .03), -.19 - i * .022), d = .46 - (i % 2) * .08; dau.add(new Mesh(new TubeGeometry(new CatmullRomCurve3([g0, V3([g0.x + s * d * .5, g0.y + .06 - i * .035, g0.z + .03]), V3([g0.x + s * d, g0.y + .035 - i * .075, g0.z - .12])]), 14, .0042, 5), rau)); } });
    // chân có khớp, bàn chân có ngón và đệm hồng
    const demM = new MeshStandardMaterial({ color: "#f3a0a6", roughness: .6 });
    const chan = (truoc) => [-1, 1].map((s) => {
      const ban = new Group(); goc.add(ban); khoi("ban", ban, KH.ban, 40, 30, (p) => .026 * mem(-.09, -.02, p[1]) * (1 - .55 * mem(.08, .2, p[2])), () => [0, -.2, 1]);
      [[0, -.112, .02, .062, .03, .05], [-.095, -.082, .14, .024, .018, .026], [-.036, -.086, .185, .025, .018, .027], [.036, -.086, .185, .025, .018, .027], [.095, -.082, .14, .024, .018, .026]].forEach((d) => { const m = new Mesh(new SphereGeometry(1, 18, 14), demM); m.position.set(d[0], d[1], d[2]); m.scale.set(d[3], d[4], d[5]); ban.add(m); });
      let dui = null; if (!truoc) { dui = new Group(); goc.add(dui); khoi("dui", dui, KH.dui, 36, 28, () => .075, () => [0, -1, -.4]); }
      const ve = ong1("chan", goc, 18, 20, truoc ? (t) => .165 - .05 * t : (t) => .16 - .055 * t, (t) => .065 - .03 * t, .7);
      return { ban, dui, dat(h, p, gap) { ban.position.set(...p); const d = [p[0] - h[0], p[1] - h[1], p[2] - h[2]], xa = Math.hypot(...d), g = Math.sqrt(Math.max(0, .8 * .8 - xa * xa)) * gap, q = [(h[0] + p[0]) / 2, (h[1] + p[1]) / 2 + Math.abs(g) * .1, (h[2] + p[2]) / 2 + g]; ve((t) => [0, 1, 2].map((i) => (1 - t) * (1 - t) * h[i] + 2 * t * (1 - t) * q[i] + t * t * (p[i] + (i === 1 ? .03 : 0)))); } };
    });
    const truoc = chan(true), sau = chan(false);
    const coVe = ong1("co", goc, 10, 32, () => .33, () => .1, .5), duoiVe = ong1("duoi", goc, 34, 18, (t) => .085 * Math.pow(Math.max(0, 1 - Math.pow(t, 9)), .5) * (1 - .12 * t) + .002, (t) => .07 + .05 * Math.sin(Math.min(1, t * 1.1) * Math.PI), 1.65);
    const q = new Quaternion(), q1 = new Quaternion(), e1 = new Euler(), dt1 = new Vector3(), dD = Array.from({ length: 17 }, () => [0, 0, 0]);
    const duoi = (gocD, xoay1) => { q.identity(); dD[0] = gocD; for (let i = 0; i < 16; i++) { const [a, b] = xoay1(i); q.multiply(q1.setFromEuler(e1.set(a, 0, b))); dt1.set(0, .1, 0).applyQuaternion(q); dD[i + 1] = [dD[i][0] + dt1.x, dD[i][1] + dt1.y, dD[i][2] + dt1.z]; } duoiVe((t) => { const f = Math.min(15.999, t * 16), i = Math.floor(f), k = f - i, A = dD[Math.max(0, i - 1)], B = dD[i], C = dD[i + 1], D = dD[Math.min(16, i + 2)]; return [0, 1, 2].map((j) => .5 * (2 * B[j] + (C[j] - A[j]) * k + (2 * A[j] - 5 * B[j] + 4 * C[j] - D[j]) * k * k + (3 * B[j] - A[j] - 3 * C[j] + D[j]) * k * k * k)); }); };
    // Tô lông
    const son1 = (lk) => {
      const B = new Color(lk.long === "rieng" ? lk.rieng : T.DO.long[lk.long][2]), hsl = {}; B.getHSL(hsl); const toi = hsl.l < .32, K = new Color("#fffaf3").lerp(B, toi ? .05 : .08), D = toi ? B.clone().lerp(new Color("#ffffff"), .14) : B.clone().multiplyScalar(.42), S = new Color("#3b2d29"), kieu = lk.van, X = new Color("#fff8ec").lerp(B, .26), H = new Color("#f2a0a4"), VM = new Color("#2a1b1b"), c = new Color(), dom = (a, b, d) => Math.sin(a * 3.1 + 1) + Math.sin(b * 3.7 + 2.2) + Math.sin(d * 2.6 + .4), run = (a, b) => Math.sin(a * 23) * .012 + Math.sin(b * 31 + 2) * .01;
      for (const [loai, geo] of son) {
        const v = geo.attributes.aGoc, col = geo.attributes.color, lech = geo.userData.lech || 0;
        for (let i = 0; i < v.count; i++) {
          let x = v.getX(i), y = v.getY(i) - lech, z = v.getZ(i), van = 0, sang = 0; const j = run(x, y + z), doc = loai === "duoi" ? -y / 1.65 : loai === "chan" ? -y / .7 : 0;
          c.copy(kieu === "xiem" ? X : kieu === "tamthe" ? K : B);
          if (kieu === "van") {
            if (loai === "dau") { for (const k of [-.17, 0, .17]) van = Math.max(van, (1 - mem(.02, .06, Math.abs(x - k * (1 + y) + j))) * mem(.2, .33, y)); van = Math.max(van, mem(.25, .8, Math.sin(y * 19 + 1 + j * 30)) * mem(.47, .62, Math.abs(x)) * mem(.5, .25, z)); van = Math.max(van, mem(.25, .8, Math.sin(y * 16 + j * 20)) * mem(.05, -.25, z)); }
            if (loai === "than") van = mem(.2, .85, Math.sin(z * 13 + Math.abs(x) * 2 + j * 40)) * mem(-.2, .08, y); if (loai === "dui") van = mem(.25, .85, Math.sin(y * 14 + z * 5 + j * 30)); if (loai === "chan") van = mem(.35, .9, Math.sin(doc * 13 + j * 20)) * mem(.8, .5, doc); if (loai === "duoi") van = Math.max(mem(.1, .75, Math.sin(doc * 36 + j * 10)), mem(.86, .93, doc)); if (loai === "co") van = mem(.2, .85, Math.sin(y * 24)) * mem(.05, -.2, z);
          }
          if (kieu === "tamthe") { const n = dom(x * 1.6 + (loai === "chan" ? y * 2 : 0), y * 1.5 + (loai === "duoi" ? doc * 3 : 0), z * 1.6 + j * 4) + (loai === "tai" ? (x > 0 ? 1.4 : -1.6) : 0); if (n > .7) c.copy(B); else if (n < -.5) c.copy(S); }
          if (kieu === "xiem") { if (loai === "dau") c.lerp(S, .84 * (1 - mem(.22, .54, Math.hypot(x, y + .1))) * mem(.1, .4, z)); if (loai === "tai" || loai === "duoi" || loai === "ban") c.lerp(S, .86); if (loai === "chan") c.lerp(S, .84 * mem(.35, .85, doc)); } else {
            if (loai === "dau") sang = Math.max((1 - mem(.13, .23, Math.hypot(x * .85, (y + .235) * 1.05) + j)) * mem(.3, .5, z), mem(-.2, -.36, y + j) * mem(.1, .4, z), (kieu !== "tron" ? .32 : .18) * (1 - mem(.2, .29, xaMat([x, y, z]))) * mem(.3, .5, z));
            if (loai === "than") sang = mem(-.08, -.3, y + j - (z > .2 ? (z - .2) * 1.1 : 0)) * (kieu === "tron" ? .6 : 1); if (loai === "co") sang = mem(-.02, .2, z + j) * (kieu === "tron" ? .7 : 1);
            if (kieu !== "tron" && loai === "ban") sang = kieu === "tat" ? 1 : .5; if (kieu === "tat") { if (loai === "chan") sang = mem(.55, .7, doc + j * 2); if (loai === "duoi") sang = mem(.78, .84, doc + j); }
          }
          c.lerp(D, van * .8 * (1 - sang)); c.lerp(K, sang);
          if (loai === "dau" && z > .2) { const r = xaMat([x, y, z]); c.lerp(VM, (1 - mem(.19, .207, r)) * .85); }
          if (loai === "tai") { const [tr, h] = geo.userData.tai[i]; c.lerp(tr && h < .3 ? K : H, tr * (h < .3 ? .75 : .92)); }
          col.setXYZ(i, c.r, c.g, c.b);
        }
        col.needsUpdate = true;
      }
      const e = lk.mat === "hai" ? ["#4aa3f0", "#eeb52c"] : [T.DO.mat[lk.mat][2], T.DO.mat[lk.mat][2]]; mat.forEach((m, i) => { m.u.mau.value.set(e[i]); m.miM.color.copy(kieu === "xiem" ? X.clone().lerp(S, .75) : kieu === "tamthe" ? K : B.clone().lerp(K, .14)); m.cung.material.color.set(toi || kieu === "xiem" ? "#0e0b0f" : "#3b2624"); }); net.color.set(toi || kieu === "xiem" ? "#120d10" : "#4a2f2e"); hong1.color.set(toi || kieu === "xiem" ? "#7a4a50" : "#ee8d95");
    };
    return { goc, than, dau, co, lung, tai, mat, truoc, sau, duoi, coVe, mieng, son1, do: {}, canh: null, lop(to, cao) { uL.n.value = to ? LOP.to : LOP.nho; uL.day.value = kep(cao * .075, 27, 62); LG.forEach((m) => { m.count = uL.n.value; }); }, gio(t) { uL.gio.value = t; } };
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
  let dan = null; // chỗ đứng do trang chỉ định khi cuộn: { x, y, bay, h }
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
    let tu = { ngoi: "ngoi", dung: "dung", di: "dung", chay: "dung", ngu: "nam", keo: "treo", roi: "treo", nhay: "dung", an: "cui", vuon: "vuon", liem: "ngoi", vay: "ngoi", buon: "ngoi", mung: "ngoi", vuot: "ngoi", dan: dan ? (dan.bay ? "phong" : dan.dung ? "dung" : "ngoi") : "ngoi" }[n] || "ngoi", yaw = 0, mieng1 = 0, lac = 0;
    if (di && !sanKhau) { const v = n === "chay" ? 215 : 74, k = xd - x; if (Math.abs(k) < 5 || st.t > st.d) nghi(); else { const s = Math.sign(k), nhanh = v * co() / 168; x += s * Math.min(Math.abs(k), nhanh * dt); yaw = s * 1.22; buoc += dt * (n === "chay" ? 15 : 7.5); } }
    if (dan && !sanKhau && !tinh.matches && !["keo", "roi"].includes(n)) { if (n !== "dan" && n !== "nhay") lam("dan", 1e9); const k = 1 - Math.exp(-dt * (dan.tu += dt) * 40); x += (dan.x - x) * k; y += (dan.y - y) * k; yaw = dan.h * 1.15; } else if (n === "dan") { vy = 0; lam("roi", 1e9); }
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
    c.gio(tg); c.lung.updateMatrix(); const cb = Math.cos(c.than.rotation.x), sb = Math.sin(c.than.rotation.x), tq = (y, z) => [y * cb - z * sb + c.than.position.y, y * sb + z * cb + c.than.position.z];
    { const [a1, a2] = tq(.12, .34), b1 = c.dau.position.y - .24, b2 = c.dau.position.z - .1; c.coVe((t) => [c.dau.position.x * t, a1 + (b1 - a1) * t, a2 + (b2 - a2) * t]); }
    [0, 1].forEach((i) => {
      const s = i ? 1 : -1, ph = i ? Math.PI : 0, L = .67, w = di ? A : 0, tr = n === "keo" || n === "roi" ? Math.sin(tg * 6 + ph) * .28 : 0, v = i ? M1.vay : 0, l = i ? M1.liem : 0;
      const buoc1 = (h, g, p) => [h[0], h[1] - Math.cos(g) * L + Math.max(0, Math.cos(p)) * w * .3 - nun, h[2] - Math.sin(g) * L + Math.sin(p) * w];
      // chân trước: vai đi theo thân, bàn chân chạm sàn rồi mới nhấc
      const F = [s * N.fx, N.fy + nun, N.fz], f1 = buoc1(F, N.fr + tr, buoc + ph), vy1 = [s * .66 + Math.sin(tg * 9) * .13, F[1] + .74, F[2] + .3], li = [s * .1, c.dau.position.y - .3, c.dau.position.z + .66], P2 = f1.map((k, u) => k + (vy1[u] - k) * v + (li[u] - k) * l);
      c.truoc[i].dat([F[0] * .82 + v * s * .1, F[1] + .02 + v * .1, F[2] - .1], P2, -.55 * (1 - v)); c.truoc[i].ban.rotation.set((tu === "treo" ? .5 : 0) + (di ? Math.max(0, Math.cos(buoc + ph)) * .5 : 0) - v * 1.5 - l * 2.2, 0, v * (-.15 - Math.sin(tg * 9) * .25) * s);
      const K = [s * N.kx, N.ky + nun, N.kz], k1 = buoc1(K, N.kr - tr, buoc + ph + (n === "chay" ? .7 : Math.PI)), xoe = N.kr < -.5 ? 1 : 0; k1[0] += s * .05 * xoe; c.sau[i].dat([K[0] * .85, K[1], K[2]], k1, .5); c.sau[i].ban.rotation.set((tu === "treo" ? .5 : 0) + (di ? Math.max(0, Math.cos(buoc + ph + Math.PI)) * .5 : 0), s * .22 * xoe, 0);
      c.sau[i].dui.position.set(K[0] * .95, K[1] + .02, K[2] + (k1[2] - K[2]) * .12); c.sau[i].dui.rotation.set((k1[2] - K[2]) * -.5, s * .2 * xoe, 0);
    });
    // đuôi: sóng chạy từ gốc ra ngọn
    { const vs = n === "nhay" || n === "mung" ? 9 : di ? 5 : n === "ngu" ? .8 : 2.1, va = n === "mung" ? .13 : n === "ngu" ? .015 : .07; c.duoi([0, N.ty + nun, N.tz], (i) => { const u = i / 15; return [(i ? N.tc * (1 + u) : N.tr) + Math.sin(tg * vs * .7 - i * .35) * va * .35 * u, N.ts * (i ? .62 : .4) + Math.sin(tg * vs - i * .42) * va * (.3 + u)]; }); }
    taiT -= dt; if (taiT < -.25) taiT = hen(1.5, 6); c.tai.forEach((g, i) => { const s = i ? 1 : -1; g.rotation.z = -s * (.34 + M1.bep * .75 + c.epTai) + (taiT < 0 && i ? Math.sin(taiT * 50) * .16 : 0); g.rotation.x = -M1.bep * .5; g.rotation.y = s * M1.bep * .4; });
    c.mat.forEach((m, i) => { const kin = Math.max(1 - M1.mo, M1.cuoi), cu = M1.cuoi > .5; m.mi.rotation.x = -1.32 + M1.buon * .42 + kin * 1.72; m.mid.rotation.x = Math.PI + 1.15 - kin * .77; m.cung.visible = kin > .8; m.cung.rotation.z = (cu ? 0 : Math.PI) + (cu ? .22 : .22); m.cung.position.y = cu ? -.06 : .03; m.u.nhin.value.set(kep(M1.lac * .28, -.24, .24), kep(-M1.dp * .3, -.2, .2), 1); m.u.nguoi.value = .5 + M1.vay * .06; });
    c.mieng.scale.set(.9, .01 + M1.mieng * .95, .55); c.mieng.visible = M1.mieng > .04; if (c.canh) c.canh.forEach((w, i) => { const s = i ? 1 : -1; w.rotation.set(0, s * .55, s * (.12 + Math.sin(tg * (n === "nhay" || n === "roi" ? 17 : 3)) * .2)); });
  }
  function dat() {
    if (sanKhau || !box) return; const k = co(), [a, b] = gioi(); if (st.n !== "keo" && st.n !== "dan") x = kep(x, a, b);
    box.style.transform = `translate3d(${(x - k / 2).toFixed(1)}px,${(-y).toFixed(1)}px,0)`; san.material.opacity = .24 * (1 - Math.min(1, (st.n === "dan" ? (dan && dan.bay ? 60 : 0) : y) / 90)) * (1 - M1.dy * .5);
  }
  const anDi = () => document.hidden || !box || (sanKhau ? !sanKhau.isConnected : box.hidden);
  function vong(t) {
    if (!chay) return; requestAnimationFrame(vong); if (anDi()) { last = t; return; }
    const cho = st.n === "ngu" ? 48 : tinh.matches && !sanKhau ? 90 : 0; if (t - last < cho) return; const dt = Math.min(.05, (t - last) / 1000 || .016); last = t;
    nhip(dt); dat(); ren.render(scene, cam);
  }
  function kichCo() {
    W = innerWidth; if (!ren) return; const w = sanKhau ? sanKhau.clientWidth : co(), h = sanKhau ? sanKhau.clientHeight : co(); if (!w || !h) return;
    ren.setPixelRatio(sanKhau ? Math.min(2, Math.max(1.5, devicePixelRatio || 1)) : 2); if (cat) cat.lop(!!sanKhau, h * ren.getPixelRatio()); ren.setSize(w, h, true); ong(w / h, sanKhau);
  }
  function ong(ti, sk) { cam.aspect = ti; cam.fov = sk ? 27 : 28; cam.position.set(0, sk ? 2.5 : 2.3, sk ? 8.6 * Math.max(1, .9 / ti) : 9); cam.lookAt(0, sk ? 1.5 : 1.6, 0); cam.updateProjectionMatrix(); }

  /* ---------- Ảnh nhỏ của từng món cho cửa hàng ---------- */
  const ANH = new Map();
  function anh(o, id) {
    const k = [o, id, look.long, look.rieng, look.van, look.mat].join(); if (ANH.has(k)) return ANH.get(k); if (!ren) return "";
    const lk = { ...T.MAC, long: look.long, rieng: look.rieng, van: look.van, mat: look.mat, [o]: id }, cu = [cat.lk, { ...N }, { ...M1 }, st, tg, san.visible, cam.fov], d = o === "lung";
    mac(lk); Object.assign(N, d ? TU.dung : TU.ngoi); Object.assign(M1, { yaw: d ? -2.25 : o === "co" || o === "van" ? -.3 : -.35, dy: 0, dp: 0, mo: 1, cuoi: 0, buon: 0, mieng: 0, vay: 0, liem: 0, bep: 0, lac: 0 }); const sk = sanKhau; sanKhau = null; st = { n: "ngoi", t: 0, d: 9 }; if (d) st.n = "dung"; const chopCu = chop; chop = 3; const yw = M1.yaw; nhip(0); M1.yaw = yw; cat.goc.rotation.y = yw; san.visible = false;
    ren.setPixelRatio(1); ren.setSize(176, 176, false); cat.lop(false, 176); cam.aspect = 1; const [cy, z] = d || o === "van" || o === "long" ? [1.35, 6.9] : o === "co" ? [1.55, 5] : [2.1, 4.7]; cam.fov = 24; cam.position.set(0, cy + .5, z); cam.lookAt(0, cy, 0); cam.updateProjectionMatrix(); ren.render(scene, cam); const u = cv.toDataURL("image/png"); ANH.set(k, u);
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
    dan(d) { dan = d ? { tu: dan ? dan.tu : 0, ...d } : null; }, ban, cap(n) { lon = .86 + n * .035; },
    an1(b) { an = b; try { b ? localStorage.setItem("toeic-meo", "an") : localStorage.removeItem("toeic-meo"); } catch { } dongBo(); },
  };
})();
