type Gloss = readonly [line: number, phrase: string, meaning: string, allusion?: string]
type Passage = readonly [
  first: number,
  last: number,
  title: string,
  plain: string,
  words: readonly Gloss[],
]

// Editorial readings keyed to IDs in the app, with each glossary phrase
// grounded in one original line. Historical notes have their own source IDs.
export const plainReading: readonly Passage[] = [
  [
    1,
    4,
    'Lời mở đầu: tài và mệnh',
    'Trong đời người, tài năng và số phận thường trớ trêu, như thể chống lại nhau. Người kể đã trải qua nhiều đổi thay và đau lòng vì những điều tận mắt chứng kiến.',
    [
      [2, 'chữ mệnh', 'Số phận của một người trong cách nói của đoạn mở đầu.'],
      [
        3,
        'bể dâu',
        'Cuộc đổi thay lớn khiến cảnh cũ khác hẳn cảnh mới.',
        'Cách nói gợi hình ảnh biển xanh biến thành ruộng dâu.',
      ],
    ],
  ],
  [
    5,
    8,
    'Nhan sắc và số phận',
    'Người kể nói đời thường được ở mặt này mà thiệt ở mặt kia, và hình dung trời như ghen với người đẹp. Rồi người kể mở sách cũ để dẫn vào câu chuyện.',
    [
      [5, 'bỉ sắc tư phong', 'Bên kia ít thì bên này nhiều, có chỗ thiệt thì có chỗ được.'],
      [6, 'má hồng', 'Gương mặt có má ửng hồng, chỉ người phụ nữ đẹp.'],
      [7, 'cảo thơm', 'Bản sách hay, đáng quý.'],
      [8, 'sử xanh', 'Sách chép việc xưa để truyền lại.'],
    ],
  ],
  [
    11,
    18,
    'Ba người con nhà họ Vương',
    'Gia đình họ Vương có gia sản vừa phải. Con trai út là Vương Quan. Hai chị em Thúy Kiều và Thúy Vân đều thanh nhã và trong sáng, mỗi người có vẻ riêng.',
    [
      [11, 'viên ngoại', 'Cách gọi ông Vương bằng một danh xưng.'],
      [14, 'nho gia', 'Gia đình theo nếp học chữ và đạo Nho.'],
      [15, 'tố nga', 'Người con gái đẹp.'],
      [17, 'mai cốt cách', 'Dáng vẻ và phong thái thanh nhã được ví với cây mai.'],
      [17, 'tuyết tinh thần', 'Vẻ trong sáng, thanh sạch được ví với tuyết.'],
    ],
  ],
  [
    19,
    22,
    'Vẻ trang trọng của Thúy Vân',
    'Thúy Vân có khuôn mặt tròn đầy, mày thanh đẹp, nụ cười tươi và lời nói đoan trang. Người kể ví tóc Vân đẹp hơn mây và da trắng hơn tuyết.',
    [
      [20, 'khuôn trăng', 'Khuôn mặt đầy đặn như mặt trăng tròn.'],
      [20, 'nét ngài', 'Nét lông mày ví với râu con ngài.'],
      [21, 'ngọc thốt', 'Lời nói đẹp và trong trẻo, quý như ngọc.'],
    ],
  ],
  [
    23,
    28,
    'Vẻ sắc sảo của Thúy Kiều',
    'Người kể thấy Kiều sắc sảo và đằm thắm, cả tài lẫn sắc đều nổi bật. Đôi mắt và hàng mày được gợi qua nước thu và núi xuân. Đến hoa và liễu cũng được nhân hóa thành biết ghen.',
    [
      [25, 'làn thu thủy', 'Ánh mắt trong như nước mùa thu.'],
      [25, 'nét xuân sơn', 'Hàng mày có nét đẹp như dáng núi mùa xuân.'],
      [
        27,
        'nghiêng nước nghiêng thành',
        'Sắc đẹp có sức làm người say mê đến mức đảo lộn thành nước.',
        'Gợi bài ca của Lý Diên Niên về người đẹp làm nghiêng thành, nghiêng nước.',
      ],
    ],
  ],
  [
    29,
    36,
    'Tài đàn và tuổi trẻ của Kiều',
    'Kiều thông minh, biết thơ, họa, hát và ngâm. Nàng đặc biệt giỏi đàn, tự soạn khúc Bạc mệnh khiến người nghe buồn. Nàng đang xấp xỉ tuổi cài trâm.',
    [
      [31, 'ngũ âm', 'Năm bậc âm trong cách gọi âm nhạc cổ.'],
      [32, 'hồ cầm', 'Tên một loại đàn trong văn cảnh cổ, ở đây dùng để nói về tài đàn của Kiều.'],
      [34, 'não nhân', 'Làm người nghe buồn đến nao lòng.'],
      [36, 'cập kê', 'Đến tuổi cài trâm, theo tục xưa báo hiệu con gái đã trưởng thành.'],
    ],
  ],
  [
    41,
    50,
    'Một ngày Thanh minh',
    'Cỏ non trải xa và hoa lê điểm trắng. Trong tiết Thanh minh tháng ba, người ta đi sửa sang mộ phần và cùng nhau chơi xuân. Người đi rất đông, còn vàng mã và tiền giấy được đem cúng.',
    [
      [43, 'thanh minh', 'Tiết đầu xuân gắn với việc thăm mộ của người đã khuất.'],
      [44, 'tảo mộ', 'Đi thăm, dọn dẹp và sửa sang mộ phần.'],
      [44, 'đạp Thanh', 'Đi chơi xuân, nghĩa đen là giẫm lên cỏ xanh.'],
      [47, 'giai nhân', 'Người con gái đẹp trong cảnh hội xuân.'],
    ],
  ],
  [
    53,
    58,
    'Từ hội xuân đến nấm mộ',
    'Ba chị em men theo con suối nhỏ qua một cây cầu. Giữa cảnh vắng, họ thấy nấm mộ thấp bên đường với ngọn cỏ úa, báo hiệu cuộc gặp với câu chuyện Đạm Tiên.',
    [
      [53, 'tiểu khê', 'Con suối nhỏ.'],
      [55, 'nao nao', 'Gợi dòng nước hơi xao động và cũng gợi một cảm giác bâng khuâng.'],
      [57, 'sè sè', 'Thấp và nhỏ, sát mặt đất.'],
    ],
  ],
  [
    63,
    70,
    'Nàng Đạm Tiên đã khuất',
    'Đạm Tiên từng nổi tiếng tài sắc, có nhiều người tìm đến. Nàng mất khi còn trẻ. Một người khách ở xa vì nghe tiếng mà đến, nhưng đến nơi thì nàng đã qua đời.',
    [
      [
        64,
        'yến anh',
        'Tên hai loài chim; trong câu này gợi những người thường tìm đến chốn đông vui.',
      ],
      [66, 'gãy cành thiên hương', 'Hình ảnh cành hoa thơm gãy, nói người đẹp mất giữa tuổi xuân.'],
      [70, 'trâm gẫy bình rơi', 'Hình ảnh trâm gãy và bình rơi, ở đây báo cái chết của Đạm Tiên.'],
    ],
  ],
  [
    140,
    149,
    'Gặp Kim Trọng',
    'Người khách xuống ngựa, Vương Quan nhận ra và ra chào. Kiều và Vân e lệ nép đi. Người khách là Kim Trọng, xuất thân từ nhà quyền quý và nổi tiếng tài học.',
    [
      [142, 'hài văn', 'Giày có hoa văn; ở đây gợi dáng đi của người khách.'],
      [
        143,
        'cây quỳnh cành dao',
        'Hình ảnh cây và cành quý, ví phong thái thanh nhã của Kim Trọng.',
      ],
      [147, 'trâm anh', 'Trâm cài và dải mũ của người quyền quý, dùng để nói về dòng họ hiển đạt.'],
    ],
  ],
  [
    446,
    451,
    'Lời thề dưới trăng',
    'Kiều và Kim cùng viết lời thề, chia một lọn tóc làm đôi. Trước vầng trăng sáng, họ cùng hứa và khắc sâu lời nguyện gắn bó lâu dài.',
    [
      [446, 'tiên thề', 'Tờ giấy viết lời thề.'],
      [447, 'tóc mây', 'Tóc mềm và đẹp như mây.'],
      [451, 'chữ đồng', 'Sự đồng lòng, cùng giữ một lời thề.'],
    ],
  ],
  [
    602,
    609,
    'Ngả về chữ hiếu',
    'Kiều tìm cách bảo toàn gia đình trước tai họa. Nàng cân nhắc tình yêu và ơn cha mẹ, rồi quyết bán mình để cứu cha, dù phải gác lại lời thề với Kim Trọng.',
    [
      [603, 'ngộ biến tòng quyền', 'Gặp biến cố thì tùy tình thế mà chọn cách xử trí.'],
      [604, 'đức cù lao', 'Công lao nhọc nhằn của cha mẹ khi sinh thành và nuôi dưỡng con.'],
      [606, 'thệ hải minh sơn', 'Lời thề lấy biển và núi làm chứng cho sự bền lâu.'],
    ],
  ],
  [
    726,
    737,
    'Kiều cậy em nối duyên',
    'Kiều xin Vân nhận lời giúp mình, rồi lạy em trước khi kể mối duyên với Kim Trọng. Vì tai họa, Kiều khó giữ trọn cả tình lẫn hiếu. Nàng mong Vân vì tình chị em mà thay mình giữ lời hẹn.',
    [
      [726, 'cậy em', 'Tin cậy mà nhờ em làm một việc hệ trọng.'],
      [729, 'chắp mối tơ thừa', 'Nối tiếp mối duyên mà người chị đang phải bỏ dở.'],
      [735, 'lời nước non', 'Lời hẹn đã thề, lấy núi sông chứng giám.'],
      [737, 'chín suối', 'Cõi của người đã mất.'],
    ],
  ],
  [
    738,
    751,
    'Trao kỉ vật và tưởng mình đã khuất',
    'Kiều trao cho Vân chiếc trâm và tờ ghi lời hẹn. Nàng trao mối duyên mà vẫn coi kỉ vật là của chung. Rồi Kiều tưởng sau khi chết, khi em đốt hương và gảy đàn, nàng sẽ trở về trong làn gió.',
    [
      [738, 'chiếc thoa', 'Chiếc trâm cài tóc được nhắc như một kỉ vật tình yêu.'],
      [738, 'bức tờ mây', 'Tờ giấy ghi lời thề, một kỉ vật của Kiều và Kim.'],
      [749, 'bồ liễu', 'Cách ví thân phận người phụ nữ mềm yếu, dễ tổn thương.'],
      [750, 'dạ đài', 'Cõi âm, nơi người đã khuất.'],
    ],
  ],
  [
    1036,
    1041,
    'Một mình ở lầu Ngưng Bích',
    'Kiều bị giữ ở lầu Ngưng Bích. Nàng chỉ có núi xa, trăng gần, cồn cát và đường bụi trước mắt. Từ sáng đến khuya, cảnh vắng và tâm sự cùng đè nặng lên lòng nàng.',
    [
      [1036, 'khóa xuân', 'Giữ kín tuổi xuân, nói việc Kiều bị giữ lại và mất tự do.'],
      [1039, 'bụi hồng', 'Bụi màu đỏ trên con đường xa.'],
      [
        1040,
        'mây sớm đèn khuya',
        'Khi sớm chỉ có mây, khi khuya chỉ có ngọn đèn, gợi ngày đêm cô quạnh.',
      ],
    ],
  ],
  [
    1042,
    1049,
    'Nhớ người yêu và cha mẹ',
    'Kiều nghĩ tới Kim Trọng, người từng cùng nàng thề dưới trăng và có lẽ vẫn chờ tin. Nàng cũng thương cha mẹ tựa cửa đợi con, lo không còn ai chăm sóc lúc nóng rét và cha mẹ ngày một già.',
    [
      [1042, 'dưới nguyệt chén đồng', 'Dưới trăng cùng uống chén rượu để thề đồng lòng.'],
      [1044, 'bên trời góc bể', 'Một nơi xa xôi, cách trở.'],
      [
        1047,
        'quạt nồng ấp lạnh',
        'Quạt cho cha mẹ khi nóng, ủ ấm chỗ nằm khi lạnh; chỉ việc chăm cha mẹ.',
      ],
      [1048, 'Sân Lai', 'Chỉ nhà cha mẹ.', 'Gợi chuyện Lão Lai Tử làm vui lòng cha mẹ.'],
    ],
  ],
  [
    1050,
    1057,
    'Bốn lần buồn trông',
    'Kiều nhìn cánh buồm xa, cánh hoa bị nước cuốn, đồng cỏ buồn và sóng gió sát chỗ ngồi. Cảnh mỗi lúc một gần và dữ dội, gợi nỗi lo về thân phận chưa biết trôi dạt về đâu.',
    [
      [1052, 'ngọn nước mới sa', 'Dòng nước đang đổ xuống.'],
      [1054, 'nội cỏ dàu dàu', 'Cánh đồng cỏ có vẻ úa buồn.'],
      [1056, 'mặt ghềnh', 'Mặt nước vùng đá ghềnh, dễ nổi sóng mạnh.'],
    ],
  ],
  [
    1278,
    1285,
    'Thúc Sinh tìm đến Kiều',
    'Thúc Sinh tên Kỳ Tâm, con nhà có học. Chàng theo cha đến Lâm Tri mở cửa hàng. Nghe tiếng Kiều, chàng gửi thiếp xin gặp rồi đem lòng yêu mến.',
    [
      [1279, 'nòi thư hương', 'Dòng nhà có truyền thống học hành.'],
      [1281, 'nghiêm đường', 'Cách gọi kính trọng người cha.'],
      [1283, 'thiếp hồng', 'Tấm thiếp gửi đến xin gặp.'],
    ],
  ],
  [
    1522,
    1529,
    'Một vầng trăng chia hai',
    'Thúc Sinh lên ngựa, Kiều ở lại sau cuộc chia tay. Một người cô quạnh suốt đêm, một người đi xa cũng lẻ loi. Một nửa ánh trăng như soi gối người ở, nửa kia theo người đi trên đường dài.',
    [
      [1522, 'chia bào', 'Chia tay, qua hình ảnh rời nhau bên vạt áo.'],
      [1524, 'chinh an', 'Yên ngựa của người đi xa.'],
      [1529, 'dặm trường', 'Đường dài.'],
    ],
  ],
  [
    1532,
    1541,
    'Hoạn Thư nghe tin',
    'Hoạn Thư là vợ Thúc Sinh, con nhà quyền thế. Nàng nghe người ngoài bàn chuyện chồng có người khác trong khi trong nhà im tiếng. Nén mãi, cơn ghen và giận càng tăng.',
    [
      [1532, 'danh gia', 'Gia đình có danh tiếng và địa vị.'],
      [1535, 'kết tóc xe tơ', 'Kết làm vợ chồng.'],
      [1538, 'vườn mới thêm hoa', 'Nói bóng gió chuyện chồng có thêm người phụ nữ khác.'],
    ],
  ],
  [
    2168,
    2177,
    'Từ Hải xuất hiện',
    'Từ Hải xuất hiện với tướng mạo và vóc dáng khác thường. Chàng có võ nghệ và biết việc binh, quen sống tự do đây đó. Hình ảnh gươm, đàn và mái chèo gợi một cuộc sống ngang dọc.',
    [
      [2169, 'biên đình', 'Miền biên ải, ở gần ranh giới.'],
      [
        2173,
        'lược thao',
        'Mưu lược và phép dùng binh.',
        'Gợi tên Lục thao và Tam lược, hai sách binh pháp cổ.',
      ],
      [2176, 'giang hồ', 'Cuộc sống đi xa, phiêu bạt, không cố định một nơi.'],
    ],
  ],
  [
    2292,
    2299,
    'Kiều kể lại ân oán',
    'Khi đã yên ổn hơn, Kiều kể với Từ Hải về những nơi từng sống và những người đã lừa gạt hoặc giúp đỡ mình. Nghe chuyện từ đầu đến cuối, Từ Hải nổi giận vì thấy bất công.',
    [
      [2293, 'hàn vi', 'Thuở còn nghèo, thấp kém hoặc chưa có chỗ đứng.'],
      [2295, 'xót thương', 'Thương vì thấy người khác gặp cảnh khổ.'],
      [2298, 'thủy chung', 'Từ đầu đến cuối, theo cách dùng của câu này.'],
    ],
  ],
  [
    2330,
    2339,
    'Báo ơn Thúc Sinh',
    'Kiều nhắc tới nghĩa xưa với Thúc Sinh. Dù hai người đã phải xa nhau, nàng vẫn trả ơn chàng bằng gấm bạc. Rồi nàng chuyển lời sang trách Hoạn Thư và báo sẽ xét món oán riêng.',
    [
      [
        2332,
        'Sâm Thương',
        'Cảnh hai người xa cách, khó gặp nhau.',
        'Gợi hai sao Sâm và Thương, theo điển xưa khi sao này hiện thì sao kia khuất.',
      ],
      [2333, 'cố nhân', 'Người quen biết từ trước; ở đây chỉ Thúc Sinh.'],
      [
        2338,
        'kiến bò miệng chén',
        'Hình ảnh con kiến chạy quanh miệng chén, ví người khó thoát khỏi tình thế bị vây.',
      ],
    ],
  ],
  [
    2518,
    2525,
    'Từ Hải chết đứng',
    'Bị đánh bất ngờ, Từ Hải liều mình ngay trước trận. Khi đã chết, thân hình chàng vẫn đứng sững giữa vòng vây, vững đến mức không ai lay chuyển nổi.',
    [
      [2519, 'sa cơ', 'Rơi vào thế bất lợi, mất cơ hội chống đỡ.'],
      [2520, 'trận tiền', 'Ngay trước trận đánh.'],
      [2523, 'chôn chân', 'Đứng yên như chân bị đóng chặt xuống đất.'],
    ],
  ],
  [
    2634,
    2643,
    'Kiều gieo mình xuống sông',
    'Kiều tự trách vì cho rằng mình đã góp phần làm Từ Hải chết, rồi lại bị gả cho người khác. Trong tuyệt vọng, nàng lao xuống sông. Người đi cùng vội tìm cách vớt nhưng không kịp.',
    [
      [2635, 'mặt nào', 'Còn mặt mũi nào; diễn tả sự hổ thẹn và đau đớn của Kiều.'],
      [2637, 'phó mặc', 'Giao cho trời đất, không còn tự quyết hay chống đỡ.'],
      [
        2641,
        'đắm ngọc chìm hương',
        'Cách nói thương tiếc, ví Kiều với ngọc quý và hương thơm chìm xuống nước.',
      ],
    ],
  ],
  [
    3203,
    3215,
    'Tiếng đàn trong ngày gặp lại',
    'Tiếng đàn gợi nhiều điển tích, khi êm ái, khi trong, khi ấm. Kim Trọng nghe ra niềm vui khác với tiếng đàn xưa. Chàng hỏi có phải lòng người đã khác hay nỗi khổ đã qua.',
    [
      [3203, 'hồ điệp', 'Con bướm.', 'Gợi chuyện Trang Chu nằm mơ mình hóa bướm.'],
      [
        3205,
        'Thục đế',
        'Vua nước Thục trong điển tích.',
        'Gợi chuyện hồn vua Thục hóa chim đỗ quyên.',
      ],
      [3213, 'khổ tận', 'Cái khổ đến lúc hết.'],
      [3213, 'cam lai', 'Vị ngọt đến; trong câu chỉ niềm vui sau gian khổ.'],
    ],
  ],
  [
    3244,
    3254,
    'Tài, tai và thiện căn',
    'Người kể suy ngẫm về số phận, cảnh phong trần hay thanh cao và mối gần gũi của chữ tài với chữ tai. Khổ đau còn được nhìn qua chữ nghiệp. Câu cuối đoạn hướng người đọc về gốc lành ở chính lòng mình.',
    [
      [3246, 'phong trần', 'Cảnh đời vất vả, nhiều sóng gió.'],
      [3251, 'chữ tai', 'Tai họa; đặt gần chữ tài để vừa chơi vần vừa gợi sự trớ trêu.'],
      [3252, 'nghiệp', 'Những hệ quả ràng buộc con người, gợi quan niệm nhà Phật.'],
      [3254, 'thiện căn', 'Gốc của điều lành trong lòng người.'],
    ],
  ],
]
