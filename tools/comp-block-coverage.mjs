/**
 * 컴프 블록 소유 커버리지 (2026-08-01 신설).
 *
 * 매니페스트(`comp-block-manifest.mjs`)가 선언한 소유를 **실제 소스와 대조**한다.
 *
 * 재는 것 — 컴프 아트보드의 한글 텍스트를 블록별로 나눠, 각 블록이
 *   · 선언대로 그려지는가(bind 는 바인드 모듈에, app 은 app.js 에)
 *   · pending 은 정말 아직 아무 데도 없는가(있으면 편입이 끝난 것 → 상태 갱신 필요)
 *   · **미분류** 블록이 있는가 ← 이게 진짜 갖고 싶은 신호다.
 *     지금까지는 bind 도 app 도 pending 도 아닌 블록이 있어도 보이지 않았다.
 *
 *   node tools/comp-block-coverage.mjs
 */
import { readFileSync, existsSync, readdirSync } from 'node:fs';
import { fileURLToPath } from 'node:url';
import { dirname, join, normalize } from 'node:path';
import { extractArtboard } from './comp-mirror-diff.mjs';
import { BLOCKS, appliesTo } from './comp-block-manifest.mjs';
import { isMain } from './_is-main.mjs';

const ROOT = normalize(join(dirname(fileURLToPath(import.meta.url)), '..'));
const LIVE = join(ROOT, '_comp-import', 'live-Yeona-Redesign.dc.html');

/** 매니페스트가 다루는 (아트보드 → 미러) — comp-mirror-diff 의 PAIRS 와 별개로 여기서 선언. */
export const ART_MIRROR = {
  // 매핑표(lumi-comp-mirror-map.md) 기준. 규약 밖 8개(4a·2a·7a·7e·7d·3d·1e·4b)는
  // bind 소스 경로가 `<x>.static.js → <x>.js` 를 안 따르고 증거도 갈려 **별도 결정 대기**.
  '6h': 'web/screens/report-archive.static.js',
  '6g': 'web/screens/report-preview.static.js',
  '6c': 'web/screens/room-solo.static.js',
  '6d': 'web/screens/room-unlock.static.js',
  '6b': 'web/screens/room-waiting.static.js',
  '3b': 'web/screens/work.static.js',
  '7b': 'web/screens/people-empty.static.js',
  '6e': 'web/screens/join-pair.static.js',
  '4c': 'web/screens/people-list.static.js',
  '5c': 'web/screens/history-detail.static.js',
  '5b': 'web/screens/join-waiting.static.js',
  '7c': 'web/screens/daily-people-empty.static.js',
  '4e': 'web/screens/settings.static.js',
  '5a': 'web/screens/join-form.static.js',
  '6f': 'web/screens/curious-result.static.js',
  '8d': 'web/screens/dating-entry.static.js',
  '3a': 'web/screens/friend.static.js',
  '4d': 'web/screens/people-detail.static.js',
  '8b': 'web/screens/today-entry.static.js',
  '8a': 'web/screens/room-create.static.js',
  '8e': 'web/screens/work-entry.static.js',
  '3c': 'web/screens/dating.static.js',
  '8c': 'web/screens/friend-entry.static.js',
  '1d': 'web/screens/today.static.js',
  // 규약(`<x>.static.js → <x>.js`) 밖 8개 — 2026-08-02 확정.
  //   2a·7a·4b 는 정적 증거가 명확(home.js 3/3·6/6 · onboarding.js 2/2)해 src 명시로 확정.
  //   4a·7e·7d·3d·1e 는 **뮤테이션 귀속**으로 확정(어느 모듈을 바꾸면 화면이 바뀌는가).
  '2a': 'web/screens/home-warm.static.js',
  '7a': 'web/screens/home-cold.static.js',
  '4b': 'web/screens/onboarding-info.static.js',
  '4a': 'web/screens/splash.static.js',
  '7e': 'web/screens/loading-skeleton.static.js',
  '7d': 'web/screens/connection-banner.static.js',
  '3d': 'web/screens/board.static.js',
  '1e': 'web/screens/report-coach.static.js',
};

/** 컴프 아트보드에서 (텍스트, 위치) 목록. */
function textTokens(html) {
  const out = [];
  const RE = />([^<>]*[가-힣][^<>]*)</g;
  let m;
  while ((m = RE.exec(html))) {
    const t = m[1].trim();
    if (t) out.push({ t, at: m.index });
  }
  return out;
}

/**
 * ★ 소스에서 한글 리터럴을 찾으면 안 된다 — 제품은 불변 #2 로 **전부 `t()` 키**를 쓴다.
 *   리터럴로 재면 멀쩡히 렌더되는 블록이 전부 "선언인데 없다"로 잡힌다(첫 구현에서 11 FAIL).
 *   → 컴프 문구 → i18n/content 값 역인덱스 → 키 → 소스가 그 키를 호출하는지.
 */
function buildKeyIndex() {
  const idx = new Map();  // 값 → 키 목록
  const walk = (obj, path) => {
    for (const [k, v] of Object.entries(obj || {})) {
      const p = path ? `${path}.${k}` : k;
      if (typeof v === 'string') { if (!idx.has(v)) idx.set(v, []); idx.get(v).push(p); }
      else if (v && typeof v === 'object') walk(v, p);
    }
  };
  walk(JSON.parse(readFileSync(join(ROOT, 'i18n', 'ko.json'), 'utf8')), '');
  return idx;
}
const KEY_INDEX = buildKeyIndex();
/** i18n 에 실재하는 값 목록 — 앵커 선정 규칙(강제)의 기준. */
const I18N_VALUES = [...KEY_INDEX.keys()];

/**
 * ★카피 동기화 대기 — **우리가 못 닫는 방향의 불일치**(PENDING-BUT-SHIPPED 와 같은 계열).
 *
 * 제품 카피(i18n)를 교정했는데 컴프가 아직 옛 문구면 **어느 문자열도 앵커가 될 수 없다** —
 * i18n 에 있는 새 값은 컴프에 없고(ANCHOR-STALE), 컴프에 있는 옛 값은 i18n 에 없다(ANCHOR-NOT-IN-I18N).
 * 그렇다고 FAIL 로 두면 디자인 회신 때까지 게이트가 영구히 빨갛고, 영구 빨강은 신규를 덮는다.
 *
 * → **목록으로 적고 개수를 찍는다.** 예외는 세고 적는다(정규화·PAIR_EXCEPTIONS·판정불가와 같은 계열).
 *   컴프가 동기화되면 이 줄을 지우고 앵커를 새 문구로 바꾼다.
 */
/* ★★**2026-09-08(`0208` 재임포트) — 셋 다 닫혔다: 3 → 0.**
 *   RC14 로 컴프가 제품을 따라왔다(실측: 재임포트 diff **hunk 3개** — `8c` 「친구와의 케미」→「오늘 친구 케미」 ·
 *   `6f` 「오늘 온도」→「오늘 이 사람」 · `6h` 「구매한 리포트」→「내 리포트」 · 순 −1 B).
 *   등재를 지우고 **앵커를 새 문구로 옮겼다**(`comp-block-manifest.mjs` 세 줄) — 부채가 닫혔으니
 *   등재가 들고 있던 사실도 같이 사라지는 것이 맞다. 이력은 커밋과 `0209` 보고에 남는다.
 *   ⚠️**빈 채로 남긴다** — 지우면 다음에 같은 부류가 생겼을 때 「어디에 적나」를 다시 찾는다. */
/* ★2026-10-26(판정 `0366 §21` F1) — 0 → **1**: 제품(PE)이 7b 서브카피를 먼저 고쳤다(문 켜짐 뒤 거짓 약속).
 *   디자인은 RC28-R 교정 표로 받았지만 v1 정본 컴프는 아직 옛 문구다 → 0204 선례대로 **앵커를 옮기지 않고 등재한다**
 *   (옮기면 「컴프가 아직 안 따라왔다」는 사실이 사라진다). v1 정본 재임포트가 새 문구를 들이면 이 줄을 지우고 앵커를 옮긴다. */
/* ★2026-10-31(`0383` 행 CB · (167)) — 1 → **0**. 7b 는 「컴프가 따라왔다」로 닫힌 게 아니라
 *   **수락된 교정 표가 앵커를 새 문장으로 인정한다**(아래 `loadCorrections`): 정본 파일은 256 KiB 한도로 다시 쓸 수 없고
 *   (`lumi-design-studio` §4) 「병합 전까지는 `incoming/` 도 정본 ①의 일부」(§38)다. 그래서 이 서랍은 **다시 빈 채**다 —
 *   표가 없는 부류(디자인 수락 전 제품 선행)가 생길 때만 여기에 적는다. */
/* ★2026-11-15(DS-2b1 ⑤ · 판정 `0432 §3-2`·`§4`) — 0 → **1**: 제품(설정 스위치)이 4e 라벨을 먼저 고쳤다(「매운맛 카드 끄기」 → 「매운맛 카드 보기」 · 켬 = 보임 · 감독 수락).
 *   디자인은 반입본 RC36-Z 4e(Codex 로컬 사본)로 받았지만 **v1 정본 컴프(live-Yeona-Redesign 4e)는 아직 옛 문구**다 → 앵커를 옮기지 않고 등재한다
 *   (옮기면 「컴프가 아직 안 따라왔다」는 사실이 사라진다 · 반입본이 라이브 정본을 갈음하는지는 정본 갈래 ① 몫이라 도구가 처분하지 않는다 — `incomingOverlap` 머리 주석).
 *   v1 정본 재임포트가 새 문구를 들이면 이 줄을 지우고 앵커(`comp-block-manifest.mjs` 4e)를 새 문구로 옮긴다.
 * ★2026-11-15(0433 §3-2 단계 4 · F2R) — 갈음 선언(`canonSupersedes` · CN `92ca3fc`)이 4e(v1)를 RC36-Z 4e 로 **처분했다**(위 「도구가 처분하지 않는다」는 낡았다) —
 *   그래도 등재는 **그대로 둔다**: 이 도구가 앵커를 찾는 판은 `live`(v1 정본) 문자열 하나뿐이고, RC36-Z 4e 는 **조각**(라이브 4e 글자 21 중 5 — 「내 정보」·「생일」 등 18 이 없다)이라
 *   매니페스트 4e 를 `bind` + 「매운맛 카드 보기」 로 옮기면 `ANCHOR-STALE 4e` 로 FAIL 한다(실측: `_workspace/0433/F2R/cov-trial.txt` · 되돌림 rc 0).
 *   판별 정본 소스(판 → 대체 판)를 이 도구가 갈라 읽는 설계가 선행 — 감독 판정 대기. */
export const ANCHOR_COPY_PENDING = [['4e', '매운맛 카드 끄기']];

/**
 * ★수락된 교정 표 — `_comp-import/incoming/RC*-copy.dc.html` 의 「아트보드 · 구 · 신」 행.
 *
 * 표 꼴(디자이너가 쓰는 것): `<div data-artboard="7b" …>` 행 안에 `data-old="1"` 칸과 `data-new="1"` 칸이 **정확히 하나씩**.
 *   · 행 하나에 구/신 칸이 하나씩이 아니면 **던진다**(조용히 0 행이 되는 길 차단 — m-dropcol).
 *   · `data-old` 가 없는 파일은 둘로 갈라 **세어 적는다**: `new-only`(신 칸만 · RC24-L 의 `<tr data-new>`) · `no-table`(표지 0 · RC18-F).
 *     구가 없는 표는 「이 앵커를 새 문장으로」라고 말할 수 없다 — 읽지 않는다(읽는 척 0).
 *   · 구 칸이 선언 앵커 문장과 **정확 일치**하는 행만 소비한다. 나머지(걸음·슬롯·설명 행 등)는 **비소비**로 세어 찍는다
 *     (구 칸이 문장이 아니라 설명인 행이 대부분이라 「표에 있는데 앵커가 아니다」는 오류가 아니다 — 개수가 목록이다).
 */
export const CORRECTION_DIR = join(ROOT, '_comp-import', 'incoming');
const ENT = { '&amp;': '&', '&lt;': '<', '&gt;': '>', '&quot;': '"', '&#39;': "'" };
const decode = (s) => s.replace(/&(?:amp|lt|gt|quot|#39);/g, (m) => ENT[m]).trim();
const countOf = (s, needle) => s.split(needle).length - 1;

export function parseCorrectionTable(name, html) {
  const nOld = countOf(html, 'data-old="1"');
  const nNew = countOf(html, 'data-new="1"');
  const nArt = countOf(html, '<div data-artboard="');
  if (!nOld && !nArt) return { file: name, kind: nNew ? 'new-only' : 'no-table', rows: [] };
  if (!nArt) throw new Error(`교정 표 ${name}: data-old ${nOld} 인데 data-artboard 행 0 — 꼴을 모른다`);
  if (nOld !== nNew) throw new Error(`교정 표 ${name}: 구 칸 ${nOld} ≠ 신 칸 ${nNew}`);
  const rows = html.split('<div data-artboard="').slice(1).map((p, i) => {
    const art = p.slice(0, p.indexOf('"'));
    const olds = [...p.matchAll(/data-old="1"[^>]*>([^<]*)</g)];
    const news = [...p.matchAll(/data-new="1"[^>]*>([^<]*)</g)];
    if (olds.length !== 1 || news.length !== 1) {
      throw new Error(`교정 표 ${name} 행 ${i + 1}(${art}): 구 칸 ${olds.length} · 신 칸 ${news.length} — 정확히 1·1 이어야 한다`);
    }
    const old = decode(olds[0][1]);
    if (!old) throw new Error(`교정 표 ${name} 행 ${i + 1}(${art}): 구 칸이 비었다`);
    return { file: name, art, old, neu: decode(news[0][1]) };
  });
  if (rows.length !== nArt || rows.length !== nOld) {
    throw new Error(`교정 표 ${name}: 행 ${rows.length} · 아트보드 ${nArt} · 구 칸 ${nOld} — 칸이 행 밖에 있다`);
  }
  return { file: name, kind: 'rows', rows };
}

/**
 * 0451③ 확정 문구 — [아트보드, 컴프의 옛 문장(앵커), 제품의 새 문장]. 총괄 12/02: ③ 확정 문구는 새 출처로 등재한다.
 * 컴프가 아직 옛 문장이라 RC 교정 표와 같은 방식으로 「새 문장을 그리는가」를 본다. 새 문장이 i18n 에서 바뀌면 FAIL.
 * 컴프가 새 문장을 들여오면 그 줄을 지우고 매니페스트 앵커를 옮긴다(시험이 운다).
 */
export const COPY_0451_ANCHORS = [
  ['6h', '총평', '관계의 특징을 살펴봐요'], // report.group.overview
  ['6h', '이번 주·이번 달 예보', '기간별 궁합을 살펴봐요'], // report.group.phases
  ['6h', '대화 가이드', '대화할 때 참고해요'], // report.group.advice
  ['6h', '더 깊이 읽기', '관계를 자세히 살펴봐요'], // report.group.forecast
  ['6c', '정확한 결과는 상대가 생년월일을 넣으면 열려요', '지금은 내 정보로 볼 수 있는 내용만 나와요. 상대가 생일을 입력하면 두 사람의 궁합이 열려요.'], // couple.locked
  ['3b', '동료 케미 랭킹', '동료별 궁합 점수를 비교해요.'], // result.work.rankTitle
  ['3b', '오늘 아껴둘 것', '일할 때 주의할 점'], // result.work.avoidLabel
  ['3b', '상사 시그널', '상사와 이야기할 때 참고해요'], // result.work.bossLabel
  ['6e', '결과는 상대의 화면에서 열려요', '함께 보고 있다면 상대 화면을 확인해요. 내 입력은 끝났으니 이 화면은 닫아도 돼요.'], // join.pair.note
  ['5a', '모임에 합류하기', '초대받은 모임에 참여해요'], // join.title
  ['6f', '그 사람의 하루를 살짝 들여다봐요', '입력한 생일을 바탕으로 본 운세 풀이예요. 대화를 시작할 때 참고하되 실제 상황은 직접 물어봐요.'], // curious.headerSub
  ['8d', '설레는 오늘의 케미', '만날 사람과 궁합을 봐요'], // entry.date.title
  ['8d', '설레는 오늘, 두 사람의 케미를 확인해요', '두 사람의 생일로 궁합을 봐요. 상대 생일을 모르면 내 결과부터 볼 수 있어요.'], // couple.introDate (21번 쉬운 설명체)
  ['8b', '생년월일을 넣으면 오늘의 흐름을 볼 수 있어요', '생년월일을 입력하면 오늘 운세를 볼 수 있어요.'], // today.intro
  ['8b', '태어난 시를 알면 4주 사주가 완성돼요', '태어난 시를 알면 그 정보까지 사주에 반영해요. 아는 시각을 고른 뒤 저장해요. 모르면 「몰라요」를 선택해도 돼요.'], // saju.hourPrompt
  ['8b', '저장된 내 정보로 바로 봐요 · 수정에서 바꿀 수 있어요', '저장된 내 정보로 운세를 봐요. 바꾸려면 수정을 눌러요.'], // entry.selfPrefillNote
  ['8e', '오늘, 회사에서의 나', '회사 운세를 살펴봐요'], // entry.work.title
  ['8e', '오늘 업무 흐름을 중심으로 짚어드려요', '오늘 회사에서 할 일과 주의할 일을 안내해요.'], // today.introWork
  ['8e', '발표·보고', '발표와 보고를 해요'], // scenario.focus.present
  ['8e', '협업·회의', '함께 일하거나 회의해요'], // scenario.focus.collab
  ['8e', '결정·판단', '결정할 일을 살펴요'], // scenario.focus.decide
  ['8e', '집중 작업', '한 가지 일에 집중해요'], // scenario.focus.focus
  ['8e', '저장된 내 정보로 바로 봐요 · 수정에서 바꿀 수 있어요', '저장된 내 정보로 운세를 봐요. 바꾸려면 수정을 눌러요.'], // entry.selfPrefillNote
  ['8c', '오늘 친구 케미', '친구 궁합을 살펴봐요'], // couple.titleBond
  ['8c', '친구와 오늘 얼마나 잘 맞는지 함께 볼까요?', '나와 친구의 생일로 오늘의 궁합을 살펴봐요. 친구 생일을 입력하면 두 사람의 결과를 봐요. 생일을 모르면 「혼자 시작하기」로 초대해요.'], // couple.introBond
  ['4b', '먼저,', '내 생일을 입력해요'], // onboarding.title
  ['7d', '연결이 불안정해요. 다시 연결을 시도하는 중이에요', '연결이 불안정해요. 다시 연결을 시도하고 있어요.'], // offline.partyUnstable
  ['1e', '총평', '관계의 특징을 살펴봐요'], // report.group.overview
  ['1e', '이번 주·이번 달 예보', '기간별 궁합을 살펴봐요'], // report.group.phases
  ['1e', '대화 가이드', '대화할 때 참고해요'], // report.group.advice
  ['1e', '더 깊이 읽기', '관계를 자세히 살펴봐요'], // report.group.forecast
  ['6h', '점수의 근거', '점수의 근거를 살펴봐요'], // report.group.strengths
  ['1e', '점수의 근거', '점수의 근거를 살펴봐요'], // report.group.strengths
];

/**
 * 0481 「케미」 → 「모임 궁합」·「궁합」 (Kenny 확정 · 2026-12-14) — 0451③ 와 같은 꼴의 [아트보드, 컴프의 옛 문장, 제품의 새 문장].
 * 컴프가 새 문장을 들여오면 그 줄을 지우고 매니페스트 앵커를 옮긴다(시험이 운다).
 */
export const COPY_0481_ANCHORS = [
  ['6c', '먼저 내 케미부터 볼게요', '먼저 내 궁합부터 볼게요'], // couple.halfResult
  ['6c', '오늘 나의 케미 유형', '오늘 나의 궁합 유형'], // summon.selfType
  ['6c', '너와 최고 케미는', '너와 최고 궁합은'], // summon.selfLead
  ['6d', '둘의 케미가 완성됐어요!', '둘의 궁합이 완성됐어요!'], // couple.unlocked
  ['6b', '케미 보드 열기', '모임 궁합 열기'], // party.openBoard
  ['6e', '케미를 완성했어요!', '궁합을 완성했어요!'], // join.pair.title
  ['5c', '그날의 케미', '그날의 궁합'], // history.topPairsLabel
  ['5b', '케미 보드 열기', '모임 궁합 열기'], // party.openBoard
  ['5b', '내 오늘 케미 보러 가기', '내 오늘 궁합 보러 가기'], // join.appBridge
  ['5a', '생년월일은 케미 계산에만 쓰고, 다른 사람에겐 이름·점수만 보여요', '생년월일은 궁합 계산에만 쓰고, 다른 사람에겐 이름·점수만 보여요'], // join.privacyNote
  ['6f', '나와의 케미 보기', '나와의 궁합 보기'], // curious.toCouple
  ['8d', '함께 케미 보기', '함께 궁합 보기'], // entry.reveal
  ['8d', '먼저 내 케미부터 보고, 상대는 링크로 초대할 수 있어요', '먼저 내 궁합부터 보고, 상대는 링크로 초대할 수 있어요'], // entry.date.soloNote
  ['4d', '지난 7일 케미', '지난 7일 궁합'], // personDetail.sparkTitle
  ['4d', '띠 케미', '띠 궁합'], // signal.zodiacHarmony.title
  ['8a', '케미 보드', '모임 궁합'], // party.title
  ['8a', '다같이 케미 보드', '모임 궁합'], // party.boardTitle
  ['8a', '호스트인 나도 케미 보드에 함께해요 · 방은 6시간 뒤 사라져요', '호스트인 나도 모임 궁합에 함께해요 · 방은 6시간 뒤 사라져요'], // party.hostTtlHint
  ['3c', '오늘의 케미 점수', '오늘의 궁합 점수'], // result.dating.scoreCaption
  ['8c', '함께 케미 보기', '함께 궁합 보기'], // entry.reveal
  ['8c', '혼자 시작하면 내 케미부터 보고, 친구는 링크로 초대해요', '혼자 시작하면 내 궁합부터 보고, 친구는 링크로 초대해요'], // entry.friend.soloNote
  ['2a', '케미 보드', '모임 궁합'], // board.title
  ['7a', '케미 보드', '모임 궁합'], // board.title
  ['3d', '오늘의 케미 1위', '오늘의 궁합 1위'], // board.topChemi
];
/**
 * 1213 design_1213 시안 4건(총괄 12/16 승인) — 제품이 컴프보다 먼저 바꾼 문장. 0481 과 같은 꼴의 [아트보드, 컴프의 옛 문장, 제품의 새 문장].
 * 컴프가 새 문장을 들여오면 그 줄을 지우고 매니페스트 앵커를 옮긴다(시험이 운다).
 */
export const COPY_1213_ANCHORS = [
  ['3a', '저장해두면 매일 흐름을 볼 수 있어요', '저장하면 이 사람과의 오늘 궁합을 날마다 볼 수 있어요.'], // save.rowHint
  ['3c', '저장해두면 매일 흐름을 볼 수 있어요', '저장하면 이 사람과의 오늘 궁합을 날마다 볼 수 있어요.'], // save.rowHint
  ['3c', '오늘의 온도', '두 사람의 분위기'], // signal.dateTemp.title
  ['2a', '다같이 · 지금 인기', '여럿이 함께 봐요'], // home.board.eyebrow
  ['7a', '다같이 · 지금 인기', '여럿이 함께 봐요'], // home.board.eyebrow
  // Job 131 (12/19): plain sentences instead of "·".
  ['6g', '리포트는 이 기기에 저장돼요 · 기기를 바꾸면 다시 열 수 없어요', '리포트는 이 기기에 저장돼요. 기기를 바꾸면 다시 열 수 없어요.'], // report.deviceNoticeBinding
  // Approved mock-group section 13, frames 167/168 (173b9756, 12/23).
  ['5b', '합류 완료!', '모임에 들어왔어요!'], // join.joined
];
/** 0481 — 앞서 승인한 새 문장이 다시 바뀐 것. 근거(교정 표 줄)는 그대로 두고 「제품이 그릴 문장」만 옮긴다. */
export const COPY_0481_RENAMES = new Map([
  // Job 132 (12/19): plain sentences instead of "·".
  ['호스트인 나도 모임 궁합에 함께해요 · 방은 6시간 뒤 사라져요', '호스트인 나도 함께노는 궁합에 함께해요. 방은 6시간 뒤 사라져요.'], // party.hostTtlHint
  // Kenny 12/23 (c161dce7): the room game is now called 「함께노는 궁합」.
  ['모임 궁합', '함께노는 궁합'], // party.title · party.boardTitle · board.title
  ['모임 궁합 열기', '함께노는 궁합 열기'], // party.openBoard
  // Job 127 (12/19): plain sentences instead of "·".
  ['한 명 더 저장하면 매일 케미 순위가 열려요 · 생일을 넣은 사람만 순위에 들어가요', '한 명 더 저장하면 매일 궁합 순위가 열려요. 생일을 넣은 사람만 순위에 들어가요.'], // dailyPeople.nudgeOne
  ['내 생일을 넣고 사람을 2명 이상 저장하면 매일 케미 순위가 열려요 · 생일을 넣은 사람만 순위에 들어가요', '내 생일을 넣고 사람을 2명 이상 저장하면 매일 궁합 순위가 열려요. 생일을 넣은 사람만 순위에 들어가요.'], // people.todayEmpty
  ['사람을 2명 이상 저장하면 매일 케미 순위가 열려요 · 생일을 넣은 사람만 순위에 들어가요', '사람을 2명 이상 저장하면 매일 궁합 순위가 열려요. 생일을 넣은 사람만 순위에 들어가요.'], // people.todayEmptyWithBirth
]);
const neuOf = (r) => COPY_0481_RENAMES.get(r.neu) ?? r.neu;

/** 디렉터리가 없으면 던진다 — 「표 0 개」는 「표가 없다」가 아니라 「못 읽었다」일 수 있다. */
export function loadCorrections(dir = CORRECTION_DIR) {
  if (!existsSync(dir)) throw new Error(`교정 표 디렉터리 없음: ${dir}`);
  const files = readdirSync(dir).filter((f) => /^RC.*-copy\.dc\.html$/.test(f)).sort();
  if (!files.length) throw new Error(`교정 표 0 파일: ${dir}`);
  return files.map((f) => parseCorrectionTable(f, readFileSync(join(dir, f), 'utf8')));
}

/**
 * 느슨(부분 문자열) 매칭에 **의존해도 되는** 앵커 — 사유와 함께 등재한다.
 *
 * 다섯 건의 공통 성질: **i18n 값에 슬롯·개행·말줄임이 들어 있어 컴프 텍스트 노드와 정확 일치가
 * 원리적으로 불가능**하다. 앵커 규약("슬롯을 뺀 불변부를 쓴다")이 오히려 이 형태를 요구한다.
 * → 사유 없는 느슨 매칭은 **정확 일치로 바꿔야 하고**, 목록은 **줄어야 하는 부채**다(늘면 FAIL).
 */
/**
 * ★ **정규화 규칙 목록** (2026-08-06) — 정규화·제외는 목록으로 적고 개수를 찍는다(조항).
 *
 * `느슨 5` 를 사유별로 갈라 보니 **성질이 둘**이었다:
 *   · 넷은 **구조적으로 정확 일치가 불가능**한 형태(슬롯·개행·말줄임·노드 분할) — 정규화하면 정확하다
 *   · 하나(`1e 리포트`)는 **짧아서 우연히 걸린 것** — 진짜 부채
 * 정당한 것을 예외 서랍에 담으면 **상한이 부채를 덮는다.** → 통과 축을 따로 만든다.
 *
 * ⚠️ 규칙을 세게 잡으면 부채까지 세탁한다. 실측으로 확인했다 —
 *   "값의 접두이고 다음이 공백" 규칙(`prefix`)을 쓰면 `4b 먼저,` 는 구제되지만 **`1e 리포트` 도 같이 통과**한다.
 *   → 그 규칙을 **버리고**, 컴프 문맥을 쓰는 `join`(인접 텍스트 노드 결합)으로 대체했다.
 *     `join` 은 컴프가 실제로 쪼개 놓은 이웃 노드와 이어 붙여 **전체 일치**를 본다 —
 *     `먼저,` + `당신을 알려주세요` = i18n 값이지만, `리포트` 는 어떤 이웃과 이어도 값이 되지 않는다.
 */
export const ANCHOR_NORMALIZERS = [
  ['slot', '앞 슬롯과 붙은 조사 제거 — `{name}와/과의 관계 리포트 보기` → `관계 리포트 보기`'],
  ['line', '개행으로 쪼갠 각 줄과 비교 — i18n 값에만 줄바꿈이 있는 경우'],
  ['ellipsis', '끝 말줄임 제거 — `불러오는 중…` → `불러오는 중`'],
  ['join', '컴프가 쪼개 놓은 **인접 텍스트 노드 결합** 후 전체 일치 — `먼저,` + `당신을 알려주세요`'],
];

/**
 * ★ `정규화-정확` 상한 (2026-08-06).
 *
 * 앵커 축이 "컴프와 제품이 **같은 방식으로 노드를 쪼갠다**"에 기대는데,
 * `join` 규칙이 그 논증의 **절반을 흡수한다** — 컴프가 **더 쪼개는** 방향의 어긋남은 이제
 * `정규화-정확` 으로 조용히 들어가고, 반대 방향(컴프가 합침)만 `ANCHOR-STALE` 로 터진다.
 * → 지금 4건은 전부 확인된 것이지만 **5건째는 보고 대상**이다. 통과 축에도 뚜껑을 덮는다.
 *   (느슨에 `MAX=1` 을 걸면서 바로 옆 축을 무제한으로 두면 부채가 그리로 샌다.)
 */
export const NORMALIZED_EXACT_MAX = 4;

/** 정규화해도 정확 일치가 안 되는 **진짜 느슨** — 줄어야 하는 부채. */
export const LOOSE_ANCHOR_KNOWN = [
  // ★ 앵커 길이 분포를 재고 **길이 규칙을 세우지 않기로 판정**했다 — 2글자 이하 앵커가 **98건**
  //   (`오늘`·`친구`·`공유`·`나`·요일…)이라 하한을 걸면 정상 앵커가 무더기로 위반이 된다.
  //   길이는 판별자가 아니다. 이 건은 규칙이 아니라 **개별 교정**(더 긴 불변부로 교체) 대상이다.
  ['1e', '리포트', '3글자 내부 조각 — 정규화 넷 어디에도 안 걸린다. 개별 교정 대상(더 긴 불변부로)'],
];
export const LOOSE_ANCHOR_MAX = 1;

/**
 * ★의도적 차이(총괄 2026-11-25 결정) — [아트보드, 앵커, 컴프에는 있고 제품에는 없는 글자].
 *   이 앵커는 확인 강도(직접·간접·판정불가 = 「구현됨」)에 **세지 않고** `의도차이` 로 따로 센다. 나머지 축(선언·소스·블록 미완)은 그대로 돈다.
 *   컴프에서 그 글자가 사라지거나 앵커 선언이 없어지면 `INTENDED-STALE` 로 FAIL. ⚠️못 보는 축: 제품이 나중에 그 글자를 그리게 돼도 모른다.
 */
export const INTENDED_DIFF = [
  ['5a', '참여 코드', '수정'],   // 생일 칸의 「수정」 표시
  ['1e', '리포트', '리포트'],    // 상단 가시 제목
];
export const INTENDED_DIFF_MAX = 2;

/**
 * 정규화 규칙 적용 — 맞으면 규칙 이름, 아니면 null.
 * @param {string} a 앵커  @param {string[]} neighbors 컴프에서 **바로 뒤에 오는** 텍스트 노드들
 */
const NL = String.fromCharCode(10);
export function normalizedMatch(a, neighbors = [], on = ANCHOR_NORMALIZERS.map(([k]) => k)) {
  for (const v of I18N_VALUES) {
    if (on.includes('slot') && v.replace(/^\{[^}]*\}\S*\s*/, '') === a) return 'slot';
    if (on.includes('line') && v.split(NL).some((x) => x.trim() === a)) return 'line';
    if (on.includes('ellipsis') && v.replace(/[.…]+$/, '').trim() === a) return 'ellipsis';
    if (on.includes('join')) {
      let acc = a;
      for (const n of neighbors) { acc = `${acc} ${n}`; if (acc === v) return 'join'; }
    }
  }
  return null;
}

const allKeysStartingValue = (a) => { const out = []; for (const [v, ks] of KEY_INDEX) if (v === a) out.push(...ks); return out; };

/**
 * ★ 컴프는 **템플릿이 채워진 값**을 보여준다 — `{name}님, {day}이에요` 가 컴프엔 `민수님, 수요일이에요`.
 *   앵커에 목업 값을 쓰지 말라고 적어 뒀지만, 그 문구가 **아트보드의 첫 텍스트**면 앞에 둘 앵커가
 *   아예 없다(2a·7a 인사말이 그랬다 → 미분류로 남았다). 그래서 슬롯을 `.+` 로 두고 **전체 일치**를 본다.
 *   부분 일치는 안 쓴다 — `이에요` 같은 조각은 수십 개 값에 들어 있어 아무거나 매칭된다.
 *   목업이 바뀌면 이 앵커는 ANCHOR-STALE 로 **터진다**(조용히 넘어가지 않는다 = 의도).
 *   슬롯만으로 이뤄진 값(`{a}`)은 전부를 삼키므로 리터럴 조각 2자 이상을 요구한다.
 */
function templateKeys(anchor) {
  const out = [];
  for (const [v, ks] of KEY_INDEX) {
    if (!v.includes('{')) continue;
    const parts = v.split(/\{[^}]*\}/);
    if (!parts.some((p) => p.trim().length >= 2)) continue;
    const re = new RegExp(`^${parts.map((p) => p.replace(/[.*+?^${}()|[\]\\]/g, '\\$&')).join('.+')}$`);
    if (re.test(anchor)) out.push(...ks);
  }
  return out;
}

/** 컴프 문구가 이 소스에서 렌더되는가 — 리터럴 · t() 키 · 근사 일치(접두) 순으로. */
export function renders(src, anchor) {
  if (src.includes(anchor)) return true;
  const keys = KEY_INDEX.get(anchor) || [];
  for (const k of keys) if (new RegExp(`t\\(\\s*['"\`]${k.replace(/\./g, '\\.')}['"\`]`).test(src)) return true;
  // 컴프는 목업 값이라 i18n 과 완전 일치하지 않을 수 있다 → 값이 anchor 로 시작하는 키도 본다.
  for (const [v, ks] of KEY_INDEX) {
    if (!v.startsWith(anchor) && !anchor.startsWith(v)) continue;
    for (const k of ks) if (new RegExp(`t\\(\\s*['"\`]${k.replace(/\./g, '\\.')}['"\`]`).test(src)) return true;
  }
  // ★ 동적 키 — `t('signal.dateTemp.level.' + level)` 처럼 조립되는 호출은 **정적으로 매칭 불가**다.
  //   `따뜻함`(signal.dateTemp.level.warm)이 "아무도 안 그린다"로 잡혔던 원인이 이것이다.
  //   → 마지막 세그먼트를 뗀 **접두 네임스페이스**로 열린 호출을 찾는다.
  for (const k of templateKeys(anchor)) if (new RegExp(`t\\(\\s*['"\`]${k.replace(/\./g, '\\.')}['"\`]`).test(src)) return true;
  for (const k of [...(KEY_INDEX.get(anchor) || []), ...allKeysStartingValue(anchor)]) {
    const prefix = k.slice(0, k.lastIndexOf('.') + 1);
    if (!prefix) continue;
    if (new RegExp(`t\\(\\s*['"\`]${prefix.replace(/\./g, '\\.')}['"\`]?\\s*\\+`).test(src)) return true;
    // ★ 키를 **변수로 조립**하는 경우 — `t(` 안에 키가 아예 없다. 실제로 두 형태를 봤다:
    //     const ax = 'signal.dateChemi.axis';  …  t(`${ax}.talk`)
    //     SITUATION_HEAD = { date: { tagKey: 'couple.titleDate' } }  …  t(head.tagKey)
    //   이걸 못 보면 같은 5축 라벨이 `대화`만 bind, 나머지는 app 으로 **갈려서** 제안된다(실측).
    //   → 키 전체 또는 **2세그먼트 이상** 접두가 소스에 문자열로 있으면 렌더로 본다.
    //     (1세그먼트는 `couple` 처럼 너무 흔해 오탐이 난다.)
    if (src.includes(`'${k}'`) || src.includes(`"${k}"`)) return true;
    const ns = prefix.replace(/\.$/, '');
    if (ns.split('.').length >= 2 && (src.includes(`'${ns}'`) || src.includes(`"${ns}"`))) return true;
  }
  return false;
}
const has = (src, t) => renders(src, t);

/**
 * ★ 말단 규칙의 부작용 — `web/ui/*` · `boardView.js` 는 **labels-in 컴포넌트**다.
 *   문구를 caller(app.js)가 `t()` 로 풀어 프롭으로 넘기고, 컴포넌트 파일엔 그 키가 **없다**.
 *   (실측: ReportView.js·boardView.js 의 `t('…)` 67·59 개는 전부 JSDoc 주석이었다.)
 *   그래서 owner=bind·src=컴포넌트 로 선언하면 키 존재 검사가 전부 실패한다.
 *
 *   → 간접 판정: **그 컴포넌트를 import 하는 모듈**이 그 키를 가지면 렌더로 본다.
 *   ⚠️ 약점을 명시한다 — app.js 는 그 컴포넌트를 import 하면서 수백 개 키를 갖고 있으므로,
 *      이 축은 **bind↔app 뒤집기를 못 잡는다**(간접으로 확인된 앵커에 한해). 그래서 직접/간접을
 *      **따로 센다** — 간접 수가 곧 "이만큼은 약하게 확인됐다"는 뜻이다. 합계에 섞지 않는다.
 */
const IMPORTERS = new Map();
function importersOf(rel) {
  if (IMPORTERS.has(rel)) return IMPORTERS.get(rel);
  const base = rel.slice(rel.lastIndexOf('/') + 1);
  const out = [];
  for (const p of ['web/app.js', 'web/join.js', ...JS_UNDER_WEB]) {
    if (p === rel) continue;
    const b = readSrc(p);
    if (b && new RegExp(`from\\s+['"][^'"]*${base.replace(/\./g, '\\.')}['"]`).test(b)) out.push(p);
  }
  IMPORTERS.set(rel, out);
  return out;
}
const SRC_CACHE = new Map();
/**
 * ★시험 전용 — 소스 바이트를 잠깐 갈아 끼우고 fn 을 돈 뒤 되돌린다(뮤테이션 잠금용 · 디스크 손 0).
 *   덮을 경로가 디스크에 없으면 던진다(없는 파일을 덮으면 뮤턴트가 아무것도 안 바꾼다 = 조용한 무작동).
 */
export function __withSources(overrides, fn) {
  const saved = new Map();
  for (const [p, body] of Object.entries(overrides)) {
    if (!existsSync(join(ROOT, p))) throw new Error(`__withSources: 없는 소스 ${p}`);
    saved.set(p, SRC_CACHE.has(p) ? SRC_CACHE.get(p) : undefined);
    SRC_CACHE.set(p, body);
  }
  IMPORTERS.clear();
  try { return fn(); } finally {
    for (const [p, v] of saved) { if (v === undefined) SRC_CACHE.delete(p); else SRC_CACHE.set(p, v); }
    IMPORTERS.clear();
  }
}
/**
 * ★2026-11-23(qa M12) — JS 주석을 뺀 소스. 렌더 확인은 **하는 줄**만 본다 — 주석은 **말하는 줄**이다.
 *   실측 구멍: onboarding.js 머리 주석의 「부르는 이름」 글자 때문에 `t('onboarding.nameRow')` 를 다른 키로 바꿔도 4b 가 초록이었다.
 *   문자열(' " `) · 템플릿 `${…}` 중첩 · 정규식 리터럴 안의 `//`·`/*` 는 주석이 아니다(문자 단위 상태기계).
 *   ★모르면 터진다: 문자열·템플릿·블록 주석·정규식이 파일 끝까지 안 닫히면 던진다(조용히 반쪽 소스로 판정하지 않는다).
 *   블록 주석은 줄바꿈만 남긴다(줄 수 보존).
 */
export function stripJsComments(src, name = '(src)') {
  let out = '';
  const stack = [];          // 'tpl' | 'code' — 템플릿 안 `${` 로 들어간 코드는 'code'(brace 깊이 동반)
  let braces = [];
  let i = 0;
  let last = '';             // 마지막 의미 있는 코드 문자(정규식/나눗셈 가르기)
  let lastWord = '';
  const regexAfter = /[(,=:[!&|?{};+\-*%<>~^]/;
  const KW = new Set(['return', 'typeof', 'case', 'do', 'else', 'in', 'of', 'new', 'delete', 'void', 'throw', 'yield', 'await']);
  const n = src.length;
  const inTpl = () => stack[stack.length - 1] === 'tpl';
  while (i < n) {
    const ch = src[i];
    if (inTpl()) {
      if (ch === '\\') { out += src.slice(i, i + 2); i += 2; continue; }
      if (ch === '`') { stack.pop(); out += ch; i += 1; last = '`'; lastWord = ''; continue; }
      if (ch === '$' && src[i + 1] === '{') { stack.push('code'); braces.push(0); out += '${'; i += 2; last = '{'; lastWord = ''; continue; }
      out += ch; i += 1; continue;
    }
    if (ch === '/' && src[i + 1] === '/') { while (i < n && src[i] !== '\n') i += 1; continue; }
    if (ch === '/' && src[i + 1] === '*') {
      const end = src.indexOf('*/', i + 2);
      if (end < 0) throw new Error(`stripJsComments: ${name} 블록 주석이 안 닫힌다(@${i})`);
      out += src.slice(i, end + 2).replace(/[^\n]/g, '');
      i = end + 2; continue;
    }
    if (ch === '\'' || ch === '"') {
      let j = i + 1;
      while (j < n && src[j] !== ch) { if (src[j] === '\\') j += 1; if (src[j] === '\n') throw new Error(`stripJsComments: ${name} 문자열이 줄을 넘는다(@${i})`); j += 1; }
      if (j >= n) throw new Error(`stripJsComments: ${name} 문자열이 안 닫힌다(@${i})`);
      out += src.slice(i, j + 1); i = j + 1; last = ch; lastWord = ''; continue;
    }
    if (ch === '`') { stack.push('tpl'); out += ch; i += 1; continue; }
    if (ch === '/' && (last === '' || regexAfter.test(last) || KW.has(lastWord))) {
      let j = i + 1, cls = false;
      while (j < n) {
        const c = src[j];
        if (c === '\\') { j += 2; continue; }
        if (c === '\n') throw new Error(`stripJsComments: ${name} 정규식이 줄을 넘는다(@${i})`);
        if (c === '[') cls = true; else if (c === ']') cls = false; else if (c === '/' && !cls) break;
        j += 1;
      }
      if (j >= n) throw new Error(`stripJsComments: ${name} 정규식이 안 닫힌다(@${i})`);
      j += 1; while (j < n && /[a-z]/.test(src[j])) j += 1;
      out += src.slice(i, j); i = j; last = '/'; lastWord = ''; continue;
    }
    if (stack.length && stack[stack.length - 1] === 'code') {
      if (ch === '{') braces[braces.length - 1] += 1;
      else if (ch === '}') {
        if (braces[braces.length - 1] === 0) { stack.pop(); braces.pop(); out += ch; i += 1; last = ''; continue; }
        braces[braces.length - 1] -= 1;
      }
    }
    if (/[A-Za-z_$0-9]/.test(ch)) {
      let j = i; while (j < n && /[A-Za-z_$0-9]/.test(src[j])) j += 1;
      lastWord = src.slice(i, j); last = 'w'; out += lastWord; i = j; continue;
    }
    if (!/\s/.test(ch)) { last = ch; lastWord = ''; }
    out += ch; i += 1;
  }
  if (stack.length) throw new Error(`stripJsComments: ${name} 템플릿/\${} 가 안 닫힌다`);
  return out;
}
const CODE_CACHE = new Map();
function readCode(p) {
  const raw = readSrc(p);
  if (!CODE_CACHE.has(p) || CODE_CACHE.get(p)[0] !== raw) CODE_CACHE.set(p, [raw, stripJsComments(raw, p)]);
  return CODE_CACHE.get(p)[1];
}
function readSrc(p) {
  if (!SRC_CACHE.has(p)) SRC_CACHE.set(p, existsSync(join(ROOT, p)) ? readFileSync(join(ROOT, p), 'utf8') : '');
  return SRC_CACHE.get(p);
}
const JS_UNDER_WEB = ['web/boardView.js', ...['screens', 'ui'].flatMap((d) =>
  readdirSync(join(ROOT, 'web', d)).filter((f) => f.endsWith('.js') && !f.includes('.static.') && !f.includes('.test.'))
    .map((f) => `web/${d}/${f}`))];

/** 이 모듈이 export 하는 이름들 — 간접 판정에서 "그 컴포넌트를 실제로 호출했는가"의 기준. */
function exportsOf(rel) {
  const b = readSrc(rel);
  return [...b.matchAll(/export\s+(?:async\s+)?(?:function|const|let|class)\s+([A-Za-z_$][\w$]*)/g)].map((m) => m[1]);
}

/** `name(` 의 여는 괄호부터 짝이 맞는 닫는 괄호까지 [start,end). 문자열 안 괄호는 세지 않는다. */
function callSpans(src, name) {
  const out = [];
  const RE = new RegExp(`(?<![\\w$.])${name}\\s*\\(`, 'g');
  let m;
  while ((m = RE.exec(src))) {
    let depth = 0, q = null;
    let i = m.index + m[0].length - 1;
    for (; i < src.length; i += 1) {
      const ch = src[i];
      if (q) { if (ch === '\\') i += 1; else if (ch === q) q = null; continue; }
      if (ch === '\'' || ch === '"' || ch === '`') { q = ch; continue; }
      if (ch === '(') depth += 1;
      else if (ch === ')') { depth -= 1; if (!depth) break; }
    }
    out.push([m.index, i]);
  }
  return out;
}

/**
 * 'direct' | 'indirect' | false
 *
 * ★ 첫 구현의 간접 판정은 **아무것도 재지 않았다**(뮤테이션 M2 로 드러남): src 를
 *   `ReportView.js` → `mascot.js` 로 바꿔도 통과했다. "app.js 가 그 키를 갖고 있고 app.js 가
 *   그 모듈을 import 한다"는 조건은 app.js 가 import 하는 **모든 모듈**에 참이기 때문이다.
 *   → 조건을 죈다: 그 키의 `t()` 호출이 **src 의 export 를 호출하는 인자 안**에 있어야 한다.
 *   (`ReportView({ … coachLabels: { weekLabel: t('…') } … })` — 중첩은 괄호 짝맞춤으로 처리.)
 */
function renderedBy(srcPath, anchor, codeOnly = false) {
  /* ★2026-11-23(qa M12) — codeOnly 면 주석을 뺀 소스로 본다(readCode). 주석 글자로 「그린다」가 되던 구멍(4b)을 닫는다.
   *   ⚠️범위를 **교정 표 인정 앵커의 신 문장 확인**으로만 좁혔다. 전 앵커에 켜면(실측 2026-11-23) 행 904 중 (art,앵커) 61 묶음의 판정이
   *   바뀌고(direct → unverifiable 36 · direct → indirect 19 · BLOCK-PARTIAL 신규 3 · DECLARED-NOT-RENDERED 3(unverifiable 에서 2 · direct 에서 1))
   *   FAIL 0 → 7 이 된다
   *   — 예: 1d 「가지면 좋을 생각」 은 소스에 **주석으로만** 있다. 그건 이 회차 밖의 부채라 감독 판정으로 넘겼다.
   *   ★못 보는 축: 인정 앵커가 아닌 앵커의 렌더 확인은 여전히 주석 글자로 통과할 수 있다. */
  const read = codeOnly ? readCode : readSrc;
  if (has(read(srcPath), anchor)) return 'direct';
  const names = exportsOf(srcPath);
  if (!names.length) return false;
  let weak = false;
  for (const m of importersOf(srcPath)) {
    const b = read(m);
    if (!has(b, anchor)) continue;
    const spans = names.flatMap((n) => callSpans(b, n));
    if (!spans.length) continue;
    const keys = [...(KEY_INDEX.get(anchor) || []), ...allKeysStartingValue(anchor), ...templateKeys(anchor)];
    for (const k of keys) {
      const at = b.indexOf(`t('${k}'`);
      if (at >= 0 && spans.some(([s, e]) => at >= s && at < e)) return 'indirect';
    }
    weak = true;   // 키도 있고 호출도 하는데 인자 안이 아니다 → 변수로 조립해 넘긴 형태
  }
  /**
   * ★ 세 번째 상태를 만든 이유 — 여기서 `false`(FAIL)로 두거나 `indirect`(통과)로 두는 것 **둘 다 거짓말**이다.
   *   느슨하게 두면(첫 구현) `src` 를 `mascot.js` 로 바꿔도 통과했다 — 아무것도 안 쟀다.
   *   죄면(두 번째 구현) `const spark = {…}; renderPeopleDetail({ spark })` 처럼 **변수로 조립해 넘기는**
   *   정상 코드가 전부 FAIL 로 잡혔다. 정적으로는 데이터 흐름을 못 따라가니 판정할 수 없다.
   *   → 판정하지 않고 **모른다고 센다.** 이 앵커들의 근거는 뮤테이션 귀속이고, 그 기록은
   *     `.Lumi_doc/lumi-comp-extraction-incidents.md` 에 있다. 게이트가 검증하는 척하지 않는다.
   */
  return weak ? 'unverifiable' : false;
}

/**
 * ★ owner:'app' 인데 app.js 가 **넘기기만** 하는가 — 말단 규칙의 기계 판정.
 *   `weekLabel: t('report.coach.weekLabel')` 처럼 프롭 대입이면 노드를 만드는 건 컴포넌트다.
 *   app.js 가 직접 그리는 형태는 `el('p', cls, t('…'))` · `x.textContent = t('…')` 라 갈린다.
 *   현행 매니페스트에서 14/14 정확(전수 수동 추적으로 대조) — 오검 0.
 */
function appHandsOff(anchor) {
  const app = readSrc('web/app.js').split('\n');
  // ★ "app.js 가 직접 그린다"의 서명 — 노드를 만들거나 붙이는 형태. 이게 없으면 넘기는 것이다.
  //   처음엔 `ident: t(...)` 프롭 대입만 봤는데 `topChemi: { label: t('board.topChemi') … }`
  //   같은 **중첩 객체**를 놓쳤다(뮤테이션 M4). 형태를 열거하는 대신 **그리기 서명의 부재**로 뒤집었다.
  const isProp = (l) => !/\b(el|elm)\(|\.textContent\s*=|\.innerHTML|append(Child)?\(|createTextNode/.test(l);
  const lines = [];
  for (const k of [...(KEY_INDEX.get(anchor) || []), ...allKeysStartingValue(anchor)]) {
    const line = app.find((l) => l.includes(`t('${k}'`));
    if (line) lines.push([k, line.trim()]);
  }
  // ★ 한 문구에 키가 여럿 붙는다(`월` → `birth.monthLabel` · 요일 라벨…). **하나라도 직접 그리는
  //   형태가 있으면 플래그하지 않는다** — 안 그러면 무관한 키의 프롭 대입에 걸려 오검이 난다.
  //   (실제로 4d `월` 이 `birth.monthLabel` 에 걸렸다. 소견은 맞았지만 근거가 틀렸다 —
  //    형제 요일이 전부 bind 인데 `월` 만 app 이던 데이터 오류였다.)
  if (lines.some(([, l]) => !isProp(l))) return null;
  const hit = lines.find(([, l]) => isProp(l));
  return hit ? hit[0] : null;
}

/** owner 별 렌더 소스. bind 는 엔트리의 `src` 가 있으면 그걸 쓰고, 없으면 규약을 쓴다. */
function sourcesFor(entry, mirrorPath) {
  if (entry.owner === 'app') return ['web/app.js'];
  if (entry.owner === 'pending') return [];
  return [entry.src || mirrorPath.replace('.static.js', '.js')];
}

export function coverage(live, corrections = loadCorrections()) {
  const rows = [];
  const allCorr = corrections.flatMap((t) => t.rows);
  const approved0451 = COPY_0451_ANCHORS.map(([art, old, neu]) => ({ art, old, neu, file: '0451③' }));
  const approved0481 = COPY_0481_ANCHORS.map(([art, old, neu]) => ({ art, old, neu, file: '0481' }));
  const approved1213 = COPY_1213_ANCHORS.map(([art, old, neu]) => ({ art, old, neu, file: '1213' }));
  const consumed = new Set();   // 소비된 교정 행(객체)
  /** 수락 여부 — pending 서랍 ∪ 교정 표(구 = 앵커 · 신 = 제품 i18n 실재 · 앵커는 이미 i18n 에 없음). */
  const acceptedFor = (art, anchor) => {
    if (I18N_VALUES.includes(anchor)) return null;   // 제품이 아직 그 문장이면 교정 대상이 아니다
    const rc = allCorr.filter((r) => r.art === art && r.old === anchor);
    const hit = rc.length ? rc : [...approved0451, ...approved0481, ...approved1213].filter((r) => r.art === art && r.old === anchor);
    if (!hit.length) return null;
    if (new Set(hit.map(neuOf)).size > 1) {
      throw new Error(`교정 표 모순: ${art} "${anchor}" 의 신 문장이 ${hit.length} 행에서 갈린다 — ${hit.map((r) => `${r.file}:"${r.neu}"`).join(' · ')}`);
    }
    return hit;
  };
  const isCopyCovered = (art, anchor) => ANCHOR_COPY_PENDING.some(([a, t]) => a === art && t === anchor)
    || (acceptedFor(art, anchor) || []).some((r) => I18N_VALUES.includes(neuOf(r)));
  for (const [art, mirrorPath] of Object.entries(ART_MIRROR)) {
    const declared = BLOCKS.filter((b) => appliesTo(b, art));
    // ★ SOURCE-MISSING 은 **앵커 유무와 무관**하게 먼저 판정한다.
    //   web/screens/connection-banner.js 가 없는데 도구가 터지지 않고 0 매치로 조용히 넘어갔다.
    //   그때는 앵커가 있어서 11 FAIL 로 드러났지만, **앵커가 0개인 화면이었다면 조용히 통과**한다.
    //   "모르면 터진다" 규율의 적용점이다.
    // (1) 앵커 0개 화면을 먼저 막는다. 이게 있어야 "앵커 유무와 무관"이 자동으로 성립한다 —
    //     앵커가 없으면 어떤 축도 판정할 게 없어 무조건 조용히 통과한다.
    if (!declared.length) {
      rows.push({ art, anchor: mirrorPath, owner: '-', verdict: 'NO-ANCHOR' });
      continue;
    }
    // (2) bind 소스 실재 — **선언된 경로마다** 본다.
    //     7d 는 화면 전체가 app 소유(표시 전용 컴포넌트)라 bind 소스가 없는 게 **정상**이다.
    //     그래서 "규약 경로가 없다"가 아니라 "**bind 앵커가 있는데** 그 소스가 없다"로 판정한다.
    for (const p of new Set(declared.filter((b) => b.owner === 'bind')
      .map((b) => b.src || mirrorPath.replace('.static.js', '.js')))) {
      if (!existsSync(join(ROOT, p))) rows.push({ art, anchor: p, owner: 'bind', verdict: 'SOURCE-MISSING' });
    }

    const html = extractArtboard(live, art);
    const toks = textTokens(html);
    for (const [x, anchor, label] of INTENDED_DIFF) {
      if (x !== art) continue;
      if (!declared.some((b) => b.anchor === anchor) || !toks.some((k) => k.t === label)) {
        rows.push({ art, anchor, owner: '-', verdict: 'INTENDED-STALE', sample: label });
      }
    }
    const anchors = declared.map((b) => {
      const i = html.indexOf(`>${b.anchor}`) >= 0 ? html.indexOf(`>${b.anchor}`) : html.indexOf(b.anchor);
      return { ...b, at: i };
    });
    for (const a of anchors) {
      // ★ 앵커도 썩는다 — SOURCE 라인 범위와 같은 실패다.
      //   앵커는 컴프 텍스트이고 컴프 텍스트는 재임포트마다 바뀐다(그것도 **우리가** 바꾼다 —
      //   RC3·RC4·RC5·RC6 이 전부 카피 교정 요청이다). 앵커가 사라지면 그 블록 토큰이
      //   조용히 앞 블록에 흡수되므로, **미분류와 별개 축**으로 즉시 터뜨린다.
      if (a.at < 0) rows.push({ art, anchor: a.anchor, owner: a.owner, verdict: 'ANCHOR-STALE' });
      // 앵커는 **i18n 에 실재하는 문자열**에서 고른다(목업 값 금지의 일반형).
      //   컴프 목업만 있는 문구를 앵커로 삼으면 카피가 바뀔 때마다 썩는다. 현재 24/24 만족이라
      //   문서 권고가 아니라 강제로 둔다.
      else if (!I18N_VALUES.some((v) => v === a.anchor || v.includes(a.anchor)) && !templateKeys(a.anchor).length
        && !isCopyCovered(art, a.anchor)) {
        rows.push({ art, anchor: a.anchor, owner: a.owner, verdict: 'ANCHOR-NOT-IN-I18N' });
        // 표는 이 앵커를 안다(구 = 앵커) — 그런데 신 문장이 제품에 없다 = 제품이 안 따라왔거나 표가 틀렸다. 이유를 따로 낸다.
        const hit = acceptedFor(art, a.anchor);
        if (hit) rows.push({ art, anchor: a.anchor, owner: a.owner, verdict: 'CORRECTION-NEW-NOT-IN-I18N', sample: `${hit[0].file}: "${neuOf(hit[0])}"` });
      }
      /**
       * ★ 매칭 **강도**를 따로 센다(2026-08-06).
       *   위 검사는 `v === anchor || v.includes(anchor)` 라 **부분 문자열로도 통과**한다.
       *   즉 앵커가 i18n 의 **다른 키** 안에 우연히 들어 있어도 "있다"가 된다 —
       *   실제로 `태어난 시` 3건이 `성별·태어난 시 더하기 (선택)` 에 걸려 통과하고 있었다.
       *   통일 작업은 **새 문구를 옛 문구의 접두사로 만드는 일이 흔해서** 이 구멍이 그때 벌어진다.
       *   지금 고치면 게이트가 흔들리므로 **세고 적는다**(느슨이 줄어드는 것이 목표다).
       */
      if (a.at >= 0) {
        // 정규화 후 정확 일치 — 통과 축이지 예외가 아니다. `neighbors` 는 **컴프 문맥**(바로 뒤 텍스트 노드).
        const ti = toks.findIndex((x) => x.t === a.anchor);
        const neighbors = ti >= 0 ? toks.slice(ti + 1, ti + 3).map((x) => x.t) : [];
        var normHit = normalizedMatch(a.anchor, neighbors);
      }
      if (a.at >= 0) {
        // ★ 템플릿 앵커(`민수님, 수요일이에요` ↔ `{name}님, {day}이에요`)는 정확·부분 어느 쪽도 아니고
        //   `templateKeys()` 가 **전체 일치**로 푼다. 그걸 안 세면 "미일치"가 부풀어 오독을 부른다
        //   (첫 측정에서 3으로 나왔는데 그중 2건이 이 형태였다).
        const exact = I18N_VALUES.some((v) => v === a.anchor) || templateKeys(a.anchor).length > 0;
        /* ★2026-11-23(RC38-UX 글자 표 · 7c) — 교정 표가 인정한 앵커는 **느슨으로 세지 않는다.** 옛 문장이 i18n 에서 사라졌고
         *   인정 근거는 표(구 → 신)다. 신 문장이 옛 문장을 접두로 품는 교정(「…열려요」 → 「…열려요 · 생일을 넣은 사람만…」)이
         *   부분 문자열로 「있다」가 되면 같은 앵커가 미일치(교정 대기)와 느슨(부채) 두 축에 갈려 들어간다 — 인정 = 미일치 축이다. */
        const loose = !exact && !normHit && !isCopyCovered(art, a.anchor) && I18N_VALUES.some((v) => v.includes(a.anchor));
        rows.push({
          art, anchor: a.anchor, owner: a.owner, verdict: '_MATCH',
          sample: exact ? 'exact' : normHit ? 'norm' : loose ? 'loose' : 'none',
          note: normHit || '',
        });
      }
    }
    const found = anchors.filter((a) => a.at >= 0).sort((x, y) => x.at - y.at);
    const byText = new Map(found.map((a) => [a.anchor, a]));
    /**
     * ★ owner 는 **앵커 단위**다 — 텍스트가 명시 앵커면 그 owner 가 이기고, 아니면 직전 앵커를 따른다.
     *   `4c "전체" 3/12 · 미렌더 친구·연인·회사` 는 리스트 **항목 라벨을 app.js 가 넘기는데**
     *   블록 owner(bind)로 뭉뚱그려져 난 것이다. 앵커를 하나 더 두면 풀린다 —
     *   복합 owner 나 labelOwner 같은 특수 필드가 아니라.
     */
    const ownerOf = (text, at) => {
      if (byText.has(text)) return byText.get(text);
      let o = null;
      for (const a of found) if (a.at <= at) o = a;
      return o;
    };
    // ★ 텍스트 기준 **중복 제거** — 앵커는 문서 내 유일할 필요가 없다(반복 항목).
    const distinct = new Map();
    for (const tk of toks) if (!distinct.has(tk.t)) distinct.set(tk.t, tk.at);
    for (const [text, at] of distinct) {
      if (!ownerOf(text, at)) rows.push({ art, anchor: '(앵커 앞)', owner: '미분류', verdict: 'UNCLASSIFIED', sample: text });
    }
    for (const a of found) {
      const srcs = sourcesFor(a, mirrorPath);
      const bodies = srcs.filter((p) => existsSync(join(ROOT, p))).map((p) => readFileSync(join(ROOT, p), 'utf8'));
      /* ★2026-11-23(RC38-UX 글자 표 · 5a · 8a) — 교정 표가 인정한 앵커는 **신 문장**을 그리는지 본다. 옛 문장은 i18n 에 없어
       *   키로는 못 찾는다. ⚠️신 문장으로 바꾸는 것만으로는 주석 구멍이 안 닫혔다 — onboarding.js 머리 주석에 **신 문장** 글자가 있어
       *   4b 가 주석으로 통과했다(qa M12 · 시험 m-comment). 그 구멍은 renderedBy 가 주석 뺀 소스(readCode)를 보게 해서 닫았다.
       *   신 문장이 둘 이상(표 여러 줄)이어도 acceptedFor 가 같은 신 문장임을 이미 강제한다. */
      const drawn = isCopyCovered(art, a.anchor) && acceptedFor(art, a.anchor)
        ? [...new Set(acceptedFor(art, a.anchor).map(neuOf))]
        : [a.anchor];
      // 0451③ rows keep the same evidence strength as the original anchor; the stricter rule is for RC tables.
      const accepted = isCopyCovered(art, a.anchor) && !!acceptedFor(art, a.anchor)
        && !['0451③', '0481', '1213'].includes(acceptedFor(art, a.anchor)[0].file);
      /* ★2026-11-23(qa M12) — 인정 앵커는 **주석 뺀 소스**로 보고, 'unverifiable' 을 렌더로 치지 않는다.
       *   실측 두 길: ① onboarding.js 머리 주석의 「부르는 이름」 ② app.js 가 같은 값의 다른 키(`birth.nickname`)를 갖고
       *   mountOnboarding 을 부르기만 해도(인자 밖) 'unverifiable'(참 같은 문자열)이 나와 렌더로 셌다. 인정 행은 `_COPYACCEPTED` 로
       *   적히므로 그 'unverifiable' 은 UNVERIFIABLE_BASELINE 계수에도 안 잡혀 **완전히 안 보였다**. 시험 m-comment 가 잠근다. */
      const how = srcs.filter((p) => existsSync(join(ROOT, p)))
        .flatMap((p) => drawn.map((d) => renderedBy(p, d, accepted)))
        .find((h) => (accepted ? h === 'direct' || h === 'indirect' : Boolean(h)));
      const rendered = !!how;
      let verdict = 'OK';
      if (a.owner === 'app' && rendered) {
        const k = appHandsOff(a.anchor);
        if (k) { rows.push({ art, anchor: a.anchor, owner: a.owner, verdict: 'OWNER-IS-CONSUMER', sample: k }); continue; }
      }
      if (ANCHOR_COPY_PENDING.some(([x, t]) => x === art && t === a.anchor)) rows.push({ art, anchor: a.anchor, owner: a.owner, verdict: '_COPYPENDING' });
      else if (isCopyCovered(art, a.anchor)) {
        const hit = acceptedFor(art, a.anchor);
        for (const r of hit) consumed.add(r);
        rows.push({ art, anchor: a.anchor, owner: a.owner, verdict: '_COPYACCEPTED', sample: `${hit[0].file} → "${neuOf(hit[0])}"` });
      }
      else if (INTENDED_DIFF.some(([x, t]) => x === art && t === a.anchor)) rows.push({ art, anchor: a.anchor, owner: a.owner, verdict: '_INTENDED' });
      else if (rendered) rows.push({ art, anchor: a.anchor, owner: a.owner, verdict: '_HOW', sample: how });
      if (a.owner === 'pending' && bodies.length === 0) {
        // pending 은 bind·app 어디에도 없어야 한다.
        const all = ['web/app.js', mirrorPath.replace('.static.js', '.js')]
          .filter((p) => existsSync(join(ROOT, p))).map((p) => readFileSync(join(ROOT, p), 'utf8'));
        if (all.some((b) => has(b, a.anchor))) verdict = 'PENDING-BUT-SHIPPED';
      } else if (!rendered) verdict = 'DECLARED-NOT-RENDERED';
      rows.push({ art, anchor: a.anchor, owner: a.owner, verdict });

      // ★ 블록 내부 100% 규칙 — 앵커만 보면 **중간 앵커 누락**을 못 잡는다.
      //   앵커를 지워도 토큰이 앞 블록에 흡수돼 미분류 0 으로 통과했다(뮤테이션으로 발견).
      //   대상은 **i18n 에 실재하는 라벨만**이다. 전체 토큰으로 재면 목업 값(민수·86·남/여)이
      //   섞여 분수가 25~100% 로 흩어지고 **임계값이 존재하지 않는다**(실측 후 기각).
      //   라벨로 좁히면 24블록 중 20이 100% 로 갈렸고, 남은 4건은 전부 원인이 규명됐다 →
      //   "non-pending 블록은 100%" 를 규칙으로 세울 수 있다.
      if (a.owner === 'pending' || verdict !== 'OK' || isCopyCovered(art, a.anchor)) continue;
      const end = found[found.indexOf(a) + 1] ? found[found.indexOf(a) + 1].at : Infinity;
      // 이 블록에 **귀속된** 라벨만(명시 앵커로 다른 owner 에 넘어간 것은 제외) · 텍스트 중복 제거.
      const labels = [...distinct].filter(([t, at]) => at >= a.at && at < end && KEY_INDEX.has(t))
        .filter(([t, at]) => ownerOf(t, at) === a).map(([t]) => ({ t }));
      const missed = labels.filter((x) => !srcs.some((p) => renderedBy(p, x.t)));
      if (missed.length) {
        rows.push({
          art, anchor: a.anchor, owner: a.owner, verdict: 'BLOCK-PARTIAL',
          sample: `${labels.length - missed.length}/${labels.length} · 미렌더 ${missed.slice(0, 3).map((x) => `"${x.t}"`).join(' ')}`,
        });
      }
    }
  }
  // 표 읽기 절대수 — 소비(인정)와 비소비를 세어 찍는다(목록이 개수다).
  const keyRows = allCorr.filter((r) => Object.hasOwn(ART_MIRROR, r.art));
  rows.push({ verdict: '_CORR_STATS', stats: {
    files: corrections.length,
    byKind: Object.fromEntries(['rows', 'new-only', 'no-table'].map((k) => [k, corrections.filter((t) => t.kind === k).length])),
    rows: allCorr.length, keyRows: keyRows.length, accepted: allCorr.filter((r) => consumed.has(r)).length, unconsumed: allCorr.filter((r) => !consumed.has(r)).length,
  } });
  return rows;
}

/**
 * 등급 분리 — **통과 조건은 "미분류 0"**이다.
 *   FAIL  미분류 · 앵커 소실 · 선언과 소스 불일치 → 매니페스트나 코드가 틀렸다(우리가 고칠 것)
 *   WARN  pending 인데 이미 구현됨 → **컴프 라벨이 낡은 것**이라 우리 쪽에서 못 닫는다.
 *         RC 로 라벨 제거를 요청해야 하고, 그때까지 게이트를 영구히 빨갛게 두면 안 된다.
 *         대신 개수를 항상 찍어 잊히지 않게 한다(= 편입 대기열의 반대 방향 불일치).
 */
/**
 * ★ 판정불가 상한 — 그대로 두면 **도피처**가 된다(애매하면 판정불가로 미는 경로).
 *   늘어나면 FAIL · 줄어드는 건 자유. golden 린트의 레거시 베이스라인과 성격이 다르다:
 *   저건 소급 금지라 상한이 고정이고, 이건 **줄어야 하는 부채**다.
 *   늘릴 수밖에 없는 코드 패턴을 만나면 숫자만 올리지 말고
 *   `.Lumi_doc/lumi-comp-extraction-incidents.md` 에 **무엇이 정적 추적을 끊었는지** 한 줄 남겨라.
 */
export const UNVERIFIABLE_BASELINE = 12;

/**
 * `summarize().counts` 의 **키 집합 SSOT**(2026-08-20 · 지시 0056 조건 1ⓑ).
 * ★**읽는 쪽이 이걸로 검증한다** — `qa-gate` 가 `counts["미분류"]` 처럼 색인으로 읽는데,
 *   여기서 이름을 바꾸면 저쪽은 **조용히 `undefined`** 가 됐다(`0055` 가 센 19건 중 8건이 이 객체다).
 * ★그리고 **객체를 이 배열에서 만든다** — 목록과 실물이 갈라지면 계약이 장식이 된다.
 */
export const SUMMARY_KEYS = Object.freeze(['bind', 'app', 'pending', '미분류', '앵커소실', '앵커총수',
  '직접', '간접', '판정불가', '카피동기화대기', '의도차이', '정확일치', '정규화일치', '느슨일치', '미일치']);

export function summarize(rows) {
  // 앵커소실은 **미분류와 별개 카운터**다 — 두 수치가 섞이면 원인이 안 갈린다.
  const c = Object.fromEntries(SUMMARY_KEYS.map((k) => [k, 0]));
  const fails = [], warns = [];
  let corrStats = null;
  const acceptedKeys = [];
  for (const r of rows) {
    if (r.verdict === '_CORR_STATS') { corrStats = r.stats; continue; }
    if (r.verdict === '_COPYACCEPTED') { acceptedKeys.push(`${r.art}|${r.anchor}`); continue; }
    if (r.verdict === 'CORRECTION-NEW-NOT-IN-I18N') {
      fails.push(`${r.art} 교정 표가 앵커 "${r.anchor}" 를 고치라는데 신 문장이 제품 i18n 에 없다 — ${r.sample} (제품이 안 따라왔거나 표가 틀렸다)`);
      continue;
    }
    if (r.verdict === 'UNCLASSIFIED') { c['미분류'] += 1; fails.push(`${r.art} 미분류 텍스트: "${r.sample}"`); continue; }
    // 확인 강도는 **따로** 센다 — 간접(=caller 에 키가 있고 src 를 import)은 bind↔app 뒤집기를 못 잡는다.
    if (r.verdict === '_MATCH') { c[{ exact: '정확일치', norm: '정규화일치', loose: '느슨일치', none: '미일치' }[r.sample]] += 1; continue; }
    if (r.verdict === '_COPYPENDING') { c['카피동기화대기'] += 1; continue; }
    if (r.verdict === '_INTENDED') { c['의도차이'] += 1; continue; }
    // 앵커 행이 아니라 등재 자체의 점검 — 앵커 카운트에 넣지 않는다.
    if (r.verdict === 'INTENDED-STALE') {
      fails.push(`${r.art} 의도적 차이 등재가 낡았다: 앵커 "${r.anchor}" · 컴프 글자 "${r.sample}" — 선언이나 컴프 글자가 없다`);
      continue;
    }
    if (r.verdict === '_HOW') { c[{ direct: '직접', indirect: '간접', unverifiable: '판정불가' }[r.sample]] += 1; continue; }
    // BLOCK-PARTIAL 은 앵커 행이 아니라 **추가 소견**이라 앵커 카운트에 넣지 않는다(이중 계수 방지).
    if (r.verdict !== 'BLOCK-PARTIAL') { c['앵커총수'] += 1; if (r.owner in c) c[r.owner] += 1; }
    if (r.verdict === 'ANCHOR-STALE') {
      c['앵커소실'] += 1;
      fails.push(`${r.art} 앵커 소실: "${r.anchor}" — 컴프가 바뀌었다(라인 범위와 같은 부류)`);
    }
    if (r.verdict === 'ANCHOR-NOT-IN-I18N') fails.push(`${r.art} 앵커 "${r.anchor}" — i18n 에 없다(컴프 목업만 있는 문구는 앵커 금지)`);
    if (r.verdict === 'NO-ANCHOR') fails.push(`${r.art} 앵커 0개(${r.anchor}) — 판정할 게 없어 조용히 통과한다`);
    if (r.verdict === 'SOURCE-MISSING') fails.push(`${r.art} bind 소스 부재: ${r.anchor} — 규약 경로가 없으면 src 로 명시하거나 owner 를 고쳐라`);
    if (r.verdict === 'DECLARED-NOT-RENDERED') fails.push(`${r.art} "${r.anchor}" — ${r.owner} 선언인데 그 소스에 없다`);
    if (r.verdict === 'OWNER-IS-CONSUMER') fails.push(`${r.art} "${r.anchor}" — app 선언이지만 app.js 는 \`${r.sample}\` 를 프롭으로 **넘기기만** 한다. 노드를 만드는 컴포넌트를 src 로 지목해라(말단 규칙)`);
    if (r.verdict === 'BLOCK-PARTIAL') fails.push(`${r.art} "${r.anchor}" 블록 미완 — ${r.sample}`);
    if (r.verdict === 'PENDING-BUT-SHIPPED') warns.push(`${r.art} "${r.anchor}" — pending 인데 이미 구현됨 → 컴프 라벨 제거 RC 대상`);
  }
  /**
   * ★ 두 축은 **지금 같은 집합을 가리키지만 정의가 다르다.**
   *   · 앵커 미일치      = 앵커 문자열이 **i18n 에 없다**(제품이 앵커를 바꾸면 이쪽만 는다)
   *   · 카피동기화 대기  = **컴프가 제품을 안 따라왔다**(컴프가 뒤처지면 이쪽만 는다)
   *   같아 보인다고 합치지 않는다 — 같은 것을 쓰는 두 검사는 하나의 검사다(2026-08-06 조항).
   *   갈리는 것이 정상이고, **어느 쪽이 늘었는지가 처방을 정한다** → 차집합을 방향과 함께 출력한다.
   */
  const noneSet = new Set(rows.filter((r) => r.verdict === '_MATCH' && r.sample === 'none').map((r) => `${r.art}|${r.anchor}`));
  const pendSet = new Set([...ANCHOR_COPY_PENDING.map(([a, t]) => `${a}|${t}`), ...acceptedKeys]);
  const onlyNone = [...noneSet].filter((x) => !pendSet.has(x));
  const onlyPend = [...pendSet].filter((x) => !noneSet.has(x));
  const loose = rows.filter((r) => r.verdict === '_MATCH' && r.sample === 'loose').map((r) => `${r.art}|${r.anchor}`);
  const looseKnown = new Set(LOOSE_ANCHOR_KNOWN.map(([a, t]) => `${a}|${t}`));
  const looseNew = [...new Set(loose)].filter((x) => !looseKnown.has(x));
  if (looseNew.length) {
    fails.push(`느슨 매칭 미등재 ${looseNew.length}건 — ${looseNew.join(' · ')}`
      + ' (부분 문자열로만 통과한다 · 정확 일치로 바꾸거나 사유와 함께 등재해라)');
  }
  if (c['정규화일치'] > NORMALIZED_EXACT_MAX) {
    fails.push(`정규화-정확 ${c['정규화일치']} > 상한 ${NORMALIZED_EXACT_MAX}`
      + ' — 컴프와 제품의 텍스트 분할이 새로 어긋났다. 통과가 아니라 보고 대상이다(어느 앵커인지 확인해라)');
  }
  if (LOOSE_ANCHOR_KNOWN.length > LOOSE_ANCHOR_MAX) {
    fails.push(`느슨 등재 ${LOOSE_ANCHOR_KNOWN.length} > 상한 ${LOOSE_ANCHOR_MAX} — 예외는 줄어야 하는 부채다`);
  }
  if (INTENDED_DIFF.length > INTENDED_DIFF_MAX) {
    fails.push(`의도적 차이 등재 ${INTENDED_DIFF.length} > 상한 ${INTENDED_DIFF_MAX} — 총괄 결정 없이 늘리지 마라`);
  }
  if (c['판정불가'] > UNVERIFIABLE_BASELINE) {
    fails.push(`판정불가 ${c['판정불가']} > 상한 ${UNVERIFIABLE_BASELINE} —`
      + ' 정적 추적을 끊은 코드 패턴을 incidents.md 에 적고 상한을 올려라(숫자만 올리지 마라)');
  }
  return { counts: c, fails, warns, axisDelta: { onlyNone, onlyPend }, corrections: corrStats && { ...corrStats, acceptedKeys } };
}

/**
 * `--suggest <아트보드…>` — 앵커 **후보**를 뽑는다(생성물은 이 목록뿐 · 매니페스트는 손이 쓴다).
 *
 * 250개를 손으로 고르는 건 사람이 할 일이 아니지만, `owner` 판단은 사람 몫이다. 그래서 갈랐다.
 * 후보 = 컴프 텍스트 ∩ i18n 실재 값 → **ANCHOR-NOT-IN-I18N 부류가 집필 시점에 원천 차단**된다
 * (게이트에서 잡는 것보다 싸다).
 *
 * 출현 횟수를 같이 찍는다 — **2회 이상이면 리스트 렌더이거나 앵커로 부적합**하다.
 */
export function suggest(live, art) {
  const html = extractArtboard(live, art);
  const toks = textTokens(html);
  const seen = new Map();
  for (const tk of toks) {
    if (!KEY_INDEX.has(tk.t)) continue;
    const e = seen.get(tk.t) || { n: 0, at: tk.at, keys: KEY_INDEX.get(tk.t) };
    e.n += 1;
    seen.set(tk.t, e);
  }
  return [...seen].map(([t, e]) => ({ text: t, count: e.n, at: e.at, keys: e.keys }))
    .sort((a, b) => a.at - b.at);
}

if (process.argv[2] === '--suggest') {
  const live = readFileSync(LIVE, 'utf8');
  for (const art of process.argv.slice(3)) {
    console.log(`\n══ ${art} — 앵커 후보(컴프 텍스트 ∩ i18n)`);
    for (const s of suggest(live, art)) {
      const flag = s.count > 1 ? `  ← ${s.count}회(리스트 렌더? 앵커 부적합)` : '';
      console.log(`  { art: '${art}', anchor: '${s.text}', owner: '?' },  // ${s.keys[0]}${flag}`);
    }
  }
  process.exit(0);
}

if (isMain(import.meta.url)) {
  const live = readFileSync(LIVE, 'utf8');
  const rows = coverage(live);
  const { counts, fails, warns, axisDelta, corrections } = summarize(rows);
  for (const r of rows.filter((x) => !['OK', 'UNCLASSIFIED', '_HOW', '_CORR_STATS'].includes(x.verdict))) {
    console.log(`  ${r.verdict.padEnd(22)} ${r.art} · ${r.anchor} (${r.owner})`);
  }
  console.log(`\n앵커 ${counts['앵커총수']} · bind ${counts.bind} / app ${counts.app} / pending ${counts.pending}`
    + ` / 미분류 ${counts['미분류']} / 앵커소실 ${counts['앵커소실']}`);
  console.log(`앵커 ${counts['앵커총수']} = 정확 ${counts['정확일치']} · 정규화-정확 ${counts['정규화일치']}(규칙 ${ANCHOR_NORMALIZERS.length}종)`
    + `/${NORMALIZED_EXACT_MAX} · **느슨 ${counts['느슨일치']}/${LOOSE_ANCHOR_MAX}** · 미일치 ${counts['미일치']}`
    + `  [합 ${counts['정확일치'] + counts['정규화일치'] + counts['느슨일치'] + counts['미일치']}]`);
  const { onlyNone, onlyPend } = axisDelta;
  console.log(`축 차집합 — 미일치만 ${onlyNone.length}${onlyNone.length ? ` (${onlyNone.join(' · ')} → 제품이 앵커를 바꿨다)` : ''}`
    + ` · 카피대기만 ${onlyPend.length}${onlyPend.length ? ` (${onlyPend.join(' · ')} → 앵커는 푸는데 컴프가 뒤처짐)` : ''}`
    + `  ※ 지금 같은 집합이어도 **정의가 다르다**(합치지 않는다)`);
  console.log(`확인 강도 — 직접 ${counts['직접']} / 간접 ${counts['간접']}(호출 인자 안에서 확인)`
    + ` / **판정불가 ${counts['판정불가']}/${UNVERIFIABLE_BASELINE}(상한)**(변수로 조립해 넘김 — 정적으로 못 따라간다 · 근거는 뮤테이션 귀속)`
    + ` · 카피동기화 대기 ${counts['카피동기화대기']}/${ANCHOR_COPY_PENDING.length}(컴프 미동기화 · RC 대기)`
    + ` · 의도적 차이 ${counts['의도차이']}/${INTENDED_DIFF_MAX}(총괄 결정 · 「구현됨」에서 뺌)`);
  console.log(`교정 표 읽기 — 파일 ${corrections.files}(행 표 ${corrections.byKind.rows} · 신만 ${corrections.byKind['new-only']} · 표지 없음 ${corrections.byKind['no-table']})`
    + ` · 줄 ${corrections.rows}(아트보드 키 ${corrections.keyRows}) · 인정 ${corrections.accepted}(${corrections.acceptedKeys.join(' · ') || '-'})`
    + ` · 비소비 ${corrections.unconsumed}(구 칸이 선언 앵커 문장이 아닌 줄 — 걸음·슬롯·설명·이미 합쳐진 줄)`);
  for (const f of fails) console.log(`  FAIL ${f}`);
  for (const w of warns.slice(0, 12)) console.log(`  WARN ${w}`);
  console.log(fails.length ? `\n${fails.length} FAIL · ${warns.length} WARN` : `\n통과 — 미분류 0 · ${warns.length} WARN`);
  process.exit(fails.length ? 1 : 0);
}
