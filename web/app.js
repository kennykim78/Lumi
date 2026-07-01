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
} from './analytics.js';
import { SituationCard } from './ui/SituationCard.js';
import { ChemistryCard } from './ui/ChemistryCard.js';
import { ShareCard } from './ui/ShareCard.js';
import { BirthInput } from './ui/BirthInput.js';
import { RoomCode } from './ui/RoomCode.js';
import { Roster } from './ui/Roster.js';
import { loadPack } from './contentClient.js';
import { memo } from './engineCache.js';
import { createRoom, getRoom, isError } from './roomClient.js';
import { renderTo as renderQrTo } from './qr.js';
import { generatePairwise } from '../engine/relationship.js';
import { personFromRaw } from '../engine/person.js';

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

/** S2 오늘 — 운세·케미·대화거리(엔진 generateDaily 소비). */
function renderToday() {
  const wrap = placeholderScreen('today.title', 'today.placeholder');
  // B4: engine.generateDaily(user, date, pack) → ScoreGauge·DomainCard·action.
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
    resultSlot.replaceChildren(card);
    cta.textContent = t('couple.again');
  });

  return wrap;
}

/** 무설치 합류 딥링크(QR/공유). join.html 은 party 문서와 동일 폴더(public/). */
function joinUrlFor(roomId) {
  const base = new URL('join.html', location.href);
  base.searchParams.set('room', roomId);
  return base.toString();
}

/**
 * S4 파티/케미 보드(B3-5 호스트) — "방 만들기" → createRoom → 코드+QR+로스터(최초 get 1회).
 * 2~3초 폴링 reveal·보드 생성은 Wave-2b(B3-7). :id 딥경로는 무설치 join.html 로 유도.
 */
function renderParty(roomId) {
  const wrap = el('section', 'stack--loose stack');
  wrap.appendChild(screenHeader(t('party.title')));

  if (roomId) {
    // /party/:id 진입(딥링크) → 합류 착지는 무설치 join.html 이 담당(2a). 안내만.
    wrap.appendChild(el('p', 't-body t-muted', t('party.joining')));
    return wrap;
  }

  wrap.appendChild(el('p', 't-body t-muted', t('party.intro')));

  const cta = el('button', 'btn btn--primary btn--block tap', t('party.create'));
  cta.type = 'button';
  wrap.appendChild(cta);

  const note = el('p', 'form-note');
  note.hidden = true;
  wrap.appendChild(note);

  const slot = el('div', 'stack--loose stack');
  wrap.appendChild(slot);

  cta.addEventListener('click', async () => {
    note.hidden = true;
    cta.disabled = true;
    const res = await createRoom({ country: getCountry(), locale: getLanguage() }).catch(
      () => ({ error: 'network' })
    );
    cta.disabled = false;

    if (isError(res) || !res || !res.code || !res.roomId) {
      note.hidden = false;
      note.textContent = t('party.createFailed');
      return;
    }

    cta.hidden = true; // 방 생성 후 CTA 숨김(중복 생성 방지).

    const code = RoomCode({
      code: res.code,
      joinUrl: joinUrlFor(res.roomId),
      codeLabel: t('party.codeLabel'),
      hint: t('party.qrHint'),
      renderQr: (elm, text) => renderQrTo(elm, text),
    });

    const rosterSlot = el('div', 'stack');
    slot.replaceChildren(code, rosterSlot);

    // 최초 get 1회로 현재 인원 표시(폴링 reveal 은 2b).
    const room = await getRoom(res.roomId).catch(() => null);
    const members = room && !isError(room) && Array.isArray(room.members) ? room.members : [];
    rosterSlot.replaceChildren(
      Roster({
        members,
        title: t('party.rosterTitle'),
        countLabel: (n) => t('party.rosterCount', { count: n }),
        anonymous: t('party.title'),
        waiting: t('party.waitingMembers'),
      })
    );
    trackBoardGenerate(members.length); // GA4 방 생성/인원 스냅샷 계측 seam
  });

  return wrap;
}

/** S5 공유 카드 — 9:16 변형 금지. */
function renderShare() {
  const wrap = el('section', 'stack');
  wrap.appendChild(screenHeader(t('share.title')));
  wrap.appendChild(ShareCard({ title: t('share.title'), cta: t('share.cta'), placeholder: t('share.placeholder') }));
  // B3: 보드 → ShareCard 캡처(card_share_tap/share_complete 로깅).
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
