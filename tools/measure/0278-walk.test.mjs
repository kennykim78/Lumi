/**
 * `0278-walk` 잠금 — ★**하네스가 조용히 무작동하지 않는가**(완주 표가 근거가 되려면 이게 먼저다).
 *
 * ★**왜** — 「0/4 멈춤」은 **하네스가 아무것도 안 눌러도 같은 수**다.
 *   ⇒ ⛔그 수를 근거로 쓰기 전에 **클릭이 실제로 간다**는 양성 대조가 있어야 한다.
 */
import test from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import { walkAll, SAMPLES, TODAY_STEPS } from './0278-walk.mjs';

test('W1 ★표본 넷이 **각각 다른 도구**이고 입력이 고정이다', () => {
  assert.equal(SAMPLES.length, 4);
  assert.deepEqual([...new Set(SAMPLES.map((s) => s.instrument))].sort(),
    ['almanac', 'crystal', 'dice', 'pendulum']);
  for (const s of SAMPLES) {
    assert.match(s.birth, /^\d{4}-\d{2}-\d{2}$/);
    assert.match(s.when, /^\d{4}-\d{2}-\d{2}$/);
  }
  assert.equal(TODAY_STEPS.length, 4, '오늘 면은 걸음 넷이다(끝 화면은 ④)');
});

test('W2 ★★양성 대조 — 표본대로 도구가 나오고 **클릭이 실제로 간다**(걸음 2 까지)', async () => {
  const rows = await walkAll();
  /* ⛔절대수로 안 박는다 — **선언한 표본 수**와 댄다(표본이 늘면 같이 는다). */
  assert.equal(rows.length, SAMPLES.length);
  for (const r of rows) {
    /* ★`reached >= 2` 는 「①→② 버튼이 눌렸고 ② 행동 버튼도 눌렸다」를 뜻한다.
       ⛔하네스가 아무것도 안 눌렀다면 여기서 0 이나 1 이 나온다 — 그게 이 대조의 값이다. */
    assert.ok(r.reached >= 2,
      `★${r.instrument}: 걸음 ${r.reached} 에서 멈췄다 — 클릭이 안 갔다(하네스 무작동 의심): ${r.stop}`);
    assert.equal(r.stop === null, r.reached === 4, '★끝까지인데 멈춘 자리가 있거나, 멈췄는데 사유가 없다');
  }
});

test('W3 ★★지금은 **4 / 4 완주**다(0280 §2 — 걸음 ③·④ 가 섰다)', async () => {
  /* ⚠️앞 판은 「0/4 · 넷 다 걸음 ③」이었다. `actionStore` 와 걸음 ③·④ 가 서면서 넷 다 끝에 닿는다.
     ★이 줄이 **완주의 정의를 지킨다** — 느슨해지면(예: 노드 존재만으로 ✅) 여기가 아니라
     하네스가 거짓말하므로, 아래 `W4` 가 **누르지 않으면 못 닿는다**를 따로 든다. */
  const rows = await walkAll();
  for (const r of rows) {
    assert.equal(r.reached, 4, `★${r.instrument} 가 걸음 ${r.reached} 에서 멈췄다: ${r.stop}`);
    assert.equal(r.stop, null);
  }
  assert.equal(rows.filter((r) => r.reached === 4).length, rows.length);
});

test('W4 ★★완주는 **누른 뒤에만** 난다 — 노드가 있다고 ✅ 가 아니다', async () => {
  /* ★★실측 사고(`0281` 보고): 걸음 ③ 이 배선되자 `.v2-step--3` 이 **숨은 채로도 존재**해서
     앞 판 하네스가 **뽑기를 안 누르고 4/4** 를 냈다(거짓 완주 · `OPEN-1 §6` 이 경고한 그 유인).
     ⇒ 이 잠금은 그 구멍을 **닫힌 채로** 둔다: 숨김 상태와 내용까지 봐야 ✅ 다. */
  const src = readFileSync(new URL('./0278-walk.mjs', import.meta.url), 'utf8');
  const shared = readFileSync(new URL('../_today-walk.mjs', import.meta.url), 'utf8');
  assert.match(src, /walkTodayCards\(driver/);
  assert.match(shared, /driver\.click\('rc41-pick', slot\)/, '실제 자리 버튼을 눌러야 한다');
  assert.match(shared, /assert\.equal\(slots\.length, 3\)/);
  assert.match(shared, /await driver\.ready\(index\)/);
  assert.match(src, /s3\.hidden/);
  assert.match(src, /s4\.hidden/);
});

/**
 * W5 — ★★`0319 §6 2` L2: ④ open 풀이(`step.signal-interp.54` 「이런 날은 위의 한 문장을 기준으로 하면 돼요.」)가
 *   가리키는 **「위의 한 문장」이 성립한다** — 걸음 ④ DOM 에서 「오늘 한 문장」 카드(`v2-step__final-card`)가
 *   반응 카드(`v2-step__reaction` · `{signal}`·`{interp}`)보다 **앞**이다(컴프 `8b` 두 카드 순서).
 * ★원자료 = 그린 뿌리의 **자식 순서**(appendChild 차례 · 캡처 아님). 표본 넷 전부 · 그중 open 이 하나 이상이어야 공허하지 않다.
 * ★공허 방지: 같은 자식 목록을 **뒤집은 사본**에 같은 판정을 걸면 **운다**(판정이 순서를 실제로 본다).
 * ⚠️안 보는 것: 진짜 브라우저의 **보이는 위치**(CSS `order`·`flex-direction` 이 뒤집어도 이 자는 모른다 —
 *   지금 두 카드에 그런 규칙 0 · 보이는 순서는 `web/v2TodayPairs.test.js` 실렌더 축) · 글자가 무엇인가(그건 L3 · `0295-amend` A18).
 */
test('W5 ★★걸음 ④ — 「오늘 한 문장」 카드가 반응 카드보다 앞이다(`0319 §6 2` L2 · open 표본 포함)', async () => {
  const { installEnv, walkToday } = await import('./0278-walk.mjs');
  installEnv();
  const has = (n, cls) => typeof n.className === 'string' && n.className.split(' ').includes(cls);
  /** 판정 — 자식 목록에서 두 카드가 **각각 하나뿐**이고 한 문장이 앞인가. 모르면(없거나 둘) 던진다. */
  const finalFirst = (kids) => {
    const fi = kids.flatMap((c, i) => (has(c, 'v2-step__final-card') ? [i] : []));
    const ri = kids.flatMap((c, i) => (has(c, 'rc41-why') && c.all(n => has(n, 'v2-step__reaction')).length === 1 ? [i] : []));
    if (fi.length !== 1 || ri.length !== 1) throw new Error(`★두 카드가 하나씩이 아니다 — 한 문장 ${fi.length} · 반응 ${ri.length}`);
    return fi[0] < ri[0];
  };
  const agrees = [];
  for (const s of SAMPLES) {
    const sink = {};
    const row = await walkToday(s, sink);
    assert.equal(row.reached, 4, `★${s.instrument}: 걸음 ④ 에 못 닿았다 — ${row.stop}`);
    const s4 = sink.root.find((n) => has(n, 'v2-step--4'));
    assert.ok(s4, `★${s.instrument}: 걸음 ④ 노드가 없다`);
    agrees.push(s4.getAttribute('data-agree'));
    assert.ok(finalFirst(s4.children), `★${s.instrument}(${s4.getAttribute('data-agree')}): 반응 카드가 「오늘 한 문장」보다 앞이다 — 「위의 한 문장」이 거짓이 된다`);
    /* 공허 방지 — 뒤집은 사본은 운다. */
    assert.equal(finalFirst([...s4.children].reverse()), false, `★${s.instrument}: 뒤집어도 초록 — 판정이 순서를 안 본다`);
  }
  assert.ok(agrees.includes('open'), `★open 표본 0 — 이 잠금이 드는 칸(④ open)을 한 번도 안 걸었다 · ${agrees.join(',')}`);
});
