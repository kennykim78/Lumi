// R3 개정3 묶음2 — HOME(컴프 2a 웜·7a 콜드) 바인드 모듈. web/screens/today.js(REFERENCE)·friend.js·
// work.js·dating.js 패턴을 그대로 미러(신규: 단일 화면 안에서 warm/cold 2-state 분기 — 헤더·히어로·
// 카테고리 그리드는 공유, "오늘의 사람"·"지난 모임" 바디만 상태별로 갈린다. 컴프 2a=관계 모드(웜)·
// 7a=콜드 스타트가 그 두 body 부분의 소스).
//
// 접근 = Option B(strangler). 이 모듈이 승인된 컴프 마크업(home-warm.static.js·home-cold.static.js
// 의 픽셀 진실)을 소유하고, 평범한 ctx 데이터 객체로 값만 주입한다. 기존 DOM 빌더(homeGreeting,
// homeBoardHero, situationGridSection, dailyPeopleSection, recentSummarySection …)는 호출하지 않는다
// (자체 마크업을 뿜어 레이아웃을 밀어냄 → R3 FAIL). 엔진/시드/freeze 무접촉 — 엔진 OUTPUT shape만
// 읽어 ctx 계약 설계.
//
// 구조적 편차(컴프 대비 · 기능상 불가피 · 시각 동일성 유지 — 다른 R3 참조 파일도 동일 관례):
//   · 컴프 "케미 보드" 카드 = 전체가 <a href="#"> 하나(목업 관례) → 여기선 카드 자체는 <div>,
//     내부 [방 만들기]/[코드 입력] 두 개만 개별 data-act(핸들러 2개 필요 · 시각 동일).
//   · 컴프 카테고리 타일 4개 = 각각 <a href="#"> → 여기선 <button type="button" class="act-reset" data-act>
//     (href="#" 네비게이션 부작용 회피 · 시각 동일). ★A11Y-1(2026-11-15): 옛 div/span data-act 는 Tab·Enter·Space 가 안 닿아
//     전부 button 으로 옮겼다 — 기본 버튼 모양은 base.css `:where(.act-reset)` 한 곳이 지운다(모양은 인라인 그대로).
//   · 컴프 폰 프레임(width:430px·border·radius:34px)은 드롭(규칙 5 — 앱 셸이 이미 프레임 제공).
//   · 컴프 하단 탭바 목업은 드롭(규칙 7 — 실제 앱이 별도 렌더, 중복 방지).
//
// 변환 규칙(home-{warm,cold}.static.js → 이 파일):
//   · 목업 텍스트 → ${ctx.*} (사용자 텍스트는 esc() HTML 이스케이프)
//   · 고정 UI 라벨 → ${t(EXISTING_KEY)} (하드코딩 한글 0 · 불변 #2) — ★전량 기존 키 정확 일치
//   · 인라인 hex → var(--token) (tokens.css · 인라인 hex 0). 카테고리 타일·마스코트 아이콘은 전부
//     기존 --mascot-*/--situation-*/--token-* 토큰 재사용(신규 0). 케미보드 히어로만 신규 5토큰
//     (tokens.css §2.9, 컴프 고유 피치/앰버 그라데이션 — 기존 토큰 무매치).
//   · 워드마크(ye●na)·헤더 스파클·해/달/구름/하트/로봇 미니 아이콘 = 컴프 인라인 span/svg를
//     verbatim 보유 + hex→token(공용 Mascot() 미사용 · 다른 R3 파일과 동일 원칙 적용).
//
// ── ctx 계약 ────────────────────────────────────────────────────────────────
// [데이터: 앱 상태/엔진 유래 — 호출부(router)가 채움]
//   warm          boolean  true=웜(관계 모드) 바디 · false=콜드 스타트 바디
//   greeting      string   인사 텍스트, 실명 유무 분기는 호출부가 resolve
//                          (real: t('home.greeting',{name,day}) / anon: t('home.greetingAnon',{day}))
//   categoryTiles string[] 카테고리 순서(situation 키) — 예: ['bored','bond','date','work']
//                          (SITUATIONS SSOT에서 party 제외 필터는 호출부 책임 · 라벨/aria는 이
//                          모듈이 t('home.tile.'+s)/t('situation.'+s)로 내부 resolve → ctx 라벨
//                          필드 불필요 · 아이콘도 이 4개 situation 전용 고정 마스코트를 내부 hardcode)
//   dailyPeople   null | {nickname,score,band,line}[]  "오늘의 사람"(전원·가로 스크롤) · null=콜드(저장 0명)
//     nickname  string  표시명(PII 로컬) · 아바타 이니셜은 이 모듈이 첫 글자 파생(ctx 필드 불필요)
//     score     number  케미 점수
//     band      'good'|'mid'|'caution'  점수 밴드 → 상단 바/아바타/도트 색
//     line      string  한 줄 요약(daily 콘텐츠)
//   coldNeedsSelf boolean  콜드 카드 CTA 분기(v7 E-1) — true=self 생일 부재(온보딩 우회·데이터 삭제
//                          직후)라 "내 생일 넣기"(addBirth) · false/미지정=기본 "첫 사람 저장하기"
//                          (addPerson → 바텀시트). 온보딩 필수화 이후 기본은 항상 false.
//   recentMeetup  null | {title,dateLabel,scoreLabel}  "지난 모임" 최근 1건 · null=빈 seam
//     title       string  모임 제목("홍대 5명 모임")
//     dateLabel   string  날짜("6월 28일")
//     scoreLabel  string  케미 점수 표기(예: t('people.todayScore',{score:88}) = "케미 88")
//                         (이 모듈이 " · "로 dateLabel/scoreLabel 접합 — 순수 구두점, 텍스트 아님)
//   todayDone     boolean  (판 RC38-UX 25b) 그날 오늘 면 걸음 ④ 에 닿았나 — true 면 「오늘」(bored) 타일 하나만 ✓ + home.todayDone.
//                          false/미지정 = 바이트 동일. 만드는 쪽 = app.js homeTodayDone(그날 장면 진행값 · 새 저장 0).
//   resumeRow     null | HTMLElement  (0366 RO · 판 2a-2) 19f 다시 열기 행 노드 — 있으면 mountHome 이 본문 묶음 첫 자식으로 끼운다.
//                          homeHtml 문자열에는 안 든다(없을 때 바이트 동일). 만드는 쪽 = app.js homeResumeRow(플래그 ∧ 살아 있는 포인터).
//   todayLine     null | 'good'|'smooth'|'neutral'|'caution'|'hard'  (RC42 시안) 인사 아래 「오늘 내 운」 한 줄의 밴드.
//                          null/미지정 = 바이트 동일. 만드는 쪽 = app.js homeTodayLine.
// [라벨 GAP: 없음] — 전 라벨이 기존 키 정확 일치(party.title/intro/create, home.board.eyebrow/
//   enterCode, home.categoryQuestion, home.tile.*, home.recentSection/emptyRecent, dailyPeople.title/
//   more, people.empty/todayEmpty, people.addFirstCta, curious.selfGateCta, app.name).
//   (party.intro 는 컴프 원문과 어절 근소 차이 — 기존 app.js homeBoardHero()가 이미 이 키로 채택한
//   선례를 그대로 따름, 신규 GAP 아님.)
//
// mountHome(container, ctx, handlers): innerHTML=homeHtml → 핸들러 배선.
//   handlers = { onCreateRoom, onEnterCode, onSelectCategory(situation), onAddBirth, onAddPerson,
//                onMorePeople, onOpenPerson(index), onOpenMeetup }
//   (호출부가 실제 구현 주입: situationOnSelect('party') 재사용 / join.html 이동 /
//    situationOnSelect(s) / curious self-gate 오픈 / #/people 이동 / person 상세 이동 /
//    history 상세 이동. 여기선 호출만.)

import { t } from '../i18nClient.js';
import { firstChar } from '../firstChar.js';

/* ── HTML 이스케이프(이름/유저텍스트 XSS 가드) ── */
function esc(v) {
  return String(v == null ? '' : v)
    .replace(/&/g, '&amp;')
    .replace(/</g, '&lt;')
    .replace(/>/g, '&gt;')
    .replace(/"/g, '&quot;')
    .replace(/'/g, '&#39;');
}

/* 콜드 카드 CTA — v7 E-1(§C-1·C-2).
 * 기본(온보딩 완료 = self 생일 보유)은 다음 행동이 "사람 저장"이다 → people.addFirstCta + addPerson.
 * self 생일이 없는 상태(온보딩 우회 레거시·데이터 삭제 직후 세션)에서만 생일 게이트를 노출한다
 * → coldNeedsSelf=true 일 때만 curious.selfGateCta + addBirth. "이미 준 생일 재요구" 제거. */
/* 콜드 카드 문구 — F1(v7 QA · 저장 1명 자기모순 수정).
 * 저장 1명은 WARM(2명+)에 미달해 이 카드로 떨어지지만 "아직 저장한 사람이 없어요"는 거짓이다.
 * 0명일 때만 empty 문구, 1명이면 있는 그대로 인정하고 다음 행동(한 명 더)을 제시한다. */
function coldSavedOne(c) {
  return c.coldSavedCount === 1;
}
function coldHeadline(c) {
  return coldSavedOne(c) ? t('people.oneSaved') : t('people.empty');
}
function coldSubline(c) {
  return coldSavedOne(c) ? t('dailyPeople.nudgeOne')
    : c.coldNeedsSelf === true ? t('people.todayEmpty') : t('people.todayEmptyWithBirth');
}

function coldCta(c) {
  const needsSelf = c.coldNeedsSelf === true;
  const act = needsSelf ? 'addBirth' : 'addPerson';
  const label = needsSelf
    ? t('curious.selfGateCta')
    : coldSavedOne(c)
      ? t('people.addMoreCta')
      : t('people.addFirstCta');
  return (
    `<button type="button" class="act-reset" data-act="${act}" style="background:var(--color-primary);color:var(--color-on-primary);` +
    `font-size:14px;font-weight:600;padding:11px 22px;min-height:48px;border-radius:999px;cursor:pointer;">${label}</button>`
  );
}

/* ── 밴드 → 토큰(데이터 색 = band·§9 색 역할 분리) ── */
const BAND_FG = { good: '--token-good-fg', mid: '--token-mid-fg', caution: '--token-caution-fg' };
const BAND_BG = { good: '--token-good-bg', mid: '--token-mid-bg', caution: '--token-caution-bg' };
function bandFg(b) {
  return `var(${BAND_FG[b] || BAND_FG.mid})`;
}
function bandBg(b) {
  return `var(${BAND_BG[b] || BAND_BG.mid})`;
}

/* 헤더 스파클 2점(장식 · 컴프 2a/7a 공통 · gold+lilac 다이아). */
function headerSparkles() {
  return (
    '<span aria-hidden="true" style="position:absolute;left:120px;top:30px;width:5px;height:5px;background:var(--token-mid-fg);transform:rotate(45deg);border-radius:1px;opacity:.5;"></span>' +
    '<span aria-hidden="true" style="position:absolute;left:150px;top:44px;width:3px;height:3px;background:var(--token-caution-fg);transform:rotate(45deg);border-radius:1px;opacity:.5;"></span>'
  );
}

/* ye●na 워드마크(컴프 verbatim span 트릭 — 자기완결 인라인, 다른 R3 파일과 동일 원칙). */
function wordmark() {
  return (
    `<span role="img" aria-label="${esc(t('app.name'))}" style="font-size:17px;font-weight:600;letter-spacing:-0.02em;color:var(--color-text);display:inline-flex;align-items:center;flex:none;">` +
    'ye<span aria-hidden="true" style="width:10px;height:10px;margin:0 1px;border-radius:50%;border:1.5px solid var(--color-text);box-shadow:inset -2.6px 0 0 var(--color-text);display:inline-block;"></span>na</span>'
  );
}

/* 해(sun) 마스코트 60x60(케미보드 히어로 전용 — today.js moon 64px 과 별개 spec). */
function sunMascot60() {
  return (
    '<span style="position:relative;width:60px;height:60px;display:inline-block;">' +
    '<span style="position:absolute;left:3px;top:3px;width:54px;height:54px;border-radius:50%;background:repeating-conic-gradient(var(--mascot-sun-ray) 0deg 14deg,transparent 14deg 45deg);"></span>' +
    '<span style="position:absolute;left:12px;top:12px;width:36px;height:36px;border-radius:50%;background:var(--mascot-sun-body);"></span>' +
    '<span style="position:absolute;left:21px;top:25px;width:5px;height:5px;border-radius:50%;background:var(--mascot-sun-ink);"></span>' +
    '<span style="position:absolute;left:34px;top:25px;width:5px;height:5px;border-radius:50%;background:var(--mascot-sun-ink);"></span>' +
    '<span style="position:absolute;left:24px;top:30px;width:12px;height:7px;border-bottom:2.5px solid var(--mascot-sun-ink);border-radius:0 0 12px 12px;"></span>' +
    '<span style="position:absolute;left:17px;top:31px;width:7px;height:5px;border-radius:50%;background:var(--mascot-sun-cheek);"></span>' +
    '<span style="position:absolute;left:36px;top:31px;width:7px;height:5px;border-radius:50%;background:var(--mascot-sun-cheek);"></span>' +
    '</span>'
  );
}

/* 지난 모임 행 미니 아이콘(26x26 · 해 광선+몸통만, 얼굴 생략 — 컴프 실측 그대로). */
function sunMiniIcon() {
  return (
    '<span style="position:relative;width:26px;height:26px;display:inline-block;">' +
    '<span style="position:absolute;left:1px;top:1px;width:24px;height:24px;border-radius:50%;background:repeating-conic-gradient(var(--mascot-sun-ray) 0deg 14deg,transparent 14deg 45deg);"></span>' +
    '<span style="position:absolute;left:6px;top:6px;width:14px;height:14px;border-radius:50%;background:var(--mascot-sun-body);"></span>' +
    '</span>'
  );
}

/* 카테고리 타일 44x44 미니 아이콘(4종 · 각 마스코트 톤 재사용 · 컴프 값 verbatim). */
const TILE_ICON = {
  bored:
    '<span style="position:relative;width:44px;height:44px;flex:none;display:inline-block;">' +
    '<span style="position:absolute;right:0;top:0;width:7px;height:7px;background:var(--mascot-star);border-radius:2px;transform:rotate(45deg);"></span>' +
    '<span style="position:absolute;left:4px;top:6px;width:34px;height:34px;border-radius:50%;background:var(--mascot-moon-body);"></span>' +
    '<span style="position:absolute;left:13px;top:20px;width:6px;height:4px;border-bottom:2px solid var(--mascot-moon-ink);border-radius:0 0 8px 8px;"></span>' +
    '<span style="position:absolute;left:24px;top:20px;width:6px;height:4px;border-bottom:2px solid var(--mascot-moon-ink);border-radius:0 0 8px 8px;"></span>' +
    '<span style="position:absolute;left:10px;top:25px;width:6px;height:3px;border-radius:50%;background:var(--mascot-moon-cheek);"></span>' +
    '<span style="position:absolute;left:28px;top:25px;width:6px;height:3px;border-radius:50%;background:var(--mascot-moon-cheek);"></span>' +
    '<span style="position:absolute;left:18px;top:26px;width:6px;height:4px;border-bottom:2px solid var(--mascot-moon-ink);border-radius:0 0 8px 8px;"></span>' +
    '</span>',
  bond:
    '<span style="position:relative;width:44px;height:44px;flex:none;display:inline-block;">' +
    '<span style="position:absolute;left:3px;top:17px;width:38px;height:20px;border-radius:12px;background:var(--mascot-cloud-body);"></span>' +
    '<span style="position:absolute;left:6px;top:10px;width:18px;height:18px;border-radius:50%;background:var(--mascot-cloud-body);"></span>' +
    '<span style="position:absolute;left:21px;top:8px;width:20px;height:20px;border-radius:50%;background:var(--mascot-cloud-body);"></span>' +
    '<span style="position:absolute;left:15px;top:21px;width:4px;height:4px;border-radius:50%;background:var(--mascot-cloud-ink);"></span>' +
    '<span style="position:absolute;left:26px;top:21px;width:4px;height:4px;border-radius:50%;background:var(--mascot-cloud-ink);"></span>' +
    '<span style="position:absolute;left:19px;top:25px;width:8px;height:4px;border-bottom:2px solid var(--mascot-cloud-ink);border-radius:0 0 8px 8px;"></span>' +
    '</span>',
  date:
    '<span style="position:relative;width:44px;height:44px;flex:none;display:inline-block;">' +
    '<span style="position:absolute;left:17px;top:0;width:5px;height:5px;border-radius:50%;background:var(--mascot-heart-antenna);"></span>' +
    '<span style="position:absolute;left:21px;top:0;width:5px;height:5px;border-radius:50%;background:var(--mascot-heart-antenna);"></span>' +
    '<span style="position:absolute;left:19px;top:3px;width:5px;height:5px;background:var(--mascot-heart-antenna);transform:rotate(45deg);"></span>' +
    '<span style="position:absolute;left:5px;top:9px;width:33px;height:33px;border-radius:50%;background:var(--mascot-heart-body);"></span>' +
    '<span style="position:absolute;left:14px;top:22px;width:4px;height:4px;border-radius:50%;background:var(--mascot-heart-ink);"></span>' +
    '<span style="position:absolute;left:26px;top:22px;width:4px;height:4px;border-radius:50%;background:var(--mascot-heart-ink);"></span>' +
    '<span style="position:absolute;left:9px;top:26px;width:7px;height:4px;border-radius:50%;background:var(--mascot-heart-cheek);"></span>' +
    '<span style="position:absolute;left:28px;top:26px;width:7px;height:4px;border-radius:50%;background:var(--mascot-heart-cheek);"></span>' +
    '<span style="position:absolute;left:18px;top:29px;width:7px;height:4px;border-bottom:2px solid var(--mascot-heart-ink);border-radius:0 0 8px 8px;"></span>' +
    '</span>',
  work:
    '<span style="position:relative;width:44px;height:44px;flex:none;display:inline-block;">' +
    '<span style="position:absolute;left:21px;top:1px;width:2px;height:7px;background:var(--mascot-block-antenna);"></span>' +
    '<span style="position:absolute;left:18px;top:0;width:7px;height:7px;border-radius:50%;background:var(--mascot-star);"></span>' +
    '<span style="position:absolute;left:6px;top:9px;width:32px;height:32px;border-radius:11px;background:var(--mascot-block-body);"></span>' +
    '<span style="position:absolute;left:15px;top:21px;width:4px;height:4px;border-radius:50%;background:var(--mascot-block-ink);"></span>' +
    '<span style="position:absolute;left:26px;top:21px;width:4px;height:4px;border-radius:50%;background:var(--mascot-block-ink);"></span>' +
    '<span style="position:absolute;left:18px;top:29px;width:9px;height:2px;border-radius:2px;background:var(--mascot-block-ink);"></span>' +
    '</span>',
};

/* 콜드 스타트 "저장 0명" 삽화 2종(달+구름 · 컴프 raw <svg> verbatim, fill/stroke만 토큰화). */
function coldPeopleIllustration() {
  return (
    '<span style="position:relative;width:92px;height:60px;display:inline-block;">' +
    '<span style="position:absolute;left:2px;top:4px;width:50px;height:50px;display:inline-block;opacity:.9;">' +
    '<svg viewBox="0 0 54 54" width="50" height="50" aria-hidden="true"><rect x="46" y="0" width="8" height="8" rx="1.5" transform="rotate(45 50 4)" fill="var(--mascot-star)"/><circle cx="26" cy="28" r="21" fill="var(--mascot-moon-body)"/><path d="M16 25 Q20 30 24 25" fill="none" stroke="var(--mascot-moon-ink)" stroke-width="2" stroke-linecap="round"/><path d="M30 25 Q34 30 38 25" fill="none" stroke="var(--mascot-moon-ink)" stroke-width="2" stroke-linecap="round"/><ellipse cx="15.5" cy="33" rx="3.5" ry="2" fill="var(--mascot-moon-cheek)"/><ellipse cx="38.5" cy="33" rx="3.5" ry="2" fill="var(--mascot-moon-cheek)"/><path d="M22 33 Q26 38 30 33" fill="none" stroke="var(--mascot-moon-ink)" stroke-width="2" stroke-linecap="round"/></svg>' +
    '</span>' +
    '<span style="position:absolute;right:0;top:20px;width:42px;height:42px;display:inline-block;opacity:.9;">' +
    '<svg viewBox="0 0 54 54" width="42" height="42" aria-hidden="true"><rect x="4" y="20" width="46" height="24" rx="12" fill="var(--mascot-cloud-body)"/><circle cx="19" cy="23" r="11" fill="var(--mascot-cloud-body)"/><circle cx="38" cy="21" r="12" fill="var(--mascot-cloud-body)"/><circle cx="20.5" cy="28.5" r="2.5" fill="var(--mascot-cloud-ink)"/><circle cx="34.5" cy="28.5" r="2.5" fill="var(--mascot-cloud-ink)"/><path d="M23 31 Q27.5 36 32 31" fill="none" stroke="var(--mascot-cloud-ink)" stroke-width="2" stroke-linecap="round"/></svg>' +
    '</span>' +
    '</span>'
  );
}

/* "오늘의 사람" 카드 1장(웜 상태 · 최대 3장 가로 스크롤). 아바타 이니셜=닉네임 첫 글자(파생). */
function dailyCard(item, index) {
  const it = item || {};
  const initial = esc(firstChar(it.nickname));
  return (
    `<button type="button" class="act-reset" data-act="person" data-index="${index}" style="display:flex;flex-direction:column;flex:0 0 156px;background:var(--color-surface);border:1px solid var(--color-border);border-radius:20px;overflow:hidden;cursor:pointer;">` +
    `<div style="height:6px;background:${bandFg(it.band)};"></div>` +
    '<div style="padding:16px;display:flex;flex-direction:column;gap:12px;">' +
    '<div style="display:flex;align-items:center;justify-content:space-between;">' +
    `<div style="width:44px;height:44px;border-radius:50%;background:${bandBg(it.band)};color:${bandFg(it.band)};display:flex;align-items:center;justify-content:center;font-size:17px;font-weight:600;">${initial}</div>` +
    `<div role="img" aria-label="${esc(t('people.scoreName', { score: it.score }))}" style="display:flex;align-items:baseline;gap:5px;"><span style="width:8px;height:8px;border-radius:50%;background:${bandFg(it.band)};display:inline-block;"></span><span style="font-size:34px;font-weight:300;line-height:1;">${esc(it.score)}</span></div>` +
    '</div>' +
    `<div><div style="font-size:16px;font-weight:600;">${esc(it.nickname)}</div><div style="font-size:var(--type-body-size);color:var(--color-text-muted);line-height:var(--type-body-line);margin-top:4px;">${esc(it.line)}</div></div>` +
    '</div></button>'
  );
}

/**
 * 컴프 2a/7a 아트보드 마크업 문자열(마스코트=컴프 인라인 span/svg를 이 문자열 안에 verbatim 보유).
 * @param {object} ctx 상단 ctx 계약 참조
 * @returns {string}
 */
export function homeHtml(ctx) {
  const c = ctx || {};
  if (c.fourCategories === true) return homeMainHtml(c);
  const tiles = Array.isArray(c.categoryTiles) ? c.categoryTiles : [];
  const people = Array.isArray(c.dailyPeople) ? c.dailyPeople : null;
  const recent = c.recentMeetup || null;

  /* ★판 RC38-UX 25b(0442 §2 C-7) — 「오늘」(bored) 타일 **하나만** 봤음 표시. 조건 = 그날 오늘 면 걸음 ④ 에 닿음(호출부가
     그날 장면 진행값으로 채운다 · 새 저장 0). 꺼짐 = 바이트 동일. 표시 = 왼쪽 위 원 16 · ✓(v2revisit.glyphDone · 읽어 주기 숨김) ·
     sage 짝(23a 완료 표시와 같은 색) + 「오늘」 아래 보조 글자 home.todayDone(t-caption · muted). ⛔말줄임 · nowrap 0 — 두 줄이면
     격자(기본 stretch)가 타일 넷을 같이 키운다. 다른 타일은 0 변화. */
  const todayDone = c.todayDone === true;
  const tileKey = (s) => 'home.tile.' + s;
  const tilesHtml = tiles
    .map((s) => {
      const done = todayDone && s === 'bored';
      return (
        `<button type="button" class="act-reset" data-act="category" data-situation="${esc(s)}" style="background:var(--situation-${s});border-radius:18px;padding:14px 4px 12px;display:flex;flex-direction:column;align-items:center;gap:9px;cursor:pointer;${done ? 'position:relative;' : ''}">` +
        (done
          ? `<span data-role="done-mark" aria-hidden="true" style="position:absolute;left:8px;top:8px;width:16px;height:16px;border-radius:50%;background:var(--palette-sage-tint);color:var(--palette-sage);display:flex;align-items:center;justify-content:center;font-size:10px;font-weight:700;line-height:1;">${t('v2revisit.glyphDone')}</span>`
          : '') +
        (TILE_ICON[s] || '') +
        (done
          ? '<span style="display:flex;flex-direction:column;align-items:center;gap:2px;margin-top:-6px;">' +
            `<span style="font-size:var(--type-label-size);line-height:var(--type-label-line);font-weight:600;color:var(--color-text);">${t(tileKey(s))}</span>` +
            `<span data-role="todayDone" style="font-size:var(--type-caption-size);line-height:var(--type-caption-line);color:var(--color-text-muted);text-align:center;">${t('home.todayDone')}</span>` +
            '</span>'
          : `<span style="font-size:var(--type-label-size);line-height:var(--type-label-line);font-weight:600;color:var(--color-text);">${t(tileKey(s))}</span>`) +
        '</button>'
      );
    })
    .join('\n              ');

  const peopleBody = people
    ? '<div style="display:flex;align-items:center;justify-content:space-between;padding:0 2px;">' +
      `<span style="font-size:16px;font-weight:600;">${t('dailyPeople.title')}</span>` +
      `<button type="button" class="act-reset tap-hit" data-act="morePeople" style="font-size:var(--type-label-size);line-height:var(--type-label-line);color:var(--action-help-fg);cursor:pointer;">${t('dailyPeople.more')} ›</button>` +
      '</div>' +
      /* DS-2b1 ② — 점수 칸 묶음의 공통 라벨 한 줄(카드마다 긴 라벨 0 · 분모 · 해명 0 · design.md 2.21). 카드의 접근 이름은 「오늘의 케미 {score}」. */
      `<div style="font-size:var(--type-caption-size);line-height:var(--type-caption-line);color:var(--action-help-fg);padding:0 2px;">${t('people.scoreLabel')}</div>` +
      `<div style="display:flex;gap:12px;overflow-x:auto;padding:2px 0 6px;">${people
        .map(dailyCard)
        .join('')}</div>`
    /* ★★2026-08-26(지시 `0100` 조건 2 ①) — **콜드일 때의 제목은 컴프 `7c` 것을 쓴다.**
     *   따뜻할 때는 `dailyPeople.title`(「오늘의 사람」)이고, 콜드(저장 0~1명)일 때 컴프 `7c` 는
     *   **「오늘 잘 맞는 사람」**(`people.todayTitle`)이라 적었다 — 아직 사람이 없으니 「오늘의 사람」이
     *   가리킬 것이 없고, 컴프는 **무엇이 열릴지**를 말한다.
     *   ⚠️★**줄을 더하지 않고 바꿨다.** 발주는 「넣어라」였지만 이 자리엔 이미 제목이 있어서
     *   더하면 **한 카드에 제목이 둘**이 된다(`오늘의 사람` + `오늘 잘 맞는 사람`).
     *   ⇒ 콜드 분기 **한 줄만** 바뀐다(조건 2ⓒ 「넓게 건드리지 마라」). */
    : `<div style="font-size:16px;font-weight:600;padding:0 2px;">${t('people.todayTitle')}</div>` +
      '<div style="background:var(--color-surface);border:1px solid var(--color-border);border-radius:20px;padding:26px 20px;display:flex;flex-direction:column;align-items:center;gap:14px;text-align:center;">' +
      coldPeopleIllustration() +
      `<div style="font-size:14px;color:var(--color-text-muted);line-height:1.5;">${coldHeadline(c)}<br><span style="font-size:var(--type-caption-size);line-height:var(--type-caption-line);color:var(--color-text-muted);">${coldSubline(c)}</span></div>` +
      coldCta(c) +
      '</div>';

  const recentBody = recent
    ? '<button type="button" class="act-reset" data-act="openMeetup" style="background:var(--color-surface);border:1px solid var(--color-border);border-radius:18px;padding:15px 18px;display:flex;align-items:center;gap:14px;cursor:pointer;">' +
      `<div style="width:40px;height:40px;border-radius:12px;background:var(--situation-party);display:flex;align-items:center;justify-content:center;">${sunMiniIcon()}</div>` +
      `<div style="flex:1;min-width:0;overflow-wrap:anywhere;"><div style="font-size:15px;font-weight:600;">${esc(recent.title)}</div><div style="font-size:12.5px;color:var(--color-text-faint);margin-top:2px;">${esc(recent.dateLabel)} · ${esc(recent.scoreLabel)}</div></div>` +
      '<span style="color:var(--color-text-faint);font-size:18px;">›</span>' +
      '</button>'
    : `<div style="background:var(--color-surface-alt);border-radius:16px;padding:16px 18px;font-size:var(--type-caption-size);line-height:var(--type-caption-line);color:var(--color-text-muted);">${t('home.emptyRecent')}</div>`;

  return `      <div style="display:flex;flex-direction:column;color:var(--color-text);margin-top:calc(-1 * var(--space-2xl));margin-inline:calc(-1 * var(--space-xl));">
        <div style="position:relative;padding:34px 24px 0;display:flex;justify-content:space-between;${c.todayLine ? 'align-items:flex-start' : 'align-items:center'};gap:var(--space-md);">
          ${headerSparkles()}
          ${c.todayLine
    ? `<div style="display:flex;flex-direction:column;gap:var(--space-xs);min-width:0;"><span style="font-size:14px;color:var(--color-text-muted);">${esc(c.greeting)}</span><p style="margin:0;font-size:var(--type-body-size);line-height:var(--type-body-line);color:var(--color-text);word-break:keep-all;overflow-wrap:break-word;">${esc(t(`home.todayLine.${c.todayLine}`))}</p></div>`
    : `<span style="font-size:14px;color:var(--color-text-muted);min-width:0;word-break:keep-all;overflow-wrap:break-word;">${esc(c.greeting)}</span>`}
          ${wordmark()}
        </div>
        <div style="padding:20px 24px 26px;display:flex;flex-direction:column;gap:26px;">

          <!-- chemistry board hero -->
          <div style="background:linear-gradient(140deg,var(--home-hero-grad-start),var(--home-hero-grad-end));border:1px solid var(--home-hero-border);border-radius:26px;padding:22px;position:relative;overflow:hidden;">
            <span aria-hidden="true" style="position:absolute;right:26px;top:20px;width:6px;height:6px;background:var(--home-hero-cta-bg);transform:rotate(45deg);border-radius:1px;opacity:.5;"></span>
            <span aria-hidden="true" style="position:absolute;right:60px;top:34px;width:4px;height:4px;background:var(--home-hero-cta-bg);transform:rotate(45deg);border-radius:1px;opacity:.4;"></span>
            <div style="display:flex;flex-wrap:wrap;align-items:center;gap:16px;">
              <span aria-hidden="true" style="width:66px;height:66px;flex:none;display:flex;align-items:center;justify-content:center;">${sunMascot60()}</span>
              <div style="flex:1 1 9em;min-width:0;">
                <div style="font-size:12px;color:var(--color-accent-warm);font-weight:700;letter-spacing:0.03em;margin-bottom:4px;">${t('home.board.eyebrow')}</div>
                <div style="font-size:23px;font-weight:700;letter-spacing:-0.02em;line-height:1.2;">${t('party.title')}</div>
                <div style="font-size:13px;color:var(--home-hero-desc);margin-top:5px;line-height:1.5;">${t('party.intro')}</div>
              </div>
            </div>
            <div style="margin-top:18px;display:flex;flex-wrap:wrap;align-items:center;gap:10px;">
              <button type="button" class="act-reset" data-act="createRoom" style="flex:1;background:var(--home-hero-cta-bg);color:var(--color-on-primary);text-align:center;font-size:var(--action-label-on-pastel-size);font-weight:var(--action-label-on-pastel-weight);padding:13px 8px;white-space:nowrap;min-height:48px;border-radius:999px;cursor:pointer;">${t('party.create')}</button>
              <button type="button" class="act-reset" data-act="enterCode" style="background:var(--color-surface);color:var(--color-text);font-size:14px;font-weight:600;padding:13px 18px;min-height:48px;border-radius:999px;border:1px solid var(--home-hero-border);cursor:pointer;">${t('home.board.enterCode')}</button>
            </div>
          </div>

          <!-- category grid -->
          <div style="display:flex;flex-direction:column;gap:12px;">
            <div style="font-size:14px;color:var(--color-text-muted);padding-left:2px;">${t('home.categoryQuestion')}</div>
            <p class="t-body t-muted" data-copy-help="home.categoryHelp">${esc(t('home.categoryHelp'))}</p>
            <div style="display:grid;grid-template-columns:repeat(4,1fr);gap:10px;">
              ${tilesHtml}
            </div>
          </div>

          <!-- daily people -->
          <div style="display:flex;flex-direction:column;gap:12px;">
            ${peopleBody}
          </div>

          <!-- recent meetup -->
          <div style="display:flex;flex-direction:column;gap:12px;">
            <div style="font-size:16px;font-weight:600;padding:0 2px;">${t('home.recentSection')}</div>
            ${recentBody}
          </div>

        </div>
      </div>
`;
}

/* ── 새 홈(플래그 v2Category4) — 승인 시안 k1-mocks.html 의 홈 세 상태 ──
 * 인사 아래는 「모임 궁합」 큰 칸이 먼저이고, 그 아래 작은 칸 셋 · 오늘 잘 맞는 사람 · 지난 모임. 방 복귀 줄과 지난 모임 다시 보기 카드는
 * 마운트 뒤 큰 칸 바로 아래에 끼운다(afterHero). todayContinue = 하던 곳의 상태 키(home.cont.*) · todayDone = 그날 결과를 봄. */
const MAIN_BUTTON = 'min-height:50px;padding:10px 16px;border-radius:999px;font-size:16px;line-height:1.4;text-align:center;cursor:pointer;';
const CENTER = 'display:flex;align-items:center;justify-content:center;';
function mainTile(s, c) {
  const today = s === 'bored';
  const cont = today && c.todayContinue ? c.todayContinue : null;
  const done = today && !cont && c.todayDone === true;
  const state = cont ? [`home.cont.${cont}`, 'todayContinue'] : done ? ['home.todayDone', 'todayDone'] : null;
  return (
    `<button type="button" class="act-reset" data-act="category" data-situation="${esc(s)}" style="min-width:0;background:var(--situation-${s});border-radius:18px;padding:14px 4px 12px;display:flex;flex-direction:column;align-items:center;gap:8px;text-align:center;cursor:pointer;">` +
    (TILE_ICON[s] || '') +
    `<span style="font-size:14px;line-height:1.3;font-weight:600;color:var(--color-text);">${t(`home.four.${s}`)}</span>` +
    (state ? `<span data-role="${state[1]}" style="font-size:13px;line-height:1.4;font-weight:400;color:var(--mascot-moon-ink);">${t(state[0])}</span>` : '') +
    (cont ? `<span data-role="goOn" style="align-self:stretch;margin:0 4px;min-height:38px;padding:6px 4px;border-radius:999px;background:var(--color-primary);color:var(--color-on-primary);font-size:14px;line-height:1.4;font-weight:700;${CENTER}">${t('home.cont.action')}</span>` : '') +
    '</button>'
  );
}
function mainEmptyPeople(c) {
  const needsSelf = c.coldNeedsSelf === true;
  const one = coldSavedOne(c);
  const text = one ? `${t('people.oneSaved')}\n${t('dailyPeople.nudgeOne')}`
    : needsSelf ? t('home.emptyPeopleNeedsBirth') : t('home.emptyPeople');
  const label = needsSelf ? t('curious.selfGateCta') : one ? t('people.addMoreCta') : t('people.addFirstCta');
  return (
    '<div style="background:var(--color-surface);border:1px solid var(--color-border);border-radius:20px;padding:22px 18px;display:flex;flex-direction:column;align-items:center;gap:12px;text-align:center;color:var(--color-text-muted);font-size:14px;">' +
    `<p style="margin:0;white-space:pre-line;">${text}</p>` +
    `<button type="button" class="act-reset" data-act="${needsSelf ? 'addBirth' : 'addPerson'}" style="${MAIN_BUTTON}font-size:15px;font-weight:700;background:var(--color-primary);color:var(--color-on-primary);">${label}</button>` +
    '</div>'
  );
}
function homeMainHtml(c) {
  const tiles = Array.isArray(c.categoryTiles) ? c.categoryTiles : [];
  const people = Array.isArray(c.dailyPeople) ? c.dailyPeople : null;
  const heading = (text) => `<h3 style="margin:0 0 12px;font-size:16px;line-height:1.6;font-weight:600;">${text}</h3>`;
  const peopleBody = people
    ? '<div style="display:flex;align-items:center;justify-content:space-between;">' +
      heading(t('dailyPeople.title')) +
      `<button type="button" class="act-reset tap-hit" data-act="morePeople" style="font-size:var(--type-label-size);line-height:var(--type-label-line);color:var(--action-help-fg);cursor:pointer;">${t('dailyPeople.more')} ›</button>` +
      '</div>' +
      `<div style="font-size:var(--type-caption-size);line-height:var(--type-caption-line);color:var(--action-help-fg);">${t('people.scoreLabel')}</div>` +
      `<div style="display:flex;gap:12px;overflow-x:auto;padding:8px 0 6px;">${people.map(dailyCard).join('')}</div>`
    : heading(t('people.todayTitle')) + mainEmptyPeople(c);
  return `<div style="display:flex;flex-direction:column;color:var(--color-text);line-height:1.6;word-break:keep-all;overflow-wrap:anywhere;margin-top:calc(-1 * var(--space-2xl));margin-inline:calc(-1 * var(--space-xl));">
    <div style="padding:30px 22px 0;display:flex;justify-content:space-between;align-items:flex-start;gap:12px;">
      <div style="min-width:0;"><span style="display:block;font-size:14px;color:var(--color-text-muted);">${esc(c.greeting)}</span>${c.todayLine ? `<p style="margin:4px 0 0;font-size:15px;line-height:1.6;">${esc(t(`home.todayLine.${c.todayLine}`))}</p>` : ''}</div>
      ${wordmark()}
    </div>
    <div style="padding:24px 22px 26px;display:flex;flex-direction:column;gap:24px;">
      <div style="background:linear-gradient(140deg,var(--home-hero-grad-start),var(--home-hero-grad-end));border:1px solid var(--home-hero-border);border-radius:26px;padding:20px;">
        <div style="display:flex;align-items:center;gap:14px;">
          <span aria-hidden="true" style="width:66px;height:66px;flex:none;${CENTER}">${sunMascot60()}</span>
          <div style="flex:1;min-width:0;">
            <span style="display:block;font-size:13px;font-weight:700;color:var(--home-hero-desc);">${t('home.board.eyebrow')}</span>
            <h3 style="margin:0;font-size:22px;line-height:1.3;letter-spacing:-0.02em;">${t('party.title')}</h3>
            <p style="margin:4px 0 0;font-size:14px;line-height:1.5;color:var(--home-hero-desc);">${t('party.intro')}</p>
          </div>
        </div>
        <div style="margin-top:16px;display:flex;flex-wrap:wrap;gap:10px;">
          <button type="button" class="act-reset" data-act="createRoom" style="${MAIN_BUTTON}flex:1 1 120px;background:var(--home-hero-cta-bg);color:var(--color-on-primary);font-size:19px;font-weight:700;">${t('party.create')}</button>
          <button type="button" class="act-reset" data-act="enterCode" style="${MAIN_BUTTON}flex:1 1 120px;background:var(--color-surface);color:var(--color-text);font-weight:500;border:1px solid var(--color-border);">${t('home.board.enterCode')}</button>
        </div>
      </div>
      <div role="group" aria-label="${esc(t('home.tilesName'))}" style="display:grid;grid-template-columns:repeat(3,minmax(0,1fr));gap:10px;">
        ${tiles.map((s) => mainTile(s, c)).join('\n        ')}
      </div>
      <div>${peopleBody}</div>
      <div>${heading(t('home.recentSection'))}${recentHtml(c.recentMeetup || null, 'padding:14px 16px;font-size:14px;line-height:1.6;')}</div>
    </div>
  </div>
`;
}

/* 지난 모임 — 기록 한 줄(누르면 열림) 또는 빈 안내. */
function recentHtml(recent, emptyType) {
  return recent
    ? '<button type="button" class="act-reset" data-act="openMeetup" style="width:100%;background:var(--color-surface);border:1px solid var(--color-border);border-radius:18px;padding:15px 18px;display:flex;align-items:center;gap:14px;cursor:pointer;">' +
      `<div style="width:40px;height:40px;border-radius:12px;background:var(--situation-party);display:flex;align-items:center;justify-content:center;">${sunMiniIcon()}</div>` +
      `<div style="flex:1;min-width:0;overflow-wrap:anywhere;"><div style="font-size:15px;font-weight:600;">${esc(recent.title)}</div><div style="font-size:12.5px;color:var(--color-text-faint);margin-top:2px;">${esc(recent.dateLabel)} · ${esc(recent.scoreLabel)}</div></div>` +
      '<span style="color:var(--color-text-faint);font-size:18px;">›</span>' +
      '</button>'
    : `<div style="background:var(--color-surface-alt);border-radius:16px;color:var(--color-text-muted);${emptyType}">${t('home.emptyRecent')}</div>`;
}

/**
 * 컨테이너에 렌더 + 핸들러 배선.
 * (마스코트=컴프 2a/7a 인라인 span/svg를 homeHtml 안에 verbatim 보유 — 공용 Mascot() 미사용.
 *  다른 R3 파일과 동일 원칙: 공용 컴포넌트는 컴프에서 드리프트하므로 컴프 SVG를 토큰화해 그대로 쓴다.)
 * @param {HTMLElement} container
 * @param {object} ctx  homeHtml ctx 계약
 * @param {{onCreateRoom?:Function,onEnterCode?:Function,onSelectCategory?:(situation:string)=>void,
 *   onAddBirth?:Function,onAddPerson?:Function,onMorePeople?:Function,onOpenPerson?:(index:number)=>void,
 *   onOpenMeetup?:Function}} [handlers]
 */
export function mountHome(container, ctx, handlers = {}) {
  container.innerHTML = homeHtml(ctx);

  /* ★0366 RO — 19f 다시 열기 행(판 2a-2). homeHtml 문자열은 그대로(바이트 동일) — 행은 호출부가 만든 노드를 **마운트 뒤** 본문 묶음
   *   (padding 20/24/26 · gap 26)의 둘째 자식으로 끼운다 = 케미 보드 바로 아래. ctx.resumeRow 없음 = 아무 일 없음. */
  const resumeRow = ctx && ctx.resumeRow;
  if (resumeRow && typeof resumeRow.nodeType === 'number') {
    const body = container.firstElementChild && container.firstElementChild.children[1];
    if (body) {
      resumeRow.style.margin = '0';   // 문 목록용 아래 여백(16)은 이 자리에선 gap 26 이 대신한다(판 값 · 이중 여백 방지)
      // 큰 칸(모임 궁합) 위에는 인사만 — 행은 그 바로 아래.
      body.insertBefore(resumeRow, body.children[1] || null);
    }
  }

  const wire = (sel, fn) => {
    const el = container.querySelector(sel);
    if (el && typeof fn === 'function') el.addEventListener('click', fn);
  };
  wire('[data-act="createRoom"]', handlers.onCreateRoom);
  wire('[data-act="enterCode"]', handlers.onEnterCode);
  wire('[data-act="addBirth"]', handlers.onAddBirth);
  wire('[data-act="addPerson"]', handlers.onAddPerson);
  wire('[data-act="morePeople"]', handlers.onMorePeople);
  wire('[data-act="openMeetup"]', handlers.onOpenMeetup);

  if (typeof handlers.onSelectCategory === 'function') {
    container.querySelectorAll('[data-act="category"]').forEach((el) => {
      el.addEventListener('click', () => handlers.onSelectCategory(el.dataset.situation));
    });
  }
  if (typeof handlers.onOpenPerson === 'function') {
    container.querySelectorAll('[data-act="person"]').forEach((el) => {
      el.addEventListener('click', () => handlers.onOpenPerson(Number(el.dataset.index)));
    });
  }
}
