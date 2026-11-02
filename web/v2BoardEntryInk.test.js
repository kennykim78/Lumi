/**
 * 21b 「오늘의 관계 ›」 행 글자색 잠금 — 판정 0395 §2-7 「다크 모드」 · §3 EN-r1 · OPEN-1 (196).
 *
 * ★왜: v1 사람 탭이 `ensureV2Styles` 로 v2 토큰을 싣고 21b 행 바탕을 `--v2-board-soft`(다크 블록 없음 = 늘 밝음)로 칠한다.
 *   글자색을 물려받으면(`color:inherit` · v1 `--color-text`) OS 다크에서 v1 글자(밝은 색)가 밝은 바탕 위에 선다 = 대비 붕괴.
 *   처방 = 행 글자색을 **판(RC30-T 21b)의 행 글자 값**을 든 v2 토큰으로 못박는다(물려받기 0).
 * ★판 ↔ 토큰 대응(이름이 다르고 값이 같다 · 바탕 `--board-tint` ↔ `--v2-board-soft` 와 같은 꼴):
 *   판 21b 행 글자 = `.ph` 가 물려주는 `--color-text` → v2 `--v2-ink-primary` · 판 `.cv` = `--color-text-faint` → v2 `--v2-ink-muted`.
 *   값 대조는 판 `:root` 와 `tokens-v2.css` 를 **다시 읽어** 비교한다(구현 베끼기 0).
 * ★죽이는 뮤턴트: MU-EN7(행 글자색 물려받기 복귀 · `color:inherit`) · 행 글자를 v1 `--color-text` 로 · 꺾쇠를 v1 `--color-text-faint` 로 ·
 *   v2 글자 토큰을 다크 블록에서 다시 정의.
 * ⚠️안 보는 것: 진짜 브라우저 다크의 대비 수(EN-B 가 잰다) · 겹친 원 셋(글자 아님 · v1 `--token-*-fg` 그대로) ·
 *   v2 면 전체의 다크(1차 오픈 밖 · 등재만).
 */
import test from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import { fileURLToPath } from 'node:url';
import { dirname, join, normalize } from 'node:path';
import { peopleListHtml } from './screens/people-list.js';

const ROOT = normalize(join(dirname(fileURLToPath(import.meta.url)), '..'));
const read = (p) => readFileSync(join(ROOT, p), 'utf8');
const COMP = read('_comp-import/incoming/RC30-T-entries.dc.html');
const V2 = read('public/assets/tokens-v2.css');
const V1 = read('public/assets/tokens.css');

/** 판 `<style>` 안 한 규칙의 선언 몸통(모르면 터진다). */
function compRule(sel) {
  const re = new RegExp('(^|[\\s}])' + sel.replace(/[.*+?^${}()|[\]\\]/g, '\\$&') + '\\{([^}]*)\\}', 'm');
  const m = COMP.match(re);
  if (!m) throw new Error('판에 규칙이 없다: ' + sel);
  return m[2];
}
/** 판 `:root` 의 한 토큰 값. */
function compToken(name) {
  const root = compRule(':root');
  const m = root.match(new RegExp(name.replace(/-/g, '\\-') + ':([^;]+);'));
  if (!m) throw new Error('판 :root 에 토큰이 없다: ' + name);
  return m[1].trim().toUpperCase();
}
/** 선언 몸통에서 color 값 하나(없으면 null). */
const colorOf = (body) => {
  const m = body.match(/(?:^|;)\s*color:([^;]+)/);
  return m ? m[1].trim() : null;
};
const varName = (v) => {
  const m = v && v.match(/^var\((--[\w-]+)\)$/);
  if (!m) throw new Error('토큰 참조가 아니다: ' + v);
  return m[1];
};
/** css 파일 안 토큰 정의 전부(다크 블록 포함 · 값 대문자). */
const defsOf = (css, name) => [...css.matchAll(new RegExp(name.replace(/-/g, '\\-') + ':\\s*([^;]+);', 'g'))].map((m) => m[1].trim().toUpperCase());

function entry() {
  const html = peopleListHtml({ rows: [], hasAnyPeople: false });
  const m = html.match(/<a [^>]*data-act="board-entry"[^>]*>[\s\S]*?<\/a>/);
  if (!m) throw new Error('21b 행이 없다');
  return m[0];
}

test('EI0 판 21b 의 행 글자 출처 — .bde · .bdt 는 색을 안 적고 .ph 가 물려준다 · 꺾쇠 .cv 는 따로 적는다', () => {
  assert.equal(colorOf(compRule('.bde')), null, '판 .bde 가 글자색을 적었다 — 아래 대응을 다시 세워라');
  assert.equal(colorOf(compRule('.bdt')), null, '판 .bdt 가 글자색을 적었다 — 아래 대응을 다시 세워라');
  assert.equal(colorOf(compRule('.ph')), 'var(--color-text)');
  assert.equal(colorOf(compRule('.cv')), 'var(--color-text-faint)');
});

test('EI1 ★행 글자색 = 판 행 글자 값을 든 v2 토큰(물려받기 0 · MU-EN7)', () => {
  const a = entry();
  const open = a.match(/^<a [^>]*>/)[0];
  const c = colorOf(open.match(/style="([^"]*)"/)[1]);
  assert.notEqual(c, 'inherit', '★행 글자색이 물려받기다 — 다크에서 v1 밝은 글자가 밝은 바탕 위(MU-EN7)');
  const tok = varName(c);
  assert.match(tok, /^--v2-/, `★행 글자가 v1 토큰(${tok}) — v1 은 다크 블록이 있다`);
  const want = compToken(varName(colorOf(compRule('.ph'))));
  assert.deepEqual(defsOf(V2, tok), [want], `★${tok} 값이 판 행 글자(${want})와 다르거나 두 번 정의됐다`);
  /* 글자 칸(판 .bdt)은 따로 색을 안 적는다 = 행 색을 받는다. */
  const label = a.match(/<span style="flex:1;[^"]*">/);
  assert.ok(label, '글자 칸을 못 찾았다');
  assert.equal(colorOf(label[0].match(/style="([^"]*)"/)[1]), null, '글자 칸이 따로 색을 적었다');
});

test('EI2 ★꺾쇠 › = 판 .cv 값을 든 v2 토큰', () => {
  const a = entry();
  const cv = a.match(/<span aria-hidden="true" style="([^"]*)">›<\/span>/);
  assert.ok(cv, '꺾쇠를 못 찾았다');
  const tok = varName(colorOf(cv[1]));
  assert.match(tok, /^--v2-/, `★꺾쇠가 v1 토큰(${tok}) — v1 은 다크 블록이 있다`);
  const want = compToken(varName(colorOf(compRule('.cv'))));
  assert.deepEqual(defsOf(V2, tok), [want], `★${tok} 값이 판 꺾쇠(${want})와 다르거나 두 번 정의됐다`);
});

test('EI3 ★못박은 v2 글자 토큰은 다크에서 안 바뀐다 · 행 바탕도 그렇다 — v1 글자는 다크에서 바뀐다(물려받으면 붕괴하는 까닭)', () => {
  assert.doesNotMatch(V2, /prefers-color-scheme|data-theme/, 'tokens-v2.css 에 다크 블록이 생겼다 — 이 잠금의 전제를 다시 봐라');
  for (const tok of ['--v2-ink-primary', '--v2-ink-muted', '--v2-board-soft']) {
    assert.equal(defsOf(V1, tok).length, 0, `${tok} 를 v1 토큰 파일(다크 블록 있음)이 다시 정의한다`);
  }
  const v1Text = defsOf(V1, '--color-text');
  assert.ok(v1Text.length >= 2 && new Set(v1Text).size >= 2, 'v1 --color-text 가 다크에서 안 바뀐다 — (196) 전제 소멸');
});
