# Phiếu ra khỏi lớp

Ở `/exit-tickets`, giáo viên phát một vài câu hỏi cuối giờ cùng một đoạn Kiều. Học sinh mở tệp HTML trên thiết bị, làm phiếu bằng trình duyệt và chuyển tệp JSON trở lại cho giáo viên. Bản giao cho học sinh dùng được khi ngắt mạng, kể cả trên thiết bị chưa từng mở ứng dụng.

## 20 công việc

1. Chọn 1–40 dòng liên tiếp theo số của bản nhập, hoặc nhận hai đầu đoạn từ phòng đọc. Giáo viên có thể mở nguyên văn để kiểm tra trước khi giao.
2. Soạn nhan đề và từ một đến ba câu hỏi ngắn cho cùng một đoạn. Có thể thêm, bỏ hoặc đổi thứ tự câu hỏi.
3. Lấy gợi ý về hình ảnh, từ ngữ hoặc lời kể làm điểm xuất phát rồi chỉnh câu hỏi theo bài đọc.
4. Phát tối đa tám phiên bản có mã riêng. Sửa bản soạn và phát lại giữ nguyên nội dung cùng các bài đã thu của lần trước.
5. Mở đúng phiên bản để kiểm tra nội dung, số bài đã thu và trạng thái tiếp nhận.
6. Tải một tệp HTML độc lập gồm nguyên văn, số dòng, nguồn, câu hỏi và mẫu trả lời dành cho học sinh.
7. Thử vai học sinh ngay trên bàn giáo viên, kể cả thao tác tạo tệp trả lời.
8. Với từng câu, chọn dòng dẫn chứng trong đoạn đã giao và viết lời giải thích ngắn.
9. Tự đánh giá riêng từng câu theo ba mức, từ cần hướng dẫn đến có thể giải thích cho bạn.
10. Gửi một điều còn thắc mắc cùng phiếu cuối giờ.
11. Chuyển thiết bị cho bạn tiếp theo, xóa bài đang viết sau khi xác nhận và cấp mã trả lời mới.
12. Nhận nhiều tệp trong một đợt. Kiểm tra bản văn, mã phiếu, mã lần phát, số phiên bản, nội dung câu hỏi và dẫn chứng trước khi đưa từng bài về đúng lần phát.
13. Phân biệt bản tải lại giống hệt với bản dùng cùng mã nhưng khác nội dung. Giáo viên có thể bỏ bài cũ trước khi nhập bản chỉnh sửa.
14. Khóa hoặc mở lại việc nhận bài độc lập cho từng lần phát.
15. Xem mức hiểu của lớp theo từng câu, với số phiếu ở mỗi mức và tổng số phiếu đã nhận của lần phát đó.
16. Xếp các dòng dẫn chứng theo số phiếu đã dùng. Khi bằng nhau, số dòng nhỏ hơn đứng trước. Có liên kết về dòng thơ trong bản đọc.
17. Đọc phản hồi theo mức hiểu ở câu đang xét và lọc những phiếu có thắc mắc để chuẩn bị giải đáp.
18. Tải bản tổng hợp dùng để thảo luận, gồm các câu hỏi đã giao, phân bố tự đánh giá và tần suất dẫn chứng.
19. Ghi riêng việc sẽ dạy tiếp cho từng lần phát, đánh dấu đã thực hiện và mở lại khi sửa kế hoạch.
20. Tải hoặc khôi phục bản sao riêng của giáo viên, kể cả bản soạn dở, các lần phát, bài đã nhận và việc dạy tiếp. Có thể mở một phiếu mới cho lớp khác.

## Dữ liệu và trao đổi

Bàn giáo viên và bản làm dở của học sinh nằm trong bộ nhớ của trang. Hãy lưu bản sao riêng trước khi đóng bàn giáo viên. Trong tệp HTML, học sinh cần tải bản trả lời và chuyển cho giáo viên bằng kênh lớp đang sử dụng. Không cần tài khoản, tên hay kết nối tới dịch vụ. Mỗi lần mở lại tệp HTML hoặc bắt đầu lượt mới sẽ sinh mã ngẫu nhiên khác. Số liệu thống kê đếm bài trả lời, nên hai lượt làm độc lập của cùng một học sinh có thể tạo hai bài.

Một phiên bản nhận tối đa 60 bài. Mỗi đợt nhập tối đa 60 tệp JSON, mỗi tệp tối đa 16 KiB. Giáo viên nhận thông tin tổng hợp về các tệp trùng, xung đột, sai nguồn hoặc không đọc được. Bản sao giáo viên tối đa 5 MiB. Khôi phục kiểm tra mã, thứ tự lần phát, dẫn chứng, mức hiểu và mã trả lời duy nhất trong mỗi lần phát. Nếu cần nhận thêm bài sau khi thay thiết bị, dùng bản sao riêng để giữ mã lần phát.

Tệp HTML chỉ có nội dung học sinh cần làm và các mã trao đổi. Tệp JSON học sinh gồm nội dung đã giao, dòng dẫn, ý trả lời, mức tự đánh giá và câu muốn hỏi. Tệp thống kê TXT tổng hợp số liệu cho toàn bộ lần phát. Bản sao riêng của giáo viên chứa cả lời đáp, thắc mắc và kế hoạch dạy tiếp.

## Kiểm chứng

`tests/exit-ticket.test.ts` kiểm tra bản phát bất biến, phiếu sai lớp, phiên bản rẽ nhánh, dẫn chứng, trùng lặp, giới hạn và mẫu số thống kê. Ca thử dung lượng đi hết tám lần phát và 60 bài mỗi lần. `tests/exit-ticket.spec.ts` kiểm tra hai vòng giao nhận từ bản xem thử và từ tệp HTML thật trong Chromium ngoại tuyến, chế độ dùng chung thiết bị, màn hình 320 px, nội dung bản xuất và khôi phục phiên soạn dở.
