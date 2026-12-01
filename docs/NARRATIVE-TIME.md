# Thời gian tự sự trong Kiều

Ở `/narrative-time`, người đọc tự rút sự kiện từ thơ để so sánh **thứ tự được kể** với **thứ tự xảy ra theo giả thuyết của mình**. Mỗi nhận định chỉ nối hai sự kiện, có một dòng căn cứ và có thể kèm lý giải riêng. Ứng dụng không cung cấp niên biểu chuẩn cho tác phẩm.

| #   | Công việc                                                                                                                         |
| --- | --------------------------------------------------------------------------------------------------------------------------------- |
| 1   | Dựng trục riêng và lập thẻ sự kiện từ một đoạn chọn bằng số dòng hoặc chuyển từ Phòng đọc.                                        |
| 2   | Gắn tín hiệu thời gian vào đúng các tiếng của một câu thơ, kể cả khi cùng một tiếng lặp lại.                                      |
| 3   | Mở văn cảnh của thẻ hoặc trở về đúng dòng trong nguyên tác.                                                                       |
| 4   | Đánh dấu lời kể hiện tại, hồi cố, dự báo hoặc giữ trạng thái chưa phân loại.                                                      |
| 5   | Ghi lý giải riêng cho tín hiệu thời gian đã khoanh.                                                                               |
| 6   | Xem các thẻ theo vị trí trong lời kể, độc lập với thứ tự nhập.                                                                    |
| 7   | Tìm lại sự kiện bằng tên, chữ trong tín hiệu hoặc lý giải, kể cả khi gõ không dấu.                                                |
| 8   | Tách riêng những thẻ dùng cùng một thủ pháp.                                                                                      |
| 9   | Đặt hai sự kiện cạnh nhau để so tín hiệu, vị trí kể và khoảng cách giữa hai dòng.                                                 |
| 10  | Đặt quan hệ trước hoặc sau giữa hai sự kiện; khi đổi hai đầu so sánh, chiều quan hệ được đổi tương ứng.                           |
| 11  | Gắn hai sự kiện vào cùng một mốc. Những liên kết cùng mốc nối tiếp nhau tạo thành một nhóm đồng thời.                             |
| 12  | Đánh dấu một cặp còn chưa rõ để lưu câu hỏi mà vẫn để ngỏ thứ tự.                                                                 |
| 13  | Chọn dòng làm căn cứ từ một trong hai đoạn và ghi lý do riêng cho từng nhận định.                                                 |
| 14  | Duyệt sổ nhận định, mở lại một cặp để sửa giả thuyết hoặc gỡ dây nối.                                                             |
| 15  | Suy ra quan hệ gián tiếp qua chuỗi trước–sau và qua các mốc đồng thời.                                                            |
| 16  | Phát hiện cặp có thứ tự kể đảo so với thứ tự xảy ra suy ra từ giả thuyết.                                                         |
| 17  | Xem các tầng sớm nhất của trục chuyện cùng những nhóm đồng thời trong mỗi tầng.                                                   |
| 18  | Tìm các vòng mâu thuẫn, kể cả khi sự kiện được cho là xảy ra trước chính nhóm đồng thời của nó; quay lại sửa nhận định liên quan. |
| 19  | Duyệt những cặp chưa suy ra được thứ tự và chọn cặp để đối chiếu tiếp.                                                            |
| 20  | In hoặc tải bản có cả hai trật tự, nhận định, tín hiệu và xuất xứ; chỉ đưa tên sự kiện do người đọc viết vào khi được chọn.       |
| 21  | Sao lưu trục riêng gồm tên, lời lý giải và toàn bộ giả thuyết; xem trước bản sao rồi chủ động thay trục hiện tại.                 |

Hai sự kiện ở cùng tầng chỉ được coi là cùng mốc khi có nhận định đồng thời nối chúng. Vị trí khác tầng cũng chưa đủ để kết luận một sự kiện xảy ra trước sự kiện kia; bàn đối chiếu kiểm tra đường nối cụ thể. Khi có vòng mâu thuẫn, trục dừng xếp tầng và dừng suy thứ tự cho đến khi người đọc giải quyết vòng đó.

Kho riêng `kieu-narrative-time-v1` giữ tối đa 36 sự kiện, 96 nhận định và đoạn nguồn tối đa 40 dòng cho mỗi sự kiện. Tệp nhập được kiểm tra vị trí từ trong bản văn, dòng căn cứ và hai đầu quan hệ. Nếu trình duyệt chặn lưu, có thể tiếp tục trong phiên đang mở và tải bản sao.
