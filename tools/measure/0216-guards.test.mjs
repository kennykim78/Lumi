/**
 * **두 잣대의 회귀 잠금** (`0216` 조건 4-a · 4-b).
 *
 * ★왜 여기 있나 — 둘 다 「지금은 0 이다」로 닫힌 자리다. 0 은 **잣대가 없어도 0 이다**(2026-08-22 규율).
 *   그래서 0 옆에 **물어 보이는 시험**을 둔다 — 가짜를 하나 심어 **빨개지는 것을 보이고** 나서 0 을 믿는다.
 *
 * 4-a `.test.js` 키 축 — ⛔`contract` **규칙은 안 고쳤다**(발주). 「테스트에만 있는 키가 생기면 잡힌다」만 든다.
 * 4-b `ds-bundle` 비고 칸 밀림 — 「끝에서 센다」를, **열을 하나 더 끼운 가짜 표**로 잠근다.
 *
 * ⚠️안 보는 것: 그 키가 **지워져야 하는지**(감독 자리) · 카드가 예쁜지 · 09장 표의 내용이 옳은지.
 * ⚠️⛔가짜 파일을 **디스크에 만들지 않는다** — 만들면 그 파일이 곧 그 결함이다. 메모리로만 얹는다.
 */
import { test } from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import { fileURLToPath } from 'node:url';
import { dirname, join, normalize } from 'node:path';
import { audit } from './0214-test-keys.mjs';
import { mdTable, slotRowsOf, reportRowsOf, lastCell } from '../ds-bundle.mjs';

const ROOT = normalize(join(dirname(fileURLToPath(import.meta.url)), '../..'));

/* ── 4-a · `.test.js` 키 축 ──────────────────────────────────────────── */

/** 정의돼 있는데 **아무 데서도 안 쓰이는** 키 하나 — 가짜를 심을 자리(있는 키라야 `contract` 축과 같다). */
const unusedKey = () => {
  const a = audit();
  const k = [...a.baseKeys].find((x) => !a.used.has(x));
  assert.ok(k, 'i18n 키가 전부 쓰이고 있다 — 가짜를 심을 자리가 없다(이 시험을 다시 설계해라)');
  return k;
};

test('G1 — 지금은 테스트에만 있는 키가 0 이다 (`0214` §3 이 잰 값)', () => {
  assert.deepEqual(audit().testOnly, [], '테스트에만 있는 키가 생겼다 — 13장 §4-3-1 의 「지금 0」이 낡았다');
});

test('G2 — 테스트에만 있는 키가 생기면 **잡힌다** (가짜 하나로 자가 검증)', () => {
  const key = unusedKey();
  const src = `import { t } from '../i18nClient.js';\nt('${key}');\n`;
  const bitten = audit([{ path: 'web/__fake__/only-in-test.test.js', src }]);
  assert.ok(bitten.testOnly.includes(key), `가짜 키 ${key} 를 못 물었다 — 잣대가 없는 것이다`);
  assert.ok(bitten.used.has(key), '가짜 키가 「쓰인 키」로도 안 세어졌다 — 스캔이 얹히지 않았다');
});

test('G3 — 대조군: 같은 키가 **제품** 파일에 있으면 테스트-전용이 아니다 (경로가 가르는 것이 맞다)', () => {
  const key = unusedKey();
  const src = `import { t } from '../i18nClient.js';\nt('${key}');\n`;
  const prod = audit([{ path: 'web/__fake__/only-in-prod.js', src }]);
  assert.ok(prod.used.has(key), '제품 쪽 가짜도 「쓰인 키」로 세어져야 한다');
  assert.ok(!prod.testOnly.includes(key), '제품 파일인데 테스트-전용으로 세어졌다 — 갈래가 뒤집혔다');
  // 그리고 **둘 다** 있으면 「둘 다」로 간다.
  const both = audit([
    { path: 'web/__fake__/only-in-prod.js', src },
    { path: 'web/__fake__/only-in-test.test.js', src },
  ]);
  assert.ok(!both.testOnly.includes(key), '제품에도 있는데 테스트-전용으로 세어졌다');
});

test('G3b — 배열 쌍 `[[키, 값], …]` 로 키를 나르는 제품 파일도 「제품에 있음」으로 센다 (2026-11-13 · `v2revisit.monthFirst`·`monthLast` 가 테스트-전용으로 오인됐던 자리)', () => {
  const key = unusedKey();
  const arr = `for (const [k, v] of [['${key}', 1], ['${key}', 2]]) pairLabel(k);\n`;   // t(변수) — 리터럴 t('…') 도 맵도 아니다
  const test = { path: 'web/__fake__/only-in-test.test.js', src: `import { t } from '../i18nClient.js';\nt('${key}');\n` };
  // 이 가짜 제품 파일은 `t('키')` 도 `= { k: '키' }` 맵도 아니다 — 배열 쌍 문법만이 문다.
  const withProd = audit([{ path: 'web/__fake__/array-pair-prod.js', src: arr }, test]);
  assert.ok(!withProd.testOnly.includes(key), '배열 쌍으로 쓰는 제품 파일을 못 물어 테스트-전용으로 오인한다 — 세 번째 문법이 안 걸린다');
  assert.ok(withProd.inProd.has(key), '제품 쪽 인덱스에 안 올랐다');
  // 대조군 — 같은 가짜가 제품 없이 테스트만 있으면 여전히 잡힌다(문법이 모든 걸 면제하지 않는다).
  assert.ok(audit([test]).testOnly.includes(key), '대조군이 안 잡혔다 — 잣대가 죽었다');
  // 없는 키는 배열 쌍이어도 세지 않는다(`baseKeys` 필터 — 아무 문자열 배열이 키로 오인되지 않는다).
  const bogus = audit([{ path: 'web/__fake__/array-pair-bogus.js', src: "const a = [['not.a.real.key', 1]];\n" }]);
  assert.ok(!bogus.inProd.has('not.a.real.key'), '없는 키가 배열 쌍이라고 센다 — baseKeys 필터가 죽었다');
});

/* ── 4-b · `ds-bundle` 비고 칸 밀림 ──────────────────────────────────── */

/** 09장 §2 모양의 **가짜 표** — 열을 하나 더 끼워 비고를 뒤로 민다. */
const fakeSlotMd = (extraHead, extraCell) => [
  '## 2. 슬롯',
  '',
  `| 슬롯 | 출처 필드 | 종류 | 면 | ${extraHead}비고 |`,
  `|---|---|---|---|${extraHead ? '---|' : ''}---|`,
  `| \`{fake1}\` | \`today.favor\` | 판단 | today | ${extraCell}진짜 비고 |`,
  `| \`{fake2..3}\` | \`natal\` | 사실 | 리포트 | ${extraCell}또 다른 비고 |`,
  '',
].join('\n');

test('G4 — 열을 하나 더 끼워도 **비고를 맞게** 읽는다 (끝에서 센다)', () => {
  const withCol = slotRowsOf(mdTable(fakeSlotMd('축 |', '갈래 7 |'), '## 2. 슬롯').body);
  assert.deepEqual(withCol.rows.map((r) => r[4]), ['진짜 비고', '또 다른 비고', '또 다른 비고'],
    '열이 늘자 비고가 밀렸다 — 고정 번호로 읽고 있다');
  assert.equal(withCol.slots, 3, '`{fake2..3}` 범위가 안 펼쳐졌다 — 다른 축이 깨졌다');
  // 열이 없을 때도 같은 값이라야 한다(끝에서 세는 것이 **양쪽에서** 맞다).
  const noCol = slotRowsOf(mdTable(fakeSlotMd('', ''), '## 2. 슬롯').body);
  assert.deepEqual(noCol.rows.map((r) => r[4]), withCol.rows.map((r) => r[4]),
    '열 유무로 비고가 달라졌다');
});

test('G5 — 뮤테이션: 옛 규칙(고정 번호 4)이었다면 **틀렸을 것**이다 (이 시험이 무는가)', () => {
  const body = mdTable(fakeSlotMd('축 |', '갈래 7 |'), '## 2. 슬롯').body;
  const oldWay = body.map((r) => r[4] || '');      // 0208~0214 판의 규칙
  assert.notDeepEqual(oldWay, body.map((r) => lastCell(r)),
    '가짜 표가 밀림을 안 만든다 — 이 시험은 공허하다(열을 정말 끼웠는지 봐라)');
  assert.deepEqual(oldWay, ['갈래 7', '갈래 7'], '옛 규칙은 **축 칸**을 비고로 읽었다 — 그것이 `0215 §6-②` 다');
});

test('G6 — 리포트 축(§2-d)도 같은 규칙이다', () => {
  const md = [
    '## 2-d. 리포트',
    '',
    '| 슬롯 | 출처 층 | 종류 | ★조건 축 | 비고 |',
    '|---|---|---|---|---|',
    '| `{r_fake}` | `input` | 사실 | 머리 한 줄 = **1** | 진짜 비고 |',
    '',
  ].join('\n');
  assert.deepEqual(reportRowsOf(mdTable(md, '## 2-d.').body), [['{r_fake}', '`input`', '사실', '진짜 비고']]);
});

test('G7 — 진짜 09장 두 표는 **정말로 비고가 끝**이다 (가짜 표만 맞추고 원본은 다를 수 있다)', () => {
  const md09 = readFileSync(join(ROOT, '.Lumi_doc', 'spec-v2', '09-domain-experience-projection.md'), 'utf8');
  for (const h of ['## 2. 슬롯', '## 2-d.']) {
    const t = mdTable(md09, h);
    assert.equal(t.head[t.head.length - 1], '비고', `${h} 의 마지막 열이 비고가 아니다 — 표 모양이 바뀌었다`);
    assert.ok(t.head.some((c) => c.includes('조건 축')), `${h} 에 조건 축 열이 없다 — 밀림의 원인이 사라졌으면 이 잠금을 다시 봐라`);
    for (const r of t.body) assert.equal(r.length, t.head.length, `${h} 에 칸 수가 다른 행이 있다 — 끝에서 세기가 어긋난다`);
  }
});
