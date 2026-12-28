/* Con phố ngoài nhà Mun ở trang chủ: tranh vẽ trên khung cao 1000, mặt đất ở y = 830. Mỗi bậc điểm là một món đồ, cao dần. */
const PHO = (() => {
  const DAT = 830, CUA = [872, 806];
  // x giữa, y mặt đứng, tên tiếng Anh, nghĩa, chỗ treo bảng điểm (x, y)
  const BAC = [[1330, 716, "crate", "thùng gỗ", 1330, 778], [1700, 668, "bench", "ghế dài", 1700, 716], [2070, 588, "mailbox", "hộp thư", 2070, 672], [2440, 512, "wall", "bức tường", 2440, 610], [2850, 422, "awning", "mái hiên", 2850, 474], [3290, 322, "roof", "mái nhà", 3290, 392]];
  const r = (x, y, w, h, f, rx = 5, t = "") => `<rect x="${x}" y="${y}" width="${w}" height="${h}" rx="${rx}" fill="${f}" ${t}/>`, p = (d, f = "none", t = "") => `<path d="${d}" fill="${f}" ${t}/>`, c = (x, y, q, f, t = "") => `<circle cx="${x}" cy="${y}" r="${q}" fill="${f}" ${t}/>`, KV = 'stroke="none"';
  const lap = (n, f) => Array.from({ length: n }, (_, i) => f(i)).join("");
  const do1 = (k, x, y, w, lat) => `<svg x="${x}" y="${y}" width="${w}" height="${w}" viewBox="0 0 100 100" overflow="visible" stroke-width="${(500 / w).toFixed(1)}">${TRUYEN.ve(k).replace(/^<svg[^>]*>|<\/svg>$/g, "")}</svg>`;
  const cuaSo = (x, y, w, h) => `<g>${r(x - 12, y - 12, w + 24, h + 24, "#f5ead8")}<rect class="p-kinh" x="${x}" y="${y}" width="${w}" height="${h}" rx="3"/>${p(`M${x + w / 2} ${y}v${h}M${x} ${y + h / 2}h${w}`, "none", 'stroke="#f5ead8" stroke-width="10"')}${p(`M${x + w * .12} ${y + h * .36}l${w * .2}-${h * .22}`, "none", 'stroke="#fff" stroke-width="6" opacity=".7"')}${r(x - 22, y + h + 10, w + 44, 16, "#e3d2b8")}</g>`;
  const hoa = (x, y, w) => lap(Math.round(w / 34), (i) => { const a = x + 17 + i * 34; return p(`M${a - 20} ${y}q4-34 20-30t20 30z`, "#4f9a5f") + c(a - 6, y - 24, 8, ["#f6c945", "#e8596c", "#fff"][i % 3], 'stroke-width="3"') + c(a + 11, y - 15, 7, ["#e8596c", "#fff", "#f6c945"][i % 3], 'stroke-width="3"'); }) + r(x - 8, y - 4, w + 16, 34, "#b8643f");
  const cay = (x, k = 1) => `<g transform="translate(${x} ${DAT}) scale(${k})">${p("M-16 0q8-60 2-150h28q-6 90 2 150z", "#9a6440")}${p("M-95-190q-30-70 40-90 10-70 80-50 70-10 72 55 55 25 22 85-25 50-85 34-30 26-68 4-48 6-61-38z", "#5aa568")}${p("M-60-205q30 34 70 14M20-300q36-6 48 26", "none", 'stroke-width="5" opacity=".45"')}</g>`;
  const den = (x) => `<g>${r(x - 7, 470, 14, 360, "#3d4458", 4)}${r(x - 22, 806, 44, 24, "#3d4458")}${p(`M${x - 30} 470h60l-12-62h-36z`, "#fff3c4", 'class="p-den"')}${p(`M${x - 28} 408h56l-28-26z`, "#3d4458")}</g>`;
  const gach = (x, y, w, h, mau) => { let s = ""; for (let j = 0, b = y + 30; b < y + h; b += 30, j++) s += `M${x} ${b}h${w}` + lap(Math.floor(w / 70), (i) => { const a = x + 35 + i * 70 + (j % 2 ? 35 : 0); return a < x + w - 4 ? `M${a} ${b - 30}v30` : ""; }); return p(s, "none", `stroke="${mau}" stroke-width="3"`); };

  function nhaMun() { // căn nhà Mun vừa bước ra, cửa đang mở
    return `<g>${r(120, 330, 920, 500, "#6f8fd0")}${p("M120 760h920", "none", 'stroke-width="4"')}${r(120, 760, 920, 70, "#e9dcc6")}${lap(6, (i) => p(`M130 ${392 + i * 60}h900`, "none", 'stroke="#5d7cbd" stroke-width="4"'))}
      ${r(300, 150, 90, 130, "#b8643f")}${r(288, 136, 114, 26, "#d17c52")}${p("M70 340 190 190h780l120 150z", "#d1604c")}${p("M150 290h874M186 242h800", "none", 'stroke="#b04a3a" stroke-width="5"')}${r(60, 330, 1040, 24, "#f5ead8")}
      ${cuaSo(210, 450, 180, 180)}${hoa(210, 668, 180)}${cuaSo(500, 450, 180, 180)}${hoa(500, 668, 180)}
      ${r(778, 494, 188, 336, "#f5ead8")}${r(796, 512, 152, 318, "#3a2b2a", 3)}${r(796, 760, 152, 70, "#c98a50", 0, KV)}${r(812, 560, 60, 74, "#5876b8", 2, KV)}<rect class="p-trong" x="796" y="512" width="152" height="248" stroke="none"/>${p("M948 512l74 26v300l-74-8z", "#d9893f")}${p("M964 548l42 14v90l-42-8zM964 676l42 10v92l-42-8z", "#c17430")}${c(1008, 682, 7, "#ffd25e")}
      ${r(752, 822, 250, 22, "#cdbda5")}${p("M730 494q142-70 284 0z", "#e8c35c")}${r(718, 700, 40, 26, "#ffd25e", 4)}<text x="738" y="720" font-size="22" text-anchor="middle" fill="#1f1b24" stroke="none" font-weight="700">12</text></g>`;
  }
  const bang = (i, t) => { const [, , , , x, y] = BAC[i], w = t.length > 4 ? 150 : 104; return `<g class="p-bang" id="pb-${i}">${r(x - w / 2, y, w, 48, "#fff", 10)}<text x="${x}" y="${y + 36}" font-size="${t.length > 4 ? 30 : 36}" text-anchor="middle" stroke="none" font-weight="700">${t}</text></g>`; };

  function the(ten) { // cả con phố, x từ -1500 đến 5400
    const nen = `${r(-1600, DAT, 7200, 260, "#d9cbb8", 0)}${p(lap(48, (i) => `M${-1600 + i * 150} ${DAT}l-34 74`), "none", 'stroke="#bfae98" stroke-width="4"')}${r(-1600, 904, 7200, 20, "#b9a78f", 0)}${r(-1600, 924, 7200, 900, "#5d6376", 0)}${lap(30, (i) => r(-1560 + i * 240, 966, 130, 12, "#e9e4d4", 3, KV))}`;
    const rao = lap(34, (i) => { const x = -1500 + i * 47; return p(`M${x} ${DAT}v-128l17-20 17 20v128z`, "#fff"); }) + r(-1500, 730, 1600, 16, "#f0ece4", 3);
    const [B1, B2, B3, B4, B5, B6] = BAC;
    return `<svg class="p-the" viewBox="-1600 -400 7200 2200" aria-hidden="true"><g stroke="#1f1b24" stroke-width="5" stroke-linejoin="round" stroke-linecap="round">
      ${nen}${cay(-420, 1.5)}${cay(-980, 1.2)}${rao}${cay(1180, 1.15)}${cay(1900, 1.5)}${den(1505)}${den(2640)}${nhaMun()}
      ${r(B4[0] - 150, B4[1], 300, 318, "#c9705a", 3)}${gach(B4[0] - 150, B4[1], 300, 318, "#a9543f")}${r(B4[0] - 164, B4[1] - 4, 328, 28, "#e9dcc6")}
      ${r(2690, 300, 330, 530, "#f3dcae")}${r(2674, 280, 362, 30, "#8a5a3c")}${r(2730, 560, 110, 270, "#4f8a78")}${r(2746, 580, 78, 120, "#d5effb", 3, 'class="p-kinh"')}${c(2826, 730, 6, "#ffd25e")}${r(2866, 580, 130, 150, "#fff6e8")}<rect class="p-kinh" x="2878" y="592" width="106" height="126"/>${do1("cup", 2898, 640, 66)}
      ${r(3040, B6[1], 500, 508, "#8fb7a4")}${gach(3040, B6[1], 500, 508, "#77a08c")}${r(3022, B6[1] - 4, 536, 34, "#f5ead8")}${cuaSo(3096, 520, 130, 140)}${cuaSo(3354, 520, 130, 140)}${r(3236, 640, 108, 190, "#b8643f")}${r(3254, 660, 72, 80, "#d5effb", 3, 'class="p-kinh"')}${hoa(3096, 700, 130)}${hoa(3354, 700, 130)}
      ${r(2680, B5[1], 340, 16, "#8a5a3c")}${lap(6, (i) => p(`M${2680 + i * 56.7} ${B5[1] + 14}h56.700l${(i - 2) * 3} 96q-28 26-57 0z`, i % 2 ? "#fff" : "#e2604e"))}
      ${r(B1[0] - 82, B1[1], 164, 114, "#d9a066", 3)}${p(`M${B1[0] - 82} ${B1[1] + 28}h164M${B1[0] - 82} ${B1[1] + 86}h164`, "none", 'stroke-width="4"')}${r(B1[0] - 92, B1[1] - 2, 184, 18, "#c98a50", 3)}
      ${r(B2[0] - 140, B2[1] - 74, 280, 20, "#c98a50")}${r(B2[0] - 140, B2[1] - 42, 280, 20, "#c98a50")}${r(B2[0] - 120, B2[1] - 80, 14, 240, "#3d4458", 3)}${r(B2[0] + 106, B2[1] - 80, 14, 240, "#3d4458", 3)}${r(B2[0] - 156, B2[1], 312, 26, "#d9a066")}
      ${r(B3[0] - 14, 740, 28, 90, "#3d4458", 3)}${p(`M${B3[0] - 72} 750V${B3[1] + 60}q0-60 60-60h24q60 0 60 60v102z`, "#e2604e")}${r(B3[0] - 44, B3[1] + 44, 88, 16, "#7d2a22", 6)}${p(`M${B3[0] + 72} ${B3[1] + 104}v-60h34v24h-24v36`, "#ffd25e")}
      ${do1("bike", 2150, 706, 134)}${do1("bus", 3680, 560, 290)}${cay(4100, 1.4)}${cay(4560, 1.1)}</g>
      <rect class="p-dem" x="-1600" y="-400" width="7200" height="2200"/><g class="p-sang">${[[210, 450, 180, 180], [500, 450, 180, 180], [2878, 592, 106, 126], [3096, 520, 130, 140], [3354, 520, 130, 140]].map(([x, y, w, h]) => r(x, y, w, h, "#ffdd86", 3) + p(`M${x + w / 2} ${y}v${h}M${x} ${y + h / 2}h${w}`, "none", 'stroke="#8f8a92" stroke-width="10"')).join("")}${[1505, 2640].map((x) => c(x, 440, 130, "url(#p-quang)") + p(`M${x - 26} 466h52l-11-54h-30z`, "#fff0b8")).join("")}</g>
      <g stroke="#1f1b24" stroke-width="5">${ten.map((t, i) => bang(i, t)).join("")}</g><defs><radialGradient id="p-quang"><stop offset="0" stop-color="#ffe9a0" stop-opacity=".6"/><stop offset="1" stop-color="#ffe9a0" stop-opacity="0"/></radialGradient></defs></svg>`;
  }
  const may = (x, y, k) => `<path class="p-may" transform="translate(${x} ${y}) scale(${k})" d="M-90 30q-40 0-36-34 6-30 40-26 10-46 58-42 38 2 48 34 44-10 56 22 6 44-38 46z"/>`;
  const xa = () => `<svg class="p-xa" viewBox="-800 -400 4000 2200" aria-hidden="true"><g class="p-mays">${[[-300, 180, 1], [260, 90, .8], [820, 230, 1.1], [1380, 110, .9], [1900, 210, 1], [2500, 120, .8]].map((m) => may(...m)).join("")}</g><path class="p-doi" d="M-800 760q200-220 480-110t460-60 520 70 520-90 560 90 480-60 780 100v1200h-4000z"/><path class="p-doi2" d="M-800 830q300-150 620-60t640-50 660 60 700-60 660 50 720-40v1100h-4000z"/></svg>`;
  const chu = () => BAC.map(([x, y, en, vi], i) => `<button class="p-tu" id="pt-${i}" style="--x:${x};--y:${y}" data-act="say" data-arg="${en}" tabindex="-1" aria-label="Nghe từ ${en}, nghĩa là ${vi}">${I.sound}<b lang="en">${en}</b><span>${vi}</span></button>`).join("");
  return { DAT, CUA, BAC, the, xa, chu };
})();
