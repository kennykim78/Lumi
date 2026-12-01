/**
 * `0234` 조건 2 의 자 잠금 — ★**형태 잣대는 후보만 낸다**를 기계가 들게 한다.
 *
 * ★이 자는 **문장을 구조로 읽는다**(종결어미 · 문장 나누기) ⇒ CLAUDE.md 「문자열을 구조로
 *   해석하는 코드」 부류다. 뮤테이션 대조 · 양성/음성 · **대조군**(감독이 직접 센 아홉)을 같이 든다.
 */
import test from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import {
  rows, sentences, hasPredicate, isImperative, words, coreKeys,
  supervisorQuotes, predicateRisk, verifyReadOut, READ_OUT, BUCKETS,
} from './0234-core-voice.mjs';
import { buildSeated } from './0236-pack-seat.mjs';

const LIST = rows();

test('V1 ★`core` 자리는 44 이고 전부 값이 있다(수는 온톨로지에서 끌어온다)', () => {
  assert.equal(LIST.length, coreKeys().length);
  assert.equal(new Set(LIST.map((r) => r.key)).size, LIST.length);
  for (const r of LIST) assert.ok(r.text.trim().length > 0, `${r.key} 가 비었다`);
});

test('V2 ★축 A — 서술어 종결을 **양성·음성 둘 다** 문다', () => {
  for (const s of ['잠시 멈춤이 새로운 시각을 줍니다.', '고집보다 유연함이 필요할 수 있어요.', '변화가 두려워 미루고 있진 않나요.']) {
    assert.ok(hasPredicate(s), `서술어를 놓쳤다 — ${s}`);
  }
  for (const s of ['의지의 승리.', '풍요와 돌봄.', '방향을 다시 점검할 때.', '성급함은 금물.']) {
    assert.ok(!hasPredicate(s), `명사구를 서술어로 읽었다 — ${s}`);
  }
});

test('V3 ★축 B — 권유·명령을 **양성·음성 둘 다** 문다', () => {
  for (const s of ['흔들림 없이 나아가세요.', '무엇이 나를 묶는지 보세요.', '지친 마음을 먼저 돌봐주세요.']) {
    assert.ok(isImperative(s), `권유를 놓쳤다 — ${s}`);
  }
  for (const s of ['의지가 현실을 만듭니다.', '한 사이클이 좋게 마무리됩니다.', '벗어날 힘이 생긴 자리예요.', '조금만 더.']) {
    assert.ok(!isImperative(s), `권유가 아닌 것을 물었다 — ${s}`);
  }
});

/* ★★**이 잠금의 뜻이 `0236` 에서 뒤집혔다**(메모리 `generated-artifact-ownership-handoff` 그대로).
 *   `0235` 때는 「아홉이 **팩에 있고 전부 A**」가 잣대의 **양성 대조**였다.
 *   `0236` 이 그 자리를 **다시 썼으므로** 이제 참인 것은 「아홉이 **사라졌다**」이다.
 *   ⛔지우지 않고 **뜻을 뒤집는다** — 지우면 「그 아홉이 있었다」는 사실이 없어진다
 *   (`0233` 이 `E2`·`E4`·`X4` 에 한 그대로). */
test('V4 ★★대조군 — 발주 `0234` 가 인용한 아홉은 **이제 팩에 없다**(`0236` 이 다시 썼다)', () => {
  const q = supervisorQuotes();
  assert.ok(q.length >= 9, `발주 인용을 ${q.length} 밖에 못 읽었다`);
  const alive = q.filter((s) => LIST.some((r) => r.sentences[0] === s));
  assert.deepEqual(alive, [], '★다시 쓰기로 한 자리가 아직 옛 문장이다');
  // ★그리고 **살아 있다면** 전부 A 여야 한다(잣대의 양성 대조는 아래 V5 가 합성 입력으로 든다).
  for (const s of alive) {
    assert.ok(LIST.find((r) => r.sentences[0] === s).A, `발주가 「명사구」라 한 것을 자가 서술어로 읽었다 — ${s}`);
  }
});

/* ⚠️★**첫 판은 「지금 팩의 네 칸이 다 안 비었나」로 공허함을 쟀다.**
 *   `0236` 이 A 를 **0 으로 만들자** 두 칸이 비었고 그 잠금이 빨개졌다 —
 *   ★**팩이 한 자리로 모인 것이지 잣대가 죽은 것이 아니다.**
 *   ⇒ 공허함은 **합성 입력**으로 잰다: `0236` 이 바꾼 **전·후 20 쌍**을 같은 자에 먹여
 *   **전은 전부 A · 후는 전부 ¬A** 인지 본다(⛔현재 팩 상태에 안 기댄다). */
test('V5 ★잣대가 **공허하지 않다** — `0236` 전·후 20 쌍을 갈라 내나(합성 입력)', () => {
  const { moved } = buildSeated();
  assert.equal(moved.length, 20, `바뀐 자리가 20 이 아니다 — ${moved.length}`);
  for (const m of moved) {
    assert.ok(!hasPredicate(sentences(m.from)[0]), `★옛 문장이 A 가 아니다 — ${m.key}: ${m.from}`);
    assert.ok(hasPredicate(sentences(m.to)[0]), `★새 문장이 아직 명사구다 — ${m.key}: ${m.to}`);
  }
  // ★통 셋이 44 를 **겹침 없이** 덮는다(이건 지금 팩에 대고 본다).
  const sum = BUCKETS.reduce((a, b) => a + LIST.filter((r) => r.bucket === b).length, 0);
  assert.equal(sum, LIST.length);
});

test('V9 ★★고친 뒤 **A 인 `core` 가 0** 이다(`0236` 조건 1-c 넷째 잠금)', () => {
  const stillA = LIST.filter((r) => r.A).map((r) => `${r.key}: ${r.sentences[0]}`);
  assert.deepEqual(stillA, [], '★새 문장이 또 명사구 종결이다');
});

test('V6 ★「둘째 문장」과 「마지막 문장」이 같은 자리인가 — 갈리면 **그 사실이 값이다**', () => {
  const max = Math.max(...LIST.map((r) => r.sentences.length));
  // 0451③ 확정 문구는 core 가 네 문장까지다. B 축은 지금도 마지막 문장을 본다.
  assert.ok(max <= 4,
    `★다섯 문장짜리가 생겼다(최대 ${max}) — 이 자의 B 축은 **마지막**을 본다. 발주 문면(「둘째」)과 갈리는지 다시 봐야 한다`);
  assert.deepEqual(sentences('끝은 새로운 시작. 변화를 받아들이세요.'), ['끝은 새로운 시작.', '변화를 받아들이세요.']);
  assert.equal(words('풍요와 돌봄.'), 2);
  assert.equal(words('끝은 새로운 시작.'), 3);
});

test('V7 ★읽어서 뺀 등재는 **근거가 실재해야** 한다(손 등재가 썩지 않게)', () => {
  assert.equal(verifyReadOut(LIST), READ_OUT.length);
  const cand = predicateRisk(LIST).map((r) => r.key);
  for (const r of READ_OUT) assert.ok(cand.includes(r.key), `${r.key} 가 후보가 아니다`);
});

test('V8 ⛔이 자는 **팩을 안 고친다** — 쓰는 곳이 `_workspace` 뿐이다', () => {
  const src = readFileSync(new URL('./0234-core-voice.mjs', import.meta.url), 'utf8');
  const writes = [...src.matchAll(/writeFileSync\(([^)]*)\)/g)].map((m) => m[1]);
  assert.ok(writes.length > 0, '쓰는 곳이 하나도 없다 — 잣대가 죽었나');
  for (const w of writes) {
    assert.ok(!/content|i18n|engine|web/.test(w), `⛔팩·제품 경로에 쓴다 — ${w}`);
    assert.ok(/out/.test(w), `산출 경로가 \`--out\` 이 아니다 — ${w}`);
  }
});
