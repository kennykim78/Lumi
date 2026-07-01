/**
 * LUMI — 웹 클라이언트 진입 + 해시 라우터 (빌드리스 ESM)
 *
 * 화면(lumi-plan-v2 §4): #/(상황 홈 S1)·#/today·#/couple·#/party/:id·#/share·#/people·#/settings.
 * 불변 #2: 모든 노출 문자열은 t() 경유(하드코딩 0). #4: 홈은 상황 카드로 진입.
 * #5: 사람 저장은 결과의 부산물 — 홈은 선입력 폼이 아니라 seam("저장한 사람" 섹션)만.
 *
 * 본문은 대부분 t() placeholder + // B3/B4 — 실제 엔진 배선은 후속 트랙.
 */
import { initI18n, t, getLanguage, getCountry } from './i18nClient.js';
import {
  trackSessionStart,
  trackSituationSelect,
  trackBoardGenerate,
  trackCardShareTap,
  trackShareComplete,
  trackFortuneReveal,
  trackRoomJoin,
  trackDropOff,
  trackReportPurchase,
} from './analytics.js';
import { SituationCard } from './ui/SituationCard.js';
import { ChemistryCard } from './ui/ChemistryCard.js';
import { ShareCard } from './ui/ShareCard.js';
import { BirthInput } from './ui/BirthInput.js';
import { TodayCard } from './ui/TodayCard.js';
import { RoomCode } from './ui/RoomCode.js';
import { Roster } from './ui/Roster.js';
import { loadPack, loadEnginePack, loadFortunePack } from './contentClient.js';
import { memo } from './engineCache.js';
import { getSoloUser } from './identity.js';
import { generateDaily } from '../engine/fortune.js';
import { createRoom, getRoom, isError } from './roomClient.js';
import { startPolling } from './poller.js';
import { renderTo as renderQrTo } from './qr.js';
import { renderShareCard } from './capture.js';
import { computeBoard, BoardView } from './boardView.js';
import { buildShareData, shareOrDownload, downloadCard } from './share.js';
import { generatePairwise } from '../engine/relationship.js';
import { personFromRaw } from '../engine/person.js';
import { pairSeed } from '../engine/seed.js';
import {
  createReport,
  getReport,
  getPrice,
  completeMockPayment,
  isError as isReportError,
} from './reportClient.js';

/** 2~3초 폴링 주기(lumi-plan-v2 §1.2 B). */
const POLL_INTERVAL_MS = 2500;
/** 보드 생성 최소 인원(엔진 안전 2~10). */
const MIN_BOARD_MEMBERS = 2;

/** 라우트 이탈/재렌더 시 실행할 정리(폴링 stop 등) — 누수 0. */
let _activeCleanup = null;
function setCleanup(fn) {
  _activeCleanup = typeof fn === 'function' ? fn : null;
}
function runCleanup() {
  if (_activeCleanup) {
    try {
      _activeCleanup();
    } catch {
      /* 정리 실패는 무시(무음) */
    }
    _activeCleanup = null;
  }
}

/**
 * drop_off 계측(§8): 핵심 화면(today·party·couple)을 완료 없이 이탈할 때 1회.
 * 화면 진입 시 armDropOff(screen) → 완료 도달(운세 reveal·궁합 결과·보드 열기) 시
 * markCoreComplete() 로 해제. 이탈(mount 의 runCleanup) 시 미완료면 발화(오검출 최소).
 */
let _pendingDropOff = null;
function armDropOff(screen) {
  _pendingDropOff = screen;
}
function markCoreComplete() {
  _pendingDropOff = null;
}
function flushDropOff() {
  if (_pendingDropOff) {
    trackDropOff(_pendingDropOff);
    _pendingDropOff = null;
  }
}

/**
 * 화면 전환 간 공유 핸드오프(#/share 는 해시 라우팅이라 상태 유실 → 모듈 변수로 전달).
 * board 탭 시 채우고 #/share 로 이동, renderShare 가 소비 후 비운다.
 * @type {{board?:object, card?:object, room?:object}|null}
 */
let _shareContext = null;

/** 상황 홈 카드 정의 — 라벨/힌트는 t() 키(텍스트 하드코딩 0). lumi-plan-v2 §5. */
const SITUATIONS = [
  { situation: 'bored', emoji: '😊', labelKey: 'situation.bored', hintKey: 'situation.boredHint', route: '#/today' },
  { situation: 'bond', emoji: '🤝', labelKey: 'situation.bond', hintKey: 'situation.bondHint', route: '#/couple' },
  { situation: 'party', emoji: '🍺', labelKey: 'situation.party', hintKey: 'situation.partyHint', route: '#/party' },
  { situation: 'date', emoji: '❤️', labelKey: 'situation.date', hintKey: 'situation.dateHint', route: '#/couple' },
  { situation: 'work', emoji: '💼', labelKey: 'situation.work', hintKey: 'situation.workHint', route: '#/today' },
];

/* ── DOM 헬퍼 (노출 텍스트는 호출부에서 t()로 주입) ─────────────── */

function el(tag, className, text) {
  const node = document.createElement(tag);
  if (className) node.className = className;
  if (text !== undefined) node.textContent = text;
  return node;
}

/** 로컬 자정 기준 오늘 'YYYY-MM-DD'(궁합 ctx·시드 입력, 불변 #3). */
function todayStr() {
  const d = new Date();
  const p = (n) => String(n).padStart(2, '0');
  return `${d.getFullYear()}-${p(d.getMonth() + 1)}-${p(d.getDate())}`;
}

/** 화면 공통 헤더(타이틀은 t() 값). */
function screenHeader(titleText) {
  const h = el('h1', 't-h1');
  h.textContent = titleText;
  return h;
}

/** 단순 placeholder 화면(B3/B4에서 본문 대체). */
function placeholderScreen(titleKey, bodyKey) {
  const wrap = el('section', 'stack');
  wrap.appendChild(screenHeader(t(titleKey)));
  const body = el('p', 't-body-relaxed t-muted', t(bodyKey));
  wrap.appendChild(body);
  return wrap;
}

/* ── 화면들 ─────────────────────────────────────────────────────── */

/** S1 상황 홈 — 질문 + 상황 카드 5 + 단골 재진입 seam. */
function renderHome() {
  const wrap = el('section', 'stack--loose stack');

  const head = el('div', 'stack--tight stack');
  head.appendChild(screenHeader(t('home.question')));
  head.appendChild(el('p', 't-body t-muted', t('home.subtitle')));
  wrap.appendChild(head);

  const grid = el('div', 'stack');
  for (const s of SITUATIONS) {
    const card = SituationCard({
      situation: s.situation,
      label: t(s.labelKey),
      hint: t(s.hintKey),
      emoji: s.emoji,
      onSelect: (situation) => {
        trackSituationSelect(situation); // situation_select 로깅 seam
        location.hash = s.route;
      },
    });
    grid.appendChild(card);
  }
  wrap.appendChild(grid);

  // 단골 재진입: "지난 모임 / 저장한 사람" — #5 선입력 강요 금지, 빈 seam만.
  const recent = el('section', 'stack--tight stack');
  recent.appendChild(el('h2', 't-h2', t('home.recentSection')));
  recent.appendChild(el('p', 't-caption t-faint', t('home.emptyRecent')));
  wrap.appendChild(recent);
  // B3/B4: api/room 히스토리에서 지난 모임 채움.

  const saved = el('section', 'stack--tight stack');
  saved.appendChild(el('h2', 't-h2', t('home.savedSection')));
  saved.appendChild(el('p', 't-caption t-faint', t('home.emptySaved')));
  wrap.appendChild(saved);
  // B6: 공유 후 저장된 사람(결과의 부산물)으로 채움.

  return wrap;
}

/* ── 도메인 라벨/이모지(정적 매핑 — contract 정적 검증 가능·인라인 리터럴 회피) ──
 * 이모지는 구조 토큰(국가무관·번역 대상 아님) → t() 아님. 라벨은 domain.* 키. */
const DOMAIN_KEY = {
  overall: 'domain.overall',
  work: 'domain.work',
  money: 'domain.money',
  love: 'domain.love',
  health: 'domain.health',
};
const DOMAIN_EMOJI = {
  overall: '🌤️',
  work: '💼',
  money: '💰',
  love: '❤️',
  health: '🌿',
};
function domainLabel(domain) {
  return t(DOMAIN_KEY[domain] || 'domain.overall');
}
function domainEmoji(domain) {
  return DOMAIN_EMOJI[domain] || '';
}

/**
 * S2 오늘(B4) — 생일 입력 → getSoloUser → loadFortunePack → generateDaily → TodayCard.
 * 결정론(불변 #3): memo('today:'+user.id+':'+date) — 같은 anon id·같은 날 = 동일 결과(리로드 후에도).
 * 불변 #5(선입력 강요 금지): 진입은 자유, 생일은 진입 후 요청(needBirth 안내).
 * 팩 404/빈 → graceful(TodayCard placeholder + 빈 상태, 크래시 0). 폴링 없음(특별 cleanup 불요).
 */
function renderToday() {
  armDropOff('today'); // 운세 reveal 도달 전 이탈 시 drop_off
  const wrap = el('section', 'stack--loose stack');
  wrap.appendChild(screenHeader(t('today.title')));
  wrap.appendChild(el('p', 't-body t-muted', t('today.intro')));

  const input = BirthInput({
    groupLabel: '',
    birthLabel: t('birth.label'),
    birthHint: t('birth.hint'),
    showNickname: false,
  });
  wrap.appendChild(input.el);

  const cta = el('button', 'btn btn--primary btn--block tap', t('today.reveal'));
  cta.type = 'button';
  wrap.appendChild(cta);

  const note = el('p', 'form-note');
  note.hidden = true;
  wrap.appendChild(note);

  // 결과 슬롯(재렌더 자리).
  const resultSlot = el('div', 'stack');
  wrap.appendChild(resultSlot);

  const todayLabels = {
    title: t('today.title'),
    placeholder: t('today.empty'),
    bandLabel,
    domainLabel,
    domainEmoji,
    overallLabel: t('domain.overall'),
    actionLabel: t('today.action'),
    luckyColorsLabel: t('today.luckyColors'),
    luckyNumbersLabel: t('today.luckyNumbers'),
    luckyMenusLabel: t('today.luckyMenus'),
    chemistryLabel: t('today.chemistry'),
  };

  cta.addEventListener('click', async () => {
    const { birth } = input.read();
    if (!birth) {
      // 불변 #5: 선입력 강요 아님 — 진입 후 부드럽게 요청.
      note.hidden = false;
      note.textContent = t('today.needBirth');
      return;
    }
    note.hidden = true;

    const date = todayStr();
    const language = getLanguage();
    const user = getSoloUser(birth, { language, country: getCountry(), today: date });

    // 콘텐츠 팩(로케일). 404/빈 → graceful(엔진이 빈 fragment/action 반환 → TodayCard 빈 상태).
    const pack = await loadFortunePack(language);

    // 불변 #3: 하루 고정·1회 생성 후 캐시. anon id·date 로 키 → 리로드 후에도 동일.
    const daily = memo(`today:${user.id}:${date}`, () => generateDaily(user, date, pack));

    resultSlot.replaceChildren(TodayCard({ daily, ...todayLabels }));
    trackFortuneReveal(); // fortune_reveal 계측
    markCoreComplete(); // 운세 도달 → drop_off 해제
    cta.textContent = t('today.retry');
  });

  return wrap;
}

/* ── 라벨 헬퍼(t() 값 주입 — ChemistryCard 자체 리터럴 0) ──────────
 * 정적 키 매핑(템플릿 리터럴 키 회피 → contract 정적 검증 가능). */
const BAND_KEY = { good: 'band.good', mid: 'band.mid', caution: 'band.caution' };
const RELATION_KEY = {
  generate: 'relation.generate',
  control: 'relation.control',
  same: 'relation.same',
  neutral: 'relation.neutral',
};
function bandLabel(band) {
  return t(BAND_KEY[band] || 'band.mid');
}
function relationLabel(rel) {
  return t(RELATION_KEY[rel] || 'relation.neutral');
}

/**
 * S3 2인 궁합(B3-4) — 두 생년월일 입력 → engine.generatePairwise → ChemistryCard.
 * 결정론·대칭: 동일 두 생일 재입력 = 동일 결과, 입력 순서 무관(엔진 정렬 대칭).
 * 캐시(불변 #3): couple:${pairSeed} 키로 memo — 동일 페어 재계산 방지.
 * 팩 404 graceful: line '' → noLine 폴백(크래시 0).
 */
function renderCouple() {
  armDropOff('couple'); // 궁합 결과 도달 전 이탈 시 drop_off
  const wrap = el('section', 'stack--loose stack');
  wrap.appendChild(screenHeader(t('couple.title')));
  wrap.appendChild(el('p', 't-body t-muted', t('couple.intro')));

  const inputA = BirthInput({
    groupLabel: t('couple.personA'),
    birthLabel: t('birth.label'),
    birthHint: t('birth.hint'),
    nicknameLabel: t('birth.nickname'),
    nicknameHint: t('birth.nicknameHint'),
  });
  const inputB = BirthInput({
    groupLabel: t('couple.personB'),
    birthLabel: t('birth.label'),
    birthHint: t('birth.hint'),
    nicknameLabel: t('birth.nickname'),
    nicknameHint: t('birth.nicknameHint'),
  });
  wrap.append(inputA.el, inputB.el);

  const note = el('p', 'form-note');
  note.hidden = true;
  wrap.appendChild(note);

  const cta = el('button', 'btn btn--primary btn--block tap', t('couple.reveal'));
  cta.type = 'button';
  wrap.appendChild(cta);

  // 결과 슬롯(재렌더 자리).
  const resultSlot = el('div', 'stack');
  wrap.appendChild(resultSlot);

  cta.addEventListener('click', async () => {
    const a = inputA.read();
    const b = inputB.read();
    if (!a.birth || !b.birth) {
      note.hidden = false;
      note.textContent = t('couple.needBoth');
      return;
    }
    note.hidden = true;

    // 두 사람 구성. ★ id 는 슬롯(A/B) 무관하게 생년+원시닉네임에서만 파생 →
    // 입력 순서를 바꿔도 동일 결과(대칭은 엔진이 정렬로, 순서독립은 여기 id 로 보장).
    // ★ id 는 절대 표시명으로 바꾸지 않는다(결정론·캐시 키 불변).
    // 표시명(displayName) = 닉네임 || 슬롯 라벨(t()) — 카드 헤더와 엔진 {A}{B} 치환이
    // 동일 displayName 을 쓰도록 person.nickname 에 주입(내부 id 노출 방지, V1).
    const rawA = {
      id: `p:${a.birth}:${a.nickname}`,
      birth: a.birth,
      nickname: a.nickname || t('couple.personA'),
    };
    const rawB = {
      id: `p:${b.birth}:${b.nickname}`,
      birth: b.birth,
      nickname: b.nickname || t('couple.personB'),
    };
    const pa = personFromRaw(rawA);
    const pb = personFromRaw(rawB);

    // 콘텐츠 팩(로케일). 404 → null → 엔진 line '' → noLine 폴백.
    const pack = await loadPack(getLanguage(), 'chemistry');
    const enginePack = { chemistry: Array.isArray(pack) ? pack : [] };

    // ctx = 날짜(로컬 자정 기준 YYYY-MM-DD). 캐시 키에 정렬 페어+ctx 반영(불변 #3).
    const ctx = todayStr();
    const sortedKey = [pa.id, pb.id].sort().join('|');
    const pairwise = memo(`couple:${sortedKey}:${ctx}`, () =>
      generatePairwise(pa, pb, ctx, enginePack)
    );

    const card = ChemistryCard({
      pairwise,
      title: t('couple.title'),
      scoreLabel: t('couple.scoreLabel'),
      noLine: t('couple.noLine'),
      bandLabel,
      relationLabel,
    });

    // ★ pair_key = 정렬 페어 해시(원시 생년 금지 — report.php 가 hex 8~64 만 허용).
    //   궁합 캐시 키와 동일한 정렬 페어+ctx 를 재사용 → 같은 두 사람 = 같은 pair_key(결정론).
    const pairKey = pairKeyHex(pa.id, pb.id, ctx);

    resultSlot.replaceChildren(card, reportCta(pairKey));
    markCoreComplete(); // 궁합 결과 도달 → drop_off 해제
    cta.textContent = t('couple.again');
  });

  return wrap;
}

/**
 * pair_key(hex) = pairSeed(정렬 페어, ctx) → 8자리 hex(원시 생년월일 노출 방지).
 * 대칭·결정론: (a,b)/(b,a) 동일, 같은 ctx 면 같은 키. report.php 정규식 ^[0-9a-f]{8,64}$ 충족.
 */
function pairKeyHex(aId, bId, ctx) {
  return pairSeed(aId, bId, ctx).toString(16).padStart(8, '0');
}

/**
 * 관계 리포트 CTA(B5 골격) — 서버 정본가 표시 → 결제 퍼널.
 * 퍼널: intent → createReport → initiated → (결제 완료 시도) →
 *   dev mock 승격 성공 → getReport(paid) → completed
 *   프로덕션(mock_disabled) → 실 PG seam → pending(정상 미완료, failed 아님)
 *   기타 오류/네트워크 → failed.
 * 결제·리포트는 골격(placeholder). 상태/에러는 모두 t() 처리(하드코딩 0).
 * ★ createReport 응답의 claimToken 은 클로저 변수에만 보관 — 로그·DOM 노출 금지.
 * @param {string} pairKey 해시 hex(원시 생년 금지)
 * @returns {HTMLElement}
 */
function reportCta(pairKey) {
  const box = el('section', 'stack--tight stack');
  box.appendChild(el('h2', 't-h2', t('report.title')));
  box.appendChild(el('p', 't-body t-muted', t('report.subtitle')));

  const btn = el('button', 'btn btn--primary btn--block tap', t('report.cta'));
  btn.type = 'button';
  box.appendChild(btn);

  const status = el('p', 'form-note');
  status.hidden = true;
  box.appendChild(status);

  const resultSlot = el('div', 'stack');
  box.appendChild(resultSlot);

  // 서버 정본가 표시(비동기 — 실패해도 CTA 는 기본 라벨 유지).
  getPrice()
    .then((res) => {
      if (res && !isReportError(res) && res.amount != null) {
        const price = `${res.amount} ${res.currency || ''}`.trim();
        btn.textContent = t('report.price', { price });
      }
    })
    .catch(() => {
      /* 가격 조회 실패 → 기본 report.cta 라벨 유지(무음) */
    });

  const showStatus = (key) => {
    status.hidden = false;
    status.textContent = t(key);
  };

  // ★ claimToken 은 이 클로저 변수에만 보관(로그·DOM 노출 금지). create 응답이 유일한 출처.
  let claimToken = null;

  btn.addEventListener('click', async () => {
    btn.disabled = true;
    trackReportPurchase('intent', { pair_key: pairKey });
    showStatus('report.pending');

    // 1) 주문 생성 — 재시도 멱등 위해 보관된 claimToken 동반(있으면 기존 pending 재사용).
    const order = await createReport({ pairKey, claimToken }).catch(() => ({ error: 'network' }));
    if (!order || isReportError(order) || !order.orderId || !order.claimToken) {
      showStatus('report.error');
      trackReportPurchase('failed', { pair_key: pairKey });
      btn.disabled = false;
      return;
    }
    claimToken = order.claimToken; // 1회성 토큰 보관(get·재시도 필수).
    trackReportPurchase('initiated', { pair_key: pairKey });

    // 2) 결제 완료 시도 — dev mock 승격(프로덕션은 서버가 mock_disabled 로 거부).
    const cb = await completeMockPayment(order.orderId, claimToken).catch(() => ({ error: 'network' }));

    // 2a) 프로덕션 seam: mock 비활성 → 실 PG 결제 대기(정상 미완료 = pending, failed 아님).
    if (isReportError(cb) && cb.error === 'mock_disabled') {
      // TODO(PG): redirectUrl 로 실 결제창 이동·복귀(order.redirectUrl 로 PG 창 오픈 후 서버 서명 콜백).
      showStatus('report.pending');
      trackReportPurchase('pending', { pair_key: pairKey });
      btn.disabled = false;
      return;
    }

    // 2b) 그 외 콜백 실패(claim_invalid·네트워크 등) → 진짜 오류.
    if (!cb || isReportError(cb)) {
      showStatus('report.error');
      trackReportPurchase('failed', { pair_key: pairKey });
      btn.disabled = false;
      return;
    }

    // 3) 승격됐으면 소유 토큰으로 조회 → paid 확인.
    const report = await getReport(order.orderId, claimToken).catch(() => ({ error: 'network' }));
    if (!report || isReportError(report) || report.status !== 'paid') {
      showStatus('report.locked');
      trackReportPurchase('failed', { pair_key: pairKey });
      btn.disabled = false;
      return;
    }

    // 4) paid — placeholder 리포트(실집필 B6).
    status.hidden = true;
    resultSlot.replaceChildren(reportResult());
    trackReportPurchase('completed', { pair_key: pairKey });
    btn.hidden = true;
  });

  return box;
}

/** 결제 완료 리포트 placeholder(실 본문은 B6 · engine relationship + content/report). */
function reportResult() {
  const wrap = el('section', 'stack--tight stack');
  wrap.appendChild(el('h3', 't-h2', t('report.paid')));
  wrap.appendChild(el('p', 't-body-relaxed t-muted', t('report.placeholder')));
  return wrap;
}

/** 무설치 합류 딥링크(QR/공유). join.html 은 party 문서와 동일 폴더(public/). */
function joinUrlFor(roomId) {
  const base = new URL('join.html', location.href);
  base.searchParams.set('room', roomId);
  return base.toString();
}

/** 보드 카드 kind → i18n 라벨(정적 매핑 — contract 정적 검증 가능). */
const CARD_KIND_KEY = {
  bestMatch: 'card.bestMatch',
  villain: 'card.villain',
  whoPays: 'card.whoPays',
  seating: 'card.seating',
  mvp: 'card.mvp',
  leader: 'card.leader',
  game: 'card.game',
};
function cardKindLabel(kind) {
  return t(CARD_KIND_KEY[kind] || 'card.bestMatch');
}

/**
 * 공유 진입: 보드/카드 컨텍스트를 핸드오프에 담고 #/share 로 이동.
 * card_share_tap 계측(공유율 KPI). renderShare 가 9:16 카드로 렌더.
 * @param {object} board ChemistryBoard
 * @param {object} [card] 특정 카드(미지정=전체)
 * @param {object} room Room(재초대 QR·roomId)
 */
function goShare(board, card, room) {
  _shareContext = { board, card, room };
  trackCardShareTap(card ? card.kind : 'all', 'web');
  location.hash = '#/share';
}

/** Roster 컴포넌트 재구성(폴링 tick 마다 교체). */
function rosterFor(members) {
  return Roster({
    members,
    title: t('party.rosterTitle'),
    countLabel: (n) => t('party.rosterCount', { count: n }),
    anonymous: t('party.title'),
    waiting: t('party.waitingMembers'),
  });
}

/**
 * S4 파티/케미 보드(B3-7 호스트) — "방 만들기" → createRoom → 코드+QR+로스터.
 * 2~3초 폴링(startPolling→getRoom)으로 로스터 실시간 갱신. 2인+에서 "보드 열기" 활성.
 * 열면 computeBoard(결정론·memo) → BoardView(가로 스와이프) + 공유. 폴링은 이탈/reveal 시 stop.
 * closeFriends 토글: villain(매운맛)은 on 일 때만(기본 off·정책 격리).
 * :id 딥경로는 무설치 join.html 로 유도(합류 착지).
 */
function renderParty(roomId) {
  armDropOff('party'); // 보드 열기 도달 전 이탈 시 drop_off
  const wrap = el('section', 'stack--loose stack');
  wrap.appendChild(screenHeader(t('party.title')));

  if (roomId) {
    // /party/:id 진입(딥링크) → 합류 착지는 무설치 join.html 이 담당. 안내만.
    wrap.appendChild(el('p', 't-body t-muted', t('party.joining')));
    return wrap;
  }

  wrap.appendChild(el('p', 't-body t-muted', t('party.intro')));

  // 호스트 본인도 참가자다(실모임). 방 만들기 전에 호스트 생일을 받아 member #1 로 등록 →
  // 로스터·보드에 호스트 포함(couple/join 과 동일하게 정당한 본인 입력, 저마찰 유지).
  const hostInput = BirthInput({
    groupLabel: t('party.hostLabel'),
    birthLabel: t('party.hostBirthLabel'),
    birthHint: t('birth.hint'),
    nicknameLabel: t('birth.nickname'),
    nicknameHint: t('birth.nicknameHint'),
  });
  wrap.appendChild(hostInput.el);

  const hostHint = el('p', 't-caption t-faint', t('party.hostBirthHint'));
  wrap.appendChild(hostHint);

  const cta = el('button', 'btn btn--primary btn--block tap', t('party.create'));
  cta.type = 'button';
  cta.disabled = true; // soft gate: 유효 호스트 생일 있어야 활성.
  wrap.appendChild(cta);

  const note = el('p', 'form-note');
  note.hidden = true;
  wrap.appendChild(note);

  const slot = el('div', 'stack--loose stack');
  wrap.appendChild(slot);

  // 생일 입력 여부로 "방 만들기" soft gate 갱신(저인풋: 닉네임은 선택).
  const syncGate = () => {
    cta.disabled = !hostInput.read().birth;
  };
  hostInput.el.addEventListener('input', syncGate);
  syncGate();

  cta.addEventListener('click', async () => {
    const host = hostInput.read();
    if (!host.birth) {
      syncGate();
      return;
    }
    note.hidden = true;
    cta.disabled = true;
    const res = await createRoom({
      country: getCountry(),
      locale: getLanguage(),
      birth: host.birth,
      nickname: host.nickname,
    }).catch(() => ({ error: 'network' }));
    cta.disabled = false;

    if (isError(res) || !res || !res.code || !res.roomId) {
      note.hidden = false;
      note.textContent = t('party.createFailed');
      return;
    }

    // 호스트가 인앱에서 방 생성 → room_join('app') 1회(게스트 web join 은 join.js 가 'web').
    trackRoomJoin('app');

    // 방 생성 후 입력·CTA 숨김(중복 생성 방지 · 호스트는 이미 member #1 로 등록됨).
    hostInput.el.hidden = true;
    hostHint.hidden = true;
    cta.hidden = true;
    mountHostRoom(slot, res.roomId, res.code);
  });

  return wrap;
}

/**
 * 호스트 방 UI: 코드+QR, 폴링 로스터, closeFriends 토글, 보드 열기/공유.
 * @param {HTMLElement} slot 렌더 대상
 * @param {string} roomId
 * @param {string} code 6자리 참여 코드
 */
function mountHostRoom(slot, roomId, code) {
  const codeEl = RoomCode({
    code,
    joinUrl: joinUrlFor(roomId),
    codeLabel: t('party.codeLabel'),
    hint: t('party.qrHint'),
    renderQr: (elm, text) => renderQrTo(elm, text),
  });

  const rosterSlot = el('div', 'stack');
  rosterSlot.replaceChildren(rosterFor([]));

  // closeFriends 토글(친한친구 모드 · 기본 off · villain 격리).
  const toggleRow = el('label', 'toggle-row');
  const toggle = document.createElement('input');
  toggle.type = 'checkbox';
  toggle.className = 'toggle-row__input';
  const toggleLabel = el('span', 'toggle-row__label t-label', t('party.closeFriends'));
  const toggleHint = el('span', 'toggle-row__hint t-caption t-faint', t('party.closeFriendsHint'));
  const toggleText = el('span', 'stack--tight stack');
  toggleText.append(toggleLabel, toggleHint);
  toggleRow.append(toggle, toggleText);

  // 보드 열기(2인+ 게이트).
  const openBtn = el('button', 'btn btn--primary btn--block tap', t('party.openBoard'));
  openBtn.type = 'button';
  openBtn.disabled = true;

  const openNote = el('p', 'form-note');
  openNote.textContent = t('party.needTwo');

  const boardSlot = el('div', 'stack');

  slot.replaceChildren(codeEl, rosterSlot, toggleRow, openBtn, openNote, boardSlot);

  // 최신 방 스냅샷(보드 열기 시 사용).
  let latestRoom = { id: roomId, members: [] };
  let boardOpen = false;

  // 폴링: 로스터 실시간 갱신. 이탈/reveal 시 stop(누수 0).
  const handle = startPolling(() => getRoom(roomId), {
    intervalMs: POLL_INTERVAL_MS,
    onUpdate: (room) => {
      if (!room || isError(room) || !Array.isArray(room.members)) return;
      latestRoom = room;
      rosterSlot.replaceChildren(rosterFor(room.members));
      const enough = room.members.length >= MIN_BOARD_MEMBERS;
      // 보드가 아직 안 열렸을 때만 게이트 상태 반영.
      if (!boardOpen) {
        openBtn.disabled = !enough;
        openNote.hidden = enough;
      }
    },
  });
  // 라우트 이탈 시 폴링 확실히 중단.
  setCleanup(() => handle.stop());

  const openBoard = async () => {
    if (latestRoom.members.length < MIN_BOARD_MEMBERS) return;
    boardOpen = true;
    handle.stop(); // reveal 시 폴링 정지(로스터 확정).
    openBtn.disabled = true;
    openNote.hidden = true;
    trackBoardGenerate(latestRoom.members.length);
    markCoreComplete(); // 보드 열기 도달 → drop_off 해제

    const pack = await loadEnginePack(getLanguage());
    const board = computeBoard(latestRoom, pack, { closeFriends: toggle.checked });

    boardSlot.replaceChildren(
      BoardView(
        board,
        {
          t,
          title: t('board.title'),
          shareAll: t('board.shareAll'),
          empty: t('board.empty'),
        },
        (b, card) => goShare(b, card, latestRoom)
      )
    );
    // 보드 열었으니 CTA 를 "다시 열기"로(closeFriends 토글 변경 후 재생성).
    openBtn.disabled = false;
    openBtn.textContent = t('party.reopen');
  };
  openBtn.addEventListener('click', openBoard);
}

/**
 * S5 공유 카드(B3-8) — 보드/카드 컨텍스트(_shareContext)로 9:16 카드 렌더(변형 금지).
 * 재초대 QR(join.html?room=…) 포함 → 바이럴 루프. 공유=navigator.share/다운로드, share_complete 계측.
 * 핸드오프 없으면(직접 진입) placeholder.
 */
function renderShare() {
  const ctx = _shareContext;
  _shareContext = null; // 1회 소비.

  const wrap = el('section', 'stack');
  wrap.appendChild(screenHeader(t('share.title')));

  if (!ctx || !ctx.board) {
    wrap.appendChild(
      ShareCard({ title: t('share.title'), cta: t('share.cta'), placeholder: t('share.placeholder') })
    );
    return wrap;
  }

  const room = ctx.room || { id: ctx.board.roomId };
  const joinUrl = room && room.id ? joinUrlFor(room.id) : '';

  const data = buildShareData({
    board: ctx.board,
    card: ctx.card,
    brand: t('share.brand'),
    title: t('share.title'),
    cta: t('share.cta'),
    joinUrl,
    kindLabel: cardKindLabel,
  });

  const canvas = document.createElement('canvas');
  renderShareCard(canvas, data);

  const shareKind = ctx.card ? ctx.card.kind : 'all';
  const onShare = async () => {
    const result = await shareOrDownload(canvas, {
      fileName: 'lumi-card.png',
      shareTitle: t('share.brand'),
      shareText: t('share.cta'),
    });
    if (result === 'shared' || result === 'downloaded') {
      trackShareComplete(shareKind, 'web');
    }
  };
  const onDownload = () => {
    downloadCard(canvas, 'lumi-card.png');
    trackShareComplete(shareKind, 'web');
  };

  wrap.appendChild(
    ShareCard({
      canvas,
      title: t('share.title'),
      cta: t('share.cta'),
      download: t('share.download'),
      onShare,
      onDownload,
    })
  );
  return wrap;
}

/** S6 사람 — 결과로 누적(선입력 폼 금지). */
function renderPeople() {
  return placeholderScreen('people.title', 'people.placeholder');
  // B6: 저장된 사람 목록 + "오늘 잘 맞는 사람".
}

/** S7 설정. */
function renderSettings() {
  return placeholderScreen('settings.title', 'settings.placeholder');
  // B5+: 언어/국가·정보·정책.
}

/** 미정의 라우트. */
function renderNotFound() {
  const wrap = el('section', 'stack');
  wrap.appendChild(screenHeader(t('error.notFound')));
  return wrap;
}

/* ── 라우터 ─────────────────────────────────────────────────────── */

/** hash → {render}. /party/:id 파라미터 분해. */
function resolve(hash) {
  const path = (hash || '#/').replace(/^#/, '') || '/';
  const seg = path.split('/').filter(Boolean); // ['party','abc'] 등

  if (seg.length === 0) return () => renderHome();
  switch (seg[0]) {
    case 'today':
      return () => renderToday();
    case 'couple':
      return () => renderCouple();
    case 'party':
      return () => renderParty(seg[1]); // :id (옵션)
    case 'share':
      return () => renderShare();
    case 'people':
      return () => renderPeople();
    case 'settings':
      return () => renderSettings();
    default:
      return () => renderNotFound();
  }
}

function mount() {
  const root = document.getElementById('app');
  if (!root) return;
  runCleanup(); // 직전 화면 정리(폴링 stop 등 — 누수 0)
  flushDropOff(); // 직전 핵심 화면을 완료 없이 이탈했으면 drop_off 발화
  const render = resolve(location.hash);
  root.replaceChildren(render());
}

/* ── 부팅 ───────────────────────────────────────────────────────── */

export async function boot() {
  await initI18n(); // navigator.language 자동 감지
  document.documentElement.lang = getLanguage();
  trackSessionStart({ language: getLanguage() }); // §8: 부팅 시 1회만
  window.addEventListener('hashchange', mount);
  mount();
}

// 정적 진입(index.html <script type="module">). 테스트 import 시엔 자동 부팅 방지.
if (typeof document !== 'undefined' && document.getElementById('app')) {
  boot();
}
