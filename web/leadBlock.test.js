/**
 * DW-2R R1 W3 **C3 + C5-b** — 리드 블록 배선 잠금.
 *
 * ⚠️ **이 테스트가 보는 것 / 안 보는 것**(상위 조항 — 관측 대상을 먼저 적는다):
 *
 *   본다   · 콘텐츠 팩(`content/ko/lead.json`) 실셀로 조립한 **데이터**(문자열 필드).
 *          · `todayHtml()` 이 내는 **HTML 문자열의 순서**(컴프 13d ①②③④ + 하단 풀 섹션).
 *          · `web/app.js` 소스에서 **`whyFoldFor` 호출부가 `variant` 를 넘기는 위치**(정적 · C3-3).
 *          · 생시 유무에 따른 **풀 길이와 도달 가능 셀**(전수 격자 · C5-b).
 *
 *   안 본다 · 브라우저에 실제로 그려진 픽셀/레이아웃(Playwright 소관 — `_workspace/w3-*.png`).
 *          · 문장의 **의미**가 그날 규칙과 맞는지(사람·골든 린트 소관 · `ritual-lint.mjs:40-41` 동일 한계).
 *          · vi 실렌더(조사 경로는 ko 전용 · vi 는 오염 0 까지만).
 *          · `hasHour` 를 호출부가 정말 `typeof === 'number'` 로 계산했는지 — boolean 계약까지다
 *            (그 계산은 `web/app.js` 정적 테스트 T-H4 가 소스로 본다).
 */
import { test } from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import { fileURLToPath } from 'node:url';
import { dirname, join, normalize } from 'node:path';

import { buildLead, leadHeroCells, reasonLinePool } from './leadBlock.js';
import { buildCellReasonIndex, reasonOfText, soloReasonSource, LEAD_REASON } from './reasonSource.js';
import { leadEngine, LEAD_ENGINES } from '../engine/lead.js';
import { hashSeed, withSituation } from '../engine/seed.js';
import { todayHtml } from './screens/today.js';

const ROOT = normalize(join(dirname(fileURLToPath(import.meta.url)), '..'));
const PACK = JSON.parse(readFileSync(join(ROOT, 'content', 'ko', 'lead.json'), 'utf8'));

/** i18n 대신 **키를 그대로 돌려주는** 주입 t — 라벨 문자열이 아니라 배선을 잰다. */
const tKey = (k) => k;
/** 조사 검증용 실라벨 t(ko 4종만 · `i18n/ko.json` 값과 같은 문자열). */
const KO_LABEL = { saju: '사주', numerology: '수비학', starsign: '별자리', element: '오행' };
const tKo = (k) => {
  const m = /^badge\.engine\.(\w+)$/.exec(k);
  if (m) return KO_LABEL[m[1]] || m[1];
  if (k === 'signal.lead.badgeSuffix') return '먼저';
  if (k === 'signal.lead.poolCaption') return '그날그날 먼저 말을 거는 쪽이 달라져요';
  return k;
};

/** 고정 격자 — `tools/lead-sim.mjs BIRTHS` 재사용(난수 0 · 바꾸면 과거 인용이 무효가 된다). */
const BIRTHS = [
  '1988-01-15', '1990-03-03', '1991-07-29', '1993-05-21', '1995-11-08', '1997-02-14',
  '1999-09-30', '2000-12-25', '2002-04-06', '2004-06-18', '2006-10-11', '2008-08-08',
];
const YEAR = 2026;
const days = (n = 365) =>
  Array.from({ length: n }, (_, i) => new Date(Date.UTC(YEAR, 0, 1 + i)).toISOString().slice(0, 10));

/* ═══════════════════════════ T1~T3 · 배지 ↔ 이유 구조 일치 ═══════════════════ */

test('T1 왕복 — hero 전 셀이 자기 reason 으로 되짚힌다(절대수)', () => {
  const cells = leadHeroCells(PACK);
  const index = buildCellReasonIndex(cells);
  let ok = 0;
  for (const c of cells) if (reasonOfText(index, c.text) === c.reason) ok += 1;
  assert.equal(cells.length, 34, 'hero 셀 총수(변하면 아래 수치 인용을 같이 고쳐라)');
  assert.equal(ok, cells.length, `왕복 ${ok}/${cells.length}`);
});

test('T2 배지 ↔ 이유 — 12 births × 365일 격자 전량 일치(절대수)', () => {
  const index = buildCellReasonIndex(leadHeroCells(PACK));
  let n = 0;
  let ok = 0;
  for (const birth of BIRTHS) {
    for (const date of days()) {
      n += 1;
      const lead = buildLead({ pack: PACK, birth, date, t: tKey });
      const src = soloReasonSource({ index, heroText: lead.heroText, hasContext: false });
      if (src === LEAD_REASON[lead.engine] && src === lead.reason) ok += 1;
    }
  }
  assert.equal(n, 12 * 365);
  assert.equal(ok, n, `배지-이유 일치 ${ok}/${n}`);
});

test('T3 유일성 — hero 텍스트 중복 0 · 부분문자열 쌍 0(절대수)', () => {
  const texts = leadHeroCells(PACK).map((c) => c.text);
  assert.equal(new Set(texts).size, texts.length, '중복 텍스트');
  let pairs = 0;
  let sub = 0;
  for (let i = 0; i < texts.length; i += 1) {
    for (let j = 0; j < texts.length; j += 1) {
      if (i === j) continue;
      if (i < j) pairs += 1;
      if (texts[i].includes(texts[j])) sub += 1;
    }
  }
  assert.equal(pairs, (texts.length * (texts.length - 1)) / 2, '검사 쌍 수');
  assert.equal(sub, 0, `부분문자열 쌍 ${sub}/${pairs}`);
});

test('T4 뮤테이션 대조 — T1/T2 가 실제로 검출한다(고치기 전 FAIL 을 보인다)', () => {
  // (1) 셀 하나의 reason 을 바꾸면 왕복이 깨진다.
  const clone = JSON.parse(JSON.stringify(PACK));
  clone.hero.starsign[0].reason = 'element';
  const idxA = buildCellReasonIndex(leadHeroCells(clone));
  // 격자에서 **실제로 starsign 이 리드인 날**을 찾아 쓴다(날짜를 손으로 박으면 규칙 우선순위에
  // 걸린다 — 첫 시도에 2026-01-03 을 "주말"로 골랐다가 monthStart(d<=3)가 먼저 이겨 실패했다).
  let hit = null;
  for (const birth of BIRTHS) {
    for (const date of days()) if (leadEngine(birth, date).engine === 'starsign') { hit = { birth, date }; break; }
    if (hit) break;
  }
  assert.ok(hit, '격자에 starsign 리드일이 있다');
  const leadA = buildLead({ pack: clone, birth: hit.birth, date: hit.date, t: tKey });
  assert.equal(leadA.engine, 'starsign');
  const bad = clone.hero.starsign.filter((c) => reasonOfText(idxA, c.text) !== LEAD_REASON.starsign);
  assert.equal(bad.length, 1, '주입한 1셀이 정확히 검출된다');

  // (2) 두 엔진에 같은 텍스트를 넣으면 유일성이 깨진다(역인덱스가 다른 엔진으로 샌다).
  const clone2 = JSON.parse(JSON.stringify(PACK));
  clone2.hero.element[0].text = clone2.hero.starsign[0].text;
  const texts2 = leadHeroCells(clone2).map((c) => c.text);
  assert.notEqual(new Set(texts2).size, texts2.length, '중복 텍스트가 검출된다');
  const idx2 = buildCellReasonIndex(leadHeroCells(clone2));
  assert.equal(reasonOfText(idx2, clone2.hero.element[0].text), 'zodiac', '먼저 색인된 엔진이 이긴다(오염)');

  // 원본은 0 이다(같은 커밋에서 전후를 보인다).
  const idx0 = buildCellReasonIndex(leadHeroCells(PACK));
  const bad0 = leadHeroCells(PACK).filter((c) => reasonOfText(idx0, c.text) !== c.reason);
  assert.equal(bad0.length, 0);
});

test('T5 context 우선 — 칩이 있으면 상단 줄도 line.context 에서 나온다(같은 엔진)', () => {
  const birth = '1993-05-21';
  const date = '2026-03-17';
  const base = buildLead({ pack: PACK, birth, date, t: tKo });
  const ctx = buildLead({ pack: PACK, birth, date, hasContext: true, t: tKo });
  assert.equal(base.engine, ctx.engine, '배지(엔진)는 칩과 무관하게 고정');
  const label = KO_LABEL[ctx.engine];
  const ctxPool = PACK.line.context[ctx.engine].map((s) => s.split('{ENGINE}').join(label));
  // 조사 해소 뒤 문자열이므로 마커를 뺀 앞부분으로 대조한다(해소 로직은 particles 소관).
  assert.ok(
    ctxPool.some((s) => ctx.reasonLine.startsWith(s.split('이/가')[0])),
    `context 풀에서 나와야 한다: ${ctx.reasonLine}`
  );
  const src = soloReasonSource({ index: buildCellReasonIndex(leadHeroCells(PACK)), heroText: ctx.heroText, hasContext: true });
  assert.equal(src, 'context');
});

/* ═══════════════════════════ salt 격리 · 상황 분기 ═══════════════════════════ */

test('salt — `lead:` 접두는 신규 네임스페이스이고 무상황이면 바이트 동일', () => {
  assert.equal(withSituation('lead:hero:saju:1993-05-21:2026-05-21', ''), 'lead:hero:saju:1993-05-21:2026-05-21');
  assert.equal(
    withSituation('lead:hero:saju:1993-05-21:2026-05-21', 'bored'),
    'lead:hero:saju:1993-05-21:2026-05-21:sit:bored'
  );
  // 기존 스트림 미소비 실증: engine/lead.js 는 `…:lead` **접미**를 쓴다(접두 lead: 와 다른 문자열).
  assert.notEqual(hashSeed('1993-05-21:2026-05-21:lead'), hashSeed('lead:hero:saju:1993-05-21:2026-05-21'));
});

test('상황 — 배지는 고정, 히어로 문장은 칩 따라 갈린다(죽은 컨트롤 반증)', () => {
  const birth = '1993-05-21';
  const date = '2026-03-17';
  const a = buildLead({ pack: PACK, birth, date, situation: '', t: tKey });
  const b = buildLead({ pack: PACK, birth, date, situation: 'bored', t: tKey });
  const c = buildLead({ pack: PACK, birth, date, situation: 'work', t: tKey });
  assert.equal(a.engine, b.engine);
  assert.equal(a.engine, c.engine);
  const distinct = new Set([a.heroText, b.heroText, c.heroText]);
  assert.ok(distinct.size >= 2, `3상황 히어로가 전부 같으면 칩이 죽은 컨트롤이다: ${[...distinct].length}`);
});

test('결정론 — 같은 입력 100회 동일', () => {
  const first = JSON.stringify(buildLead({ pack: PACK, birth: '1990-03-03', date: '2026-07-04', situation: 'bored', t: tKo }));
  for (let i = 0; i < 100; i += 1) {
    assert.equal(
      JSON.stringify(buildLead({ pack: PACK, birth: '1990-03-03', date: '2026-07-04', situation: 'bored', t: tKo })),
      first
    );
  }
});

test('graceful — 팩 null / 빈 hero 풀이면 null(히어로를 바꾸지 않는다)', () => {
  assert.equal(buildLead({ pack: null, birth: '1993-05-21', date: '2026-05-21', t: tKey }), null);
  const empty = JSON.parse(JSON.stringify(PACK));
  for (const e of LEAD_ENGINES) empty.hero[e] = [];
  assert.equal(buildLead({ pack: empty, birth: '1993-05-21', date: '2026-05-21', t: tKey }), null);
});

/* ═══════════════════════════ C5-b · 생시 조건 풀 ═════════════════════════════ */

const HOUR_CELL = PACK.line.identityHour.saju[0];

test('C5-b (a) 생시 없음 — identity 풀 5 · 조건 셀이 **전수 격자에서 0회**', () => {
  assert.equal(PACK.line.identity.saju.length, 5, 'base 풀 길이(변하면 아래 수치 인용을 고쳐라)');
  const p = reasonLinePool(PACK, {
    engine: 'saju', rule: null, birth: '1993-05-21', date: '2026-05-21', hasContext: false, hasHour: false,
  });
  assert.equal(p.pool.length, 5);
  assert.equal(p.kind, 'identity');

  // 전수 격자 — 어떤 (birth,date,situation) 조합에서도 그 셀이 안 나온다.
  let n = 0;
  let leaked = 0;
  for (const birth of BIRTHS) {
    for (const date of days()) {
      for (const situation of ['', 'bored', 'work']) {
        n += 1;
        const lead = buildLead({ pack: PACK, birth, date, situation, hasHour: false, t: tKo });
        if (lead && lead.reasonLine === HOUR_CELL) leaked += 1;
      }
    }
  }
  assert.equal(n, 12 * 365 * 3);
  assert.equal(leaked, 0, `생시 미입력자에게 조건 셀 노출 ${leaked}/${n}`);
});

test('C5-b (b) 생시 있음 — 풀 6 · 조건 셀이 실제로 도달한다', () => {
  const p = reasonLinePool(PACK, {
    engine: 'saju', rule: null, birth: '1993-05-21', date: '2026-05-21', hasContext: false, hasHour: true,
  });
  assert.equal(p.pool.length, 6, 'base 5 + 조건 1');
  assert.equal(p.pool[5], HOUR_CELL, '조건 셀은 **뒤에** append 된다(base 인덱스 보존은 아니다 — 길이가 밀린다)');

  let reached = 0;
  let n = 0;
  for (const birth of BIRTHS) {
    for (const date of days()) {
      n += 1;
      const lead = buildLead({ pack: PACK, birth, date, hasHour: true, t: tKo });
      if (lead && lead.reasonLine === HOUR_CELL) reached += 1;
    }
  }
  assert.ok(reached > 0, `조건 셀 도달 ${reached}/${n} — 0 이면 집필해 놓고 안 열리는 셀이다`);
});

test("C5-b 'unknown'·null 은 append 하지 않는다(호출부 boolean 계약)", () => {
  // 모듈은 boolean 만 받는다 — falsy 는 전부 미append.
  for (const v of [false, null, undefined, 0, '']) {
    const p = reasonLinePool(PACK, {
      engine: 'saju', rule: null, birth: '1993-05-21', date: '2026-05-21', hasContext: false, hasHour: v,
    });
    assert.equal(p.pool.length, 5, `hasHour=${JSON.stringify(v)}`);
  }
});

test('C5-b (c) 같은 사용자·같은 상태 반복 = 동일(결정론) · 상태가 바뀌면 문장이 바뀔 수 있다', () => {
  const args = { pack: PACK, birth: '1993-05-21', date: '2026-05-21', t: tKo };
  const off = buildLead({ ...args, hasHour: false });
  const on = buildLead({ ...args, hasHour: true });
  for (let i = 0; i < 50; i += 1) {
    assert.equal(buildLead({ ...args, hasHour: false }).reasonLine, off.reasonLine);
    assert.equal(buildLead({ ...args, hasHour: true }).reasonLine, on.reasonLine);
  }
  // ★A1 표준 문구: 풀 길이 5↔6 은 `seed % len` 인덱스를 통째로 민다. **"기존 문장 보존"이 아니다.**
  //   여기서는 "바뀔 수 있다"만 단정한다(특정 날짜가 반드시 바뀐다고 쓰면 격자 의존 주장이 된다).
  let changed = 0;
  for (const birth of BIRTHS) {
    for (const date of days()) {
      const a = buildLead({ pack: PACK, birth, date, hasHour: false, t: tKo });
      const b = buildLead({ pack: PACK, birth, date, hasHour: true, t: tKo });
      if (a.reasonLine !== b.reasonLine) changed += 1;
    }
  }
  assert.ok(changed > 0, `생시 입력이 이유 줄을 바꾸는 날 ${changed}/${12 * 365}`);
});

test('C5-b 조건 풀은 rule/context 분기에는 끼지 않는다', () => {
  const rule = reasonLinePool(PACK, {
    engine: 'saju', rule: 'birthdayNear', birth: '1993-05-21', date: '2026-05-21', hasContext: false, hasHour: true,
  });
  assert.equal(rule.kind, 'rule');
  assert.equal(rule.pool.length, PACK.line.rule.birthdayNear.length);
  const ctx = reasonLinePool(PACK, {
    engine: 'saju', rule: null, birth: '1993-05-21', date: '2026-05-21', hasContext: true, hasHour: true,
  });
  assert.equal(ctx.kind, 'context');
  assert.equal(ctx.pool.length, PACK.line.context.saju.length);
});

/* ═══════════════════════════ 조사(助詞) ═════════════════════════════════════ */

test('조사 — 라벨 받침에 따라 이/가 가 갈린다(신규 로직 0 · particles 재사용)', () => {
  const got = {};
  for (const birth of BIRTHS) {
    for (const date of days()) {
      const lead = buildLead({ pack: PACK, birth, date, locale: 'ko', t: tKo });
      got[lead.engine] = lead.badgeSuffix;
    }
  }
  assert.deepEqual(got, { saju: '가 먼저', numerology: '이 먼저', starsign: '가 먼저', element: '이 먼저' });
});

test('조사 — 이유 줄에 마커·슬롯이 남지 않는다(context 12셀 전수)', () => {
  for (const engine of LEAD_ENGINES) {
    for (const raw of PACK.line.context[engine]) {
      assert.ok(raw.includes('{ENGINE}'), `context 셀은 슬롯을 쓴다: ${raw}`);
    }
  }
  let n = 0;
  for (const birth of BIRTHS) {
    for (const date of days(30)) {
      const lead = buildLead({ pack: PACK, birth, date, hasContext: true, locale: 'ko', t: tKo });
      n += 1;
      assert.ok(!lead.reasonLine.includes('{ENGINE}'), lead.reasonLine);
      assert.ok(!lead.reasonLine.includes('이/가'), lead.reasonLine);
    }
  }
  assert.equal(n, 12 * 30);
});

/* ═══════════════════════════ C3-1 · DOM 순서(컴프 13d) ══════════════════════ */

const CTX = {
  score: 61, band: 'mid', bandLabel: '보통', fragment: '구 총운 문장입니다.',
  weekdayCaption: '5월 21일 목요일', counts: { wood: 1, fire: 2, earth: 1, metal: 2, water: 2 },
  balanceWord: '안정적', balanceSub: '부제', wheelTitle: '오행 밸런스', wheelHub: '균형',
  meet: null, meetEmptyLabel: '빈 상태', directionChip: '동쪽', placeChips: [], timeChip: '오후 2–4시',
  mindsetBody: '생각', lucky: { color: '남색', number: '3', menu: '카레' }, ment: '멘트', copyLabel: '복사',
};

test('C3-1 DOM 순서 — ① 배지 ② 이유 ③ h1 ④ 본문, 그 뒤 점수 행', () => {
  const lead = buildLead({ pack: PACK, birth: '1993-05-21', date: '2026-05-21', locale: 'ko', t: tKo });
  const html = todayHtml({ ...CTX, lead });
  const at = (s) => {
    const i = html.indexOf(s);
    assert.notEqual(i, -1, `없다: ${s}`);
    return i;
  };
  const iEyebrow = at(CTX.weekdayCaption);
  const iBadge = at('class="lead-badge-row"');
  const iReason = at('class="lead-reason"');
  const iHero = at('data-anchor="hero"');
  const iBody = at(CTX.fragment);
  const iScore = at('font-size:54px');
  assert.ok(iEyebrow < iBadge, '날짜 eyebrow 는 존치하고 배지 위다(가정 D1)');
  assert.ok(iBadge < iReason, '① 배지 → ② 이유');
  assert.ok(iReason < iHero, '② 이유 → ③ 히어로(히어로 밑이 아니다 · 컴프 확정 2)');
  assert.ok(iHero < iBody, '③ 히어로 → ④ 본문');
  assert.ok(iBody < iScore, '④ 본문 → 점수 행(가정 D3)');
  assert.ok(html.includes(lead.heroText), '히어로 h1 = 리드 셀');
  assert.ok(html.includes('font-size:27px'), 'h1 27px 유지(가정 D2)');
});

test('C3-1 풀 — 후보 4칩 · 활성 표시 없음 · 히어로와 중복이 사양', () => {
  const lead = buildLead({ pack: PACK, birth: '1993-05-21', date: '2026-05-21', locale: 'ko', t: tKo });
  const html = todayHtml({ ...CTX, lead });
  const pool = html.slice(html.indexOf('class="lead-pool'));
  const chips = pool.slice(0, pool.indexOf('element balance donut'));
  assert.equal((chips.match(/class="lead-badge" data-engine=/g) || []).length, 4, '풀 칩 4개');
  assert.equal((chips.match(/data-emphasis="true"/g) || []).length, 0, '풀에는 강조(활성) 표시가 없다');
  // 히어로 배지는 emphasis 하나뿐 — 그 외 바이트 동일(워크오더 :155-156).
  assert.equal((html.match(/data-emphasis="true"/g) || []).length, 1);
  assert.ok(chips.includes(`data-engine="${lead.engine}"`), '히어로와 같은 엔진이 풀에도 있다(중복이 사양)');
  // 하단 블록 위치: 히어로 그룹 뒤 · 오행 도넛 앞.
  assert.ok(html.indexOf('class="lead-pool') > html.indexOf('font-size:54px'));
  assert.ok(html.indexOf('class="lead-pool') < html.indexOf('element balance donut'));
});

test('C3-1 lead 부재 — 리드 노드 0 · 히어로는 종전 총운(팩 404 graceful)', () => {
  const html = todayHtml({ ...CTX, lead: null });
  assert.ok(!html.includes('lead-badge'), '배지 없음');
  assert.ok(!html.includes('lead-pool'), '풀 없음');
  assert.ok(!html.includes('lead-reason'), '이유 줄 없음');
  assert.ok(html.includes(CTX.fragment), '히어로 = 구 총운');
  assert.ok(html.includes('margin:0 0 18px'), 'h1 여백은 현행과 동일');
});

test('C3-1 esc — 라벨/문장이 HTML 로 새지 않는다', () => {
  const evil = { engine: 'saju', badgeLabel: '<img src=x>', badgeSuffix: '<b>', reasonLine: '<script>',
    heroText: '히어로', poolCaption: '<i>', pool: [{ engine: 'saju', label: '<u>' }] };
  const html = todayHtml({ ...CTX, lead: evil });
  for (const bad of ['<img', '<b>', '<script', '<i>', '<u>']) assert.ok(!html.includes(bad), bad);
});

/* ═══════════════════════════ C3-2 / C3-3 · 호출부 계약(정적) ════════════════ */

const APP = readFileSync(join(ROOT, 'web', 'app.js'), 'utf8');

/**
 * `whyFoldFor({ … })` 호출을 **중괄호 균형**으로 잘라 낸다.
 *
 * ★ `tools/reason-reach.mjs:126 variantWiring` 은 `\{([\s\S]{0,400}?)\}\)` 비탐욕 매처라
 *   **중첩 객체/호출에서 먼저 닫히는 `})` 에 걸려 인자를 잘라 먹는다**(실측: 6f 호출은
 *   `source: soloReasonSource({…})` 때문에 `seedKey` 부터가 관측 밖이었다).
 *   거기 뒤에 `variant` 를 놓으면 그 도구는 못 본다 — **이 테스트는 그 창을 넓혀서 본다.**
 *   (도구 자체 수정은 다른 작업자가 쥔 파일이라 하지 않았다 — 린트 결함으로 등재만 한다.)
 */
function whyCalls(src) {
  const out = [];
  const RE = /whyFoldFor\(\{/g;
  let m;
  while ((m = RE.exec(src))) {
    let depth = 1;
    let i = m.index + m[0].length;
    for (; i < src.length && depth > 0; i += 1) {
      if (src[i] === '{') depth += 1;
      else if (src[i] === '}') depth -= 1;
    }
    const args = src.slice(m.index + m[0].length, i - 1);
    out.push({ at: m.index, args, hasVariant: /\bvariant\s*:/.test(args) });
  }
  return out;
}

test('C3-3 계약 — `variant` 를 넘기는 whyFoldFor 호출은 **1곳뿐**이고 today 분기 안이다', () => {
  const calls = whyCalls(APP);
  assert.equal(calls.length, 5, '호출 총수(1d·3b·2인·6f·보드 — 변하면 이 수를 같이 고쳐라)');
  const withVariant = calls.filter((c) => c.hasVariant);
  assert.equal(withVariant.length, 1, `variant 전달 ${withVariant.length}곳`);
  assert.ok(/source:\s*todaySource/.test(withVariant[0].args), 'variant 를 받는 호출의 source 는 리드 기반이다');

  // 위치 증명 — work 분기의 append 보다 **뒤**(= else 분기 안)에서 일어난다.
  const workAppend = APP.indexOf('resultSlot.append(...[recentNote, whyFold, save, tomorrowNote]');
  assert.notEqual(workAppend, -1, '3b append 앵커');
  assert.ok(withVariant[0].at > workAppend, 'variant 호출은 work 분기 뒤(= today else 분기)');

  // 3b 호출은 variant 를 **쓰지 않는다**(문자열 부재로 단정 — 미전달 = base = 바이트 동일).
  const workCall = calls.find((c) => c.at < workAppend && /source:\s*discoverySource/.test(c.args));
  assert.ok(workCall, '3b(회사) 호출을 찾는다');
  assert.equal(workCall.hasVariant, false, '3b 는 variant 미전달');

  // 6f(그사람)·3d 보드(host) 도 미전달 — variant 를 가진 호출이 하나뿐이라는 위 단정의 구체형.
  //   ★ 인자 **내용**으로 호출을 특정한다. 처음엔 앞줄(`const curiousWhy = …`)의 오프셋으로
  //     찾으려다 실패했다 — 매칭 오프셋은 `whyFoldFor(` 자리라 선언부보다 뒤에 있다.
  for (const [label, needle] of [
    ['6f 그사람', /seedKey:\s*`curious:/],
    ['3d 보드(host)', /source:\s*BOARD_REASON_SOURCE/],
  ]) {
    const owner = calls.find((c) => needle.test(c.args));
    assert.ok(owner, `호출 매칭: ${label}`);
    assert.equal(owner.hasVariant, false, `${label} 는 variant 미전달`);
  }

  // 보드 guest(web/join.js) — 별 파일이라 위 스캔이 원리적으로 못 본다. 따로 센다.
  const JOIN = readFileSync(join(ROOT, 'web', 'join.js'), 'utf8');
  const joinCalls = whyCalls(JOIN);
  assert.equal(joinCalls.length, 1, 'join.js whyFoldFor 호출 수');
  assert.equal(joinCalls.filter((c) => c.hasVariant).length, 0, 'guest 보드도 variant 미전달');
});

test('C3-2 스코프 — 리드 계산은 today(else) 분기 안에서만 일어난다', () => {
  const workAppend = APP.indexOf('resultSlot.append(...[recentNote, whyFold, save, tomorrowNote]');
  // 호출 형태로 센다 — `buildLead(` 만 보면 JSDoc 의 언급까지 세고(실측 2건), `const hasHour =`
  // 만 보면 리포트 티저의 동명 지역 변수(`web/app.js:5165`)까지 센다. **매처를 좁힌 이유를 적어 둔다.**
  for (const token of ['buildLead({', 'leadHeroCells(', "const hasHour = typeof getSelfBirthHour() === 'number';"]) {
    const idx = [...APP.matchAll(new RegExp(token.replace(/[.*+?^${}()|[\]\\]/g, '\\$&'), 'g'))].map((m) => m.index);
    assert.equal(idx.length, 1, `${token} 사용 1회`);
    assert.ok(idx[0] > workAppend, `${token} 은 work 분기 뒤(today else)에 있다`);
  }
  // buildTodayCtx 만 lead 를 받는다(buildWorkCtx 미전달).
  assert.ok(/buildTodayCtx\(\{[^}]*lead[^}]*\}\)/.test(APP), 'buildTodayCtx 가 lead 를 받는다');
  assert.ok(!/buildWorkCtx\([^)]*lead/.test(APP), 'buildWorkCtx 는 lead 를 받지 않는다');
});

test('C3-2 memo 키 — 상황 + 생시 유무 + 팩 버전이 들어간다(옛 렌더 잔존 방지)', () => {
  // 키가 여러 줄 템플릿 리터럴 + `+` 연결이라 **첫 백틱 덩어리만 보면 절반을 놓친다**(실측).
  // → `memo(` 부터 콜백 화살표까지의 **원문 구간 전체**를 본다.
  const start = APP.indexOf('memo(\n            `lead:');
  assert.notEqual(start, -1, 'lead memo 호출을 찾는다');
  const key = APP.slice(start, APP.indexOf('() =>', start));
  for (const part of ['${birth}', '${date}', 'situationCacheKeyPart(effectiveSituation)', "hasHour ? 'h'", '${language}']) {
    assert.ok(key.includes(part), `memo 키에 ${part} 가 없다`);
  }
});

test('C5-b 호출부 — hasHour 는 **정수일 때만** true(값은 안 넘긴다)', () => {
  assert.ok(/const hasHour = typeof getSelfBirthHour\(\) === 'number';/.test(APP), 'boolean 산출식');
  // 생시 **값**이 leadBlock 으로 들어가는 경로가 없다.
  const call = /buildLead\(\{([\s\S]*?)\}\)/.exec(APP);
  assert.ok(call, 'buildLead 호출');
  assert.ok(!/getSelfBirthHour\(\)/.test(call[1]), 'buildLead 인자에 생시 값 없음');
  assert.ok(/hasHour,/.test(call[1]), 'boolean 만 주입');
});
