# Ô chữ Truyện Kiều

Ở `/crosswords`, mỗi ô chứa một tiếng của câu thơ. Một đáp án gồm 2–10 tiếng liền nhau trong cùng một dòng của bản văn Nguyễn Du, Truyện Kiều trong ứng dụng. Ô giao phải trùng cả chữ và dấu. Người soạn chọn đáp án và viết gợi ý; các từ chưa tìm được giao điểm vẫn nằm trong kho riêng.

| #   | Công việc                                                                                                        |
| --- | ---------------------------------------------------------------------------------------------------------------- |
| 1   | Mở một đoạn bằng số dòng hoặc đưa đoạn đang đọc từ Phòng đọc vào bàn soạn.                                       |
| 2   | Lấy cụm tiếng ở đúng vị trí trong dòng, kể cả khi một tiếng xuất hiện nhiều lần.                                 |
| 3   | Viết và sửa gợi ý cho từng đáp án, đặt nhan đề công khai và lưu ghi chú soạn bài riêng.                          |
| 4   | Tạo kho từ chờ xếp và đọc lại nguồn trong thẻ mới khi sửa gợi ý.                                                 |
| 5   | Đặt hoặc di chuyển một từ theo hàng, cột và hướng ngang hoặc dọc; bàn soạn giải thích khi vị trí sai.            |
| 6   | Tìm chỗ cho một từ theo tiếng trùng, ưu tiên nhiều giao điểm rồi đến diện tích bao nhỏ.                          |
| 7   | Xếp tiếp cả kho, thử lại từ đang chờ nếu một từ mới tạo thêm giao điểm.                                          |
| 8   | Rút một từ, gỡ khỏi kho hoặc đưa toàn bộ từ về kho để thử bố cục khác; bảng đang dùng phải giữ liên thông.       |
| 9   | Theo số gợi ý ở các ô bắt đầu và chuyển giữa hai hướng tại cùng giao điểm.                                       |
| 10  | Chụp một bản đề đã xếp để giải thử, tiếp tục soạn độc lập với lượt giải.                                         |
| 11  | Điền từng tiếng có dấu và dùng chung câu trả lời ở ô giao giữa hai từ.                                           |
| 12  | Chọn gợi ý theo số và hướng, chuyển trước/sau hoặc đến từ tiếp theo còn ô trống.                                 |
| 13  | Kiểm tra riêng một từ để biết số tiếng đã đúng.                                                                  |
| 14  | Kiểm tra toàn bảng hoặc giải lại đề từ đầu.                                                                      |
| 15  | Xin câu thơ gợi ý đã che đúng vị trí đáp án hoặc mở nguyên câu theo số dòng.                                     |
| 16  | Mở một tiếng còn sai/chưa điền, cập nhật cả từ giao và theo dõi số ô đã mở.                                      |
| 17  | Tiếp tục lượt giải đã lưu trên thiết bị sau khi tải lại trang.                                                   |
| 18  | Trao đổi tệp đề học sinh chỉ gồm từ đã xếp, vị trí nguồn và gợi ý; xem trước rồi bắt đầu một lượt giải độc lập.  |
| 19  | Tải phiếu ô chữ để in ngoại tuyến hoặc bản đáp án giáo viên kèm vị trí tiếng trong dòng nguồn.                   |
| 20  | Sao lưu và phục hồi bản soạn riêng gồm cả kho từ chưa xếp và ghi chú; xác nhận sau khi xem trước.                |
| 21  | Giải ngay ô chữ mẫu bốn đáp án từ bốn câu thơ, tiếp tục lượt mẫu đang dở hoặc xác nhận trước khi đổi từ đề khác. |

Khung có 13 × 13 ô và kho chứa tối đa 24 đáp án. Mọi từ trên bảng được nối bởi giao điểm. Hai ô chạm cạnh phải thuộc cùng một từ theo hướng đó. Thuật toán xếp lần lượt và giữ các từ đã đặt; người soạn có thể tự đổi vị trí khi muốn thử phương án khác.

Tệp đề chứa tọa độ nguồn cần cho việc chấm trên thiết bị; người nhận có thể tìm ra đáp án trong bản văn. Phiếu trắng in gợi ý và số dòng. Bản đáp án in cả tiếng và vị trí nguồn. Nhan đề và gợi ý do người soạn viết là nội dung công khai trong cả ba bản.

Hai kho `kieu-crossword-creator-v1` và `kieu-crossword-player-v1` giữ riêng bản soạn và lượt giải. Nếu trình duyệt chặn lưu, hai bàn vẫn dùng được trong phiên đang mở. Tệp nhập tối đa 170.000 byte, được kiểm tra mã bản văn, nguồn và bố cục trước khi thay bản đang mở.
