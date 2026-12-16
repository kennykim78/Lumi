/**
 * `content/ko/_v2/ganji.json` + `web/v2Ganji.js` 잠금 — ★**04장 글자와 바이트 동일**(판정 `0286` §1-ⓑ).
 *
 * ★**대조군은 팩 밖이다**(상수 ⑩) — **04장 그 줄을 읽어** 천간 10 · 지지 12 를 뽑고 팩과 댄다.
 *   ⛔팩을 팩으로 확인하지 않는다. ⇒ 장이 한 자라도 바뀌면 여기가 운다.
 *
 * ⚠️★**이 자가 못 보는 것**: 그 표기가 **옳은지**(04장 · 감독 자리) · 한자 병기 여부의 **디자인**.
 */
import test from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import { fileURLToPath } from 'node:url';
import { dirname, join, normalize } from 'node:path';
import { STEM_EL } from '../engine/saju.js';
import { judgeToday } from '../engine/judge.js';
import {
  pillarName, dayStemName, STEM_COUNT, BRANCH_COUNT, PACK,
} from './v2Ganji.js';
import { V2_PACKS } from './v2Pack.js';
import { SKELETON_TEMPS } from './skeletonTemp.js';

const ROOT = normalize(join(dirname(fileURLToPath(import.meta.url)), '..'));
/** ⛔로더를 안 거친다 — 디스크 바이트가 대조군이다. */
const GANJI = JSON.parse(readFileSync(join(ROOT, `content/ko/_v2/${PACK}.json`), 'utf8'));
const CH04 = readFileSync(join(ROOT, '.Lumi_doc/spec-v2/04-natal-data-model.md'), 'utf8');
/** ★오행 한 자 — **디스크 i18n** 에서 온다(⛔`t()` 는 브라우저 밖에서 키를 그대로 준다). */
const I18N = JSON.parse(readFileSync(join(ROOT, 'i18n/ko.json'), 'utf8'));
const EL = (el) => I18N.element[el];

/** ★04장에서 이름 스물둘을 **직접** 뽑는다 — 「천간 10 = … · 지지 12 = …」 그 줄. */
function fromChapter() {
  const line = CH04.split('\n').find((l) => l.includes('간지 표기'))
    || assert.fail('★04장에 「간지 표기」 줄이 없다 — 장이 움직였다');
  const stems = (line.match(/천간 10 = ([가-힣 ]+?) ·/) || assert.fail('★천간 열을 못 읽었다'))[1]
    .trim().split(/\s+/);
  const branches = (line.match(/지지 12 = ([가-힣 ]+?)\./) || assert.fail('★지지 열둘을 못 읽었다'))[1]
    .trim().split(/\s+/);
  return { stems, branches, line };
}

test('J1 ★★팩의 이름 스물둘이 **04장 글자와 바이트 동일**', () => {
  const { stems, branches } = fromChapter();
  assert.equal(stems.length, STEM_COUNT, `★04장 천간이 ${stems.length} — 열이어야 한다`);
  assert.equal(branches.length, BRANCH_COUNT, `★04장 지지가 ${branches.length} — 열둘이어야 한다`);
  stems.forEach((s, i) => assert.equal(GANJI[`ganji.stem.${i}`], s, `★천간 ${i} 이 04장과 다르다`));
  branches.forEach((b, i) => assert.equal(GANJI[`ganji.branch.${i}`], b, `★지지 ${i} 이 04장과 다르다`));
  /* ⛔팩에 **군더더기 키**가 없다 — 간지 이름은 스물둘이 전부다.
     ★`0309 §3 3-a` 가 같은 팩에 **십성 10 · 십이운성 12** 이름을 더했다(04장 §2·§3) — 그 둘은
       `web/v2ReportWords.test.js` W3 이 04장과 대고 **정확히 22** 로 문다. 여기서는 그 둘 **밖**의 키가 0 인지만 본다. */
  const ganjiKeys = Object.keys(GANJI).filter((k) => /^ganji\.(stem|branch)\./.test(k));
  assert.equal(ganjiKeys.length, STEM_COUNT + BRANCH_COUNT, '★간지 이름이 스물둘이 아니다');
  const stray = Object.keys(GANJI).filter((k) => !/^ganji\.(stem|branch|tenGod|stage)\./.test(k));
  assert.deepEqual(stray, [], '★팩에 간지·십성·십이운성 말고 다른 것이 있다');
  /* ★한 자다(04장 「두 자」는 기둥이고 **이름 하나는 한 자**). */
  for (const k of ganjiKeys) assert.equal([...GANJI[k]].length, 1, `★${k} 가 한 자가 아니다 — ${GANJI[k]}`);
});

test('J2 ★★기둥은 두 자 · 일간은 천간 + 오행 — 04장 예시(「갑자」·「갑목」)로 든다', () => {
  /* 04장이 든 예시를 **그대로** 재현한다 — `stem 0`·`branch 0` = 갑자 · 일간 `stem 0` = 갑목. */
  assert.equal(pillarName(GANJI, { stem: 0, branch: 0 }), '갑자', '★04장 예시 「갑자」가 안 난다');
  assert.equal(dayStemName(GANJI, 0, EL), '갑목', '★04장 예시 「갑목」이 안 난다');
  /* ★오행은 **엔진**이 정한다 — 표를 두 벌 만들지 않았다. */
  assert.equal(STEM_EL[0], 'wood');
  assert.equal(dayStemName(GANJI, 2, EL), '병화', '★04장 예시 「병화」가 안 난다');
  assert.equal(dayStemName(GANJI, 1, EL), '을목', '★04장 예시 「을목」이 안 난다');
  /* 두 자 · 한 자 + 한 자 — 길이로도 든다. */
  assert.equal([...pillarName(GANJI, { stem: 9, branch: 11 })].length, 2);
  assert.equal([...dayStemName(GANJI, 9, EL)].length, 2);
});

test('J2-vi: names take a space and element names are whole words', () => {
  const read = (p) => JSON.parse(readFileSync(join(ROOT, p), 'utf8'));
  const pack = read(`content/vi/_v2/${PACK}.json`);
  const element = read('i18n/vi.json').element;
  const label = (el) => element[el];
  assert.equal(pillarName(pack, { stem: 0, branch: 0 }), `${pack['ganji.stem.0']} ${pack['ganji.branch.0']}`);
  assert.equal(dayStemName(pack, 0, label), `${pack['ganji.stem.0']} ${element[STEM_EL[0]]}`);
  assert.throws(() => dayStemName(pack, 0, (el) => `element.${el}`), /bad element label/);
});

test('J3 ★모르면 터진다 — 없는 번호·빈 팩·정수 아닌 것', () => {
  assert.throws(() => pillarName(GANJI, { stem: 10, branch: 0 }), /pack key missing/);
  assert.throws(() => pillarName(GANJI, { stem: 0, branch: 12 }), /pack key missing/);
  assert.throws(() => pillarName(GANJI, { stem: 0.5, branch: 1 }), /integer stem\/branch/);
  assert.throws(() => pillarName({}, { stem: 0, branch: 0 }), /pack key missing/);
  assert.throws(() => dayStemName(GANJI, 99, EL), /no element for stem/);
  assert.throws(() => dayStemName(GANJI, null, EL), /must be an integer/);
});

test('J4 ★★실물 — 트레이스의 번호가 이름으로 나온다(임의 표본 아님 · 고정 입력)', () => {
  const trace = judgeToday({ birth: '1990-05-17', hour: 10, when: '2026-01-02' }, {});
  /* ⛔기대값을 손으로 적지 않는다 — **번호에서 다시 조립**해 댄다. */
  const { stems, branches } = fromChapter();
  /* ⛔오행 글자를 이 시험이 **또 적지 않는다** — i18n 이 한 곳이다(두 벌이면 한쪽이 썩는다). */
  assert.equal(dayStemName(GANJI, trace.natal.dayStem, EL),
    stems[trace.natal.dayStem] + EL(STEM_EL[trace.natal.dayStem]));
  const y = trace.flow.year.pillar;
  assert.equal(pillarName(GANJI, y), stems[y.stem] + branches[y.branch]);
  /* 공허 방지 — 그 값이 실제로 한글 두 자다. */
  assert.match(pillarName(GANJI, y), /^[가-힣]{2}$/);
});

test('J5 ★팩이 로더 목록에 있고, `reportFills` 임시가 **내려갔다**', () => {
  assert.ok(V2_PACKS.includes(PACK), `★로더가 '${PACK}' 팩을 모른다`);
  assert.equal(SKELETON_TEMPS.some((t) => t.id === 'reportFills'), false,
    '★간지 이름이 섰는데 `reportFills` 가 목록에 남았다 — 임시는 내려가야 한다');
});
