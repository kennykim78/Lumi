/**
 * 조사 고정형 잠금 — 이름/라벨 자리 바로 뒤에는 조사쌍 마커만 온다.
 * 받침에 따라 갈리는 조사를 고정해 두면 「지훈와」「민수은」이 나온다.
 * ⚠️ 못 보는 것: 슬롯 바로 뒤(공백 없이)만 본다. 코드가 이어 붙이는 조사 · web/·engine/ 리터럴은 안 본다.
 */
import { test } from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync, readdirSync } from 'node:fs';
import { fileURLToPath } from 'node:url';
import { dirname, join } from 'node:path';

const ROOT = join(dirname(fileURLToPath(import.meta.url)), '..', '..');
const FIXED = /\{(?:A|B|a|b|name|NAME)\}(?:은|는|이|가|을|를|과|와|으로|로|랑|아|야)(?!\/)/g;

function jsonFiles(dir) {
  return readdirSync(join(ROOT, dir), { withFileTypes: true }).flatMap((e) => {
    const p = `${dir}/${e.name}`;
    if (e.isDirectory()) return jsonFiles(p);
    return e.name.endsWith('.json') ? [p] : [];
  });
}

function strings(node, path, out) {
  if (typeof node === 'string') out.push([path, node]);
  else if (node && typeof node === 'object') {
    // 코드가 받침을 보고 고르는 짝(`x.consonant`/`x.vowel`)은 고정 조사가 아니다. 한쪽만 있으면 그대로 센다.
    if (Array.isArray(node)) {
      const keys = new Set(node.map((n) => n?.key));
      const paired = (k) => typeof k === 'string' && /\.(consonant|vowel)$/.test(k)
        && keys.has(k.replace(/consonant$/, 'vowel')) && keys.has(k.replace(/vowel$/, 'consonant'));
      node.forEach((n, i) => { if (!paired(n?.key)) strings(n, `${path}.${i}`, out); });
      return out;
    }
    for (const [k, v] of Object.entries(node)) if (k !== '_comment') strings(v, `${path}.${k}`, out);
  }
  return out;
}

test('ko 콘텐츠·i18n: 이름 자리 뒤 고정 조사 0', () => {
  const files = [...jsonFiles('content/ko'), 'i18n/ko.json'];
  let seen = 0;
  const hits = [];
  for (const f of files) {
    for (const [path, s] of strings(JSON.parse(readFileSync(join(ROOT, f), 'utf8')), f, [])) {
      seen += 1;
      for (const m of s.matchAll(FIXED)) hits.push(`${path}: ${m[0]}`);
    }
  }
  assert.ok(files.length >= 29 && seen > 1000, `관측 범위 files=${files.length} strings=${seen}`);
  assert.equal(hits.length, 0, `고정 조사 ${hits.length}곳\n${hits.slice(0, 12).join('\n')}`);
});
