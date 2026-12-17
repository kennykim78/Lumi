/**
 * `tools/copy-reach.mjs` 잠금 (지시 `0160` 조건 1).
 *
 * ★**잠그는 것은 「자가 못 보게 되는 세 자리」다.** 이 회차에 셋 다 실제로 났고,
 *   셋 다 **「0」으로 조용히 통과**했다(규율 ㉞). 그래서 값이 아니라 **창**을 잠근다.
 */
import test from 'node:test';
import assert from 'node:assert/strict';
import { readdirSync, readFileSync } from 'node:fs';
import { join, dirname } from 'node:path';
import { fileURLToPath } from 'node:url';
import { blockRefRegex, collectCells, packLoaders, cellSeen, CELL_MIN } from './copy-reach.mjs';

const ROOT = join(dirname(fileURLToPath(import.meta.url)), '..');

test('R1 ★점 표기 블록 참조를 잡는다 — `pack.animals` (첫 판이 놓친 자리)', () => {
  const re = blockRefRegex('animals');
  assert.ok(re.test('const pool = pack.animals[idx];'), '★점 앞 lookbehind 가 다시 들어갔다 — zodiac 96셀이 통째로 빠진다');
  assert.ok(re.test("data['animals']"), '따옴표 표기를 놓친다');
  assert.ok(!re.test('const xanimals = 1;'), '앞 경계가 없다(따옴표형)');
  assert.ok(!re.test('pack.animalsExtra'), '뒤 경계가 없다');
});

test('R2 ★로더 이름 → 도메인 매핑이 실제 contentClient 에서 뽑힌다', () => {
  const src = readFileSync(join(ROOT, 'web', 'contentClient.js'), 'utf8');
  const m = packLoaders(src);
  assert.ok(m.size >= 10, `로더 ${m.size}종 — 파싱이 깨지면 전 팩이 「팩미로드」가 된다`);
  const domains = new Set([...m.values()].flatMap((s) => [...s]));
  for (const d of ['report', 'fortune', 'chemistry', 'scenario', 'discovery'])
    assert.ok(domains.has(d), `도메인 ${d} 를 못 찾았다`);
});

test('R3 ★★분모의 한글 필터가 버리는 것은 **기계 id · 개발 주석 · 슬롯 틀 셋뿐**이어야 한다', () => {
  // 감독 실측 4,363(12자 이상) 과 이 자의 3,801(+한글) 차이의 정체.
  // 여기 한국어 문장이 하나라도 섞이면 **분모를 잘못 좁힌 것**이므로 빨개져야 한다.
  const leaves = (n, p, a) => {
    if (Array.isArray(n)) return n.forEach((v, i) => leaves(v, `${p}[${i}]`, a));
    if (n && typeof n === 'object') return Object.entries(n).forEach(([k, v]) => leaves(v, p ? `${p}.${k}` : k, a));
    a.push([p, n]);
  };
  const files = [...readdirSync(join(ROOT, 'content', 'ko')).filter((f) => /\.json$/.test(f)).map((f) => join(ROOT, 'content', 'ko', f)),
    join(ROOT, 'i18n', 'ko.json')];
  // 허용 세 부류 — **이름을 붙여 센다**(목록에 없는 걸 눈감으면 비교가 아니다).
  //   ① 기계 id   ② 개발 주석(`_comment`)   ③ 슬롯만 든 틀(`{link} · {pair}` · `yeona {version}`)
  const kinds = { id: 0, comment: 0, slot: 0 };
  const bad = [];
  for (const f of files) {
    const acc = []; leaves(JSON.parse(readFileSync(f, 'utf8')), '', acc);
    for (const [k, v] of acc) {
      if (typeof v !== 'string' || v.length < CELL_MIN || /[가-힣]/.test(v)) continue;
      if (/^[\w:.\-/]+$/.test(v)) { kinds.id++; continue; }
      if (/(^|\.)_comment/.test(k)) { kinds.comment++; continue; }
      const rest = v.replace(/\{[^}]*\}/g, '');
      if (/\{/.test(v) && rest.replace(/[^A-Za-z]/g, '').length <= 12) { kinds.slot++; continue; }
      bad.push(`${f.split(/[\\/]/).pop()}:${k} = ${v.slice(0, 40)}`);
    }
  }
  assert.deepEqual(bad, [], '한글 없는 12자 이상 셀에 **문장**이 섞였다 — 분모를 잘못 좁혔다');
  assert.ok(kinds.id > 500, `기계 id ${kinds.id} — 분류가 무너졌다`);
  /* ★0429 행 6(R4-B2) — 슬롯틀 셋 → **둘**. 셋째였던 `board.aggregate.ratio`(`{n} / {total}`)가 집계 카드에서 지워졌다
   *   (이유: 새 집계 카드 DOM 은 제목 1 + 부연 1 이라 분모 줄이 없다 · 22b·22c 에 그 줄이 없다).
   *   「이상」으로 느슨하게 두지 않고 **이름 붙은 목록**을 정의대로(위 분류 규칙으로 다시 센 값) 잠근다 —
   *   남은 둘은 `share.sheet.linkWith`(`{link} · {pair}`) · `settings.version`(`yeona {version}`). */
  assert.ok(kinds.comment >= 2, `주석 ${kinds.comment} — 예외를 세지 못했다`);
  // 0505 adds result.group.personZodiac ("{zodiac} {name}"), a legitimate slot-only template.
  assert.equal(kinds.slot, 3, `슬롯틀 ${kinds.slot} — share.sheet.linkWith · settings.version · result.group.personZodiac이어야 한다`);
});

test('R4 ★분모가 0 이 되지 않는다(자가 조용히 비는 것을 막는다)', () => {
  const cells = collectCells('ko');
  assert.ok(cells.length > 3000, `분모 ${cells.length} — 수집기가 비었다`);
  assert.ok(cells.some((c) => c.file === 'i18n/ko.json'), 'i18n 이 분모에서 빠졌다');
  assert.ok(cells.some((c) => c.pack === 'report'), 'content 팩이 분모에서 빠졌다');
});

test('R5 ★슬롯이 든 셀은 조각으로 갈라 본다(조립 문자열 대응)', () => {
  assert.ok(cellSeen('{name}님의 오늘은 잔잔합니다', '오늘 화면 · 지훈님의 오늘은 잔잔합니다 · 끝'));
  assert.ok(!cellSeen('{name}님의 오늘은 잔잔합니다', '전혀 다른 화면 문자열'));
  // 조각이 전부 6자 미만이면 통짜 비교로 떨어진다(창의 한계 — 적어 두고 잠근다).
  assert.ok(!cellSeen('{a}는 {b}다', '가는 나다'));
});
