# Mạng nhân vật Kiều

Ở `/character-web`, người đọc tự lập hồ sơ nhân vật và dùng những dòng thơ cụ thể để chứng minh chiều tác động giữa hai người. Ứng dụng bắt đầu với danh bạ trống. Mỗi quan hệ, mức đối chiếu và cách đặt tên đều thuộc về cách đọc của người lập mạng.

| #   | Công việc                                                                                                                                  |
| --- | ------------------------------------------------------------------------------------------------------------------------------------------ |
| 1   | Lập và sửa danh bạ nhân vật, với một tên chính phân biệt và ghi chú hồ sơ riêng.                                                           |
| 2   | Gom các tên gọi của cùng một người vào một hồ sơ và tìm lại hồ sơ không cần gõ dấu.                                                        |
| 3   | Dò cả cụm tên chính và từng tên gọi trong nguyên tác, mở thêm kết quả rồi dùng dòng tìm được để bắt đầu lập quan hệ.                       |
| 4   | Ghi một tác động có chiều giữa hai nhân vật theo một trong tám loại, kể cả tác động ngược lại hoặc loại tác động khác giữa cùng hai người. |
| 5   | Đính một dòng thơ vào quan hệ, giữ cả đoạn nguồn đã chọn ở đây hoặc chuyển từ Phòng đọc.                                                   |
| 6   | Bổ sung hoặc gỡ từng dẫn chứng trong cùng hồ sơ khi đối chiếu nhiều đoạn.                                                                  |
| 7   | Đọc lại văn cảnh từng trích dẫn hoặc mở đúng dòng trong bản văn.                                                                           |
| 8   | Ghi lý giải riêng và đánh dấu quan hệ còn cân nhắc hay đã đối chiếu.                                                                       |
| 9   | Theo các quan hệ đến và đi quanh một nhân vật, chuyển tâm sang người kế cận để đọc tiếp mạng.                                              |
| 10  | Khoanh phạm vi mạng bằng loại tác động và mức đối chiếu, áp dụng cùng lựa chọn cho so sánh, đường nối và bản chia sẻ.                      |
| 11  | Tách các nhóm liên thông và nhận ra những nhân vật đang đứng riêng trong phạm vi đã lọc.                                                   |
| 12  | Đối chiếu mọi quan hệ trực tiếp hai chiều giữa một cặp nhân vật.                                                                           |
| 13  | Phân biệt người kết nối với cả hai nhân vật và những người chỉ nối với một bên.                                                            |
| 14  | Đọc dẫn chứng của cặp theo thứ tự xuất hiện trong bản văn, qua nhiều loại quan hệ.                                                         |
| 15  | Tìm đường tác động ít chặng nhất từ nhân vật này đến nhân vật kia.                                                                         |
| 16  | Lần quan hệ bất kể chiều tác động, xem hướng gốc và dẫn chứng ở từng chặng.                                                                |
| 17  | Sửa, tái phân loại hoặc gỡ hồ sơ quan hệ và gỡ một nhân vật cùng những hồ sơ liên quan.                                                    |
| 18  | Xem trước và tải mạng đang lọc có trích nguồn, dùng số nhân vật hoặc chủ động kèm tên chính.                                               |
| 19  | Tách riêng một hành trình cùng dẫn chứng của từng chặng để chia sẻ.                                                                        |
| 20  | Tải bản sao riêng gồm cả tên gọi và ghi chú, kiểm tra bản sao rồi xác nhận thay toàn bộ mạng.                                              |

Mỗi mạng chứa tối đa 48 nhân vật, 96 quan hệ, 8 tên gọi khác trên một hồ sơ và 8 dòng dẫn chứng khác nhau trên một quan hệ. Mỗi đoạn nguồn có tối đa 40 dòng theo thứ tự bản văn trong ứng dụng. Nhiều quan hệ có thể cùng dẫn một dòng. Hai người có thể trùng tên gọi khác; tên chính trong danh bạ phải phân biệt.

Phép dò tên chỉ gợi ý nơi cần đọc lại. Đường nối dùng ít quan hệ nhất; nếu có nhiều đường cùng độ dài, kết quả ưu tiên thứ tự ghi quan hệ. Quan hệ “đã đối chiếu” do người đọc đánh dấu. Hai người cùng có quan hệ với một người thứ ba dù hai chiều tác động khác nhau.

Kho riêng `kieu-character-web-v1` dùng bộ nhớ của tab khi trình duyệt chặn lưu. Bản chia sẻ chỉ chứa những quan hệ đã chọn, dẫn chứng và thông tin xuất xứ. Tên gọi khác, ghi chú nhân vật, diễn giải quan hệ và mã hồ sơ nằm trong bản sao riêng. Số nhân vật trong bản chia sẻ dựa trên thứ tự lập danh bạ. Tệp nhập tối đa 1 MB; khi có thay đổi từ lúc chọn tệp, hãy xem trước lại trước khi thay mạng.
