# Phụ đề ngâm Kiều

Tại `/captions`, thẻ phụ đề là một đoạn lời thơ kèm thời điểm bắt đầu và kết thúc, tính bằng mili giây. Mỗi tiếng trong đoạn nguồn thuộc đúng một thẻ. Trong khoảng lặng giữa hai thẻ, màn xem trước không hiện lời. Số dòng chỉ bản nhập trong ứng dụng.

## 20 công cụ biên tập và trao đổi

| #   | Công việc                                                                                                                 |
| --- | ------------------------------------------------------------------------------------------------------------------------- |
| 1   | Mở trực tiếp 1–40 dòng từ phòng đọc để dựng phụ đề theo đúng thứ tự nguồn, kể cả dòng ghép của bản nhập.                  |
| 2   | Lập bảng thời gian theo số tiếng thực có trong từng dòng và số giây cho mỗi tiếng do người dùng chọn.                     |
| 3   | Dàn phụ đề theo dòng đơn hoặc ghép từng hai dòng, giữ xuống dòng trong lời hiển thị và giữ dòng lẻ cuối.                  |
| 4   | Chỉnh độc lập mốc vào và mốc ra chính xác đến mili giây; xem các khoảng lặng giữa hai thẻ.                                |
| 5   | Tách một thẻ ngay sau tiếng đã chọn, chia thời lượng theo số tiếng và giữ trọn lời nguồn.                                 |
| 6   | Ghép hai thẻ liền kề thành một thẻ từ mốc vào đầu đến mốc ra cuối.                                                        |
| 7   | Lấp khoảng lặng trước thẻ bằng cách kéo mốc vào về cuối thẻ trước.                                                        |
| 8   | Bù độ trễ cho toàn bộ phụ đề bằng độ dời dương hoặc âm.                                                                   |
| 9   | Dời riêng từ một thẻ đến hết bảng để đồng bộ phần sau mà vẫn giữ các khoảng lặng trong phần ấy.                           |
| 10  | Hoàn tác và làm lại tới 30 bước, gồm cả việc dựng mới, nhập phụ đề hoặc khôi phục dự án.                                  |
| 11  | Nạp bản ngâm từ thiết bị, phát và tua bằng trình phát của trình duyệt, sau đó gỡ tệp khỏi bàn nghe.                       |
| 12  | Đổi tốc độ nghe để bắt mốc ở đoạn nhanh hoặc kéo dài, giữ thời gian trong bảng theo bản ghi gốc.                          |
| 13  | Chốt mốc vào hoặc ra trực tiếp từ vị trí phát hiện tại, hoặc từ thanh xem trước khi chưa có âm thanh.                     |
| 14  | Rà thanh thời gian đến từng mili giây để xem lời đang hiện, cả khi không có tệp âm thanh.                                 |
| 15  | Đến đầu, đến cuối hoặc nghe riêng một thẻ rồi tự dừng ở mốc ra (hoặc cuối bản ghi).                                       |
| 16  | Xem phần thời gian phụ đề kéo dài quá bản ghi để quyết định cắt hoặc dời.                                                 |
| 17  | Xuất SRT có số thứ tự, mốc thời gian và lời nguồn đã chia thẻ.                                                            |
| 18  | Xuất WebVTT có phần ghi nguồn và ký tự văn bản được mã hóa phù hợp.                                                       |
| 19  | Nhập mốc và cách chia thẻ từ SRT/WebVTT đối chiếu theo toàn bộ đoạn nguồn, kể cả thẻ nhiều dòng hoặc thẻ tách trong dòng. |
| 20  | Tải và khôi phục dự án JSON phiên bản 1 gồm hai đầu mút đoạn, ranh giới tiếng và mốc thời gian.                           |

## Phạm vi trao đổi

Các thao tác ở trong phiên của trang. Tải dự án JSON trước khi rời trang hoặc tải lại. Tệp dự án chỉ lưu tham chiếu về bản văn và bảng thời gian. Chọn lại tệp âm thanh trên thiết bị để tiếp tục nghe. Các tệp xuất mang tên tác giả, tác phẩm và khoảng dòng trong tên tệp. WebVTT còn ghi nguồn bằng khối NOTE.

Khi nhập phụ đề, dựng đúng đoạn thơ trước. Trình nhập đọc UTF-8, nhận dấu xuống dòng thông dụng và ký tự BOM đầu tệp. Dùng dạng thời gian đầy đủ `hh:mm:ss,mmm` cho SRT và `hh:mm:ss.mmm` cho WebVTT. Có thể dùng số thứ tự hoặc bỏ số. WebVTT bắt đầu với khối `WEBVTT` và có thể có các khối `NOTE`. Mỗi khối lời chứa văn bản thuần. Dấu thanh, chữ hoa, chữ thường và dấu câu phải khớp bản văn. Khoảng trắng, xuống dòng và các dạng Unicode tương đương được chuẩn hóa khi đối chiếu. Mốc cuối tối đa là `99:59:59.999`; mỗi thẻ dài ít nhất 1 mili giây. Lời thiếu, thừa, sai thứ tự, mốc chồng nhau hoặc tệp trên 256 KiB sẽ bị từ chối. Bản hiện tại chỉ được thay sau khi kiểm tra toàn bộ tệp.

## Kiểm chứng

`tests/captions.test.ts` kiểm tra phân chia dòng ghép, ranh giới thời gian, dời cả dải, tách nhỏ đến mili giây, ghép qua khoảng lặng, dữ liệu dự án sai cấu trúc và trao đổi hai định dạng. `tests/captions.spec.ts` thao tác trên màn hình hẹp, nhập và tải tệp, phục hồi dự án sau khi tải lại trang và phát thử một tệp WAV cục bộ.
