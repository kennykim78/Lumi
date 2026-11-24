// #18 — 내보내기: 「저장소를 못 읽음」과 「읽었더니 비어 있음」을 구분한다(0443 UX 검수 B).
// 못 읽었는데 빈 파일을 내려주고 성공(true) 처리하면 화면이 「내려받았어요」라고 거짓말한다.
// ★한계: Blob 내용·실제 다운로드는 보지 않는다(a.click 호출 여부와 반환값만).
import { test } from 'node:test';
import assert from 'node:assert/strict';
import { exportLocalData } from './dataExport.js';

function install({ storage }) {
  const clicks = [];
  globalThis.document = {
    body: { appendChild() {} },
    createElement() { return { click() { clicks.push(1); }, remove() {} }; },
  };
  if (storage === undefined) delete globalThis.localStorage;
  else globalThis.localStorage = storage;
  return clicks;
}
function makeStore(entries, { throwOn } = {}) {
  const m = new Map(entries);
  return {
    get length() { if (throwOn === 'length') throw new Error('x'); return m.size; },
    key(i) { if (throwOn === 'key') throw new Error('x'); return [...m.keys()][i] ?? null; },
    getItem(k) { return m.has(k) ? m.get(k) : null; },
    setItem(k, v) { if (throwOn === 'setItem') throw new Error('blocked'); m.set(k, v); },
    removeItem(k) { m.delete(k); },
  };
}

test('저장소 접근 차단(setItem 던짐) → 내보내기 실패(false) · 빈 파일 안 내려감', () => {
  const clicks = install({ storage: makeStore([], { throwOn: 'setItem' }) });
  assert.equal(exportLocalData(), false);
  assert.equal(clicks.length, 0);
});

test('저장소 순회 중 던짐(key) → 실패(false) · 빈 파일 안 내려감', () => {
  const clicks = install({ storage: makeStore([['lumi:a', '1']], { throwOn: 'key' }) });
  assert.equal(exportLocalData(), false);
  assert.equal(clicks.length, 0);
});

test('저장소는 읽혔고 lumi:* 가 0개 → 정상 빈 내보내기(true) — 빈 데이터는 실패가 아니다', () => {
  const clicks = install({ storage: makeStore([['other', '1']]) });
  assert.equal(exportLocalData(), true);
  assert.equal(clicks.length, 1);
});

test('정상 저장소 → true · 1회 다운로드', () => {
  const clicks = install({ storage: makeStore([['lumi:a', '1']]) });
  assert.equal(exportLocalData(), true);
  assert.equal(clicks.length, 1);
});
