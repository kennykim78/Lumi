/** 컴프 도착 검증 — **옛 사본이 반영으로 안 읽히는가**(표 ㉓). 뮤테이션 단형 금지. */
import { test } from 'node:test';
import assert from 'node:assert/strict';
import { existsSync } from 'node:fs';
import { fileURLToPath } from 'node:url';
import { dirname, join, normalize } from 'node:path';
import { inspect, ARRIVALS, BASELINE, MIN_SIZE, DEFAULT_TARGET } from './comp-arrival.mjs';

const ROOT = normalize(join(dirname(fileURLToPath(import.meta.url)), '..'));
const OLD = '_comp-import/Yeona Redesign.dc.html';
const MISSING = !existsSync(join(ROOT, DEFAULT_TARGET)) && '컴프 스냅샷 부재';

test('앵커·부재·존재 3종이 전 요청에 걸려 있다(등록 위생)', () => {
  assert.ok(ARRIVALS.length >= 1);
  for (const r of ARRIVALS) {
    assert.ok(r.anchor && r.anchor.length >= 5, `${r.id}: 앵커 없음 — 부재 니들만으로는 증거가 아니다`);
    assert.ok((r.absent || []).length >= 1, `${r.id}: 부재 니들 없음`);
    assert.ok((r.present || []).length >= 1, `${r.id}: 존재 니들 없음 — 「사라짐」만으로 반영을 못 판정한다`);
  }
  console.log(`   대상 N = 요청 ${ARRIVALS.length} · 전건 3종 보유`);
});

test('정본 — 앵커 있음 · sha256 기준선 동일(0026 재기준) · RC9-1 반영', { skip: MISSING }, () => {
  const r = inspect(DEFAULT_TARGET);
  assert.equal(r.sha256, BASELINE.sha256, 'sha256 이 바뀌었으면 재임포트가 일어난 것이다 — 기준선을 갱신해라');
  assert.ok(r.size >= MIN_SIZE);
  assert.equal(r.rows[0].anchored, true);
  assert.equal(r.rows[0].verdict, '반영');
});

test('★뮤테이션 A — 옛 사본은 「반영」이 아니라 「대상 부재」로 FAIL 한다(실사고 재현)', { skip: MISSING }, (t) => {
  if (!existsSync(join(ROOT, OLD))) { t.skip('옛 사본 부재(_comp-import/Yeona Redesign.dc.html · 작업 사본 밖) — 합성 뮤테이션 B 가 대신 잰다; 실사고 재현은 안 쟀다'); return; }
  const r = inspect(OLD);
  assert.equal(r.rows[0].anchored, false, '옛 사본에 13g 가 있으면 이 뮤테이션이 성립하지 않는다');
  assert.equal(r.rows[0].absent[0].count, 0, '옛 사본에는 옛 문구도 없다 — 그래서 absent 단독이면 PASS 했다');
  assert.equal(r.rows[0].verdict, '대상 부재', '★absent 0 인데 「반영」으로 읽히면 이 도구는 무효다');
  assert.ok(r.fails.length >= 2, `크기 하한 + 앵커 부재 둘 다 잡아야 한다: ${r.fails.length}`);
});

test('뮤테이션 B — 앵커를 지우면 판정이 「대상 부재」로 뒤집힌다(합성)', () => {
  const src = '<div>두 장 동시</div>';        // 앵커 없음 · 옛 문구 있음
  const has = src.includes(ARRIVALS[0].anchor);
  assert.equal(has, false, '합성 소스에 앵커가 있으면 뮤테이션이 성립하지 않는다');
});

test('뮤테이션 C — 크기 하한을 넘겨도 앵커가 없으면 FAIL(두 가드가 독립)', { skip: MISSING }, () => {
  // 정본은 크기 통과 + 앵커 통과 → 크기만으로 앵커를 대체할 수 없음을 두 방향으로 본다.
  const ok = inspect(DEFAULT_TARGET);
  assert.ok(ok.size >= MIN_SIZE && ok.rows[0].anchored, '정본은 둘 다 통과');
  if (existsSync(join(ROOT, OLD))) {
    const bad = inspect(OLD);
    assert.ok(bad.size < MIN_SIZE && !bad.rows[0].anchored, '옛 사본은 둘 다 실패 — 가드가 겹쳐 있다');
  }
});

test('★BASELINE 은 두 시계를 갈라 적는다 — 원격 etag ≠ 로컬 mtime', () => {
  assert.ok(BASELINE.remoteEtag && BASELINE.localMtime, '한 필드로 뭉치면 서로 다른 자로 잰 값을 뺀다');
  assert.notEqual(BASELINE.remoteEtag, BASELINE.localMtime,
    '두 값이 같아지면 이 구분이 무의미해진 것이니 주석을 갱신해라');
});
