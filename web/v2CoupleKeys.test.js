/**
 * `web/v2CoupleKeys.js` 잠금 — ★**지도가 재료표와 같은가**(09장 §1·§2 · 판정 `0282` §3).
 *
 * ★**대조군은 지도를 안 거친다**(상수 ⑩) — `material()` × `stepKeys()` 로 **다시 계산**해서 댄다.
 *   ⛔지도를 불러 기대값을 만들면 「같은 코드로 같은 답」이라 0 을 잠근다.
 *
 * ⚠️★**이 자가 못 보는 것**: 키가 **어느 걸음에 걸려야 옳은지**(그건 09장 §1 이고 사람이 읽는다).
 *   여기서는 「내가 적은 키가 재료표의 그 줄인가」까지다.
 */
import test from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import { fileURLToPath } from 'node:url';
import { dirname, join, normalize } from 'node:path';
import { material } from '../tools/measure/0234-step-material.mjs';
/* ★★**박아 둔 판본을 내렸다**(2026-09-22 · `0288` ③) — 팩이 **지금 장의 주소**로 옮겨 왔다. */
import { keysOf } from '../tools/measure/0214-copy-budget.mjs';
import { strictKeys } from '../tools/_strict-keys.mjs';
import { FAVOR_BANDS } from '../engine/yongshin.js';
import {
  COUPLE_STEPS, COUPLE_BANDS, COUPLE_FACES, Q_COUPLE, Q_FIRST_BY_FACE, ATTRACT,
  TENSION_BY_BAND, FLOW_COUPLE_BY_BAND, UNDERSTAND_BY_BAND, STORY_BY_BAND,
  COUPLE_INTERP,
} from './v2CoupleKeys.js';
/* ★네임스페이스로 한 번 더 — **걷은 export 가 정말 없는지**는 이름 목록으로만 확인할 수 있다
   (정적 `import { COUPLE_SIGNAL }` 은 없으면 모듈이 안 열려서 「없다」를 테스트로 못 적는다). */
import * as V2CoupleKeysModule from './v2CoupleKeys.js';

const ROOT = normalize(join(dirname(fileURLToPath(import.meta.url)), '..'));
/** ⛔로더를 안 거친다 — 디스크 바이트가 대조군이다(내린 글자가 **팩에 없다**를 여기서 문다). */
const PACK = JSON.parse(readFileSync(join(ROOT, 'content/ko/_v2/step.json'), 'utf8'));

/** 재료표의 걸음 이름(09장 §1 그대로) — ⛔지도에는 안 적는다(화면은 id 로만 말한다). */
const STEP_NAME = Object.freeze({ attract: '끌림', tension: '긴장', flow: '흐름', understand: '이해' });

/**
 * 재료표에서 (슬롯, 이름 꼬리) → 팩 키 를 **다시 계산**한다. ⛔지도를 안 본다.
 *
 * ★★**판본은 「팩이 서 있는 장」이다**(2026-09-22 · `0286` · `tools/measure/0286-chapter-pin.mjs`).
 *   `0286` 이 `{signal}`·`{interp}` 를 94 → 84 로 접자 그 식구의 **가운데 열 칸이 빠져** 뒤 이름이
 *   한 칸씩 당겨졌다 — ★**같은 이름인데 뜻이 바뀐 키 96**(`.13` 이 「궁합 끌림」 → 「궁합 **긴장**」).
 *   팩은 아직 **229 주소**에 서 있으므로, 그 짝은 **개정 직전 판**이다.
 *   ⛔팩을 옮기지 않았다(글자 96 개 주소 변경 + 10 개 고아 = 내용 이전 · 목적 도구가 **거부**했다 ·
 *   다른 자가 「⛔재생성하지 말고 적고 멈춰라」라고 처방했다) ⇒ **적고 멈췄다**(보고 `0287` `감독자리:`).
 *   ★이 잠금이 지키는 것은 「**화면이 팩의 그 글자를 집나**」이고, 그 축은 팩 판본으로만 성립한다.
 *
 * ⚠️★**아래 주석은 옛 회차의 것이다**(판본을 섞지 말라는 그 규율은 그대로 참이다):
 *   ⛔`0238-order-copy.stepKeys()` 를 쓰면 안 된다: 그것은 **발주 번호를 지키려고 옛 장**
 *   (`0253` 이전 · `{attract}` 5 갈래 · 230)에 고정돼 있어서, 재료표(229)와 **자리로 짝지으면**
 *   `{attract}` 행 **뒤부터 한 칸씩** 어긋난다. 실제로 이 자가 처음엔 그걸 썼고
 *   `{q_couple1}` 을 **팩에 없는 키**(`…story.25`)로 집었다 — 화면이 터져서 드러났다.
 *   ⇒ ★**대조군이 두 판본을 섞으면 그건 대조가 아니다.**
 */
function fromMaterial() {
  const table = material(400).table;
  const keys = keysOf().filter((k) => k.startsWith('step.'));
  assert.equal(table.length, keys.length,
    `★재료표 ${table.length} 행 ↔ 키 ${keys.length} — 같은 장으로 편 것이 아니다(자리 짝이 깨진다)`);
  const rows = table.map((r, i) => ({ slot: String(r.slot), name: String(r.name), key: keys[i] }));
  const find = (slot, nameEnds) => {
    const hit = rows.filter((r) => r.slot === slot && (nameEnds === null || r.name.endsWith(nameEnds)));
    assert.equal(hit.length, 1, `재료표에서 ${slot}${nameEnds ? ' · ' + nameEnds : ''} 이 ${hit.length} 건 — 1 이어야 한다`);
    return hit[0].key;
  };
  return { find, rows };
}

test('C1 ★★질문 넷과 면별 첫 질문 셋이 재료표와 같다', () => {
  const { find } = fromMaterial();
  assert.equal(Q_COUPLE.attract, find('{q_couple1}', null), '{q_couple1} 이 다르다');
  assert.equal(Q_COUPLE.tension, find('{q_couple2}', null), '{q_couple2} 가 다르다');
  assert.equal(Q_COUPLE.flow, find('{q_couple3}', null), '{q_couple3} 이 다르다');
  assert.equal(Q_COUPLE.understand, find('{q_couple4}', null), '{q_couple4} 가 다르다');
  for (const face of COUPLE_FACES) {
    assert.equal(Q_FIRST_BY_FACE[face], find(`{q_${face}1}`, null), `{q_${face}1} 이 다르다`);
  }
});

test('C2 ★★끌림은 **밴드가 아니다** — 용신 有無 × 희신 有無 넷(09장 §2-a 규약 5)', () => {
  const { find } = fromMaterial();
  /* ⛔**조용한 읽기 0** — 없는 갈래를 집으면 `undefined` 로 새는 대신 **터진다**(`silent-read` S6). */
  const attract = strictKeys(ATTRACT, ['yes:yes', 'yes:no', 'no:yes', 'no:no'], 'v2CoupleKeys: ATTRACT');
  assert.equal(attract['yes:yes'], find('{attract}', '용신有·희신有'));
  assert.equal(attract['yes:no'], find('{attract}', '용신有·희신無'));
  assert.equal(attract['no:yes'], find('{attract}', '용신無·희신有'));
  assert.equal(attract['no:no'], find('{attract}', '용신無·희신無'));
  /* ★네 갈래가 **서로 다른 키**여야 한다 — 한 칸으로 접히면 끌림이 말을 못 한다. */
  assert.equal(new Set(Object.values(ATTRACT)).size, 4);
});

test('C3 ★★본문 슬롯 넷 × 밴드 다섯이 재료표와 같다', () => {
  const { find } = fromMaterial();
  for (const band of COUPLE_BANDS) {
    assert.equal(TENSION_BY_BAND[band], find('{tension}', band), `{tension}·${band}`);
    assert.equal(FLOW_COUPLE_BY_BAND[band], find('{flow_couple}', band), `{flow_couple}·${band}`);
    assert.equal(UNDERSTAND_BY_BAND[band], find('{understand}', band), `{understand}·${band}`);
    assert.equal(STORY_BY_BAND[band], find('{story}', band), `{story}·${band}`);
  }
});

test('C4 ★★걸음 × 밴드 → {interp} 가 재료표와 같다 — ⛔**끌림은 빼고** · `{signal}` 은 궁합 전체에서 걷혔다', () => {
  const { find, rows } = fromMaterial();
  /* ★09장 §2-a 규약 5 꼬리(`0284`): **끌림 걸음에는 신호·해석이 서지 않는다**(여는 층에 밴드가 없다). */
  assert.equal(COUPLE_INTERP.attract, undefined, '★끌림이 해석을 들고 있다');
  /* ★★**`COUPLE_SIGNAL` 지도 자체를 걷었다**(2026-10-01 · `0332 §3` B3) — 궁합 걸음 어디에도
     `{signal}` 을 고르는 지도가 없어야 한다(module 이 그 이름을 안 내보낸다). */
  assert.equal('COUPLE_SIGNAL' in V2CoupleKeysModule, false, '★v2CoupleKeys 가 아직 COUPLE_SIGNAL 을 내보낸다');
  for (const step of COUPLE_STEPS.filter((s) => s !== 'attract')) {
    for (const band of COUPLE_BANDS) {
      const tail = `궁합 ${STEP_NAME[step]} · ${band}`;
      assert.equal(COUPLE_INTERP[step][band], find('{interp}', tail), `{interp}·${tail}`);
    }
  }
  /* ★★**낡은 행이 접혔다**(2026-09-22 `0286` 끌림 · 2026-10-01 `0332` ②③④ `{signal}`) —
     앞 판은 「아직 열 줄이 있다」를 세면서 **접히면 울라**고 적어 뒀고, 그대로 울었다.
     ⇒ 이제 **0 을 잠근다**. ⛔등재를 지우는 게 아니라 **주장을 뒤집어** 든다(다시 생기면 운다). */
  const orphanAttract = rows.filter((r) => /궁합 끌림/.test(r.name) && /signal|interp/.test(r.slot));
  assert.equal(orphanAttract.length, 0, `★「궁합 끌림 × 밴드」 행이 ${orphanAttract.length} — 접힌 행이 돌아왔다`);
  const orphanSignal = rows.filter((r) => r.slot === '{signal}' && /궁합 (긴장|흐름|이해)/.test(r.name));
  assert.equal(orphanSignal.length, 0, `★궁합 ②③④ 의 {signal} 행이 ${orphanSignal.length} — 걷힌 행이 돌아왔다(\`0332\`)`);
  /* ★★**내린 글자는 버리지 않았다** — 보존 파일이 그 열 줄을 든다(`0288 §1-ⓐ-2`).
     ⛔여기서 파일이 없으면 그건 「증거가 사라진 것」이지 「통과」가 아니다.
     ★★**파일은 누적이다**(2026-10-01 `0332`): `0286`(궁합 끌림 10) + `0332`(궁합 ②③④ {signal} 15) = **25**
     (+ `0253` 전 `{attract}` 옛 다섯은 어느 핀에도 없어 `디스크키 = null` 로 남는다 · 합 **30**). */
  /* ★자리가 옮겨 왔다(2026-09-23 · `0290` §1-ⓕ): `_workspace/` → **문서 트리**(강제 추적 해제). */
  const retired = JSON.parse(readFileSync(join(ROOT, '.Lumi_doc/retired/0288-step-keys.json'), 'utf8'));
  assert.equal(retired.행.length, 30, '★보존 파일의 전체 줄 수가 30 이 아니다(0253 전 5 · 0286 10 · 0332 15)');
  assert.equal(retired.내린수, 25, '★보존 파일이 「디스크 핀에 있던」 25 줄을 안 든다(0286 10 + 0332 15)');
  assert.equal(retired.이전회차에내려간수, 5, '★`{attract}` 옛 다섯이 5 가 아니다');
  for (const r of retired.행.filter((x) => x.디스크키)) {
    assert.match(r.갈래, /궁합 (끌림|긴장|흐름|이해)/, `★보존 파일에 궁합 밖 갈래가 들었다 — ${r.갈래}`);
    assert.ok(r.글자 && r.글자.length > 5, `★보존된 글자가 비었다 — ${r.옛키}`);
  }
  /* ★★**이번 회차(`0332`) 몫 15 줄**은 지금 디스크에도 없어야 한다 — 내린 글자가 팩에 안 남는다. */
  const thisRound = retired.행.filter((x) => x.슬롯 === '{signal}' && /궁합 (긴장|흐름|이해)/.test(x.갈래));
  assert.equal(thisRound.length, 15, `★\`0332\` 몫 {signal} 줄이 15 가 아니다 — ${thisRound.length}`);
  for (const r of thisRound) {
    assert.equal(Object.values(PACK).includes(r.글자), false, `★내린 글자가 팩에 아직 있다 — ${r.옛키}`);
  }
});

test('C5 ★밴드 이름·차례가 **엔진**과 같다 — 지도만 따로 늘지 않는다', () => {
  assert.deepEqual([...COUPLE_BANDS], FAVOR_BANDS.map((b) => b.band),
    '★지도의 밴드와 `engine/yongshin.js FAVOR_BANDS` 가 갈렸다 — 한쪽만 고쳤다');
});

test('C6 ★키가 겹치지 않는다 — 두 슬롯이 한 문장을 쓰면 대조가 죽는다', () => {
  const all = [
    ...Object.values(Q_COUPLE), ...Object.values(Q_FIRST_BY_FACE), ...Object.values(ATTRACT),
    ...Object.values(TENSION_BY_BAND), ...Object.values(FLOW_COUPLE_BY_BAND),
    ...Object.values(UNDERSTAND_BY_BAND), ...Object.values(STORY_BY_BAND),
    ...Object.keys(COUPLE_INTERP).flatMap((s) => Object.values(COUPLE_INTERP[s])),
  ];
  assert.equal(new Set(all).size, all.length, '★같은 팩 키가 두 자리에 앉았다');
  /* 공허 방지 — 세는 것이 비면 위 단언이 저절로 참이다.
     ★신호·해석이 걸음 **넷 → 셋**이 됐다(끌림에는 안 선다 · `0284`) ⇒ 5×8 → 5×6(`0288`) →
     ★★**`{signal}` 이 통째로 걷혀 `{interp}` 쪽 5×3 만 남는다**(2026-10-01 · `0332`). */
  assert.equal(all.length, 4 + 3 + 4 + 5 * 4 + 5 * 3, `키 ${all.length} — 세는 범위가 줄었다`);
});
