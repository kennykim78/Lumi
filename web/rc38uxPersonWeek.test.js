/**
 * RC38-UX 잠금 — 25d 사람 상세 「지난 7일 케미」(판정 `0443` §1 행 4 · §2 · §4 행 6 C-6 · `0444` §4 r2 수락 ·
 *   반입본 `_comp-import/incoming/RC38-UX-person-week.dc.html` r3 · 브리프 `_workspace/design/RC38-UX/brief.md` 25d).
 *
 *   P1 요일 줄 = `--color-text-muted` · `--type-caption-size`(13 · 0443 §2 — 12 아님) · `--type-caption-line` · 옛 faint 10 0.
 *   P2 끝 칸 「오늘」(personDetail.sparkToday) = 지금처럼 --token-good-fg · 600.
 *   P3 근거 한 줄 personDetail.sparkBasis = 요일 줄 **바로 다음 형제**(사이 10) · t-caption 크기/줄 · muted · 키 글자 = 브리프 원문.
 *   P4 스파크 카드가 없으면(rank < 3) 근거 한 줄도 없다.
 *   P5 반입본 판 원문과 같은 값(요일 줄 · 근거 줄의 var 이름 · 근거 글자)을 판에서 다시 뽑아 대조 — 구현을 베끼지 않는다.
 *
 * ★잠금은 구현을 베끼지 않는다 — 기대값은 판정 · 반입본 글자에서 온다.
 * ⚠️★이 잠금이 **안 보는 것**: 진짜 브라우저의 모양(13px 렌더 · 한 줄 여부 · 대비) · app.js 가 rank>=3 에서 spark 를 채우는 실행 ·
 *   카드 머리 오른쪽 추세 배지(판 「이번 주 상승세」) — 지금 코드는 추세 문장을 카드 아래 캡션으로 둔다(4d 이식 때 결정 · 25d 범위 밖) ·
 *   vi 번역 품질.
 */
import test from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync, existsSync } from 'node:fs';
import { fileURLToPath } from 'node:url';
import { dirname, join, normalize } from 'node:path';

const ROOT = normalize(join(dirname(fileURLToPath(import.meta.url)), '..'));
const read = (rel) => readFileSync(join(ROOT, rel), 'utf8');

globalThis.fetch = async (url) => {
  const p = fileURLToPath(url);
  if (!existsSync(p)) return { ok: false, status: 404, json: async () => null };
  const text = readFileSync(p, 'utf8');
  return { ok: true, status: 200, json: async () => JSON.parse(text) };
};
delete globalThis.localStorage;

const { initI18n, t } = await import('./i18nClient.js');
await initI18n('ko');
const { peopleDetailHtml } = await import('./screens/people-detail.js');

const BASIS_KO = '저장하기 전 날도 생일로 계산했어요';
const SPARK = Object.freeze({
  svgMarkup: '<svg></svg>',
  trendCaption: '',
  weekdayLabels: ['목', '금', '토', '일', '월', '화'],
  todayLabel: '오늘',
  hi: 82,
  lo: 60,
});
const ctxWith = (spark) => ({ header: { name: 'n', avatarInitial: 'n' }, signal: { tier: 'needBirth' }, spark, copyLabel: 'c' });

/** 판 하나의 스타일 규칙 본문(`.sel{…}`) — 못 찾으면 던진다. */
function rule(src, sel) {
  const m = src.match(new RegExp(`\\n\\s*\\.${sel}\\{([^}]*)\\}`));
  if (!m) throw new Error(`반입본에 .${sel} 규칙이 없다`);
  return m[1];
}
/** 요일 줄 div 의 style 과 그 뒤 마크업. */
function daysRow(html) {
  const i = html.indexOf('data-role="days"');
  assert.ok(i >= 0, '요일 줄(data-role="days")이 없다');
  const open = html.lastIndexOf('<div', i);
  const tagEnd = html.indexOf('>', i);
  const tag = html.slice(open, tagEnd + 1);
  const close = html.indexOf('</div>', tagEnd);
  return { tag, inner: html.slice(tagEnd + 1, close), after: html.slice(close + '</div>'.length) };
}

test('P1 ★요일 줄 = muted · --type-caption-size · --type-caption-line (옛 faint · 10px 0)', () => {
  const { tag } = daysRow(peopleDetailHtml(ctxWith(SPARK)));
  assert.ok(tag.includes('color:var(--color-text-muted)'), `muted 아님 — ${tag}`);
  assert.ok(tag.includes('font-size:var(--type-caption-size)'), `크기 토큰 아님 — ${tag}`);
  assert.ok(tag.includes('line-height:var(--type-caption-line)'), `줄 높이 토큰 아님 — ${tag}`);
  assert.ok(!tag.includes('--color-text-faint'), '★옛 faint 가 남았다');
  assert.ok(!/font-size:\d/.test(tag), '★리터럴 글자 크기(10 · 12)가 남았다');
  assert.ok(!/#[0-9a-fA-F]{3,6}\b/.test(tag), '인라인 hex 0');
});

test('P2 끝 칸 「오늘」 = --token-good-fg · 600 그대로 · 요일 여섯 + 오늘 = 일곱 칸', () => {
  const { inner } = daysRow(peopleDetailHtml(ctxWith(SPARK)));
  const spans = inner.match(/<span[^>]*>[^<]*<\/span>/g) || [];
  assert.equal(spans.length, 7, inner);
  const last = spans[6];
  assert.ok(last.includes('color:var(--token-good-fg)') && last.includes('font-weight:600'), last);
  assert.ok(last.includes(`>${SPARK.todayLabel}<`), last);
});

test('P3 ★근거 한 줄 = 요일 줄 바로 다음 · 사이 10 · t-caption · muted · 글자 = personDetail.sparkBasis 원문', () => {
  assert.equal(t('personDetail.sparkBasis'), BASIS_KO);
  for (const trendCaption of ['', '추세 문장']) {
    const { after } = daysRow(peopleDetailHtml(ctxWith({ ...SPARK, trendCaption })));
    const m = after.match(/^<div([^>]*)>([^<]*)<\/div>/);
    assert.ok(m, `★요일 줄 바로 다음이 근거 줄이 아니다 — ${after.slice(0, 160)}`);
    const [, attrs, text] = m;
    assert.ok(attrs.includes('data-role="basis"'), attrs);
    assert.equal(text, BASIS_KO);
    for (const want of ['margin-top:10px', 'font-size:var(--type-caption-size)', 'line-height:var(--type-caption-line)', 'color:var(--color-text-muted)']) {
      assert.ok(attrs.includes(want), `근거 줄에 ${want} 없음 — ${attrs}`);
    }
    assert.ok(!/#[0-9a-fA-F]{3,6}\b/.test(attrs), '인라인 hex 0');
    assert.equal(after.split('data-role="basis"').length - 1, 1, '근거 줄은 한 번');
  }
});

test('P3b ★근거 글자는 t() 를 통과한다 — 사전 값을 바꾸면 렌더가 따라 바뀐다(한글 하드코딩 우회 = M7 잡음)', async () => {
  const SENTINEL = '__sparkBasis-sentinel__';
  const realFetch = globalThis.fetch;
  globalThis.fetch = async (url) => {
    const res = await realFetch(url);
    if (!res.ok || !String(url).endsWith('/i18n/ko.json')) return res;
    const dict = await res.json();
    dict.personDetail.sparkBasis = SENTINEL;
    return { ok: true, status: 200, json: async () => dict };
  };
  try {
    await initI18n('ko');
    assert.equal(t('personDetail.sparkBasis'), SENTINEL, '사전 교체가 적용되지 않았다(하네스 무작동)');
    const { after } = daysRow(peopleDetailHtml(ctxWith(SPARK)));
    const m = after.match(/^<div([^>]*)>([^<]*)<\/div>/);
    assert.ok(m, '근거 줄이 없다');
    assert.equal(m[2], SENTINEL, '★근거 글자가 t() 를 우회한다(하드코딩)');
    assert.ok(!after.includes(BASIS_KO), '★한글 원문이 사전과 무관하게 남아 있다');
  } finally {
    globalThis.fetch = realFetch;
    await initI18n('ko');
  }
});

test('P4 스파크 카드가 없으면 근거 한 줄도 없다', () => {
  const html = peopleDetailHtml(ctxWith(null));
  assert.ok(!html.includes('data-role="basis"'));
  assert.ok(!html.includes(BASIS_KO));
});

test('P5 ★반입본 판 원문 대조 — .dys · .bas 규칙의 토큰과 근거 글자가 판에 그대로 있다', () => {
  const src = read('_comp-import/incoming/RC38-UX-person-week.dc.html');
  const dys = rule(src, 'dys');
  const bas = rule(src, 'bas');
  for (const want of ['font-size:var(--type-caption-size)', 'line-height:var(--type-caption-line)', 'color:var(--color-text-muted)', 'margin-top:8px']) {
    assert.ok(dys.includes(want), `판 .dys 에 ${want} 없음`);
  }
  for (const want of ['margin-top:10px', 'font-size:var(--type-caption-size)', 'line-height:var(--type-caption-line)', 'color:var(--color-text-muted)']) {
    assert.ok(bas.includes(want), `판 .bas 에 ${want} 없음`);
  }
  const frames = src.match(/data-role="basis">([^<]*)</g) || [];
  assert.equal(frames.length, 2, '판의 근거 줄 = 360 · 390 두 프레임');
  for (const f of frames) assert.ok(f.endsWith(`>${BASIS_KO}<`), f);
  /* 토큰 값 — 판 :root 와 앱 tokens.css 가 같은 13 / 18 */
  const tokens = read('public/assets/tokens.css');
  assert.match(tokens, /--type-caption-size:\s*13px/);
  assert.match(tokens, /--type-caption-line:\s*18px/);
});
