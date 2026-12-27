// Phần mất gốc ban đầu. Quản trị viên sửa trên trang quản trị, bản sửa nằm trong MongoDB (xem lib/goc.js).
module.exports = {
  // Bài ngữ pháp nền. n là mã cố định của bài, câu luyện trong kho trỏ tới mã này.
  bai: [
    {"n":1,"on":true,"t":"Các loại từ và vị trí trong câu","lead":"Biết loại từ thì đoán được chỗ trống cần gì, kể cả khi chưa hiểu cả câu.","head":["Loại từ","Đứng ở đâu","Ví dụ"],"rows":[["Danh từ","Sau a, an, the, my, tính từ","the report"],["Động từ","Sau chủ ngữ","She works"],["Tính từ","Trước danh từ, sau to be","a new office"],["Trạng từ","Bổ nghĩa cho động từ, tính từ","work quickly"]],"ex":[["He drives carefully.","Anh ấy lái xe cẩn thận."],["This is a useful tool.","Đây là một công cụ hữu ích."],["Our success is important.","Thành công của chúng ta quan trọng."]]},
    {"n":2,"on":true,"t":"Cấu trúc câu: S + V + O","lead":"Câu tiếng Anh luôn cần chủ ngữ và một động từ chính. Tìm được hai phần này là hiểu khung câu.","head":["Thành phần","Trả lời câu hỏi","Ví dụ"],"rows":[["Chủ ngữ (S)","Ai, cái gì làm","The manager"],["Động từ (V)","Làm gì","signed"],["Tân ngữ (O)","Làm với ai, cái gì","the contract"],["Thời gian, nơi chốn","Khi nào, ở đâu","yesterday, in Hanoi"]],"ex":[["The manager signed the contract yesterday.","Quản lý đã ký hợp đồng hôm qua."],["My team uses this software.","Nhóm tôi dùng phần mềm này."],["The train arrived late.","Tàu đến muộn."]]},
    {"n":3,"on":true,"t":"To be và động từ thường","lead":"To be nối chủ ngữ với tính từ hoặc danh từ. Động từ thường nói về hành động và cần do, does, did khi hỏi hoặc phủ định.","head":["Loại câu","To be","Động từ thường"],"rows":[["Khẳng định","She is busy.","She works here."],["Phủ định","She is not busy.","She does not work here."],["Câu hỏi","Is she busy?","Does she work here?"],["Quá khứ","She was busy.","She worked here."]],"ex":[["The office is closed on Sunday.","Văn phòng đóng cửa Chủ nhật."],["We do not accept cash.","Chúng tôi không nhận tiền mặt."],["Does the price include tax?","Giá đã gồm thuế chưa?"]]},
    {"n":4,"on":true,"t":"Danh từ số ít, số nhiều, mạo từ","lead":"Danh từ đếm được số ít luôn cần từ đứng trước như a, an, the. Danh từ không đếm được không thêm s.","head":["Trường hợp","Dùng","Ví dụ"],"rows":[["Một, chưa xác định","a, an","a desk, an invoice"],["Đã biết là cái nào","the","the desk by the door"],["Nhiều, đếm được","many, few, thêm s","many employees"],["Không đếm được","much, little","much information"]],"ex":[["I need an umbrella.","Tôi cần một cái dù."],["The meeting on Monday was short.","Cuộc họp hôm thứ Hai ngắn."],["We don't have much time.","Chúng ta không có nhiều thời gian."]]},
    {"n":5,"on":true,"t":"Đại từ và tính từ sở hữu","lead":"Nhìn vị trí để chọn: trước động từ là chủ ngữ, sau động từ hoặc giới từ là tân ngữ, trước danh từ là tính từ sở hữu.","head":["Vị trí","Dùng","Ví dụ"],"rows":[["Chủ ngữ","I, he, she, we, they","They called."],["Tân ngữ","me, him, her, us, them","Call them."],["Trước danh từ","my, his, her, our, their","their office"],["Đứng một mình","mine, his, hers, ours, theirs","It is theirs."]],"ex":[["Please send me your address.","Vui lòng gửi tôi địa chỉ của bạn."],["This desk is hers.","Bàn này là của cô ấy."],["He did it himself.","Anh ấy tự làm việc đó."]]},
    {"n":6,"on":true,"t":"Các thì cơ bản","lead":"Tìm từ chỉ thời gian trong câu trước, rồi mới chọn thì.","head":["Thì","Dấu hiệu","Ví dụ"],"rows":[["Hiện tại đơn","every day, usually","She works every day."],["Hiện tại tiếp diễn","now, at the moment","She is working now."],["Quá khứ đơn","yesterday, last week, ago","She worked yesterday."],["Hiện tại hoàn thành","since, for, already","She has worked since May."],["Tương lai","tomorrow, next week","She will work tomorrow."]],"ex":[["They moved here two years ago.","Họ chuyển đến đây hai năm trước."],["I have already sent the e-mail.","Tôi đã gửi email rồi."],["The shop will open next month.","Cửa hàng sẽ mở tháng sau."]]},
    {"n":7,"on":true,"t":"Giới từ thời gian và nơi chốn","lead":"In dùng cho khoảng lớn, on cho ngày và bề mặt, at cho giờ và một điểm cụ thể.","head":["Giới từ","Thời gian","Nơi chốn"],"rows":[["in","in May, in 2026","in the room"],["on","on Monday, on May 5","on the table"],["at","at 9 o'clock, at noon","at the airport"],["by","by Friday (trước hoặc đúng)","by the window (cạnh)"],["until","until Friday (kéo dài đến)",""]],"ex":[["The class starts at seven.","Lớp học bắt đầu lúc bảy giờ."],["The store is open until ten.","Cửa hàng mở đến mười giờ."],["Your keys are on the desk.","Chìa khóa của bạn ở trên bàn."]]},
    {"n":8,"on":true,"t":"So sánh hơn, so sánh nhất","lead":"Từ ngắn thêm -er, -est. Từ dài dùng more, most. Thấy than là so sánh hơn, thấy the thường là so sánh nhất.","head":["Kiểu","Từ ngắn","Từ dài"],"rows":[["So sánh hơn","cheaper than","more expensive than"],["So sánh nhất","the cheapest","the most expensive"],["Bằng nhau","as cheap as","as expensive as"],["Đặc biệt","good, better, best","bad, worse, worst"]],"ex":[["This hotel is cheaper than that one.","Khách sạn này rẻ hơn khách sạn kia."],["It is the most popular dish.","Đó là món được ưa thích nhất."],["She is as busy as her boss.","Cô ấy bận như sếp mình."]]}
  ],
  // Từ đơn có hình. pic là tên hình vẽ sẵn hoặc mã hình tải lên
  tu: [
    {"w":"ladder","m":"cái thang","nhom":"danh","pic":"ladder"},
    {"w":"cup","m":"cái cốc","nhom":"danh","pic":"cup"},
    {"w":"umbrella","m":"cái ô","nhom":"danh","pic":"umbrella"},
    {"w":"key","m":"chìa khóa","nhom":"danh","pic":"key"},
    {"w":"box","m":"cái hộp","nhom":"danh","pic":"box"},
    {"w":"chair","m":"cái ghế","nhom":"danh","pic":"chair"},
    {"w":"sitting","m":"đang ngồi","nhom":"dong","pic":"sitting"},
    {"w":"carrying","m":"đang mang","nhom":"dong","pic":"carrying"},
    {"w":"climbing","m":"đang trèo","nhom":"dong","pic":"climbing"},
    {"w":"pointing","m":"đang chỉ","nhom":"dong","pic":"pointing"},
    {"w":"empty","m":"trống","nhom":"tinh","pic":"empty"},
    {"w":"full","m":"đầy","nhom":"tinh","pic":"full"},
    {"w":"stacked","m":"xếp chồng","nhom":"tinh","pic":"stacked"},
    {"w":"open","m":"đang mở","nhom":"tinh","pic":"open"}
  ],
  // Cặp âm gần giống: [từ 1, từ 2, nghĩa 1, nghĩa 2]
  gan: [["ship","sheep","tàu","con cừu"],["live","leave","sống","rời đi"],["fill","feel","điền đầy","cảm thấy"],["bed","bad","giường","tệ"],["pen","pan","bút","chảo"],["price","prize","giá","giải thưởng"],["walk","work","đi bộ","làm việc"],["cap","cup","mũ lưỡi trai","cốc"],["desk","disk","bàn làm việc","đĩa"],["low","law","thấp","luật"],["copy","coffee","bản sao","cà phê"],["fourteen","forty","mười bốn","bốn mươi"],["thirteen","thirty","mười ba","ba mươi"],["sit","seat","ngồi","chỗ ngồi"],["lunch","launch","bữa trưa","ra mắt"],["file","pile","hồ sơ","chồng, đống"]],
  // Từ để nghe và gõ lại
  go: ["office","ticket","table","phone","window","paper","hotel","train","doctor","market","lunch","garden","letter","bridge","camera","coffee"],
  // Chỗ mèo trốn trong căn phòng: câu tiếng Anh, nghĩa, tọa độ trong khung 680 x 350
  vitri: [
    {"en":"on the table","vi":"trên bàn","x":325,"y":166},
    {"en":"under the table","vi":"dưới bàn","x":325,"y":262},
    {"en":"on top of the shelf","vi":"trên nóc kệ","x":95,"y":66},
    {"en":"next to the shelf","vi":"bên cạnh kệ","x":186,"y":264},
    {"en":"on the chair","vi":"trên ghế","x":497,"y":198},
    {"en":"in the box","vi":"trong thùng","x":610,"y":222}
  ],
};
