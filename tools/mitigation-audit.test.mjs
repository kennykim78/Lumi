/**
 * 완화 제거 측정 — **거울상 뮤테이션**의 잠금(2026-08-18 · 지시 0036 조건 1).
 * ★주입은 없던 것을 넣어 검사가 보는지 보고, 이건 **있던 완화를 빼서** 그 완화가 아직 일하는지 본다.
 */
import { test } from 'node:test';
import assert from 'node:assert/strict';
import { existsSync } from 'node:fs';
import { fileURLToPath } from 'node:url';
import { dirname, join, normalize } from 'node:path';
import { mitigationAudit, RULE_CAP } from './mitigation-audit.mjs';
import { SNAPSHOT } from './request-probe.mjs';

const ROOT = normalize(join(dirname(fileURLToPath(import.meta.url)), '..'));
const MISSING = !existsSync(join(ROOT, SNAPSHOT)) && '컴프 스냅샷 부재 — 검사 불가';

test('M1 규칙 전건이 상한 안이고, 각 규칙이 단위를 들고 있다', { skip: MISSING }, () => {
  const a = mitigationAudit();
  assert.ok(a.total <= RULE_CAP, `규칙 ${a.total} > 상한 ${RULE_CAP} — 넘으면 등재만 해야 한다`);
  assert.equal(a.overflow, 0);
  for (const r of a.results) {
    assert.ok(r.id && r.where && r.why && r.since, `${r.id}: 선언이 비었다`);
    // ★단위가 없으면 두 수를 뺄 수 없다 — 같은 자로 쟀다는 증거가 단위다.
    assert.ok(r.unit, `${r.id}: unit 이 없다`);
    assert.equal(typeof r.current, 'number');
    assert.equal(typeof r.stripped, 'number');
  }
});

test('M2 ★일하는 규칙과 만료 후보가 갈린다 — 합 항등', { skip: MISSING }, () => {
  const a = mitigationAudit();
  assert.equal(a.differs.length + a.expiryCandidates.length + a.unmeasurable.length, a.results.length);
  // 하나도 안 갈리면 이 도구는 아무것도 안 본 것이다.
  assert.ok(a.differs.length >= 1, '벗겨도 전부 그대로면 계측기가 죽은 것이다');
});

test('M3 원래 결함 — `exclude` 가 만료 후보로 잡힌다(0035 가 손으로 찾은 것)', { skip: MISSING }, () => {
  const a = mitigationAudit();
  const ex = a.results.find((r) => r.id === 'probe/exclude');
  assert.ok(ex, 'exclude 규칙이 목록에 없다');
  assert.equal(ex.expiryCandidate, true, '앵커 구간이 정본이 된 뒤 exclude 는 현행 등재에서 안 듣는다');
  // ⓒ — 「그래도 규칙 자체가 죽은 건 아니다」가 note 에 남아 있어야 한다.
  assert.match(ex.note, /앵커를 지우면 다시 듣는다/);
});

test('M4 미측정은 미측정이라고 적는다 — 0 으로 뭉개지 않는다', { skip: MISSING }, () => {
  const a = mitigationAudit();
  for (const r of a.unmeasurable) {
    assert.equal(r.differs, false);
    assert.equal(r.expiryCandidate, false, '미측정을 만료 후보로 세면 안 지운 규칙을 지우게 된다');
    assert.match(r.note, /못 벗긴다|미측정/);
  }
});
