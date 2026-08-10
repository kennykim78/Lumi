/**
 * 리드 엔진 배지/풀 칩 컴포넌트 계약 — DW-2R R1 W3 C2.
 *
 * 이 테스트가 **보는 것**: 마크업 계약(클래스·`data-engine`·`emphasis` 단일 차이) ·
 *   조사 해소 결과(컴프 13d 474행 문자열과 대조) · `{ENGINE}` 슬롯 해소 · N종 수용 ·
 *   콘텐츠 팩 `line.context` 12셀에 **엔진명 하드코딩이 남아 있지 않은지**.
 * **안 보는 것**: 렌더된 픽셀(Playwright 소관) · 색(CSS 소관 — `token-role-lint` 소비 축) ·
 *   그날 어떤 셀이 뽑히는지(W3 C3 `leadBlock` 소관).
 */
import { test } from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import { fileURLToPath } from 'node:url';
import { dirname, join } from 'node:path';
import {
  LEAD_BADGE_CLASS, LEAD_ENGINE_LABEL_KEY, LEAD_BADGE_SUFFIX_KEY, LEAD_POOL_CAPTION_KEY,
  ENGINE_SLOT, leadBadgeHtml, leadBadgePoolHtml, leadBadgeSuffix, fillEngineName, engineJosa,
} from './leadBadge.js';
import { LEAD_ENGINES } from '../../engine/lead.js';

const ROOT = join(dirname(fileURLToPath(import.meta.url)), '..', '..');
const readJson = (p) => JSON.parse(readFileSync(join(ROOT, p), 'utf8'));
const KO_I18N = readJson('i18n/ko.json');
const VI_I18N = readJson('i18n/vi.json');
const KO_LEAD = readJson('content/ko/lead.json');

/** i18n 조회(점 경로) — 테스트 안에서 t() 를 흉내낸다. */
const at = (obj, key) => key.split('.').reduce((o, k) => (o == null ? o : o[k]), obj);
const koLabel = (engine) => at(KO_I18N, LEAD_ENGINE_LABEL_KEY[engine]);

test('N 종 수용 — LEAD_ENGINES 전부에 표시명 키·ko/vi 값이 있다(엔진 목록 하드코딩 0)', () => {
  assert.ok(LEAD_ENGINES.length >= 4, `엔진 ${LEAD_ENGINES.length}`);
  for (const e of LEAD_ENGINES) {
    const key = LEAD_ENGINE_LABEL_KEY[e];
    assert.ok(key, `${e} 표시명 키 미등재 — 카드 보류가 풀리면 여기 1줄 추가한다`);
    assert.equal(typeof at(KO_I18N, key), 'string', `ko ${key}`);
    assert.equal(typeof at(VI_I18N, key), 'string', `vi ${key}`);
  }
  assert.equal(typeof at(KO_I18N, LEAD_BADGE_SUFFIX_KEY), 'string');
  assert.equal(typeof at(VI_I18N, LEAD_BADGE_SUFFIX_KEY), 'string');
  assert.equal(typeof at(KO_I18N, LEAD_POOL_CAPTION_KEY), 'string');
  assert.equal(typeof at(VI_I18N, LEAD_POOL_CAPTION_KEY), 'string');
});

test('히어로 배지 ↔ 풀 칩의 유일한 차이 = emphasis 플래그(별도 컴포넌트 금지)', () => {
  const hero = leadBadgeHtml({ engine: 'starsign', label: '별자리', emphasis: true });
  const pool = leadBadgeHtml({ engine: 'starsign', label: '별자리' });
  assert.equal(hero.replace(' data-emphasis="true"', ''), pool,
    '두 마크업이 emphasis 속성 하나 말고 달라지면 컴프 계약 위반이다');
  assert.match(hero, new RegExp(`class="${LEAD_BADGE_CLASS}"`));
  assert.match(pool, /data-engine="starsign"/);
  assert.doesNotMatch(pool, /data-emphasis/);
});

test('색을 인라인으로 쓰지 않는다 — style 속성·raw hex 0(소비 축 린트가 볼 수 있게 CSS 로만)', () => {
  const html = leadBadgePoolHtml(LEAD_ENGINES.map((e) => ({ engine: e, label: koLabel(e) })));
  assert.doesNotMatch(html, /style=/, '인라인 style 을 쓰면 token-role-lint 소비 축이 조용히 0 대상이 된다');
  assert.doesNotMatch(html, /#[0-9a-fA-F]{3,8}\b/, '인라인 hex 0');
  assert.equal((html.match(/data-engine="/g) || []).length, LEAD_ENGINES.length);
});

test('라벨 이스케이프 — 콘텐츠에서 온 임의 문자열이 마크업을 깨지 않는다', () => {
  const html = leadBadgeHtml({ engine: 'saju', label: '<img src=x onerror=1>' });
  assert.doesNotMatch(html, /<img/);
  assert.match(html, /&lt;img/);
});

test('engine 부재는 던진다 — 색 블록 없는 칩은 조용한 오답이다', () => {
  assert.throws(() => leadBadgeHtml({ label: '오행' }), /engine 이 필요하다/);
  assert.throws(() => leadBadgeHtml({ engine: '  ', label: '오행' }), /engine 이 필요하다/);
});

test('★조사 — 받침에 따라 이/가가 갈린다(컴프 13d 474 "별자리가 먼저" 바이트 일치)', () => {
  const tpl = at(KO_I18N, LEAD_BADGE_SUFFIX_KEY);
  const say = (e) => koLabel(e) + leadBadgeSuffix({ label: koLabel(e), template: tpl, locale: 'ko' });
  assert.equal(say('starsign'), '별자리가 먼저', '컴프 전사');
  assert.equal(say('saju'), '사주가 먼저');
  assert.equal(say('numerology'), '수비학이 먼저', '받침 O → 이(하드코딩 시절 "수비학가" 였다)');
  assert.equal(say('element'), '오행이 먼저', '받침 O → 이(하드코딩 시절 "오행가" 였다)');
});

test('조사 — vi 는 접미 원문 그대로(ko 조사·마커가 새지 않는다)', () => {
  const tpl = at(VI_I18N, LEAD_BADGE_SUFFIX_KEY);
  const out = leadBadgeSuffix({ label: at(VI_I18N, LEAD_ENGINE_LABEL_KEY.element), template: tpl, locale: 'vi' });
  assert.equal(out, tpl);
  assert.doesNotMatch(out, /이\/가/);
  assert.equal(engineJosa('Ngũ hành', 'vi'), '', 'ko 가 아니면 조사를 만들지 않는다');
  assert.equal(engineJosa('', 'ko'), '', '앞 글자가 없으면 받침을 알 수 없다 → 버린다');
});

/**
 * ★i18n 값에 선행 슬롯 템플릿을 두지 않는다 — `"{JOSA} 먼저"` 로 뒀더니
 * `tools/comp-block-coverage.mjs templateKeys` 가 컴프 앵커 `"오늘은 먼저"`(3c)를 이 키의
 * **정확 일치로 오분류**했다(정규화 4→3 실측). 되돌아가지 않게 잠근다.
 */
test('★i18n 접미 값에 슬롯이 없다 — 앵커 매처 오분류 재발 방지', () => {
  for (const j of [KO_I18N, VI_I18N]) {
    const v = at(j, LEAD_BADGE_SUFFIX_KEY);
    assert.doesNotMatch(v, /\{[^}]*\}/, `선행 슬롯 템플릿 금지 ⟨${v}⟩`);
  }
});

test('★{ENGINE} 슬롯 — ko line.context 12셀이 전부 해소되고 조사 마커가 남지 않는다', () => {
  let cells = 0;
  for (const e of LEAD_ENGINES) {
    for (const raw of KO_LEAD.line.context[e]) {
      cells += 1;
      assert.ok(raw.includes(ENGINE_SLOT), `${e}: 엔진명 하드코딩 잔존 ⟨${raw}⟩`);
      const out = fillEngineName(raw, koLabel(e), 'ko');
      assert.doesNotMatch(out, /\{ENGINE\}/, out);
      assert.doesNotMatch(out, /이\/가/, `조사 마커 잔존 ⟨${out}⟩`);
      assert.ok(out.includes(koLabel(e)), out);
    }
  }
  assert.equal(cells, LEAD_ENGINES.length * 3, `검사 대상 ${cells}셀`);
});

test('★뮤테이션 대조 — 하드코딩 셀(옛 버그 형태)을 넣으면 위 검사가 실제로 잡는다', () => {
  const buggy = '수비학가 본 것 가운데 오늘 고르신 상황에 닿는 쪽만 남겼어요.';
  assert.ok(!buggy.includes(ENGINE_SLOT), '슬롯 부재를 잡아야 한다');
  // 그리고 슬롯 없이 해소하면 조사가 영원히 틀린 채로 통과한다 — 그게 고친 결함이다.
  assert.equal(fillEngineName(buggy, '수비학', 'ko'), buggy);
});

test('엔진 표시명 중복 0 — 배지 텍스트가 서로 구별된다', () => {
  const labels = LEAD_ENGINES.map(koLabel);
  assert.equal(new Set(labels).size, labels.length, labels.join('/'));
});
