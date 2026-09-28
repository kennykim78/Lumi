/**
 * 수정구 걸음 ② 반응 잠금 — 판정 `0313 §2` D2·D3 · 09장 §2-e 138 정정 · 컴프 `10b`(수락).
 *
 * ★**한 줄**: 틀 「오늘 운과 {layer} 운이 반대예요」의 층 낱말 = 수정구가 **고른 층**(`revealedLayer`) ·
 *   틀을 뺀 라벨 수 = 값 수 = **2**(「오늘 운」↔풀이 · 「{layer} 운」↔신호) · 「풀이」 라벨 0.
 *
 * ★**대조군은 디스크 i18n**(상수 ⑩) — 층 낱말·라벨 글자를 `i18n/ko.json` 에서 따로 읽는다(화면 상수 수입 0).
 *   트레이스는 **엔진이 짓는다**(합성 0) — daeun 표본은 엔진에 성별을 넣은 판이다.
 *
 * ⚠️★**daeun 표본은 지금 화면 입력 공간 밖이다**(`_workspace/0313/daeun-search.txt`): 화면은
 *   `judgeToday({birth, hour, when})` 로 성별을 안 넘긴다 → `today.context` 의 daeun favor = null →
 *   수정구가 daeun 을 **못 고른다**(생일 6 × 365일: 수정구 날 344 · 고른 층 year 344 · daeun 0).
 *   엔진에 성별(M/F)을 넣으면 선다(같은 6 × 365: F 197 · M 214). ⇒ 이 잠금은 **갈래가 열릴 때를 위한 것**이고,
 *   지금 화면에서 D2 는 **죽은 갈래의 결함**이다(§6 셋째 줄 처방 — 층 슬롯은 넣는다).
 * ⚠️**안 보는 것**: 브라우저 렌더 · CSS · 라벨 앞 점(오늘 면 CSS 에 부품이 없다 — 안 지었다).
 */
import test from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import { fileURLToPath } from 'node:url';
import { dirname, join, normalize } from 'node:path';

const ROOT = normalize(join(dirname(fileURLToPath(import.meta.url)), '..'));
/* ★`t()` 를 살린다 — 정본 파일을 그대로 돌려주는 fetch 스텁(joinPass.test 와 같은 꼴 · 사전 손 작성 0). */
globalThis.fetch = async (url) => {
  const p = String(url).replace(/^file:\/\/\/?/, '').replace(/^([A-Za-z]):/, '$1:');
  const body = readFileSync(decodeURIComponent(p), 'utf8');
  return { ok: true, status: 200, json: async () => JSON.parse(body) };
};
const { initI18n } = await import('./i18nClient.js');
await initI18n('ko');
const { stepTwoReaction, crystalReactionLines } = await import('./screens/v2-today-steps.js');
const { judgeToday } = await import('../engine/judge.js');
const { planFromTrace } = await import('../engine/plan.js');

const ko = JSON.parse(readFileSync(join(ROOT, 'i18n/ko.json'), 'utf8')).v2steps;
const pack = JSON.parse(readFileSync(join(ROOT, 'content/ko/_v2/step.json'), 'utf8'));
/** 층 → 낱말(디스크) — ⛔화면의 LAYER_KEY 를 안 쓴다. */
const WORD = { year: ko.layerYear, daeun: ko.layerDaeun };

/** 표본 둘 — `_workspace/0313/daeun-search.mjs` 가 찾은 첫 판(결정론). */
const SAMPLES = Object.freeze([
  { id: 'year', birth: '1990-05-17', hour: 10, when: '2026-01-09', gender: null },
  { id: 'daeun', birth: '1990-05-17', hour: 10, when: '2026-01-01', gender: 'M' },
]);

function reactionOf(s) {
  const tr = judgeToday({ birth: s.birth, hour: s.hour, when: s.when, ...(s.gender ? { gender: s.gender } : {}) }, {});
  assert.equal(planFromTrace(tr, s.when).instrument.id, 'crystal', `★${s.id}: 그날 도구가 수정구가 아니다`);
  const r = stepTwoReaction(pack, tr, 'crystal');
  assert.equal(r.revealedLayer, s.id, `★${s.id}: 고른 층이 ${r.revealedLayer}`);
  return r;
}

test('C1 ★★틀의 층 낱말 == 고른 층 == 속 줄 층 낱말 — year · daeun 두 표본', () => {
  for (const s of SAMPLES) {
    const r = reactionOf(s);
    const lines = crystalReactionLines(r);
    const frame = lines[0].text;
    const want = WORD[s.id];
    const other = WORD[s.id === 'year' ? 'daeun' : 'year'];
    assert.ok(frame.includes(`${want} 운`), `★${s.id}: 틀 「${frame}」 에 「${want} 운」이 없다`);
    assert.equal(frame.includes(`${other} 운`), false, `★${s.id}: 틀 「${frame}」 이 다른 층 「${other}」 을 말한다`);
    const inner = ko.crystalInner.replace('{layer}', want);
    assert.ok(lines.some((l) => l.text === inner), `★${s.id}: 속 줄 라벨 「${inner}」 이 없다`);
  }
});

test('C2 ★★라벨↔값 두 짝 — 틀 제외 라벨 2 · 값 2 · 「풀이」 라벨 0 · 차례 라벨→값', () => {
  for (const s of SAMPLES) {
    const r = reactionOf(s);
    const lines = crystalReactionLines(r).slice(1);          // 틀 제외
    const texts = lines.map((l) => l.text);
    const labels = [ko.crystalOuter, ko.crystalInner.replace('{layer}', WORD[s.id])];
    const values = [r.interp, r.signal];
    assert.equal(texts.includes(ko.interpLabel), false, `★${s.id}: 「${ko.interpLabel}」 라벨이 남았다(라벨 밑 라벨)`);
    assert.deepEqual(texts, [labels[0], values[0], labels[1], values[1]], `★${s.id}: 두 짝이 아니다 — ${JSON.stringify(texts)}`);
  }
});
