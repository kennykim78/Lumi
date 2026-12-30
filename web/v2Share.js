/**
 * v2 공유 카드 — **순수 조립**(판정 `0340 §3 D0-2` · `0338 §9-3` 지금 2 · 표면 `.Lumi_doc/lumi-share-system.md` #6 · #7).
 *
 * ★**사람·트레이스 객체를 받을 손이 없다.** 오늘 = `{final, date}` · 궁합 = `{story, date}` 만 꺼낸다.
 *   다른 칸을 골라 버리는 것이 아니라, 처음부터 꺼내지 않는다 — 호출자가 결과 객체를 통째로 넘겨도
 *   나오는 것은 아래 네 칸뿐이다(잠금 `web/v2Share.test.js`).
 *
 * 출력(얼린 객체) = `{ kind, labelKey, sentence, date }`
 *   - `kind`     — `'today' | 'couple'` (카드 종류 · 관계 면 friend/lover/work 아님)
 *   - `labelKey` — 머리 라벨 i18n 키. 오늘 = `v2steps.finalLabel`(8b ① 라벨과 같다).
 *                  궁합 = `v2steps.coupleShareLabel` — 새 글자 「오늘의 케미 한 문장」(copy 표 RC24-L 재임포트 `d8ca686`
 *                  뒤에 섰다 · `0352 §10 D4-1` · ko 글자 = copy 표 `data-new="1"` 행 · 잠금 `web/v2Share.test.js` D4-1).
 *   - `sentence` — 화면이 이미 보인 그 한 문장(채워진 글자).
 *   - `date`     — 그날 `YYYY-MM-DD`. 사람이 읽는 꼴(연월일)은 렌더(D4)가 로케일로 만든다 — 여기 글자 0(불변 #2).
 *
 * ⛔담지 않는 것(브리프 RC24-L §2): 생일 · 태어난 시 · 내 이름 · 점수·밴드 · 도구·타로 이름 · QR · 방 링크 ·
 *   상대의 무엇이든(이름 · 생일 · 태어난 시 · 고른 면 · 카드 쌍 · `{understand}` · 풀이 · 「나의 오늘」 배지).
 *
 * 「모르면 터진다」: 문장이 비었거나 문자열이 아니거나 `{…}` 자리표시가 남았거나 날짜가 달력에 없으면 던진다.
 *   (남은 자리표시는 채우기가 실패했다는 뜻이고, 사람 이름 칸일 수 있다.)
 *
 * ★부르는 파일 = `web/screens/v2-share-button.js` 하나뿐(D4-3 · 잠금 `web/v2Share.test.js` ⑦) · DOM 0 · 저장 0 · 계측 0(K-016 전).
 */

const TODAY_LABEL_KEY = 'v2steps.finalLabel';
const COUPLE_LABEL_KEY = 'v2steps.coupleShareLabel';
const ISO_DATE = /^(\d{4})-(\d{2})-(\d{2})$/;
const PLACEHOLDER = /\{[^{}]*\}/;

/** W1: 화면 결론의 첫 완결문을 공유용 행동 요약으로 분리한다. 임의 글자 자르기 금지. */
export function todayShareSentence(final) {
  checkSentence(final, 'final');
  // Japanese and Chinese full stops end a sentence with no space after them.
  const first = /^(.+?(?:[.!?](?=\s|$)|[。！？]))/u.exec(final.trim());
  // 45 is the Korean limit. Latin-script sentences are longer per meaning (vi packs: up to 92, 3 of 4 card lines).
  const max = first && /\p{Script=Hangul}/u.test(first[1]) ? 45 : 100;
  if (!first || [...first[1]].length > max) throw new Error('v2Share: invalid today summary');
  return first[1];
}

function checkSentence(sentence, slot) {
  if (typeof sentence !== 'string' || sentence.trim() === '') {
    throw new Error(`v2Share: ${slot} 가 빈 글자이거나 문자열이 아니다`);
  }
  if (PLACEHOLDER.test(sentence)) {
    throw new Error(`v2Share: ${slot} 에 채우지 않은 자리표시가 남았다`);
  }
  return sentence;
}

function checkDate(date) {
  const m = typeof date === 'string' ? ISO_DATE.exec(date) : null;
  if (!m) throw new Error('v2Share: date 는 YYYY-MM-DD 글자여야 한다');
  const y = Number(m[1]);
  const mo = Number(m[2]);
  const d = Number(m[3]);
  const t = new Date(Date.UTC(y, mo - 1, d));
  if (t.getUTCFullYear() !== y || t.getUTCMonth() !== mo - 1 || t.getUTCDate() !== d) {
    throw new Error(`v2Share: 달력에 없는 날짜 ${date}`);
  }
  return date;
}

function assemble(kind, labelKey, sentence, slot, date) {
  return Object.freeze({
    kind,
    labelKey,
    sentence: checkSentence(sentence, slot),
    date: checkDate(date),
  });
}

/** 오늘 카드(표면 #6) — `{final}` 한 문장 + 날짜. */
export function buildV2TodayShare({ final, date }) {
  return assemble('today', TODAY_LABEL_KEY, final, 'final', date);
}

/** 궁합 카드(표면 #7) — `{story}` 한 문장 + 날짜. 상대에 대한 것은 아무것도 꺼내지 않는다. */
export function buildV2CoupleShare({ story, date }) {
  return assemble('couple', COUPLE_LABEL_KEY, story, 'story', date);
}
