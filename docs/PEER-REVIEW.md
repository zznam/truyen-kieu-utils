# Góp ý bài đọc ẩn danh

Ở `/peer-review`, giáo viên giao một đoạn Kiều để mỗi học sinh viết cách hiểu ngắn, ghép bài cho bạn đọc và duyệt góp ý trước khi trả cho người viết. Hai loại thẻ HTML dùng được trên thiết bị ngoại tuyến. Giáo viên giữ bảng ghép bút trong phiên làm việc của mình.

## 20 công việc

1. Mở vòng cho 2–24 bút, chọn 1–40 dòng liên tiếp và viết đề đọc chung. Liên kết từ phòng đọc điền sẵn đoạn nguồn.
2. Phát riêng cho từng bút một thẻ viết HTML có đề, nguyên văn, số dòng, nguồn và mẫu trả bài. Có thể gửi tệp cho học sinh chưa mở ứng dụng.
3. Viết một cách hiểu ngắn, chọn dòng thơ làm bằng chứng và tạo tệp JSON nộp cho giáo viên.
4. Ghi trực tiếp bài và dòng dẫn của từng bút trên bàn giáo viên, kể cả bài được chép từ giấy. Bản sao có thể giữ bài đang viết dở.
5. Theo dõi bút đã đủ bài, bút thiếu bài và bút tạm rút. Có thể cho bút trở lại trước khi chia lượt.
6. Thu nhiều bài hoặc góp ý trong một đợt, xem số lượng đã nhận, trùng, xung đột, hết hiệu lực và không hợp lệ.
7. Chốt danh sách các bút tham gia đã có bài và dòng dẫn. Bản bài dùng để góp ý được giữ cố định trong vòng đó.
8. Chọn một hoặc hai người đọc cho mỗi bài. Chia theo vòng tròn đã xáo thứ tự để mỗi bút nhận và viết số góp ý bằng nhau, gặp các bạn khác nhau và tránh tự đọc bài mình.
9. Giao một thẻ đọc ẩn danh cho từng lượt. Thẻ chứa một bài, dòng mà người viết đã dẫn, đề và nguyên văn đoạn thơ.
10. Người đọc chọn dòng làm căn cứ cho nhận xét, nêu một điểm thuyết phục, đề xuất một cách sửa và có thể hỏi thêm người viết.
11. Đối chiếu tệp trả với đúng vòng, mã lượt, đề, khoảng dòng và bản bài đã giao. Các dòng được trích phải thuộc đoạn thơ của vòng.
12. Nhận diện bản tải lại giống hệt và báo xung đột nếu một mã gửi nội dung khác. Giáo viên có thể xóa bài viết chưa chốt để nhận bản thay.
13. Theo dõi lượt còn thiếu, góp ý chờ duyệt và góp ý đã duyệt trên bảng riêng của giáo viên.
14. Chuyển lượt đang thiếu cho bút khác đủ điều kiện. Danh sách ưu tiên bút đang nhận ít bài, loại người viết và các bút đã đọc cùng bài. Thẻ cũ mất hiệu lực.
15. Đọc góp ý trước khi trả. Giáo viên có thể duyệt từng góp ý hoặc bỏ duyệt để giữ lại khỏi lần xuất sau.
16. Yêu cầu cùng người đọc viết lại một góp ý. Giáo viên cấp thẻ mới, xóa góp ý cũ của lượt và thu hồi mã cũ.
17. Kiểm tra theo từng người viết số góp ý đã duyệt so với số lượt đã giao, kể cả khi một bạn chưa nộp.
18. Tải một bản TXT dành riêng cho người viết với bài gốc, các góp ý đã duyệt, nguyên văn những dòng được dẫn và nguồn Nguyễn Du.
19. Ghi riêng lưu ý điều phối. Giáo viên giữ ghi chú cùng bảng ghép bút, tách khỏi thẻ học sinh và bản trả cho người viết.
20. Tải và khôi phục bản sao riêng của cả vòng, gồm bút tham gia, bài, mã lượt còn hiệu lực, phản hồi và trạng thái duyệt. Có thể mở một vòng mới với bộ mã mới.

## Trao đổi tệp và dữ liệu

Bàn giáo viên dùng bộ nhớ của trang. Tải bản sao riêng trước khi đóng trang hoặc mở vòng mới. Mỗi vòng, thẻ viết và lượt đọc có mã ngẫu nhiên riêng. Giáo viên giao từng thẻ cho đúng học sinh theo bảng ghép bút. Hai thẻ HTML không chứa số bút, sơ đồ ghép hoặc ghi chú của giáo viên. Lời viết do học sinh nhập được chuyển nguyên văn, vì vậy thẻ nhắc học sinh giữ kín tên và dấu hiệu nhận diện. Trong lớp ít người, học sinh vẫn có thể suy ra người viết từ văn phong hoặc thành phần nhóm.

Góp ý về đến bàn giáo viên ở trạng thái chờ duyệt. Tệp trả người viết chỉ dùng các góp ý đã duyệt tại thời điểm tải. Bỏ duyệt có tác dụng với các lần tải tiếp theo. Tệp giáo viên chọn nhận có phiên bản và mã bản văn `truyen-kieu-utils-v1`. Mỗi đợt tối đa 48 tệp, mỗi tệp tối đa 20 KiB. Bản sao riêng tối đa 600 KiB, có thể chứa 24 bài và 48 góp ý.

## Kiểm chứng

`tests/peer-review.test.ts` kiểm tra cân bằng ở mọi sĩ số hợp lệ, trường hợp thiếu bài hoặc bút rút, vòng ghép không tự đọc, dẫn chứng, trùng tệp, mã lượt thu hồi, quyền duyệt, tách dữ liệu và dung lượng tối đa. `tests/peer-review.spec.ts` làm bài trên cả hai tệp HTML trong Chromium ngoại tuyến, nhận lại tệp thật, duyệt, xuất cho đúng một người viết và khôi phục lớp. Các ca trình duyệt kiểm tra màn hình 320 px và chuyển lượt khi người đọc vắng.
