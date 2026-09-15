/**
 * `0250` 의 잠금 — ★**첫 통 슬롯의 출처 필드에 밴드가 서는지**를 값으로 든다(⛔배선 0).
 *
 * ⚠️보는 것: 출처 목록이 **09장 §2 글자와 같은가**(장이 바뀌면 운다) · `{attract}` 출처에 **밴드가 없다**(생기면 운다 — 막힌 것이 풀린 신호) ·
 *    `{tension}`·`{score}` 에는 **선다** · `pairScore` 에 **밴드가 없다** · B 시주 없음에서 `bToA` 가 **대부분 선다**.
 *    안 보는 것: 밴드가 옳은가 · 어느 v1 자리에 앉힐까(⛔제품 결정 · 에스컬레이션 `0251`).
 */
import { test } from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import { SOURCES, measure } from './0250-first-bucket-bands.mjs';

const M = measure(300);

test('F1 ★출처 목록이 09장 §2 글자와 같다(장이 바뀌면 운다)', () => {
  const md = readFileSync('.Lumi_doc/spec-v2/09-domain-experience-projection.md', 'utf8');
  const row = md.split('\n').find((l) => l.startsWith('| `{attract}`'));
  assert.ok(row, '★09장 §2 에서 `{attract}` 행을 못 찾았다');
  assert.ok(row.includes('`relation.natal.aToB`') && row.includes('`relation.directional.aToB`'), '★궁합 행의 출처 글자가 바뀌었다 — SOURCES 를 다시 읽어라');
  const score = md.split('\n').find((l) => l.startsWith('| `{score}`'));
  assert.ok(score && score.includes('`today.favor.value`'), '★`{score}` 행의 출처 글자가 바뀌었다');
  assert.equal(SOURCES['{attract}'].chapter, 'relation.natal.aToB');
});

test('F2 ★★`{attract}` 출처에는 밴드가 **없다** · `{tension}`·`{score}` 에는 **선다**(바뀌면 막힌 것을 다시 읽어라)', () => {
  assert.equal(M.slots['{attract}'].band, 0, '★★`relation.natal.aToB` 에 밴드가 생겼다 — 에스컬레이션 0251 의 막힌 것 ①이 풀렸다(다시 읽어라)');
  assert.ok(M.slots['{attract}'].shapes['count,detail,total'] > 0, '★`natal.aToB` 모양이 바뀌었다');
  assert.ok(M.slots['{tension}'].band > M.pairs * 0.9, `★\`{tension}\` 밴드가 ${M.slots['{tension}'].band} 판뿐이다`);
  assert.ok(M.slots['{score}'].band > M.pairs * 0.9, `★\`{score}\` 밴드가 ${M.slots['{score}'].band} 판뿐이다`);
  assert.equal(M.pairScore.band, 0, '★`pairScore` 에 밴드가 생겼다 — `b-daily-people` 조건이 설 수 있다(다시 읽어라)');
});

test('F3 ★07장 §4 — B 에 시주가 없어도 `bToA` 는 **대부분 선다**', () => {
  assert.ok(M.btoa.bNoHour > 0, '★B 시주 없음 판이 0 — 이 물음이 공허하다');
  assert.ok(M.btoa.bNoHourBand > M.btoa.bNoHourNull, '★B 시주 없음에서 `bToA` 가 대부분 null 이다 — 07장 §4 의 그 줄이 엔진과 맞는다(다시 읽어라)');
  assert.equal(M.btoa.bNoHour + M.btoa.bHour, M.pairs);
});
