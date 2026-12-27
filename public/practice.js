// Hình vẽ sẵn cho phần nghe: tranh Part 1, từ đơn, căn phòng và chỗ mèo trốn.
const P = (() => {
  const pic = (d, vb = "0 0 100 100") => `<svg class="art" viewBox="${vb}" aria-hidden="true">${d}</svg>`;
  const O = {
    ladder: '<path d="M32 90 42 10M68 90 58 10M35 72h30M37 54h26M39 36h22M41 20h18" stroke="#d9954a" stroke-width="6" fill="none"/>',
    cup: '<path d="M66 42h10a10 10 0 0 1 0 24H66" stroke="#7fc4ee" stroke-width="6" fill="none"/><path d="M24 34h44v34a14 14 0 0 1-14 14H38a14 14 0 0 1-14-14z" fill="#7fc4ee"/>',
    umbrella: '<path d="M50 14v62a9 9 0 0 1-18 0" stroke="#eceef2" stroke-width="5" fill="none"/><path d="M8 50a42 36 0 0 1 84 0q-10-9-21 0-10-9-21 0-11-9-21 0-11-9-21 0z" fill="#ff7f6e"/>',
    key: '<circle cx="30" cy="50" r="16" stroke="#f5c451" stroke-width="8" fill="none"/><path d="M46 50h42M74 50v14M86 50v12" stroke="#f5c451" stroke-width="8" fill="none"/>',
    box: '<path d="M20 38h60v44H20z" fill="#d9a066"/><path d="M20 38 30 24h40l10 14z" fill="#efc08d"/><path d="M45 24h10v24H45z" fill="#b97e45"/>',
    chair: '<path d="M30 14v72M30 56h38v30" stroke="#d9954a" stroke-width="7" fill="none"/><path d="M27 14h7v30h-7z" fill="#d9954a"/>',
  };
  const man = (x, y, arms, legs) => `<circle cx="${x}" cy="${y}" r="9" fill="#f2c4a0"/><path d="M${x} ${y + 10}v28" stroke="#7f8cff" stroke-width="13"/><path d="${arms}" stroke="#f2c4a0" stroke-width="5" fill="none"/><path d="${legs}" stroke="#5f6675" stroke-width="7" fill="none"/>`;
  Object.assign(O, {
    sitting: '<path d="M26 34v54M26 62h34v26" stroke="#d9954a" stroke-width="6" fill="none"/>' + man(40, 20, "M42 34l16 10", "M40 58h22v26"),
    carrying: man(36, 20, "M38 36l22 8M38 42l22 8", "M34 58l-6 30M38 58l8 30") + '<path d="M56 34h28v24H56z" fill="#d9a066"/><path d="M67 34h6v10h-6z" fill="#b97e45"/>',
    climbing: '<path d="M58 94 66 6M84 94 88 6M60 78h25M62 60h24M63 42h24M65 24h22" stroke="#d9954a" stroke-width="5" fill="none"/>' + man(46, 18, "M48 32l18-8M48 38l16 2", "M44 56l18 4M46 56l4 16 12 6"),
    pointing: '<path d="M54 12h40v32H54z" fill="#eceef2"/><path d="M60 36l9-10 8 6 11-13" stroke="#46b877" stroke-width="3" fill="none"/>' + man(28, 26, "M30 40l26-10M26 42l-8 16", "M26 64l-5 28M30 64l6 28"),
    empty: '<path d="M28 18h44l-6 66H34z" fill="#ffffff1a" stroke="#cfe6f5" stroke-width="4"/>',
    full: '<path d="M28 18h44l-6 66H34z" fill="#ffffff1a" stroke="#cfe6f5" stroke-width="4"/><path d="M31 26h38l-5 55H36z" fill="#4fb3e8"/>',
    stacked: '<path d="M30 8h40v26H30zM26 36h48v26H26zM22 64h56v28H22z" fill="#d9a066"/><path d="M46 8h8v10h-8zM46 36h8v10h-8zM46 64h8v10h-8z" fill="#b97e45"/>',
    open: '<path d="M20 44h60v40H20z" fill="#d9a066"/><path d="M20 44 6 28h30l14 16zM80 44l14-16H64L50 44z" fill="#efc08d"/>',
  });
  const room = `<path d="M0 0h680v290H0z" fill="#46506b"/><path d="M0 290h680v60H0z" fill="#8a6a50"/><path d="M270 30h120v90H270z" fill="#a9d8f5" stroke="#eceef2" stroke-width="8"/><path d="M330 30v90M270 75h120" stroke="#eceef2" stroke-width="5"/>
<path d="M40 90h110v200H40z" fill="#a86f3f"/><path d="M50 100h90v50H50zM50 160h90v50H50zM50 220h90v60H50z" fill="#6f4727"/><path d="M58 112h10v38H58zM70 118h9v32h-9z" fill="#ff7f6e"/><path d="M82 108h11v42H82zM60 172h10v38H60z" fill="#7fc4ee"/><path d="M74 176h12v34H74z" fill="#f5c451"/>
<path d="M230 188h190v14H230zM242 202h12v88h-12zM396 202h12v88h-12z" fill="#d9954a"/><path d="M455 140h10v150h-10zM465 222h66v12h-66zM521 234h10v56h-10z" fill="#c9824a"/><path d="M572 240h76v50h-76z" fill="#e0b07c"/><path d="M572 240h76v10h-76z" fill="#8d6239"/>`;
  const cat = '<svg class="meo" viewBox="0 0 60 60" aria-hidden="true"><path d="M44 48c14 0 12-18 6-20" stroke="#ff9142" stroke-width="5" fill="none"/><ellipse cx="30" cy="42" rx="17" ry="14" fill="#ff9142"/><path d="M14 8l9 7h14l9-7v18a16 13 0 0 1-32 0z" fill="#ffa869"/><circle cx="24" cy="24" r="2.4" fill="#1b1c21"/><circle cx="36" cy="24" r="2.4" fill="#1b1c21"/></svg>';
  const office = pic(`<path d="M0 0h680v270H0z" fill="#4c5876"/><path d="M0 270h680v80H0z" fill="#75798c"/><path d="M60 40h150v110H60z" fill="#a9d8f5" stroke="#eceef2" stroke-width="8"/><path d="M135 40v110" stroke="#eceef2" stroke-width="5"/>
<path d="M205 150h14v120h-14z" fill="#33384a"/><path d="M205 232h90v14h-90zM245 246h12v64h-12z" fill="#33384a"/><circle cx="268" cy="92" r="28" fill="#f2c4a0"/><path d="M240 88a28 28 0 0 1 56-6q-24 4-34-6-8 12-22 12z" fill="#2b2320"/><path d="M240 124h52a12 12 0 0 1 12 12v98h-70v-98z" fill="#7f8cff"/><path d="M282 148l54 38h50" stroke="#6a77ee" stroke-width="20" fill="none"/><circle cx="392" cy="186" r="10" fill="#f2c4a0"/><path d="M250 236h84v74" stroke="#2d3347" stroke-width="24" fill="none"/>
<path d="M330 200h300v16H330zM350 216h14v94h-14zM600 216h14v94h-14z" fill="#d9954a"/><path d="M376 194h96v7h-96z" fill="#cfd4de"/><path d="M466 196l30-72h8l-28 74z" fill="#cfd4de"/><path d="M550 200v-60l-28-24" stroke="#f5c451" stroke-width="7" fill="none"/><path d="M500 122l22-24 18 18-20 22z" fill="#f5c451"/><path d="M532 194h38v7h-38z" fill="#f5c451"/>`, "0 0 680 350");

  const N = (w) => ({ q: "Nghe rồi chọn đúng hình", say: [["", w]], word: w });
  const words = (list) => list.map((w, i) => { const o = [...list.filter((x) => x !== w).slice(0, 3)]; const k = i % 4; o.splice(k, 0, w); return { ...N(w), opts: o, pics: true, ans: k, ex: `Từ vừa nghe: ${w}.` }; });
  const sets = { danh: ["ladder", "cup", "umbrella", "key", "box", "chair"], dong: ["sitting", "carrying", "climbing", "pointing"], tinh: ["empty", "full", "stacked", "open"] };

  const spots = [["on the table", 325, 166, "trên bàn"], ["under the table", 325, 262, "dưới bàn"], ["on top of the shelf", 95, 66, "trên nóc kệ"], ["next to the shelf", 186, 264, "bên cạnh kệ"], ["on the chair", 497, 198, "trên ghế"], ["in the box", 610, 222, "trong thùng"]];
  return { has: (k) => k in O, art: (k) => pic(O[k]), room: pic(room, "0 0 680 350"), office, cat, spots, sets, wordsOf: (k) => words(sets[k]) };
})();
