# Lớp ghép mảnh Kiều

Ở `/jigsaw`, học sinh mang hai vai trò. Tại bàn chuyên gia, các em cùng giải thích một mảnh thơ. Khi về nhóm nhà, mỗi em dùng dẫn chứng của mảnh ấy để dạy lại cho bạn. Giáo viên có thể tổ chức hoạt động trên một thiết bị hoặc giao tệp mảnh cho từng nhóm.

## 23 khả năng tổ chức lớp

| #   | Công việc                                                                                                                                                        |
| --- | ---------------------------------------------------------------------------------------------------------------------------------------------------------------- |
| 1   | Chia một đoạn từ 1 đến 40 mục của bản nhập thành 1–6 mảnh liên tiếp gần bằng nhau, phủ đủ văn bản. Liên kết từ phòng đọc giữ nguyên hai đầu mút.                 |
| 2   | Điều chỉnh ranh giới hai mảnh liền nhau từng dòng mà vẫn giữ mỗi dòng đúng một lần và mỗi mảnh có ít nhất một dòng.                                              |
| 3   | Đặt nhiệm vụ chuyên gia riêng cho từng mảnh và một câu hỏi tổng hợp chung để nối các kết quả dạy lại.                                                            |
| 4   | Ghi định hướng riêng theo mảnh dành cho giáo viên.                                                                                                               |
| 5   | Phân 1–48 ghế ẩn danh vào tối đa 12 nhóm nhà có sĩ số chênh nhau nhiều nhất một người.                                                                           |
| 6   | Đồng thời phân ghế theo vòng vào các bàn chuyên gia, cân bằng quy mô bàn và trải các mảnh khác nhau trong từng nhóm nhà.                                         |
| 7   | Chuyển chuyên môn của một ghế sang mảnh cần ưu tiên, giữ nguyên nhóm nhà.                                                                                        |
| 8   | Đổi nhóm nhà giữa hai ghế, bảo toàn sĩ số và chuyên môn của cả hai.                                                                                              |
| 9   | Đánh dấu vắng hoặc trở lại lớp để cập nhật bàn chuyên gia, độ phủ nhóm nhà và trạng thái thẻ hành trình.                                                         |
| 10  | Đọc ma trận nhóm nhà × mảnh với mã ghế đang có mặt ở mỗi ô.                                                                                                      |
| 11  | Xem trước và áp dụng cách lấp ô thiếu bằng cách phân lại chuyên gia dư trong chính nhóm nhà, giữ người phụ trách mảnh cũ.                                        |
| 12  | Tìm một đầu mối ở nhóm khác cho mảnh còn thiếu, hoặc xác định mảnh cần giáo viên cung cấp khi toàn lớp thiếu chuyên gia. Đây là danh sách liên hệ cho giáo viên. |
| 13  | Lập lịch tương đối theo phút cho buổi họp chuyên gia, từng lượt dạy lại theo số mảnh và phần tổng hợp cuối giờ.                                                  |
| 14  | Phát thẻ hành trình riêng từng ghế ghi bàn chuyên gia, nhóm nhà, khung giờ dạy lại, nguyên văn và nhiệm vụ cá nhân.                                              |
| 15  | Tổng hợp phiếu nhóm nhà theo đúng các lượt dạy lại, người trình bày, dẫn chứng đã nhận và câu hỏi chung.                                                         |
| 16  | Chuẩn bị sổ điều phối riêng với định hướng, lịch, người có mặt ở từng bàn và các ô độ phủ còn thiếu.                                                             |
| 17  | In hoặc tải bản văn của đúng thẻ hành trình, phiếu nhóm nhà hoặc sổ điều phối đã chọn.                                                                           |
| 18  | Giao một mảnh nguồn và nhiệm vụ bằng JSON công khai; học sinh có thể mở độc lập hoặc giáo viên thử vai học sinh.                                                 |
| 19  | Chọn đúng một dòng dẫn chứng trong mảnh, soạn ý dạy lại và câu hỏi dành cho bạn ở nhóm nhà.                                                                      |
| 20  | Gửi ý dạy lại thành một phiếu trả gắn với mã lớp, số mảnh, hai đầu dòng, nhiệm vụ chuyên gia và câu hỏi tổng hợp.                                                |
| 21  | Nhận phiếu trả vào đúng mảnh, xác nhận khi thay phiếu đã có và đưa kết quả vào phiếu nhóm nhà.                                                                   |
| 22  | Phát hiện phiếu trả của lớp khác, nhiệm vụ cũ, số dòng sai hoặc mảnh đã đổi ranh giới trước khi thay dữ liệu lớp.                                                |
| 23  | Sao lưu và khôi phục cả lớp, gồm phân công và vắng mặt, mảnh thơ, nhiệm vụ, phản hồi, lịch và ghi chú riêng.                                                     |

## Dữ liệu và giới hạn

Lớp và phần bài làm dở nằm trong phiên của trang. Tải bản sao riêng trước khi rời lớp hoặc tải lại trang. Mỗi lần lập lớp, trình duyệt tạo một mã ngẫu nhiên độc lập với nội dung và người tham gia. Tệp mảnh chuyển cho học sinh chứa mã lớp, khoảng dòng nguồn, số mảnh và hai câu hỏi. Khôi phục bản sao riêng giữ mã lớp để tiếp tục nhận phiếu đã giao. Tệp trả về thêm dòng trích, ý dạy lại và câu hỏi của nhóm chuyên gia. Giáo viên chọn rõ loại phiếu khi in hoặc tải. Các tệp chuyển dùng định dạng riêng theo phiên bản và bản văn `truyen-kieu-utils-v1`, giới hạn 192 KB.

Khi khôi phục, sĩ số giữa hai nhóm nhà chênh nhau tối đa một ghế, tính cả ghế vắng. Độ phủ dựa vào ghế có mặt. Nếu một nhóm có ít người hơn số mảnh, bảng chỉ ra phần thiếu để giáo viên phối hợp thêm. Phương án phân lại chỉ lấy ghế từ một ô có ít nhất hai người. Một bản trả được giữ cho mỗi mảnh. Khi thu hẹp mảnh, phiếu cũ được giữ nếu dòng dẫn chứng vẫn còn trong mảnh. Dòng ghép 129 và các số hiệu bản nhập được giữ nguyên.

## Kiểm chứng

`tests/jigsaw.test.ts` kiểm tra chia đoạn, ranh giới, cách phân công cho mọi sĩ số và số nhóm hợp lệ, ghế vắng, lấp phần thiếu, chuyển mảnh và phiếu trả sai nguồn. `tests/jigsaw.spec.ts` đi qua toàn bộ vòng giao mảnh, trả dẫn chứng và khôi phục lớp, đồng thời kiểm tra ma trận trên màn hình 320 px và nội dung phiên bản in.
