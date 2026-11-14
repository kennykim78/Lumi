/**
 * 사람 화면 「필터를 눌러도 검색어가 입력창에 남는다」 잠금 — Codex 점검 4번 · 웨이브 C 행 5(LQ) ④.
 *
 * 결함: 검색어를 넣고 필터를 누르면 목록 전체가 재마운트돼 입력창은 새로 만들어져 비는데 내부 state.q 는 남아
 *   — 보이는 것(빈 입력창)과 거르는 것(state.q)이 갈렸다. 처분 = 입력창 = state.q 를 모든 재그림에서 복원(mountPeopleList ctx.searchValue).
 *
 * ★잠금은 두 칸이다.
 *   ① 행동: 대역 컨테이너(innerHTML 을 쓸 때마다 빈 검색 입력창을 새로 만든다 = 실제 재마운트)에 mountPeopleList 를 두 번 부르고,
 *      두 번째(= 필터 변경의 재그림)에서도 입력창 값이 검색어인지 본다. 검색어 없음이면 값을 안 건드린다(빈 문자열 그대로).
 *   ② 배선: app.js 의 draw 가 mountPeopleList ctx 에 `searchValue: state.q` 를 정확히 1번 넘기고 필터링도 state.q 로 한다(소스 매치 수 1).
 * ⚠️★이 잠금이 안 보는 것: 실브라우저 · 한글 조합(IME) · 포커스/캐럿(onSearchInput 기존 경로는 그대로이고 이 파일은 그 경로를 안 건드린다) ·
 *   라우터 전체 행동(app.js 는 import 하면 부팅이 무거워 renderPeople 을 직접 구동하지 않았다 — ② 는 소스 검사다).
 */
import test from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import { fileURLToPath } from 'node:url';
import { dirname, join, normalize } from 'node:path';

const ROOT = normalize(join(dirname(fileURLToPath(import.meta.url)), '..'));
globalThis.document = {};   // ensureV2Styles 는 head 없는 문서를 「안 붙였다」로 돌려준다
const { initI18n } = await import('./i18nClient.js');
await initI18n('ko');
const { mountPeopleList } = await import('./screens/people-list.js');

/** 재마운트를 흉내 내는 컨테이너 — innerHTML 을 쓸 때마다 값이 빈 새 검색 입력창이 선다. */
function fakeContainer() {
  const c = {
    input: null,
    set innerHTML(html) { this.input = { value: '', listeners: {}, addEventListener(t, f) { this.listeners[t] = f; } }; this._html = html; },
    get innerHTML() { return this._html; },
    querySelector(sel) { return sel === '[data-act="search"]' ? this.input : null; },
    querySelectorAll() { return []; },
  };
  return c;
}
const ctx = (searchValue) => ({
  hasAnyPeople: true, filters: [{ value: 'all', label: 'a', active: true }], rows: [],
  emptyLabel: 'e', emptyHint: 'h', filterEmptyLabel: 'f', ...(searchValue === undefined ? {} : { searchValue }),
});

test('Q4-1 필터 변경의 재그림(두 번째 마운트)에서도 입력창 값 = 검색어', () => {
  const c = fakeContainer();
  mountPeopleList(c, ctx('민'), {});
  const first = c.input;
  mountPeopleList(c, ctx('민'), {});             // 필터를 누른 뒤의 재그림
  assert.notEqual(c.input, first, '재마운트로 입력창이 새로 서야 이 시험이 의미가 있다');
  assert.equal(c.input.value, '민');
});

test('Q4-2 검색어가 비면 입력창은 빈 채로(복원이 값을 지어내지 않는다) · searchValue 미전달도 안 터진다', () => {
  const c = fakeContainer();
  mountPeopleList(c, ctx(''), {});
  assert.equal(c.input.value, '');
  mountPeopleList(c, ctx(undefined), {});
  assert.equal(c.input.value, '');
});

test('Q4-3 배선 — app.js draw 가 searchValue: state.q 를 1번 넘기고 목록도 state.q 로 거른다', () => {
  const src = readFileSync(join(ROOT, 'web/app.js'), 'utf8');
  assert.equal((src.match(/searchValue: state\.q,/g) || []).length, 1);
  assert.equal((src.match(/const q = \(state\.q \|\| ''\)\.trim\(\)\.toLowerCase\(\);/g) || []).length, 1);
});
