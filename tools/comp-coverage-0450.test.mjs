/** 0449 §5-5 · 0450 4: 세 행 판정/근거 경로를 따로 잠근다. 이력 실행 0. */
import test from 'node:test';
import assert from 'node:assert/strict';
import { existsSync } from 'node:fs';
import { ART_STATUS } from './comp-coverage-matrix.mjs';

test('0450 M1 13j and 14h landed with b2b22e5 implementation and rc39B4 evidence', () => {
  const paths = ['web/screens/join-form.js', 'web/screens/join-waiting.js', 'web/screens/room-waiting.js', 'web/ui/partyRoster.js'];
  for (const art of ['13j', '14h']) {
    const row = ART_STATUS.find(row => row.art === art);
    // 옛 판의 착지는 선언 입력값 구현됨 → 출력 구현됨(선언)이다.
    assert.equal(row.status, '구현됨', art);
    assert.ok(paths.includes(row.impl), `${art} impl`);
    for (const path of paths) {
      assert.ok(existsSync(new URL('../' + path, import.meta.url)), path);
      assert.ok(row.impl === path || row.note.includes(path), `${art} ${path}`);
    }
    assert.ok(row.note.includes('b2b22e5'), art);
    assert.ok(row.note.includes('web/rc39B4.test.js'), art);
  }
});

test('0450 M2 13k is superseded by K-036 taste-source removal', () => {
  const row = ART_STATUS.find(row => row.art === '13k');
  assert.equal(row.status, 'superseded');
  assert.equal(row.note, 'K-036 ①(생일 하나로만 · 총괄 11/27) — 취향 소스 폐기');
});
