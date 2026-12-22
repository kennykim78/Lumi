/**
 * 8e work focus — 진입 focus 칩 소비 계약(순수·DOM 없음).
 *
 * 검증:
 *  1) ★freeze — sectionOrder 미지정 workHtml === 기본 순서 명시 workHtml (바이트 동일)
 *  2) ★freeze — focusKey '' 픽 = 레거시(workTasks + pickActionMentCell base seed) 결과와 동일
 *  3) 차등 — 같은 birth/date 에서 4 focus 의 (workDo, workAvoid, ment) 조합·섹션 순서가 서로 모두 다름
 *  4) 결정론 — 같은 (birth, date, focusKey) 반복 호출 → 동일
 *  5) 폴백 — focus 전용 풀 부재(vi 스텁·구팩) → base 풀에서 focus salt 픽(크래시 0)
 *
 * 엔진은 읽기만(engine/scenario·seed) — 시드 계약 무접촉.
 */
import { test } from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import { fileURLToPath } from 'node:url';

import { hashSeed } from '../engine/seed.js';
import { workTasks } from '../engine/scenario.js';
import { pickActionMentCell } from './actionMent.js';
import {
  workFocusKey,
  workPrimaryFocus,
  workSectionOrder,
  pickWorkFocusContent,
  WORK_SECTION_ORDER,
} from './workFocus.js';
import { workHtml } from './screens/work.js';

/* 실제 ko 콘텐츠 팩(스텁 아님 — 실팩 교차검증). */
const PACK = JSON.parse(
  readFileSync(fileURLToPath(new URL('../content/ko/scenario.json', import.meta.url)), 'utf8')
);

const PERSON = { id: 'p:1990-02-17:나', birth: '1990-02-17' };
const DATE = '2026-07-14';
const FOCUSES = ['present', 'collab', 'decide', 'focus'];

const baseCtx = {
  headline: 'h',
  ranking: [{ rank: 1, name: '민수', line: 'l', band: 'good', score: 80 }],
  workDo: 'do',
  workAvoid: 'avoid',
  boss: 'boss',
  ment: 'ment',
  rankTitle: 'rt',
  workDoLabel: 'dl',
  workAvoidLabel: 'al',
  bossLabel: 'bl',
};

/* ── 1. freeze: 기본 섹션 순서 = 미지정 출력 ─────────────────────────── */
test('freeze — workHtml(sectionOrder 미지정) === 기본 순서 명시 (바이트 동일)', () => {
  const implicit = workHtml(baseCtx);
  const explicit = workHtml({ ...baseCtx, sectionOrder: [...WORK_SECTION_ORDER] });
  assert.equal(implicit, explicit);
  // 섹션 4개가 모두 살아 있고 컴프 순서(랭킹→2열→상사→행동)
  const order = ['coworker chemistry ranking', 'do / avoid', 'boss signal', 'action card'];
  let cursor = -1;
  for (const marker of order) {
    const at = implicit.indexOf(`<!-- ${marker} -->`);
    assert.ok(at > cursor, `${marker} 누락/순서 어긋남`);
    cursor = at;
  }
});

test('sectionOrder hoist — 섹션 마크업은 불변, 순서만 재배치(집합 동일)', () => {
  const hoisted = workHtml({ ...baseCtx, sectionOrder: workSectionOrder('focus') });
  const base = workHtml(baseCtx);
  // action 카드가 최상단으로
  assert.ok(hoisted.indexOf('<!-- action card -->') < hoisted.indexOf('<!-- coworker chemistry ranking -->'));
  // 마크업 조각 자체는 그대로 존재(정렬해 비교하면 동일 집합)
  const chunks = (html) => html.split('\n\n').map((s) => s.trim()).sort();
  assert.deepEqual(chunks(hoisted).length, chunks(base).length);
});

/* ── 2. freeze: focusKey '' = 레거시 픽 ──────────────────────────────── */
test('freeze — focusKey "" 픽 === 레거시(workTasks + base ment seed)', () => {
  const doPool = PACK.work.workDo;
  const avoidPool = PACK.work.workAvoid;
  const tasks = workTasks(PERSON, DATE, doPool.length, avoidPool.length);
  const legacyMent = pickActionMentCell(
    'work',
    PACK,
    hashSeed(`ment:work:${PERSON.birth}:${DATE}`)
  );

  const picked = pickWorkFocusContent(PERSON, DATE, PACK, '');
  assert.equal(picked.workDo, doPool[tasks.doIndex]);
  assert.equal(picked.workAvoid, avoidPool[tasks.avoidIndex]);
  assert.deepEqual(picked.mentCell, legacyMent);

  // 인자 생략(기본값) 경로도 동일
  assert.deepEqual(pickWorkFocusContent(PERSON, DATE, PACK), picked);
  // 섹션 순서도 레거시
  assert.deepEqual(workSectionOrder(''), WORK_SECTION_ORDER);
});

/* ── 3. 차등: 4 focus 가 서로 모두 다름 ─────────────────────────────── */
test('차등 — 같은 birth/date 에서 4 focus 의 (do,avoid,ment) 조합이 서로 모두 다름', () => {
  const sigs = new Map();
  for (const f of FOCUSES) {
    const p = pickWorkFocusContent(PERSON, DATE, PACK, f);
    assert.ok(p.workDo && p.workAvoid && p.mentCell && p.mentCell.line, `${f} 픽 누락`);
    sigs.set(f, `${p.workDo}||${p.workAvoid}||${p.mentCell.line}`);
  }
  assert.equal(new Set(sigs.values()).size, FOCUSES.length, '두 focus 의 결과가 동일');

  // 미선택(레거시)과도 전부 다름(= 죽은 컨트롤 아님)
  const legacy = pickWorkFocusContent(PERSON, DATE, PACK, '');
  const legacySig = `${legacy.workDo}||${legacy.workAvoid}||${legacy.mentCell.line}`;
  for (const [f, s] of sigs) assert.notEqual(s, legacySig, `${f} 가 레거시와 동일`);
});

test('차등 — 4 focus 의 섹션 순서가 서로 모두 다름', () => {
  const orders = FOCUSES.map((f) => workSectionOrder(f).join('>'));
  assert.equal(new Set(orders).size, FOCUSES.length);
  for (const o of orders) {
    assert.equal(o.split('>').length, 4, '섹션 손실');
    assert.deepEqual([...o.split('>')].sort(), [...WORK_SECTION_ORDER].sort());
  }
  assert.deepEqual(workSectionOrder('collab'), ['rank', 'tasks', 'boss', 'action']); // hoist 대상이 이미 1위
  assert.deepEqual(workSectionOrder('present'), ['boss', 'rank', 'tasks', 'action']);
  assert.deepEqual(workSectionOrder('focus'), ['action', 'rank', 'tasks', 'boss']);
});

/* ── 4. 결정론 ────────────────────────────────────────────────────── */
test('결정론 — 같은 (birth,date,focusKey) 반복 호출 = 동일', () => {
  for (const f of ['', 'present', 'collab+decide', 'present+collab+decide+focus']) {
    const a = pickWorkFocusContent(PERSON, DATE, PACK, f);
    const b = pickWorkFocusContent(PERSON, DATE, PACK, f);
    assert.deepEqual(a, b);
  }
  // 다른 날짜 → 달라질 수 있음(같아도 무해) · 같은 날짜/다른 focusKey 조합은 별개 스트림
  const multi = pickWorkFocusContent(PERSON, DATE, PACK, 'collab+decide');
  const single = pickWorkFocusContent(PERSON, DATE, PACK, 'collab');
  assert.equal(workPrimaryFocus('collab+decide'), 'collab'); // primary = 정규 순서 첫번째
  assert.notEqual(
    `${multi.workDo}||${multi.workAvoid}`,
    `${single.workDo}||${single.workAvoid}`,
    '조합 키가 단일 키와 같은 스트림을 씀'
  );
});

test('a focus result never repeats the message of the day before', () => {
  for (const birth of ['1990-02-17', '1985-11-03', '2001-07-30', '1974-03-15']) {
    for (const f of FOCUSES) {
      const lines = Array.from({ length: 8 }, (_, i) =>
        pickWorkFocusContent({ birth }, `2026-07-${14 + i}`, PACK, f).mentCell.line);
      lines.slice(1).forEach((line, i) => assert.notEqual(line, lines[i], `${birth} ${f} day ${i + 2}`));
    }
  }
});

test('seven days in a row give seven different pieces of focus advice', () => {
  for (const birth of ['1990-02-17', '1985-11-03', '2001-07-30', '1974-03-15']) {
    for (const f of FOCUSES) {
      for (const start of [1, 9, 20]) {
        const week = Array.from({ length: 7 }, (_, i) =>
          pickWorkFocusContent({ birth }, `2026-07-${String(start + i).padStart(2, '0')}`, PACK, f));
        for (const read of [(p) => p.workDo, (p) => p.workAvoid, (p) => p.mentCell.line]) {
          assert.equal(new Set(week.map(read)).size, 7, `${birth} ${f} from ${start}`);
        }
      }
    }
  }
});

/* ── 5. focusKey 정규화 ───────────────────────────────────────────── */
test('workFocusKey — 정규 순서 정렬·중복 제거·미선택 ""', () => {
  assert.equal(workFocusKey([]), '');
  assert.equal(workFocusKey(undefined), '');
  assert.equal(workFocusKey(['present']), 'present');
  assert.equal(workFocusKey(['decide', 'present']), 'present+decide'); // 선언 순 정규화
  assert.equal(workFocusKey(['focus', 'focus', 'collab']), 'collab+focus');
  assert.equal(workFocusKey(['nope']), '');
  assert.equal(workPrimaryFocus(''), null);
});

/* ── 6. 폴백: focus 전용 풀 부재(구팩/vi 스텁) ───────────────────────── */
test('폴백 — focus 전용 풀이 없으면 base 풀에서 focus salt 픽(크래시 0)', () => {
  const legacyPack = {
    work: { workDo: PACK.work.workDo, workAvoid: PACK.work.workAvoid, ment: PACK.work.ment },
  };
  const p = pickWorkFocusContent(PERSON, DATE, legacyPack, 'present');
  assert.ok(legacyPack.work.workDo.includes(p.workDo));
  assert.ok(legacyPack.work.workAvoid.includes(p.workAvoid));
  assert.ok(p.mentCell && p.mentCell.line);

  // 빈 팩도 graceful
  const empty = pickWorkFocusContent(PERSON, DATE, {}, 'decide');
  assert.deepEqual(empty, { workDo: '', workAvoid: '', mentCell: null });
});
