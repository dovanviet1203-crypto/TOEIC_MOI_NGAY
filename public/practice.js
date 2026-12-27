// Nội dung mẫu cho phần nghe, đọc, ngữ pháp, test đầu vào và thi thử.
// Mỗi câu: { q, opts, ans, ex } và tùy chọn: say (đoạn đọc), pic (hình), doc (đoạn văn), hide (ẩn chữ đáp án), pics (đáp án là hình).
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

  const part1 = [
    { pic: office, opts: ["He's closing a window.", "He's typing on a laptop.", "The desk is being painted.", "He's holding a lamp."], ans: 1, ex: "Người đàn ông đang gõ máy tính. C là bẫy “is being + V3”: không có ai đang sơn bàn. A và D dùng vật có trong hình nhưng sai hành động." },
    { pic: pic(room, "0 0 680 350"), opts: ["Some books are being arranged.", "A woman is sitting at the table.", "Some books have been placed on a shelf.", "The chairs are stacked in a corner."], ans: 2, ex: "Hình không có người nên loại A (đang được sắp xếp) và B. Chỉ có một cái ghế, không xếp chồng, nên loại D." },
  ].map((x) => ({ q: "Nghe 4 câu, chọn câu mô tả đúng hình", hide: true, say: x.opts.map((o, i) => ["ABCD"[i], o]), ...x }));
  const p2 = (kind, q, opts, ans, ex) => ({ kind, q: "Nghe câu hỏi, chọn câu trả lời", hide: true, say: [["", q], ...opts.map((o, i) => ["ABC"[i], o])], opts, ans, ex: `“${q}” ${ex}` });
  const part2 = [
    p2("Câu When", "When does the training session start?", ["In the main conference room.", "At nine thirty tomorrow.", "Yes, I took the train."], 1, "Hỏi thời gian. A trả lời cho Where, C lặp âm train/training."),
    p2("Câu Where", "Where should I leave these invoices?", ["On Ms. Park's desk, please.", "Yesterday afternoon.", "He's leaving soon."], 0, "Hỏi nơi chốn. B trả lời cho When, C lặp âm leave/leaving."),
    p2("Trả lời gián tiếp", "Who's leading the workshop on Friday?", ["It's a great shop.", "At the Friday market.", "The schedule hasn't been posted yet."], 2, "Người đáp chưa biết, nên nói lịch chưa có. Đây là câu trả lời gián tiếp hay gặp."),
    p2("Đề nghị", "Could you send me the sales report?", ["Sure, I'll do it right away.", "The sale ends today.", "About fifty reporters."], 0, "Câu nhờ vả, đáp Sure là đồng ý. B và C chỉ lặp âm."),
  ];
  const group = (say, l) => l.map((x) => ({ say, q: x[0], opts: x[1], ans: x[2], ex: x[3], script: true }));
  const part3 = group([["Nữ", "Hi, Daniel. The projector in room two isn't working, and my client presentation is at three."], ["Nam", "I can bring you the spare one from the storage room. Do you need anything else?"], ["Nữ", "Could you also print ten copies of the agenda?"], ["Nam", "No problem. I'll do that first and then set up the projector."]], [
    ["What is the woman's problem?", ["A meeting was canceled.", "Some equipment is not working.", "A client is late.", "A room is too small."], 1, "“The projector isn't working” được nói lại thành “Some equipment is not working”."],
    ["What does the woman ask the man to do?", ["Print some documents", "Call a client", "Move to another room", "Buy a projector"], 0, "“Print ten copies of the agenda” = “Print some documents”."],
    ["What will the man most likely do next?", ["Set up a projector", "Greet a client", "Print an agenda", "Clean a storage room"], 2, "Anh ấy nói “I'll do that first”, tức là in chương trình họp trước."],
  ]);
  const part4 = group([["Người nói", "Attention, shoppers. Greenway Market will be closing in thirty minutes. Please bring your items to the front registers. And don't forget, starting this Saturday we will be open until ten p.m. on weekends. Visit our service desk to pick up a coupon for your next visit."]], [
    ["Where is the announcement being made?", ["At an airport", "At a supermarket", "At a library", "At a bank"], 1, "“Shoppers”, “Market”, “registers” cho biết đây là siêu thị."],
    ["What will change this Saturday?", ["The store's location", "Some prices", "The weekend hours", "The delivery service"], 2, "“Open until ten p.m. on weekends” là đổi giờ mở cửa cuối tuần."],
    ["What can listeners get at the service desk?", ["A coupon", "A map", "A refund", "A shopping bag"], 0, "“Pick up a coupon for your next visit”."],
  ]);
  const mail = "To: All staff\nFrom: Facilities Department\nSubject: Parking area closure\n\nPlease be advised that the north parking area will be closed (1) March 3 to March 7 for repairs. During this time, employees (2) to park in the south lot. (3) If you need special assistance, please contact our office. We apologize for any (4) this may cause.";
  const part6 = [
    [["from", "since", "until", "by"], 0, "Cặp “from … to …” chỉ khoảng thời gian."],
    [["are asked", "asking", "have asked", "ask"], 0, "Nhân viên được yêu cầu, nên dùng bị động."],
    [["The cafeteria serves lunch daily.", "A shuttle will run between the lot and the main entrance.", "Your parking permit has expired.", "We hired three new drivers."], 1, "Câu trước nói về bãi xe phía nam, nên câu về xe đưa đón nối mạch hợp nhất."],
    [["inconvenient", "inconveniently", "inconvenience", "more inconvenient"], 2, "Sau “any” cần danh từ: any inconvenience."],
  ].map(([opts, ans, ex], i) => ({ doc: mail, blank: i + 1, q: `Chọn đáp án cho chỗ trống (${i + 1})`, opts, ans, ex }));
  const notice = "Riverside Community Center\n\nEvening Photography Class\nTuesdays, 6:30 – 8:30 p.m., April 4 – May 23\nInstructor: Lena Ortiz\n\nThis class is designed for beginners. Participants must bring their own camera; a small number are available to borrow on a first-come, first-served basis. The fee is $80, and members of the center receive a 10 percent discount.\n\nTo register, complete the form on our Web site by March 28. No registrations will be accepted by phone.";
  const part7 = [
    ["Bước 1. Nhìn bố cục: đây là dạng đoạn văn nào?", ["Email", "Thông báo tuyển sinh lớp học", "Hóa đơn", "Tin nhắn chat"], 1, "Có tên nơi tổ chức, thời gian, học phí, cách đăng ký. Không có To/From như email."],
    ["Câu chi tiết: How long is each class session?", ["One hour", "Ninety minutes", "Two hours", "Three hours"], 2, "6:30 đến 8:30 p.m. là hai tiếng."],
    ["Câu yêu cầu: What are interested people asked to do?", ["Call the center", "Complete an online form", "Visit the instructor", "Send a photograph"], 1, "“Complete the form on our Web site”. Không nhận đăng ký qua điện thoại nên loại A."],
    ["Câu tìm hiểu sâu: What is suggested about the center?", ["It offers a membership program.", "It sells cameras.", "It is closed on Tuesdays.", "It recently opened."], 0, "“Members of the center receive a 10 percent discount” cho thấy trung tâm có thẻ thành viên."],
  ].map(([q, opts, ans, ex]) => ({ doc: notice, q, opts, ans, ex }));

  const grammar = {
    list: ["Các loại từ và vị trí trong câu", "Cấu trúc câu: S + V + O", "To be và động từ thường", "Danh từ số ít, số nhiều, mạo từ", "Đại từ và tính từ sở hữu", "Các thì cơ bản", "Giới từ thời gian và nơi chốn", "So sánh hơn, so sánh nhất"],
    rows: [["Danh từ", "Sau a, an, the, my, tính từ", "the report"], ["Động từ", "Sau chủ ngữ", "She works"], ["Tính từ", "Trước danh từ, sau to be", "a new office"], ["Trạng từ", "Bổ nghĩa cho động từ, tính từ", "work quickly"]],
    ex: [["The manager is careful.", "Người quản lý cẩn thận."], ["He drives carefully.", "Anh ấy lái xe cẩn thận."], ["This is a useful tool.", "Đây là một công cụ hữu ích."], ["Our success is important.", "Thành công của chúng ta quan trọng."], ["They quickly finished the work.", "Họ hoàn thành công việc nhanh chóng."]],
    qs: [["She speaks English ___.", ["fluent", "fluently", "fluency"], 1, "Bổ nghĩa cho động từ “speaks” nên dùng trạng từ."], ["We need a ___ plan.", ["simply", "simplify", "simple"], 2, "Trước danh từ “plan” cần tính từ."], ["The ___ starts at nine.", ["meeting", "meet", "met"], 0, "Sau “the” cần danh từ."], ["The room is ___.", ["cleanly", "clean", "cleaner of"], 1, "Sau “is” dùng tính từ."]].map(([q, opts, ans, ex]) => ({ q, opts, ans, ex })),
  };
  const spots = [["on the table", 325, 166, "trên bàn"], ["under the table", 325, 262, "dưới bàn"], ["on top of the shelf", 95, 66, "trên nóc kệ"], ["next to the shelf", 186, 264, "bên cạnh kệ"], ["on the chair", 497, 198, "trên ghế"], ["in the box", 610, 222, "trong thùng"]];
  const five = Q.slice(1, 5).map(([q, opts, ans, ex]) => ({ q, opts, ans, ex }));
  const tag = (l, part) => l.map((x) => ({ ...x, part }));
  const exam = [...tag(part1.slice(0, 1), "Part 1"), ...tag(part2.slice(0, 2), "Part 2"), ...tag(part3.slice(0, 2), "Part 3"), ...tag(five.slice(0, 2), "Part 5"), ...tag(part6.slice(0, 1), "Part 6"), ...tag(part7.slice(1, 3), "Part 7")];
  const vocab = [["agenda", ["ngân sách", "chương trình họp", "hóa đơn", "đồng nghiệp"], 1], ["postpone", ["hoãn lại", "phê duyệt", "tuyển dụng", "mở rộng"], 0], ["reimburse", ["đàm phán", "đặt chỗ", "hoàn trả chi phí", "phân phát"], 2]].map(([w, opts, ans]) => ({ q: `“${w}” nghĩa là gì?`, opts, ans, ex: "" }));
  const place = [...tag(vocab, "Từ vựng"), ...tag([part1[0], part2[0], part2[2]], "Nghe"), ...tag([five[0], part7[1], part7[3]], "Đọc")];
  return { art: (k) => pic(O[k]), room: pic(room, "0 0 680 350"), cat, spots, sets, wordsOf: (k) => words(sets[k]), part1, part2, part3, part4, part6, part7, grammar, exam, place };
})();
