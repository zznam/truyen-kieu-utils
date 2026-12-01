# Bàn đối chiếu ảnh bản Kiều

Tại `/facsimiles`, mở ảnh chụp một trang sách, đánh dấu một vùng chữ rồi nối vùng đó với các dòng của Nguyễn Du trong bản văn của ứng dụng. Hoạt động này giữ nguyên diện mạo của trang. Người dùng chọn dòng tương ứng bằng cách đọc và đối chiếu.

## 19 chức năng

1. Mở ảnh PNG hoặc JPEG trên thiết bị. Bàn tạo một ảnh tĩnh với chiều xoay EXIF của ảnh gốc để xác định một hệ tọa độ cố định.
2. Ghi xuất xứ trang qua tên ấn bản, ký hiệu tờ hoặc số trang và nơi lưu ảnh.
3. Chọn từ 1 đến 40 dòng theo số của bản nhập, kể cả đoạn nhận qua `?from=&to=`, và kiểm tra nguyên văn trước khi ghi vùng.
4. Kéo hai góc trên ảnh để vẽ vùng dẫn chứng, theo bất kỳ hướng nào.
5. Tạo hoặc sửa khung bằng bàn phím với bốn số phần trăm cho trái, trên, rộng và cao, chính xác tới 0,01%. Nét đứt xem trước tọa độ đang nhập.
6. Xoay trang theo từng góc 90° để đọc các hướng chữ khác nhau. Các khung và thao tác kéo vẫn quy về cùng hệ tọa độ gốc.
7. Phóng đại đến 300%, cuộn tới chi tiết nhỏ hoặc trở về chiều ngang vừa màn hình.
8. Chọn một khung trên ảnh hoặc chọn bằng bàn phím từ danh sách để chỉnh nhãn, vị trí và đoạn thơ đã nối.
9. Lưu nhận xét riêng về cả trang và từng vùng.
10. Đọc các vùng lần lượt theo thứ tự đã lập. Mỗi vùng có nguyên văn, số dòng và liên kết mở phòng đọc ở thẻ mới.
11. Đưa vùng lên trước hoặc xuống sau để phản ánh cách đọc thực tế của trang, kể cả trang nhiều cột.
12. Tìm vùng theo nhãn không phân biệt dấu hoặc theo một số dòng nằm bên trong đoạn đã dẫn.
13. Xem những khung giao nhau với vùng đang chọn để phân biệt chú thích bên lề và phần chính văn.
14. Đếm các dòng nguồn khác nhau đã đối chiếu và xác định những dòng được dẫn ở nhiều vùng.
15. Xóa vùng sau khi xác nhận hoặc hoàn tác 20 lần thay đổi vùng gần nhất, kể cả việc sửa tọa độ và đổi thứ tự.
16. Xuất đối chiếu công khai có xuất xứ, thứ tự đọc, nhãn, khung và số dòng; kèm ghi nguồn Nguyễn Du cùng dấu nhận diện ảnh.
17. Mở đối chiếu công khai trên thiết bị khác để đọc các đoạn theo thứ tự trước khi có ảnh và tiếp tục đánh dấu khi gắn lại ảnh.
18. Gắn lại đúng tệp ảnh nhờ SHA-256 và kích thước đã định hướng. Tên tệp có thể đổi; ảnh khác cùng kích thước sẽ bị từ chối.
19. Lưu và khôi phục bản soạn riêng gồm ghi chú cùng biểu mẫu vùng đang viết dở, kể cả tọa độ chưa hoàn chỉnh.

## Tệp và quyền riêng tư

Ảnh và nội dung biên tập chỉ được xử lý trong bộ nhớ của trang. Tải bản soạn riêng trước khi đóng. Cả hai tệp JSON đều dùng số nguyên từ 0 đến 10.000 cho mỗi trục, với gốc ở góc trên bên trái của ảnh đã định hướng EXIF, trước các lần xoay khi xem. Chúng không kèm tên tệp, ảnh, đường dẫn thiết bị, dữ liệu EXIF hay lịch sử thao tác. Khi chia sẻ, chuyển ảnh gốc riêng nếu người nhận cần nhìn thấy trang sách. Tên ấn bản, ký hiệu tờ, nơi lưu và nhãn vùng được công bố như người dùng đã điền.

Bàn nhận ảnh tối đa 12 MiB, 8.192 điểm ảnh mỗi chiều và 16 triệu điểm ảnh cho cả trang. Mỗi trang có tối đa 80 vùng. Tệp đối chiếu và bản soạn tối đa 512 KiB. Bản soạn giữ các chỉnh sửa đang nhập. Để xuất đối chiếu công khai, ghi xong vùng đang chỉnh cùng tên ấn bản và ký hiệu trang.
