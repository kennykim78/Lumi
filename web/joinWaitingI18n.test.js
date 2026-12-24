/**
 * `web/screens/join-waiting.js` — 게스트 대기실의 「아직 합류 중」 줄이 키 원문(`party.seatWaiting`)으로 찍히던 결함 잠금(0355 qa-flow P5).
 *
 *   원인: 줄 마크업이 모듈 최상위 상수라 `t()` 가 **import 시점**(사전 적재 전)에 한 번 평가돼 키가 굳었다.
 *   잠금: 실제 앱 순서 그대로 — 모듈을 **먼저** import 하고, 그 뒤 사전을 적재하고, 그 뒤 그린다.
 *   기대값 = 디스크의 `i18n/{ko,vi}.json` 값(베낀 글자 0).
 */
import test from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import { fileURLToPath } from 'node:url';

const { joinWaitingHtml } = await import('./screens/join-waiting.js');   // ★사전 적재 전 import(앱과 같은 순서)
const i18n = await import('./i18nClient.js');

globalThis.fetch = async (url) => {
  const body = readFileSync(fileURLToPath(url), 'utf8');
  return { ok: true, status: 200, json: async () => JSON.parse(body) };
};

// Approved waiting room words (mock-group frames 167/168) are Korean only: Vietnam paused (Kenny 12/22).
// Exact keys, shown through the ko fallback; remove them on resume.
const KO_ONLY = ['party.seatWaiting'];
const read = lang => JSON.parse(readFileSync(new URL(`../i18n/${lang}.json`, import.meta.url), 'utf8'));

for (const lang of ['ko', 'vi']) {
  test(`J1 ${lang} — 사전 적재 뒤 그린 대기 줄 = 사전 값 · 키 원문 0`, async () => {
    const held = lang !== 'ko' && KO_ONLY.includes('party.seatWaiting');
    if (held) assert.ok(!('seatWaiting' in read(lang).party), 'party.seatWaiting: listed as ko only');
    const want = read(held ? 'ko' : lang).party.seatWaiting;
    assert.ok(typeof want === 'string' && want.length > 0, `${lang} 사전에 party.seatWaiting 가 없다`);
    await i18n.initI18n(lang);
    const html = joinWaitingHtml({ members: [], waiting: true });
    assert.ok(!html.includes('party.seatWaiting'), `${lang}: 키 원문이 찍혔다`);
    assert.ok(html.includes(want), `${lang}: 대기 줄 글자가 사전 값과 다르다`);
    assert.ok(!joinWaitingHtml({ members: [], waiting: false }).includes(want), `${lang}: waiting=false 인데 대기 줄이 있다`);
  });
}
