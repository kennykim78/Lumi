/**
 * LUMI — `content/{locale}/_v2/` 팩 로더 (판정 `0273` ■1 · 걸음 **C**: 배관 먼저 · 화면 0)
 *
 * ★**한 줄**: `_v2` 팩을 **정적 경로**에서 읽어 오는 자리 하나. ⛔화면도 라우트도 `planStore` 호출도 **없다**(그건 **B**).
 *
 * ★★**왜 `contentClient` 를 안 쓰고 따로 두나**(`0273` ■1-① — 판단은 코드 몫 · 근거를 여기 적는다):
 *   ① ★`content/ko/_versions.json` 에 **`_v2` 항목이 없다**(키 22 · `_v2` 계열 **0**) ⇒ `contentClient` 의
 *      매니페스트·버전 스탬프 층이 `_v2` 에는 **죽은 무게**다(스탬프가 조용히 `unknown` 으로 찍힌다).
 *   ② ★**`_v2` 의 첫 소비자가 살아 있는 v1 콘텐츠 경로를 타면 안 된다** — 그 경로는 지금 화면들이 쓰고 있고,
 *      여기서 잘못 건드리면 **v1 화면이 같이 죽는다**. 배관을 여는 회차에 그 위험을 같이 질 이유가 없다.
 *   ③ 잠금이 깨끗해진다 — 캐시·매니페스트 층이 끼면 「로더 값 == 디스크」 대조에 **중간 상태**가 낀다.
 *   ⇒ ⚠️**갈라 둔 값은 「두 경로」다.** 나중에 `_v2` 가 `_versions.json` 에 들어오면 **합치는 것을 다시 본다**.
 *
 * ★**꼴**: `_v2` 팩은 전부 **평평한 문자열 맵**이다 — `{ "step.invite-instrument.1": "…" }`.
 *   실측(2026-09-21): `step` **229** · `report` **36** · `tarot` **150** = **415**(팩 README 의 수와 같다).
 *
 * ⚠️★**이 모듈이 안 보는 것**(상수 ③):
 *   · **키가 맞는지 안 본다** — 09장·08장이 정한 키 공간과 대조하지 않는다. 드는 것은 **나르기**뿐이다.
 *   · **로케일은 `ko`, `vi` 이다** — 목록 밖의 로케일이면 **던진다**. 화면은 사용할 언어를 따로 넘겨야 한다.
 *   · ⛔**`README.md` 는 팩이 아니다** — 같은 폴더에 있지만 **생성물 문서**라 목록에서 뺐다.
 *
 * 순수 web 모듈: `fetch` 는 `web/` 레이어라 허용(엔진 아님). DOM 없음. ⛔`localStorage` 안 쓴다.
 * @module web/v2Pack
 */

/** ★팩 이름 우주 — ⛔`README.md` 는 **생성물 문서**지 팩이 아니다(같은 폴더에 있어도). */
/* ★`ganji` 가 늘었다(2026-09-22 · `0286` §1-ⓑ) — 04장이 **간지 표기**를 박아서 앉힌 **이름 표**다
   (천간 10 + 지지 12 = 22 · 문장이 아니다 · 값은 04장 글자와 **바이트 동일** · `web/v2Ganji.test.js` 가 댄다). */
/* ★`board` 가 늘었다(2026-09-22 · `0286` §1-ⓒ) — 09장 §4 가 「후보 0 인 날의 렌즈 ①」에
   **한 문장을 승인**했다(감독 문구 · 바이트 동일 잠금 `web/v2BoardLenses.test.js`).
   ⛔걸음 팩(`step`)에 안 넣었다: 그 팩은 **재료표가 주소를 정하는** 자리이고 이 문장은 §4 소관이다. */
/* ★`couplealt` 가 늘었다(2026-12-14 · design_1213b (f)) — 궁합 면 문장의 다른 표현(손으로 앉힌 팩 · 슬롯 예산 밖 ·
   키 = couplealt.<걸음 팩 키>.<n>). 원래 문장은 `step` 팩에 그대로 있고 `web/v2CoupleRotate.js` 가 날마다 하나를 고른다. */
import { getLanguage, LOCALES } from './i18nClient.js';

export const V2_PACKS = Object.freeze(['step', 'report', 'tarot', 'ganji', 'board', 'couplealt']);

/** Supported pack locales. `loadV2Pack` defaults to the current UI language. */
export const V2_LOCALES = LOCALES;

/** fetch와 본문 읽기 전체의 제한시간. 시험에서는 가짜 시계로 진행한다. */
export const V2_PACK_TIMEOUT_MS = 18000;

/** 같은 팩 재요청 방지(Promise 캐시). ⛔`localStorage` 아님 — 프로세스 수명뿐. */
let _cache = new Map();

/**
 * ★**경로를 짓는 유일한 자리** — ⛔두 곳에 적으면 언젠가 갈린다.
 * `contentClient` 와 **같은 규약**(`import.meta.url` 기준 상대 해석 · 문서 깊이 무관).
 * @param {string} name `V2_PACKS` 중 하나
 * @param {string} locale `V2_LOCALES` 중 하나
 * @returns {URL}
 */
export function v2PackUrl(name, locale = 'ko') {
  if (!V2_PACKS.includes(name)) throw new TypeError(`v2Pack: unknown pack '${name}'`);
  if (!V2_LOCALES.includes(locale)) throw new TypeError(`v2Pack: unknown locale '${locale}'`);
  return new URL(`../content/${locale}/_v2/${name}.json`, import.meta.url);
}

/**
 * ★`_v2` 팩 하나를 읽는다.
 *
 * ★**「모르면 터진다」와 「못 실으면 null」을 가른다**(CLAUDE.md 규율 4):
 *   · **이름·로케일이 목록 밖** → ⛔**던진다**. 그건 **부르는 쪽의 결함**이고 폴백으로 덮으면 조용한 오답이 된다.
 *   · **못 가져왔다/못 읽었다**(404·네트워크·파싱) → **`null`**. 그건 **환경**이고, 부르는 쪽이 빈 화면을 고를 수 있어야 한다.
 *
 * @param {string} name `V2_PACKS` 중 하나
 * @param {string} [locale] defaults to the current UI language
 * @returns {Promise<Record<string,string>|null>}
 */
export function loadV2Pack(name, locale = getLanguage()) {
  const url = v2PackUrl(name, locale);          // ★먼저 던진다 — 캐시에 쓰레기를 안 남긴다
  const key = `${locale}/${name}`;
  return cached(key, url, locale === 'ko' ? undefined : () => cached(`ko/${name}`, v2PackUrl(name)));
}

/** A language without this file gets the Korean one. */
function localPack(key, path, locale) {
  const lang = LOCALES.includes(locale) ? locale : 'ko';
  return cached(`${lang}/${key}`, new URL(`../content/${lang}/${path}.json`, import.meta.url),
    lang === 'ko' ? undefined : () => localPack(key, path, 'ko'));
}

function talkPack(key, name, locale) {
  return localPack(key, `_talk/${name}`, locale);
}

/**
 * 내일 예고 문장 팩(`content/{locale}/discovery.json`) — v2 화면용.
 * `contentClient` 를 안 쓰는 까닭: 그 길은 팩을 `localStorage` 에 남기는데, v2 화면은 새 저장 키를 만들지 않는다.
 * @returns {Promise<object|null>}
 */
export function loadTomorrowPack(locale) {
  return localPack('discovery', 'discovery', locale);
}

/** 오늘의 운세 대화 문장 팩. 주소는 언어만 따르고 고른 답은 주소에 실리지 않는다. */
export function loadTalkPack(locale) {
  return talkPack('talk', 'today-talk', locale);
}

/** Per card obstacle and to-do sentences for the today chat. */
export function loadTalkCardsPack(locale) {
  // No Korean stand-in in the Vietnamese chat: it runs without the card sentences.
  if (locale === 'vi') return Promise.resolve(null);
  return talkPack('talkCards', 'today-cards', locale);
}

/** Friend chat in the screen language; answers never enter a URL. */
export function loadFriendTalkPack(locale) {
  const talk = talkPack('friendTalk', 'friend-talk', locale);
  if (locale === 'vi') return talk;
  // Chart words of the result. Without them the chat still runs and draws no chart.
  const result = talkPack('friendResult', 'friend-result', locale);
  return Promise.all([talk, result]).then(([words, extra]) => words && { ...extra, ...words });
}

/** Group chat in the screen language. Room data never enters the URL or cache key. */
export function loadGroupTalkPack(locale) {
  return talkPack('groupTalk', 'group-talk', locale);
}

/** The five P1 today tools (flag v2P1Tools). */
export function loadP1ToolsPack(locale = getLanguage()) {
  return talkPack('p1Tools', 'p1-tools', locale);
}

/** Presentation, exam and lover chats and their shared frame. */
export function loadPresentTalkPack(locale = getLanguage()) {
  // Its own mock has the chart sentences; only the reason line of the other days is shared.
  return withWorkDays(talkPack('presentTalk', 'present-talk', locale), locale, 'day.why.');
}

export function loadExamTalkPack(locale = getLanguage()) {
  return talkPack('examTalk', 'exam-talk', locale);
}

/** The sentences of the other days that the company chats share. Without them a chat still runs with its own lines. */
function withWorkDays(talk, locale, prefix = '') {
  const days = talkPack('workDays', 'work-days', locale);
  return Promise.all([talk, days]).then(([words, shared]) => words
    && { ...Object.fromEntries(Object.entries(shared ?? {}).filter(([key]) => key.startsWith(prefix))), ...words });
}

export function loadDecideTalkPack(locale = getLanguage()) {
  return withWorkDays(talkPack('decideTalk', 'decide-talk', locale), locale);
}

export function loadFocusTalkPack(locale = getLanguage()) {
  return withWorkDays(talkPack('focusTalk', 'focus-talk', locale), locale);
}

export function loadClassTalkPack(locale = getLanguage()) {
  return talkPack('classTalk', 'class-talk', locale);
}

export function loadProjectTalkPack(locale = getLanguage()) {
  return talkPack('projectTalk', 'project-talk', locale);
}

export function loadSchoolmateTalkPack(locale = getLanguage()) {
  return talkPack('schoolmateTalk', 'schoolmate-talk', locale);
}

export function loadSchoolResultPack(locale = getLanguage()) {
  return talkPack('schoolResult', 'school-result', locale);
}

export function loadCollabTalkPack(locale = getLanguage()) {
  return withWorkDays(talkPack('collabTalk', 'collab-talk', locale), locale);
}

/** Relation choices and partner form of the new compatibility start (flag v2CoupleStart). */
export function loadCoupleStartPack(locale = getLanguage()) {
  return talkPack('coupleStart', 'couple-start', locale);
}

export function loadLoverTalkPack(locale = getLanguage()) {
  return talkPack('loverTalk', 'lover-talk', locale);
}

export function loadFrameTalkPack(locale = getLanguage()) {
  return talkPack('frameTalk', 'frame-talk', locale);
}

/** The files of the work person chat: its own words, then the two friend files its chart lines come from. */
export function loadCoworkerTalkParts(locale = getLanguage()) {
  return Promise.all([
    talkPack('coworkerTalk', 'coworker-talk', locale),
    talkPack('friendTalk', 'friend-talk', locale),
    talkPack('friendResult', 'friend-result', locale),
  ]);
}

/** Card collection, same question and 7-day look back (flags v2Keep, v2SameQuestion). */
export function loadKeepPack(locale = getLanguage()) {
  return talkPack('keep', 'keep', locale);
}

/** Wordings of one sentence in the order of days (web/dayWordings.js). Null when it does not arrive. */
export function loadWordingsPack(locale = getLanguage()) {
  return talkPack('wordings', 'wordings', locale);
}

/** 같은 키는 한 번만 읽는다 · 못 실으면 null. `missing` answers instead when the file is not there (404). */
function cached(key, url, missing) {
  if (_cache.has(key)) return _cache.get(key);
  const p = (async () => {
    let timer;
    try {
      const controller = typeof AbortController === 'function' ? new AbortController() : null;
      const timeout = new Promise((_, reject) => {
        timer = setTimeout(() => {
          reject(new Error('v2Pack: timeout'));
          if (controller) controller.abort();
        }, V2_PACK_TIMEOUT_MS);
      });
      const response = (async () => {
        const res = await fetch(url, {
          cache: 'no-cache',
          ...(controller ? { signal: controller.signal } : {}),
        });
        if (!res.ok) return res.status === 404 && missing ? missing() : null;
        const json = await res.json();
        /* ⛔꼴이 평평한 맵이 아니면 **없는 것으로 친다** — 반쪽 팩을 위로 올리지 않는다. */
        if (!json || typeof json !== 'object' || Array.isArray(json)) return null;
        return json;
      })();
      return await Promise.race([response, timeout]);
    } catch {
      return null;
    } finally {
      clearTimeout(timer);
    }
  })();
  _cache.set(key, p);
  /* ★성공만 캐시 — 실패(null)는 캐시에서 지워 다음 호출이 새로 fetch 한다(재시도 버튼의 전제). */
  p.then((v) => { if (v === null && _cache.get(key) === p) _cache.delete(key); });
  return p;
}

/** ⛔시험용 — 프로세스 캐시를 비운다. */
export function _resetV2Cache() {
  _cache = new Map();
}
