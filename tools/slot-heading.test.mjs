/**
 * 09장 §2 「슬롯 N ↔ 트레이스 필드」 **제목 찾기 잠금** — `0329` 사고의 뮤테이션 대조.
 *
 * 사고: `dbecaf0` 이 슬롯을 44 → 45 로 늘리며 절 제목의 수를 고치자, 제목을 **수까지 통째로**
 *   찾던 두 자(`0234-step-material.stepRows` · `0220-branch-audit.declarations`)가 `절을 못 찾았다` 로 터졌다
 *   (`node --test` 65 FAIL · qa-gate `plain words` 크래시). 번들 생성기는 `## 2. 슬롯` 앞머리만 찾아서 살았다.
 *
 * 여기서 드는 것(대조 셋):
 *   ① 옛 「수까지 통째로」 찾기는 제목 수가 바뀌면 **터진다**(대조군 — 사고 재현)
 *   ② 새 `slotSection` 은 같은 입력에서 **통과**한다(그리고 제목의 수를 값으로 든다)
 *   ③ 제목 수 ↔ 표를 센 수가 어긋나면 **던진다**(수 단언을 조용히 빼지 않았다)
 *
 * ⚠️안 보는 것: 표의 **내용**이 옳은지(슬롯 이름·축·선언 갈래) — 제목 고르기와 수 맞대기뿐이다.
 */
import { test } from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync, readdirSync, statSync } from 'node:fs';
import { fileURLToPath } from 'node:url';
import { dirname, join, normalize, relative } from 'node:path';
import { mdTable, slotSection, slotSectionHeading, assertSlotCount } from './ds-bundle.mjs';
import { stepRows } from './measure/0234-step-material.mjs';
import { declarations } from './measure/0220-branch-audit.mjs';

const ROOT = normalize(join(dirname(fileURLToPath(import.meta.url)), '..'));
const CH09 = readFileSync(join(ROOT, '.Lumi_doc', 'spec-v2', '09-domain-experience-projection.md'), 'utf8');
/** `0253` 이전 장 사본 — 제목 44 · 표 44(제목과 표가 맞는 옛 판). */
const OLD09 = readFileSync(join(ROOT, 'tools', 'measure', 'fixtures', '0253-chapter09-before.md'), 'utf8');

/* 옛 찾기 둘 — 사고 직전 코드의 **호출 그대로**(대조군). */
const OLD_LITERAL = '## 2. 슬롯 44 ↔ 트레이스 필드';
const oldLookup0234 = (md) => mdTable(md, OLD_LITERAL);
const oldLookup0220 = (md) => {
  const i = md.indexOf(OLD_LITERAL);
  if (i < 0) throw new Error(`0220-branch-audit: 절을 못 찾았다 — ${OLD_LITERAL}`);
  return i;
};

/** 옛 장 제목의 수만 바꾼다(표는 그대로). */
const bumpHeading = (md, from, to) => {
  const out = md.replace(`## 2. 슬롯 ${from} ↔ 트레이스 필드`, `## 2. 슬롯 ${to} ↔ 트레이스 필드`);
  assert.notEqual(out, md, `뮤테이션이 안 먹었다 — 제목 ${from} 을 못 찾았다`);
  return out;
};
/** §2 표 마지막 행 뒤에 슬롯 하나짜리 행을 끼운다(`dbecaf0` 꼴 — 행 하나 · 슬롯 하나). */
const addRow = (md) => {
  const lines = md.split('\n');
  const h = lines.findIndex((l) => l.startsWith('## 2.') && l.includes('↔ 트레이스 필드'));
  assert.ok(h >= 0, '뮤테이션 자리(§2 제목)가 없다');
  let i = h + 1;
  while (i < lines.length && !lines[i].startsWith('|')) i += 1;
  while (i < lines.length && lines[i].startsWith('|')) i += 1;
  lines.splice(i, 0, '| `{zzMut}` | `x.y` | 사실 | today | 갈래 = **0** | 뮤테이션 행 |');
  return lines.join('\n');
};

test('SH1 ★대조군 — 옛 「수까지 통째로」 찾기는 제목 수가 바뀌면 터진다(사고 재현)', () => {
  // 옛 장(제목 44)에서는 옛 찾기가 산다 — 대조군이 처음부터 죽은 것이 아니다
  assert.doesNotThrow(() => oldLookup0234(OLD09));
  assert.doesNotThrow(() => oldLookup0220(OLD09));
  // 제목을 45 로 바꾼 옛 장(= dbecaf0 꼴) · 지금 장 — 둘 다 터진다
  const mutated = bumpHeading(addRow(OLD09), 44, 45);
  for (const md of [mutated, CH09]) {
    assert.throws(() => oldLookup0234(md), /절을 못 찾았다/);
    assert.throws(() => oldLookup0220(md), /절을 못 찾았다/);
  }
});

test('SH2 ★새 찾기는 같은 입력에서 통과한다 — 제목의 수를 값으로 든다', () => {
  const mutated = bumpHeading(addRow(OLD09), 44, 45);
  assert.equal(slotSection(OLD09).declared, 44);
  assert.equal(slotSection(mutated).declared, 45);
  const now = slotSection(CH09);
  assert.equal(now.declared, slotSectionHeading(CH09).declared);
  assert.ok(now.declared >= 40, `제목 수 ${now.declared} — 파싱이 비면 위 단언이 공허하다`);
  // 사고로 터졌던 두 자가 지금 장·뮤테이션 장에서 선다
  for (const md of [OLD09, mutated, CH09]) {
    const want = slotSection(md).declared;
    assert.equal(stepRows(md).flatMap((r) => r.slots).length, want, '0234 stepRows');
    assert.equal(declarations(md).filter((d) => d.where === '§2').reduce((n, d) => n + d.slots.length, 0), want, '0220 declarations');
  }
});

test('SH3 ★제목 수 ↔ 표 수가 어긋나면 던진다 — 세 자 모두(조용히 빠지지 않는다)', () => {
  const headOnly = bumpHeading(OLD09, 44, 45);   // 제목만 45 · 표는 44
  const rowOnly = addRow(OLD09);                 // 표만 45 · 제목은 44
  for (const md of [headOnly, rowOnly]) {
    assert.throws(() => slotSection(md), /한쪽이 낡았다/);
    assert.throws(() => stepRows(md), /한쪽이 낡았다/);
    assert.throws(() => declarations(md), /한쪽이 낡았다/);
  }
  assert.throws(() => assertSlotCount(45, 44), /한쪽이 낡았다/);
  assert.throws(() => assertSlotCount(NaN, 44), /한쪽이 낡았다/);
  assert.equal(assertSlotCount(45, 45), 45);
});

test('SH4 ★제목이 0 개 · 2 개 이상 · 수 없음이면 던진다(첫 매치로 고르지 않는다)', () => {
  const table = '\n\n| a | b | c | d | e | f |\n|---|---|---|---|---|---|\n| `{s}` | x | y | today | = **1** | n |\n';
  assert.throws(() => slotSectionHeading('## 1. 걸음\n' + table), /제목이 0 개다/);
  assert.throws(() => slotSectionHeading(`## 2. 슬롯 1 ↔ 트레이스 필드${table}\n## 2. 슬롯 1 ↔ 트레이스 필드${table}`), /제목이 2 개다/);
  assert.throws(() => slotSectionHeading(`## 2. 슬롯들 ↔ 트레이스 필드${table}`), /수를 못 읽었다/);
  assert.equal(slotSection(`## 2. 슬롯 1 ↔ 트레이스 필드 (꼬리말)${table}`).declared, 1);
});

/* ── 재발 잠금 — 제목을 수까지 박은 찾기가 코드에 다시 생기면 운다 ─────────────── */

const LITERAL_RE = /슬롯\s*\d+\s*↔\s*트레이스 필드/;
const SELF = relative(ROOT, fileURLToPath(import.meta.url));
function* sources(dir) {
  for (const name of readdirSync(dir)) {
    if (name === 'node_modules' || name === 'fixtures' || name.startsWith('.git')) continue;
    const p = join(dir, name);
    if (statSync(p).isDirectory()) yield* sources(p);
    else if (/\.(mjs|js)$/.test(name)) yield p;
  }
}

test('SH5 ★제목 수를 박은 리터럴이 코드에 0 — 자는 살아 있다(뮤테이션 1 · 훑은 파일 수 > 0)', () => {
  // 자가 죽지 않았나: 사고 직전 줄을 주면 문다
  assert.ok(LITERAL_RE.test(`const t = mdTable(md, '${OLD_LITERAL}');`));
  let seen = 0;
  const hits = [];
  for (const top of ['tools', 'web', 'engine', join('.claude', 'skills')]) {
    for (const p of sources(join(ROOT, top))) {
      const rel = relative(ROOT, p);
      if (rel === SELF) continue;
      seen += 1;
      readFileSync(p, 'utf8').split('\n').forEach((l, i) => { if (LITERAL_RE.test(l)) hits.push(`${rel}:${i + 1}`); });
    }
  }
  assert.ok(seen > 100, `훑은 파일 ${seen} — 자가 비었다`);
  assert.deepEqual(hits, [], `제목 수를 박은 찾기: ${hits.join(' · ')}`);
});
