# 베트남어(vi) 새 문장 초안 (2026-12-14)

- 상태: **초안입니다. 베트남어 원어민 검수를 받지 않았습니다.** 앱 파일(`i18n/`, `content/`, `web/`)에는 넣지 않았습니다.
- 만든 방법: agy 로 한 번에 초안을 받고, 빠진 칸과 `{…}` 치환 자리를 검사한 뒤 일부 문장을 손으로 고쳤습니다.
- 따른 기준: `content/GUIDE.md` §4 (로케일에 맞춰 새로 쓰기), `i18n/vi.json` 에 이미 있는 용어. 따로 정리된 vi 용어집은 찾지 못했습니다.
- ko 원문에 `(ko 초안)` 이 붙은 줄은 ko 문장이 아직 없어서 이번에 임시로 적은 것입니다. ko 문구를 먼저 확정해야 합니다.

## 칸 수

| 묶음 | 칸 수 |
|---|---|
| 1. 첫 소개 3장 (i18n `intro.*`) | 13 |
| 2. 시안 ① 오늘의 운 (총운 다섯 영역, 할 일, 시간대) | 32 |
| 3. 시안 ② 회사와 학교 (업무, 상사, 서랍, 타로, 후배, 학교) | 86 |
| 4. 시안 ③ 한 사람과의 궁합 (판정 설명, 리포트, 관계별, 오행 비교) | 46 |
| 5. 시안 ④ 모임 궁합 | 23 |
| 6. 오늘의 타로 카드 풀이 본문 (22장, 정방향과 거꾸로) | 44 |
| 7. 시안 화면의 제목, 안내, 버튼 | 81 |
| **합계** | **325** |

## 「약 179」 와 다른 점

- 시안의 179 는 본문 문장만 센 값이고 화면 제목, 안내, 버튼과 타로 본문 44 는 들어 있지 않았습니다.
- 본문 문장(위 표의 2~5번)을 다시 세면 187 입니다. 차이 8 은 서랍 문장입니다. 시안은 3가지 주제 × 4문장 × 2 = 24 로 셌지만 팩의 주제는 4가지(present, collab, decide, focus)라서 32 입니다.
- 화면 글(7번)은 `i18n/vi.json` 이나 `content/vi` 에 쓸 만한 vi 가 이미 있는 글을 빼고, 같은 글은 한 번만 적었습니다.
- 뺀 것: 채택하지 않은 후보 2와 후보 3의 글, 시안의 설명용 「추천」 표시, 행운 색 이름, 메뉴 이름, 사람 이름, 숫자.

## 검수할 때 볼 것

- 본문은 팩에서 칸마다 대표 문장 하나만 옮겼습니다. 팩의 나머지 문장 전체를 옮긴 것이 아닙니다.
- 「소개팅」, 「후배」는 베트남어에 꼭 맞는 짧은 말이 없어 풀어 썼습니다. 원어민이 고르면 좋습니다.
- 버튼과 제목이 실제 화면 폭에 들어가는지는 확인하지 않았습니다.

## 1. 첫 소개 3장 (i18n `intro.*`)

| 키 또는 위치 | ko 원문 | vi 초안 |
|---|---|---|
| intro.skip | 건너뛰기 | Bỏ qua |
| intro.what.title | 생일로 운을 살펴보는 곳이에요 | Nơi xem vận may theo ngày sinh |
| intro.what.body | 생일을 한 번 넣으면 오늘의 운과, 다른 사람과 잘 맞는지를 볼 수 있어요. 회원 가입은 하지 않아요. | Chỉ cần nhập ngày sinh một lần, bạn có thể xem vận hôm nay và mức độ hợp với người khác. Không cần đăng ký tài khoản. |
| intro.guide.title | 그림 친구가 볼 곳을 알려 줘요 | Các bạn trong hình sẽ chỉ cho bạn chỗ cần xem |
| intro.guide.moon.name | 달 | Mặt trăng |
| intro.guide.moon.line | 오늘 내 운을 보여 줘요. | Cho bạn xem vận hôm nay của bạn. |
| intro.guide.cloud.name | 구름 | Đám mây |
| intro.guide.cloud.line | 다른 한 사람과의 궁합을 보여 줘요. | Cho bạn xem độ hợp với một người khác. |
| intro.guide.sun.name | 해 | Mặt trời |
| intro.guide.sun.line | 여럿이 모였을 때 함께 보여 줘요. | Cho bạn xem chung khi nhiều người tụ họp. |
| intro.try.title | 직접 고르고 눌러 봐요 | Tự tay chọn và nhấn thử nhé |
| intro.try.body | 화면에서 카드를 고르거나 주사위를 누르면 풀이가 하나씩 열려요. 결과는 재미로 참고해요. | Khi bạn chọn lá bài hoặc nhấn vào xúc xắc trên màn hình, từng lời giải sẽ mở ra. Bạn chỉ nên xem kết quả để tham khảo cho vui thôi nhé. |
| intro.toBirth | 내 생일 넣으러 가기 | Đi nhập ngày sinh của bạn |

## 2. 시안 ① 오늘의 운 (총운 다섯 영역, 할 일, 시간대)

| 키 또는 위치 | ko 원문 | vi 초안 |
|---|---|---|
| fortune f_overall_good_general_01 | 업무운이 순조로우며, 하려던 일이 제때 풀립니다. 미뤄 둔 일 하나를 먼저 시작해 보세요. | Vận công việc hôm nay khá thuận lợi, việc bạn dự định làm có thể suôn sẻ đúng lúc. Hãy bắt đầu trước một việc bạn vẫn đang trì hoãn nhé. |
| fortune f_overall_mid_general_01 | 기복 없이 잔잔한 하루입니다. 무리하지 말고 페이스를 지키세요. | Hôm nay là một ngày êm ả, ít biến động. Bạn đừng cố quá sức mà hãy giữ nhịp độ ổn định của mình. |
| fortune f_overall_caution_general_01 | 서두르면 어긋나기 쉬운 날입니다. 한 박자 천천히 가세요. | Hôm nay nếu vội vàng thì dễ xảy ra sai sót. Bạn hãy chậm lại một nhịp nhé. |
| fortune f_work_good_general_02 | 집중이 잘 되는 하루입니다. 어려운 일부터 먼저 손대보세요. | Hôm nay bạn dễ tập trung tốt. Hãy thử bắt tay vào việc khó trước nhé. |
| fortune f_work_mid_general_01 | 큰 변화보다 마무리에 집중하면 깔끔한 하루가 됩니다. | Thay vì thay đổi lớn, nếu tập trung hoàn thiện những việc đang làm thì ngày hôm nay của bạn sẽ gọn gàng hơn. |
| fortune f_work_caution_general_01 | 오전 회의는 결론을 미루세요. 오후에 흐름이 풀립니다. | Với cuộc họp buổi sáng, bạn nên tạm hoãn việc chốt kết luận. Sang buổi chiều, mọi chuyện có thể thuận lợi hơn. |
| fortune f_money_good_general_01 | 작은 기회가 들어옵니다. 챙겨야 할 정산은 오늘 처리하세요. | Hôm nay có thể xuất hiện một cơ hội nhỏ. Những khoản cần tính toán, thanh toán lại thì bạn nên xử lý trong hôm nay. |
| fortune f_money_mid_general_01 | 지출과 수입이 균형을 이룹니다. 큰 결정은 내일로 미루세요. | Thu và chi hôm nay ở mức cân bằng. Những quyết định lớn bạn nên để sang ngày mai nhé. |
| fortune f_money_caution_general_01 | 충동구매를 조심하세요. 장바구니는 하루 묵혔다 결정합니다. | Bạn hãy cẩn thận việc mua sắm theo cảm hứng. Món đồ trong giỏ hàng nên để qua một ngày rồi mới quyết định. |
| fortune f_love_good_general_01 | 대화가 잘 통하는 날입니다. 먼저 연락해보면 좋은 흐름이 옵니다. | Hôm nay việc trò chuyện khá ăn ý. Nếu bạn chủ động liên lạc trước, cuộc trò chuyện có thể diễn ra rất thoải mái. |
| fortune f_love_mid_general_01 | 잔잔한 안정감이 있는 하루입니다. 작은 배려가 오래 남습니다. | Hôm nay mang lại cảm giác bình yên, dễ chịu. Một sự quan tâm nhỏ của bạn có thể để lại ấn tượng lâu dài. |
| fortune f_love_caution_general_01 | 말의 온도를 한 번 더 살피세요. 오해는 짧게 풀고 넘어가세요. | Bạn hãy chú ý hơn đến cách nói chuyện của mình. Nếu có hiểu lầm, hãy giải thích ngắn gọn rồi cho qua nhé. |
| fortune f_health_good_general_05 | 몸이 가뿐한 날이에요. 미뤄둔 산책이나 스트레칭을 즐겨보세요. | Hôm nay cơ thể bạn khá nhẹ nhàng. Hãy thử đi dạo hoặc giãn cơ nhẹ mà bạn đã trì hoãn nhé. |
| fortune f_health_mid_general_01 | 무난한 컨디션입니다. 수분과 휴식만 챙기면 충분합니다. | Thể trạng hôm nay ở mức ổn định. Bạn chỉ cần nhớ uống đủ nước và nghỉ ngơi đầy đủ là được. |
| fortune f_health_caution_general_01 | 피로가 쌓이기 쉬운 날입니다. 일찍 쉬는 편이 좋습니다. | Hôm nay bạn dễ cảm thấy mệt mỏi. Bạn nên thu xếp nghỉ ngơi sớm thì hơn. |
| actions a_overall_general_01 | 오늘 딱 하나만 정해서 끝까지 마무리해보세요. | Hôm nay bạn hãy chọn đúng một việc và làm cho xong hẳn nhé. |
| actions a_work_general_01 | 가장 미루던 일부터 10분만 손대보세요. | Hãy thử dành ra 10 phút bắt tay vào việc bạn trì hoãn lâu nhất. |
| actions a_money_general_01 | 충동구매 장바구니는 하루 묵혔다 결정하세요. | Những món định mua theo cảm hứng trong giỏ hàng, hãy để qua một ngày rồi mới quyết định. |
| actions a_love_general_01 | 고마운 사람에게 짧은 안부 한마디를 건네보세요. | Hãy gửi một lời hỏi thăm ngắn tới người mà bạn thấy biết ơn nhé. |
| actions a_health_general_01 | 점심 식사 뒤 10분만 가볍게 걸어보세요. | Sau bữa trưa, bạn hãy thử đi bộ nhẹ nhàng khoảng 10 phút nhé. |
| timeline morning.good[4] | 아침에는 오늘 가장 중요한 일을 먼저 해 보세요. 몸 상태에 맞춰 시작하면 돼요. | Buổi sáng, bạn hãy làm trước việc quan trọng nhất trong ngày. Cứ bắt đầu nhẹ nhàng theo tình trạng sức khỏe của mình là được. |
| timeline morning.mid[0] | 잔잔하게 시작되는 아침입니다. 서두르지 말고 익숙한 순서대로 움직여보세요. | Buổi sáng bắt đầu khá êm ả. Bạn đừng vội vàng mà hãy làm theo trình tự quen thuộc của mình. |
| timeline morning.caution[0] | 아침부터 마음이 분주해지기 쉽습니다. 한 박자 늦춰 하루를 열어보세요. | Ngay từ buổi sáng, tâm trạng bạn dễ trở nên tất bật. Hãy chậm lại một nhịp để mở đầu ngày mới nhé. |
| timeline afternoon.good[2] | 오후에는 시작해 둔 일을 차례로 해 보세요. 끝낼 수 있는 부분부터 마무리하세요. | Buổi chiều, bạn hãy lần lượt làm tiếp những việc đã bắt đầu. Ưu tiên hoàn thành những phần có thể xong trước nhé. |
| timeline afternoon.mid[1] | 잔잔한 집중이 이어지는 시간대입니다. 속도보다 정확함을 챙기세요. | Đây là khoảng thời gian bạn dễ duy trì sự tập trung đều đặn. Hãy chú trọng làm chính xác hơn là làm nhanh. |
| timeline afternoon.caution[0] | 오후에 소통이 어긋나기 쉽습니다. 중요한 건 글로 한 번 더 확인하세요. | Buổi chiều việc trao đổi dễ phát sinh hiểu nhầm. Những nội dung quan trọng bạn nên xác nhận lại một lần nữa bằng tin nhắn hoặc văn bản. |
| timeline evening.good[1] | 저녁에는 가까운 사람에게 안부를 전해 보세요. 오늘 어떻게 지냈는지 물어보세요. | Buổi tối, bạn hãy hỏi thăm một người thân thiết. Thử hỏi xem hôm nay họ đã trải qua ngày thế nào nhé. |
| timeline evening.mid[4] | 특별할 것 없이 편안한 저녁입니다. 오늘 남은 일만 가볍게 정리하면 충분합니다. | Buổi tối diễn ra thoải mái và nhẹ nhàng. Bạn chỉ cần thu xếp gọn những việc còn lại trong ngày là đủ. |
| timeline evening.caution[0] | 저녁에 감정이 앞서기 쉽습니다. 중요한 이야기는 내일로 미뤄두세요. | Buổi tối cảm xúc dễ lấn át lý trí. Chuyện quan trọng, bạn nên để đến ngày mai rồi hãy trao đổi. |
| timeline night.good[0] | 깊고 편안한 휴식이 찾아오는 밤입니다. 하루를 가볍게 내려놓으세요. | Đêm nay thích hợp để bạn nghỉ ngơi sâu và thoải mái. Hãy nhẹ nhàng gác lại chuyện của ngày hôm nay nhé. |
| timeline night.mid[0] | 잔잔하게 저무는 밤입니다. 무리하지 말고 일찍 하루를 접으세요. | Đêm trôi qua khá yên bình. Bạn đừng cố làm thêm mà hãy kết thúc một ngày sớm nhé. |
| timeline night.caution[0] | 밤에 생각이 많아지기 쉽습니다. 고민은 내일 아침으로 미뤄두세요. | Đêm đến, bạn dễ suy nghĩ nhiều. Hãy tạm gác những băn khoăn sang buổi sáng ngày mai nhé. |

## 3. 시안 ② 회사와 학교 (업무, 상사, 서랍, 타로, 후배, 학교)

| 키 또는 위치 | ko 원문 | vi 초안 |
|---|---|---|
| scenario work.workLuckLine.good[0] | 준비해 둔 일에서 시작할 수 있는 부분을 골라요. 필요한 자료와 시간을 확인해요. | Hãy chọn phần có thể bắt đầu ngay trong những việc bạn đã chuẩn bị. Kiểm tra lại tài liệu và thời gian cần thiết nhé. |
| scenario work.workLuckLine.mid[0] | 오늘 할 일을 차례대로 적어 봐요. 꼭 필요한 일부터 하나씩 마무리해요. | Hãy viết ra danh sách việc cần làm hôm nay theo thứ tự. Hoàn thành từng việc thật sự cần thiết trước nhé. |
| scenario work.workLuckLine.caution[0] | 진행이 어렵다면 어떤 부분이 막혔는지 적어요. 지금 해결할 수 있는 것부터 처리해요. | Nếu công việc khó tiến triển, hãy ghi lại xem đang vướng ở đâu. Xử lý trước những phần bạn có thể giải quyết ngay lúc này. |
| scenario work.coworkerLine.good[0] | 동료에게 함께 할 일을 제안해 봐요. 각자 가능한 시간을 먼저 확인해요. | Hãy thử đề xuất một việc làm chung với đồng nghiệp. Trước tiên, cả hai cùng xem lịch rảnh của mỗi người nhé. |
| scenario work.coworkerLine.mid[0] | 동료와 각자 맡은 일을 확인해요. 함께 정할 내용만 따로 이야기해요. | Hãy xác nhận lại phần việc mỗi người phụ trách với đồng nghiệp. Chỉ cần trao đổi riêng những nội dung cần thống nhất chung. |
| scenario work.coworkerLine.caution[0] | 메시지를 보내기 전에 뜻이 분명한지 읽어 봐요. 오해할 수 있는 표현은 구체적으로 바꿔요. | Trước khi gửi tin nhắn, hãy đọc lại xem ý đã rõ ràng chưa. Những cách diễn đạt dễ gây hiểu lầm thì đổi lại cho cụ thể hơn. |
| scenario work.boss[0] | 상사에게 진행 상황을 짧게 보고해요. 마친 내용과 확인이 필요한 내용을 나누어 말해요. | Hãy báo cáo ngắn gọn tiến độ cho cấp trên. Tách rõ phần đã hoàn thành và phần cần xác nhận lại. |
| scenario work.boss[1] | 지시를 받으면 내가 이해한 내용을 다시 말해요. 할 일과 마감이 맞는지 확인한 뒤 진행해요. | Khi nhận chỉ đạo, hãy nhắc lại những gì bạn hiểu. Xác nhận đúng đầu việc và thời hạn rồi mới bắt đầu làm. |
| scenario work.boss[2] | 의견이 다르면 이유를 구체적으로 설명해요. 다른 방법을 제안하고 가능한지 물어봐요. | Nếu có ý kiến khác, hãy giải thích cụ thể lý do. Đề xuất thêm một cách làm khác và hỏi xem có khả thi không. |
| scenario work.boss[3] | 보고할 일이 있으면 이야기할 시간을 먼저 물어봐요. 급한 내용이라면 언제까지 답이 필요한지도 알려요. | Khi có việc cần báo cáo, hãy hỏi trước thời gian thuận tiện để trao đổi. Nếu là việc gấp, hãy nói rõ bạn cần phản hồi trước lúc nào. |
| scenario work.boss[4] | 맡은 일에서 오늘 끝낼 내용을 정해요. 평가를 짐작하기보다 진행한 결과를 기록해요. | Hãy xác định rõ phần việc sẽ hoàn thành hôm nay trong nhiệm vụ được giao. Thay vì đoán xem người khác đánh giá thế nào, hãy ghi chép lại kết quả bạn đã làm được. |
| scenario work.boss[5] | 부탁할 일이 있으면 필요한 이유를 정리해요. 가능하다면 다른 방법도 함께 제안해요. | Nếu cần nhờ giúp đỡ, hãy sắp xếp rõ lý do vì sao cần. Nếu có thể, hãy gợi ý thêm một phương án khác nữa. |
| scenario work.boss[6] | 상사의 말을 이해하기 어렵다면 뜻을 다시 물어봐요. 어떤 일을 어디까지 맡으면 되는지 구체적으로 확인해요. | Nếu chưa hiểu rõ lời của cấp trên, hãy hỏi lại ý của họ. Xác nhận cụ thể bạn cần phụ trách việc gì và đến mức độ nào. |
| scenario work.boss[7] | 바로 답하기 어렵다면 확인할 시간이 필요하다고 말해요. 언제 답할 수 있는지도 함께 알려요. | Nếu chưa thể trả lời ngay, hãy nói rằng bạn cần thời gian kiểm tra lại. Đồng thời cho biết khi nào bạn sẽ phản hồi. |
| scenario work.boss[8] | 결과를 보고할 때 함께 일한 사람도 이야기해요. 각자 맡아 처리한 내용을 구체적으로 설명해요. | Khi báo cáo kết quả, hãy nhắc đến cả những người đã làm cùng bạn. Giải thích cụ thể phần việc mà mỗi người đã xử lý. |
| scenario work.boss[9] | 실수를 발견하면 관련된 사람에게 먼저 알려요. 어떤 문제가 생겼는지와 고칠 방법을 함께 설명해요. | Nếu phát hiện sai sót, hãy báo ngay cho người liên quan trước. Giải thích rõ vấn đề gì đã xảy ra cùng với cách khắc phục. |
| scenario work.workDoFocus.present[0] | 발표 자료의 첫 장과 마지막 장을 다시 읽어요. 전달할 주제와 결론이 분명한지 확인해요. | Hãy đọc lại trang đầu và trang cuối của tài liệu thuyết trình. Kiểm tra xem chủ đề và kết luận muốn truyền đạt đã rõ ràng chưa. |
| scenario work.workDoFocus.present[1] | 발표에서 꼭 전할 내용을 한 문장으로 적어요. 설명이 길어지면 이 문장을 기준으로 줄여요. | Hãy viết nội dung quan trọng nhất cần nói trong buổi thuyết trình thành một câu. Nếu phần giải thích bị dài dòng, hãy dựa vào câu này để rút gọn lại. |
| scenario work.workDoFocus.present[2] | 발표 전에 자료를 보며 말하는 연습을 해요. 말하기 어려운 부분을 고치고 시간도 재어요. | Trước khi thuyết trình, hãy nhìn tài liệu và tập nói thành tiếng. Sửa lại những chỗ khó diễn đạt và bấm giờ luôn nhé. |
| scenario work.workDoFocus.present[3] | 예상하는 질문 세 개와 답을 적어 봐요. 답을 모르는 부분은 발표 전에 확인해요. | Hãy viết ra ba câu hỏi dự đoán cùng câu trả lời. Phần nào chưa rõ đáp án thì kiểm tra trước khi thuyết trình. |
| scenario work.workDoFocus.collab[0] | 함께 일하는 사람에게 진행한 내용을 알려요. 남은 일과 필요한 도움도 함께 설명해요. | Hãy báo cho người làm cùng biết những gì bạn đã hoàn thành. Nói rõ cả phần việc còn lại và sự hỗ trợ bạn cần. |
| scenario work.workDoFocus.collab[1] | 여러 사람이 같은 일을 맡았는지 확인해요. 일이 겹친다면 맡을 범위와 마감을 함께 정해요. | Hãy kiểm tra xem có nhiều người đang làm trùng một việc không. Nếu có phần bị trùng, hãy cùng thống nhất phạm vi phụ trách và thời hạn. |
| scenario work.workDoFocus.collab[2] | 혼자 해결하기 어려운 부분은 동료에게 물어봐요. 해 본 방법과 해결하지 못한 내용을 구체적으로 설명해요. | Phần nào khó tự giải quyết một mình, bạn hãy hỏi đồng nghiệp. Giải thích cụ thể những cách bạn đã thử và chỗ vẫn chưa xử lý được. |
| scenario work.workDoFocus.collab[3] | 도움을 받은 일이 있다면 고맙다고 말해요. 어떤 도움이 고마웠는지 구체적으로 전해요. | Nếu từng được ai đó giúp đỡ, hãy nói lời cảm ơn. Nói cụ thể bạn cảm kích sự giúp đỡ nào của họ nhé. |
| scenario work.workDoFocus.decide[0] | 오늘 먼저 할 일 세 가지를 골라요. 마감과 중요도를 보고 순서를 정해요. | Hãy chọn ra ba việc cần làm trước trong hôm nay. Sắp xếp thứ tự dựa trên thời hạn và mức độ quan trọng. |
| scenario work.workDoFocus.decide[1] | 선택할 때 중요하게 보는 조건을 적어요. 고를 수 있는 방법들이 그 조건에 맞는지 비교해요. | Hãy ghi ra những điều kiện bạn coi trọng khi lựa chọn. So sánh xem các phương án hiện có đáp ứng những điều kiện đó đến đâu. |
| scenario work.workDoFocus.decide[2] | 결정한 뒤 바꿀 수 있는지 먼저 확인해요. 되돌리기 어렵다면 조건을 충분히 검토해요. | Hãy kiểm tra trước xem sau khi quyết định rồi có thay đổi lại được không. Nếu khó quay lại, hãy xem xét thật kỹ các điều kiện. |
| scenario work.workDoFocus.decide[3] | 계획대로 되지 않을 때 생길 문제를 적어요. 각 문제에 어떻게 대응할지도 정해요. | Hãy ghi ra những vấn đề có thể nảy sinh nếu mọi việc không đi theo kế hoạch. Chuẩn bị sẵn cách xử lý cho từng vấn đề đó. |
| scenario work.workDoFocus.focus[0] | 집중할 시간을 정하고 불필요한 알림을 꺼요. 긴급한 연락을 받을 방법은 남겨 두어요. | Hãy ấn định khung giờ tập trung và tắt các thông báo không cần thiết. Chỉ giữ lại kênh nhận những liên lạc thật sự khẩn cấp. |
| scenario work.workDoFocus.focus[1] | 집중이 잘되는 시간에 어려운 일을 해 봐요. 시작하기 전에 필요한 자료를 준비해요. | Hãy làm việc khó vào khung giờ bạn dễ tập trung nhất. Chuẩn bị sẵn các tài liệu cần thiết trước khi bắt đầu. |
| scenario work.workDoFocus.focus[2] | 책상에는 지금 하는 일에 필요한 것만 두어요. 다른 자료는 나중에 찾을 수 있게 정리해요. | Trên bàn làm việc chỉ nên để những thứ cần cho việc đang làm. Các tài liệu khác hãy cất gọn sao cho lúc cần vẫn dễ tìm. |
| scenario work.workDoFocus.focus[3] | 집중하기 어렵다면 오 분 정도 쉬어 봐요. 돌아온 뒤 먼저 할 일을 하나 정해요. | Nếu thấy khó tập trung, hãy thử nghỉ khoảng năm phút. Khi quay lại bàn, chọn ngay một việc để làm trước. |
| scenario work.workAvoidFocus.present[0] | 확인하지 않은 숫자나 일정은 확답하지 말아요. 알아볼 시간이 필요하다면 언제 답할지 알려요. | Đừng khẳng định vội các con số hay lịch trình bạn chưa kiểm tra. Nếu cần thời gian xác minh, hãy báo trước khi nào bạn sẽ trả lời. |
| scenario work.workAvoidFocus.present[1] | 자료를 고치느라 말하는 연습을 빼먹지 말아요. 정해진 발표 시간 안에 마칠 수 있는지 연습해요. | Đừng mải chỉnh sửa tài liệu mà bỏ qua việc tập nói. Hãy luyện tập để đảm bảo bạn có thể kết thúc trong thời gian quy định. |
| scenario work.workAvoidFocus.present[2] | 질문을 끝까지 듣기 전에 반박하지 말아요. 이해하기 어렵다면 어떤 뜻인지 다시 물어봐요. | Đừng vội phản bác trước khi nghe hết câu hỏi. Nếu có chỗ khó hiểu, hãy hỏi lại xem ý của họ là gì. |
| scenario work.workAvoidFocus.present[3] | 배경 설명만 길게 하고 결론을 빠뜨리지 말아요. 가장 중요한 내용을 먼저 말하고 이유를 덧붙여요. | Đừng chỉ giải thích bối cảnh dài dòng mà quên mất kết luận. Hãy nói nội dung quan trọng nhất trước rồi mới thêm lý do. |
| scenario work.workAvoidFocus.collab[0] | 상대도 알고 있을 것이라고 짐작하지 말아요. 함께 정한 내용과 마감을 다시 확인해요. | Đừng đoán rằng đối phương cũng đã biết rồi. Hãy xác nhận lại nội dung đã thống nhất và thời hạn cùng nhau. |
| scenario work.workAvoidFocus.collab[1] | 화가 난 채로 단체 대화방에 글을 올리지 말아요. 잠깐 쉬고 업무에 필요한 내용만 정리해요. | Đừng nhắn vào nhóm trò chuyện chung khi bạn đang nóng giận. Hãy nghỉ một lát rồi chỉ sắp xếp lại những nội dung cần cho công việc. |
| scenario work.workAvoidFocus.collab[2] | 다른 사람의 일까지 혼자 맡으려 하지 말아요. 할 수 있는 범위를 말하고 나누어 맡아요. | Đừng cố ôm thêm cả phần việc của người khác vào mình. Hãy nói rõ phạm vi bạn có thể làm để cùng chia sẻ công việc. |
| scenario work.workAvoidFocus.collab[3] | 확인하지 않은 이야기를 동료에게 전하지 말아요. 필요한 정보는 담당자에게 직접 확인해요. | Đừng truyền lại cho đồng nghiệp những thông tin chưa được kiểm chứng. Nếu cần thông tin gì, hãy hỏi trực tiếp người phụ trách. |
| scenario work.workAvoidFocus.decide[0] | 기한을 정하지 않은 채 결정을 계속 미루지 말아요. 꼭 필요한 정보와 확인할 시간을 정해요. | Đừng tiếp tục trì hoãn quyết định mà không đặt ra thời hạn. Hãy xác định thông tin cần thiết và thời điểm kiểm tra lại. |
| scenario work.workAvoidFocus.decide[1] | 다른 사람의 반응만 보고 선택하지 말아요. 내가 중요하게 보는 조건도 함께 확인해요. | Đừng chỉ nhìn vào phản ứng của người khác để lựa chọn. Hãy xem xét cùng với cả những điều kiện mà bản thân bạn coi trọng. |
| scenario work.workAvoidFocus.decide[2] | 새로운 이유 없이 결정을 반복해서 바꾸지 말아요. 변경이 필요하다면 근거와 영향을 먼저 확인해요. | Đừng thay đổi quyết định nhiều lần khi không có lý do mới. Nếu thật sự cần điều chỉnh, hãy kiểm tra cơ sở và ảnh hưởng trước. |
| scenario work.workAvoidFocus.decide[3] | 잘될 때만 생각하고 결정하지 말아요. 생길 수 있는 문제와 대응할 방법을 함께 적어 봐요. | Đừng chỉ nghĩ đến trường hợp suôn sẻ rồi quyết định. Hãy viết thêm cả những vấn đề có thể xảy ra và cách ứng phó. |
| scenario work.workAvoidFocus.focus[0] | 중요한 일을 하면서 메시지를 계속 확인하지 말아요. 따로 확인할 시간을 정해요. | Đừng vừa làm việc quan trọng vừa liên tục kiểm tra tin nhắn. Hãy dành ra một khung giờ riêng để xem tin nhắn. |
| scenario work.workAvoidFocus.focus[1] | 하던 일을 마치기 전에 새 일을 계속 시작하지 말아요. 끝낼 수 있는 범위부터 정해 마무리해요. | Đừng cứ bắt đầu việc mới khi việc đang làm chưa xong. Hãy giới hạn phần có thể hoàn thành rồi làm cho xong hẳn trước. |
| scenario work.workAvoidFocus.focus[2] | 쉬는 시간을 줄여 계속 앉아 있지는 말아요. 일정에 짧은 휴식을 넣고 몸 상태를 살펴요. | Đừng cắt bớt giờ nghỉ để ngồi làm việc liên tục. Hãy chèn những quãng nghỉ ngắn vào lịch trình và để ý sức khỏe của mình. |
| scenario work.workAvoidFocus.focus[3] | 작은 일이 떠오를 때마다 하던 일을 멈추지 말아요. 급하지 않은 일은 적어 두고 따로 처리해요. | Đừng dừng việc đang làm mỗi khi chợt nhớ ra một việc lặt vặt. Việc nào chưa gấp thì cứ ghi chú lại để xử lý sau. |
| _v2/tarot tarot.chariot.up.work | 함께 끝낼 일과 각자 맡을 부분을 먼저 정해봐요. | Hãy cùng xác định trước công việc chung cần hoàn thành và phần mỗi người phụ trách. |
| _v2/tarot tarot.chariot.rev.work | 서로 생각하는 최종 결과가 같은지 예를 들어 확인해봐요. | Hãy lấy ví dụ cụ thể để kiểm tra xem kết quả cuối cùng hai bên hình dung có giống nhau không. |
| _v2/tarot tarot.devil.up.work | 맡은 일에서 부담되는 조건을 적어보고 조정을 요청해봐요. | Hãy ghi ra những yêu cầu gây áp lực trong phần việc được giao và đề nghị điều chỉnh thử xem. |
| _v2/tarot tarot.devil.rev.work | 업무를 나누거나 마감일을 바꿀 수 있는지 상의해봐요. | Hãy bàn bạc xem có thể chia bớt công việc hoặc điều chỉnh thời hạn hoàn thành hay không. |
| _v2/tarot tarot.emperor.up.work | 일을 시작하기 전에 담당자와 마감일을 정해봐요. | Trước khi bắt đầu công việc, hãy thống nhất rõ người phụ trách và thời hạn hoàn thành. |
| _v2/tarot tarot.emperor.rev.work | 혼자 맡기 어려운 일은 나눠 맡을 사람을 찾아봐요. | Với những việc khó tự làm một mình, hãy tìm người cùng chia sẻ phụ trách. |
| _v2/tarot tarot.hermit.up.work | 결정에 필요한 자료를 모아 읽을 시간을 따로 정해봐요. | Hãy gom đủ tài liệu cần cho quyết định và dành một khoảng thời gian riêng để đọc kỹ. |
| _v2/tarot tarot.hermit.rev.work | 막히는 부분을 구체적으로 적어 담당자에게 물어봐요. | Hãy ghi cụ thể chỗ đang vướng mắc rồi hỏi người phụ trách. |
| _v2/tarot tarot.hierophant.up.work | 시작하기 전에 필요한 승인과 자료를 확인해봐요. | Trước khi bắt đầu, hãy kiểm tra lại các thủ tục phê duyệt và tài liệu cần thiết. |
| _v2/tarot tarot.hierophant.rev.work | 불필요해 보이는 절차는 담당자에게 바꿔도 되는지 물어봐요. | Với quy trình thấy không cần thiết, hãy hỏi người phụ trách xem có thể điều chỉnh được không. |
| _v2/tarot tarot.justice.up.work | 결정할 때 쓴 자료와 기준을 함께 확인해봐요. | Hãy cùng xem lại tài liệu và tiêu chí đã dùng để đưa ra quyết định. |
| _v2/tarot tarot.justice.rev.work | 담당 업무와 비용에 빠지거나 겹친 항목이 없는지 살펴봐요. | Hãy kiểm tra lại xem trong phân công công việc và chi phí có mục nào bị sót hay bị trùng không. |
| _v2/tarot tarot.magician.up.work | 익숙한 기술이나 도구로 작은 작업부터 시작해봐요. | Hãy bắt đầu từ một đầu việc nhỏ bằng kỹ năng hoặc công cụ bạn đã quen thuộc. |
| _v2/tarot tarot.magician.rev.work | 진행 중인 일에서 먼저 끝낼 하나를 골라봐요. | Trong các việc đang làm, hãy chọn ra một việc để hoàn thành trước. |
| _v2/tarot tarot.tower.up.work | 계획이 갑자기 바뀌면 무엇부터 조정할지 미리 정해봐요. | Hãy tính trước xem nếu kế hoạch bất ngờ thay đổi thì cần điều chỉnh phần nào trước tiên. |
| _v2/tarot tarot.tower.rev.work | 이미 확인한 문제가 있다면 고칠 순서를 정해봐요. | Nếu đã phát hiện vấn đề rồi, hãy sắp xếp thứ tự để xử lý từng cái. |
| _v2/tarot tarot.wheel.up.work | 새 일정이나 요청이 생겼는지 확인한 뒤 일을 시작해봐요. | Hãy kiểm tra xem có lịch trình hay yêu cầu mới nào phát sinh không rồi hãy bắt đầu làm việc. |
| _v2/tarot tarot.wheel.rev.work | 일정이 늦어질 때 쓸 다른 방법을 준비해봐요. | Hãy chuẩn bị thêm một phương án dự phòng phòng khi tiến độ bị chậm. |
| _v2/tarot tarot.world.up.work | 일을 마치면 처음 정한 기준에 맞는지 함께 점검해봐요. | Khi làm xong, hãy cùng rà soát xem kết quả đã khớp với tiêu chí đặt ra ban đầu chưa. |
| _v2/tarot tarot.world.rev.work | 남은 일을 적고 누가 언제까지 마칠지 정해봐요. | Hãy ghi lại những việc còn dang dở và thống nhất ai sẽ hoàn thành trước thời điểm nào. |
| (새 문장) school-work junior.good | (ko 초안) 후배에게 도울 일이 있는지 물어봐요. 어디까지 도울 수 있는지 먼저 말해요. | Hãy hỏi đồng nghiệp ít kinh nghiệm hơn xem họ có cần giúp gì không. Nói trước phạm vi bạn có thể hỗ trợ họ nhé. |
| (새 문장) school-work junior.mid | (ko 초안) 후배가 맡은 일과 마감을 함께 확인해요. 모르는 부분이 있는지 물어봐요. | Hãy cùng đồng nghiệp ít kinh nghiệm hơn rà lại phần việc họ phụ trách và thời hạn. Hỏi xem có chỗ nào họ chưa rõ không. |
| (새 문장) school-work junior.caution | (ko 초안) 후배에게 부탁할 때는 할 일을 정확히 말해요. 상대가 이해했는지 천천히 확인해요. | Khi nhờ đồng nghiệp ít kinh nghiệm hơn, hãy nói chính xác việc cần làm. Từ từ kiểm tra xem họ đã hiểu rõ ý chưa. |
| fortune f_work_good_student_01 | 집중력이 좋은 날입니다. 어려운 단원을 먼저 공략해보세요. | Hôm nay khả năng tập trung của bạn khá tốt. Hãy thử học phần kiến thức khó trước nhé. |
| (새 문장) student flow.mid | (ko 초안) 배운 내용을 차례대로 다시 읽어 봐요. 헷갈리는 부분은 표시해 두어요. | Hãy đọc lại những nội dung đã học theo thứ tự. Chỗ nào còn dễ nhầm lẫn thì đánh dấu lại nhé. |
| (새 문장) student flow.caution | (ko 초안) 한꺼번에 많이 하려고 하지 말아요. 오늘 끝낼 수 있는 분량을 먼저 정해요. | Đừng cố học quá nhiều cùng một lúc. Hãy xác định trước lượng bài bạn có thể hoàn thành trong hôm nay. |
| (새 문장) school-role teacher.good | 모르는 내용을 질문으로 적어요. 선생님께 질문할 수 있는 시간을 물어봐요. | Hãy viết những chỗ chưa hiểu thành câu hỏi. Hỏi thầy cô xem lúc nào thuận tiện để bạn đặt câu hỏi nhé. |
| (새 문장) school-role teacher.mid | (ko 초안) 과제의 조건과 내는 날짜를 확인해요. 분명하지 않은 부분은 선생님께 여쭤봐요. | Hãy kiểm tra lại yêu cầu và hạn nộp bài tập. Chỗ nào chưa rõ ràng thì hỏi lại thầy cô nhé. |
| (새 문장) school-role teacher.caution | (ko 초안) 선생님께 말씀드리기 전에 하고 싶은 말을 정리해요. 편하게 이야기할 수 있는 시간을 골라요. | Trước khi nói chuyện với thầy cô, hãy sắp xếp lại những điều muốn trình bày. Chọn lúc thích hợp để trao đổi thoải mái nhé. |
| (새 문장) school-role friend.good | (ko 초안) 함께 공부할 친구에게 시간을 물어봐요. 서로 설명해 주면 기억하기 좋아요. | Hãy hỏi lịch rảnh của người bạn định học cùng. Giải thích bài cho nhau nghe sẽ giúp cả hai dễ nhớ hơn. |
| (새 문장) school-role friend.mid | (ko 초안) 친구와 각자 맡은 부분을 확인해요. 정해진 날짜까지 할 수 있는지 함께 살펴요. | Hãy xác nhận lại phần việc mỗi người phụ trách với bạn bè. Cùng kiểm tra xem liệu có kịp xong trước ngày hẹn không. |
| (새 문장) school-role friend.caution | (ko 초안) 친구의 말이 다르게 들리면 뜻을 다시 물어봐요. 화가 났다면 잠깐 쉰 뒤에 이야기해요. | Nếu nghe lời bạn bè có vẻ khác với ý bạn nghĩ, hãy hỏi lại cho rõ. Nếu đang bực bội, hãy nghỉ một chút rồi mới nói chuyện tiếp. |
| (새 문장) school-role senior.good | (ko 초안) 선배에게 먼저 해 본 방법을 물어봐요. 들은 내용은 잊지 않게 적어 두어요. | Hãy hỏi anh chị khóa trên về cách họ từng làm trước đây. Ghi chép lại những điều được chia sẻ để khỏi quên nhé. |
| (새 문장) school-role senior.mid | (ko 초안) 선배에게 부탁할 일이 있다면 내용을 짧게 정리해요. 답할 수 있는 시간을 물어봐요. | Nếu có việc cần nhờ anh chị khóa trên, hãy tóm gọn nội dung cho ngắn gọn. Hỏi xem khi nào họ thuận tiện trả lời nhé. |
| (새 문장) school-role senior.caution | (ko 초안) 선배의 조언이 내 상황에 맞는지 살펴봐요. 어려운 부분은 솔직하게 말해요. | Hãy xem lời khuyên của anh chị khóa trên có phù hợp với tình huống của bạn không. Chỗ nào thấy khó thì cứ chia sẻ thẳng thắn. |
| (새 문장) school-role junior.good | (ko 초안) 후배에게 알고 있는 방법을 알려 줘요. 잘 이해했는지 물어봐요. | Hãy chia sẻ cách làm mà bạn biết cho em khóa dưới. Hỏi lại xem em ấy đã hiểu rõ chưa nhé. |
| (새 문장) school-role junior.mid | (ko 초안) 후배와 함께 하는 일의 순서를 확인해요. 각자 할 일을 나누어 적어요. | Hãy kiểm tra lại trình tự công việc làm chung với em khóa dưới. Chia rõ và ghi lại phần việc của mỗi người. |
| (새 문장) school-role junior.caution | (ko 초안) 후배에게 말할 때는 쉬운 말로 설명해요. 다그치지 말고 대답을 기다려요. | Khi trao đổi với em khóa dưới, hãy giải thích bằng lời lẽ dễ hiểu. Đừng thúc giục mà hãy kiên nhẫn chờ em ấy trả lời. |

## 4. 시안 ③ 한 사람과의 궁합 (판정 설명, 리포트, 관계별, 오행 비교)

| 키 또는 위치 | ko 원문 | vi 초안 |
|---|---|---|
| relation-axes zodiac.samhap[0] | {A}와/과 {B}은/는 삼합(三合)으로 묶인 띠예요. 셋이 모여 하나의 큰 기운을 이루는, 최고의 조합 중 하나죠. | {A} và {B} có con giáp thuộc nhóm Tam Hợp. Khi kết hợp trong bộ ba con giáp cùng nhóm, hai người dễ tạo nên nguồn năng lượng hòa hợp và là một trong những cặp rất ăn ý. |
| relation-axes zodiac.yukhap[0] | {A}와/과 {B}은/는 육합(六合)의 띠예요. 둘이 서로를 끌어당기는, 궁합이 좋은 짝이죠. | {A} và {B} có con giáp thuộc Lục Hợp. Hai người dễ bị thu hút bởi nhau và có độ hợp khá tốt. |
| relation-axes zodiac.chung[0] | {A}와/과 {B}은/는 충(沖)의 띠예요. 정반대라 부딪히기도 하지만, 그만큼 서로를 자극하고 성장시키죠. | {A} và {B} có con giáp thuộc nhóm Xung. Vì tính cách trái ngược nên hai người có lúc dễ va chạm, nhưng nhờ vậy cũng khích lệ và giúp nhau trưởng thành hơn. |
| relation-axes zodiac.hyung[0] | {A}와/과 {B}은/는 형(刑)의 기운이 있어요. 가까울수록 예민해지기 쉬우니, 말의 온도를 조심하면 좋아요. | {A} và {B} mang năng lượng Hình trong con giáp. Càng thân thiết thì hai người càng dễ nhạy cảm, nên hãy chú ý giữ lời ăn tiếng nói nhẹ nhàng nhé. |
| relation-axes zodiac.hae[0] | {A}와/과 {B}은/는 해(害)의 띠예요. 오해가 생기기 쉬우니, 넘겨짚기보다 직접 물어보는 게 안전해요. | {A} và {B} có con giáp thuộc nhóm Hại. Hai người dễ nảy sinh hiểu lầm, nên thay vì tự suy đoán thì hỏi thẳng nhau sẽ yên tâm hơn. |
| relation-axes zodiac.none[0] | {A}와/과 {B}은/는 띠로는 특별한 합도 충도 없는 사이예요. 그래서 오히려 담백하게, 있는 그대로 만날 수 있죠. | Xét về con giáp, {A} và {B} không rơi vào thế hợp đặc biệt hay Xung. Nhờ vậy, hai người có thể gặp gỡ và trò chuyện một cách tự nhiên, thoải mái đúng với con người thật. |
| relation-axes element.aFeedsB[0] | {A}의 기운이 {B}을/를 살려주는 상생(相生)이에요. {A}이/가 내어주는 만큼 {B}이/가 자라나는, 따뜻한 흐름이죠. | Năng lượng của {A} tương sinh và nâng đỡ cho {B}. Đây là mối quan hệ ấm áp, khi sự hỗ trợ từ {A} giúp {B} phát triển tốt hơn. |
| relation-axes element.bFeedsA[0] | {B}의 기운이 {A}을/를 살려주는 상생이에요. {B}이/가 받쳐주는 만큼 {A}이/가 빛나는 흐름이죠. | Năng lượng của {B} tương sinh và nâng đỡ cho {A}. Nhờ có sự đồng hành của {B}, {A} có thể phát huy tốt điểm mạnh của mình. |
| relation-axes element.aControlsB[0] | 오행으로 {A}이/가 {B}을/를 다스리는 상극(相剋)이에요. {A}이/가 힘을 조금 빼주면 서로 편안해지는 사이죠. | Xét theo ngũ hành, {A} ở thế tương khắc và lấn át {B}. Nếu {A} nhẹ nhàng và nhường nhịn hơn một chút, cả hai sẽ cảm thấy thoải mái hơn. |
| relation-axes element.bControlsA[0] | 오행으로 {B}이/가 {A}을/를 다스리는 상극이에요. {B}이/가 조금 물러서면 서로 한결 부드러워지는 사이죠. | Xét theo ngũ hành, {B} ở thế tương khắc và lấn át {A}. Nếu {B} lùi lại một bước, mối quan hệ giữa hai người sẽ dịu dàng hơn nhiều. |
| relation-axes element.same[0] | {A}와/과 {B}은/는 같은 오행이에요. 비슷한 결이라 통하는 게 많지만, 그만큼 닮은 고집도 조심해야죠. | {A} và {B} cùng một hành trong ngũ hành. Hai người có nhiều nét tương đồng nên dễ hiểu nhau, nhưng cũng cần chú ý khi cả hai đều có chút bướng bỉnh giống nhau. |
| relation-axes element.neutral[0] | {A}와/과 {B}은/는 오행으로 특별히 밀거나 당기지 않는 중립의 결이에요. 그래서 두 사람의 노력이 관계를 만들어가죠. | Xét theo ngũ hành, {A} và {B} ở trạng thái trung hòa, không đẩy cũng không hút quá mạnh. Vì thế, chính sự vun đắp của hai người sẽ tạo nên sự gắn kết. |
| relation-axes saju.complement[0] | {A}와/과 {B}은/는 사주의 오행이 서로의 빈자리를 완벽하게 채워줘요. 한 사람에게 부족한 기운을 다른 사람이 딱 지니고 있는, 보기 드문 보완의 짝이에요. | Ngũ hành trong Bát Tự của {A} và {B} bù đắp rất trọn vẹn cho những phần còn thiếu của nhau. Phần năng lượng người này thiếu lại đúng là điểm người kia có, tạo nên một cặp bổ trợ hiếm thấy. |
| relation-axes saju.partialComplement[0] | {A}와/과 {B}은/는 사주의 한쪽 기운이 서로를 채워줘요. 완벽하진 않아도 서로에게 좋은 보탬이 되는 사이랍니다. | Một phần năng lượng trong Bát Tự của {A} và {B} giúp bổ sung cho nhau. Tuy không bù đắp hết mọi mặt nhưng hai người vẫn là chỗ dựa tốt cho nhau. |
| relation-axes saju.amplify[0] | {A}와/과 {B}은/는 사주의 강한 기운이 같아요. 함께 있으면 그 기운이 두 배로 증폭되는, 강렬한 조합이랍니다. | Phần năng lượng nổi trội trong Bát Tự của {A} và {B} giống nhau. Khi ở cạnh nhau, nguồn năng lượng này có thể tăng lên gấp đôi, tạo nên sự kết hợp rất mạnh mẽ. |
| relation-axes saju.neutral[0] | {A}와/과 {B}의 사주는 특별히 채우지도 겹치지도 않는 담담한 결이에요. 그래서 서로에게 부담 없이 편한 사이랍니다. | Bát Tự của {A} và {B} khá nhẹ nhàng, không quá trùng lặp cũng không phải bù đắp nhiều. Nhờ vậy, hai người dễ cảm thấy thoải mái, không bị áp lực khi ở bên nhau. |
| relation-axes star.same[0] | {A}와/과 {B}은/는 별자리 원소가 같아요. 세상을 비슷하게 바라보는, 말이 잘 통하는 사이랍니다. | {A} và {B} có cùng nhóm nguyên tố cung hoàng đạo. Hai người thường nhìn nhận cuộc sống khá giống nhau nên dễ nói chuyện hợp ý. |
| relation-axes star.synergy[0] | {A}와/과 {B}은/는 별자리 원소가 서로를 북돋아요. 불과 바람, 흙과 물처럼 함께일 때 더 빛나는 상성이랍니다. | Nguyên tố cung hoàng đạo của {A} và {B} hỗ trợ và tiếp thêm năng lượng cho nhau. Giống như Lửa với Khí hay Đất với Nước, hai người khi đi cùng nhau dễ phát huy nét cuốn hút hơn. |
| relation-axes star.tension[0] | {A}와/과 {B}은/는 별자리 원소가 대립하는 결이에요. 불과 물, 흙과 바람처럼 부딪히기 쉽지만, 그만큼 서로를 자극하죠. | Nguyên tố cung hoàng đạo của {A} và {B} có phần đối lập nhau. Giống như Lửa với Nước hay Đất với Khí, hai người dễ va chạm nhưng cũng nhờ đó mà mang lại nhiều góc nhìn mới cho nhau. |
| relation-axes star.neutral[0] | {A}와/과 {B}은/는 별자리 원소가 특별히 밀거나 당기지 않아요. 그래서 담백하게, 부담 없이 어울리는 사이죠. | Nguyên tố cung hoàng đạo của {A} và {B} không xung khắc cũng không hút nhau quá mạnh. Nhờ vậy, hai người có thể gắn bó một cách nhẹ nhàng và ít áp lực. |
| relation-axes tarot.upright[0] | {A}와/과 {B}의 관계 카드가 정방향으로 나왔어요. 지금 두 사람의 흐름이 순조롭고 건강하다는 좋은 신호예요. | Lá bài về mối quan hệ của {A} và {B} hiện ra theo chiều xuôi. Đây là tín hiệu tích cực cho thấy sự kết nối hiện tại của hai người đang thuận lợi và lành mạnh. |
| relation-axes tarot.reversed[0] | {A}와/과 {B}의 관계 카드가 역방향으로 나왔어요. 잠시 흐름을 점검하고 서로의 마음을 살펴보라는 신호예요. | Lá bài về mối quan hệ của {A} và {B} hiện ra theo chiều ngược. Đây là lời nhắc hai người nên chậm lại một chút để nhìn nhận tình hình và quan tâm hơn đến cảm xúc của nhau. |
| report summary.good[0] | 오행을 기준으로 보면 서로 돕는 관계예요. {A}와/과 {B}은/는 한 사람이 앞장서면 다른 사람이 도와줘요. 억지로 맞추지 않아도 함께하기가 수월해요. 오늘은 이를 믿고 하루를 함께 시작해 보세요. | Xét theo ngũ hành, hai người có mối quan hệ hỗ trợ lẫn nhau. Giữa {A} và {B}, khi một người đi trước thì người kia sẽ tiếp sức. Không cần gượng ép thay đổi, cả hai vẫn dễ phối hợp cùng nhau. Hôm nay hãy tin vào sự ăn ý đó và bắt đầu ngày mới cùng nhau nhé. |
| report summary.mid[0] | {A}와/과 {B}은/는 서로 성향이 달라요. 잘 맞을 때도 있고 맞지 않을 때도 있어요. 오늘은 서로 다르다고 해서 잘못됐다고 생각하지 마세요. 한 사람의 방식만 옳다고 정하지 마세요. 두 사람 모두 받아들일 수 있는 방식을 찾아보세요. | {A} và {B} có tính cách khác nhau. Có lúc hai người rất hợp ý nhưng cũng có lúc chưa đồng điệu. Hôm nay đừng nghĩ rằng khác biệt là sai, cũng đừng mặc định chỉ có cách của một người mới đúng. Hãy cùng tìm một cách mà cả hai đều thấy thoải mái chấp nhận. |
| report summary.caution[0] | {A}와/과 {B}은/는 오늘 서로 부담을 느끼기 쉬워요. 같은 말도 공격적으로 들릴 수 있어요. 평소보다 잠시 기다린 뒤에 반응해 보세요. 오늘 의견이 맞지 않는다고 관계가 나빠진 것은 아니에요. 그렇게 생각하면 마음이 더 편안해질 수 있어요. | Hôm nay {A} và {B} dễ cảm thấy áp lực khi ở cạnh nhau. Ngay cả một câu nói bình thường cũng có thể nghe thành nặng lời. Hãy thử chờ thêm một chút so với thường ngày rồi mới phản hồi. Hôm nay bất đồng ý kiến không có nghĩa là mối quan hệ xấu đi; nghĩ như vậy lòng bạn sẽ nhẹ nhàng hơn. |
| report strengths.good[0] | 오늘은 {A}이/가 일을 추진하는 힘이 잘 드러나요. {B}이/가 상대를 이해하고 받아들이는 태도와 잘 맞아요. 한 사람이 앞장서면 다른 사람이 도와줘요. 혼자서는 엄두가 나지 않는 일도 함께하면 수월해져요. 오늘은 각자 잘하는 일을 숨기지 말고 충분히 해 보세요. | Hôm nay, khả năng thúc đẩy công việc của {A} thể hiện khá rõ. Điều này rất hợp với thái độ thấu hiểu và đón nhận của {B}. Một người dẫn dắt, người kia hỗ trợ, nên cả những việc khó làm một mình cũng trở nên nhẹ nhàng hơn khi làm chung. Hôm nay hai người hãy mạnh dạn phát huy hết thế mạnh của riêng mình nhé. |
| report strengths.mid[0] | {A}와/과 {B}은/는 서로 잘하는 일이 달라요. 그 차이가 관계에 도움이 될 수 있어요. {A}이/가 전체를 보면 {B}이/가 세부 내용을 자세히 살펴봐요. 오늘은 상대의 방식을 내 방식과 비교하지 마세요. 내가 잘하지 못하는 일을 상대가 잘한다고 생각해 보세요. 그러면 서로를 더 믿을 수 있어요. | {A} và {B} có thế mạnh khác nhau, và chính sự khác biệt đó có thể giúp ích cho mối quan hệ. Khi {A} nhìn bao quát tổng thể, {B} lại để ý kỹ từng chi tiết nhỏ. Hôm nay đừng so sánh cách làm của đối phương với cách của bạn. Hãy nghĩ rằng đối phương đang làm tốt phần mà mình chưa giỏi, nhờ vậy hai người sẽ tin tưởng nhau hơn. |
| report strengths.caution[0] | 오늘은 두 사람이 잘하는 일 때문에 다투기 쉬워요. {A}이/가 뜻을 굽히지 않으면 {B}이/가 맞설 수 있어요. 그럴 때는 한 사람이 잠시 양보해 보세요. 누가 더 잘하는지 겨루지 말고 서로의 장점을 함께 살려 보세요. 그러면 오늘의 긴장도 도움이 될 수 있어요. | Hôm nay hai người dễ tranh luận chính vì những phần việc mà cả hai đều giỏi. Nếu {A} giữ cứng ý kiến thì {B} cũng có thể phản ứng lại. Lúc đó, một người hãy thử nhường một bước nhé. Đừng so xem ai giỏi hơn mà hãy kết hợp ưu điểm của nhau, như vậy sự căng thẳng hôm nay cũng có thể chuyển thành kết quả tốt. |
| report frictions.good[0] | 잘 맞는 관계에서도 의견이 다를 때가 있어요. {A}와/과 {B}은/는 평소 잘 통해서 작은 차이에도 서운할 수 있어요. 오늘은 기대가 크면 실망도 클 수 있다는 점을 기억해 두세요. 작은 오해는 그날 안에 풀어 보세요. | Ngay cả những người rất hợp nhau cũng có lúc bất đồng ý kiến. Vì bình thường {A} và {B} rất ăn ý nên đôi khi chỉ một khác biệt nhỏ cũng dễ gây chạnh lòng. Hôm nay hãy nhớ rằng kỳ vọng càng cao thì thất vọng cũng dễ lớn theo. Nếu có hiểu lầm nhỏ, hãy giải tỏa ngay trong ngày nhé. |
| report frictions.mid[0] | {A}와/과 {B}은/는 서로 성향이 달라요. 오늘은 같은 말을 다르게 받아들이기 쉬워요. 한 사람은 가볍게 한 말을 다른 사람은 심각하게 여길 수 있어요. 말의 뜻을 넘겨짚지 말고 한 번 더 물어 확인해 보세요. | {A} và {B} có tính cách khác nhau. Hôm nay cùng một câu nói nhưng hai người dễ hiểu theo hướng khác nhau. Lời người này nói nhẹ nhàng nhưng người kia có thể coi là nghiêm trọng. Đừng tự suy đoán ý nhau mà hãy hỏi lại một lần cho rõ ràng nhé. |
| report frictions.caution[0] | 오늘 {A}와/과 {B}은/는 서로 부담을 느끼기 쉬워요. 평소 웃어넘길 말도 공격적으로 들릴 수 있어요. 특히 지치고 예민해지는 저녁 무렵을 조심해 보세요. 그 시간에는 중요한 대화를 미뤄 보세요. 감정이 차분해진 뒤에 이야기해 보세요. | Hôm nay {A} và {B} dễ cảm thấy nặng nề với nhau. Những câu nói thường ngày có thể cười xòa lại dễ bị nghe thành trách móc. Đặc biệt hãy chú ý vào khoảng buổi tối khi cả hai dễ mệt mỏi và nhạy cảm. Lúc đó nên tạm hoãn các cuộc nói chuyện quan trọng, đợi khi cảm xúc lắng dịu rồi hãy trao đổi nhé. |
| report advice.good[0] | 잘 맞는 오늘, {A}와/과 {B}은/는 함께 새로운 것 하나를 시도해 보세요. 가보지 않은 길을 걷거나 미뤄둔 이야기를 꺼내도 좋아요. 서로 잘 맞는 날에는 작은 도전도 즐거운 추억이 돼요. 오늘의 다정함을 말로 표현하는 것도 잊지 마세요. | Trong một ngày hợp ý như hôm nay, {A} và {B} hãy cùng thử một điều gì đó mới mẻ nhé. Đi dạo một con đường chưa từng đi hoặc trò chuyện về điều cả hai vẫn để ngỏ đều rất hay. Vào ngày hòa hợp, ngay cả trải nghiệm nhỏ cũng dễ thành kỷ niệm vui. Đừng quên bày tỏ sự ấm áp hôm nay bằng lời nói nữa nhé. |
| report advice.mid[0] | 오늘은 {A}이/가 먼저 질문 하나를 해 보세요. 요즘 어떻게 지내는지 가볍게 물으면 {B}의 속마음을 알기 쉬워요. 무난한 관계에서도 작은 관심을 보이면 더 가까워질 수 있어요. 큰 행사를 준비하지 않아도 괜찮아요. | Hôm nay {A} hãy chủ động hỏi trước một câu nhé. Chỉ cần hỏi nhẹ nhàng xem dạo này cuộc sống thế nào, bạn sẽ dễ hiểu lòng {B} hơn. Ngay cả khi mối quan hệ đang êm đềm, một sự quan tâm nhỏ cũng giúp hai người gần gũi hơn mà không cần chuẩn bị gì cầu kỳ. |
| report advice.caution[0] | 오늘은 말을 줄이고 상대의 말을 잘 들어 보세요. {A}와/과 {B}은/는 예민할 때일수록 끝까지 들어 보세요. 하고 싶은 말을 먼저 하는 것보다 도움이 돼요. 오늘 한마디를 참으면 내일까지 서운해할 일을 줄일 수 있어요. | Hôm nay hãy nói ít lại một chút và lắng nghe đối phương kỹ hơn. Càng vào lúc nhạy cảm, {A} và {B} càng nên nghe nhau nói hết câu. Điều này sẽ hữu ích hơn việc vội nói ra suy nghĩ của mình trước. Nhịn một câu nói lúc nóng vội hôm nay có thể giúp tránh được nỗi buồn kéo sang ngày mai. |
| report lens.bond.good[0] | 친구 관계로 보면 {A}와/과 {B}은/는 오래 함께하고 싶은 사람이에요. 앞에서 설명한 좋은 점이 우정에서는 신뢰와 편안함으로 나타나요. 자주 만나면 서로 더 가까워질 거예요. | Xét trong mối quan hệ bạn bè, {A} và {B} là những người có thể gắn bó lâu dài. Những điểm tốt vừa nêu khi đặt vào tình bạn sẽ thể hiện thành sự tin tưởng và thoải mái. Nếu gặp gỡ thường xuyên, hai người sẽ càng thân thiết hơn. |
| report lens.bond.mid[0] | 친구 관계에서 {A}와/과 {B}은/는 자주 만날 시간을 정해 보세요. 짧게라도 꾸준히 만나면 더 편안해질 수 있어요. | Trong mối quan hệ bạn bè, {A} và {B} hãy thử hẹn lịch gặp nhau thường xuyên hơn. Dù chỉ gặp ngắn nhưng đều đặn, hai người có thể thấy thoải mái với nhau hơn. |
| report lens.bond.caution[0] | 친구 관계에서는 오늘 말투를 조금 더 살펴보세요. 친해도 상대가 불쾌해할 농담은 피하는 게 좋아요. {A}와/과 {B}은/는 편한 만큼 더 다정하게 말해 보세요. | Trong mối quan hệ bạn bè, hôm nay bạn hãy chú ý hơn đến giọng điệu khi nói chuyện. Dù thân thiết, vẫn nên tránh những câu đùa dễ làm đối phương phật lòng. Vì đã quen thuộc với nhau, {A} và {B} càng nên nói lời nhẹ nhàng hơn nhé. |
| report lens.date.good[0] | 소개팅 관계로 보면 {A}와/과 {B}은/는 설렘이 오래 이어질 수 있어요. 앞에서 설명한 좋은 점이 연애에서는 편안한 호감으로 나타나요. 서두르지 말고 이 감정을 천천히 즐겨 보세요. | Trong chuyện tìm hiểu, {A} và {B} có thể giữ được cảm giác rung động khá lâu. Những điểm tốt vừa nêu khi vào chuyện tình cảm sẽ thành thiện cảm tự nhiên và dễ chịu. Hai bạn đừng vội vàng, hãy tận hưởng cảm xúc này một cách chậm rãi nhé. |
| report lens.date.mid[0] | 소개팅에서는 {A}와/과 {B} 모두 서로를 더 알아가 보세요. 첫인상만으로 성급하게 판단하지 마세요. 대화를 나누며 몰랐던 매력을 발견할 수 있어요. | Khi đang tìm hiểu nhau, {A} và {B} hãy dành thời gian hiểu nhau thêm nhé. Đừng vội đánh giá chỉ qua ấn tượng đầu tiên. Qua những cuộc trò chuyện, hai người có thể nhận ra nhiều nét thu hút bất ngờ của nhau. |
| report lens.date.caution[0] | 소개팅에서는 오늘 서두르지 않고 서로를 알아가 보세요. 불편함의 원인을 이번 결과만으로 알 수는 없어요. {A}와/과 {B}은/는 판단하기 전에 한 번 더 대화해 보세요. | Trong mối quan hệ đang tìm hiểu, hôm nay hai người đừng vội vàng mà hãy từ từ khám phá nhau. Chỉ dựa vào kết quả lần này thì chưa thể biết hết lý do của cảm giác chưa thoải mái. Trước khi kết luận, {A} và {B} hãy trò chuyện thêm một lần nữa nhé. |
| report lens.work.good[0] | 회사의 렌즈로 다시 보면, {A}와/과 {B}은/는 손발이 잘 맞는 협업 짝이에요. 위의 좋은 흐름은 일에선 매끄러운 호흡으로 드러나니, 역할을 나눠 함께 큰 판을 그려봐도 좋겠어요. | Xét trong môi trường công việc, {A} và {B} là hai cộng sự phối hợp khá ăn ý. Nhịp điệu thuận lợi nói trên sẽ giúp hai người làm việc cùng nhau trôi chảy, nên hai bạn có thể chia vai rõ ràng và cùng đảm nhận những kế hoạch lớn hơn. |
| report lens.work.mid[0] | 회사의 관점에서 보면, {A}와/과 {B}은/는 역할만 또렷하면 잘 굴러가는 사이예요. 위의 담백한 흐름은 일에선 안정감이 되니, 기대치를 미리 맞춰두면 협업이 한결 수월해질 거예요. | Xét ở góc độ công việc, {A} và {B} chỉ cần phân chia vai trò rõ ràng là mọi việc sẽ vận hành tốt. Sự nhẹ nhàng nói trên mang lại tính ổn định khi làm việc, nên nếu thống nhất trước mong muốn của mỗi bên thì việc phối hợp sẽ thuận lợi hơn nhiều. |
| report lens.work.caution[0] | 회사의 렌즈로 보면, 오늘 두 사람은 감정과 업무를 분리하는 편이 좋아요. 위의 긴장이 일로 번지지 않도록, {A}와/과 {B}은/는 소통을 기록으로 남기고 적당한 거리를 지켜 보세요. | Xét trong môi trường công việc, hôm nay hai người nên tách bạch cảm xúc cá nhân với công việc. Để sự căng thẳng không ảnh hưởng đến tiến độ chung, {A} và {B} hãy lưu lại các trao đổi bằng văn bản và giữ khoảng cách hợp lý nhé. |
| (새 문장) ohaeng fill-gap | (ko 초안) {A}님 사주에 없는 {elements} 기운이 {B}님 사주에는 있어요. | Năng lượng {elements} còn thiếu trong Bát Tự của {A} lại có trong Bát Tự của {B}. |
| (새 문장) ohaeng both-lack | (ko 초안) {A}님과 {B}님 사주에는 모두 {elements} 기운이 없어요. 다른 기운을 함께 살펴봐요. | Bát Tự của cả {A} và {B} đều không có năng lượng {elements}. Hãy cùng xem thêm các nguồn năng lượng khác nhé. |
| (새 문장) ohaeng shared | (ko 초안) {A}님과 {B}님 사주에는 모두 {elements} 기운이 있어요. 서로 익숙한 부분이 있을 수 있어요. | Bát Tự của cả {A} và {B} đều có năng lượng {elements}. Hai người có thể tìm thấy nhiều nét quen thuộc ở nhau. |

## 5. 시안 ④ 모임 궁합

| 키 또는 위치 | ko 원문 | vi 초안 |
|---|---|---|
| chemistry c_bestMatch_pos_01 (bestMatch\|positive\|party) | {A}님과 {B}님이 이번 모임의 궁합 1등이에요. 마주 앉아 이야기를 나눠 보세요. | {A} và {B} là cặp có độ hợp cao nhất trong buổi tụ họp lần này. Hai người hãy thử ngồi đối diện nhau trò chuyện nhé. |
| chemistry c_bestMatch_pos_05 (bestMatch\|positive\|meetup) | {A}와/과 {B}은/는 편하게 이야기를 나눠 보세요. 나누고 싶은 이야기를 솔직하게 말해 보세요. | {A} và {B} hãy trò chuyện thật thoải mái với nhau nhé. Cứ chia sẻ chân thành những điều bạn muốn nói. |
| chemistry c_seating_pos_01 (seating\|positive\|party) | {A}님과 {B}님은 마주 앉아 보세요. 서로 이야기하고 싶은 주제를 골라 보세요. | {A} và {B} hãy thử ngồi đối diện nhau nhé. Cùng chọn một chủ đề mà cả hai muốn trò chuyện. |
| chemistry c_seating_pos_04 (seating\|positive\|meetup) | {A}님과 {B}님은 가운데 자리에 앉아 보세요. 양옆 사람에게도 먼저 인사해 보세요. | {A} và {B} hãy thử ngồi ở vị trí giữa nhé. Chủ động chào hỏi cả những người ngồi hai bên nữa. |
| chemistry c_whoPays_pos_01 (whoPays\|positive\|party) | {A}님과 {B}님은 비용을 어떻게 나눌지 함께 정해 보세요. | {A} và {B} hãy cùng thống nhất cách chia chi phí cho buổi gặp nhé. |
| chemistry c_whoPays_pos_04 (whoPays\|positive\|meetup) | {A}님을 계산 담당으로 뽑았어요. {B}님은 계산할 금액을 함께 확인해 주세요. | {A} được chọn phụ trách thanh toán. {B} hãy cùng kiểm tra lại số tiền cần thanh toán nhé. |
| chemistry c_mvp_pos_01 (mvp\|positive\|party) | 궁합 점수의 합이 가장 높은 {A}님이 MVP예요. 함께 이야기할 주제를 골라 보세요. | {A} là MVP vì có tổng điểm độ hợp cao nhất. Bạn hãy chọn một chủ đề để mọi người cùng trò chuyện nhé. |
| chemistry c_mvp_pos_04 (mvp\|positive\|meetup) | 궁합 점수의 합이 가장 높은 {A}님이 MVP예요. 모두에게 함께 이야기하자고 제안해 보세요. | {A} là MVP vì có tổng điểm độ hợp cao nhất. Bạn hãy gợi ý mọi người cùng nhau trò chuyện nhé. |
| chemistry c_game_pos_01 (game\|positive\|party) | {A}님이 첫 게임을 시작해 보세요. 모두가 아는 간단한 게임을 골라 보세요. | {A} hãy mở màn trò chơi đầu tiên nhé. Chọn một trò chơi đơn giản mà ai cũng biết. |
| chemistry c_game_pos_04 (game\|positive\|meetup) | {A}님을 게임 시작 담당으로 뽑았어요. 모두에게 어떤 게임을 할지 물어보세요. | {A} được chọn làm người mở màn trò chơi. Hãy hỏi mọi người xem muốn chơi trò gì nhé. |
| chemistry c_leader_pos_01 (leader\|positive\|party) | {A}님이 모임 진행을 맡아 보세요. 다음 장소는 모두의 의견을 듣고 정해 주세요. | {A} hãy thử phụ trách dẫn dắt buổi tụ họp nhé. Lắng nghe ý kiến của mọi người rồi chọn địa điểm tiếp theo. |
| chemistry c_leader_pos_02 (leader\|positive\|meetup) | {A}님이 모임 진행을 맡아 보세요. 이동할 때는 모두에게 모일 장소를 알려 주세요. | {A} hãy thử phụ trách dẫn dắt buổi tụ họp nhé. Khi di chuyển, nhớ báo địa điểm tập trung cho mọi người biết. |
| chemistry c_villain_spicy_01 (villain\|spicy\|party) | {A}님은 장난스러운 악역인 빌런을 맡아 보세요. {B}님과 우스운 악당 인사를 만들어 보세요. 원하지 않으면 건너뛰어도 괜찮아요. | {A} hãy thử đóng vai nhân vật phản diện vui nhộn cho không khí thêm sôi nổi nhé. Cùng {B} nghĩ ra một kiểu chào hài hước của phe phản diện. Nếu không muốn, bạn cứ bỏ qua cũng không sao. |
| chemistry c_moodMaker_pos_01 (moodMaker\|positive\|party) | {A}님이 모임을 즐겁게 할 역할을 맡아 보세요. 함께 이야기할 주제를 하나 골라 보세요. | {A} hãy thử đảm nhận vai trò khuấy động không khí cho buổi gặp nhé. Chọn một chủ đề để cả nhóm cùng trò chuyện. |
| chemistry c_moodMaker_pos_04 (moodMaker\|positive\|meetup) | {A}님은 다른 사람에게 먼저 말을 걸어 보세요. | {A} hãy thử chủ động bắt chuyện với người khác trước nhé. |
| chemistry c_breaker_pos_01 (breaker\|positive\|party) | {A}님이 쉬는 시간 담당을 맡아 보세요. 모두에게 잠깐 쉴지 물어보세요. | {A} hãy phụ trách nhắc giờ nghỉ nhé. Hỏi mọi người xem có muốn nghỉ giải lao một lát không. |
| chemistry c_breaker_pos_04 (breaker\|positive\|meetup) | {A}님이 쉬는 시간 담당을 맡아 보세요. 물이나 음료가 필요한지 물어보세요. | {A} hãy phụ trách nhắc giờ nghỉ nhé. Hỏi xem mọi người có cần thêm nước hay đồ uống không. |
| chemistry c_missionPair_pos_01 (missionPair\|positive\|party) | {A}님과 {B}님은 서로의 첫인상에서 좋았던 점을 말해 보세요. 한 가지씩만 말해도 좋아요. | {A} và {B} hãy nói về một điểm tốt trong ấn tượng đầu tiên về nhau nhé. Mỗi người chỉ cần kể một điều thôi cũng rất vui rồi. |
| chemistry c_missionPair_pos_03 (missionPair\|positive\|meetup) | {A}님이 {B}님에게 궁금한 것을 하나 물어보세요. {B}님은 답하고 싶지 않으면 건너뛰어도 괜찮아요. | {A} hãy hỏi {B} một điều mà bạn tò mò nhé. Nếu không muốn trả lời, {B} cứ bỏ qua cũng không sao. |
| chemistry c_missionPair_spicy_01 (missionPair\|spicy\|party) | {A}님이 {B}님에게 재미있는 건배 인사를 제안해 보세요. {B}님도 원하면 각자 자기 음료로 건배해 보세요. | {A} hãy gợi ý cho {B} một câu chúc nâng ly thật vui nhé. Nếu {B} cũng thích, cả hai hãy cùng cụng ly bằng đồ uống của mình. |
| chemistry c_missionRole_pos_01 (missionRole\|positive\|party) | {A}님이 단체사진 촬영을 맡아 보세요. 사진에 나오고 싶은 사람들과 함께 찍어 보세요. | {A} hãy thử phụ trách chụp ảnh tập thể nhé. Chụp cùng những ai muốn góp mặt trong bức hình. |
| chemistry c_missionRole_pos_02 (missionRole\|positive\|meetup) | {A}님이 모임 시간을 확인하는 역할을 맡아 보세요. 이야기가 길어지면 다른 주제로 바꿀지 물어보세요. | {A} hãy phụ trách theo dõi thời gian của buổi gặp nhé. Nếu câu chuyện kéo dài, hãy hỏi xem mọi người có muốn đổi sang chủ đề khác không. |
| chemistry c_missionRole_spicy_01 (missionRole\|spicy\|party) | {A}님이 다음에 먹을 음식을 하나 제안해 보세요. 모두 괜찮다고 하면 그 음식으로 정해 보세요. | {A} hãy thử gợi ý một món ăn cho bữa tiếp theo nhé. Nếu mọi người đều thấy ổn thì chốt món đó luôn. |

## 6. 오늘의 타로 카드 풀이 본문 (22장, 정방향과 거꾸로)

| 키 또는 위치 | ko 원문 | vi 초안 |
|---|---|---|
| _v2/tarot tarot.chariot.up.core | 오늘 끝낼 목표 하나를 정하고 실행해 봐요. 정한 부분을 끝낸 뒤 다음 일을 추가할지 결정해요. | Hãy chọn một mục tiêu để hoàn thành trong hôm nay rồi bắt tay vào làm. Xong phần đã định rồi mới quyết định có thêm việc tiếp theo hay không. |
| _v2/tarot tarot.chariot.rev.core | 오늘은 속도를 높이기보다 빠뜨린 순서부터 보완해요. | Hôm nay thay vì làm nhanh hơn, bạn hãy kiểm tra và bổ sung những bước còn thiếu trước. |
| _v2/tarot tarot.death.up.core | 지금 필요하지 않은 일을 정리해 보라는 카드예요. 오늘은 하나만 골라 줄였을 때 달라질 일정을 확인해요. | Lá bài này nhắc bạn hãy dọn bớt những việc hiện chưa cần thiết. Hôm nay thử chọn giảm một việc và xem lịch trình của bạn nhẹ nhàng hơn thế nào nhé. |
| _v2/tarot tarot.death.rev.core | 불편한 줄 알면서 바꾸지 못한 습관을 살펴봐요. 오늘 바꿀 수 있는 가장 작은 부분부터 정해요. | Hãy nhìn lại một thói quen bạn biết là bất tiện nhưng vẫn chưa sửa được. Chọn ra phần nhỏ nhất có thể thay đổi ngay hôm nay nhé. |
| _v2/tarot tarot.devil.up.core | 편해서 반복한 행동이 부담이 되었는지 돌아봐요. 오늘 시간이나 돈을 많이 쓴 행동 하나를 적어 봐요. 언제 반복하는지 살피고 줄일 수 있는 때를 정해요. 바로 그만두기 어렵다면 우선 지킬 수 있는 제한부터 정해요. | Hãy nhìn lại xem có thói quen nào bạn làm mãi vì thấy tiện nhưng nay lại thành gánh nặng không. Viết ra một hành động khiến bạn tốn nhiều thời gian hoặc tiền bạc hôm nay. Để ý xem bạn hay lặp lại vào lúc nào rồi chọn thời điểm để giảm bớt. Nếu khó bỏ ngay, hãy đặt ra một giới hạn vừa sức trước nhé. |
| _v2/tarot tarot.devil.rev.core | 부담되는 습관을 바꿀 방법부터 정해 봐요. 무엇을 줄일지 정했다면 바로 실천할 수 있는 제한을 적어요. 혼자 지키기 어렵다면 도움을 요청할 사람을 찾아봐요. 해 본 뒤 어려웠던 때를 살피고 제한을 조정해요. | Hãy bắt đầu bằng cách chọn phương án thay đổi thói quen gây áp lực. Khi đã biết cần giảm điều gì, hãy ghi ra một giới hạn có thể làm theo ngay. Nếu tự giữ một mình hơi khó, bạn có thể tìm người hỗ trợ nhắc nhở. Sau khi thử, xem lại lúc nào thấy khó khăn rồi điều chỉnh giới hạn cho phù hợp. |
| _v2/tarot tarot.emperor.up.core | 결정할 때 꼭 지킬 조건을 먼저 적어봐요. | Hãy viết ra trước những điều kiện nhất định phải giữ khi đưa ra quyết định. |
| _v2/tarot tarot.emperor.rev.core | 상황이 달라졌다면 예전 방식을 그대로 쓸지 살펴봐요. | Nếu tình hình đã thay đổi, bạn hãy cân nhắc xem có nên tiếp tục dùng cách làm cũ nữa hay không. |
| _v2/tarot tarot.empress.up.core | 나와 주변을 돌보는 시간을 마련해 보라는 카드예요. 해야 할 일을 조금 줄여서라도 편히 쉴 시간을 정해요. | Lá bài này khuyên bạn dành thời gian chăm sóc bản thân và những người xung quanh. Dù cần giảm bớt một chút công việc, bạn cũng hãy ấn định khoảng thời gian nghỉ ngơi thật thoải mái nhé. |
| _v2/tarot tarot.empress.rev.core | 남을 챙기느라 내 일을 미루고 있는지 돌아봐요. 오늘 꼭 해야 할 내 일과 쉬는 시간을 먼저 확인해요. | Hãy nhìn lại xem bạn có đang mải lo cho người khác mà trì hoãn việc của mình không. Kiểm tra trước những việc bạn cần làm cho bản thân và giờ nghỉ hôm nay nhé. |
| _v2/tarot tarot.fool.up.core | 새로 해보고 싶은 일은 부담이 적은 것부터 시작해봐요. | Với điều mới mẻ bạn muốn thử, hãy bắt đầu từ phần nhẹ nhàng, ít áp lực nhất trước. |
| _v2/tarot tarot.fool.rev.core | 시작하기 전에 필요한 정보와 준비물이 있는지 살펴봐요. | Trước khi bắt đầu, hãy kiểm tra xem bạn đã có đủ thông tin và đồ dùng cần chuẩn bị chưa. |
| _v2/tarot tarot.hanged_man.up.core | 계속 시도해도 어렵다면 방법을 바꿔 생각해 봐요. 다른 사람이라면 어떻게 할지 의견을 들어 봐요. | Nếu đã thử nhiều lần mà vẫn thấy khó, hãy đổi sang một hướng suy nghĩ khác. Thử hỏi ý kiến xem nếu là người khác thì họ sẽ làm thế nào. |
| _v2/tarot tarot.hanged_man.rev.core | 이미 쓴 시간이 아까워 계속하는 일이 있는지 봐요. 오늘 당장 더 맡기 전에 어디까지 할지 범위를 정해요. | Hãy xem bạn có đang tiếp tục làm một việc chỉ vì tiếc công sức đã bỏ ra hay không. Trước khi nhận thêm việc hôm nay, hãy vạch rõ giới hạn xem mình sẽ làm đến đâu. |
| _v2/tarot tarot.hermit.up.core | 혼자 생각할 시간을 정해 고민하는 내용을 적어봐요. | Hãy dành một khoảng thời gian ở một mình và viết ra những điều bạn đang băn khoăn. |
| _v2/tarot tarot.hermit.rev.core | 혼자 결정하기 어려운 일은 믿는 사람과 상의해봐요. | Những chuyện khó tự quyết định một mình, bạn hãy bàn bạc với người mình tin tưởng nhé. |
| _v2/tarot tarot.hierophant.up.core | 낯선 일에는 이미 알려진 방법을 참고해 봐요. 시작하기 전에 안내문에서 필요한 절차를 차례로 읽어요. 이해가 안 되는 부분은 경험이 있는 사람에게 물어봐요. 오늘 할 수 있는 순서부터 따라가며 빠진 준비를 확인해요. | Với việc còn lạ lẫm, bạn hãy tham khảo những cách làm đã có sẵn. Trước khi bắt đầu, đọc lần lượt hướng dẫn về các bước cần thiết. Chỗ nào chưa hiểu thì hỏi người có kinh nghiệm. Cứ làm theo từng bước trong khả năng hôm nay và kiểm tra xem có thiếu khâu chuẩn bị nào không. |
| _v2/tarot tarot.hierophant.rev.core | 익숙한 방식이 지금도 필요한지 다시 살펴봐요. 예전 방법 때문에 일이 불편하다면 어느 부분인지 적어요. 꼭 지킬 규칙과 바꿔도 되는 방법을 먼저 구분해요. 오늘 바꿀 수 있는 한 가지를 정하고 관계된 사람과 상의해요. | Hãy xem lại cách làm quen thuộc trước đây liệu bây giờ còn phù hợp không. Nếu cách cũ khiến công việc bất tiện, hãy ghi rõ bất tiện ở chỗ nào. Phân biệt trước quy tắc bắt buộc phải giữ và cách làm có thể đổi. Chọn một điểm có thể thay đổi hôm nay rồi bàn với người liên quan. |
| _v2/tarot tarot.high_priestess.up.core | 결정하기 전에 조용히 내가 원하는 것을 적어봐요. | Trước khi quyết định, bạn hãy ngồi yên tĩnh và viết ra điều bản thân thật sự mong muốn. |
| _v2/tarot tarot.high_priestess.rev.core | 확인한 사실과 내 짐작을 구분해서 적어봐요. | Hãy viết tách bạch giữa những sự việc đã xác nhận và những điều bạn mới chỉ suy đoán. |
| _v2/tarot tarot.judgement.up.core | 지난 경험을 바탕으로 다음 선택을 정해 봐요. 반복할 행동과 이번에 바꿀 행동을 하나씩 골라요. | Hãy dựa vào kinh nghiệm trước đây để chọn bước đi tiếp theo. Chọn ra một việc nên duy trì và một việc cần thay đổi trong lần này. |
| _v2/tarot tarot.judgement.rev.core | 지난 선택을 탓하느라 지금 할 일을 놓치는지 봐요. 바꿀 수 없는 일은 다음에 다르게 할 행동으로 정리해요. | Hãy xem bạn có đang mải tự trách lựa chọn cũ mà bỏ lỡ việc cần làm lúc này không. Những chuyện không thể thay đổi nữa thì gói gọn lại thành kinh nghiệm để lần sau làm khác đi. |
| _v2/tarot tarot.justice.up.core | 결정하기 전에 사실과 기준을 함께 확인해 봐요. 내 입장뿐 아니라 상대가 설명한 내용도 다시 읽어요. 서로 합의한 조건과 아직 정하지 않은 것을 구분해요. 새로 약속할 일은 각자 맡을 내용까지 분명히 정해요. | Trước khi quyết định, hãy xem lại cả sự việc thực tế và tiêu chí đánh giá. Đọc lại không chỉ góc nhìn của bạn mà cả phần đối phương đã giải thích. Tách rõ điều kiện hai bên đã đồng ý và phần chưa chốt. Với thỏa thuận mới, hãy ghi rõ phần việc mỗi người phụ trách. |
| _v2/tarot tarot.justice.rev.core | 설명을 다 듣기 전에 판단하고 있는지 살펴봐요. 조건이 불공평하게 느껴지면 어떤 부분인지 구체적으로 적어요. 빠진 정보가 있는지 상대에게 확인한 뒤 다시 비교해요. 오늘은 짐작으로 결론을 내리기보다 확인한 사실부터 정리해요. | Hãy để ý xem bạn có đang vội đánh giá trước khi nghe hết lời giải thích không. Nếu thấy điều kiện chưa công bằng, hãy ghi cụ thể chỗ nào chưa hợp lý. Hỏi lại đối phương xem có thông tin nào bị sót không rồi mới so sánh lại. Hôm nay, thay vì kết luận theo cảm tính, hãy sắp xếp lại những sự thật đã xác minh trước. |
| _v2/tarot tarot.lovers.up.core | 원하는 것과 감당할 수 있는 것을 함께 따져보고 골라봐요. | Hãy cân nhắc cả điều bạn mong muốn lẫn khả năng đáp ứng của bản thân rồi mới lựa chọn. |
| _v2/tarot tarot.lovers.rev.core | 함께 결정할 일은 각자의 의견부터 들어봐요. | Với việc cần quyết định chung, trước tiên hãy lắng nghe ý kiến của từng người. |
| _v2/tarot tarot.magician.up.core | 이미 할 줄 아는 것을 써서 작은 일부터 해봐요. | Hãy tận dụng những gì bạn đã biết làm để bắt đầu từ một việc nhỏ trước. |
| _v2/tarot tarot.magician.rev.core | 여러 일을 벌이기 전에 하던 일 하나부터 끝내봐요. | Trước khi mở rộng sang nhiều việc khác, hãy hoàn thành gọn một việc bạn đang làm trước đã. |
| _v2/tarot tarot.moon.up.core | 확실하지 않은 정보는 중요한 결정을 내리기 전에 확인해봐요. | Thông tin nào chưa được xác nhận thì bạn hãy kiểm tra trước khi đưa ra quyết định quan trọng. |
| _v2/tarot tarot.moon.rev.core | 새로 알게 된 사실과 기존 생각을 비교해봐요. | Hãy so sánh những điều bạn mới biết thêm với suy nghĩ trước đây của mình. |
| _v2/tarot tarot.star.up.core | 바라는 목표를 위해 지금 할 수 있는 작은 일을 정해봐요. | Vì mục tiêu bạn mong muốn, hãy chọn một việc nhỏ có thể làm ngay bây giờ. |
| _v2/tarot tarot.star.rev.core | 목표가 부담스럽다면 오늘 할 수 있는 크기로 나눠봐요. | Nếu mục tiêu khiến bạn thấy áp lực, hãy chia nhỏ thành phần vừa sức làm trong hôm nay. |
| _v2/tarot tarot.strength.up.core | 바로 답하기 어렵다면 생각할 시간을 요청해봐요. | Nếu chưa thể trả lời ngay, bạn hãy đề nghị có thêm thời gian suy nghĩ nhé. |
| _v2/tarot tarot.strength.rev.core | 맡은 일이 버겁다면 줄이거나 나눌 부분을 찾아봐요. | Nếu công việc được giao quá sức, hãy tìm phần có thể giảm bớt hoặc chia sẻ với người khác. |
| _v2/tarot tarot.sun.up.core | 원하는 일과 내가 할 수 있는 범위를 솔직하게 말해봐요. | Hãy nói thẳng thắn điều bạn mong muốn và phạm vi công việc bạn có thể đảm nhận. |
| _v2/tarot tarot.sun.rev.core | 잘 마친 일이 있다면 무엇이 좋았는지 돌아봐요. | Nếu có việc nào bạn hoàn thành tốt, hãy nhìn lại xem điểm nào đã giúp việc đó thành công. |
| _v2/tarot tarot.temperance.up.core | 서로 다른 방식과 일정을 조금씩 맞춰 봐요. 계획에는 쉬는 시간과 일정이 늦어질 여유를 두어요. | Hãy điều chỉnh dần dần để dung hòa cách làm và lịch trình khác nhau. Trong kế hoạch nên chừa sẵn giờ nghỉ và chút thời gian dự phòng phòng khi chậm tiến độ. |
| _v2/tarot tarot.temperance.rev.core | 한꺼번에 너무 많은 일을 맡았는지 살펴봐요. 급하지 않은 일 하나를 줄이고 쉴 시간을 정해요. | Hãy xem bạn có đang ôm quá nhiều việc cùng một lúc không. Bớt đi một việc chưa gấp và dành thời gian nghỉ ngơi nhé. |
| _v2/tarot tarot.tower.up.core | 예상과 다른 일이 생길 때 바꿀 계획을 마련해요. 확인한 사실과 아직 모르는 내용을 구분해 적어요. | Hãy chuẩn bị sẵn kế hoạch điều chỉnh phòng khi có chuyện ngoài dự tính. Ghi tách rõ điều đã xác nhận và phần bạn chưa biết rõ. |
| _v2/tarot tarot.tower.rev.core | 오늘 처리할 수 있는 것부터 끝내고 나머지는 일정을 정해요. | Hãy làm xong trước những việc có thể xử lý hôm nay, còn phần lại thì lên lịch làm sau. |
| _v2/tarot tarot.wheel.up.core | 일정이나 조건의 변화에 맞춰 계획을 점검해 봐요. 새로 가능한 일이 생기면 필요한 준비부터 살펴봐요. | Hãy rà soát lại kế hoạch theo những thay đổi về lịch trình hoặc điều kiện. Nếu xuất hiện cơ hội mới có thể làm được, hãy xem trước cần chuẩn bị những gì. |
| _v2/tarot tarot.wheel.rev.core | 내가 조정할 수 있는 일정이나 방법을 하나 골라요. 오늘 바꿔 본 뒤에도 어렵다면 필요한 도움을 요청해요. | Hãy chọn một lịch trình hoặc cách làm mà bạn có thể tự điều chỉnh. Nếu hôm nay đã thử đổi mà vẫn thấy khó, hãy nhờ thêm sự giúp đỡ cần thiết nhé. |
| _v2/tarot tarot.world.up.core | 마친 일을 확인하고 해낸 내용을 정리해 봐요. 오늘 끝낸 일에서 빠진 전달이나 처리가 없는지 살펴요. | Hãy kiểm tra lại những việc đã xong và tổng hợp kết quả bạn đạt được. Rà xem còn phần bàn giao hay xử lý nào bị sót trong các việc hoàn thành hôm nay không. |
| _v2/tarot tarot.world.rev.core | 거의 끝난 일을 마무리하지 못한 이유를 살펴봐요. 남은 일이 무엇인지 적고 필요한 시간을 확인해요. | Hãy xem vì sao một việc gần xong rồi mà vẫn chưa khép lại được. Ghi rõ phần việc còn lại và ước lượng thời gian cần để hoàn tất. |

## 7. 시안 화면의 제목, 안내, 버튼

| 키 또는 위치 | ko 원문 | vi 초안 |
|---|---|---|
| 화면 글 | 오늘 무엇을 볼까요? | Hôm nay bạn muốn xem gì? |
| 화면 글 | ① 오늘의 운 | ① Vận hôm nay |
| 화면 글 | 오늘 내 운과 할 일을 살펴봐요. | Xem vận hôm nay và việc cần làm của bạn. |
| 화면 글 | 카드와 도구를 눌러 봐요 | Nhấn vào lá bài và công cụ |
| 화면 글 | ② 회사와 학교 운 | ② Vận công ty và trường học |
| 화면 글 | 회사, 직장, 학교에서 오늘 내 운을 봐요. | Xem vận hôm nay của bạn tại công ty, nơi làm việc hoặc trường học. |
| 화면 글 | 오늘의 서랍을 열어요 | Mở ngăn kéo hôm nay |
| 화면 글 | ③ 한 사람과의 궁합 | ③ Độ hợp với một người |
| 화면 글 | 친구, 연인이나 소개팅 상대, 회사 사람과의 궁합을 봐요. | Xem độ hợp với bạn bè, người yêu, người đang tìm hiểu hoặc đồng nghiệp. |
| 화면 글 | 주사위를 누르고 카드 두 장을 골라요 | Nhấn xúc xắc và chọn hai lá bài |
| 화면 글 | ④ 모임 궁합 | ④ Độ hợp nhóm |
| 화면 글 | 모인 사람들의 궁합을 함께 봐요. | Xem độ hợp cùng nhau cho nhóm người tụ họp. |
| 화면 글 | 결과를 여는 순서를 골라요 | Chọn thứ tự mở kết quả |
| 화면 글 | 회사와 학교 운 | Vận công ty và trường học |
| 화면 글 | 회사나 직장 | Công ty hoặc nơi làm việc |
| 화면 글 | 학교 | Trường học |
| 화면 글 | 내 생일로 오늘의 운을 봐요. | Xem vận hôm nay theo ngày sinh của bạn. |
| 화면 글 | 오늘의 서랍 열기 | Mở ngăn kéo hôm nay |
| 화면 글 | 오늘 필요한 서랍을 하나 열어요. | Hãy mở một ngăn kéo bạn cần cho hôm nay. |
| 화면 글 | 할 일 | Việc nên làm |
| 화면 글 | 조심할 점 | Điều cần lưu ý |
| 화면 글 | 오늘의 운 | Vận hôm nay |
| 화면 글 | 오늘의 카드 | Lá bài hôm nay |
| 화면 글 | 추를 눌러 봐요 | Nhấn vào quả lắc |
| 화면 글 | 카드를 고른 뒤 도구를 눌러 풀이를 확인해요. | Chọn lá bài rồi nhấn vào công cụ để xem lời giải. |
| 화면 글 | 오늘의 풀이 보기 | Xem lời giải hôm nay |
| 화면 글 | 한 사람과의 궁합 | Độ hợp với một người |
| 화면 글 | 연인이나 소개팅 상대 | Người yêu hoặc người đang tìm hiểu |
| 화면 글 | 회사 사람 | Đồng nghiệp |
| 화면 글 | 주사위를 눌러 봐요 | Nhấn vào xúc xắc |
| 화면 글 | 눌러 보기 | Nhấn thử |
| 화면 글 | 그다음 내 카드와 상대 카드를 한 장씩 골라요. | Tiếp theo, chọn một lá bài của bạn và một lá bài của đối phương. |
| 화면 글 | 내 카드 | Lá bài của bạn |
| 화면 글 | 상대 카드 | Lá bài của đối phương |
| 화면 글 | 두 사람의 풀이 보기 | Xem lời giải của hai người |
| 화면 글 | 무엇부터 볼까요? | Bạn muốn xem mục nào trước? |
| 화면 글 | 먼저 보고 싶은 것부터 차례로 눌러요. | Nhấn lần lượt từ mục bạn muốn xem trước. |
| 화면 글 | 궁합이 높은 두 사람 | Hai người có độ hợp cao nhất |
| 화면 글 | 추천 자리 | Gợi ý chỗ ngồi |
| 화면 글 | 함께 할 일 | Việc làm cùng nhau |
| 화면 글 | 고른 순서로 보기 | Xem theo thứ tự đã chọn |
| 화면 글 | {n}점 | {n} điểm |
| 화면 글 | 띠 | Con giáp |
| 화면 글 | 금속 | Kim |
| 화면 글 | 기운 | Năng lượng |
| 화면 글 | 돈 | Tiền bạc |
| 화면 글 | 거꾸로 | Ngược |
| 화면 글 | 시간대별 흐름 | Diễn biến theo khung giờ |
| 화면 글 | 좋은 시간 | Khung giờ thuận lợi |
| 화면 글 | 회사에서의 오늘 | Hôm nay ở công ty |
| 화면 글 | 오늘의 업무 점수 | Điểm công việc hôm nay |
| 화면 글 | 일하기 좋은 시간 | Giờ tốt để làm việc |
| 화면 글 | 동료와의 흐름 | Nhịp phối hợp với đồng nghiệp |
| 화면 글 | 상사에게 보고할 때 | Khi báo cáo cấp trên |
| 화면 글 | 학교에서의 오늘 | Hôm nay ở trường |
| 화면 글 | 오늘의 공부 점수 | Điểm học tập hôm nay |
| 화면 글 | 공부하기 좋은 시간 | Giờ tốt để học tập |
| 화면 글 | 집중할 준비 | Chuẩn bị để tập trung |
| 화면 글 | 선생님께 질문할 때 | Khi đặt câu hỏi cho thầy cô |
| 화면 글 | 선생님 | Thầy cô |
| 화면 글 | 선배 | Anh chị khóa trên |
| 화면 글 | 후배 | Em khóa dưới |
| 화면 글 | 두 사람의 궁합 | Độ hợp của hai người |
| 화면 글 | 두 사람의 오행 균형 | Cân bằng ngũ hành của hai người |
| 화면 글 | 나무 | Mộc |
| 화면 글 | 불 | Hỏa |
| 화면 글 | 흙 | Thổ |
| 화면 글 | 물 | Thủy |
| 화면 글 | 두 사람의 띠 | Con giáp của hai người |
| 화면 글 | 오늘 두 사람 각자의 운 | Vận hôm nay của từng người |
| 화면 글 | 서로 도울 수 있는 점 | Điểm có thể hỗ trợ nhau |
| 화면 글 | 의견이 다를 때 | Khi bất đồng ý kiến |
| 화면 글 | 별자리로 살펴본 관계 | Mối quan hệ theo cung hoàng đạo |
| 화면 글 | 가장 잘 맞는 두 사람의 궁합 | Độ hợp của cặp ăn ý nhất |
| 화면 글 | 두 사람씩 본 궁합 | Độ hợp theo từng cặp |
| 화면 글 | 자리 | Chỗ ngồi |
| 화면 글 | 모임 진행 | Dẫn dắt buổi gặp |
| 화면 글 | 분위기 열기 | Khuấy động không khí |
| 화면 글 | 첫 게임 | Trò chơi đầu tiên |
| 화면 글 | 쉬는 시간 | Giờ nghỉ |
| 화면 글 | 계산 담당 | Người phụ trách thanh toán |
