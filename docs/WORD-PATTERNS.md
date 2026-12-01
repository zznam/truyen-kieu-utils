# Mẫu từ trong Kiều

Tại `/word-patterns`, người đọc có thể bắt đầu từ một đoạn thơ chưa biết trước cần tra từ nào. Danh mục được lập từ những cửa sổ 2–5 tiếng trong bản văn Truyện Kiều của Nguyễn Du. Mỗi cửa sổ nằm trọn trong một dòng. Các cửa sổ có thể chồng lên nhau.

## 20 khả năng khảo sát

| #   | Khả năng                                                                                                                                  |
| --- | ----------------------------------------------------------------------------------------------------------------------------------------- |
| 1   | Lập danh mục tất cả cụm liên tiếp ở độ dài đã chọn, kể cả cụm lặp nhiều lần trong cùng dòng.                                              |
| 2   | Khái quát những cụm dài 3–5 tiếng thành một khung có ô thay tiếng tại vị trí giữa do người đọc chọn.                                      |
| 3   | Thống kê từng cách điền vào ô của khung và dùng một cách điền cụ thể làm tập dẫn chứng cho phần khảo sát tiếp theo.                       |
| 4   | Hạn chế danh mục theo hai ngưỡng độc lập: tổng số lượt và số dòng khác nhau chứa mẫu.                                                     |
| 5   | Lọc danh mục tự phát hiện để chỉ giữ những mẫu có chứa trọn một tiếng nhất định, kể cả khi tiếng đó đứng giữa mẫu.                        |
| 6   | Xếp nhiều mẫu theo số dòng chúng bao phủ thay vì số lượt lặp trong dòng.                                                                  |
| 7   | Xếp nhiều mẫu theo tầm trải từ lần đầu đến lần cuối, đo bằng khoảng cách trong thứ tự bản nhập.                                           |
| 8   | Khảo sát hai đoạn có độ dài tùy chọn, kể cả chồng lấn, giữ số lượt và số dòng của mỗi đoạn riêng.                                         |
| 9   | Tách danh mục mẫu chung của hai đoạn và danh mục riêng ở một trong hai đoạn.                                                              |
| 10  | So tần suất của cùng một mẫu trên 1.000 cửa sổ có thể đặt mẫu trong mỗi đoạn.                                                             |
| 11  | Xếp toàn bộ danh mục theo độ chênh tần suất chuẩn hóa nghiêng về đoạn A hoặc B.                                                           |
| 12  | Xem phân bố đầu, giữa, cuối và trọn dòng của một mẫu, mỗi lượt thuộc đúng một loại.                                                       |
| 13  | Tìm hai lượt liên tiếp gần nhau nhất hoặc xa nhau nhất trong bản văn, có liên kết đến từng đầu mốc.                                       |
| 14  | Đặt bề rộng tối đa 1–4 tiếng và hướng trái, phải hoặc hai phía cho vùng tìm tiếng đi gần.                                                 |
| 15  | Xếp tiếng đi gần theo số lượt mẫu có tiếng đó, tách độ phủ khỏi số lần tiếng ấy thực sự xuất hiện.                                        |
| 16  | Đo khoảng cách trung bình từ tiếng đi gần tới biên mẫu và xem số lần nó chiếm một vị trí lân cận có thật.                                 |
| 17  | Rút riêng những lượt mẫu chứa tiếng đi gần đã chọn và xem tất cả khoảng cách trước/sau ở mỗi lượt.                                        |
| 18  | Chỉnh bề rộng ngữ cảnh của những lượt đã lọc theo ô thay tiếng và tiếng đi gần, giữ nguyên chính tả và dấu câu của chỗ trích.             |
| 19  | Chuyển hồ sơ của một mẫu giữa hai đoạn để so phân bố vị trí, khoảng lặp và tiếng lân cận tại mỗi đoạn.                                    |
| 20  | Xuất toàn bộ danh mục đã lọc và xếp hạng với hai khoảng dòng, kích thước mẫu, ô thay tiếng, số liệu từng đoạn, mẫu số, độ chênh và nguồn. |

## Cách đọc số liệu

Với cụm dài _n_ tiếng, dòng có _m_ tiếng góp `max(0, m − n + 1)` cửa sổ. Một dòng ghép trong bản nhập vẫn là một dòng. Các tiếng được so khớp sau khi chuẩn hóa Unicode và chữ thường tiếng Việt, giữ dấu thanh và dạng nguyên âm. Mẫu có ô □ giữ nguyên độ dài. Số hiệu nguồn theo bản nhập; khoảng cách giữa hai lượt được tính theo thứ tự của hai dòng chứ không lấy hiệu số hiệu nguồn.

Khoảng cách đến tiếng lân cận được đo từ biên mẫu gần nhất. Tiếng liền kề có khoảng cách 1. Một tiếng lặp ở hai phía của cùng một lượt góp hai vị trí nhưng chỉ góp một lượt mẫu có tiếng đó. Nếu hai đoạn giao nhau, mỗi đoạn có mẫu số và ngưỡng riêng. Trang chỉ dùng bản văn và lựa chọn trong phiên hiện tại.

## Kiểm chứng

`tests/word-patterns.test.ts` bao phủ cửa sổ chồng, biên dòng, dòng ngắn hơn mẫu, so hai đoạn trùng nhau, số hiệu không liên tục, thanh tiếng Việt, khoảng cách bằng 0, vế ngữ cảnh và tổng số vị trí có thật. `tests/word-patterns.spec.ts` đi từ liên kết phòng đọc tới mẫu có ô thay tiếng, đổi tiếng đi cùng, so đoạn, tải danh mục và dùng dòng ghép 129 trên màn hình hẹp.
