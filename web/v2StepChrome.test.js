import { afterCoupleCopy, beforeCoupleCopy } from '../tools/measure/0451-couple-copy-expectations.mjs';
/**
 * ko `v2steps.*` UI 글자 잠금 — ★**컴프가 그린 글자와 바이트 동일한가**(판정 `0277` ■1).
 *
 * ★★**대조 기준은 컴프 파일이다 — i18n 이 아니다**(감독 §1 꼬리 · 상수 ⑩).
 *   ⛔i18n 끼리 대면 「같은 코드로 같은 답」이라 0 을 잠근다. 그래서 이 자는
 *   `_comp-import/live-Lumi-v2.dc.html` 을 **직접 읽어** 태그 사이 텍스트 노드에서 찾는다.
 *
 * ★**왜 「포함」이 아니라 「단독 노드」인가** — 컴프에 `걸음 2 / 4` 가 설명문 안에도 나온다.
 *   설명문에 스쳤다고 「컴프가 그 버튼을 그렸다」가 되면 **자가 헐렁해진다**.
 *   ⇒ ★**그 글자 하나만 든 텍스트 노드**가 있어야 통과한다(실측 아홉 다 있다).
 *
 * ⚠️★**이 자가 안 보는 것**:
 *   · **vi** — `[VI-TODO]` 스텁이라 컴프와 안 댄다(컴프는 ko 다).
 *   · **자리** — 그 글자가 **어느 화면 어느 칸**에 쓰이는지는 안 본다. 드는 것은 **글자**다.
 *   · **컴프에 없는 글자** — 애초에 목록에 없으면 이 자는 **모른다**(⛔그래서 새 문구는 감독 자리).
 */
import test from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import { fileURLToPath } from 'node:url';
import { dirname, join, normalize } from 'node:path';

const ROOT = normalize(join(dirname(fileURLToPath(import.meta.url)), '..'));
const COMP = join(ROOT, '_comp-import/live-Lumi-v2.dc.html');

/** ⛔i18n 을 안 거치고 컴프에서 **단독 텍스트 노드**를 모은다. */
function compTextNodes() {
  const t = readFileSync(COMP, 'utf8');
  const set = new Set();
  for (const m of t.matchAll(/>([^<>]+)</g)) {
    const s = m[1].trim();
    if (s) set.add(s);
  }
  return set;
}

/** ko i18n 리프 하나. */
function ko(key) {
  const j = JSON.parse(readFileSync(join(ROOT, 'i18n/ko.json'), 'utf8'));
  return key.split('.').reduce((o, k) => (o == null ? o : o[k]), j);
}

/** ★감독이 `0277` §1 에서 승인한 여섯 — **컴프 글자 그대로**. */
const APPROVED = Object.freeze({
  'v2steps.toStep2': '걸음 2로',
  'v2steps.instrumentLabel': '오늘의 도구',
  'v2steps.actPendulum': '추를 잡기',
  'v2steps.actCrystal': '구를 만지기',
  'v2steps.actAlmanac': '펼치기',
});

test('C1 ★★승인된 글자가 **컴프에 단독 노드로** 있고 ko i18n 과 바이트 동일', () => {
  const nodes = compTextNodes();
  let checked = 0;
  for (const [key, glyph] of Object.entries(APPROVED)) {
    assert.ok(nodes.has(glyph), `★컴프에 단독 노드로 없다: ${JSON.stringify(glyph)} — 승인 표를 다시 봐라`);
    assert.equal(ko(key), glyph, `★${key} 가 컴프 글자와 다르다 — ⛔한 자도 바꾸지 마라`);
    checked += 1;
  }
  assert.equal(checked, 5, '승인 표 다섯을 다 안 쟀다');
});

test('C2 ★걸음 표시는 **틀**이다 — 숫자만 갈아 끼운다(컴프 「걸음 2 / 4」)', () => {
  /* 감독 §1: `걸음 {n} / {total}` ← 컴프의 「걸음 2 / 4」를 틀로. `{n}`·`{total}` 은 **숫자만**. */
  const current = ko('v2steps.stepCount');
  const tpl = beforeCoupleCopy('i18n/ko.json', JSON.parse(readFileSync(join(ROOT, 'i18n/ko.json'), 'utf8'))).v2steps.stepCount;
  assert.equal(current, afterCoupleCopy('v2steps.stepCount', tpl));
  assert.equal(tpl, '걸음 {n} / {total}');
  const filled = tpl.replace('{n}', '2').replace('{total}', '4');
  assert.ok(compTextNodes().has(filled),
    `★틀에 2·4 를 넣으면 컴프 글자가 나와야 한다 — 나온 것: ${JSON.stringify(filled)}`);
  /* ⛔자리표시자를 안 지웠나(치환 뒤 중괄호가 남으면 화면에 그대로 나간다). */
  assert.equal(/[{}]/.test(filled), false, '★치환 뒤 중괄호가 남았다');
});

test('C3 ★`common.next` 임시가 화면에서 내려갔다(0277 §1 꼬리)', () => {
  const src = readFileSync(join(ROOT, 'web/screens/v2-today-steps.js'), 'utf8');
  assert.equal(src.includes('common.next'), false,
    '★`common.next` 임시가 아직 화면에 있다 — `0277` §1 이 내리라고 했다');
  assert.ok(src.includes('v2steps.toStep2'), '★승인된 「걸음 2로」를 안 쓴다');
});
