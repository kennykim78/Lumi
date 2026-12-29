import {beforeViFill} from '../tools/measure/0488-vi-fill-copy.mjs';
import { afterCoupleCopy as afterW2Copy } from '../tools/measure/0451-couple-copy-expectations.mjs';
import { afterW6Copy } from '../tools/measure/0451-w6-copy.mjs';
import { beforeLongNames } from '../tools/measure/0585-long-names.mjs';
import { afterCopy21 } from '../tools/measure/0456-copy21-copy.mjs';
const afterCoupleCopy = (key, value) => afterW6Copy(key, afterW2Copy(key, value));
import { afterTodayCopy } from '../tools/measure/0451-today-copy-expectations.mjs';
/**
 * ★★**7판 글자가 컴프 파일과 같은가**(`0293` §2-2 · 대조 기준 = **컴프 파일** · 09장 §2-e).
 *
 * ★**대조군은 우리 저장소 밖에서 왔다**(상수 ⑩): `_comp-import/live-Lumi-v2.dc.html` 의 **`7h` 표**는
 *   감독이 **캔버스에서 읽고 도장 찍은** 글자다. i18n 이 그 글자와 **바이트 동일**한지 여기서 문다.
 *   ⛔i18n 을 i18n 으로 확인하지 않는다(그러면 「같은 코드로 같은 답」이다).
 *
 * ★**두 갈래로 갈라 센다**:
 *   ⓐ **글자 그대로** — 셀에 **그 문자열이 있다**(바이트 동일).
 *   ⓑ **자리표시가 있는 것** — 컴프는 `{상대 이름}`·`N` 처럼 **사람 말로** 적고 코드는 `{name}`·`{n}` 이다
 *      ⇒ ★**자리표시를 뺀 나머지**가 셀 안에 있는지까지만 본다. ⚠️이건 ⓐ보다 **약한 잣대**이고, 그 수를 찍는다.
 *
 * ⚠️★**이 자가 못 보는 것**: 그 글자가 **그 자리에** 쓰였는지(배선은 화면 잠금이 든다) · 7h 밖의 컴프 글자 ·
 *   ko 밖의 로케일(vi 는 `[VI-TODO]` 스텁이다).
 */
import test from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import { fileURLToPath } from 'node:url';
import { dirname, join, normalize } from 'node:path';

const ROOT = normalize(join(dirname(fileURLToPath(import.meta.url)), '..'));
const COMP = join(ROOT, '_comp-import', 'live-Lumi-v2.dc.html');
// The comp says 6 letters; Kenny 12/29 made it 12, reversed here so the comp comparison stays.
const I18N = beforeLongNames('i18n/ko.json', JSON.parse(readFileSync(join(ROOT, 'i18n/ko.json'), 'utf8'))).v2steps;

/** 컴프의 `7h` 블록 — ⛔요약이 아니라 **파일**에서 뜬다. */
function sevenH() {
  const src = readFileSync(COMP, 'utf8');
  const at = src.indexOf('<div id="7h"');
  assert.ok(at > 0, '★컴프에 7h 가 없다 — 정본이 옛 판이다');
  const rest = src.slice(at + 10);
  const end = rest.search(/<div id="7[a-g]"|<\/section>/);
  return rest.slice(0, end < 0 ? rest.length : end);
}

/** 7h 의 **셀 집합** — 텍스트 노드를 `·` 와 `→` 로 쪼갠 조각 전부. */
function cells() {
  const nodes = sevenH()
    .replace(/<!--[\s\S]*?-->/g, ' ')
    .split(/<[^>]*>/)
    .map((s) => s.replace(/\s+/g, ' ').trim())
    .filter(Boolean);
  /* ★★**쪼개는 잣대를 세 겹으로 둔다** — 컴프의 한 칸은 사람이 읽는 줄이라 구분자가 섞여 있다:
       `→`·`—`(뜻 풀이) · `/`(둘 중 하나) · `·`(나란한 것). ⇒ **겹마다 조각을 다 담는다**
       (안 그러면 「겉 · 오늘의 결」처럼 **`·` 를 품은 한 덩이**가 사라진다 — 첫 판이 그랬다).
     ★그리고 꼬리 괄호(「(셋)」·「(자리 글자)」)는 **설명**이라 **뗀 판도** 담는다(원본도 그대로 담는다). */
  const out = new Set();
  const add = (s) => {
    const v = String(s).trim();
    if (!v) return;
    out.add(v);
    const noTail = v.replace(/\s*\([^()]*\)\s*$/, '').trim();
    if (noTail && noTail !== v) out.add(noTail);
  };
  for (const n of nodes) {
    add(n);
    for (const a of n.split(/\s+→\s+|\s+—\s+/)) {
      add(a);
      for (const b of a.split(/\s+\/\s+/)) {
        add(b);
        for (const c of b.split(/\s+·\s+/)) add(c);
      }
    }
  }
  return { set: out, nodes };
}

/** ⓐ 글자 그대로 — 키 → 컴프 셀. */
const EXACT = Object.freeze({
  /* ★★**쉬운 말 개정으로 갈린 여덟**(2026-09-24 · `0301 §2-4` · `plain-words.md` 바꿈표 ·
     글자 원본 = **재임포트한 컴프 7h**). 옛 글자는 무효다 — 여기 남겨 두면 잠금이 옛 판을 지킨다. */
  interpLabel: '풀이',
  badgeYes: '좋은 쪽',
  badgeNo: '조심할 쪽',
  actPendulum: '추를 잡기',
  actPendulumBusy: '잡고 있는 중',
  /* ★crystalFrame 은 ⓑ 로 옮겼다(2026-09-28 · `0313 §2` D2) — 틀의 층 낱말이 고른 층을 따른다(`{layer}`).
     7h 셀 「오늘 운과 올해 운이 반대예요」 는 `year` 판 조립과 같다(컴프 `10b` 가 `{layer}` 꼴을 그렸다). */
  crystalOuter: '오늘 운',
  coupleTitle: '궁합',
  targetTitle: '상대를 알려 주세요',
  birthLabel: '생년월일',
  next: '다음',
  nameLabel: '부르는 이름 (선택)',
  storageNote: '입력한 정보는 이 기기에만 저장돼요',
  faceFriend: '친구',
  faceLover: '연인',
  faceWork: '일',
  faceQuestion: '오늘은 어떤 관계로 볼까요?',
  faceStart: '걸음 시작',
  faceSkip: '고르지 않고 볼게요',
  /* ★faceFixed 「오늘 고정」은 **지웠다**(2026-09-28 · `0311 §3` 새 2 — 면 칩만 남긴다 · 컴프 7e 는 브리프 §4 로 맞춘다). */
  myToday: '나의 오늘',
  curiousEnter: '상대의 오늘 보기 ›',
  curiousLine: '상대의 생일로 본 오늘 한 줄이에요',
  curiousBack: '궁합 걸음으로',
  boardMe: '나',
  boardMeNote: '내 정보로 봐요',
  boardAdd: '+ 한 사람 더',
  boardNameHelp: '부르는 이름은 선택이에요 · 6자까지 · 이 기기에만 저장돼요 · 비우면 넣은 순서대로 불러요',
  boardRoleCta: '이 관계에서 내 역할은?',
  /* ★2026-09-28 `0311 §5` 4 — 렌즈 결과 카드 신호 라벨(7h 「7g 렌즈 결과 신호 라벨」 칸). 버튼 ①·③ · 제목은 7h 에 없고
     7g 아트보드에 있다 ⇒ 그 셋은 `web/v2BoardLensPick.test.js` L2 가 **7g 에서** 뜬 글자와 댄다. */
  boardSignalLabel: '두 사람 운',
  reportLegacy: '옛 엔진으로 만들어졌어요',
});

/** ⓑ 자리표시가 있는 것 — **조립해서** 셀과 맞춘다(⛔자리표시 이름은 컴프와 코드가 다르다). */
const COMPOSED = Object.freeze([
  /* ★쉬운 말 개정: 「{layer}의 결」 → 「{layer} 운」 · 층 이름 「큰 흐름」 → 「10년」. */
  { key: 'layerSignal', fill: { layer: '오늘' }, cell: '오늘 운' },
  { key: 'layerSignal', fill: { layer: '이번 달' }, cell: '이번 달 운' },
  { key: 'layerSignal', fill: { layer: '올해' }, cell: '올해 운' },
  { key: 'layerSignal', fill: { layer: '10년' }, cell: '10년 운' },
  /* ★`0313 §2` D2 — 수정구 틀의 층 슬롯. 7h 는 `year` 판 한 칸만 그렸다(⛔`10년` 판 셀은 7h 에 없다 — 10b 가 `{layer}` 로 그렸다). */
  { key: 'crystalFrame', fill: { layer: '올해' }, cell: '오늘 운과 올해 운이 반대예요' },
]);

/* ★`crystalInner` 는 **컴프가 자리표시를 그대로 적었다**(「오늘 운 / {layer} 운 (올해 | 10년)」)
   ⇒ 조립이 아니라 **글자 그대로** 문다 — `EXACT` 에 안 넣은 이유는 꼬리 괄호 때문이다.
   ⚠️「겉 / 속」 알약은 **쉬운 말 개정으로 빠졌다**(디자인 회신) — 이제 두 줄이 층 이름으로만 말한다. */
const INNER_CELL = '{layer} 운';

test('G7-1 ★★글자 그대로 — i18n 값이 컴프 `7h` 셀과 **바이트 동일**', () => {
  const { set, nodes } = cells();
  assert.ok(nodes.length > 50, `★7h 노드 ${nodes.length} — 훑기가 비었다(정본이 옛 판인가)`);
  const missing = [];
  for (const [key, cell] of Object.entries(EXACT)) {
    assert.equal(I18N[key], afterCoupleCopy('v2steps.' + key, afterTodayCopy('v2steps.' + key, cell)), `★i18n \`v2steps.${key}\` 가 도장 글자와 다르다`);
    if (!set.has(cell)) missing.push(`${key} → ${cell}`);
  }
  assert.deepEqual(missing, [], '★컴프 7h 에 없는 글자를 i18n 에 넣었다(지어낸 문구다)');
  /* RC39 7e-r2가 둘째 줄을 삭제. 7h의 옛 문장은 역사 대조군으로 잠근다. */
  assert.equal(I18N.faceNote1, afterCopy21('v2steps.faceNote1', afterCoupleCopy('v2steps.faceNote1', '고른 관계에 따라 첫 질문이 달라져요.')));
  assert.ok(!('faceNote2' in I18N));
  assert.ok(!('faceNote' in I18N), '옛 키 faceNote 가 남아 있다');
  assert.ok(set.has('고른 관계에 따라 첫 질문이 달라져요. 오늘 하루는 그대로예요.'), '옛 7h 대조군 변조');
});

test('G7-2 ★자리표시는 **조립해서** 맞춘다(⛔약한 잣대라 수를 찍는다)', () => {
  const { set } = cells();
  for (const c of COMPOSED) {
    const filled = Object.entries(c.fill)
      .reduce((s, [k, v]) => s.replace(`{${k}}`, v), I18N[c.key]);
    // W1 개정 셀 하나만 전후표를 거친다. 나머지는 기존 컴프 셀과 직접 대조한다.
    const expected = c.key === 'crystalFrame'
      ? Object.entries(c.fill).reduce((s, [k, v]) => s.replace(`{${k}}`, v), afterTodayCopy('v2steps.crystalFrame', '오늘 운과 {layer} 운이 반대예요'))
      : c.cell;
    assert.equal(filled, expected, `★\`${c.key}\` 를 조립한 글자가 도장과 다르다`);
    assert.ok(set.has(c.cell), `★컴프 7h 에 \`${c.cell}\` 이 없다`);
  }
  /* ★컴프가 **자리표시를 그대로 적은** 줄 — 조립하지 않고 글자로 문다. */
  assert.equal(I18N.crystalInner, INNER_CELL, '★수정구 속 줄이 도장 글자와 다르다');
  assert.ok(set.has(INNER_CELL), `★컴프 7h 에 \`${INNER_CELL}\` 이 없다`);
  /* ★자리표시 이름이 **다른** 둘 — 컴프는 사람 말(`{상대 이름}`·`N`), 코드는 `{name}`·`{n}`.
     ⇒ **자리표시를 뺀 나머지**까지만 본다(그 사실을 여기 적는다). */
  assert.ok(set.has('{상대 이름}의 오늘'), '★컴프에 상대 틀 라벨이 없다');
  assert.equal(I18N.theirToday, afterCoupleCopy('v2steps.theirToday', '{name}의 오늘'));
  assert.ok([...set].some((c) => c.startsWith('사람 N')), '★컴프에 「사람 N」 자리 글자가 없다');
  assert.equal(I18N.boardPerson.replace('{n}', 'N'), '사람 N');
});

test('G7-3 ★★도장 꼬리 — 7h 가 스스로 말하는 조건 넷', () => {
  const { nodes } = cells();
  const tail = nodes.join(' ');
  /* 7h 마지막 줄: 「새 슬롯 0 · 운세 문장 0 · 점수 숫자 0 · 영어 배지 0」 */
  for (const claim of ['새 슬롯 0', '운세 문장 0', '점수 숫자 0', '영어 배지 0']) {
    assert.ok(tail.includes(claim), `★7h 의 조건 「${claim}」이 사라졌다 — 도장이 옛 판이다`);
  }
  /* ★**영어 배지 0** 을 우리 쪽에서도 문다 — YES/NO 가 돌아오면 펜듈럼 제4조가 다시 열린다. */
  assert.equal(/^[A-Za-z]+$/.test(I18N.badgeYes), false, '★배지가 영어로 돌아갔다(제4조)');
  assert.equal(/^[A-Za-z]+$/.test(I18N.badgeNo), false, '★배지가 영어로 돌아갔다(제4조)');
});

/* ── ★★RC16-D 새 글자 하나(2026-09-28 · `0309 §8-3` 감독 결정 · 컴프 `8b` · `incoming/`) ─────────────
   대조군 둘 다 저장소 **바깥 판**이다: 판정 파일의 낫표 + 라이브 `incoming/RC16-D-today-steps.dc.html` 8b.
   ⚠️안 보는 것: 그 글자가 걸음 ④ 에 **쓰였는지**(배선은 `web/v2TodayFace.test.js` F5 가 든다) · vi(스텁). */
test('G8 ★★「오늘과 카드」 — i18n `v2steps.step4Signal` = 판정 0309 §8-3 = 컴프 8b', () => {
  const order = readFileSync(join(ROOT, '.Lumi_doc/supervisor/0309-order-the-report-must-show-what-it-says.md'), 'utf8');
  const row = order.split('\n').filter((l) => l.includes('걸음 ④ 반응 카드 위 줄 라벨 ='));
  assert.equal(row.length, 1, `판정 0309 에서 걸음 ④ 라벨 줄이 ${row.length} 개`);
  const decided = (row[0].match(/라벨 = \*\*「([^」]+)」\*\*/) || [])[1];
  assert.ok(decided, '판정 0309 §8-3 에서 글자를 못 집었다');
  const inc = readFileSync(join(ROOT, '_comp-import', 'incoming', 'RC16-D-today-steps.dc.html'), 'utf8');
  const at = inc.indexOf('<div id="8b"');
  const end = inc.indexOf('<!-- 8c -->', at);
  assert.ok(at > 0 && end > at, '★incoming 에 8b 가 없다');
  const eightB = inc.slice(at, end);
  assert.ok(eightB.includes('>' + decided + '<'), `★컴프 8b 에 「${decided}」 칸이 없다`);
  assert.equal(I18N.step4Signal, decided, '★i18n `v2steps.step4Signal` 이 감독 결정 글자와 다르다');
  const vi = beforeViFill('i18n/vi.json', JSON.parse(readFileSync(join(ROOT, 'i18n/vi.json'), 'utf8'))).v2steps;
  assert.ok(typeof vi.step4Signal === 'string' && vi.step4Signal.startsWith('[VI-TODO]'), '★vi 패리티(스텁)가 없다');
});

/* ── ★★걸음 요약 라벨 「걸음 n」(2026-09-28 · `0311 §5` 2-a · 컴프 `4a` 머리 · `4b` ④ 머리) ─────────────
   대조군 = **컴프 파일**(4a·4b 블록의 칸 글자). ⚠️안 보는 것: 그 라벨이 **그 자리**에 섰는지(배선은 `web/v2TodayPairs.test.js`). */
/* ★0433 §3-2 단계 4(F2R) · 0434 §3-1(CN2 · 갈음은 칸 단위) — 4a(v2)의 「걸음 1」 칸(`step-label`)은 반입 선언의 칸 목록 안이라 정본이 라이브 4a 가 아니라 반입본 4a 다
   (4b 는 갈음 아님이라 라이브 그대로). 어느 판을 읽을지는 **도구에게 묻는다**(`canonCellSource` · 경로 하드코딩 0) — 칸이 목록 밖이면 라이브로 풀린다(안 풀리는 척 안 한다). */
async function sourceOf(id) {
  const { canonCellSource, incomingPath } = await import('../tools/_comp-incoming.mjs');
  const r = canonCellSource(id, 'live-Lumi-v2.dc.html', 'step-label');
  assert.equal(r.source, id === '4a' ? 'incoming' : 'live', `「걸음 n」 라벨 칸(${id})의 정본 소스가 기대와 다르다(${r.source} · ${r.file}) — 갈음 선언의 칸 목록이 바뀌었다(감독)`);
  return readFileSync(r.source === 'incoming' ? incomingPath(r.file, ROOT) : join(ROOT, '_comp-import', r.file), 'utf8');
}
test('G9 ★★「걸음 n」 — i18n `v2steps.stepName` 을 조립한 글자가 컴프 4a(갈음 판 · 걸음 1)·4b(걸음 2) 칸에 있다', async () => {
  const block = async (id) => {
    const src = await sourceOf(id);
    const at = src.indexOf(`<div id="${id}"`);
    assert.ok(at > 0, `★컴프에 ${id} 가 없다`);
    const end = src.indexOf('<!--', at + 10);
    return src.slice(at, end < 0 ? src.length : end);
  };
  assert.equal(typeof I18N.stepName, 'string', '★i18n `v2steps.stepName` 이 없다');
  for (const [id, n] of [['4a', 1], ['4b', 2]]) {
    const oldTemplate = '걸음 {n}';
    assert.equal(I18N.stepName, afterCoupleCopy('v2steps.stepName', oldTemplate));
    const cell = oldTemplate.replace('{n}', String(n));
    assert.ok((await block(id)).includes('>' + cell + '<'),`★컴프 ${id} 에 「${cell}」 칸이 없다`);
  }
  const vi = beforeViFill('i18n/vi.json', JSON.parse(readFileSync(join(ROOT, 'i18n/vi.json'), 'utf8'))).v2steps;
  assert.ok(typeof vi.stepName === 'string' && vi.stepName.startsWith('[VI-TODO]'), '★vi 패리티(스텁)가 없다');
});
