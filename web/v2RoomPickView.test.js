/**
 * 두 사람 방 「카드 같이 열기」 걸음 ② 입구 — 늦은 phase 도착 잠금(12-M · D-A1 · 0429 qa-A).
 *
 * 관측 대상: mountRevealStep(v2-room-reveal-view.js) 의 enter() 가 걸음 ② 진입 순간 phase 가 notYet 이어도
 *   뒤에 도착한 응답(waiting · both)을 받아 공개 문(뒷면 · 상태 줄 · 혼자 열기 / 숫자)을 세우는가 · 이미 열렸거나 지나간 걸음엔 안 세우는가.
 *   진짜 공개 문(createRevealGate) 위에서 pick 응답을 손으로 늦게 풀어 잰다(고정 대기 0 · 타이머 대역).
 * ⛔안 본다: 진짜 브라우저 배치(BR5 · v2RoomPickBrowser.test.js 가 든다) · 글자 시각 배치.
 * ⚠️DOM 이 없다 — 이 파일의 가짜 노드는 뷰가 쓰는 손(createElement · after · insertBefore · appendChild · remove · hidden · querySelector)만 흉내 낸다.
 */
import test from 'node:test';
import assert from 'node:assert/strict';
import { createRevealGate, resetRevealMemory } from './screens/v2-room-reveal.js';
import { mountRevealStep } from './screens/v2-room-reveal-view.js';

class N {
  constructor(tag, cls = '') { this.tag = tag; this.className = cls; this.hidden = false; this.parent = null; this.kids = []; this.textContent = ''; this.listeners = {}; this.classList = { add: (c) => { this.className += ` ${c}`; } }; }
  setAttribute(k, v) { if (k === 'data-role') this.role = v; }
  addEventListener(ev, fn) { this.listeners[ev] = fn; }
  click() { if (this.listeners.click) this.listeners.click(); }
  appendChild(n) { n.remove(); n.parent = this; this.kids.push(n); return n; }
  insertBefore(n, ref) { n.remove(); n.parent = this; const i = ref ? this.kids.indexOf(ref) : -1; if (i < 0) this.kids.push(n); else this.kids.splice(i, 0, n); return n; }
  after(n) { this.parent.insertBefore(n, this.parent.kids[this.parent.kids.indexOf(this) + 1] || null); }
  remove() { if (this.parent) { this.parent.kids = this.parent.kids.filter((k) => k !== this); this.parent = null; } }
}
globalThis.document = { createElement: (tag) => new N(tag) };

function setup({ failPick = false } = {}) {
  resetRevealMemory();
  const step = new N('div', 'v2-step');
  const side = new N('div', 'v2-step__pair-side');
  const frame = new N('div', 'v2-step__pair-frame');
  side.appendChild(frame); step.appendChild(side); side.querySelector = () => frame;
  const card = new N('div', 'v2-couple__card'); const next = new N('button', 'v2-step__next');
  step.appendChild(card); step.appendChild(next);
  step.querySelector = (sel) => (sel.includes('pair-side') ? side : sel.includes('pair-frame') ? frame : sel.includes('v2-couple__card') ? card : sel.includes('v2-step__next') ? next : null);
  let release = null;
  const server = { h: false, g: false };
  const members = () => [{ id: 'h', picked: server.h }, { id: 'g', picked: server.g }];
  const gate = createRevealGate({
    roomId: 'r1', meId: 'h', enabled: true,
    room: { kind: 'pair', hostId: 'h', members: [{ id: 'h', picked: false }, { id: 'g', picked: false }] },
    pick: () => new Promise((res) => { release = () => { server.h = true; res(failPick ? { error: 'unknown_action' } : { roomId: 'r1', members: members() }); }; }),   // 응답이 늦다 — 손으로 푼다
    fetchRoom: async () => ({ id: 'r1', kind: 'pair', members: members() }),
    poll: () => ({ stop() {} }),
    timer: { set: () => 1, clear() {} },
  });
  const vis = (n) => !n.hidden && n.parent !== null;
  const walk = (n) => n.kids.flatMap((k) => [k, ...walk(k)]);
  const roles = () => walk(step).filter((k) => k.role).map((k) => k.role);
  return { step, frame, card, next, gate, server, release: async () => { await new Promise((r) => setImmediate(r)); release(); }, vis, roles };
}

test('BV1 D-A1 — 걸음 ② 진입 때 notYet(pick 응답 늦음) → 뒤에 waiting 이 오면 공개 문(뒷면 · 상태 줄 · 혼자 열기)이 선다', async () => {
  const s = setup();
  const m = mountRevealStep(s.step, s.gate, { themName: 'X' });
  const p = s.gate.markPicked();                    // 응답 대기 중
  m.enter();
  assert.equal(s.gate.phase(), 'notYet');
  assert.deepEqual(s.roles(), [], '진입 때는 지금 화면 그대로(24a)');
  await s.release(); await p;
  assert.equal(s.gate.phase(), 'waiting');
  assert.deepEqual(s.roles().sort(), ['cardBack', 'revealSolo', 'revealStatus'], '늦게 온 waiting 에 공개 문이 안 섰다');
  assert.ok(s.frame.hidden && s.card.hidden && s.next.hidden, '공개 전 앞면 · 해석 · 다음이 보인다');
});

test('BV2 D-A1 — notYet 으로 들어서고 뒤에 both 가 오면 숫자 문이 선다(혼자 열기 0)', async () => {
  const s = setup();
  s.server.g = true;
  const m = mountRevealStep(s.step, s.gate, { themName: 'X' });
  const p = s.gate.markPicked();
  m.enter();
  await s.release(); await p;
  assert.equal(s.gate.phase(), 'both');
  assert.ok(s.roles().includes('cardBack') && s.roles().includes('revealCount') && !s.roles().includes('revealSolo'));
});

test('BV3 이미 앞면 — 정상 대조는 서고 · 이미 지나간(hidden) 걸음에는 뒷면을 되돌려 세우지 않는다', async () => {
  const s = setup();
  const m = mountRevealStep(s.step, s.gate, { themName: 'X' });
  const p = s.gate.markPicked(); m.enter();
  await s.release(); await p;                       // 대조: 정상 waiting → 선다
  assert.ok(s.roles().includes('cardBack'));
  // 지나간 걸음
  const t = setup();
  const m2 = mountRevealStep(t.step, t.gate, { themName: 'X' });
  const p2 = t.gate.markPicked(); m2.enter();
  t.step.hidden = true;                       // 「다음」 으로 걸음 ③ 으로 넘어갔다
  await t.release(); await p2;
  assert.deepEqual(t.roles(), [], '지나간 걸음에 뒷면을 세웠다(앞면을 되돌렸다)');
  assert.ok(!t.frame.hidden);
});

test('BV4 notYet 으로 들어서고 응답이 오류(unknown)면 아무것도 안 세운다 · 앞면 그대로(24e)', async () => {
  const s = setup({ failPick: true });
  const m = mountRevealStep(s.step, s.gate, { themName: 'X' });
  const p = s.gate.markPicked(); m.enter();
  await s.release(); await p;
  assert.equal(s.gate.phase(), 'unknown');
  assert.deepEqual(s.roles(), []);
  assert.ok(!s.frame.hidden && !s.card.hidden && !s.next.hidden);
});
