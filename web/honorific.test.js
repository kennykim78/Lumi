// 「님」으로 끝나는 이름이 `{name}님` 문장에 들어가도 「님님」이 되지 않는다(표시 전용 · 저장 이름 무접촉).
import { test } from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import { fillTemplate } from '../engine/template.js';
import { applyLocaleText } from './localeText.js';
import { honorificTail, dropDoubleHonorific } from '../locale/ko/particles.js';

const read = (p) => readFileSync(new URL('../' + p, import.meta.url), 'utf8');
globalThis.fetch = async (url) => ({ ok: true, json: async () => JSON.parse(readFileSync(url, 'utf8')) });
const { initI18n, t } = await import('./i18nClient.js');
await initI18n('ko');

const NAMES = ['팀장님', '손님', '하느님', '민수', '서연'];
const shown = (name) => (name.endsWith('님') ? name : name + '님');

/** ko 사전에서 `{x}님` 이 든 문장 전부(키 · 자리 이름). 새 문장이 생겨도 따라온다. */
function honorificKeys(node, path = [], out = []) {
  for (const [k, v] of Object.entries(node)) {
    if (typeof v === 'string') {
      const m = v.match(/\{(\w+)\}님/);
      if (m) out.push({ key: [...path, k].join('.'), slot: m[1], raw: v });
    } else if (v && typeof v === 'object') honorificKeys(v, [...path, k], out);
  }
  return out;
}

test('t(): ko 사전의 모든 {이름}님 문장 — 님 이름은 하나, 다른 이름은 그대로', () => {
  const rows = honorificKeys(JSON.parse(read('i18n/ko.json')));
  assert.ok(rows.length > 0);
  for (const { key, slot, raw } of rows) {
    for (const name of NAMES) {
      const out = t(key, { [slot]: name });
      assert.ok(!out.includes('님님'), `${key} ${name}: ${out}`);
      assert.ok(out.includes(shown(name) + raw.split(`{${slot}}님`)[1].split('{')[0]), `${key} ${name}: ${out}`);
    }
  }
});

test('t(): 값이 「님」으로 끝나도 뒤에 「님」이 없는 자리는 그대로', () => {
  assert.equal(t('v2steps.theirToday', { name: '팀장님' }), JSON.parse(read('i18n/ko.json')).v2steps.theirToday.replace('{name}', '팀장님'));
});

test('케미 팩 문장: 채운 뒤 표시 어댑터에서 「님」 중복 0 · 조사 유지', () => {
  const pack = JSON.parse(read('content/ko/chemistry.json'));
  const rows = (Array.isArray(pack) ? pack : Object.values(pack).find(Array.isArray)).filter((r) => /\{[AB]\}님/.test(r.template));
  assert.ok(rows.length > 0);
  for (const a of NAMES) {
    for (const b of NAMES) {
      for (const r of rows) {
        const out = applyLocaleText(fillTemplate(r.template, { id: '1', nickname: a }, { id: '2', nickname: b }), 'ko');
        const want = applyLocaleText(r.template.split('{A}님').join(shown(a)).split('{B}님').join(shown(b))
          .split('{A}').join(a).split('{B}').join(b), 'ko');
        assert.equal(out, want, r.id);
      }
    }
  }
  assert.equal(applyLocaleText('팀장님님과 손님님은 하느님님이', 'ko'), '팀장님과 손님은 하느님이');
  assert.equal(dropDoubleHonorific('민수님을 모셔요'), '민수님을 모셔요');
});

test('방 머리 칩: 이름 뒤 조각의 「님」을 뗀다', () => {
  assert.equal(honorificTail('팀장님', '님과 함께 보는 방'), '과 함께 보는 방');
  assert.equal(honorificTail('민수', '님과 함께 보는 방'), '님과 함께 보는 방');
  assert.equal(honorificTail('팀장님', ' · 방'), ' · 방');
  assert.match(read('web/screens/v2-couple-steps.js'), /const tail = honorificTail\(name, tpl\.slice\(/);
});
