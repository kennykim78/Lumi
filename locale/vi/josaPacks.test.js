/**
 * vi 팩에는 한글 조사쌍 마커가 없다 — 조사 해소기는 ko 에서만 돌아서 vi 화면에 「와/과」가 글자 그대로 보인다.
 * [VI-TODO] 표지가 붙은 한글 미러 문장도 같다(마커만 뺀다).
 * 안 보는 것: `_comment` 키 · 마커가 아닌 한글(미번역 스텁).
 */
import { test } from 'node:test';
import assert from 'node:assert/strict';
import { readdirSync, readFileSync } from 'node:fs';

const MARKER = /은\/는|이\/가|을\/를|와\/과|\(이\)랑|\(으\)로|아\/야/g;
const DIR = new URL('../../content/vi/', import.meta.url);

function hits(node, path, out) {
  if (typeof node === 'string') {
    for (const m of node.match(MARKER) || []) out.push(`${path} ${m}`);
  } else if (node && typeof node === 'object') {
    for (const [k, v] of Object.entries(node)) if (k !== '_comment') hits(v, `${path}.${k}`, out);
  }
  return out;
}

test('content/vi 팩의 조사쌍 마커 0', () => {
  const files = readdirSync(DIR).filter((f) => f.endsWith('.json'));
  assert.ok(files.length >= 10, `팩 파일 ${files.length}`);
  const found = files.flatMap((f) => hits(JSON.parse(readFileSync(new URL(f, DIR), 'utf8')), f, []));
  assert.equal(found.length, 0, `${found.length}곳: ${found.slice(0, 8).join(' | ')}`);
});

test('i18n/vi.json 의 조사쌍 마커 0', () => {
  const found = hits(JSON.parse(readFileSync(new URL('../../i18n/vi.json', import.meta.url), 'utf8')), 'vi', []);
  assert.equal(found.length, 0, `${found.length}곳: ${found.slice(0, 8).join(' | ')}`);
});
