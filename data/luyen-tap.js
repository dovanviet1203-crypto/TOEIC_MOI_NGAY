// Kho luyện tập ban đầu của lớp TOEIC. Chỉ dùng để nạp vào MongoDB lần đầu, sau đó sửa trên trang quản trị.
// p1: [hình, mức, 4 câu, đáp án, giải thích]; p2: [dạng, mức, câu hỏi, 3 câu, đáp án, giải thích]
// p5: [dạng, mức, câu, 4 đáp án, đáp án, giải thích]; nhóm: { lv, kind?, say?|doc, qs: [[dạng, câu, 4 đáp án, đáp án, giải thích]] }
const p1 = [
  ["office", 450, ["He's closing a window.", "He's typing on a laptop.", "The desk is being painted.", "He's holding a lamp."], 1, "Người đàn ông đang gõ máy tính. “Is being painted” là đang được sơn, trong hình không ai sơn bàn."],
  ["room", 600, ["Some books are being arranged.", "A woman is sitting at the table.", "Some books have been placed on a shelf.", "The chairs are stacked in a corner."], 2, "Hình không có người nên loại A và B. Chỉ có một cái ghế, không xếp chồng, nên loại D."],
  ["carrying", 450, ["He's opening a box.", "He's carrying a box.", "He's sitting on a box.", "He's painting a box."], 1, "Người đàn ông đang bê một cái thùng."],
  ["climbing", 450, ["A man is climbing a ladder.", "A man is folding a ladder.", "A ladder is lying on the floor.", "A man is standing under a bridge."], 0, "Người đàn ông đang trèo thang. Thang dựng đứng nên C sai."],
  ["open", 600, ["The box is being sealed.", "The box has been left open.", "The box is on a truck.", "A worker is lifting the box."], 1, "Nắp thùng đang mở, không có người nên loại A và D."],
  ["cup", 450, ["A cup has a handle on one side.", "A cup has fallen over.", "Some cups are being washed.", "Coffee is being poured."], 0, "Chiếc cốc đứng thẳng, có quai ở một bên. Không ai đang rửa hay rót."],
];
const p2 = [
  ["When", 450, "When does the training session start?", ["In the main conference room.", "At nine thirty tomorrow.", "Yes, I took the train."], 1, "Hỏi thời gian. A trả lời cho Where, C lặp âm train/training."],
  ["When", 600, "When will the new printers be delivered?", ["By the end of the week.", "To the third floor.", "The black and white one."], 0, "“By the end of the week” là thời gian. B trả lời cho Where."],
  ["When", 700, "When is the budget proposal due?", ["Ms. Reyes prepared it.", "Didn't you get the reminder this morning?", "About two million dollars."], 1, "Trả lời gián tiếp: lời nhắc sáng nay đã có ngày nộp."],
  ["Where", 450, "Where should I leave these invoices?", ["On Ms. Park's desk, please.", "Yesterday afternoon.", "He's leaving soon."], 0, "Hỏi nơi chốn. B trả lời cho When, C lặp âm leave/leaving."],
  ["Where", 600, "Where can I find the visitor parking area?", ["For two hours.", "Behind the main building.", "I found it yesterday."], 1, "“Behind the main building” là vị trí."],
  ["Who", 700, "Who's leading the workshop on Friday?", ["It's a great shop.", "At the Friday market.", "The schedule hasn't been posted yet."], 2, "Người đáp chưa biết nên nói lịch chưa có. Đây là câu trả lời gián tiếp hay gặp."],
  ["Who", 450, "Who approved the travel request?", ["My supervisor did.", "To Singapore.", "Next Monday."], 0, "Hỏi người. “My supervisor did” trả lời trực tiếp."],
  ["Who", 600, "Who should I contact about my ID badge?", ["In my bag.", "The security office can help you.", "It's a good photo."], 1, "Một bộ phận cũng là câu trả lời cho Who."],
  ["Why", 450, "Why is the lobby closed today?", ["It's near the elevator.", "Because the floor is being repaired.", "At six o'clock."], 1, "Hỏi lý do, đáp bằng Because."],
  ["Why", 700, "Why hasn't the shipment arrived yet?", ["There was a storm on the coast.", "Yes, it's a large ship.", "By express mail."], 0, "Nêu lý do mà không dùng Because. B lặp âm ship."],
  ["How", 450, "How long does the flight take?", ["About three hours.", "Gate twelve.", "It was expensive."], 0, "How long hỏi khoảng thời gian."],
  ["How", 600, "How did you hear about this position?", ["Through a former colleague.", "It's on the left.", "Yes, I can hear you."], 0, "How hỏi cách thức. C lặp từ hear nhưng khác nghĩa."],
  ["How", 800, "How often do you update the customer database?", ["That's handled by the IT team.", "The date is on the form.", "In the storage room."], 0, "Trả lời gián tiếp: việc đó do nhóm IT làm. B lặp âm date/database."],
  ["Yes/No", 450, "Did you finish the sales report?", ["Yes, I sent it this morning.", "It's for sale.", "The reporter called."], 0, "Đáp Yes rồi thêm thông tin. B và C lặp âm."],
  ["Yes/No", 700, "Is the marketing director in the office today?", ["Directly across the street.", "She's at a conference until Thursday.", "The market opens at eight."], 1, "Không nói No, nhưng ý là cô ấy không có ở văn phòng."],
  ["Yes/No", 600, "Could you send me the sales report?", ["Sure, I'll do it right away.", "The sale ends today.", "About fifty reporters."], 0, "Câu nhờ vả, đáp Sure là đồng ý."],
  ["Câu trần thuật", 700, "I can't open the file you sent me.", ["Let me send it in another format.", "The store opens at ten.", "It's in the top drawer."], 0, "Người nói nêu vấn đề, câu đáp đưa cách giải quyết."],
  ["Câu trần thuật", 800, "The client would like to move the meeting to Tuesday.", ["A moving company.", "I'll have to check my calendar.", "It was very interesting."], 1, "Câu báo tin, đáp bằng việc sẽ làm. A lặp âm move/moving."],
];
const p3 = [
  { lv: 600, say: ["Nữ|Hi, Daniel. The projector in room two isn't working, and my client presentation is at three.", "Nam|I can bring you the spare one from the storage room. Do you need anything else?", "Nữ|Could you also print ten copies of the agenda?", "Nam|No problem. I'll do that first and then set up the projector."], qs: [
    ["Vấn đề", "What is the woman's problem?", ["A meeting was canceled.", "Some equipment is not working.", "A client is late.", "A room is too small."], 1, "“The projector isn't working” được nói lại thành “Some equipment is not working”."],
    ["Yêu cầu", "What does the woman ask the man to do?", ["Print some documents", "Call a client", "Move to another room", "Buy a projector"], 0, "“Print ten copies of the agenda” = “Print some documents”."],
    ["Việc tiếp theo", "What will the man most likely do next?", ["Set up a projector", "Greet a client", "Print an agenda", "Clean a storage room"], 2, "Anh ấy nói “I'll do that first”, tức là in chương trình họp trước."]] },
  { lv: 450, say: ["Nam|Good morning. I'd like to pick up a jacket I left here for cleaning on Monday.", "Nữ|Sure. Do you have your receipt with you?", "Nam|I'm sorry, I left it at home. My name is Peter Collins.", "Nữ|That's fine. I just need to see some identification. One moment, please."], qs: [
    ["Nơi chốn", "Where most likely are the speakers?", ["At a clothing store", "At a dry cleaner's", "At a hotel", "At a post office"], 1, "“A jacket I left here for cleaning” cho biết đây là tiệm giặt."],
    ["Vấn đề", "What did the man forget to bring?", ["A receipt", "A jacket", "A credit card", "A coupon"], 0, "“I left it at home”, it là biên lai."],
    ["Yêu cầu", "What does the woman ask to see?", ["A photograph", "A bill", "Identification", "An order form"], 2, "“I just need to see some identification”."]] },
  { lv: 700, say: ["Nữ|Marcus, have you looked at the results of the customer survey?", "Nam|I have. People like our new menu, but many of them said the waiting time is too long, especially at lunch.", "Nữ|Then maybe we should hire another cook for the afternoon shift.", "Nam|Before we do that, let's try letting customers order online. I'll ask our web designer how much it would cost."], qs: [
    ["Chủ đề", "What are the speakers mainly discussing?", ["Survey results", "A new building", "A cooking class", "A holiday schedule"], 0, "Câu đầu hỏi về “results of the customer survey”."],
    ["Chi tiết", "What are customers unhappy about?", ["High prices", "The new menu", "Slow service", "Limited parking"], 2, "“The waiting time is too long” = “Slow service”."],
    ["Việc tiếp theo", "What does the man say he will do?", ["Interview a cook", "Ask about a price", "Print a menu", "Visit a competitor"], 1, "“Ask how much it would cost” = hỏi giá."]] },
];
const p4 = [
  { lv: 600, say: ["Người nói|Attention, shoppers. Greenway Market will be closing in thirty minutes. Please bring your items to the front registers. And don't forget, starting this Saturday we will be open until ten p.m. on weekends. Visit our service desk to pick up a coupon for your next visit."], qs: [
    ["Nơi chốn", "Where is the announcement being made?", ["At an airport", "At a supermarket", "At a library", "At a bank"], 1, "“Shoppers”, “Market”, “registers” cho biết đây là siêu thị."],
    ["Chi tiết", "What will change this Saturday?", ["The store's location", "Some prices", "The weekend hours", "The delivery service"], 2, "“Open until ten p.m. on weekends” là đổi giờ mở cửa cuối tuần."],
    ["Chi tiết", "What can listeners get at the service desk?", ["A coupon", "A map", "A refund", "A shopping bag"], 0, "“Pick up a coupon for your next visit”."]] },
  { lv: 700, say: ["Người nói|Hello, this message is for Ms. Alvarez. This is Kevin from Brightside Dental Clinic. I'm calling because Dr. Patel will be away next Wednesday, so we need to change your ten o'clock appointment. We have openings on Thursday morning and Friday afternoon. Please call us back at 555-0142 by the end of today to let us know which one you prefer."], qs: [
    ["Mục đích", "Why is the speaker calling?", ["To confirm a payment", "To reschedule an appointment", "To advertise a service", "To offer a job"], 1, "“We need to change your appointment” = đổi lịch hẹn."],
    ["Chi tiết", "What does the speaker say about Dr. Patel?", ["She will be unavailable on Wednesday.", "She has moved to a new clinic.", "She is a new patient.", "She called this morning."], 0, "“Will be away” = “will be unavailable”."],
    ["Yêu cầu", "What is the listener asked to do today?", ["Visit the clinic", "Fill out a form", "Return a phone call", "Send an e-mail"], 2, "“Please call us back by the end of today”."]] },
];
const T25 = ["Giới từ", "V-ing, to V", "Từ loại", "Liên từ", "Từ loại", "Từ loại", "Đại từ", "Liên từ", "Liên từ", "Từ loại", "Thì", "Mệnh đề quan hệ", "Giới từ", "Đại từ", "Bị động", "So sánh", "Liên từ", "Giới từ", "Từ loại", "Từ vựng", "Liên từ", "Từ loại", "Giới từ", "Giới từ", "Thì"];
const L25 = [450, 600, 450, 600, 600, 600, 450, 600, 700, 600, 600, 700, 450, 450, 600, 450, 800, 700, 600, 700, 700, 600, 700, 450, 450];
const p5 = [
  ["Thì", 450, "The store ___ at nine o'clock every morning.", ["opens", "opening", "open", "opened up"], 0, "“Every morning” là thói quen, chủ ngữ số ít nên dùng opens."],
  ["Thì", 700, "By the time the guests arrived, the staff ___ the dining room.", ["prepares", "had prepared", "will prepare", "has prepared"], 1, "Việc xong trước một việc khác trong quá khứ dùng quá khứ hoàn thành."],
  ["Thì", 600, "Ms. Ortiz ___ in the Madrid office since last September.", ["works", "worked", "has worked", "is working"], 2, "“Since” đi với hiện tại hoàn thành."],
  ["Bị động", 450, "All visitors ___ to sign in at the front desk.", ["require", "are required", "requiring", "have required"], 1, "Khách được yêu cầu nên dùng bị động."],
  ["Bị động", 600, "The damaged items will be ___ free of charge.", ["replace", "replacing", "replaced", "replacement"], 2, "Sau “will be” với nghĩa bị động cần V3."],
  ["Bị động", 700, "The survey results are currently being ___ by an outside firm.", ["analyzed", "analyzing", "analysis", "analyze"], 0, "“Are being + V3” là bị động tiếp diễn."],
  ["Đại từ", 600, "Mr. Hughes prefers to check the final figures ___.", ["he", "him", "his", "himself"], 3, "Đại từ phản thân nhấn mạnh tự ông ấy làm."],
  ["Đại từ", 700, "The two proposals are similar, but ___ is less expensive than the other.", ["one", "ones", "both", "they"], 0, "“One … the other” dùng khi nói về hai thứ."],
  ["So sánh", 600, "This is the ___ laptop our company has ever produced.", ["light", "lighter", "lightest", "lightly"], 2, "Có “the … ever” nên dùng so sánh nhất."],
  ["So sánh", 700, "The new branch is twice ___ large as the old one.", ["so", "as", "more", "than"], 1, "Cấu trúc “twice as … as”."],
  ["So sánh", 800, "The more carefully you plan, ___ problems you will have.", ["few", "the fewer", "fewest", "the few"], 1, "Cấu trúc “the more …, the fewer …”."],
  ["Mệnh đề quan hệ", 600, "The hotel ___ hosted last year's conference has been renovated.", ["who", "where", "that", "whose"], 2, "Thay cho vật và làm chủ ngữ của “hosted” nên dùng that."],
  ["Mệnh đề quan hệ", 700, "We interviewed an engineer ___ previous company was in Denver.", ["who", "whose", "which", "whom"], 1, "“Whose + danh từ” chỉ sở hữu."],
  ["Mệnh đề quan hệ", 800, "The room in ___ the seminar will be held seats eighty people.", ["that", "where", "which", "what"], 2, "Sau giới từ “in” dùng which, không dùng that."],
  ["V-ing, to V", 450, "We hope ___ you at the opening ceremony.", ["seeing", "to see", "see", "saw"], 1, "“Hope” đi với to V."],
  ["V-ing, to V", 600, "The company is considering ___ a second factory.", ["build", "to build", "building", "built"], 2, "“Consider” đi với V-ing."],
  ["V-ing, to V", 700, "We look forward to ___ with your team.", ["work", "worked", "works", "working"], 3, "“Look forward to” có to là giới từ nên theo sau là V-ing."],
  ["Từ vựng", 450, "Please ___ the attached form and return it by Monday.", ["complete", "compete", "compare", "command"], 0, "“Complete a form” là điền đầy đủ mẫu đơn."],
  ["Từ vựng", 600, "The airline apologized for the ___ caused by the delay.", ["convenience", "inconvenience", "appointment", "agreement"], 1, "Hãng xin lỗi vì sự bất tiện."],
  ["Từ vựng", 800, "The two companies reached a mutually ___ agreement.", ["beneficial", "optional", "temporary", "accidental"], 0, "“Mutually beneficial” là đôi bên cùng có lợi."],
  ["Từ vựng", 900, "The contract may be terminated if either party fails to ___ with its terms.", ["comply", "conduct", "confront", "convey"], 0, "“Comply with” là tuân theo."],
  ["Từ loại", 450, "The hotel is known for its ___ service.", ["friend", "friendly", "friendship", "friends"], 1, "Trước danh từ “service” cần tính từ. Friendly là tính từ dù kết thúc bằng -ly."],
  ["Từ loại", 800, "The technician spoke with great ___ about the new system.", ["enthusiastic", "enthusiastically", "enthusiasm", "enthuse"], 2, "Sau tính từ “great” cần danh từ."],
  ["Từ loại", 900, "The findings were ___ enough to justify further research.", ["conclude", "conclusion", "conclusive", "conclusively"], 2, "Sau “were” và trước “enough” cần tính từ."],
  ["Liên từ", 450, "The café is small, ___ it is always busy.", ["but", "because", "or", "if"], 0, "Hai ý trái nhau nên dùng but."],
  ["Liên từ", 800, "The refund will be issued ___ the returned item has been inspected.", ["once", "despite", "during", "unless of"], 0, "“Once” là ngay sau khi, theo sau là mệnh đề."],
  ["Giới từ", 450, "The meeting will be held ___ the second floor.", ["in", "at", "on", "by"], 2, "Nói tầng nhà dùng on."],
];
const mailPark = "To: All staff\nFrom: Facilities Department\nSubject: Parking area closure\n\nPlease be advised that the north parking area will be closed (1) March 3 to March 7 for repairs. During this time, employees (2) to park in the south lot. (3) If you need special assistance, please contact our office. We apologize for any (4) this may cause.";
const letterGym = "Dear Mr. Dawson,\n\nThank you for (1) a member of Lakeside Fitness Center. Your membership card is enclosed. Please (2) it to the front desk each time you visit. As a new member, you are entitled to one free session with a personal trainer. (3) Our trainers are available seven days a week. If you have any questions, feel free to contact us (4) phone or e-mail.\n\nSincerely,\nHelen Brooks";
const p6 = [
  { lv: 600, kind: "Thông báo nội bộ", doc: mailPark, qs: [
    ["Giới từ", "", ["from", "since", "until", "by"], 0, "Cặp “from … to …” chỉ khoảng thời gian."], ["Bị động", "", ["are asked", "asking", "have asked", "ask"], 0, "Nhân viên được yêu cầu, nên dùng bị động."],
    ["Chèn câu", "", ["The cafeteria serves lunch daily.", "A shuttle will run between the lot and the main entrance.", "Your parking permit has expired.", "We hired three new drivers."], 1, "Câu trước nói về bãi xe phía nam, nên câu về xe đưa đón nối mạch hợp nhất."],
    ["Từ loại", "", ["inconvenient", "inconveniently", "inconvenience", "more inconvenient"], 2, "Sau “any” cần danh từ: any inconvenience."]] },
  { lv: 450, kind: "Thư gửi khách hàng", doc: letterGym, qs: [
    ["V-ing, to V", "", ["become", "becoming", "became", "to become"], 1, "Sau giới từ “for” dùng V-ing."], ["Từ vựng", "", ["present", "prevent", "pretend", "prefer"], 0, "“Present a card” là xuất trình thẻ."],
    ["Chèn câu", "", ["The pool is closed for repairs.", "Call us to schedule yours.", "Your card has been lost.", "We no longer offer classes."], 1, "“Yours” chỉ buổi tập miễn phí vừa nhắc ở câu trước."],
    ["Giới từ", "", ["with", "on", "by", "in"], 2, "“By phone or e-mail” là qua điện thoại hoặc email."]] },
];
const p7 = [
  { lv: 600, kind: "Thông báo tuyển sinh lớp học", doc: "Riverside Community Center\n\nEvening Photography Class\nTuesdays, 6:30 – 8:30 p.m., April 4 – May 23\nInstructor: Lena Ortiz\n\nThis class is designed for beginners. Participants must bring their own camera; a small number are available to borrow on a first-come, first-served basis. The fee is $80, and members of the center receive a 10 percent discount.\n\nTo register, complete the form on our Web site by March 28. No registrations will be accepted by phone.", qs: [
    ["Chi tiết", "How long is each class session?", ["One hour", "Ninety minutes", "Two hours", "Three hours"], 2, "6:30 đến 8:30 p.m. là hai tiếng."],
    ["Chi tiết", "What are interested people asked to do?", ["Call the center", "Complete an online form", "Visit the instructor", "Send a photograph"], 1, "“Complete the form on our Web site”. Không nhận đăng ký qua điện thoại nên loại A."],
    ["Suy luận", "What is suggested about the center?", ["It offers a membership program.", "It sells cameras.", "It is closed on Tuesdays.", "It recently opened."], 0, "“Members of the center receive a 10 percent discount” cho thấy trung tâm có thẻ thành viên."]] },
  { lv: 450, kind: "Tin nhắn", doc: "Nora Kim, 9:12 a.m.\nHi, Sam. I'm at the client's office, but I left the sample catalog on my desk.\n\nSam Doyle, 9:14 a.m.\nDo you want me to bring it to you?\n\nNora Kim, 9:15 a.m.\nThere isn't enough time. Could you take pictures of pages 4 to 8 and send them to me?\n\nSam Doyle, 9:16 a.m.\nNo problem. Give me five minutes.", qs: [
    ["Chi tiết", "What is Ms. Kim's problem?", ["She is late for a flight.", "She forgot to bring a catalog.", "She lost her phone.", "She cannot find an office."], 1, "“I left the sample catalog on my desk”."],
    ["Mục đích câu nói", "At 9:16 a.m., what does Mr. Doyle mean when he writes, “No problem”?", ["He will send some pictures.", "He fixed a computer.", "He will drive to the client.", "He finished a report."], 0, "Anh ấy đồng ý chụp và gửi các trang catalog."]] },
  { lv: 700, kind: "Email và lịch trình", form: "kep", doc: "To: Grace Lin\nFrom: Tom Barker\nDate: June 3\nSubject: Boston trip\n\nHi Grace,\n\nYour trip has been approved. I booked the morning train so you will have time for lunch with Mr. Reed before your presentation. The hotel is a five-minute walk from the convention center. Please keep all of your receipts, and send them to me by June 20.\n\nTom\n=====\nTravel schedule: Grace Lin\n\nJune 12\n8:05 a.m.  Train departs New York\n12:00 p.m.  Arrive in Boston\n12:30 p.m.  Lunch, Harbor Grill\n3:00 p.m.  Presentation, Convention Center, Hall B\n\nJune 13\n10:00 a.m.  Tour of the Reed factory\n2:15 p.m.  Train departs Boston", qs: [
    ["Mục đích", "Why did Mr. Barker send the e-mail?", ["To request a refund", "To give details about a trip", "To cancel a presentation", "To introduce a client"], 1, "Email báo chuyến đi đã được duyệt và nêu các sắp xếp."],
    ["Nối thông tin", "Where will Ms. Lin meet Mr. Reed on June 12?", ["At a train station", "At a hotel", "At the Harbor Grill", "In Hall B"], 2, "Email nói ăn trưa với ông Reed, lịch ghi bữa trưa ở Harbor Grill."],
    ["Chi tiết", "What must Ms. Lin do by June 20?", ["Submit her receipts", "Buy a ticket", "Visit a factory", "Book a hotel"], 0, "“Keep all of your receipts, and send them to me by June 20”."]] },
  { lv: 800, kind: "Quảng cáo, đơn hàng và email", form: "ba", doc: "Oakwood Office Supply\nSpring sale, April 1 to April 15\n\nDesk chairs: 20% off\nOrders over $300: free delivery\nAll sale items can be exchanged within 14 days. No cash refunds on sale items.\n=====\nOrder number: 7741\nDate: April 10\nCustomer: Dana Willis, Merit Travel\n\n4 desk chairs (blue)   $320.00\nDelivery   $0.00\nTotal   $320.00\n=====\nTo: service@oakwoodoffice.example\nFrom: Dana Willis\nDate: April 18\nSubject: Order 7741\n\nMy chairs arrived yesterday. The quality is excellent, but I received gray chairs instead of the color I ordered. I would like the correct ones before our new office opens on April 25. Please let me know when you can pick these up.", qs: [
    ["Nối thông tin", "Why was Ms. Willis not charged for delivery?", ["She is a new customer.", "Her order was over $300.", "Her delivery was late.", "She picked up the items."], 1, "Quảng cáo miễn phí giao hàng cho đơn trên $300, đơn của cô là $320."],
    ["Chi tiết", "What is the problem with the order?", ["The chairs are damaged.", "Some chairs are missing.", "The chairs are the wrong color.", "The price is incorrect."], 2, "Cô đặt màu xanh nhưng nhận màu xám."],
    ["Suy luận", "What will Ms. Willis most likely receive?", ["A cash refund", "An exchange", "A discount coupon", "A free desk"], 1, "Hàng giảm giá không hoàn tiền, chỉ đổi trong 14 ngày, và cô còn trong hạn."],
    ["Chi tiết", "What will happen on April 25?", ["A sale will end.", "A new office will open.", "An order will be placed.", "A store will close."], 1, "“Before our new office opens on April 25”."]] },
];
// Từ vựng cho phần đầu của Test thử, xếp từ A1 đến B2
const tv = [["A1", "ticket", ["vé", "bàn", "đường", "quán"], 0], ["A1", "early", ["muộn", "sớm", "nhanh", "xa"], 1], ["A2", "customer", ["đồng nghiệp", "giám đốc", "khách hàng", "người bán"], 2], ["A2", "borrow", ["cho mượn", "mượn", "trả lại", "mua"], 1], ["A2", "receipt", ["biên lai", "công thức", "lời mời", "tờ rơi"], 0], ["B1", "agenda", ["ngân sách", "chương trình họp", "hóa đơn", "đồng nghiệp"], 1], ["B1", "postpone", ["hoãn lại", "phê duyệt", "tuyển dụng", "mở rộng"], 0], ["B1", "warranty", ["kho hàng", "bảo hành", "cảnh báo", "giấy phép"], 1], ["B2", "reimburse", ["đàm phán", "đặt chỗ", "hoàn trả chi phí", "phân phát"], 2], ["B2", "tentative", ["tạm thời, chưa chốt", "chắc chắn", "bắt buộc", "hấp dẫn"], 0]];
module.exports = { p1, p2, p3, p4, p5, p6, p7, tv, T25, L25 };
