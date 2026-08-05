/**
 * 리추얼 린트 **뮤테이션 대조** — 고치기 전에 잡는지 보이고, 정상 입력에 0을 보인다.
 * 커버리지는 **절대수**로 찍는다(비율·"통과"만 찍으면 예외 없이 결과가 나온 상태와 구별이 안 된다).
 *
 *   node --test .claude/skills/lumi-qa/ritual-lint.selftest.mjs
 */
import test from 'node:test';
import assert from 'node:assert/strict';
import { checkRareRate, scanStrings, checkFalseCause, summarize, SIM_BIRTHS, SIM_DAYS } from './ritual-lint.mjs';
import { join } from 'node:path';

test('R1 발동률 — 항상 발동하는 슬롯을 잡는다(뮤테이션)', () => {
  const r = checkRareRate([{ id: 'always', why: '테스트', max: 0.05, fire: () => true }]);
  assert.equal(r.slots, 1);
  assert.equal(r.rows[0].hit, SIM_BIRTHS.length * SIM_DAYS, '전 격자 발동');
  assert.equal(r.fails.length, 1, '상한 초과를 잡아야 한다');
});

test('R1 발동률 — 드문 슬롯은 통과(정상 입력 0)', () => {
  // 90일 중 첫날만 = 1/450 ≈ 0.22%
  const r = checkRareRate([{ id: 'rare', why: '테스트', max: 0.05, fire: (c) => c.date === '2026-01-01' }]);
  assert.equal(r.rows[0].hit, SIM_BIRTHS.length, '생일 5개 × 첫날 1 = 5');
  assert.equal(r.fails.length, 0);
});

test('R1 발동률 — **재현성**: 같은 입력 3회 동일(난수 0 · 고정 격자)', () => {
  const slot = [{ id: 'r', why: 't', max: 0.05, fire: (c) => c.date.endsWith('-01') }];
  const a = JSON.stringify(checkRareRate(slot));
  assert.equal(a, JSON.stringify(checkRareRate(slot)));
  assert.equal(a, JSON.stringify(checkRareRate(slot)), '3회 원자료 동일');
});

test('R1 — 슬롯 0이면 "위반 0"이 아니라 "슬롯 0"으로 드러난다', () => {
  const r = checkRareRate([]);
  assert.equal(r.slots, 0);
  const { detail } = summarize({ rare: r, pct: { files: 0, scanned: 0, except: 0, fails: [] }, cause: { available: false, slots: 0, fails: [] } });
  assert.match(detail, /발동률 0 슬롯/, '슬롯 수가 출력에 남아야 한다');
});

test('R2 % 금지 — 수치·참칭 어휘를 잡는다(뮤테이션)', () => {
  const bad = [
    ['a.b', '오늘의 적중률은 높아요'],
    ['c.d', '85% 일치하는 사이'],
    ['e.f', '정확도가 뛰어난 분석'],
    ['g.h', '일치율을 확인하세요'],
  ];
  const r = scanStrings(bad);
  assert.equal(r.scanned, 4);
  assert.equal(r.fails.length, 4, `4건 전부 잡아야 한다 — 실제 ${r.fails.length}`);
});

test('R2 % 금지 — 정상 문구는 0 · 예외 슬롯은 통과', () => {
  const ok = [
    ['x.y', '오늘은 서로 여유를 주는 게 좋아요'],
    ['signal.bars.aria', '5개 중 3개가 잘 맞아요 · 60% 채움'],   // 예외(시각 정보 대체 텍스트)
  ];
  const r = scanStrings(ok);
  assert.equal(r.scanned, 2);
  assert.equal(r.fails.length, 0);
});

test('R3 거짓 인과 — 엔진 부재는 **검사 불가**이지 0 위반이 아니다', () => {
  const r = checkFalseCause(join(process.cwd(), '__no_such_root__'));
  assert.equal(r.available, false);
  assert.equal(r.fails.length, 0);
  const { detail } = summarize({ rare: { slots: 0, rows: [], fails: [] }, pct: { files: 0, scanned: 0, except: 0, fails: [] }, cause: r });
  assert.match(detail, /검사 불가/, '"검사 불가"가 출력에 남아야 한다');
});
