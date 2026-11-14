/**
 * v2 오늘 면 팩 로드 실패 — 복구 행동 잠금. Codex 점검 5번 · 웨이브 C 행 5(LQ) ⑤ · design.md §10 전역 금지 2(에러는 반드시 복구 행동과 함께).
 *
 * 결함: 팩을 못 실으면 「지금은 불러올 수 없어요」만 뜨고 막다른 길이었고, 실패한 Promise 가 캐시돼 새로고침 전엔 복구도 불가능했다.
 * 처분: ① loadV2Pack 은 성공만 캐시(실패 null 은 캐시에서 지운다) ② 오늘 면이 인라인 재시도 버튼 1개(common.retry · 기존 btn btn--ghost tap)를 세우고
 *       누르면 새로 fetch 해 걸음 ① 이 선다.
 *
 * ⚠️★이 잠금이 안 보는 것: 실브라우저(버튼 모양·터치 48px·포커스) · 실제 네트워크 · 재시도 뒤 걸음 ②~④ 흐름(걸음 ① 이 서는 것만 본다).
 *   DOM 은 최소 대역(v2Revisit.test.js 와 같은 꼴)이다.
 */
import test from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync, existsSync } from 'node:fs';
import { fileURLToPath } from 'node:url';

class El {
  constructor(tag) { this.tag = tag; this.children = []; this.attrs = {}; this._text = ''; this._l = {}; this.className = ''; this.hidden = false; this.type = ''; }
  set textContent(v) { this._text = v == null ? '' : String(v); this.children = []; }
  get textContent() { return this._text; }
  setAttribute(k, v) { this.attrs[k] = String(v); }
  getAttribute(k) { return Object.prototype.hasOwnProperty.call(this.attrs, k) ? this.attrs[k] : null; }
  addEventListener(t, f) { (this._l[t] ||= []).push(f); }
  appendChild(n) { this.children.push(n); n.parent = this; return n; }
  append(...n) { for (const c of n) this.appendChild(typeof c === 'string' ? Object.assign(new El('#text'), { _text: c }) : c); }
  replaceChildren(...n) { this.children = []; this.append(...n); }
  replaceWith(n) { const p = this.parent; if (!p) return; p.children[p.children.indexOf(this)] = n; n.parent = p; }
  click() { for (const f of this._l.click || []) f({ type: 'click' }); }
  all(pred, acc = []) { if (pred(this)) acc.push(this); for (const c of this.children) if (c.all) c.all(pred, acc); return acc; }
}
globalThis.document = { createElement: (tag) => new El(tag), createTextNode: (s) => Object.assign(new El('#text'), { _text: String(s) }) };
delete globalThis.localStorage;

let failing = true;
let fetchCount = 0;
globalThis.fetch = async (url) => {
  fetchCount += 1;
  if (failing) return { ok: false, status: 503, json: async () => null };
  const p = fileURLToPath(url);
  if (!existsSync(p)) return { ok: false, status: 404, json: async () => null };
  const text = readFileSync(p, 'utf8');
  return { ok: true, status: 200, json: async () => JSON.parse(text) };
};

const { initI18n, t } = await import('./i18nClient.js');
await initI18n('ko');
const { loadV2Pack, _resetV2Cache } = await import('./v2Pack.js');
const { renderV2TodaySteps } = await import('./screens/v2-today-steps.js');

const flush = () => new Promise((r) => setTimeout(r, 30));

test('R5-1 loadV2Pack — 첫 fetch 실패(null) 뒤 두 번째 호출은 새 fetch 를 한다 · 성공은 캐시한다', async () => {
  _resetV2Cache(); failing = true; fetchCount = 0;
  assert.equal(await loadV2Pack('step'), null);
  assert.equal(fetchCount, 1);
  failing = false;
  const ok = await loadV2Pack('step');
  assert.ok(ok && typeof ok === 'object', '두 번째 호출이 새로 가져와야 한다(실패를 캐시하면 null 이 또 나온다)');
  assert.equal(fetchCount, 2);
  await loadV2Pack('step');
  assert.equal(fetchCount, 2, '성공은 캐시한다');
});

test('R5-2 오늘 면 — 팩 실패 시 재시도 버튼 정확히 1개 · 누르면 새 fetch 로 걸음 ① 이 선다', async () => {
  _resetV2Cache(); failing = true; fetchCount = 0;
  const root = renderV2TodaySteps({ birth: '1990-05-17', hour: 10 }, '2026-11-14');
  await flush();
  const isRetry = (n) => n.tag === 'button' && n.getAttribute('data-act') === 'v2-pack-retry';
  const btns = root.all(isRetry);
  assert.equal(btns.length, 1);
  assert.equal(btns[0].textContent, t('common.retry'));
  assert.equal(root.all((n) => n.getAttribute && n.getAttribute('data-step') === '1').length, 0);
  const before = fetchCount;
  failing = false;
  btns[0].click();
  await flush();
  assert.ok(fetchCount > before, '재시도가 새 fetch 를 해야 한다');
  assert.equal(root.all(isRetry).length, 0, '성공 뒤 재시도 버튼은 사라진다');
  assert.equal(root.all((n) => n.getAttribute && n.getAttribute('data-step') === '1').length, 1);
});
