/**
 * **라이브 `incoming/` 의 로컬 자리** — 정본 밖으로 온 디자인 파일(2026-09-28 · 지시 `0309 §9-4 (b)`).
 *
 * ★**왜** — designer 는 정본(`Lumi v2 구조.dc.html`)을 **다시 못 쓴다**(`lumi-design-studio` §쓰기 · 256 KiB 캡).
 *   새 판은 라이브 `incoming/<REQ>-*.dc.html` 로 **따로** 온다(첫 실물 `RC16-D` 두 파일). 병합 전까지는
 *   그것도 정본 ①의 일부다. 그런데 도구들은 정본 두 파일만 봤다 — **`incoming/` 은 어느 자에도 안 걸렸다.**
 *   ⇒ 로컬 자리 `_comp-import/incoming/` 과 **등재표**를 여기 **한 곳**에 둔다(잎 모듈 · 사본 0).
 *   읽는 쪽: `comp-reimport --incoming`(가져오기 회계) · `request-probe`(니들 원천) ·
 *   `comp-coverage-matrix`(아트보드 축) · `measure/0301-tokens-v2-gen`(7i 이어 판) · `measure/0301-comp-text-diff`(카피 예외) ·
 *   `measure/0253-comp-binding`(걸음 슬롯 축 · 여섯째 · `0330 §2-4` — ⚠️라우트 축은 incoming 판을 **안 본다**고 출력에 적고 수로 잠근다).
 *
 * ★**가져오기는 이 모듈이 안 한다** — MCP(`mcp__claude_design__list_files`/`read_file`)는 **메인/에이전트가** 부르고
 *   받은 바이트를 디스크에 놓는다(`comp-reimport.mjs` 머리 ①~④ 와 같다). 이 모듈은 **놓인 것을 검증·회계**한다:
 *   라이브 목록(`_listing.json` · 크기·etag)과 디스크 바이트가 같은가 · **모르는 파일이면 터진다**.
 *
 * ⚠️**안 보는 것**: 그림·배치(글자와 마크업 개수만) · 라이브가 **지금도** 그 etag 인가(목록을 받은 순간까지만) ·
 *   교정 표의 줄이 **서술형**이면 정본 글자와 댈 수 없다(`exceptionStatus` 가 「대조 불가」로 **센다**).
 */
import { readFileSync, existsSync, readdirSync } from 'node:fs';
import { createHash } from 'node:crypto';
import { fileURLToPath } from 'node:url';
import { dirname, join, normalize } from 'node:path';
import { ARTBOARD_ID_BODY, elementEnd } from './comp-mirror-diff.mjs';

const ROOT = normalize(join(dirname(fileURLToPath(import.meta.url)), '..'));
export const INCOMING_REL = '_comp-import/incoming';
/** 라이브 목록 영수증 — `list_files` 결과(크기·etag)를 받은 쪽이 적는다. ⛔등재표 밖에서 `incoming/` 에 있어도 되는 **유일한** 파일. */
export const LISTING = '_listing.json';

/* ★CN2(2026-11-16 · 감독 `0434 §3-1`) — 갈음 칸 선언의 **근거 줄**(`판정서번호:줄` · 그 판정서의 그 줄이 칸을 고치라고 한 자리 · 예 `0432:102`).
 *   ⚠️꼴만 본다(`cellBasisCheck`) — 이 도구는 **감독 문서를 읽지 않는다**(읽으면 이 모듈을 import 하는 시험 17 개가 `supervisor-readers` 의 간접 독자 목록(59)에 새로 오른다 ·
 *   그 목록은 지금 값으로 잠겨 있다). 그 줄이 정말 그 칸을 말하는지는 이 도구가 안 본다(근거는 사람이 읽는 인용이다). */
const SUP_0432 = '0432';
const BASIS_LIST = SUP_0432 + ':102'; /* §4-2 1 — 통합본 판마다 「고칠 칸」 목록 */
const BASIS_BIGTEXT = SUP_0432 + ':85'; /* ② 큰 글자 — 2a · 7e(전폭 단일 버튼) */
const BASIS_B5_1 = SUP_0432 + ':86'; /* ③ B-5 ① 위계 */
const BASIS_B5_2 = SUP_0432 + ':87'; /* ③ B-5 ② 라벨 */
const BASIS_B5_3 = SUP_0432 + ':88'; /* ③ B-5 ③ 탭 */
const BASIS_B5_4 = SUP_0432 + ':89'; /* ③ B-5 ④ 순서 */
const BASIS_B5_5 = SUP_0432 + ':90'; /* ③ B-5 ⑤ 스위치 */
const BASIS_CAPTION = SUP_0432 + ':91'; /* ④ 7e 캡션색 */
const BASIS_RECITAL = SUP_0432 + ':84'; /* ① 22c 한 장 낭독 */
const BASIS_ROWRULE = SUP_0432 + ':103'; /* §4-2 2 — 22d · 22f 행 규칙 */
const BASIS_OPEN = SUP_0432 + ':92'; /* ⑤ 개봉 틀(22h) */
/* ★IM2(2026-11-16 · 감독 `0434 §6-3 · §6-5`) — RC37-Z(Codex 4회차)가 고친 칸의 근거 줄. */
const SUP_0434 = '0434';
const BASIS_AGG_LINE = SUP_0434 + ':119'; /* §6-3 표 — 집계 줄 다섯(22c · 22h 판 안 「셋이 화(火)예요」 6 · 4 자리를 이 줄로) */
const BASIS_TITLES = SUP_0434 + ':120'; /* §6-3 표 — 14d 제목 다섯(26 px · 두 줄 · LF) */
const BASIS_COMPOSITION = SUP_0434 + ':122'; /* §6-3 — 14d 구성 줄 「{total}명 중 {n}명이에요」 · 캡션 줄 삭제(0433 그대로) */

/**
 * ★**등재표** — 여기 없는 파일이 `incoming/` 에 있거나 라이브 목록에 있으면 **터진다**.
 *   `boards`·`copyRows` 는 **도착 판의 절대수**(`audit-r3.txt` · 감독 수락 `0309 §9-3`) — 실측이 다르면 문제로 낸다.
 *   `canon` = 이 파일이 **어느 정본의 부분**인가(병합 전까지 그 정본 ①에 딸린다).
 */
export const INCOMING_KNOWN = Object.freeze([
  Object.freeze({ file: 'RC16-D-today-steps.dc.html', req: 'RC16-D', role: 'boards', canon: 'live-Lumi-v2.dc.html',
    boards: Object.freeze(['8a', '8b', '8c', '8d', '8e', '8f']) }),
  Object.freeze({ file: 'RC16-D-copy.dc.html', req: 'RC16-D', role: 'copy', canon: 'live-Lumi-v2.dc.html',
    copyRows: 20 }),
  /* ★RC17-E(2026-09-28 · 감독 수락 `0311 §12` · 반려 1회 · 가져오기 `§12-4 1`) — 9a 반응 뒤 「다음」 · 9b 뽑은 뒤 「다음」 ·
   *   9c 대운 한 줄(성별 모름 · 시각 모름) · 9d 보드 얼굴 줄 n=3·4 · 교정 표 7행(`§12-3`). 절대수 = designer r3 `audit-r3.raw.txt`. */
  Object.freeze({ file: 'RC17-E-steps.dc.html', req: 'RC17-E', role: 'boards', canon: 'live-Lumi-v2.dc.html',
    boards: Object.freeze(['9a', '9b', '9c', '9d']) }),
  Object.freeze({ file: 'RC17-E-copy.dc.html', req: 'RC17-E', role: 'copy', canon: 'live-Lumi-v2.dc.html',
    copyRows: 7,
    /* ★★**행마다 대상 판**(`0311 §12-3 ⓒ` · `§12-4 4`) — 8b·8e 행의 대상은 정본이 아니라 `RC16-D-today-steps` 다
     *   (정본에는 8b·8e 판이 **없다** · 정본 글자에서만 찾으면 「없음」으로 떨어진다). 경로는 `_comp-import/` 기준.
     *   `attr` = 구 칸이 **글자 노드가 아니라 스타일 값·서술**이라 글자로 대지 않는 줄(사유를 적는다 · 세어 찍는다).
     *   ⛔여기 없는 줄이 표에 있거나 표에 없는 줄이 여기 있으면 **던진다**(`rowTargetStatus`). */
    rowTargets: Object.freeze({
      '7e ③ 머리': Object.freeze({ target: 'live-Lumi-v2.dc.html' }),
      /* ★「없음」 등재(`0311 §12-3` 「막히면 등재」) — 구 칸 「年柱 · 月柱 · 日柱 · 時柱」은 **네 카드의 라벨 나열**이다.
       *   정본 4d 에서 넷은 각 카드에 **따로** 선다(사이에 기둥 값 노드) ⇒ 이음 자로 안 맞는다. ⛔나열 원소를 하나씩 찾는 자로
       *   넓혀 초록을 만들지 않는다 — 원소 수는 관측으로만 찍는다(4/4). */
      '4d ② 기둥 카드 라벨': Object.freeze({ target: 'live-Lumi-v2.dc.html',
        absentWhy: '구 칸이 네 카드 라벨의 나열 — 정본 4d 에서 넷이 따로 선다(이웃 노드가 아니다) · 원소 관측 4/4' }),
      '4d ② 반응 카드 라벨': Object.freeze({ target: 'live-Lumi-v2.dc.html' }),
      '8e ① 「어떻게 봤나」 배지 줄': Object.freeze({ target: 'incoming/RC16-D-today-steps.dc.html' }),
      '8b 한 문장 카드': Object.freeze({ target: 'incoming/RC16-D-today-steps.dc.html',
        attr: '구 칸 「padding:26px 22px」 = 스타일 값(글자 노드가 아니다) · 신 칸 = 토큰 서술' }),
      '7g 흐린 이름': Object.freeze({ target: 'live-Lumi-v2.dc.html',
        attr: '구 칸 「opacity .5 글자」 = 스타일 서술(글자 노드가 아니다) · 신 칸 = 토큰 서술' }),
      '8e ② 「어떻게 봤나」 배지 줄': Object.freeze({ target: 'incoming/RC16-D-today-steps.dc.html' }),
    }) }),
  /* ★RC18-F(2026-09-28 · 감독 수락 `0313 §12` · 반려 1회 · 가져오기 `§12-3 1`) — 10a 걸음 ① 초대(4a 이어) ·
   *   10b 수정구 ② 반응(4c 이어 · 두 짝 + 틀 {layer}) · 10c 걸음 ③ 뽑기 전·뒤(5a ①·9b 이어 · 카드 뜻 칸) ·
   *   copy 파일 = 10d(7j 이어 **토큰 표** · 생성기가 읽는다) — ★카피 교정 행 **0**(브리프 §4 · 머리 주석이 스스로 말한다).
   *   ⇒ `copyRows: 0` · `rowTargets: {}`(빈 등재 = 옛 자로 떨어지지 않는다 · 줄이 생기면 `rowTargetStatus` 가 던진다). */
  Object.freeze({ file: 'RC18-F-steps.dc.html', req: 'RC18-F', role: 'boards', canon: 'live-Lumi-v2.dc.html',
    boards: Object.freeze(['10a', '10b', '10c']) }),
  Object.freeze({ file: 'RC18-F-copy.dc.html', req: 'RC18-F', role: 'copy', canon: 'live-Lumi-v2.dc.html',
    copyRows: 0, rowTargets: Object.freeze({}) }),
  /* ★RC19-G(2026-09-29 · 감독 수락 `0315 §11` · 반려 0 · 가져오기 `§11-3 1`) — 11a 걸음 ① 초대(10a 이어 · 머리 요약 줄
   *   값 = `{interp}` 하나 · 두 줄까지 접힘 · 말줄임 0). ⚠️v1 정본의 11a~11e 와 **다른 파일**(머리 주석이 스스로 말한다).
   *   copy 파일 = 10d(RC18-F-copy) 교정 표 **한 행**(band-soft 「쓰는 자리 · 요소」 칸만) — 대상 판 10d 는 정본이 아니라
   *   `incoming/RC18-F-copy` 에 있다. 구·신 칸 둘 다 괄호 서술이라 글자로 대지 않는다(`대조 불가` 로 센다).
   *   ★이 표는 생성기(`measure/0301-tokens-v2-gen` · `mode:'replace'`)가 **글자 칸 교정**으로 읽는다(§11-3 2). */
  Object.freeze({ file: 'RC19-G-steps.dc.html', req: 'RC19-G', role: 'boards', canon: 'live-Lumi-v2.dc.html',
    boards: Object.freeze(['11a']) }),
  Object.freeze({ file: 'RC19-G-copy.dc.html', req: 'RC19-G', role: 'copy', canon: 'live-Lumi-v2.dc.html',
    copyRows: 1,
    rowTargets: Object.freeze({
      '10d band-soft 쓰는 자리 · 요소': Object.freeze({ target: 'incoming/RC18-F-copy.dc.html' }),
    }) }),
  /* ★RC20-H(2026-09-30 · 감독 수락 `0328 §15` · 반려 1 · K3 0 · 가져오기 `§15-1 1`) — **파일 하나**(copy 파일 없음 ·
   *   교정 표 0 ⇒ 카피 예외 새 행 0). 12a = 5b 이어 판(궁합 걸음 ②③ 카드 틀 · 틀 라벨 「나」·`{상대 이름}` · 틀 안
   *   `{cardMeaning}` 한 줄 · ② = 상대 틀 ← · ③ = 나 틀 → = 07장 §1-b) · 12b = 궁합 면 걸음이 빠진 판의 안내 한 줄
   *   (`{coupleNull}` · 머리 = ‹ · 궁합 · 관계 칩 · `{precisionNote}` 캡션 한 줄). 절대수 = designer r2 `audit.raw.txt`. */
  Object.freeze({ file: 'RC20-H-couple.dc.html', req: 'RC20-H', role: 'boards', canon: 'live-Lumi-v2.dc.html',
    boards: Object.freeze(['12a', '12b']) }),
  /* ★RC21-I(2026-10-01 · director MCP 직접 쓰기 r1 반려 1 → r2 수락 · `0332 §9`·`§10` · 가져오기 `§10-2 D1`) — **판 여섯**
   *   (13a = 12a ② 이어 판(레일↔질문 간격 16 하나) · 13b = 7e ④ 이어 판(걸음 ① 굴린 뒤 · 주사위 눈 다섯 · 라벨 「끌림」)
   *   · 13c = 12a ③ 정방향 이어 판(두 짝 새 라벨 — 걸음 이름 + 「풀이」) · 13d = 4e 이어 판(드러내기 세 상태 · r2 에서
   *   `{story}` 를 `{understand}` 뒤로 · 배지 줄 = 8f 라벨 「나의 오늘」 그대로) · 13e = 7e ① 이어 판(태어난 시 = 시
   *   단위 0..23 · 분 칸 지움 · 「몰라요」 1급 · 성별 칸 K-011 답 전 그대로) · 13f = 7j 이어 표(입력 글자 크기 토큰))
   *   + **copy 파일**(교정 표 20 행 · 라벨 다섯 = 09장 §2-e 라벨 줄 정정 · `data-new` 는 글자만(C1 해석 행 = 빈 칸 ·
   *   7e 행 = 「시」) · 설명은 `title` 속성 + 표 아래 `data-role="note"` 1(슬롯 축 자(CB4)는 `role:'boards'` 만 읽어
   *   이 note 와 copy 파일 전체가 그 축 밖이다 — 사본 0 · 별도 단언 불요). 절대수 = 디자이너 `check-r2.json`
   *   r2 값(couple sha256 `46bc60ae…` · copy sha256 `8356c932…` · copy dataNewCount 20). */
  Object.freeze({ file: 'RC21-I-couple.dc.html', req: 'RC21-I', role: 'boards', canon: 'live-Lumi-v2.dc.html',
    boards: Object.freeze(['13a', '13b', '13c', '13d', '13e', '13f']) }),
  /* ★교정 표 10 고유 줄(20 행 · 짝마다 구 · 신) — 대상 판: C1~C4·5b·4e(②③)·7e(①)는 **정본**에 있다 ·
   *   12a·12b 는 정본에 없다 — `incoming/RC20-H-couple.dc.html` 에 있다(0328 §15-1 1). */
  Object.freeze({ file: 'RC21-I-copy.dc.html', req: 'RC21-I', role: 'copy', canon: 'live-Lumi-v2.dc.html',
    copyRows: 20,
    rowTargets: Object.freeze({
      /* ★C1~C4 = 정본 turn-2 스펙 배지 `<span id="C…">`(v2 `<div id>` 판이 아니다) — 판 자 대신 **스펙 섹션**(배지의 조부모 div)
       *   텍스트 노드로 잰다(`specSectionTextNodes` · qa G3). ⚠️옛 사유 「같은 라벨은 5b·4e·12a 가 잰다」는 반만 참이었다 —
       *   C1 「발견 · 끌림」 · C2 「발견 · 긴장」 · C3 「발견 · 요즘 관계」 · C1 해석 → 「」 넷은 짝 줄이 없다(5b·12a 는 「신호 · …」). */
      'C1': Object.freeze({ target: 'live-Lumi-v2.dc.html', idShape: 'span',
        idShapeWhy: '`<span id="C1">` turn-2 스펙 배지(궁합 · 걸음 1) — v2 판이 아니라 스펙 섹션(배지 조부모 div)에서 잰다' }),
      'C2': Object.freeze({ target: 'live-Lumi-v2.dc.html', idShape: 'span',
        idShapeWhy: '`<span id="C2">` turn-2 스펙 배지(궁합 · 걸음 2) — 스펙 섹션에서 잰다' }),
      'C3': Object.freeze({ target: 'live-Lumi-v2.dc.html', idShape: 'span',
        idShapeWhy: '`<span id="C3">` turn-2 스펙 배지(궁합 · 걸음 3) — 스펙 섹션에서 잰다' }),
      'C4': Object.freeze({ target: 'live-Lumi-v2.dc.html', idShape: 'span',
        idShapeWhy: '`<span id="C4">` turn-2 스펙 배지(궁합 · 걸음 4) — 스펙 섹션에서 잰다' }),
      '5b': Object.freeze({ target: 'live-Lumi-v2.dc.html' }),
      '4e ②': Object.freeze({ target: 'live-Lumi-v2.dc.html' }),
      '4e ③': Object.freeze({ target: 'live-Lumi-v2.dc.html' }),
      '12a': Object.freeze({ target: 'incoming/RC20-H-couple.dc.html' }),
      '12b': Object.freeze({ target: 'incoming/RC20-H-couple.dc.html' }),
      '7e ① 태어난 시 칸': Object.freeze({ target: 'live-Lumi-v2.dc.html' }),
    }) }),
  /* ★RC22-J(2026-10-02 · director r1 반려 1(표 꼴만) → r2 수락 · `0334 §9`·`§10` · 가져오기 `§10-3`) — **토큰 판**(copy 파일 없음).
   *   14a = 7i 이어 표(카드 안쪽 space-card 20 그대로 + 새 행 space-card-s 18px 20px) · 14b = 7i 이어 표(판 고유값 —
   *   space-card-pair 16px 15px · control-h-min 44px · 주사위 96 · 마름모 34 · 위아래 10/4) · 14c = 7i 교정 표(text-body-s
   *   용도 += 입력 칸 라벨·궁합 걸음 이름 칸 라벨 · 새 행 text-input-choice 15px/400 · text-final 그대로) · 14d = 7j 이어
   *   주석(「7g 이름 칸 15 = 13f 16 이 대신」 · 표 아님 · 등재 0) · 14e = 7j 이어 표(세 면 공통 · 새 역할 ·
   *   control-h-min · text-input-choice). 절대수 = director `0334 §10-1`(sha256 `30b5c61a…` · 26,042B) ·
   *   r1 표 꼴 반려(구획 이름 정본 미게재·`control-h`/`text-input` 구획 오분류·한 표 뜻 혼재) → r2 수락(`0334 §10-2`). */
  Object.freeze({ file: 'RC22-J-tokens.dc.html', req: 'RC22-J', role: 'boards', canon: 'live-Lumi-v2.dc.html',
    boards: Object.freeze(['14a', '14b', '14c', '14d', '14e']) }),
  /* ★RC23-K(2026-10-07 · director r1 수락 · 반려 0 · `0336 §9` · 반입 `§9-4` R0) — **값 판**(copy 파일 없음 · 새 화면 0 · 새 글자 0).
   *   15a = v1 타입 표 이어(type.input 16/24/400) · 15b = 궁합 면 ④ 멈춘 값 처분표 · 15c = 7i 이어 표(radius-two-card 18 ·
   *   space-two-card 10 · text-two-card-arrow 20/600) · 15d = 이해 머묾 시간(1200ms) · 15e = 생일 피커 일 격자 §7.5 예외 ·
   *   15f = 7e ③ 캡션 줄바꿈 copy. ⚠️15a·15e 는 **v1 대상**(생성기가 읽는 표는 15c 하나뿐 — `canon` 은 v2 정본이라 적었다).
   *   절대수 = director `0336 §9-1`(sha256 `e65b75eb…b746` · 25,729B · etag `1791333898658752`). */
  Object.freeze({ file: 'RC23-K-values.dc.html', req: 'RC23-K', role: 'boards', canon: 'live-Lumi-v2.dc.html',
    boards: Object.freeze(['15a', '15b', '15c', '15d', '15e', '15f']) }),
  /* ★RC24-L(2026-10-12 · director r1 수락 · 반려 0 · `0352 §10` · 반입 `§10-4` D3) — **v2 공유**(판 파일 + copy 파일).
   *   16a = 8b 끝 버튼 · 16b = 13d ⓒ 끝 버튼 · 16c = 오늘 카드 9:16 · 16d = 궁합 카드 9:16 · 16e = 시트 없음 저장+토스트 ·
   *   16f = 담는 것/담지 않는 것 표. copy 파일 = 글자 표(새 글자 1 · `data-artboard` 교정 행 없음 ⇒ copyRows 0).
   *   절대수 = director `0352 §10`(share 38,788B · sha256 `bc51ff51…` · etag `1791770708715847` / copy 5,351B · sha256 `626ea740…` · etag `1791769850742867`). */
  Object.freeze({ file: 'RC24-L-share.dc.html', req: 'RC24-L', role: 'boards', canon: 'live-Lumi-v2.dc.html',
    boards: Object.freeze(['16a', '16b', '16c', '16d', '16e', '16f']) }),
  Object.freeze({ file: 'RC24-L-copy.dc.html', req: 'RC24-L', role: 'copy', canon: 'live-Lumi-v2.dc.html',
    copyRows: 0, rowTargets: Object.freeze({}) }),
  /* ★RC25-M(2026-10-15 · director 수락 `0360 §10` + `§10-10`(반려 1 · 17c-6 그 칸만 · K3 0) · 반입 `§10-10` 메인 할 일 1~4) —
   *   **온보딩 내 정보**(판 파일 하나 · copy 파일 없음 · 글자 표는 17c 판 안). 17a = 처음 연 때(펼침) · 17b = 날 고른 뒤(접힘 · 390/360/430) ·
   *   17c = 음력 상태 ②③④ + 표 밖 연도 · 17c-6 = 윤달 셋 「고른 상태」 보충(3 열 트랙). 프레임 12(17a 1 · 17b 3 · 17c 8 · `data-vp` 실측).
   *   절대수 = 라이브 `read_file`(44,367B · etag `1792033186815734`). */
  Object.freeze({ file: 'RC25-M-onboarding.dc.html', req: 'RC25-M', role: 'boards', canon: 'live-Lumi-v2.dc.html',
    boards: Object.freeze(['17a', '17b', '17c', '17c-6']) }),
  /* ★RC25-N(2026-10-19 · director 수락 `0360 §14`(후보 ㄱ · 반려 0) · 반입 `§14-4` N-imp) — **설정 4e 「생일」 편집 슬롯 펼침**(판 파일 하나 · copy 파일 없음).
   *   18a = 음력 · 윤달 「몰라요」 고름 · 달력 패널 접힘(390 · 360) · 18b = 양력 사용자(390 · 윤달 줄 없음). 프레임 3(18a-390 · 18a-360 · 18b-390 · `data-vp` 실측).
   *   절대수 = 라이브 `read_file`(13,379B · etag `1792386126213656`). */
  Object.freeze({ file: 'RC25-N-settings-birth.dc.html', req: 'RC25-N', role: 'boards', canon: 'live-Lumi-v2.dc.html',
    boards: Object.freeze(['18a', '18b']) }),
  /* ★RC26-P(2026-10-19 · director 수락 `0362 §13`(갈래 O1 · r1b 수 확인) · 반입 `§13-5`) — **v2 두 사람 방**(판 파일 하나 · copy 파일 없음).
   *   판 id 아홉 = 19a · 19b · 19b-2 · 19c · 19d · 19e · 19f · 19g · 19h(`<div id>` 실측 9/9). 프레임 `data-vp` = 19a-360 · 19a-430 · 19b-360 · 19b-430 · 19b2-390 · 19c · 19d · 19e · 19f · 19h
   *   + `13b-ref` 대조 판(`data-vp` 만 · `<div id>` 판 아님 → 세지 않는다).
   *   절대수 = 라이브 `read_file`(53,714B · etag `1792411049853332`). */
  Object.freeze({ file: 'RC26-P-pair-room.dc.html', req: 'RC26-P', role: 'boards', canon: 'live-Lumi-v2.dc.html',
    boards: Object.freeze(['19a', '19b', '19b-2', '19c', '19d', '19e', '19f', '19g', '19h']) }),
  /* ★RC27-Q(2026-10-23 · director 수락 `0364 §17` · 반입 `§19-3` — §18-2 「3/3 · 비화면」 을 §19-2 가 고침) — **궁합 상대 칸 → 두 사람 방 진입 손잡이**(판 파일 하나 · copy 파일 없음).
   *   판 id 둘 = 19i · 19i-2(`<div id>` 실측 2/2). 프레임 `data-vp` = 19i-360 · 19i-430 · 19i-2-390 · 7e-ref-360 · 7e-ref-430.
   *   **`refs: ['7e-ref']`** = 대조 판 — 7e ① 복사 · 측정용 · 화면 아님 · 13b-ref 와 같은 뜻 · 꼴만 `<div id data-screen-label>` 이라 이름으로 선언한다
   *   (판 문법은 안 넓힌다). 주석 `<!-- 7e ① 대조 판 -->` 은 id 꼴이 아니라 주석 항등에 안 든다. 다른 행은 `refs` 없음 = 빈 목록.
   *   절대수 = 라이브 `read_file`(21,348B · etag `1792740326218480`). */
  Object.freeze({ file: 'RC27-Q-room-entry.dc.html', req: 'RC27-Q', role: 'boards', canon: 'live-Lumi-v2.dc.html',
    boards: Object.freeze(['19i', '19i-2']), refs: Object.freeze(['7e-ref']) }),
  /* ★RC28-R(2026-10-26 · director 수락 `0366 §18-2` · 반입 RX) — **홈 2a 「이어서 보기」 행**(판 파일 + copy 파일). 판 id 하나 = 2a-2(360 · 430 · `data-vp` 2a-2-360 · 2a-2-430).
   *   2a 대조(2a-ref-360 · 2a-ref-430)는 `data-vp` 만 있고 `<div id>` 판이 아니라 대조 판 선언(refs) 0 — 판 문법 무변경.
   *   copy 파일 = 교정 표 2 줄(7b 사람 빈 상태 서브카피 · 19h 걸음 ① 질문 — 19h 는 판이 슬롯 {q_lover1} 이라 컴프 자리 0 · 팩 쪽 = CQ 키 표).
   *   절대수 = 라이브 `list_files`(home 70,178B · etag `1792926871147911` / copy 4,245B · etag `1792926296936188`). */
  Object.freeze({ file: 'RC28-R-home-resume.dc.html', req: 'RC28-R', role: 'boards', canon: 'live-Lumi-v2.dc.html',
    boards: Object.freeze(['2a-2']) }),
  Object.freeze({ file: 'RC28-R-copy.dc.html', req: 'RC28-R', role: 'copy', canon: 'live-Lumi-v2.dc.html',
    copyRows: 2,
    rowTargets: Object.freeze({
      /* 7b = v1 판(표 마지막 칸 「1 · v1 7b」) — v1 정본 `live-Yeona-Redesign.dc.html`(읽기만 · 손 0). */
      '7b': Object.freeze({ target: 'live-Yeona-Redesign.dc.html', idShape: 'v1badge',
        idShapeWhy: 'v1 정본 판 = `<span id>` 배지(div 판 아님) · 0366 §19-3' }),
      '19h': Object.freeze({ target: 'incoming/RC26-P-pair-room.dc.html',
        absentWhy: '19h 판의 걸음 ① 질문은 슬롯 {q_lover1}(구 글자가 판에 없다 · 컴프 자리 0) — 글자 갈음은 팩 쪽 CQ 키 표(0366 §18-3)' }),
    }) }),
  /* ★RC29-S(2026-11-02 · director 수락 `0394 §3-1` R1→R2→R3 · 반입 R3) — **작은 화면 첫 화면 안 「다음」·「시작하기」**(판 파일 하나 · copy 파일 없음 · 표 2 줄은 판 안).
   *   판 id 둘 = 20a(상대 칸 접힘 ⓐ/ⓑ) · 20b(온보딩 음력 펼침 + 하단 고정). 절대수 = 라이브 `read_file`(42,449B · etag `1793611652926098`). */
  Object.freeze({ file: 'RC29-S-small-screen.dc.html', req: 'RC29-S', role: 'boards', canon: 'live-Lumi-v2.dc.html',
    boards: Object.freeze(['20a', '20b']) }),
  /* ★RC30-T(2026-11-02 · 같은 판정) — **v2 면 입구 셋 + 내 성별 칸**(판 파일 하나 · copy 파일 없음).
   *   판 id 넷 = 21a · 21b · 21c · 21d(감사기 실측 4/4). `<div id="21a-0">` · `<div id="21c-go">` 는 `data-screen-label` 이 없는 **판 안 틀**(생일 없음 · 닿는 면)이라 판으로 안 센다.
   *   절대수 = 라이브 `read_file`(42,654B · etag `1793611168190146`). */
  Object.freeze({ file: 'RC30-T-entries.dc.html', req: 'RC30-T', role: 'boards', canon: 'live-Lumi-v2.dc.html',
    boards: Object.freeze(['21a', '21b', '21c', '21d']) }),
  /* ★RC31-U(2026-11-02 · director 수락 `0396 §2` · 반입 RI) — **접힌 두 행에 다시 채운 값 보이기**(판 파일 하나 · copy 파일 없음).
   *   판 id 둘 = 20c(상대 칸 360·390·430 + 360 이름만·시 모름) · 20d(온보딩 360×640 음력 + 윤달 몰라요 · 하단 고정). 새 글자·새 토큰 0.
   *   절대수 = 라이브 `read_file`(24,799B · etag `1793621862873340`). */
  Object.freeze({ file: 'RC31-U-folded-value.dc.html', req: 'RC31-U', role: 'boards', canon: 'live-Lumi-v2.dc.html',
    boards: Object.freeze(['20c', '20d']) }),
  /* ★RC33-W(2026-11-10 · director 재수락 `0425 §2-3 · 0427 §4` · 반입) — **v2 오늘 면 「다시 열기」 상태**(판 파일 하나 · copy 파일 없음). 판 id 셋 = 23a · 23b · 23c.
   *   절대수 = 라이브 `list_files`(20,011B · etag `1794284087217134`). */
  Object.freeze({ file: 'RC33-W-today-revisit.dc.html', req: 'RC33-W', role: 'boards', canon: 'live-Lumi-v2.dc.html',
    boards: Object.freeze(['23a', '23b', '23c']) }),
  /* ★RC32-V · RC34-X(2026-11-12 · director 수락 `0425 §5` · `0427` · 반입) — 모임 보드 고침 묶음(22a~22i) · 두 사람 방 카드 같이 열기(24a~24g) · 판 파일 하나씩.
   *   절대수 = 라이브 `list_files`(RC32-V 44,464B · etag `1794282873695166` · RC34-X 32,581B · etag `1794283784610388`). */
  Object.freeze({ file: 'RC32-V-board-fixes.dc.html', req: 'RC32-V', role: 'boards', canon: 'live-Lumi-v2.dc.html',
    boards: Object.freeze(['22a', '22b', '22c', '22d', '22e', '22f', '22g', '22h', '22i']) }),
  Object.freeze({ file: 'RC34-X-pair-reveal.dc.html', req: 'RC34-X', role: 'boards', canon: 'live-Lumi-v2.dc.html',
    boards: Object.freeze(['24a', '24b', '24c', '24d', '24e', '24f', '24g']) }),
  /* ★RC36-Z(2026-11-15 · director 수락 `0432 §4-2`·`§4-3` · 웨이브 E 행 5 IM · **Codex 로컬 사본**(design-codex/r3 · 디자인 MCP 아님 · 선례 RC16-D~RC21-I local-copy)) —
   *   판 id 하나당 판 하나로 합친 통합본 10판(2a · 7e · 4a · 4e · 22c · 22d · 22f · 22h · 22i · 14b · 판 파일 하나 · copy 파일 없음). 절대수 = 합본 1,940,352 B · sha256 a050fb3b…c1f.
   *   ★**같은 판 id 겹침**: RC32-V(22c·22d·22f·22h·22i)의 **고친 통합본**이라 `supersedes`(앞 행 5 는 그대로 두고 센다) ·
   *   RC22-J 14b(토큰 표 7i 이어)와는 **이름만 같은 다른 판**이라 `sameIdOther`.
   *   ★**정본 갈음 선언**(2026-11-15 · 감독 `0433 §3` · Kenny (b) · 총괄 정정 — 14b 는 Kenny 선택 밖이라 뺐다 · 웨이브 F 행 CN) — 라이브 정본과의 겹침은 **(정본 파일, 판 id) 쌍**으로 처분한다(`canonDisposition`):
   *     · `canonSupersedes` 4 = 2a·4e → `live-Yeona-Redesign`(v1) · 7e·4a → `live-Lumi-v2`(v2) — ★**선언된 칸만**(`cells` · CN2 · 0434 §3-1)이 반입본이 정본이다 · `sha256` = 갈음된 **라이브 판 구간**(`canonSegments` 정의)
   *       — 재임포트가 그 구간을 바꾸면 도구가 FAIL(「갈음된 판이 라이브에서 다시 바뀌었다 — 감독」).
   *     · `canonSameIdOther` 3 = 7e·4a ↔ v1(7e 로딩 스켈레톤 · 4a 스플래시) · 4e ↔ v2(궁합 걸음 4 · 이해 — 수정구) — 같은 id 의 **다른** 판.
   *     · `canonPending` 1 = 14b ↔ v1(플립 3박자) — 갈음 아님 · 감독 미처분(수로 찍는다).
   *     F2 예외 해제 · 대상 교체 · 매니페스트 4e owner = F2R 몫(이 선언은 그 근거만 놓는다 · 제품 코드 0). */
  Object.freeze({ file: 'RC36-Z-codex-r3.dc.html', req: 'RC36-Z', role: 'boards', canon: 'live-Lumi-v2.dc.html',
    boards: Object.freeze(['2a', '7e', '4a', '4e', '22c', '22d', '22f', '22h', '22i', '14b']),
    supersedes: Object.freeze({ '22c': 'RC32-V', '22d': 'RC32-V', '22f': 'RC32-V', '22h': 'RC32-V', '22i': 'RC32-V' }),
    /* ★★**갈음은 칸 단위다**(2026-11-16 · 감독 `0434 §3-1` · CN2) — 반입본 판은 **브리프가 고치라 한 칸**만 정본이고 그 밖 칸의 정본은 갈음 전 판(라이브 판 · 앞 반입 판)이 그대로다.
     *   `supersedesScope[id]` = `{ cells: [...] }`(칸 목록) 또는 `{ whole: { why } }`(통째 — 명시 선언 · 조용한 기본값 0). 모든 `supersedes` id 가 가져야 한다(없으면 던진다). */
    supersedesScope: Object.freeze({
      '22c': Object.freeze({ cells: Object.freeze([
        Object.freeze({ name: 'entry', needle: 'data-capture="entry-', count: 2, basis: BASIS_RECITAL }),
        Object.freeze({ name: 'recital', needle: 'data-capture="recital-', count: 2, basis: BASIS_RECITAL }),
      ]) }),
      '22d': Object.freeze({ cells: Object.freeze([
        Object.freeze({ name: 'row-rule', needle: 'data-capture="22d-', count: 2, basis: BASIS_ROWRULE }),
      ]) }),
      '22f': Object.freeze({ cells: Object.freeze([
        Object.freeze({ name: 'default', needle: 'data-capture="22f-default-', count: 2, basis: BASIS_ROWRULE }),
        Object.freeze({ name: 'kept', needle: 'data-capture="22f-kept-', count: 2, basis: BASIS_ROWRULE }),
        Object.freeze({ name: 'limit', needle: 'data-capture="22f-limit-', count: 2, basis: BASIS_ROWRULE }),
      ]) }),
      '22h': Object.freeze({ cells: Object.freeze([
        Object.freeze({ name: 'unopened', needle: 'data-capture="unopened-', count: 2, basis: BASIS_OPEN }),
        Object.freeze({ name: 'opened', needle: 'data-capture="opened-', count: 2, basis: BASIS_OPEN }),
      ]) }),
      '22i': Object.freeze({ cells: Object.freeze([
        Object.freeze({ name: 'history-empty', needle: 'data-capture="history-empty-', count: 2, basis: BASIS_LIST }),
        Object.freeze({ name: 'history-list', needle: 'data-capture="history-list-', count: 2, basis: BASIS_CAPTION }),
      ]) }),
    }),
    sameIdOther: Object.freeze({ '14b': 'RC22-J' }),
    /* ★갈음 4 = **칸 단위**(`cells` = 브리프가 고치라 한 칸 · 이름 = F2 의 칸 경로 접두 `order`·`caption.color`·`start`·`gaps` 또는 칸 이름 · 셀렉터 = 반입본 판 구간 안 글자 바늘 + 개수).
     *   소비처는 칸을 **도구에게 묻는다**(`canonCellSource`) — 목록 안 = 반입본 · 목록 밖 = 갈음 전 라이브 판. */
    canonSupersedes: Object.freeze([
      Object.freeze({ id: '2a', canon: 'live-Yeona-Redesign.dc.html', sha256: '8ec58dd9ca2eca2da4bd82397b1a9bdc286359bb7b9eec5bd73958470ac0953d',
        cells: Object.freeze([
          Object.freeze({ name: 'cta', needle: 'btn pastel amber', count: 2, basis: BASIS_BIGTEXT }),
          Object.freeze({ name: 'advice', needle: 'home-copy', count: 2, basis: BASIS_B5_1 }),
          Object.freeze({ name: 'label', needle: 'score-label', count: 4, basis: BASIS_B5_2 }),
          Object.freeze({ name: 'tabs', needle: 'data-tab="home" aria-current="page"', count: 2, basis: BASIS_B5_3 }),
        ]) }),
      Object.freeze({ id: '4e', canon: 'live-Yeona-Redesign.dc.html', sha256: 'a8f19c55e3eb4ec95dceb462ba9ce37c9d73edd552289dbcefd5264770e37141',
        cells: Object.freeze([
          Object.freeze({ name: 'spicy-switch', needle: '매운맛 카드 보기', count: 8, basis: BASIS_B5_5 }),
        ]) }),
      Object.freeze({ id: '7e', canon: 'live-Lumi-v2.dc.html', sha256: '6c968b34accddd7529c47877b5736cc54c4fbfbd032798ffb08eaa7aa1178ebc',
        cells: Object.freeze([
          Object.freeze({ name: 'order', needle: 'data-capture="couple-friend-', count: 2, basis: BASIS_B5_4 }),
          Object.freeze({ name: 'caption.color', needle: 'face-note', count: 4, basis: BASIS_CAPTION }),
          Object.freeze({ name: 'start', needle: 'data-start', count: 4, basis: BASIS_BIGTEXT }),
          Object.freeze({ name: 'gaps', needle: 'data-select-form', count: 4, basis: BASIS_B5_4 }),
        ]) }),
      Object.freeze({ id: '4a', canon: 'live-Lumi-v2.dc.html', sha256: 'd0e4b8c7c93f088b00aa31ccc94e587f235281a5eea52f7c880925b6e384b555',
        cells: Object.freeze([
          Object.freeze({ name: 'step-label', needle: '<p class="label">걸음 1</p>', count: 2, basis: BASIS_B5_1 }),
        ]) }),
    ]),
    canonSameIdOther: Object.freeze([
      Object.freeze({ id: '7e', canon: 'live-Yeona-Redesign.dc.html' }),
      Object.freeze({ id: '4a', canon: 'live-Yeona-Redesign.dc.html' }),
      Object.freeze({ id: '4e', canon: 'live-Lumi-v2.dc.html' }),
    ]),
    canonPending: Object.freeze([
      Object.freeze({ id: '14b', canon: 'live-Yeona-Redesign.dc.html', why: '총괄 정정(0433 위) — Kenny 선택은 7e·2a·4a·4e 뿐 · v1 14b(플립 3박자)는 갈음하지 않는다 · 감독 미처분' }),
    ]) }),
  /* ★RC37-Z(2026-11-16 · director `0434 §6-3 · §6-5` · 웨이브 F 뒤 절반 행 5 IM2 · **Codex 로컬 사본**(design-codex/r4 · 독립 검수 9칸 통과 뒤 반입)) —
   *   Codex 4회차 = 판 셋(22c · 22f · 22h · 판 파일 하나 · copy 파일 없음). 절대수 = 합본 2,705,189 B · sha256 fa074488…d87f.
   *   ★**RC36-Z 의 22c · 22f · 22h 를 칸 단위로 고친 통합본**이라 `supersedes`(앞 행은 그대로 두고 센다) — 체인 = RC32-V ← RC36-Z ← RC37-Z.
   *     · 22c · 22h = **집계 줄 글자 칸만**(RC36-Z 판 안 「셋이 화(火)예요」 6 · 4 자리 → 「셋이 분위기를 밝히는 편이에요」 · 그 밖 바이트는 RC36-Z 와 같다 — 치환 재현 2/2)
   *     · 22f = **14d 판 개정**(제목 다섯 × 360 · 390 = 프레임 10 · 구성 줄 「{total}명 중 {n}명이에요」 · 캡션 줄 삭제) — 이 판은 RC36-Z 의 「이 결과 저장 · 남겨 뒀어요 · 더 남겨 둘 수 없어요」 저장 상태 칸을 **다시 그리지 않았다**(그 칸의 정본은 RC36-Z 가 그대로다).
   *   `olderSha256` = 갈음된 **앞 반입 판 구간**(RC36-Z 의 그 판 · `v2BoardSpan` · CRLF → LF)의 sha256 — RC36-Z 의 그 판이 다시 바뀌면 FAIL(「갈음된 앞 반입 판이 바뀌었다 — 감독」).
   *   화면(코드) 반영 = EV5 몫 — 이 선언은 근거만 놓는다(매트릭스 행 미구현). */
  Object.freeze({ file: 'RC37-Z-codex-r4.dc.html', req: 'RC37-Z', role: 'boards', canon: 'live-Lumi-v2.dc.html',
    boards: Object.freeze(['22c', '22f', '22h']),
    /* ★짝마다 선언(`incomingOverlap` 의 옛 계약 OV1 — 셋이 겹치면 짝마다 선언 · 체인이어도 간접 처분 0): 배열 **첫 원소 = 바로 앞 반입(RC36-Z)** — 칸 판별 체인(`incomingCellSource`)과
     *   앞 판 구간 sha(`incomingSupersedeScopes`)가 첫 원소를 따른다 · 나머지(RC32-V)는 선언만(같은 판 id 가 셋 파일에 있다는 처분). */
    supersedes: Object.freeze({ '22c': Object.freeze(['RC36-Z', 'RC32-V']), '22f': Object.freeze(['RC36-Z', 'RC32-V']), '22h': Object.freeze(['RC36-Z', 'RC32-V']) }),
    supersedesScope: Object.freeze({
      '22c': Object.freeze({ olderSha256: '066297959ced8f73f70b857f5b745cac5447842a68c26cb9f3f3e543850217b9', cells: Object.freeze([
        Object.freeze({ name: 'aggregate-line', needle: '셋이 분위기를 밝히는 편이에요', count: 6, basis: BASIS_AGG_LINE }),
      ]) }),
      '22f': Object.freeze({ olderSha256: '872e98b0957b584c09a8b5b3d93d9b496c7d139416b22d20e4a26d670d247491', cells: Object.freeze([
        Object.freeze({ name: 'title', needle: 'class="r4-title"', count: 10, basis: BASIS_TITLES }),
        Object.freeze({ name: 'composition', needle: 'class="r4-count"', count: 10, basis: BASIS_COMPOSITION }),
        /* ★삭제 칸 — 바늘 = **앞 판(RC36-Z 22f)에 있던 캡션 글자**(새 판 구간 0 · 앞 판 구간 ≥ 1 · `checkCellDecl` 이 이름 `-removed` ↔ 바늘을 묶는다 · 0435 F4 · 옛 바늘 `class="r4-card"` = 새 판 10 개라 이름과 안 묶였다) */
        Object.freeze({ name: 'caption-removed', needle: '숲 같은 판이에요', count: 0, basis: BASIS_COMPOSITION }),
      ]) }),
      '22h': Object.freeze({ olderSha256: '6aa8d3b10159d3196d0d64bd8670c332920c99939baca4ffae1829516854d264', cells: Object.freeze([
        Object.freeze({ name: 'aggregate-line', needle: '셋이 분위기를 밝히는 편이에요', count: 4, basis: BASIS_AGG_LINE }),
      ]) }),
    }) }),
  /* ★RC38-UX(2026-11-23 · director 조건부 수락 `0443 §3` · R-38a · **로컬 사본**(`_workspace/design/RC38-UX/src` · 디자인 MCP 쓰기 중단 · 선례 RC36-Z · RC37-Z)) —
   *   **새 판 id 25a · 25b · 25c**(오늘 끝 · 홈 오늘 타일 · …) 라서 갈음 아님 — `supersedes` 0 · 칸 목록 0. 판 파일 하나 + copy 파일 하나.
   *   절대수 = today-end 50,260 B · sha256 ed453aab…117c / copy(r3) 12,499 B · sha256 a07ea71e…8bbf.
   *   copy 파일 = 글자 표(r2 · 0444 §2 · 판마다 `data-artboard` 한 줄 · `data-key` 는 둘째 속성(사람이 읽는 칸 · 파서는 안 본다) · 새 키 셋 = `data-role="new-key"` 줄(교정 행 아님) ·
   *   교정 24 줄 = 확정 36 칸을 (키, 판) 마다 한 줄로 묶은 것 · 4f IN 구획 「모름」 8칸은 표 밖 각주(0445 §2) · `parseCopyTable` 경로 · 판 바이트 손 0).
   *   25d person-week 는 r3(sha256 2959c137…8d91 · R-38b 에서 등재 · 아래). 화면(코드) 반영 = C-7 · C-12 몫. */
  Object.freeze({ file: 'RC38-UX-today-end.dc.html', req: 'RC38-UX', role: 'boards', canon: 'live-Lumi-v2.dc.html',
    boards: Object.freeze(['25a', '25b', '25c']) }),
  /* 25d person-week r3(R-38b · sha256 2959c137…8d91 · 16,421 B · 요일 줄 13 · r2 592bcea5…d21a 에 판 주석 한 줄만 더함). copy(글자 표)는 0444 판정 (a) — 디자이너 r2(판마다 data-artboard 한 줄 꼴) · R-38a-2 에서 등재. */
  Object.freeze({ file: 'RC38-UX-person-week.dc.html', req: 'RC38-UX', role: 'boards', canon: 'live-Lumi-v2.dc.html',
    boards: Object.freeze(['25d']) }),
  /* ★RC38-UX copy r3(R-38a-2 · 0445 §3 · sha256 a07ea71e…8bbf · 12,499 B · r2 는 61e2f45d…2f08 — 앞 주석의 「…2ff2」는 전사 오류) — 교정 24 줄(`data-role="new-key"` 3 줄은 줄 아님). 대상 판 = `_workspace/design/RC38-UX/board-list.md` 「대상 파일」 열.
   *   v1 정본 판 = `<span id>` 배지 ⇒ `idShape:'v1badge'`. 같은 판 id 5a 는 줄 이름으로 가른다: v2 `'5a 자리 이름'`(앞머리 5a 가 판 id) · v1 `'5a'`. 4f(IN 구획 · 판 아님)는 줄 없음. */
  Object.freeze({ file: 'RC38-UX-copy.dc.html', req: 'RC38-UX', role: 'copy', canon: 'live-Lumi-v2.dc.html',
    copyRows: 24,
    rowTargets: Object.freeze({
      '5a 자리 이름': Object.freeze({ target: 'live-Lumi-v2.dc.html' }),
      '5a': Object.freeze({ target: 'live-Yeona-Redesign.dc.html', idShape: 'v1badge', idShapeWhy: 'v1 정본 판 = `<span id>` 배지' }),
      '8b': Object.freeze({ target: 'incoming/RC16-D-today-steps.dc.html' }),
      '8d': Object.freeze({ target: 'incoming/RC16-D-today-steps.dc.html' }),
      '9b': Object.freeze({ target: 'incoming/RC17-E-steps.dc.html' }),
      '10c': Object.freeze({ target: 'incoming/RC18-F-steps.dc.html' }),
      '16a': Object.freeze({ target: 'incoming/RC24-L-share.dc.html' }),
      '16e': Object.freeze({ target: 'incoming/RC24-L-share.dc.html' }),
      '23a': Object.freeze({ target: 'incoming/RC33-W-today-revisit.dc.html' }),
      '23b': Object.freeze({ target: 'incoming/RC33-W-today-revisit.dc.html' }),
      '23c': Object.freeze({ target: 'incoming/RC33-W-today-revisit.dc.html' }),
      '5a-2': Object.freeze({ target: 'live-Yeona-Redesign.dc.html', idShape: 'v1badge', idShapeWhy: 'v1 정본 판 = `<span id>` 배지' }),
      '6a': Object.freeze({ target: 'live-Yeona-Redesign.dc.html', idShape: 'v1badge', idShapeWhy: 'v1 정본 판 = `<span id>` 배지' }),
      '4b': Object.freeze({ target: 'live-Yeona-Redesign.dc.html', idShape: 'v1badge', idShapeWhy: 'v1 정본 판 = `<span id>` 배지' }),
      '8a': Object.freeze({ target: 'live-Yeona-Redesign.dc.html', idShape: 'v1badge', idShapeWhy: 'v1 정본 판 = `<span id>` 배지' }),
      '7c': Object.freeze({ target: 'live-Yeona-Redesign.dc.html', idShape: 'v1badge', idShapeWhy: 'v1 정본 판 = `<span id>` 배지' }),
      '1d': Object.freeze({ target: 'live-Yeona-Redesign.dc.html', idShape: 'v1badge', idShapeWhy: 'v1 정본 판 = `<span id>` 배지' }),
      '18a': Object.freeze({ target: 'incoming/RC25-N-settings-birth.dc.html' }),
      '18b': Object.freeze({ target: 'incoming/RC25-N-settings-birth.dc.html' }),
      '21a': Object.freeze({ target: 'incoming/RC30-T-entries.dc.html' }),
      '21d': Object.freeze({ target: 'incoming/RC30-T-entries.dc.html' }),
      '20c': Object.freeze({ target: 'incoming/RC31-U-folded-value.dc.html' }),
      '6b': Object.freeze({ target: 'live-Lumi-v2.dc.html' }),
      '8e': Object.freeze({ target: 'incoming/RC16-D-today-steps.dc.html' }),
    }) }),
  // RC41은 로컬 승인 반입본이다. 영수증 source로 원격 목록과 구별하며 라이브 etag는 미확인이다.
  // 26 상태 × 360/390. copy는 새 문구 표/22장 해설이며 구→신 교정 행은 0이다.
  Object.freeze({ file: 'RC41/RC41-today-consult.dc.html', req: 'RC41', role: 'boards', canon: 'live-Lumi-v2.dc.html',
    boards: Object.freeze(['RC41-01', 'RC41-02', 'RC41-03', 'RC41-04', 'RC41-05', 'RC41-06',
      'RC41-07', 'RC41-08', 'RC41-09', 'RC41-10', 'RC41-11', 'RC41-12', 'RC41-13', 'RC41-14',
      'RC41-15', 'RC41-16', 'RC41-17', 'RC41-18', 'RC41-19', 'RC41-20', 'RC41-21', 'RC41-22',
      'RC41-23', 'RC41-24', 'RC41-25', 'RC41-26']) }),
  Object.freeze({ file: 'RC41/RC41-copy.dc.html', req: 'RC41', role: 'copy', canon: 'live-Lumi-v2.dc.html',
    copyRows: 0, rowTargets: Object.freeze({}) }),
]);

export const incomingPath = (file, root = ROOT) => join(root, INCOMING_REL, file);
export const knownOf = (file) => INCOMING_KNOWN.find((k) => k.file === file) || null;
/** 한 요청의 파일들(등재 순서). */
export const filesOfReq = (req) => INCOMING_KNOWN.filter((k) => k.req === req).map((k) => k.file);
/** 한 요청의 교정 표 파일(없으면 `null`). */
export const copyFileOf = (req) => (INCOMING_KNOWN.find((k) => k.req === req && k.role === 'copy') || {}).file || null;

/**
 * ★**같은 판 id 가 둘 이상의 incoming 파일에 있을 때의 처분**(2026-11-15 · RC36-Z 반입 · 지시 `0432 §4-3`).
 *   옛 도구는 겹침을 **조용히 둘 다 셌다**(키가 `요청:판` 이라 서로 안 부딪친다 · 판 94 중 고유 id 88 이어도 안 보였다).
 *   ⇒ 겹친 id 는 **나중 파일이 선언**해야 한다 — 두 갈래뿐이다:
 *     · `supersedes: { '22c': 'RC32-V' }` = 같은 판을 **고친 통합본**(앞 파일의 그 판을 갈음한다 · 앞 행은 그대로 두고 **센다**)
 *     · `sameIdOther: { '14b': 'RC22-J' }` = **이름만 같고 다른 판**(갈음 아님 — 토큰 표 14b ≠ 환호 판 14b)
 *   값은 요청 id 하나 또는 배열. ⛔선언 없는 겹침 = 문제 · ⛔겹침 없는 선언(낡은 선언) = 문제 · ⛔같은 (id, 요청)을 두 갈래에 선언 = 문제.
 *   ⛔**모르면 던진다**: 선언이 없는 요청·**뒤** 파일·그 판을 안 가진 파일을 가리키면 예외(추측으로 채우지 않는다).
 *   ⚠️**안 보는 것**: 라이브 정본(`live-*.dc.html`)과의 id 겹침은 여기서 처분하지 않는다 — 정본 갈래 ①(「컴프가 마스터」)의 일이다
 *   (`canonIdOverlap` 이 **세어 찍기만** 한다).
 * @param {{file:string, req:string, boards:string[]}[]} entries 등재 순서(앞 = 먼저 반입)
 * @param {readonly object[]} known `INCOMING_KNOWN`(시험이 합성 표를 넣는다)
 * @returns {{overlaps:{id:string, reqs:string[]}[], superseded:{key:string, by:string}[], sameName:{id:string, reqs:string[]}[], problems:string[]}}
 */
export function incomingOverlap(entries, known = INCOMING_KNOWN) {
  const asList = (v) => (Array.isArray(v) ? v : [v]);
  const order = entries.map((e) => e.req);
  const holders = new Map();
  for (const e of entries) for (const id of e.boards) { if (!holders.has(id)) holders.set(id, []); holders.get(id).push(e.req); }
  /** 선언 전수(요청 · 갈래 · id · 대상 요청) — 형태가 틀리면 던진다. */
  const decls = [];
  for (const k of known) {
    for (const kind of ['supersedes', 'sameIdOther']) {
      for (const [id, v] of Object.entries(k[kind] || {})) {
        for (const target of asList(v)) {
          if (typeof target !== 'string' || !target) throw new Error(k.req + '.' + kind + '[' + id + '] 대상 요청이 문자열이 아니다');
          const ti = order.indexOf(target);
          const si = order.indexOf(k.req);
          if (ti < 0) throw new Error(k.req + '.' + kind + '[' + id + '] 가 모르는 요청 ' + target + ' 을 가리킨다');
          if (si < 0) throw new Error(k.req + '.' + kind + ' 선언이 있는데 이 요청의 판 파일이 항목에 없다');
          if (ti >= si) throw new Error(k.req + '.' + kind + '[' + id + '] 는 **앞** 반입(' + target + ')만 가리킬 수 있다 — 뒤/같은 파일이다');
          decls.push({ req: k.req, kind, id, target });
        }
      }
    }
  }
  const problems = [];
  const seenDecl = new Set();
  for (const d of decls) {
    const key = d.req + '|' + d.id + '|' + d.target;
    if (seenDecl.has(key)) problems.push(d.req + ' 판 ' + d.id + ' → ' + d.target + ' 가 갈음·동명이판 **양쪽에** 선언됐다(또는 두 번)');
    seenDecl.add(key);
    const h = holders.get(d.id) || [];
    if (!h.includes(d.req) || !h.includes(d.target)) problems.push('낡은 선언: ' + d.req + '.' + d.kind + ' 의 판 ' + d.id + ' — ' + d.target + ' 와 ' + d.req + ' 둘 다 그 판을 가진 게 아니다');
  }
  const overlaps = [];
  const superseded = [];
  const sameName = [];
  for (const [id, h] of holders) {
    if (h.length < 2) continue;
    overlaps.push({ id, reqs: h.slice() });
    for (let j = 1; j < h.length; j++) {
      for (let i = 0; i < j; i++) {
        const hit = decls.filter((d) => d.id === id && d.req === h[j] && d.target === h[i]);
        if (!hit.length) { problems.push('선언 없는 겹침: 판 ' + id + ' 가 ' + h[i] + ' 와 ' + h[j] + ' 둘에 있다 — 나중 파일(' + h[j] + ')이 supersedes 또는 sameIdOther 로 처분을 적어야 한다'); continue; }
        if (hit.some((d) => d.kind === 'supersedes')) superseded.push({ key: h[i] + ':' + id, by: h[j] });
        else sameName.push({ id, reqs: [h[i], h[j]] });
      }
    }
  }
  return { overlaps, superseded, sameName, problems };
}

/** 라이브 정본의 판 꼴 수 — v1 = `<span id="…"` 배지 · v2 = 줄 머리 `<div id="…" style=`. ⛔0 이면 **던진다**(꼴이 바뀌었는데 조용히 0 을 내는 것 금지). 판 수를 돌려준다. */
export function assertCanonShape(tag, text) {
  const re = tag === 'v1' ? /<span id="[^"]+"/g : tag === 'v2' ? /^[ \t]*<div id="[^"]+" style=/gm : null;
  if (!re) throw new Error('canonShape: 모르는 정본 태그 ' + JSON.stringify(tag));
  const n = (String(text).match(re) || []).length;
  if (n === 0) throw new Error('라이브 정본 ' + tag + ' 판 꼴 0 매치 — 정본 꼴이 바뀌었다(바늘을 다시 읽어라 · 조용히 0 을 내지 않는다)');
  return n;
}

/** 라이브 정본 파일 → 판 꼴 태그(`assertCanonShape` 의 `v1`·`v2`). 여기 없는 파일을 선언이 가리키면 `canonDisposition` 이 던진다. */
export const CANON_FILE_TAG = Object.freeze({ 'live-Yeona-Redesign.dc.html': 'v1', 'live-Lumi-v2.dc.html': 'v2' });

/** 라이브 정본 둘을 읽고 판 꼴을 단언한다(`canonIdOverlap` · `canonDisposition` 이 **같은 자**를 쓴다 — 두 벌이면 한쪽만 넓어진다). */
function loadCanon(root, textOverride) {
  /* ★G1(0433 §4-4) — v2 판 시작 신호 = `<div id="X" style=`(라이브 파일을 읽고 정한 꼴 · 줄 머리). 옛 바늘 `<div id data-screen-label>` 은
   *   라이브 v2 에서 0 매치였다(반입본 판 꼴이다) → v2 겹침이 조용히 0. 같은 id 가 v1 · v2 에서 다른 판이라 (정본 파일, 판 id) 쌍으로 센다. */
  const files = [['v1', 'live-Yeona-Redesign.dc.html', (id) => '<span id="' + id + '"'],
    ['v2', 'live-Lumi-v2.dc.html', (id) => '<div id="' + id + '" style=']];
  return files.map(([tag, f, open]) => {
    const p = join(root, '_comp-import', f);
    if (!existsSync(p)) throw new Error('라이브 정본 부재: _comp-import/' + f);
    const text = Object.hasOwn(textOverride, tag) ? textOverride[tag] : readFileSync(p, 'utf8'); /* textOverride = 시험용 틈(정본 글자를 바꿔 끼워 0 매치 경로를 태운다) */
    assertCanonShape(tag, text);
    return { tag, file: f, open, text };
  });
}

/**
 * 반입 판 id 가 **라이브 정본**(`live-Yeona-Redesign` v1 `<span id>` 배지 · `live-Lumi-v2` v2 줄 머리 `<div id style=`)에도 있는가 —
 * **세어 찍기만** 한다(처분은 `canonDisposition` 이 선언으로 한다 — 이 함수는 계약 불변). 정본 파일이 없으면 던진다.
 * @returns {{id:string, in:string[]}[]}
 */
export function canonIdOverlap(ids, root = ROOT, textOverride = {}) {
  const srcs = loadCanon(root, textOverride);
  const out = [];
  for (const id of ids) {
    const at = srcs.filter((s) => s.text.includes(s.open(id))).map((s) => s.tag);
    if (at.length) out.push({ id, in: at });
  }
  return out;
}

const sha = (b) => createHash('sha256').update(b).digest('hex');

/**
 * ★**판 구간**(2026-11-15 · 감독 `0433 §3-2` 단계 2 · 라이브 파일을 읽고 정한 정의) — 갈음된 라이브 판의 sha256 을 재는 단위.
 *   · 판 시작 줄 = v1 `<span id="X"` 가 든 줄(배지 · 한 줄에 둘 이상이면 던진다) · v2 줄 머리 `<div id="X" style=` 가 든 줄(`assertCanonShape` 와 같은 꼴).
 *   · 구간 = 그 시작 줄의 **줄 머리**부터 **다음 판 시작 줄 직전의 줄 끝**까지(마지막 개행은 뺀다 · 마지막 판은 파일 끝까지). 줄 끝 CRLF 는 LF 로 맞춘 뒤 센다(정규화 1건 — 저장소 줄바꿈 설정이 sha 를 안 흔든다).
 *   · ⚠️구간은 **다음 판 시작 줄 앞의 군더더기**(다음 판의 `<!-- 주석 -->` · 여는 `<div>`)를 **포함**한다 — 그 줄이 바뀌어도 이 판 sha 가 어긋난다(조용히 놓치는 것보다 시끄러운 쪽 · 감독이 본다).
 *   · ⛔같은 id 가 둘이거나 시작 줄 수가 `assertCanonShape` 와 다르면 **던진다**(어느 쪽 구간인지 모른다).
 * @returns {Map<string, {tag:string, id:string, startLine:number, endLine:number, text:string}>} 줄 번호는 1 기준 · endLine 은 구간 마지막 줄
 */
export function canonSegments(tag, text) {
  const norm = String(text).replace(/\r\n/g, '\n');
  const n = assertCanonShape(tag, norm); /* 0 매치면 던진다 */
  const re = tag === 'v1' ? /<span id="([^"]+)"/g : /^[ \t]*<div id="([^"]+)" style=/g;
  const lines = norm.split('\n');
  const starts = [];
  lines.forEach((ln, i) => {
    const ms = [...ln.matchAll(re)];
    if (ms.length > 1) throw new Error('정본 ' + tag + ' ' + (i + 1) + '줄: 한 줄에 판 시작이 둘(' + ms.map((m) => m[1]).join(', ') + ') — 구간을 못 자른다');
    if (ms.length) starts.push({ i, id: ms[0][1] });
  });
  if (starts.length !== n) throw new Error('정본 ' + tag + ': 시작 줄 ' + starts.length + ' ≠ 판 꼴 ' + n + ' — 구간을 못 자른다');
  const out = new Map();
  starts.forEach((s, k) => {
    if (out.has(s.id)) throw new Error('정본 ' + tag + ' 판 id ' + s.id + ' 가 둘 — 어느 구간인지 모른다');
    const end = k + 1 < starts.length ? starts[k + 1].i : lines.length;
    out.set(s.id, { tag, id: s.id, startLine: s.i + 1, endLine: end, text: lines.slice(s.i, end).join('\n') });
  });
  return out;
}

/**
 * ★**이전 반입 병존**(2026-11-15 · 0433 CN) — 정본 갈음 선언 **이전**에 반입돼 라이브 정본과 id 가 겹치는 (요청, 판, 정본) 쌍 25. **처분하지 않은 채 센다.**
 *   (RC16-D~RC22-J — 병합 뒤에도 id 가 남았거나 이름만 같은 판. 갈음 선언 대상이 아니다 · 목록은 **닫혀 있다**: 새 반입의 겹침이 여기 없고 선언도 없으면 FAIL.)
 *   형식 `요청:판@태그`(v1 = live-Yeona-Redesign · v2 = live-Lumi-v2). 겹침이 사라진 쌍이 남아 있으면 「낡은」 문제.
 */
export const CANON_LEGACY_PENDING = Object.freeze([
  'RC16-D:8a@v1', 'RC16-D:8b@v1', 'RC16-D:8c@v1', 'RC16-D:8d@v1', 'RC16-D:8e@v1',
  'RC17-E:9a@v1', 'RC17-E:9b@v1', 'RC17-E:9c@v1',
  'RC18-F:10a@v1', 'RC18-F:10b@v1', 'RC18-F:10c@v1',
  'RC19-G:11a@v1',
  'RC20-H:12a@v1', 'RC20-H:12b@v1',
  'RC21-I:13a@v1', 'RC21-I:13b@v1', 'RC21-I:13c@v1', 'RC21-I:13d@v1', 'RC21-I:13e@v1', 'RC21-I:13f@v1',
  'RC22-J:14a@v1', 'RC22-J:14b@v1', 'RC22-J:14c@v1', 'RC22-J:14d@v1', 'RC22-J:14e@v1',
]);

/**
 * ★**갈음 칸 선언 읽기**(2026-11-16 · 감독 `0434 §3-1` · CN2) — 갈음 선언(`canonSupersedes` 항목 · `supersedesScope[id]`)은 **판 단위가 아니라 칸 단위**다.
 *   모양: `{ cells: [{ name, needle, count, basis }] }`(칸 목록) **또는** `{ whole: { why } }`(통째 — 명시 선언) — 둘 다 없거나 둘 다 있으면 **던진다**(조용한 기본값 0).
 *   · `name` = 칸 이름(소비처가 묻는 경로 접두 — `caption.color` 는 `caption.color` 와 그 아래만 덮는다 · 두 칸 이름이 서로를 덮으면 던진다)
 *   · `needle` = 반입본 **판 구간 안** 글자 바늘(셀렉터 · 리터럴 부분 문자열) · `count` = 그 구간 안 등장 수(절대수). 0 매치 = **던진다** · 개수가 다르면 문제(반입본이 바뀌었다).
 *   · `basis` = `판정서번호:줄`(브리프 판정서의 그 칸을 고치라 한 줄 · 예 `0432:102`) — **꼴만** 본다(문서는 안 읽는다 · 꼴이 틀리면 던진다).
 *   ⚠️안 보는 것: `basis` 줄이 **정말 그 칸을 말하는지**(꼴만 본다) · 바늘이 **그 칸의 요소를 정확히 가리키는지**(글자 바늘이라 같은 글자가 다른 요소에도 있으면 개수만 다르다 — 개수로 잠근다) · 반입본이 그 칸을 **옳게** 그렸는지.
 * ★**칸 이름 ↔ 바늘 묶기**(2026-11-16 · 0435 F4 · qa-F T-11 — `caption-removed` 칸 바늘을 뜻 없는 `data-element=`(10 개)로 바꿔도 「개수 = 선언」 이라 통과했다 = 이름과 바늘이 안 묶였다):
 *   `olderText`(갈음당한 앞 판 구간 글자 · 있을 때만 묶는다)가 있으면 —
 *   · 이름이 `-removed` 로 끝나는 칸 = **삭제 칸**: `count` 는 0(새 판 구간 0) · 새 판 구간 0 · **앞 판 구간 ≥ 1**(앞 판에 있던 것이 새 판에서 사라졌다 — 둘 다 아니면 문제). 삭제 칸은 `olderText` 없이는 못 읽는다(던진다).
 *   · 그 밖 칸 = **바뀐 칸**: 새 판 구간 개수 = 선언 개수(기존) **그리고 앞 판 구간 개수와 달라야** 한다(같으면 그 바늘은 바뀐 것을 못 본다 — 「바뀐 칸만 칸이다」).
 *   ⚠️안 보는 것: 앞 판 개수가 **다르다**는 것뿐이다 — 바늘이 그 칸의 요소를 **옳게** 가리키는지는 여전히 글자 바늘이라 모른다(위 ⚠️) · 삭제 칸 바늘이 **캡션** 글자인지는 이름만 믿는다.
 * @param {string} where 오류 머리말 · @param {object} decl 선언(항목 또는 scope) · @param {string} boardText 반입본 판 구간 글자 · @param {string} id 판 id · @param {string} root · @param {string} [olderText] 갈음당한 앞 판 구간 글자
 * @returns {{mode:'cells'|'whole', names:string[], hits:Record<string,number>, problems:string[], bound:number, removed:number}}
 */
export function checkCellDecl(where, decl, boardText, id, root = ROOT, olderText = undefined) {
  const hasCells = Object.hasOwn(decl, 'cells');
  const hasWhole = Object.hasOwn(decl, 'whole');
  if (hasCells === hasWhole) throw new Error(where + ' — ' + (hasCells ? '칸 목록(cells)과 통째 선언(whole)이 둘 다 있다' : '칸 목록(cells)도 통째 선언(whole: { why })도 없다 — 갈음은 칸 단위다(0434 §3-1 · 「판 통째」 가 맞으면 그것도 명시 선언)'));
  if (hasWhole) {
    if (!(decl.whole && typeof decl.whole.why === 'string' && decl.whole.why.trim())) throw new Error(where + ' — 통째 선언에 사유(whole.why)가 없다');
    return { mode: 'whole', names: [], hits: {}, problems: [], bound: 0, removed: 0 };
  }
  if (!Array.isArray(decl.cells) || decl.cells.length === 0) throw new Error(where + ' — 칸 목록(cells)이 비었다(빈 목록은 통째가 아니다 — 통째면 whole 을 명시하라)');
  const names = [];
  const hits = {};
  const problems = [];
  let bound = 0;
  let removedN = 0;
  const countIn = (text, needle) => String(text).split(needle).length - 1;
  for (const c of decl.cells) {
    const w = where + '.cells[' + JSON.stringify(c && c.name) + ']';
    if (!c || typeof c.name !== 'string' || !/^[A-Za-z0-9_-]+(?:\.[A-Za-z0-9_-]+)*$/.test(c.name)) throw new Error(w + ' — 칸 이름 꼴이 아니다(영문·숫자·-·_ 과 점)');
    if (typeof c.needle !== 'string' || !c.needle) throw new Error(w + ' — 셀렉터(needle)가 없다');
    const removed = c.name.endsWith('-removed');
    if (removed) {
      if (c.count !== 0) throw new Error(w + ' — 삭제 칸(이름이 -removed 로 끝남)의 count 는 0(새 판 구간 0)이어야 한다');
    } else if (!Number.isInteger(c.count) || c.count < 1) throw new Error(w + ' — count 가 1 이상의 정수가 아니다');
    cellBasisCheck(w, c.basis);
    for (const o of names) if (o === c.name || o.startsWith(c.name + '.') || c.name.startsWith(o + '.')) throw new Error(w + ' — 칸 이름이 ' + o + ' 와 서로를 덮는다(모호)');
    names.push(c.name);
    const n = countIn(boardText, c.needle);
    if (removed) {
      if (typeof olderText !== 'string') throw new Error(w + ' — 삭제 칸은 앞 판 구간 글자(olderText) 없이는 못 읽는다(앞 판에 있던 바늘이 새 판에서 사라졌음을 못 잰다)');
      hits[c.name] = n;
      const o = countIn(olderText, c.needle);
      removedN += 1;
      if (n !== 0) problems.push('갈음 칸 이름↔바늘 어긋남: 판 ' + id + ' 칸 ' + c.name + ' 은 삭제 칸인데 새 판 구간에 바늘이 ' + n + ' 개 있다(0 이어야 — 삭제한 것의 글자여야 한다)');
      else if (o < 1) problems.push('갈음 칸 이름↔바늘 어긋남: 판 ' + id + ' 칸 ' + c.name + ' 은 삭제 칸인데 앞 판 구간에도 바늘이 0 개다(앞 판에 있던 것이어야 — 바늘 ' + JSON.stringify(c.needle) + ')');
      else bound += 1;
      continue;
    }
    if (n === 0) throw new Error(w + ' — 셀렉터가 반입본 판 ' + id + ' 에서 0 매치 — 조용히 통과하지 않는다(바늘 ' + JSON.stringify(c.needle) + ')');
    hits[c.name] = n;
    if (n !== c.count) problems.push('갈음 칸 셀렉터 개수 어긋남: 판 ' + id + ' 칸 ' + c.name + ' 선언 ' + c.count + ' ≠ 지금 ' + n + ' — 반입본이 바뀌었다(감독)');
    if (typeof olderText === 'string') {
      const o = countIn(olderText, c.needle);
      if (o === n) problems.push('갈음 칸 이름↔바늘 어긋남: 판 ' + id + ' 칸 ' + c.name + ' 바늘이 앞 판 구간에도 같은 개수(' + o + ')라 바뀐 칸을 못 본다(바뀐 칸만 칸이다)');
      else bound += 1;
    }
  }
  return { mode: 'cells', names, hits, problems, bound, removed: removedN };
}

/** `판정서번호:줄` 근거의 **꼴**만 본다(판정서 번호 4 자리 · 줄 1 이상 정수) — 문서는 안 읽는다(위 SUP_0432 머리 주석). */
function cellBasisCheck(where, basis) {
  const m = /^(\d{4}):(\d+)$/.exec(String(basis || ''));
  if (!m) throw new Error(where + ' — basis 가 `판정서번호:줄`(예 0432:102) 꼴이 아니다');
  if (Number(m[2]) < 1) throw new Error(where + ' — basis 줄이 1 이상이 아니다');
}

/** HTML 주석(`<!-- … -->`)을 걷는다 — 글자 노드를 셀 때 주석 안 글자가 새지 않게(0435 TBL2). 닫히지 않은 주석은 그대로 둔다(모르면 건드리지 않는다). */
export const stripHtmlComments = (html) => String(html).replace(/<!--[\s\S]*?-->/g, '');

/** 글자 노드 토큰(한글 든 `>…<` 사이 글자 · 유일) — ⚠️속성 값 글자(aria-label 등) · 그림 · 배치는 안 본다(「글자 노드」 만). */
export function koTextTokens(html) {
  return [...new Set([...String(html).matchAll(/>([^<>]*[가-힣][^<>]*)</g)].map((m) => m[1].trim()))];
}

/** 칸 이름이 소비처가 묻는 경로를 덮는가 — 같은 이름이거나 이름의 하위 경로. */
const covers = (name, path) => path === name || path.startsWith(name + '.');

/**
 * ★**칸 판별 — 소비처가 도구에게 묻는다**(2026-11-16 · CN2 · 시험이 반입본 경로를 하드코딩하지 않는다).
 *   (정본 파일, 판 id, 칸 경로)의 **정본 소스**: 갈음 선언의 칸 목록이 덮으면 `incoming`(반입본 파일) · 못 덮으면 `live`(갈음 전 라이브 판 — 갈음은 칸 단위다) ·
 *   통째(`whole`) 선언이면 모든 칸이 `incoming` · 그 쌍을 갈음 선언이 안 다루면 `live`(갈음 아님).
 *   ⛔모르면 던진다: 모르는 정본 파일 · 칸 경로가 빈 문자열 · 같은 쌍을 둘 이상 선언.
 * @returns {{source:'incoming'|'live', file:string, req:string|null, mode:'cells'|'whole'|'none'}}
 */
export function canonCellSource(id, canon, cell, known = INCOMING_KNOWN) {
  if (!CANON_FILE_TAG[canon]) throw new Error('canonCellSource: 모르는 정본 파일 ' + JSON.stringify(canon));
  if (typeof cell !== 'string' || !cell) throw new Error('canonCellSource: 칸 경로가 비었다');
  const hits = [];
  for (const k of known) for (const d of (k.canonSupersedes || [])) if (d.id === id && d.canon === canon) hits.push({ k, d });
  if (hits.length > 1) throw new Error('canonCellSource: (' + canon + ', ' + id + ') 갈음 선언이 ' + hits.length + ' 개 — 모호하다');
  if (!hits.length) return { source: 'live', file: canon, req: null, mode: 'none' };
  const { k, d } = hits[0];
  if (Object.hasOwn(d, 'whole')) return { source: 'incoming', file: k.file, req: k.req, mode: 'whole' };
  if (!Array.isArray(d.cells)) throw new Error('canonCellSource: (' + canon + ', ' + id + ') 선언에 칸 목록도 통째도 없다');
  return d.cells.some((c) => covers(c.name, cell))
    ? { source: 'incoming', file: k.file, req: k.req, mode: 'cells' }
    : { source: 'live', file: canon, req: null, mode: 'cells' };
}

/**
 * 반입 ↔ 반입 갈음(`supersedes`)의 칸 판별 — 목록 안 = 뒤 반입본 · 밖 = 앞 반입본(그 판을 가진 파일). ⛔선언 없으면 던진다.
 * @returns {{source:'incoming'|'older', file:string, req:string, mode:'cells'|'whole'}}
 */
export function incomingCellSource(id, cell, known = INCOMING_KNOWN) {
  if (typeof cell !== 'string' || !cell) throw new Error('incomingCellSource: 칸 경로가 비었다');
  const hits = known.filter((k) => k.supersedes && Object.hasOwn(k.supersedes, id));
  if (hits.length === 0) throw new Error('incomingCellSource: 판 ' + id + ' 를 갈음으로 선언한 항목이 0 개 — 정확히 1 개(체인이면 머리 1 개)여야 한다');
  /* ★IM2 체인 — 판 id 를 갈음하는 항목이 둘 이상이면 **이어진 하나의 체인**이어야 한다(머리 = 다른 항목이 갈음 대상으로 가리키지 않는 항목 · 정확히 1 개). 머리가 둘이면 모호 — 던진다. */
  const targets = new Set(hits.flatMap((k) => [].concat(k.supersedes[id])));
  const heads = hits.filter((k) => !targets.has(k.req));
  if (heads.length !== 1) throw new Error('incomingCellSource: 판 ' + id + ' 갈음 체인 머리가 ' + heads.length + ' 개 — 모호하다(체인 머리는 정확히 1 개)');
  let k = heads[0];
  const seen = new Set();
  for (;;) {
    if (seen.has(k.req)) throw new Error('incomingCellSource: 판 ' + id + ' 갈음 체인이 돈다(' + k.req + ')');
    seen.add(k.req);
    const scope = (k.supersedesScope || {})[id];
    if (!scope) throw new Error('incomingCellSource: ' + k.req + ' 판 ' + id + ' 의 칸 범위(supersedesScope)가 없다');
    if (Object.hasOwn(scope, 'whole')) return { source: 'incoming', file: k.file, req: k.req, mode: 'whole' };
    if (scope.cells.some((c) => covers(c.name, cell))) return { source: 'incoming', file: k.file, req: k.req, mode: 'cells' };
    const target = [].concat(k.supersedes[id])[0];
    const older = known.find((x) => x.req === target && x.role === 'boards' && x.boards.includes(id));
    if (!older) throw new Error('incomingCellSource: 앞 반입 ' + target + ' 에 판 ' + id + ' 가 없다');
    const next = hits.find((x) => x.req === older.req);
    if (!next) return { source: 'older', file: older.file, req: older.req, mode: 'cells' };
    k = next;   /* 앞 반입본도 그 판을 갈음 선언했다 = 체인 — 그 목록이 다시 가른다 */
  }
}

/**
 * ★**반입 ↔ 반입 갈음 칸 처분**(CN2) — 모든 `supersedes` id 가 `supersedesScope` 를 가져야 한다(없으면 던진다 · 낡은 scope 도 던진다) ·
 *   칸 셀렉터는 뒤 반입본 판 구간에서 읽고(0 매치 던짐 · 개수 문제) 앞 판에만 있는 글자를 센다(`oldOnly` — 앞 판 구간 글자 토큰 중 뒤 판에 없는 것 · 칸 밖 정본의 크기).
 * @param {readonly object[]} known @param {string} root @param {{incoming?:Record<string,string>}} override 시험용 틈(파일 이름 → 글자)
 * @returns {{pairs:{key:string, older:string, mode:string, cells:number, hits:Record<string,number>, olderTexts:number, newTexts:number, olderOnly:number}[], problems:string[], counts:{pairs:number, cells:number, whole:number, olderOnly:number}}}
 */
export function incomingSupersedeScopes(known = INCOMING_KNOWN, root = ROOT, override = {}) {
  const read = (file) => (override.incoming && Object.hasOwn(override.incoming, file) ? override.incoming[file] : readFileSync(incomingPath(file, root), 'utf8'));
  const problems = [];
  const pairs = [];
  for (const k of known) {
    const sup = k.supersedes || {};
    const scopes = k.supersedesScope || {};
    for (const id of Object.keys(scopes)) if (!Object.hasOwn(sup, id)) throw new Error(k.req + '.supersedesScope[' + id + '] — 갈음 선언(supersedes)에 없는 판이다(낡은 칸 범위)');
    for (const [id, target] of Object.entries(sup)) {
      const where = k.req + '.supersedesScope[' + id + ']';
      if (!Object.hasOwn(scopes, id)) throw new Error(where + ' — 반입 갈음 선언에 칸 범위가 없다(갈음은 칸 단위다 · 통째면 whole 을 명시하라 — 0434 §3-1)');
      const newSrc = read(k.file);
      const nsp = v2BoardSpan(newSrc, id);
      if (!nsp) throw new Error(where + ' — 반입본 ' + k.file + ' 에 판 ' + id + ' 가 없다');
      const newText = newSrc.slice(nsp.start, nsp.end);
      const older = known.find((x) => x.req === [].concat(target)[0] && x.role === 'boards' && x.boards.includes(id));
      if (!older) throw new Error(where + ' — 앞 반입 ' + target + ' 에 판 ' + id + ' 가 없다');
      const oldSrc = read(older.file);
      const osp = v2BoardSpan(oldSrc, id);
      if (!osp) throw new Error(where + ' — 앞 반입본 ' + older.file + ' 에서 판 ' + id + ' 구간을 못 잘랐다');
      const r = checkCellDecl(where, scopes[id], newText, id, root, oldSrc.slice(osp.start, osp.end));   /* 0435 F4 — 칸 이름 ↔ 바늘 묶기(앞 판 구간 글자를 같이 준다) */
      problems.push(...r.problems);
      /* ★0435 TBL2(§5 ②) — 칸이냐 통째냐는 **도구가 잰다**: 앞 판에만 있는 글자(주석 밖 글자 노드)가 0 이면 뒤 판이 앞 판을 통째로 덮은 것(= whole) · 1 이상이면 그 글자의 정본이 앞 판에 남는다(= 칸).
       *   주석(`<!-- … -->`)은 걷고 센다 — 주석 안 `>글자<` 꼴이 글자 노드로 새면 0 이어야 할 칸이 1 이 된다. ⚠️안 보는 것: 글자 노드뿐(속성 글자 · 그림 · 배치 못 봄). */
      const oldTokens = koTextTokens(stripHtmlComments(oldSrc.slice(osp.start, osp.end)));
      const newTokens = koTextTokens(stripHtmlComments(newText));
      const olderOnlyN = oldTokens.filter((t) => !newTokens.includes(t)).length;
      if (r.mode === 'cells' && olderOnlyN === 0) problems.push('갈음 범위 어긋남: 판 ' + id + ' (' + older.req + '←' + k.req + ') 칸 선언인데 앞 판에만 있는 글자가 0 — 뒤 판이 앞 판 글자를 전부 가졌다 · 통째(whole: { why })로 적어라(0435 §5 ②)');
      if (r.mode === 'whole' && olderOnlyN > 0) problems.push('갈음 범위 어긋남: 판 ' + id + ' (' + older.req + '←' + k.req + ') 통째 선언인데 앞 판에만 있는 글자 ' + olderOnlyN + ' — 그 글자의 정본이 없다 · 칸 목록(cells)으로 적어라(0435 §5 ②)');
      /* ★IM2 — 갈음된 **앞 반입 판 구간** sha256(선택 · `olderSha256`): 있으면 앞 판이 다시 바뀌었는지 본다(감독). 꼴이 64 hex 가 아니면 던진다. 없으면 안 본다(`shaChecked` 거짓 · 출력에 센다). */
      let shaChecked = false;
      if (Object.hasOwn(scopes[id], 'olderSha256')) {
        const want = scopes[id].olderSha256;
        if (typeof want !== 'string' || !/^[0-9a-f]{64}$/.test(want)) throw new Error(where + '.olderSha256 가 소문자 hex 64 자가 아니다');
        const got = sha(oldSrc.slice(osp.start, osp.end).replace(/\r\n/g, '\n'));
        if (got !== want) problems.push('갈음된 앞 반입 판이 바뀌었다 — 감독: 판 ' + id + ' (' + older.req + ') 구간 sha256 선언 ' + want.slice(0, 12) + '… ≠ 지금 ' + got.slice(0, 12) + '… — ' + k.req + ' 가 갈음하던 판이 다시 바뀌었다');
        shaChecked = true;
      }
      pairs.push({ key: older.req + ':' + id, older: older.req, by: k.req, mode: r.mode, cells: r.names.length, hits: r.hits, shaChecked, bound: r.bound, removed: r.removed,
        olderTexts: oldTokens.length, newTexts: newTokens.length, olderOnly: olderOnlyN });
    }
  }
  pairs.sort((a, b) => (a.key < b.key ? -1 : a.key > b.key ? 1 : 0));
  return { pairs, problems, counts: { pairs: pairs.length, cells: pairs.reduce((s, p) => s + p.cells, 0), whole: pairs.filter((p) => p.mode === 'whole').length, olderOnly: pairs.reduce((s, p) => s + p.olderOnly, 0), sha: pairs.filter((p) => p.shaChecked).length } };
}

/**
 * ★**정본 겹침 처분**(2026-11-15 · 감독 `0433 §3` · Kenny (b) · 웨이브 F 행 CN) — 반입 판이 라이브 정본의 같은 id 판과 겹칠 때 **(정본 파일, 판 id) 쌍**마다 처분을 요구한다.
 *   선언은 `INCOMING_KNOWN` 의 그 요청 항목에 세 갈래(배열 · 항목 `{ id, canon }` · `canon` = 라이브 정본 파일 이름):
 *     · `canonSupersedes: [{ id, canon, sha256 }]` — 그 판 **하나만** 반입본이 정본이다. `sha256` = 갈음된 **라이브 판 구간**(`canonSegments`)의 해시.
 *       재임포트가 그 구간 바이트를 바꾸면(디자인이 그 판을 다시 고쳤다) FAIL — 「갈음된 판이 라이브에서 다시 바뀌었다 — 감독」.
 *     · `canonSameIdOther: [{ id, canon }]` — 이름만 같은 **다른 판**(갈음 아님 · 예: 7e 가 v1 에서는 로딩 스켈레톤).
 *     · `canonPending: [{ id, canon, why }]` — 겹침을 알면서 **처분하지 않는다**(사유 필수 · 감독 미처분).
 *   ⛔선언 없는 겹침 = 문제(이전 반입 `CANON_LEGACY_PENDING` 25 쌍만 예외 · 닫힌 목록) · ⛔낡은 선언/목록 = 문제 · ⛔한 쌍을 두 갈래에 = 문제.
 *   ⛔**모르면 던진다**: 모르는 정본 파일 · 그 요청의 판이 아닌 id · 그 판이 없는 정본 · 판 파일 없는 요청 · 형식 틀린 sha256 · why 없는 미처분 · 판 구간을 못 자름.
 *   ⚠️**안 보는 것**: 판의 그림·배치 · 갈음 판이 코드에 반영됐는가 · 반입본 글자가 정본과 같은가 · 구간 밖(다음 판 시작 줄 앞 군더더기는 포함 — `canonSegments` 머리) ·
 *   정본 파일이 둘(v1 · v2)뿐이라는 가정(`CANON_FILE_TAG`).
 * @param {{req:string, boards:string[]}[]} entries 반입 판 파일(요청 · 판 id)
 * @param {readonly object[]} known `INCOMING_KNOWN`(시험이 합성 표를 넣는다)
 * @param {string[]} legacy 이전 반입 병존 목록(시험이 넣는다)
 * @returns {{replaced:object[], sameName:object[], pending:object[], legacy:object[], problems:string[], counts:{pairs:number, replaced:number, sameName:number, pending:number, legacy:number, undeclared:number}}}
 */
export function canonDisposition(entries, known = INCOMING_KNOWN, root = ROOT, textOverride = {}, legacy = CANON_LEGACY_PENDING) {
  const srcs = loadCanon(root, textOverride);
  const segs = Object.fromEntries(srcs.map((s) => [s.tag, canonSegments(s.tag, s.text)]));
  const fileOf = Object.fromEntries(srcs.map((s) => [s.tag, s.file]));
  const reqs = new Map(entries.map((e) => [e.req, e]));
  /* 쌍 전수 — `canonIdOverlap` 과 같은 바늘(includes)로 센 뒤, 구간을 못 자르는 쌍이 있으면 던진다(센 것과 잰 것이 다르면 조용한 틈이다) */
  const universe = [];
  for (const e of entries) for (const id of e.boards) for (const s of srcs) {
    if (!s.text.includes(s.open(id))) continue;
    if (!segs[s.tag].has(id)) throw new Error('정본 ' + s.tag + ' 판 ' + id + ' 를 센 바늘로는 보이는데 구간을 못 자른다 — 판 꼴을 다시 읽어라');
    universe.push({ key: e.req + ':' + id + '@' + s.tag, req: e.req, id, tag: s.tag, canon: s.file });
  }
  const problems = [];
  const decls = new Map();
  for (const k of known) for (const [field, kind] of [['canonSupersedes', 'replaced'],['canonSameIdOther', 'sameName'], ['canonPending', 'pending']]) {
    for (const d of (k[field] || [])) {
      const where = k.req + '.' + field + '[' + d.id + ']';
      const tag = CANON_FILE_TAG[d.canon];
      if (!tag) throw new Error(where + ' — 모르는 정본 파일 ' + JSON.stringify(d.canon) + ' (아는 것: ' + Object.keys(CANON_FILE_TAG).join(', ') + ')');
      if (!reqs.has(k.req)) throw new Error(where + ' — 선언이 있는데 이 요청의 판 파일이 항목에 없다');
      if (!reqs.get(k.req).boards.includes(d.id)) throw new Error(where + ' — ' + k.req + ' 의 판이 아니다');
      if (!segs[tag].has(d.id)) throw new Error(where + ' — 그 판이 없는 정본 ' + d.canon + ' (판 ' + d.id + ' 시작 줄이 없다)');
      if (kind === 'replaced' && !/^[0-9a-f]{64}$/.test(String(d.sha256 || ''))) throw new Error(where + ' — sha256 형식이 아니다(64자리 소문자 16진)');
      if (kind === 'pending' && !(typeof d.why === 'string' && d.why.trim())) throw new Error(where + ' — 미처분 선언에 사유(why)가 없다');
      /* ★CN2(0434 §3-1) — 갈음은 칸 단위: 칸 목록(또는 명시 통째)이 없으면 던지고 · 칸 셀렉터는 반입본 판 구간에서 읽는다(0 매치 던짐 · 개수 문제). */
      let cellInfo = null;
      if (kind === 'replaced') {
        const incOver = textOverride.incoming || {};
        const incSrc = Object.hasOwn(incOver, k.file) ? incOver[k.file] : readFileSync(incomingPath(k.file, root), 'utf8');
        const sp = v2BoardSpan(incSrc, d.id);
        if (!sp) throw new Error(where + ' — 반입본 ' + k.file + ' 에 판 ' + d.id + ' 구간이 없다');
        const incBoard = incSrc.slice(sp.start, sp.end);
        const cd = checkCellDecl(where, d, incBoard, d.id, root, segs[tag].get(d.id).text);   /* 0435 F4 — 앞 판 = 갈음당한 라이브 판 구간 */
        problems.push(...cd.problems);
        const liveTokens = koTextTokens(segs[tag].get(d.id).text);
        const incTokens = koTextTokens(incBoard);
        cellInfo = { mode: cd.mode, names: cd.names, hits: cd.hits, liveTexts: liveTokens.length, incTexts: incTokens.length, liveOnly: liveTokens.filter((x) => !incTokens.includes(x)).length };
      }
      const key = k.req + ':' + d.id + '@' + tag;
      if (decls.has(key)) { problems.push(key + ' 가 두 갈래에 선언됐다(또는 두 번 — ' + decls.get(key).kind + ' · ' + kind + ')'); continue; }
      decls.set(key, { kind, sha256: d.sha256, cellInfo });
    }
  }
  const legacySet = new Set(legacy);
  const out = { replaced: [], sameName: [], pending: [], legacy: [] };
  let undeclared = 0;
  const seen = new Set(universe.map((u) => u.key));
  for (const u of universe) {
    const d = decls.get(u.key);
    if (d) {
      if (legacySet.has(u.key)) problems.push(u.key + ' 가 이전 반입 병존 목록과 선언 양쪽에 있다');
      out[d.kind].push({ ...u, sha256: d.sha256, ...(d.cellInfo ? { cellInfo: d.cellInfo } : {}) });
    } else if (legacySet.has(u.key)) out.legacy.push(u);
    else {
      undeclared++;
      problems.push('선언 없는 정본 겹침: ' + u.key + ' — 정본 ' + u.canon + ' 에도 판 ' + u.id + ' 가 있다 — (정본 파일, 판 id) 쌍으로 canonSupersedes · canonSameIdOther · canonPending 중 하나를 ' + u.req + ' 항목에 선언하라');
    }
  }
  for (const key of decls.keys()) if (!seen.has(key)) problems.push('낡은 선언: ' + key + ' — 겹침이 없다');
  for (const key of legacy) if (!seen.has(key)) problems.push('낡은 이전 반입 병존: ' + key + ' — 겹침이 없다');
  /* 갈음된 라이브 판 구간 sha — 바뀌었으면 FAIL(감독) */
  for (const d of out.replaced) {
    const seg = segs[d.tag].get(d.id);
    const now = sha(Buffer.from(seg.text, 'utf8'));
    if (now !== d.sha256) {
      problems.push('갈음된 판이 라이브에서 다시 바뀌었다 — 감독: ' + d.canon + ' 판 ' + d.id + ' 구간(' + seg.startLine + '~' + seg.endLine + '줄) sha256 선언 ' + d.sha256.slice(0, 12)
        + '… ≠ 지금 ' + now.slice(0, 12) + '…(' + d.req + ' 반입본이 이 판의 정본이었다 · 디자인이 이 판을 다시 고쳤다 — 갈음을 다시 정하라)');
    }
  }
  for (const k of Object.keys(out)) out[k].sort((a, b) => (a.key < b.key ? -1 : a.key > b.key ? 1 : 0));
  /* CN2 — 칸 단위 절대수: 갈음 칸 합 · 통째 판 수 · 갈음 판 구간 글자 노드 중 반입본에 없는(= 칸 밖 정본이 라이브에 남은) 글자 합 */
  const ci = out.replaced.map((r) => r.cellInfo);
  return { ...out, problems, counts: { pairs: universe.length, replaced: out.replaced.length,sameName: out.sameName.length, pending: out.pending.length, legacy: out.legacy.length, undeclared,
    cells: ci.reduce((s, c) => s + c.names.length, 0), whole: ci.filter((c) => c.mode === 'whole').length, liveOnly: ci.reduce((s, c) => s + c.liveOnly, 0) } };
}

/* ★**구 칸 · 신 칸 문법은 여기 한 곳**이다 — 가리기(`maskCopyOld`)와 읽기(`parseCopyTable`)가 **같은 자**를 쓴다.
 *   (두 벌이면 한쪽만 넓어진다 · `0078` 의 문법 사본 사고와 같은 형태)
 * ★★**여는 태그는 속성 단위로 읽는다**(2026-10-01 · `0332 §10-2` D1 qa G4 · T3). 앞 판은 `<div\b[^>]*\bdata-new="1"[^>]*>` 였다 —
 *   RC21-I 부터 칸에 설명 `title="…"` 이 붙는데, 그 값 안에 `>` 가 있으면 `[^>]*` 가 **속성 값 안에서 태그를 닫아**
 *   `title` 꼬리(「시 고르기">시」)가 칸 글자로 새었다(뮤테이션 T3 실측 · 예외 0 · 문법은 성공하고 뜻은 틀린 자리).
 *   ⇒ 따옴표를 아는 문법으로 여는 태그를 읽고(`DIV_OPEN`) 속성을 **이름=값** 으로 가른다(`divAttrs`).
 *   ⛔못 읽는 꼴(따옴표 없는 값 · 같은 속성 두 번)은 **던진다** — `<div` 수와 읽은 여는 태그 수가 다르면 모호하다.
 *   ⛔칸 글자는 **본문 노드뿐**이다 — `title` 은 어느 경우에도 칸 값이 아니다(비어 있어도 · R19 가 문다). */
const DIV_OPEN = /<div((?:\s+[^\s=>"'/]+(?:\s*=\s*(?:"[^"]*"|'[^']*'))?)*)\s*>/g;
const ATTR_ONE = /([^\s=>"'/]+)(?:\s*=\s*(?:"([^"]*)"|'([^']*)'))?/g;

/** 여는 태그 속성 꼬리 → `Map(이름 → 값)`. 같은 이름이 두 번이면 **던진다**(어느 쪽이 칸 표지인지 모른다). */
function divAttrs(tail) {
  const out = new Map();
  for (const m of String(tail).matchAll(ATTR_ONE)) {
    if (out.has(m[1])) throw new Error('copy 칸 문법: 속성 「' + m[1] + '」 가 두 번 — 모호하다');
    out.set(m[1], m[2] !== undefined ? m[2] : (m[3] !== undefined ? m[3] : ''));
  }
  return out;
}

/** `<div` 여는 태그 전수(따옴표를 안다). ⛔`<div` 등장 수 ≠ 읽은 수면 **던진다**(못 읽은 태그 = 모호). */
function divOpens(text) {
  const raw = (String(text).match(/<div(?=[\s>])/g) || []).length;
  const opens = [...String(text).matchAll(DIV_OPEN)].map((m) => ({ start: m.index, end: m.index + m[0].length, attrs: divAttrs(m[1]) }));
  if (opens.length !== raw) {
    throw new Error('copy 칸 문법: `<div` ' + raw + ' 중 여는 태그 ' + opens.length + ' 만 읽었다 — 속성 꼴이 모호하다(따옴표 없는 값 등)');
  }
  return opens;
}

/** 표지 속성(`data-old`·`data-new`)이 `"1"` 인 칸 전수 — `{start, from, close, body}`(`from`..`close` = 본문). */
function copyCells(text, flag) {
  const t = String(text);
  const out = [];
  for (const o of divOpens(t)) {
    if (o.attrs.get(flag) !== '1') continue;
    const close = t.indexOf('</div>', o.end);
    if (close < 0) throw new Error('copy 칸 문법: ' + flag + ' 칸이 닫히지 않는다');
    out.push({ start: o.start, from: o.end, close, body: t.slice(o.end, close) });
  }
  return out;
}

/**
 * ★copy 교정 표의 **구 칸**(`data-old="1"`)을 비운다 — 표는 정의상 옛 글자를 든다(니들이 그걸 세면 영원히 빨갛다).
 * ⛔칸 안에 태그가 있으면 모양을 모르므로 **던진다**(폴백 0).
 * @returns {{text:string, masked:number}}
 */
export function maskCopyOld(src) {
  const t = String(src);
  const cells = copyCells(t, 'data-old');
  let text = '', at = 0;
  for (const c of cells) {
    if (c.body.includes('<')) throw new Error('maskCopyOld: 구 칸 안에 태그가 있다 — 모양을 모른다(「' + c.body.slice(0, 40) + '」)');
    text += t.slice(at, c.from);
    at = c.close;
  }
  text += t.slice(at);
  return { text, masked: cells.length };
}

/**
 * ★v2 판 id 전수 — `<div id="8a" data-screen-label="8a"` (v1 의 `<span id>` 배지와 **다른 형태**다).
 *   ★**항등 셋**: 판 앞 주석 `<!-- 8a -->` · `<div id … data-screen-label>` · 문법 일치 — 셋이 같아야 「다 봤다」.
 *   ⛔문법은 `comp-mirror-diff` 정본에서 조립한다(사본을 두면 한쪽만 넓어진다 · `0078`).
 */
export function v2Boards(src, refs = []) {
  const text = String(src);
  // RC41은 판 주석 대신 판 머리의 bd 배지를 가진 요청 번호 형식이다.
  // 헤더가 선언한 형식에만 적용한다. 구형 판의 주석 검증은 그대로 남긴다.
  if (text.startsWith('<!-- REQ:RC41 ')) return requestBoards(text, refs);
  const re = new RegExp('<div id="(' + ARTBOARD_ID_BODY + ')" data-screen-label="([^"]*)"', 'g');
  const ids = [...text.matchAll(re)].map((m) => ({ id: m[1], label: m[2] }));
  const divIds = (text.match(/<div id="[^"]*" data-screen-label=/g) || []).length;
  /* ★2026-10-15(RC25-M `0360 §10-10`) — 판 주석 꼴 = `<!-- 17c -->` 또는 **괄호 덧말 하나** `<!-- 17c-6 (보충 · 0360 §10-4) -->`
   *   (디자이너 보충 판이 덧말을 달고 도착했다 · 바이트는 라이브 정본이라 못 고친다). 괄호 밖 글자·괄호 둘은 여전히 안 센다. */
  const comments = (text.match(new RegExp('\\n[ \\t]*<!-- (' + ARTBOARD_ID_BODY + ')(?: \\([^()\\n]*\\))? -->', 'g')) || []).length;
  const problems = [];
  /* ★2026-10-23(`0364 §19-2` 길 ④) — **대조 판 선언(`refs`)**: 판 문법은 화면 판 문법이라 `7e-ref` 같은 측정용 복사(화면 아님)는 문법에 안 든다.
   *   문법을 넓히지 않고 **이름으로 선언**한다(13b-ref 와 같은 뜻 · 꼴만 `<div id data-screen-label>`). 선언은 세고 적는다(`refs` 반환).
   *   ⓐ 선언 id 가 판 문법에 맞으면 문제(화면 판을 숨길 수 없다) ⓑ 선언 여는 태그가 정확히 1 회가 아니면 문제(0 = 낡은 선언 · 2+ = 모호)
   *   ⓒ 항등 = divIds === 판 + 유효 선언. 기본 `[]` = 선언 없는 호출부는 예전 그대로 운다(모르면 터진다). */
  const idOnly = new RegExp('^(?:' + ARTBOARD_ID_BODY + ')$');
  /* ★2026-10-25(`0366 T157 ⓐ` · OPEN-1 (157)) — 선언 이름 꼴 = `<판 id>-ref` 만. 밖이면 **던진다**(모르면 터진다 — 아무 이름이나 선언해
   *   판 하나를 항등 밖으로 빼는 길을 막는다). 화면 판 id 꼴(`19i`) 은 아래 ⓐ 문제로 먼저 거른다(위 문장과 별개 · 기존 동작 유지). */
  const refShape = new RegExp('^(?:' + ARTBOARD_ID_BODY + ')-ref$');
  const validRefs = [];
  for (const r of refs) {
    if (!idOnly.test(r) && !refShape.test(r)) throw new Error('대조 판 선언 이름 꼴 밖: ' + JSON.stringify(r) + ' — <판 id>-ref 꼴만 선언할 수 있다');
    if (idOnly.test(r)) { problems.push('대조 판 선언 ' + r + ' 는 화면 판 id 꼴 — 화면 판을 숨길 수 없다'); continue; }
    const open = '<div id="' + r + '" data-screen-label="' + r + '"';
    const n = text.split(open).length - 1;
    if (n !== 1) { problems.push('대조 판 선언 ' + r + ' 의 여는 태그 ' + n + ' 회 — 정확히 1 회여야 한다'); continue; }
    validRefs.push(r);
  }
  if (divIds !== ids.length + validRefs.length) problems.push('판 문법이 좁다 — data-screen-label 판 ' + divIds + ' > 문법 일치 ' + ids.length + (validRefs.length ? ' + 대조 판 선언 ' + validRefs.length : ''));
  if (comments !== ids.length) problems.push('판 주석 ' + comments + ' ≠ 판 ' + ids.length + ' — 주석 없는 판이나 판 없는 주석이 있다');
  for (const b of ids) if (b.id !== b.label) problems.push('판 id ' + b.id + ' ≠ 라벨 ' + b.label);
  return { ids: ids.map((b) => b.id), refs: validRefs, divIds, comments, problems };
}

/** RC41 요청 판: 화면 라벨 전부를 읽고 id·라벨·배지·중복을 각각 대조한다. */
function requestBoards(text, refs) {
  if (refs.length) throw new Error('RC41 요청 판은 대조 판 선언을 받지 않는다');
  const opens = divOpens(text).filter((o) => o.attrs.has('data-screen-label'));
  const problems = [], ids = [];
  for (const o of opens) {
    const id = o.attrs.get('id'), label = o.attrs.get('data-screen-label');
    if (!/^RC41-\d{2}$/.test(id || '')) problems.push('요청 판 id 문법 밖: ' + id);
    if (id !== label) problems.push('판 id ' + id + ' ≠ 라벨 ' + label);
    if (ids.includes(id)) problems.push('중복 요청 판: ' + id);
    ids.push(id);
    const segment = text.slice(o.start, elementEnd(text, o.start));
    const badges = [...segment.matchAll(/<span class="bd">([^<]*)<\/span>/g)].map((m) => m[1]);
    if (badges.length !== 1 || badges[0] !== id) problems.push('요청 판 ' + id + ' 배지 불일치: ' + badges.join(','));
  }
  if (!ids.length) problems.push('RC41 요청 판 0 — 형식이 바뀌었거나 판이 없다');
  return { ids, refs: [], divIds: opens.length, comments: 0, badges: ids.length, problems };
}

/**
 * ★**v2 판 하나의 구간** — `<div id="9a" data-screen-label="9a"` 여는 태그부터 **div 균형 닫힘**까지(`elementEnd`).
 *   ★왜: 니들 구간(`request-probe.anchorSpan`)은 v1 배지(`<span id>`) 문법만 알았다 — v2 판에는 배지가 없어
 *   「다음 배지까지」가 **문서 끝**이 됐다(`id="9a"` 앵커가 9b·9c·9d·교정 표까지 물었다 · 2026-09-28 실측).
 *   id 가 라벨과 다르면(v2 판 문법이 아니면) `null` — 추측으로 자르지 않는다.
 * @returns {{start:number, end:number}|null}
 */
export function v2BoardSpan(src, id) {
  const text = String(src);
  const start = text.indexOf('<div id="' + id + '" data-screen-label="' + id + '"');
  if (start < 0) return null;
  return { start, end: elementEnd(text, start) };
}

/**
 * ★**copy 교정 표를 읽는다** — `data-artboard` 한 줄 = 아트보드 칸 · **구 칸 하나** · **신 칸 하나**.
 *   ⛔「문자열을 구조로 해석하는 코드」다: 줄 모양이 다르면(구·신이 하나씩이 아니거나 칸 안에 태그) **던진다**.
 *   ★항등: `data-artboard=` 등장 수 = 읽은 줄 수(조용히 한 줄을 못 읽고 넘어가지 않게).
 * @returns {{art:string, old:string, neu:string}[]}
 */
export function parseCopyTable(src) {
  const text = String(src);
  const rows = [];
  const starts = divOpens(text).filter((o) => o.attrs.has('data-artboard'))
    .map((o) => ({ index: o.start, end: o.end, art: o.attrs.get('data-artboard') }));
  for (let i = 0; i < starts.length; i += 1) {
    const from = starts[i].end;
    const to = i + 1 < starts.length ? starts[i + 1].index : text.length;
    const body = text.slice(from, to);
    const olds = copyCells(body, 'data-old').map((c) => c.body);
    const news = copyCells(body, 'data-new').map((c) => c.body);
    if (olds.length !== 1 || news.length !== 1) {
      throw new Error('parseCopyTable: 「' + starts[i].art + '」 줄의 구 ' + olds.length + ' · 신 ' + news.length + ' — 하나씩이어야 한다');
    }
    for (const c of [olds[0], news[0]]) {
      if (c.includes('<')) throw new Error('parseCopyTable: 「' + starts[i].art + '」 칸 안에 태그가 있다 — 모양을 모른다');
      /* ★`>`·`"` 가 칸 글자에 있으면 여는 태그가 덜 닫혔을 수 있다(속성 꼬리가 샌 꼴 · T3) — 모양을 모르면 던진다. */
      if (/[>"]/.test(c)) throw new Error('parseCopyTable: 「' + starts[i].art + '」 칸 글자에 `>`·`"` 가 있다 — 속성 꼬리가 샜을 수 있다(모호)');
    }
    rows.push({ art: starts[i].art, old: olds[0].trim(), neu: news[0].trim() });
  }
  const declared = (text.match(/data-artboard="/g) || []).length;
  if (declared !== rows.length) {
    throw new Error('parseCopyTable: data-artboard ' + declared + ' 중 ' + rows.length + ' 줄만 읽었다 — 모양이 다른 줄이 있다');
  }
  return rows;
}

/** 로컬 `incoming/` 의 파일 목록(영수증 제외). 디렉터리가 없으면 `null`(「없음」과 「비었음」을 가른다). */
export function localFiles(root = ROOT) {
  const dir = join(root, INCOMING_REL);
  if (!existsSync(dir)) return null;
  const walk = (rel = '') => readdirSync(join(dir, rel), { withFileTypes: true }).flatMap((e) => {
    const name = rel ? rel + '/' + e.name : e.name;
    if (!rel && name === LISTING) return [];
    if (!e.isDirectory()) return [name];
    const children = walk(name);
    return children.length ? children : [name + '/']; // 빈 미등록 폴더도 숨기지 않는다.
  });
  return walk().sort();
}

/** 라이브 목록 영수증. 없으면 `null`. */
export function readListing(root = ROOT) {
  const p = join(root, INCOMING_REL, LISTING);
  return existsSync(p) ? JSON.parse(readFileSync(p, 'utf8')) : null;
}

/**
 * ★**가져온 것의 회계** — 크기·etag·sha256 · 판 수 · 교정 표 행 수를 **절대수**로.
 * ⛔**모르는 파일이면 던진다**(디스크에 있든 라이브 목록에 있든) — 등재 없이 조용히 먹지 않는다.
 * @returns {{listing:object, rows:object[], problems:string[]}}
 */
export function incomingAudit(root = ROOT) {
  const local = localFiles(root);
  if (local === null) throw new Error('`' + INCOMING_REL + '/` 가 없다 — 가져온 것이 없다(조용히 성공하지 않는다)');
  const listing = readListing(root);
  if (!listing || !Array.isArray(listing.files)) {
    throw new Error('`' + INCOMING_REL + '/' + LISTING + '` 가 없다 — 라이브 크기·etag 영수증 없이 받은 바이트는 대조할 상대가 없다');
  }
  for (const f of local) if (!knownOf(f)) throw new Error('모르는 파일: `' + INCOMING_REL + '/' + f + '` — `INCOMING_KNOWN` 에 먼저 등재하라');
  const live = new Map();
  for (const e of listing.files) {
    const name = String(e.path || '').replace(/^incoming\//, '');
    if (!knownOf(name)) throw new Error('모르는 라이브 파일: `' + e.path + '` — `INCOMING_KNOWN` 에 먼저 등재하라');
    live.set(name, e);
  }
  const problems = [];
  const rows = [];
  for (const k of INCOMING_KNOWN) {
    const e = live.get(k.file);
    const p = incomingPath(k.file, root);
    if (!e) { problems.push('`' + k.file + '` 가 라이브 목록에 없다(영수증 누락 또는 라이브에서 사라짐)'); continue; }
    if (!existsSync(p)) { problems.push('`' + k.file + '` 를 안 가져왔다(라이브 ' + e.size + ' B)'); continue; }
    const buf = readFileSync(p);
    const src = buf.toString('utf8');
    const row = { file: k.file, req: k.req, role: k.role, canon: k.canon,
      bytes: buf.length, liveBytes: e.size, etag: e.etag, sha: sha(buf),
      liveSha: e.source === 'local-design-snapshot' ? null : e.sha256 || null,
      receiptSha: e.sha256 || null, receiptSource: e.source || 'remote-listing', fetchedVia: e.fetchedVia || null };
    if (buf.length !== e.size) problems.push('`' + k.file + '` 바이트 ' + buf.length + ' ≠ 라이브 ' + e.size + ' — 조립이 틀렸다(쓰지 마라)');
    /* ★영수증에 sha256 이 있으면 그것까지 댄다(RC17-E 부터 · 원격 serve 원문과 IDENTICAL 로 잰 값) —
     *   크기만 같고 글자가 다른 조립을 크기 자는 못 본다. 영수증에 없으면 「안 댔다」로 남는다(`liveSha: null`). */
    if (e.sha256 && e.sha256 !== row.sha) problems.push('`' + k.file + '` sha256 ' + row.sha.slice(0, 16) + '… ≠ 영수증 ' + String(e.sha256).slice(0, 16) + '… — 바이트가 다르다(쓰지 마라)');
    if (!src.startsWith('<!-- REQ:' + k.req + ' ')) problems.push('`' + k.file + '` 머리 주석이 `REQ:' + k.req + '` 가 아니다');
    if (k.role === 'boards') {
      const b = v2Boards(src, k.refs || []);
      row.boards = b.ids;
      row.refs = b.refs;
      for (const x of b.problems) problems.push('`' + k.file + '` ' + x);
      if (b.ids.join(',') !== k.boards.join(',')) problems.push('`' + k.file + '` 판 ' + b.ids.join('·') + ' ≠ 등재 ' + k.boards.join('·'));
    }
    if (k.role === 'copy') {
      row.copyRows = parseCopyTable(src).length;
      if (row.copyRows !== k.copyRows) problems.push('`' + k.file + '` 교정 표 행 ' + row.copyRows + ' ≠ 등재 ' + k.copyRows);
    }
    rows.push(row);
  }
  /* ★같은 판 id 겹침 — 선언 없는 겹침은 문제다(옛 도구는 조용히 둘 다 셌다 · `incomingOverlap` 머리). */
  const ov = incomingOverlap(rows.filter((r) => r.boards).map((r) => ({ file: r.file, req: r.req, boards: r.boards })));
  for (const x of ov.problems) problems.push(x);
  return { listing, rows, problems, overlap: ov };
}

/**
 * ★**카피 비교의 예외 목록** — 등재된 copy 파일 전부의 교정 줄(없는 파일은 **센다** · 조용히 0 이 아니다).
 * @returns {{rows:{req:string, art:string, old:string, neu:string}[], files:number, missing:string[]}}
 */
export function copyExceptions(root = ROOT) {
  const out = [];
  const missing = [];
  const copies = INCOMING_KNOWN.filter((k) => k.role === 'copy');
  for (const k of copies) {
    const p = incomingPath(k.file, root);
    if (!existsSync(p)) { missing.push(k.file); continue; }
    for (const r of parseCopyTable(readFileSync(p, 'utf8'))) out.push({ req: k.req, canon: k.canon, ...r });
  }
  return { rows: out, files: copies.length, missing };
}

/**
 * ★예외를 **정본 글자에 대 본다** — 줄마다 셋 중 하나:
 *   `구 유지`(정본에 옛 글자가 있다 = **예외가 일하는 자리** · 정본이 아직 옛 글자를 들고 코드는 새 글자를 쓴다) ·
 *   `신 도착`(옛 글자는 없고 새 글자가 있다 = 정본이 따라왔다 · 그 줄은 은퇴 후보) ·
 *   `대조 불가`(둘 다 없다 = 서술형 줄 「(걸음 ④ 결론)」 · 「대체 → 8b」 · ⛔조용히 빼지 않고 **센다**).
 */
export function exceptionStatus(canonText, rows) {
  const t = String(canonText);
  return rows.map((r) => {
    /* ★**서술형 줄은 글자로 대지 않는다** — 구·신 어느 쪽에 괄호 주석(「(두 사람 줄 자리 글자)」)이나 「대체 →」·「지움」이
     *   있으면 그 칸은 글자가 아니라 **설명**이다. 첫 판은 그대로 `includes` 해서 `6c` 줄이 「신 도착」으로 떴다
     *   (새 칸 「한 줄 자리」가 정본의 **다른 자리**에 있었을 뿐 — 문법은 성공하고 뜻은 틀린 자리). */
    if (DESCRIPTIVE.test(r.old) || DESCRIPTIVE.test(r.neu)) return { ...r, state: '대조 불가' };
    const hasOld = r.old.length > 0 && t.includes(r.old);
    const hasNew = r.neu.length > 0 && t.includes(r.neu);
    const state = hasOld ? '구 유지' : (hasNew ? '신 도착' : '대조 불가');
    return { ...r, state };
  });
}
/** 서술형 칸 표지 — 괄호 주석 · 「대체 →」 · 「지움」. ⚠️글자 칸의 짧은 말(「판단」)은 정본의 **다른 자리**에서도 맞는다(구간 미한정). */
export const DESCRIPTIVE = /[()]|대체 →|지움/;

/* ══ 행별 대상 판 대조 (2026-09-28 · `0311 §12-3`·`§12-4 4`) ═════════════════════════════
 * ★`exceptionStatus` 는 **정본 한 파일 · 문서 전역 · 칸 하나라도 서술형이면 줄 전체 불가**다. RC17-E 교정 표에서 그 자는
 *   7 줄을 **전부** 「대조 불가」로 냈다 — 셋이 겹쳐서다: ⓐ 8e 의 「지금」은 배지 + 캡션 **두 노드를 「 · 」로 이은 글자**라
 *   문서 전역 `includes` 로는 안 맞는다 · ⓑ 신 칸이 「지운다(…)」 서술이면 **구 칸이 글자여도** 줄을 버렸다 ·
 *   ⓒ 8b·8e 판은 정본이 아니라 `RC16-D-today-steps` 에 있다.
 * ⇒ 등재에 `rowTargets` 가 있는 copy 파일만 이 자로 잰다(없는 파일 = RC16-D 는 옛 자 그대로 · 두 자를 나란히 찍는다).
 *   칸마다 따로 본다: **글자 칸**(서술형 아님 · `attr` 아님)만 그 줄 **판 구간의 텍스트 노드**에 댄다 —
 *   노드 하나와 같거나(`노드`) 이웃 노드를 「 · 」로 이은 것과 같으면(`이음`) 맞음. ⛔부분 문자열은 안 친다(짧은 말이 남의 노드에 맞는다).
 *   줄 상태 = 구 칸이 맞으면 `구 유지` · 아니면 신 칸이 맞으면 `신 도착` · 글자 칸이 없으면 `대조 불가` · 글자 칸이 있는데 안 맞으면 `없음`.
 * ⚠️안 보는 것: 판 **안의 어느 자리**인가(「③ 머리」 같은 칸 위치) · 스타일 값(`attr` 줄) · 서술형 칸의 참.
 */
export const ROW_STATES = Object.freeze(['구 유지', '신 도착', '대조 불가', '없음']);
/** 행별 대상 판 없이 **옛 자로만** 재는 copy 파일(이 자 이전 도착 · 소급 안 한다 · 세어 찍는다). */
export const ROW_TARGETS_LEGACY = Object.freeze(['RC16-D-copy.dc.html']);
const COMP_REL = '_comp-import';
const ROW_BOARD_RE = new RegExp('^(' + ARTBOARD_ID_BODY + ')(?:\\s|$)');

/** 판 하나의 텍스트 노드(주석 제외 · 공백 접기). 판 = `<div id="…"` 여는 태그부터 div 균형 닫힘. 없으면 `null`. */
export function boardTextNodes(src, id) {
  const text = String(src);
  const start = text.indexOf('<div id="' + id + '"');
  if (start < 0) return null;
  const seg = text.slice(start, elementEnd(text, start)).replace(/<!--[\s\S]*?-->/g, '');
  return [...seg.matchAll(/>([^<]+)</g)].map((m) => m[1].replace(/\s+/g, ' ').trim()).filter(Boolean);
}

/**
 * ★★**옛 스펙 섹션 하나의 텍스트 노드**(2026-10-01 · `0332 §10-2` D1 qa G3) — `<span id="C1">` 배지(turn-2 「궁합 · 걸음 1」)는
 *   v2 `<div id>` 판이 아니다. 섹션 = 배지 span 의 **조부모 div**(부모 = 배지 줄 · 조부모 = 그 걸음의 스펙 묶음)를
 *   div 균형 닫힘까지(`elementEnd`). ⛔추측으로 자르지 않는다 — 셋 중 하나라도 어긋나면 **던진다**:
 *   ⓐ `<span id="…">` 가 정확히 **하나** ⓑ 조상 div 가 둘 이상 ⓒ 섹션 안 `<span id` 배지 = 자기 하나(남의 배지를 물면 너무 넓다).
 * @returns {string[]} 텍스트 노드(주석 제외 · 공백 접기)
 */
export function specSectionTextNodes(src, id) {
  const text = String(src);
  const tag = '<span id="' + id + '"';
  const n = text.split(tag).length - 1;
  if (n !== 1) throw new Error('specSection: `' + tag + '` 가 ' + n + ' 개 — 하나여야 섹션을 안다');
  const at = text.indexOf(tag);
  const anc = [];
  for (let p = text.lastIndexOf('<div', at); p >= 0 && anc.length < 2; p = text.lastIndexOf('<div', p - 1)) {
    if (!/[\s>]/.test(text[p + 4] || '')) continue;
    const e = elementEnd(text, p);
    if (e > at) anc.push([p, e]);
  }
  if (anc.length < 2) throw new Error('specSection: `' + tag + '` 의 조부모 div 가 없다 — 섹션 모양을 모른다');
  const seg = text.slice(anc[1][0], anc[1][1]).replace(/<!--[\s\S]*?-->/g, '');
  const badges = seg.match(/<span id="[^"]*"/g) || [];
  if (badges.length !== 1 || badges[0] !== tag) {
    throw new Error('specSection: `' + tag + '` 섹션이 배지 ' + badges.length + ' 개를 문다(' + badges.join(' ') + ') — 너무 넓다');
  }
  return [...seg.matchAll(/>([^<]+)</g)].map((m) => m[1].replace(/\s+/g, ' ').trim()).filter(Boolean);
}
/** `rowTargets` 의 `idShape` 로 쓸 수 있는 꼴(그 밖은 던진다 · 철자 틀림 포함). */
export const ID_SHAPES = Object.freeze(['span', 'v1badge']);
/** ★v1 정본 파일 이름(2026-10-26 · `0366 §19-3`) — `comp-reimport.mjs` 의 `CANON` 과 같은 이름이다(그쪽이 이 파일을 import 하므로 거꾸로 못 읽는다 →
 *   여기 한 곳에 세우고, 같음은 `comp-reimport.test` 가 잠근다). `idShape:'v1badge'` 의 `target` 은 이것 하나만 받는다. */
export const V1_CANON = 'live-Yeona-Redesign.dc.html';

/** 칸 글자가 노드 하나(`노드`) 또는 이웃 노드를 「 · 」로 이은 것(`이음`)과 같은 자리 수. */
export function cellHits(nodes, cell) {
  let node = 0, joined = 0;
  for (let i = 0; i < nodes.length; i += 1) {
    if (nodes[i] === cell) { node += 1; continue; }
    let acc = nodes[i];
    for (let j = i + 1; j < nodes.length && acc.length < cell.length; j += 1) {
      acc += ' · ' + nodes[j];
      if (acc === cell) { joined += 1; break; }
    }
  }
  return { node, joined };
}

/**
 * ★행별 대상 판 대조 — `rowTargets` 가 있는 copy 등재만.
 * @returns {{rows:object[], files:number, skipped:string[]}} `skipped` = rowTargets 없는 copy 파일(옛 자 몫 · 센다)
 */
export function rowTargetStatus(root = ROOT, known = INCOMING_KNOWN) {
  const rows = [];
  const skipped = [];
  let files = 0;
  const cache = new Map();
  const load = (rel) => {
    if (!cache.has(rel)) {
      const p = join(root, COMP_REL, rel);
      if (!existsSync(p)) throw new Error('rowTargetStatus: 대상 파일 부재 `' + COMP_REL + '/' + rel + '` — 댈 상대가 없다');
      cache.set(rel, readFileSync(p, 'utf8'));
    }
    return cache.get(rel);
  };
  const problems = [];
  for (const k of known.filter((x) => x.role === 'copy')) {
    if (!k.rowTargets) {
      skipped.push(k.file);
      /* ★옛 자만 도는 것은 **목록에 있는 것만**이다(RC16-D · 이 자 전에 온 것 · 소급 안 한다) — 새 copy 가 대상 판 등재 없이
       *   들어오면 조용히 옛 자로 떨어지지 않고 문제로 낸다(뮤테이션 실측: rowTargets 를 지운 사본에서 --incoming 이 종료 0 이었다). */
      if (!ROW_TARGETS_LEGACY.includes(k.file)) problems.push('`' + k.file + '` 에 행별 대상 판(rowTargets) 등재가 없다 — 옛 자로 조용히 떨어지지 않는다');
      continue;
    }
    files += 1;
    const table = parseCopyTable(readFileSync(incomingPath(k.file, root), 'utf8'));
    const declared = Object.keys(k.rowTargets);
    const arts = table.map((r) => r.art);
    for (const a of arts) if (!k.rowTargets[a]) throw new Error('rowTargetStatus: `' + k.file + '` 의 줄 「' + a + '」 에 대상 판 등재가 없다');
    for (const a of declared) if (!arts.includes(a)) throw new Error('rowTargetStatus: 등재한 줄 「' + a + '」 가 `' + k.file + '` 표에 없다');
    for (const r of table) {
      const t = k.rowTargets[r.art];
      /* ★★**옛 스펙 섹션의 `<span id>` 배지**(2026-10-01 · `0332 §10-2` D1 · RC21-I `C1`~`C4` · qa G3 로 다시 지음).
       *   첫 판은 이 줄을 「범위 밖 · 대조 불가」로 선언만 했고 근거로 「같은 라벨은 5b·4e·12a 줄이 잰다」를 적었다 —
       *   **반만 참**이었다: C1 「발견 · 끌림」 · C2 「발견 · 긴장」 · C3 「발견 · 요즘 관계」 · C1 해석 → 「」 넷은 짝이 **없다**
       *   (5b·12a 는 「신호 · …」 를 든다). 그리고 `idShape:'span'` 은 **아무 줄에나** 붙어도 초록이었다(뮤테이션 R1·R3·R4·R5 0 울림).
       *   ⇒ 이제 **잰다**: 섹션 = 배지 span 의 조부모 div(`specSectionTextNodes`) · 판정은 판 줄과 같은 자(`cellHits`).
       *   ⛔`span` 을 쓸 수 있는 줄 = 앞머리가 판 id 꼴이 **아니고**(판 꼴이면 판 자로 재라) 대상 파일에 `<span id="줄">` 이 **실제로 있는** 줄뿐 —
       *   아니면 던진다(철자 틀린 꼴 포함). */
      let nodes, board = null, section = null;
      if (t.idShape !== undefined) {
        if (!ID_SHAPES.includes(t.idShape)) throw new Error('rowTargetStatus: 줄 「' + r.art + '」 idShape 「' + t.idShape + '」 를 모른다(' + ID_SHAPES.join('·') + ' 만)');
        /* ★`span` = 판 꼴 줄을 **받지 않는다**(판 꼴이면 판 자로 재라). `v1badge` = 판 꼴 줄을 받는 **유일한** 꼴 — v1 정본의 판은 `<div id>` 가 아니라
         *   배지 `<span id>` 라서(`0366 §19-3`). 산문 사유로 가드를 여는 대신 **파일 정체 + 구조 부재** 셋이 다 참일 때만 연다:
         *   ⓐ target === V1_CANON ⓑ 대상에 `<span id="줄">` 있음 ⓒ 대상에 `<div id="줄">` 없음(있으면 판 자). 하나라도 거짓이면 무엇이 거짓인지 적어 던진다. */
        if (t.idShape === 'span' && ROW_BOARD_RE.test(r.art)) throw new Error('rowTargetStatus: 줄 「' + r.art + '」 는 판 id 꼴이다 — idShape:span 으로 판 자를 피하지 마라(v1 배지 판이면 idShape:v1badge)');
        if (t.idShape === 'v1badge' && t.target !== V1_CANON) throw new Error('rowTargetStatus: 줄 「' + r.art + '」 idShape:v1badge 인데 대상 `' + t.target + '` 이 v1 정본 `' + V1_CANON + '` 이 아니다');
        const src = load(t.target);
        if (!src.includes('<span id="' + r.art + '"')) {
          throw new Error('rowTargetStatus: 줄 「' + r.art + '」 idShape:' + t.idShape + ' 인데 대상 `' + t.target + '` 에 `<span id="' + r.art + '">` 가 없다');
        }
        if (t.idShape === 'v1badge' && src.includes('<div id="' + r.art + '"')) throw new Error('rowTargetStatus: 줄 「' + r.art + '」 idShape:v1badge 인데 대상에 `<div id="' + r.art + '">` 판이 있다 — 판 자로 재라');
        nodes = specSectionTextNodes(src, r.art);
        section = r.art;
      } else {
        const m = ROW_BOARD_RE.exec(r.art);
        if (!m) throw new Error('rowTargetStatus: 줄 「' + r.art + '」 앞머리가 판 id 가 아니다 — 판을 모른다');
        board = m[1];
        nodes = boardTextNodes(load(t.target), board);
        if (!nodes) throw new Error('rowTargetStatus: 대상 `' + t.target + '` 에 판 ' + board + ' 가 없다(줄 「' + r.art + '」) — 대상 판을 잘못 적었다');
      }
      const oldText = !t.attr && !DESCRIPTIVE.test(r.old) && r.old.length > 0;
      const newText = !DESCRIPTIVE.test(r.neu) && r.neu.length > 0;
      const ho = oldText ? cellHits(nodes, r.old) : null;
      const hn = newText ? cellHits(nodes, r.neu) : null;
      const found = (h) => !!h && h.node + h.joined > 0;
      const how = (h) => (h.node ? '노드' : '이음');
      let state, via = null;
      if (found(ho)) { state = '구 유지'; via = how(ho); }
      else if (found(hn)) { state = '신 도착'; via = how(hn); }
      /* ★신 칸이 **빈 칸**(지움 · RC21-I C1 해석 → 「」)이면 「구 칸 글자가 구간에서 사라졌다」가 곧 도착이다 — 빈 글자는 찾을 수 없으니
       *   「없음」으로 떨어뜨리면 지움이 영원히 빨갛다. ⚠️이 길은 「다른 글자로 바뀜」과 못 가른다(출력 `지움` 으로 적는다). */
      else if (oldText && r.neu === '') { state = '신 도착'; via = '지움'; }
      else if (!oldText && !newText) state = '대조 불가';
      else state = '없음';
      /* 관측(판정 밖): 「없음」 줄의 구 칸이 「 · 」 나열이면 원소가 판에 **따로** 몇 개 있나 — 상태를 움직이지 않는다. */
      const parts = state === '없음' && oldText && r.old.includes(' · ')
        ? { have: r.old.split(' · ').filter((p) => nodes.includes(p)).length, of: r.old.split(' · ').length } : null;
      rows.push({ req: k.req, art: r.art, board, section, target: t.target, attr: t.attr || null, absentWhy: t.absentWhy || null,
        oldText, newText, state, via, parts, hitsOld: ho, hitsNew: hn,
        idShape: t.idShape || null, idShapeNote: t.idShape ? (t.idShapeWhy || null) : null });
    }
  }
  /* ★문제 — 사유 없는 「없음」(대상 판을 잘못 적었거나 글자가 사라졌다) · 사유가 있는데 「없음」이 아닌 줄(등재가 썩었다). */
  for (const r of rows) {
    if (r.state === '없음' && !r.absentWhy) problems.push('「' + r.art + '」 없음 — 글자 칸이 대상 ' + (r.board ? '판 ' + r.board : '스펙 섹션 ' + r.section) + ' 에 안 맞는다(사유 미등재)');
    if (r.state !== '없음' && r.absentWhy) problems.push('「' + r.art + '」 는 ' + r.state + ' 인데 absentWhy 가 남아 있다 — 등재가 썩었다');
  }
  return { rows, files, skipped, problems };
}

/** ★span 줄 회계 — 개수와 사유를 **따로** 낸다(`comp-reimport --incoming` 이 한 줄로 찍는다 · R19 가 수를 잠근다). */
export function spanRowSummary(rt) {
  const span = rt.rows.filter((r) => r.idShape === 'span');
  return { count: span.length, sections: [...new Set(span.map((r) => r.section))],
    why: '정본 turn-2 스펙 배지 `<span id>` — v2 `<div id>` 판이 아니라 스펙 섹션(배지 조부모 div · 다른 배지 0)에서 잰다' };
}

/** ★v1 배지 판 줄 회계(`0366 §19-3`) — `span` 줄과 **따로** 센다(`comp-reimport --incoming` 이 한 줄로 찍는다). */
export function v1badgeRowSummary(rt) {
  const v1 = rt.rows.filter((r) => r.idShape === 'v1badge');
  return { count: v1.length, sections: [...new Set(v1.map((r) => r.section))],
    why: 'v1 정본 `' + V1_CANON + '` 의 판 = `<span id>` 배지(div 판 아님) — 파일 정체 + `<div id>` 부재로 열린 꼴(0366 §19-3)' };
}

/**
 * ★**카피 비교(텍스트 노드 다중집합 차)에서 예외를 가른다** — 사라진 글자가 교정 줄의 **구**와 같으면,
 *   생긴 글자가 **신**과 같으면 「교정 표가 설명한다」로 옮긴다. ⛔지우지 않는다 — **따로 세어** 돌려준다.
 * @param {{gone:{text:string,n:number}[], came:{text:string,n:number}[]}} d
 */
export function splitByExceptions(d, rows) {
  const olds = new Set(rows.map((r) => r.old));
  const news = new Set(rows.map((r) => r.neu));
  return {
    gone: d.gone.filter((g) => !olds.has(g.text)), came: d.came.filter((c) => !news.has(c.text)),
    goneExcepted: d.gone.filter((g) => olds.has(g.text)), cameExcepted: d.came.filter((c) => news.has(c.text)),
  };
}
