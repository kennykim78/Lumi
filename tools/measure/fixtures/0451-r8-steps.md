**① 결론: R7은 그대로 반영하면 반려입니다. 아래 수정본을 코드 연결과 함께 반영하는 것을 권고합니다.**

R7의 **113키를 모두 검토**했습니다. 확정본은 **156키**이며, 읽은 파일 기준으로 **기존값 변경 97키, 신규 55키, R6 우선값 유지 4키**입니다. 파일 수정, git 실행, 서버·DB 접속은 하지 않았습니다.

| 반려·수정 사항 | 근거 | 권고 |
|---|---|---|
| R6 우선값을 R7이 다시 덮습니다. | [r6-rest.md:88](C:/kenny_work/260630_Lumi/_workspace/0451-copy/r6-rest.md:88), [r6-rest.md:104](C:/kenny_work/260630_Lumi/_workspace/0451-copy/r6-rest.md:104) | `today.intro`, `today.introWork`, `entry.hourNote`, `discovery.context.hint`는 R6 그대로 유지합니다. 추가 설명은 새 키로 분리합니다. |
| 돌려 쓰기의 전송 안내가 불충분합니다. 입력란을 비워도 이미 전송한 정보가 없어지는 것은 아닙니다. | [join.js:859](C:/kenny_work/260630_Lumi/web/join.js:859), [join.js:897](C:/kenny_work/260630_Lumi/web/join.js:897), [roomClient.js:172](C:/kenny_work/260630_Lumi/web/roomClient.js:172) | 생일과 입력한 이름의 **서버 전송**, 합류 후 **입력란 초기화**를 구분합니다. |
| 초대 방 만들기와 생일 완성에도 전송·저장 안내가 필요합니다. | [app.js:8282](C:/kenny_work/260630_Lumi/web/app.js:8282), [join.js:1004](C:/kenny_work/260630_Lumi/web/join.js:1004), [save.php:349](C:/kenny_work/260630_Lumi/api/save.php:349) | 방 생성 전 전송을 알리고, 완성 링크는 초대한 사람이 저장한 정보에 생일을 추가한다고 설명합니다. |
| 환영 설명은 읽기 전에 사라집니다. | [app.js:8138](C:/kenny_work/260630_Lumi/web/app.js:8138) | 자동 이동을 없애고 기존 `common.next` 버튼으로 진행합니다. 문구와 버튼을 함께 반영해야 합니다. |
| v2 리포트의 「자세히」 안내가 현재 화면과 맞지 않습니다. 10년 운세도 항상 표시되지 않습니다. | [v2-report-sections.js:224](C:/kenny_work/260630_Lumi/web/screens/v2-report-sections.js:224), [v2ReportKeys.js:110](C:/kenny_work/260630_Lumi/web/v2ReportKeys.js:110) | 없는 버튼을 안내하지 않도록 수정했습니다. 계산값을 접으려면 별도로 `<details>`를 연결합니다. 10년 운세는 조건부로 설명합니다. |
| 리포트의 표시와 저장 성공은 다릅니다. | [v2-report-sections.js:210](C:/kenny_work/260630_Lumi/web/screens/v2-report-sections.js:210), [v2ReportPin.js:199](C:/kenny_work/260630_Lumi/web/v2ReportPin.js:199) | `opened.saved`가 거짓이면 저장 안내 대신 저장 실패 설명을 표시합니다. |
| `report.placeholder`에서 특정 복귀 버튼을 안내하면 다른 사용처와 어긋납니다. | [app.js:4940](C:/kenny_work/260630_Lumi/web/app.js:4940), [app.js:5174](C:/kenny_work/260630_Lumi/web/app.js:5174) | 공용 오류 문구에는 특정 버튼 이름을 넣지 않습니다. |
| 보드 마무리에서 사람 저장을 공통 기능처럼 안내하면 안 됩니다. 지난 카드도 개별 카드 복원이 아닙니다. | [boardView.js:754](C:/kenny_work/260630_Lumi/web/boardView.js:754), [boardView.js:807](C:/kenny_work/260630_Lumi/web/boardView.js:807) | 실제 표시되는 순위·자리·공유만 안내합니다. 지난 기록은 저장된 모임 성향으로 만든 카드라고 설명합니다. |
| 가운데점 나열과 명사형 제목이 남습니다. 여러 주의 관계 설명을 덧붙이면 설명이 중복됩니다. | [r7-steps.md:170](C:/kenny_work/260630_Lumi/_workspace/0451-copy/r7-steps.md:170), [v2-board-lenses.js:484](C:/kenny_work/260630_Lumi/web/screens/v2-board-lenses.js:484) | 문장형 제목으로 바꾸고, 여러 관계 분기에서는 기존 본문을 새 설명으로 **교체**합니다. |

문장 수 기준은 경쟁 서비스의 검증된 관행이 아니라 사용자 요구입니다. 기준 문서도 이를 구분합니다. [copy-benchmark-1201.md:37](C:/kenny_work/260630_Lumi/docs/copy-benchmark-1201.md:37)

**② 반영용 확정본 JSON**

`i18n/ko.json`은 **중첩 키 경로**, 콘텐츠 두 파일은 **점이 포함된 실제 평면 키**입니다. 파일 전체를 덮어쓰지 말고 아래 키만 병합해야 합니다. R6 우선값 4개도 누락 없이 포함했습니다.

```json
{
  "i18n/ko.json": {
    "onboarding.title": "내 생일을 입력해요",
    "onboarding.intro": "생일로 오늘 운세와 관계 풀이를 보여드려요. 생일을 입력하고 「시작하기」를 눌러요. 이름과 태어난 시각은 비워도 괜찮아요.",
    "onboarding.welcomeSub": "보고 싶은 내용을 고를 준비를 마쳤어요. 「다음」을 누르면 홈 화면으로 이동해요.",
    "onboarding.leapCaption": "그해에는 같은 이름의 음력 달이 두 번 있었어요. 생일이 윤달인지 확인해 골라요. 모르면 「몰라요」를 선택해도 계속할 수 있어요.",
    "onboarding.calendarHelp": "입력할 생일이 양력인지 음력인지 골라요. 음력을 골랐다면 음력 생일을 그대로 입력해요.",
    "onboarding.nameHelp": "화면에서 나를 부를 이름을 입력해요. 비우면 「나」로 표시해요.",
    "onboarding.hourHelp": "태어난 시각을 알면 사주 풀이에 함께 반영해요. 모르면 비워두거나 「몰라요」를 골라도 돼요.",
    "home.categoryHelp": "오늘 운세나 궁금한 관계를 골라요. 친구와 소개팅에서는 두 사람의 궁합을 봐요. 회의에서는 회사 생활에 참고할 운세를 봐요.",
    "entry.today.title": "오늘 운세를 살펴봐요",
    "entry.work.title": "회사 운세를 살펴봐요",
    "today.intro": "생년월일을 입력하면 오늘 운세를 볼 수 있어요.",
    "today.introWork": "오늘 회사에서 할 일과 주의할 일을 안내해요.",
    "today.entryHelp": "내 정보를 확인하거나 생일을 입력해요. 입력을 마치면 아래 버튼으로 운세를 열어요.",
    "today.workEntryHelp": "내 정보를 확인하거나 생일을 입력해요. 관심 항목이 보이면 하나를 고를 수 있어요. 고르지 않아도 아래 버튼으로 결과를 볼 수 있어요.",
    "entry.hourNote": "태어난 시각을 알면 사주 풀이에 함께 반영해요.",
    "entry.hourHelp": "모르면 추가하지 않고 운세를 봐도 괜찮아요.",
    "stage.title": "오늘 궁금한 내용을 골라요",
    "stage.sub": "사람을 만나는 일과 해야 할 일 중에서 골라요. 고른 뒤 「이걸로 볼게요」를 눌러요. 고르기 어렵다면 「고르지 않고 바로 보기」를 눌러요.",
    "discovery.context.hint": "오늘 상황을 고르면 운세 결과에 반영해요. 고르지 않고 넘어가도 괜찮아요.",
    "discovery.context.changeHelp": "오늘 상황과 가까운 항목을 골라요. 바꾸면 그 상황에 맞춰 운세를 다시 보여드려요.",
    "couple.title": "두 사람의 궁합을 살펴봐요",
    "couple.titleBond": "친구 궁합을 살펴봐요",
    "couple.intro": "두 사람의 생일로 오늘의 궁합을 살펴봐요. 함께할 때 참고할 점과 대화 제안을 보여드려요. 생일을 입력한 뒤 아래 버튼으로 결과를 열어요.",
    "couple.introBond": "나와 친구의 생일로 오늘의 궁합을 살펴봐요. 친구 생일을 입력하면 두 사람의 결과를 봐요. 생일을 모르면 「혼자 시작하기」로 초대해요.",
    "couple.introDate": "두 사람의 생일로 만남에 참고할 궁합을 살펴봐요. 상대 생일을 입력하면 두 사람의 결과를 봐요. 모르면 「혼자 시작하기」로 내 결과부터 봐요.",
    "entry.friend.pairTitle": "두 친구의 궁합을 봐요",
    "entry.friend.pairSub": "내 정보 대신 두 친구의 생일로 궁합을 봐요. 친구 A와 친구 B의 생일을 각각 입력해요. 「두 친구 케미 보기」를 누르면 두 사람의 결과가 나와요.",
    "entry.date.title": "만날 사람과 궁합을 봐요",
    "discovery.chapter.hint": "지금 두 사람과 가장 가까운 관계 단계를 골라요. 고른 단계에 맞춰 궁합 이야기가 달라져요. 정하기 어렵다면 고르지 않고 계속해도 돼요.",
    "v2steps.coupleTargetHelp": "상대의 생일로 두 사람의 궁합을 살펴봐요. 생일을 입력하고 「다음」을 눌러요. 이름과 태어난 시는 아는 만큼만 추가해요.",
    "v2steps.curiousTargetHelp": "이 사람의 생일로 오늘의 운을 살펴봐요. 실제 기분이나 현재 상황을 확인하는 기능은 아니에요. 생일을 입력하고 「다음」을 눌러요.",
    "v2steps.faceNote1": "관계를 고른 뒤 「궁합 보기」를 눌러요. 친구와 연인은 같은 카드 풀이를 봐요. 일을 고르면 업무용 풀이도 나와요. 고르기 어렵다면 「선택 없이 보기」를 눌러요.",
    "v2room.openHint": "내 생일과 입력한 시각을 서버로 보내요. 함께 궁합을 볼 방을 만들어요. 초대받은 사람이 자기 생일을 직접 입력해요.",
    "curious.title": "상대의 운세를 살펴봐요",
    "curious.needSelf": "그 사람과의 관계 풀이에 쓸 내 생일이 필요해요. 내 생일을 입력하면 상대를 고르는 화면으로 이어져요.",
    "curious.intro": "생일 정보로 그 사람의 오늘 운을 살펴봐요. 실제 기분이나 현재 상황을 확인하는 기능은 아니에요. 저장한 사람을 고르거나 생일을 새로 입력해요.",
    "curious.headerSub": "입력한 생일을 바탕으로 본 운세 풀이예요. 대화를 시작할 때 참고하되 실제 상황은 직접 물어봐요.",
    "v2steps.curiousLine": "입력한 생일을 바탕으로 본 운세 풀이예요. 실제 기분이나 현재 상황을 확인한 내용은 아니에요. 궁금한 사정은 상대에게 직접 물어봐요.",
    "ritual.pickSub": "오늘 참고할 문장이 담긴 카드를 골라요. 한 장을 고른 뒤 「이 카드 열기」를 눌러요.",
    "ritual.sameBack": "뒷면은 같지만 자리마다 다른 카드가 있어요. 한 번 열면 오늘은 같은 카드를 다시 봐요.",
    "ritual.resultHelp": "오늘 고른 카드의 문장이에요. 내 하루에 적용해 보고 싶은 행동 하나를 떠올려봐요. 「이어서 보기」를 누르면 오늘 화면으로 이동해요.",
    "party.boardTitle": "모임 궁합을 살펴봐요",
    "party.intro": "모인 사람들의 생일로 궁합을 살펴봐요. 방을 만든 뒤 링크나 참여 코드를 보내요. 두 명 이상 모이면 궁합 카드 화면을 열 수 있어요.",
    "party.resumePrompt": "이 기기에서 이어갈 수 있는 모임이 있어요. 이어하기를 누르면 같은 방으로 돌아가요. 다른 모임을 시작하려면 새 모임을 만들어요.",
    "join.title": "초대받은 모임에 참여해요",
    "join.intro": "초대받은 모임에서 궁합 카드를 함께 봐요. 생일을 입력하고 「합류하기」를 눌러요. 입력한 생일과 이름은 서버로 보내요. 코드 칸이 보이면 받은 6자리 코드도 입력해요.",
    "join.pass.intro": "한 사람씩 생일을 입력해 같은 모임에 합류해요. 입력을 마친 사람은 「다음 사람에게 넘기기」를 눌러요.",
    "join.pass.localOnly": "입력한 생일과 이름은 서버로 보내요. 합류가 끝나면 앞사람의 입력란은 비워져요.",
    "join.spicy.body": "이 방에서는 장난스러운 내용의 카드도 볼 수 있어요. 불편한 내용은 읽거나 따라 하지 않아도 돼요. 이 입력 화면에서는 해당 카드를 끌 수 없어요.",
    "join.waiting": "모임에 합류했어요. 두 명 이상이면 「케미 보드 열기」를 눌러요.",
    "join.readyHelp": "이 모임의 궁합 카드 화면을 다시 열 수 있어요. 「케미 보드 열기」를 누르면 카드 화면으로 돌아가요.",
    "join.error.roomFull": "이 방은 참여할 수 있는 인원이 가득 찼어요. 초대한 사람에게 다른 방의 링크를 받아요.",
    "couple.locked": "지금은 내 정보로 볼 수 있는 내용만 나와요. 상대가 생일을 입력하면 두 사람의 궁합이 열려요.",
    "join.pair.body": "{name}님과의 궁합에 쓸 내 입력을 마쳤어요. 결과는 상대의 화면에서 확인할 수 있어요.",
    "join.pair.note": "함께 보고 있다면 상대 화면을 확인해요. 내 입력은 끝났으니 이 화면은 닫아도 돼요.",
    "couple.unlockedHelp": "상대가 합류해 두 사람의 궁합이 완성됐어요. 잘 맞는 점과 참고할 대화 제안을 함께 읽어봐요. 마음에 드는 제안 하나로 이야기를 시작해도 좋아요.",
    "v2room.joinSub": "내 생일과 초대한 사람의 생일로 궁합을 봐요. 생일을 입력하고 「들어가기」를 눌러요. 생일과 추가로 입력한 정보를 서버로 보내요. 합류한 뒤 서로의 화면에서 궁합을 시작해요.",
    "v2room.revealWait": "{name}님의 궁합 시작이 아직 확인되지 않았어요. 함께 보려면 이 화면을 열어 둬요. 내 화면부터 열려면 「먼저 카드 보기」를 눌러요.",
    "v2room.revealBoth": "{name}님도 궁합을 시작했어요. 숫자가 끝나면 내 화면의 카드가 자동으로 열려요.",
    "complete.intro": "입력한 생일을 서버로 보내요. 초대한 사람이 저장한 내 정보에 추가해요. 두 사람의 궁합을 계산할 때 사용할 수 있어요. 확인한 뒤 「생일 입력하고 완성」을 눌러요.",
    "complete.successBody": "초대한 사람이 저장한 내 정보에 생일을 추가했어요. 입력을 마쳤으니 이 화면은 닫아도 돼요.",
    "board.queue.title": "카드 {count}개를 차례로 열어요",
    "board.queue.hint": "「하나 열기」를 누르면 정해진 순서로 카드가 열려요. 나온 이야기를 함께 읽고 다음 카드를 열어요. 결과는 대화거리로 가볍게 참고해요.",
    "board.queue.gate.body": "장난스러운 카드를 포함할지 함께 정해요. 포함하려면 「우리 그런 사이예요」를 눌러요. 빼려면 「오늘은 넘길게요」를 눌러요.",
    "board.cardHelp": "이 모임의 생일 정보로 만든 궁합 카드예요. 실제 성격이나 관계를 확정하는 뜻은 아니에요. 맞는 점과 다른 점을 함께 이야기해 봐요.",
    "board.aggregate.help": "모인 사람들의 정보를 함께 살펴봤어요. 모두가 같은 성격이라는 뜻은 아니에요. 각자 공감하는 점이 있는지 이야기해 봐요.",
    "board.recital.help": "모임 성향을 큰 글씨로 함께 읽어요. 이 화면에서는 성향 카드 한 장을 보여드려요.",
    "board.event.help": "모인 사람들의 사주에서 공통된 특징을 살펴봐요. 기록을 남기려면 「이 결과 저장」을 눌러요. 「계속하기」를 누르면 함께할 활동 하나가 나와요.",
    "board.event.title.wood": "앞장서는 성향이 많아요",
    "board.event.title.fire": "함께 즐기는 성향이 많아요",
    "board.event.title.earth": "서로 챙기는 성향이 많아요",
    "board.event.title.metal": "정리하는 성향이 많아요",
    "board.event.title.water": "마음을 살피는 성향이 많아요",
    "board.event.rounds.1.title": "기억에 남는 일을 말해요",
    "board.event.rounds.1.caption": "오늘 가장 웃겼던 순간을 하나씩 말해 봐요. 말하고 싶은 사람부터 시작해요. 떠오르는 일이 없으면 넘어가도 괜찮아요.",
    "board.event.rounds.2.title": "같은 답이면 손을 들어요",
    "board.event.rounds.2.caption": "함께 답할 가벼운 질문을 하나 정해요. 같은 답인 사람끼리 손을 들어봐요. 서로 어떤 점이 비슷한지 이야기해도 좋아요.",
    "board.event.rounds.3.title": "옆 사람에게 고마움을 전해요",
    "board.event.rounds.3.caption": "오른쪽 사람에게 고마웠던 점을 한 가지 말해봐요. 한 사람씩 돌아가며 이어가요. 바로 떠오르지 않으면 넘어가도 괜찮아요.",
    "board.wrapTitle": "이제 모임을 마무리해요",
    "board.wrapHelp": "오늘 본 카드에서 기억에 남는 이야기를 나눠요. 아래에 나온 순위나 추천 자리를 참고해요. 공유 버튼이 보이면 결과를 보낼 수 있어요.",
    "board.emptySlot.minHint": "지금은 {members}명이어서 이 카드를 열 수 없어요. 다른 카드를 보거나 친구를 더 초대해요.",
    "board.emptySlot.ruleHint": "현재 모인 사람들로는 이 카드를 고를 조건이 되지 않아요. 다른 카드부터 함께 읽어봐요.",
    "board.emptySlot.hint": "현재 모임에서는 이 카드를 보여드릴 수 없어요. 다른 카드를 보며 계속할 수 있어요.",
    "board.seal.caption": "남은 한 장을 열지 않고 모임을 마무리할 수 있어요. 그러려면 「오늘은 여기까지」를 눌러요. 계속 보고 싶으면 「하나 열기」를 눌러요.",
    "board.seal.releasedTitle": "지난 모임의 성향을 다시 봐요",
    "board.seal.releasedOpen": "모임 성향을 다시 봐요",
    "board.seal.releasedHelp": "지난 모임의 성향 기록을 다시 볼 수 있어요. 아래 버튼을 누르면 저장된 기록으로 만든 카드가 나와요.",
    "board.replay.emptyHint": "저장된 모임 기록이 생기면 여기서 다시 봐요. 새 모임을 만들거나 받은 코드로 참여해요.",
    "history.detailHelp": "저장된 지난 모임의 결과를 보여드려요. 생일이 저장된 사람은 오늘 궁합과 비교할 수 있어요. 그날의 결과와 오늘 계산한 결과를 구분해 읽어요.",
    "v2steps.boardTitle": "여러 관계를 살펴봐요",
    "v2steps.boardInputHelp": "나와 함께 살펴볼 사람들의 생일을 입력해요. 내 생일은 저장된 정보를 사용해요. 상대는 한 명부터 네 명까지 넣을 수 있어요. 입력을 마치면 「관계 보기」를 눌러요.",
    "v2steps.boardLensHelp": "먼저 볼 관계와 서로의 사주로 본 궁합을 나눠 봐요. 주의가 필요한 관계도 따로 살펴볼 수 있어요. 항목을 바꿔도 입력한 사람은 그대로예요.",
    "v2steps.boardWatchManyHelp": "사주 풀이에서 주의가 필요한 관계가 여러 쌍 나왔어요. 이 화면에는 각 쌍의 이름을 표시하지 않아요. 함께 정할 일이 있다면 각자의 생각을 직접 확인해요.",
    "report.group.overview": "관계의 특징을 살펴봐요",
    "report.group.strengths": "점수의 근거를 살펴봐요",
    "report.group.phases": "기간별 궁합을 살펴봐요",
    "report.group.advice": "대화할 때 참고해요",
    "report.group.forecast": "관계를 자세히 살펴봐요",
    "report.groupHelp.overview": "두 사람의 관계를 요약한 내용이에요. 잘 맞는 점과 서로 다른 점을 함께 살펴봐요. 실제 경험과 맞는 부분부터 참고해요.",
    "report.groupHelp.strengths": "궁합 점수에 반영된 항목을 살펴볼 수 있어요. 항목마다 어떤 점을 설명하는지 비교해봐요. 점수만으로 실제 관계를 정할 수는 없어요.",
    "report.groupHelp.phases": "이번 주와 이번 달의 관계 풀이를 보여드려요. 함께할 일정을 생각하며 참고해봐요. 실제 약속은 서로의 일정과 의사를 확인해 정해요.",
    "report.groupHelp.advice": "대화할 때 참고할 조언과 표현을 모았어요. 지금 상황에 맞는 제안 하나를 골라봐요. 그대로 쓰기 어렵다면 내 말투로 바꿔도 좋아요.",
    "report.groupHelp.forecast": "두 사람의 관계를 여러 관점에서 더 살펴봐요. 궁금한 항목부터 펼쳐 읽어요. 모르는 정보에 해당하는 내용은 나오지 않을 수 있어요.",
    "report.placeholder": "리포트를 표시하지 못했어요. 잠시 후 화면을 다시 열어 확인해요.",
    "v2steps.reportTitle": "내 사주를 살펴봐요",
    "v2steps.reportLayer.input": "입력한 정보를 확인해요",
    "v2steps.reportLayer.calendar": "사주 달력 정보를 확인해요",
    "v2steps.reportLayer.natal": "타고난 성향을 살펴봐요",
    "v2steps.reportLayer.judgment": "풀이의 기준을 확인해요",
    "v2steps.reportLayer.flow": "기간별 운세를 살펴봐요",
    "v2steps.reportLayer.today": "기준일의 운세를 살펴봐요",
    "v2steps.reportLayer.tarot": "기록된 카드를 다시 봐요",
    "v2steps.reportLayer.final": "두 풀이를 함께 살펴봐요",
    "v2steps.reportLayer.precision": "모르는 정보를 확인해요",
    "v2steps.reportPinTitle": "저장 상태를 확인해요",
    "v2steps.reportDetails": "계산 내용을 자세히 봐요",
    "v2steps.reportHelp.head": "생일 정보를 바탕으로 만든 사주 풀이예요. 먼저 입력 정보와 기준일이 맞는지 확인해요. 궁금한 항목부터 차례로 읽어요.",
    "v2steps.reportHelp.input": "이번 풀이에 사용한 정보예요. 모르는 항목은 임의로 채우지 않았어요. 잘못 입력한 정보는 설정에서 수정해요.",
    "v2steps.reportHelp.calendar": "생일을 사주 계산에 쓰는 달력으로 바꾼 내용이에요. 태어난 해와 달, 날짜와 시각을 나누어 봐요. 비어 있는 항목은 아래 설명에서 이유를 확인해요.",
    "v2steps.reportHelp.natal": "생일 정보로 해석한 타고난 성향이에요. 실제 성격을 확정하는 내용은 아니에요. 내 경험과 맞는 점을 골라 참고해요.",
    "v2steps.reportHelp.judgment": "사주를 어떤 기준으로 풀이했는지 설명해요. 균형이나 태어난 계절 등 기준에 따라 해석이 달라져요. 사용한 기준과 판단하지 못한 이유를 확인해요.",
    "v2steps.reportHelp.flow": "기준일을 포함한 여러 기간의 운세를 살펴봐요. 입력한 정보에 따라 10년 단위의 운세도 나와요. 지금 계획과 관련 있는 기간부터 읽어요.",
    "v2steps.reportHelp.today": "리포트에 적힌 기준일의 운을 살펴보는 항목이에요. 오늘 날짜와 기준일이 같은지 먼저 확인해요. 실제 상황에 맞는 조언만 참고해요.",
    "v2steps.reportHelp.tarot": "이 리포트에 남아 있는 카드와 풀이예요. 카드를 새로 뽑는 화면은 아니에요. 기억하고 싶은 문장 하나를 골라봐요.",
    "v2steps.reportHelp.final": "사주와 카드의 풀이를 함께 정리했어요. 두 풀이가 다르면 각각의 이야기를 비교해봐요. 지금 상황에 맞는 제안 하나만 참고해도 좋아요.",
    "v2steps.reportHelp.precision": "정보가 없거나 하나로 정할 수 없는 부분을 모았어요. 빈칸은 나쁜 결과라는 뜻이 아니에요. 확인할 수 있는 정보만 설정에서 보완해요.",
    "v2steps.reportHelp.pin": "저장된 리포트는 당시 계산한 내용으로 보여드려요. 현재 정보로 새로 계산한 결과와 다를 수 있어요. 함께 표시된 저장 날짜를 확인해요.",
    "v2steps.reportHelp.unsaved": "이번 리포트를 이 기기에 저장하지 못했어요. 화면을 닫으면 지금 내용이 남지 않을 수 있어요.",
    "people.addHint": "다시 보고 싶은 사람을 저장해요. 이름만 넣어도 되고, 생일을 더하면 궁합을 볼 수 있어요. 아는 정보만 입력하고 「추가하기」를 눌러요.",
    "signal.ladder.hint": "이 사람에 대해 입력한 정보의 범위를 보여드려요. 생일이나 태어난 시를 더하면 관련 풀이를 볼 수 있어요. 모르는 정보는 채우지 않아도 돼요.",
    "signal.ladder.addHour": "태어난 시를 알면 그 정보까지 사주에 반영해요. 아는 시각을 고른 뒤 「태어난 시 저장」을 눌러요. 모르면 입력하지 않아도 돼요.",
    "signal.invite.desc": "생일을 모르면 상대가 직접 입력할 수 있어요. 「완성 링크 만들기」를 눌러 링크를 준비해요. 상대에게 보내면 그 링크에서 생일을 입력할 수 있어요.",
    "settings.selfBirthHint": "오늘의 운과 궁합에 사용하는 내 생일이에요. 날짜와 달력을 확인한 뒤 저장해요. 이후 새로 계산하는 풀이에 반영돼요.",
    "settings.selfNameHint": "화면에서 나를 부를 이름이에요. 이 기기에 저장되며, 비우면 「나」로 표시해요. 이름을 확인한 뒤 저장해요.",
    "saju.hourPrompt": "태어난 시를 알면 그 정보까지 사주에 반영해요. 아는 시각을 고른 뒤 저장해요. 모르면 「몰라요」를 선택해도 돼요.",
    "settings.genderHelp": "사주에서 10년 단위의 운세를 계산할 때 쓰는 정보예요. 입력하고 싶지 않으면 「몰라요」를 골라요. 선택을 바꿨다면 저장해요.",
    "settings.languageImmediate": "화면에 사용할 언어를 골라요. 고르면 바로 적용되고 화면을 다시 불러와요.",
    "landing.fromSender": "보낸 사람이 만든 결과 카드예요. 두 사람의 표시 이름과 점수, 등급이 담겨 있어요. 직접 보려면 「나도 우리 케미 보기」를 눌러요.",
    "flow.birthGateTitle": "내 생일 정보가 필요해요",
    "flow.birthGateBody": "이 내용을 보려면 내 생일 정보가 필요해요. 홈으로 돌아가 설정에서 생일을 입력해요. 입력을 마친 뒤 다시 열어요.",
    "flow.doorTitle": "보고 싶은 내용을 골라요",
    "flow.doorBody": "내 운세를 보거나 두 사람의 궁합을 살펴봐요. 상대의 오늘 운세와 여러 사람의 관계도 볼 수 있어요. 자세한 내 사주 풀이가 궁금하면 리포트를 골라요.",
    "flow.doorToday": "오늘 운세를 봐요",
    "flow.doorCouple": "두 사람의 궁합을 봐요",
    "flow.doorCurious": "상대의 오늘 운세를 봐요",
    "flow.doorReport": "내 사주 풀이를 읽어요",
    "flow.doorBoard": "여러 사람의 관계를 봐요"
  },
  "content/ko/_v2/step.json": {
    "step.boardPair-boardRole-boardWatch.1": "사주 궁합과 이날 운으로 먼저 살펴볼 관계를 골랐어요. 실제로 가장 친한 두 사람이라는 뜻은 아니에요. 함께할 일이 있다면 가능한 시간을 물어봐요.",
    "step.boardPair-boardRole-boardWatch.2": "상대 사주보다 내 사주를 기준으로 볼 때 궁합이 더 좋게 나와요. 실제로 누가 더 좋아하거나 더 많이 돕는다는 뜻은 아니에요. 서로 편한 방식이 무엇인지 이야기해 봐요.",
    "step.boardPair-boardRole-boardWatch.3": "내 사주보다 상대 사주를 기준으로 볼 때 궁합이 더 좋게 나와요. 실제로 누가 더 좋아하거나 더 많이 돕는다는 뜻은 아니에요. 서로 편한 방식이 무엇인지 이야기해 봐요.",
    "step.boardPair-boardRole-boardWatch.4": "서로의 사주로 볼 때 양쪽 모두 주의가 필요한 관계가 있어요. 실제 갈등이 있다는 뜻은 아니에요. 함께 정할 일은 각자의 생각을 먼저 확인해요.",
    "step.boardPair-boardRole-boardWatch.5": "확인된 궁합 중 양쪽 모두 주의가 필요한 관계는 없어요. 모든 관계가 문제없다는 보장은 아니에요. 함께 정할 일은 평소처럼 대화로 확인해요."
  },
  "content/ko/_v2/board.json": {
    "board.roleEven": "내 사주와 상대 사주를 기준으로 본 궁합이 같게 나왔어요. 실제 마음이나 기여가 같다는 뜻은 아니에요. 함께할 일에서 서로 편한 역할을 이야기해 봐요.",
    "board.roleLeapUnknown": "내 음력 생일의 윤달 여부를 몰라 궁합을 비교하기 어려워요. 윤달 여부를 알게 되면 내 생일 정보를 수정해요. 지금은 확인할 수 있는 다른 항목을 볼 수 있어요.",
    "board.roleUnavailable": "입력한 정보로는 서로의 사주를 기준으로 궁합을 비교하기 어려워요. 궁합이 나쁘다는 뜻은 아니에요. 생일 정보를 확인하거나 다른 항목을 살펴봐요."
  }
}
```

**③ 새 키 연결 위치와 방법**

다음은 **회차별 40분 이내를 목표로 나눈 작업 묶음**입니다. 시간은 추정이며 전체 작업을 40분에 끝낸다는 뜻은 아닙니다. 각 회차에서 관련 기존 키 교체와 해당 시험 기대값을 함께 반영합니다.

| 순서·예상 시간 | 연결할 키와 구체적인 방법 |
|---|---|
| **P0-1 · 25분** 전송·잘못된 안내 | `join.*`, `v2room.openHint`, `v2room.joinSub`, `complete.*`, 보드 순서·지난 기록 문구, `report.placeholder`부터 교체합니다. 기존 키라 별도 설명 연결은 불필요합니다. 단, `join.readyHelp`는 [join-waiting.js:53](C:/kenny_work/260630_Lumi/web/screens/join-waiting.js:53)의 `waiting === false` 분기에 추가합니다. 2명 미만일 때 버튼만 무반응이 되지 않도록 [join.js:514](C:/kenny_work/260630_Lumi/web/join.js:514)의 조건과 화면 비활성 상태를 맞춥니다. |
| **P0-2 · 35분** 버튼 단독 화면·환영 | `flow.birthGateTitle/Body`를 공통 렌더 함수로 만들고 생일 없는 다섯 분기에 연결합니다: [app.js:8181](C:/kenny_work/260630_Lumi/web/app.js:8181), [8203](C:/kenny_work/260630_Lumi/web/app.js:8203), [8261](C:/kenny_work/260630_Lumi/web/app.js:8261), [8305](C:/kenny_work/260630_Lumi/web/app.js:8305), [8324](C:/kenny_work/260630_Lumi/web/app.js:8324). `flow.doorTitle/Body`와 다섯 목적지 키는 [v2-door.js:53](C:/kenny_work/260630_Lumi/web/screens/v2-door.js:53)의 표지를 대체합니다. `DOORS`의 주소·ID는 유지합니다. 환영 화면은 [app.js:8138](C:/kenny_work/260630_Lumi/web/app.js:8138)의 자동 완료 두 경로를 버튼 클릭으로 바꿉니다. |
| **P1-1 · 35분** 온보딩·오늘·회사·홈 | `onboarding.intro`는 [onboarding.js:115](C:/kenny_work/260630_Lumi/web/screens/onboarding.js:115)의 제목 바로 아래, `calendarHelp`는 달력 선택 옆, `nameHelp/hourHelp`는 각 접힘 안에 연결합니다. `home.categoryHelp`는 [home.js:335](C:/kenny_work/260630_Lumi/web/screens/home.js:335)의 질문 아래에 둡니다. `today.entryHelp/workEntryHelp`는 [today-entry.js:46](C:/kenny_work/260630_Lumi/web/screens/today-entry.js:46), [work-entry.js:60](C:/kenny_work/260630_Lumi/web/screens/work-entry.js:60), [app.js:3052](C:/kenny_work/260630_Lumi/web/app.js:3052)에 연결합니다. R6 소개와 합쳐 각각 3문장·4문장입니다. `entry.hourHelp`는 기존 `hourNote` 다음에 붙여 2문장으로 만듭니다. |
| **P1-2 · 30분** 상대 입력·상황 변경·의식·해금 | [targetForm:81](C:/kenny_work/260630_Lumi/web/screens/v2-skeleton-bits.js:81)에 선택 인자 `helpKey`를 추가하고 제목 아래에 표시합니다. [궁합 호출:734](C:/kenny_work/260630_Lumi/web/screens/v2-couple-steps.js:734)는 `coupleTargetHelp`, [상대 오늘 호출:161](C:/kenny_work/260630_Lumi/web/screens/v2-curious-steps.js:161)은 `curiousTargetHelp`를 넘깁니다. `discovery.context.changeHelp`는 [app.js:3003](C:/kenny_work/260630_Lumi/web/app.js:3003)의 결과 뒤 상황 변경 영역에 연결합니다. `ritual.resultHelp`는 [ritual-card.js:41](C:/kenny_work/260630_Lumi/web/screens/ritual-card.js:41)의 버튼 앞, `couple.unlockedHelp`는 [room-unlock.js:91](C:/kenny_work/260630_Lumi/web/screens/room-unlock.js:91)의 해금 제목 아래에 둡니다. |
| **P1-3 · 40분** 모임 보드 설명 | `board.cardHelp`는 일반 카드 공통 생성 경로와 [boardView.js:646](C:/kenny_work/260630_Lumi/web/boardView.js:646)의 별도 최고 궁합 카드 경로에 각각 한 번 연결합니다. `aggregate.help`는 [boardView.js:545](C:/kenny_work/260630_Lumi/web/boardView.js:545), `recital.help`는 [boardRecital.js:87](C:/kenny_work/260630_Lumi/web/boardRecital.js:87), `event.help`는 [boardEvent.js:78](C:/kenny_work/260630_Lumi/web/boardEvent.js:78)의 행동 버튼 앞에 둡니다. `wrapTitle/Help`는 마무리용 노드로 만들어 [boardView.js:799](C:/kenny_work/260630_Lumi/web/boardView.js:799)의 기존 표시 조건을 따르게 합니다. `seal.releasedHelp`는 [boardSeal.js:100](C:/kenny_work/260630_Lumi/web/boardSeal.js:100)의 지난 기록 제목 아래에 둡니다. |
| **P2-1 · 30분** 여러 관계·지난 모임·설정 | `boardInputHelp`는 [v2-board-lenses.js:282](C:/kenny_work/260630_Lumi/web/screens/v2-board-lenses.js:282)의 입력 위, `boardLensHelp`는 [398](C:/kenny_work/260630_Lumi/web/screens/v2-board-lenses.js:398)의 선택 질문 아래에 연결합니다. `row.lens === 'watch' && watch.length > 1`이면 [504](C:/kenny_work/260630_Lumi/web/screens/v2-board-lenses.js:504)의 `row.body`를 `boardWatchManyHelp`로 **대체**합니다. `history.detailHelp`는 [history-detail.js:116](C:/kenny_work/260630_Lumi/web/screens/history-detail.js:116)의 기록 본문 앞에 둡니다. `settings.genderHelp`는 [app.js:7609](C:/kenny_work/260630_Lumi/web/app.js:7609)의 성별 선택 영역 앞에 둡니다. |
| **P2-2 · 25분** v1 리포트 | [app.js:5198](C:/kenny_work/260630_Lumi/web/app.js:5198)의 `groupLabels`와 나란히 `groupHelp` 객체를 전달합니다. [ReportView.js:382](C:/kenny_work/260630_Lumi/web/ui/ReportView.js:382)의 `group()`에서 다섯 `report.groupHelp.*`를 `<summary>` 안의 별도 설명 `span`으로 표시합니다. 접혀도 설명이 보여야 하며, 내용이 없는 그룹은 기존처럼 생성하지 않습니다. |
| **P2-3 · 40분** v2 리포트 | [v2-report-sections.js:214](C:/kenny_work/260630_Lumi/web/screens/v2-report-sections.js:214)의 `s.skipped` 검사를 통과한 섹션에만 `reportHelp[s.id]`를 연결합니다. `head`에는 `reportTitle`, `pin`에는 `reportPinTitle`을 사용합니다. 기존 계산 문장·부품은 `reportDetails`를 제목으로 하는 `<details>` 안에 옮깁니다. `opened.saved === false`이면 `reportHelp.unsaved`를 표시하고 저장 성공 설명은 숨깁니다. 없는 관계·카드 섹션은 새로 만들지 않습니다. |

새 설명은 오류 메시지 노드를 재사용하지 않고 별도 본문 노드로 넣어야 합니다. HTML 문자열에는 기존 `esc()`, DOM 생성에는 `textContent`를 사용합니다.

**④ 걸리는 시험·잠금**

**이번에 확인한 것:** 확정본 메모리 검사에서 R7 키 누락 0건, R6 우선값 불일치 0건, 기존 자리표시자 변경 0건입니다. 문장 최장 **36자**, 가운데점 **0건**, 값 끝의 명사형 종결 **0건**입니다. 자리표시자 치환 후 길이는 별도 확인이 필요합니다.

| 시험·잠금 | 처리 권고 |
|---|---|
| W1·W2·W3 범위·스키마·정확 문구 | 신규 키와 기존값 변경이 잠금에 걸립니다. **R5·R6 반영 완료 상태를 기준으로 R8 변경 사슬을 추가**해야 합니다. 기존 기준값을 통째로 다시 만들면 다른 작업의 회귀를 놓칩니다. [W1:23](C:/kenny_work/260630_Lumi/tools/measure/0451-today-copy.test.mjs:23), [W2:22](C:/kenny_work/260630_Lumi/tools/measure/0451-couple-copy.test.mjs:22), [W3:16](C:/kenny_work/260630_Lumi/tools/measure/0451-w3-copy.test.mjs:16) |
| 콘텐츠 생성 원본·버전 | `step.json` 5키와 `board.json` 3키는 생성 결과만 직접 고치면 다시 덮일 수 있습니다. 정정표와 생성 결과를 함께 갱신하고 팩 버전을 연결해야 합니다. [W3:46](C:/kenny_work/260630_Lumi/tools/measure/0451-w3-copy.test.mjs:46) |
| 디자인 정본 | 설명 슬롯과 제목을 코드에만 추가하면 재반입 때 되돌아갑니다. 해당 화면의 정본과 변경표에도 반영해야 합니다. [canon.md:5](C:/kenny_work/260630_Lumi/docs/rules/canon.md:5) |
| 보드 Q12 | `board.queue.*`의 **13키 수는 유지**하지만 `title/hint/gate.body` 정확 문구 잠금은 갱신 대상입니다. 큐 순서·선택 게이트·남은 카드 수 검사는 유지합니다. [boardQueue.test.js:249](C:/kenny_work/260630_Lumi/web/boardQueue.test.js:249) |
| 보드 큰 글씨·마무리 | 낭독은 한 장만 유지합니다. 모두 열기와 한 장 남기고 끝내기 양쪽에서 마무리 제목·설명이 보여야 합니다. [boardRecital.js:71](C:/kenny_work/260630_Lumi/web/boardRecital.js:71), [boardView.js:799](C:/kenny_work/260630_Lumi/web/boardView.js:799) |
| v2 문 | R7의 “문구를 넣으면 표지 시험 전체가 충돌” 설명은 과합니다. V3는 **코드의 한글 리터럴 금지**이므로 i18n 연결로 유지할 수 있습니다. 실제 갱신 대상은 표지 존재를 요구하는 V5와 임시 목록입니다. [v2Door.test.js:62](C:/kenny_work/260630_Lumi/web/v2Door.test.js:62), [v2Door.test.js:79](C:/kenny_work/260630_Lumi/web/v2Door.test.js:79) |
| v2 리포트 | 이번 JSON은 리포트 콘텐츠 팩을 바꾸지 않습니다. 직접 충돌하는 것은 **층 제목 일치 검사 W2**입니다. 빈 섹션 미출력, 저장된 계산 재사용, 저장 실패 분기는 유지·검증해야 합니다. [v2ReportWords.test.js:113](C:/kenny_work/260630_Lumi/web/v2ReportWords.test.js:113), [v2-report-sections.js:210](C:/kenny_work/260630_Lumi/web/screens/v2-report-sections.js:210) |
| 방 공개 | `v2room` 키 수는 늘리지 않습니다. 문구 정합 잠금은 갱신하되, 먼저 보기는 waiting에서만, 자동 숫자 진행은 both에서만 유지합니다. [v2RoomPick.test.js:409](C:/kenny_work/260630_Lumi/web/v2RoomPick.test.js:409), [v2-room-reveal-view.js:76](C:/kenny_work/260630_Lumi/web/screens/v2-room-reveal-view.js:76) |
| 저장 보장 | 모임 기록은 저장소 차단 시 메모리에만 남을 수 있습니다. 따라서 “항상 저장돼요”, “다시 열어도 남아요”로 강화하면 반려입니다. [history.js:59](C:/kenny_work/260630_Lumi/web/history.js:59) |
| 미연결 기능 | 의식 13f는 활성화하지 않습니다. 현재 상대 합류로 카드가 열리는 경로가 없습니다. [app.js:8716](C:/kenny_work/260630_Lumi/web/app.js:8716) |
| 언어·작은 화면 | 신규 한국어 키의 베트남어 대응, 기존 v1 분기, 접힌 입력, 키보드 표시, 긴 이름 치환을 확인해야 합니다. 360px·430px에서 제목 한 줄과 설명 노출을 확인하되 글자를 작게 줄여 맞추지 않는 것을 권고합니다. |

**미확인:** 시험 실행 결과, 실제 화면 줄바꿈·넘침, 실제 배포 플래그, 베트남어 문구 품질, 처음 쓰는 50대의 이해도입니다. 따라서 이 답의 확정은 **문구와 연결 명세**이며, 화면 통과 판정은 반영 후 검증이 필요합니다.