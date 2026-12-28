// Chuỗi ngày, phần thưởng và cửa hàng của linh vật. Dùng chung cho máy chủ (cộng cá, bán đồ) và trang web (hiển thị).
const Thuong = (() => {
  const lui = (k, n = 1) => { const d = new Date(k + "T00:00:00Z"); d.setUTCDate(d.getUTCDate() - n); return d.toISOString().slice(0, 10); };
  const tu = (d) => !!d.wd || Object.values(d.w || {}).filter((v) => v === "k").length >= 8, cau = (d) => !!d.qd || (d.p5 || 0) >= 5 || Object.keys(d.a || {}).length >= 5;
  // Năm loại chuỗi, tính bằng ngày liên tiếp
  const CHUOI = {
    hoc: ["Ngày học đủ", "Đủ 8 từ và 5 câu Part 5", (d) => !!d.wd && !!d.qd], tu: ["Từ vựng", "Nhớ 8 từ trong ngày", tu], cau: ["Part 5", "Làm 5 câu trong ngày", cau],
    nghe: ["Luyện nghe", "Xong một bài nghe", (d) => !!(d.t && d.t.listen)], doc: ["Luyện đọc", "Xong một đoạn đọc", (d) => !!(d.t && d.t.read)],
  };
  const MOC = { hoc: [[3, 15], [7, 40], [14, 80], [30, 200], [60, 400], [100, 800]], khac: [[3, 5], [7, 20], [30, 80], [100, 300]], combo: [[5, 5], [10, 10], [20, 25], [50, 80]] };
  // Chuỗi đang chạy và chuỗi dài nhất. Hôm nay chưa xong thì chuỗi vẫn giữ từ hôm qua
  function chuoi(days, nay) {
    const o = {};
    for (const [k, [, , f]] of Object.entries(CHUOI)) {
      const co = (x) => !!days[x] && f(days[x]); let n = 0, x = co(nay) ? nay : lui(nay); while (co(x)) { n++; x = lui(x); }
      let dai = 0, run = 0, truoc = ""; for (const d of Object.keys(days).filter((y) => y <= nay && co(y)).sort()) { run = truoc && lui(d) === truoc ? run + 1 : 1; truoc = d; dai = Math.max(dai, run); }
      o[k] = { n, dai, nay: co(nay) };
    }
    return o;
  }
  const combo = (days) => Object.values(days).reduce((a, d) => Math.max(a, d.cb || 0), 0);
  // Mọi phần thưởng người này đã đạt: [mã, số cá, lời]. Mỗi mã chỉ được cộng một lần.
  function dat({ days = {}, gr = {}, nay, runs = [], bai = [] }) {
    const o = [], c = chuoi(days, nay);
    for (const k of [lui(nay), nay]) {
      const d = days[k]; if (!d) continue; const x = [["tu", 5, "Xong 8 từ trong ngày"], ["cau", 5, "Xong 5 câu Part 5"], ["nghe", 5, "Xong bài nghe"], ["doc", 5, "Xong bài đọc"]].filter((y) => CHUOI[y[0]][2](d));
      x.forEach(([t, n, l]) => o.push([`ngay:${k}:${t}`, n, l])); if (x.length === 4) o.push([`ngay:${k}:du`, 10, "Xong cả 4 việc trong ngày"]);
    }
    for (const [k, v] of Object.entries(c)) for (const [m, n] of k === "hoc" ? MOC.hoc : MOC.khac) if (v.dai >= m) o.push([`chuoi:${k}:${m}`, n, `Chuỗi ${m} ngày: ${CHUOI[k][0].toLowerCase()}`]);
    const cb = combo(days); for (const [m, n] of MOC.combo) if (cb >= m) o.push([`combo:${m}`, n, `Đúng ${m} câu liền`]);
    for (const [k, v] of Object.entries(gr)) { if (v >= 7) o.push([`gr:${k}`, 15, "Qua một bài ngữ pháp nền"]); if (v >= 10) o.push([`gr10:${k}`, 10, "Đúng hết một bài ngữ pháp"]); }
    runs.forEach((r) => o.push([`thi:${r.id}`, r.kind === "vao" ? 15 : 30, "Nộp " + r.name]));
    bai.forEach((b) => { o.push([`bai:${b.id}`, b.thi ? 15 : 5, "Xong " + b.name]); if (b.het) o.push([`het:${b.id}`, 5, "Đúng hết " + b.name]); });
    return o;
  }
  // [tên, giá cá, giá trị]. Giá 0 là có sẵn
  const DO = {
    long: { den: ["Đen", 0, "#363643"], cam: ["Cam", 0, "#f39a45"], kem: ["Kem", 0, "#f1d9b0"], xam: ["Xám", 0, "#8d95a6"], nau: ["Nâu", 20, "#8a5a3c"], trang: ["Trắng", 30, "#f6f3ee"], xanh: ["Xanh trời", 60, "#6fb4ea"], hong: ["Hồng", 60, "#f49ab9"], tim: ["Tím", 80, "#9a86e8"], bacha: ["Bạc hà", 80, "#74cfae"], vang: ["Vàng kim", 150, "#f2bf2e"], rieng: ["Màu tự chọn", 100, ""] },
    van: { tat: ["Đi tất trắng", 0], tron: ["Một màu", 0], van: ["Vằn", 0], xiem: ["Mèo Xiêm", 60], tamthe: ["Tam thể", 60] },
    mat: { trang: ["Trắng", 0, "#ffffff"], la: ["Xanh lá", 0, "#5fbf6a"], vang: ["Vàng", 0, "#eeb52c"], duong: ["Xanh dương", 20, "#4aa3f0"], tim: ["Tím", 40, "#9b7bf0"], hai: ["Hai màu", 60, "#4aa3f0"] },
    dau: { no: ["Nơ", 20], sinhnhat: ["Mũ sinh nhật", 40], len: ["Mũ len", 40], totnghiep: ["Mũ tốt nghiệp", 80], tainghe: ["Tai nghe", 90], vuongmien: ["Vương miện", 200] },
    kinh: { tron: ["Kính tròn", 40], ram: ["Kính râm", 60] },
    co: { chuong: ["Vòng chuông", 20], khan: ["Khăn len", 40], noco: ["Nơ cổ", 40] },
    lung: { balo: ["Ba lô", 80], choang: ["Áo choàng", 120], canh: ["Đôi cánh", 250] },
    nen: { phong: ["Phòng học", 0], vuon: ["Vườn", 50], bien: ["Bãi biển", 90], tuyet: ["Trời tuyết", 90], sao: ["Trời sao", 150] },
  };
  const O = { long: "Màu lông", van: "Kiểu lông", mat: "Màu mắt", dau: "Trên đầu", kinh: "Kính", co: "Cổ", lung: "Lưng", nen: "Khung cảnh" };
  const BUOC = ["long", "van", "mat", "nen"]; // các ô luôn phải có một món
  const MAC = { long: "den", rieng: "#f39a45", van: "tat", mat: "trang", dau: "", kinh: "", co: "", lung: "", nen: "phong" };
  // Mèo lớn dần theo số lần được cho ăn. Mỗi lần ăn tốn 3 cá
  const AN = 3, CAP = [[0, "Mèo con"], [5, "Mèo nhỡ"], [15, "Mèo lớn"], [35, "Mèo đầu đàn"], [70, "Mèo huyền thoại"]];
  const cap = (an) => CAP.reduce((a, x, i) => (an >= x[0] ? i : a), 0);
  return { chuoi, combo, dat, lui, CHUOI, MOC, DO, O, BUOC, MAC, AN, CAP, cap };
})();
if (typeof module !== "undefined") module.exports = Thuong;
