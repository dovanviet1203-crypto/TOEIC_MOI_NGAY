/* Trang chủ: cuộn tới đâu mèo leo tới đó. Vị trí cuộn quyết định mọi thứ, không tự chạy và không cản cuộn. */
const CUON = (() => {
  const kep = (v, a = 0, b = 1) => Math.min(b, Math.max(a, v)), khuc = (v, a, b) => kep((v - a) / (b - a)), em = (t) => 1 - (1 - t) ** 3, muot = (t) => t * t * (3 - 2 * t);
  const giam = matchMedia("(prefers-reduced-motion: reduce)");
  // 0,05 đến 0,92: sáu bậc. Mỗi bậc: đứng yên để đọc chữ, rồi nhảy sang bậc sau trong nửa cuối
  const DAU = .05, CUOI = .92, NHAY = .5;
  let land, leo, buoc = [], lop, mt, what, n = -1, p = -1, chay = false, huong = 1, dich = false;
  const doc = () => { const r = leo.getBoundingClientRect(), h = innerHeight; return { r, h, p: kep(-r.top / Math.max(1, r.height - h)) }; };
  function khung() {
    chay = false; if (!document.body.classList.contains("out")) { MEO.dan(null); return; }
    const d = doc(), trong = d.r.top < d.h * .45 && d.r.bottom > d.h * .75;
    if (d.r.top < d.h && d.r.bottom > 0) {
      const cu = p; p = p < 0 || giam.matches ? d.p : p + (d.p - p) * .16; if (Math.abs(d.p - p) < .0004) p = d.p; if (Math.abs(p - cu) > .0002) huong = p > cu ? 1 : -1;
      const u = khuc(p, DAU, CUOI) * 5.5, i = Math.min(5, Math.floor(u)), f = i < 5 ? khuc(u - i, NHAY, 1) : 0, gan = f > .5 ? i + 1 : i;
      buoc.forEach((b, k) => { const len = k ? em(khuc(u, k - 1, k - .45)) : 1; b.style.transform = `translate3d(0,${((1 - len) * 82).toFixed(2)}%,0)`; });
      lop.forEach((l) => { l.style.transform = `translate3d(${(-p * l.dataset.xa).toFixed(2)}vw,0,0)`; }); mt.style.transform = `translate3d(0,${(-em(p) * (innerWidth < 700 ? 24 : 46)).toFixed(2)}vh,0)`;
      if (gan !== n) { n = gan; stepSang(n); if (n === 5 && !dich && trong) { dich = true; MEO.hat("sao", 9); } if (n < 5) dich = false; }
      if (trong) { const a = buoc[i].getBoundingClientRect(), b = buoc[Math.min(5, i + 1)].getBoundingClientRect(), t = muot(f), bay = f > .02 && f < .98, xa = (r) => r.left + r.width / 2; MEO.dan({ x: xa(a) + (xa(b) - xa(a)) * t, y: d.h - (a.top + (b.top - a.top) * t) + Math.sin(f * Math.PI) * d.h * .09, bay, dung: f > 0 || Math.abs(d.p - p) > .002, h: bay ? huong : 0 }); } else MEO.dan(null);
      if (p !== d.p) hen();
    } else MEO.dan(null);
  }
  const hen = () => { if (!chay) { chay = true; requestAnimationFrame(khung); } };
  // Đổi bậc sáng mà không vẽ lại nút, để bậc không bị giật
  function stepSang(k) { buoc.forEach((b, i) => { b.classList.toggle("on", i === k); b.setAttribute("aria-pressed", i === k); const m = b.querySelector(".meo"), can = i === k && (MEO.an || MEO.hong || giam.matches); if (m && !can) m.remove(); if (!m && can) b.insertAdjacentHTML("beforeend", P.cat); }); what.innerHTML = `<b>${SYS[k][2]}:</b> ${SYS[k][3]}`; what.classList.remove("doi"); void what.offsetWidth; what.classList.add("doi"); }
  return {
    get giam() { return giam.matches; }, hen,
    mo() {
      land = $("land"); leo = $("l-leo"); buoc = [...leo.querySelectorAll(".l-step")]; lop = [...leo.querySelectorAll(".l-lop")]; mt = leo.querySelector(".l-mt"); what = $("l-what"); n = 0;
      land.addEventListener("scroll", hen, { passive: true }); addEventListener("resize", hen); hen();
      if ("IntersectionObserver" in window) { land.classList.add("cuon"); const o = new IntersectionObserver((l) => l.forEach((e) => { if (e.isIntersecting) { e.target.classList.add("ra"); o.unobserve(e.target); } }), { root: land, rootMargin: "0px 0px -8% 0px" }); land.querySelectorAll("[data-hien]").forEach((e) => o.observe(e)); }
    },
    toi(k) { const r = leo.getBoundingClientRect(), q = DAU + (k + .2) / 5.5 * (CUOI - DAU); land.scrollTo({ top: land.scrollTop + r.top + q * (r.height - innerHeight), behavior: giam.matches ? "auto" : "smooth" }); },
  };
})();
