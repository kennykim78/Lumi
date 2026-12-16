import {beforeViFill} from '../tools/measure/0488-vi-fill-copy.mjs';
/**
 * 리포트 면 **글자 축** 잠금 — 판정 `0309` §3 3-a(★옷·마크업은 3-b · 이 시험은 글자만 본다).
 *
 * ★**대조군은 전부 문서다**(상수 ⑩ · ⛔구현을 베끼지 않는다):
 *   · W1 문장 13 = 판정 `0309` §2-3 표의 「바꿀 글자」 칸을 **이 시험이 직접** 읽는다
 *     (⛔생성 사슬 `0295-pack-amend` 의 파서를 안 부른다 — 부르면 같은 코드로 같은 답이다).
 *   · W2 층 머리 = 같은 판정 §2-2 표 + §8-2 정정 줄(「관계」)을 읽는다.
 *   · W3 십성 10 · 십이운성 12 = 04장 §2 표 · §3 줄과 그 절의 `키(ASCII…)` 줄을 읽는다.
 *   · W4 조사 = `0301-josa` 의 받침 자(그 자는 **판정 규칙**이지 이 글자의 사본이 아니다) + 양성 대조.
 *   · W5 금지어 「판단」「정밀도」「年柱」 = 층 머리 글자 안에 0.
 *
 * ⚠️★**이 자가 못 보는 것**: 글자가 **화면에 나오는지**(3-b 옷 · 「가리키는 문장 ↔ 부품」 잠금 소관) ·
 *   글자가 **좋은지**(감독 자리) · vi 번역(B8 · 패리티는 contract 가 본다).
 */
import test from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync, readdirSync } from 'node:fs';
import { fileURLToPath } from 'node:url';
import { dirname, join, normalize } from 'node:path';
import { SIPSEONG_KEYS } from '../engine/sipseong.js';
import { TWELVE_STAGE_KEYS } from '../engine/twelveStages.js';
import { check as josa } from '../tools/measure/0301-josa.mjs';
import { beforeCopy113m } from '../tools/measure/0478-copy113m-copy.mjs';

const ROOT = normalize(join(dirname(fileURLToPath(import.meta.url)), '..'));
const read = (p) => readFileSync(join(ROOT, p), 'utf8');
const SUP = '.Lumi_doc/supervisor';
const ORDER = read(`${SUP}/${readdirSync(join(ROOT, SUP)).find((f) => f.startsWith('0309-order-'))}`);
const CH04 = read('.Lumi_doc/spec-v2/04-natal-data-model.md');
/** ⛔로더를 안 거친다 — 디스크 바이트가 대조 대상이다. */
const REPORT = JSON.parse(read('content/ko/_v2/report.json'));
const GANJI = JSON.parse(read('content/ko/_v2/ganji.json'));
const KO = JSON.parse(read('i18n/ko.json')).v2steps;
const VI = beforeViFill('i18n/vi.json', JSON.parse(read('i18n/vi.json'))).v2steps;

/** 마크다운 서식을 벗긴다 — 백틱 · 굵게. */
const bare = (s) => String(s).replace(/[`*]/g, '').trim();

/**
 * ★절 머리(`### 2-3.`)부터 **첫 표 하나**를 읽는다 — 머리 줄 · 가름 줄을 빼고 칸 배열을 준다.
 * ⛔못 찾으면 터진다(빈 표로 초록 금지).
 */
function tableUnder(md, heading) {
  const lines = md.split('\n');
  const at = lines.findIndex((l) => l.startsWith(heading));
  assert.ok(at >= 0, `★판정에 「${heading}」 절이 없다 — 문서가 움직였다`);
  const rows = [];
  let seen = false;
  for (const l of lines.slice(at + 1)) {
    if (l.startsWith('#')) break;
    if (l.startsWith('|')) { seen = true; rows.push(l); continue; }
    if (seen) break;
  }
  assert.ok(rows.length > 2, `★「${heading}」 아래 표가 비었다`);
  return rows.slice(2).map((l) => l.split('|').slice(1, -1).map((c) => c.trim()));
}

/** §2-3 바꿈표 — `{key, now, next}`. */
function swapTable() {
  return tableUnder(ORDER, '### 2-3.').map(([k, now, next]) => ({ key: bare(k), now: bare(now), next: bare(next) }));
}

/**
 * §2-2 층 머리 + §8-2 정정 — `{slot, head, subs}`. `head === null` = 머리 줄 없음.
 * ★칸 글자에서 괄호 풀이(`(⛔「판단」)` 등)를 걷고, `· 기둥 이름 …` · `· 줄 이름 …` 을 아래 이름으로 가른다.
 */
function headTable() {
  const rows = tableUnder(ORDER, '### 2-2.').map(([slot, cell]) => {
    const text = bare(cell).replace(/\([^()]*\)/g, '').trim();
    const m = text.match(/^(.+?) · (?:기둥|줄) 이름 (.+)$/);
    const head = m ? m[1].trim() : (text || null);
    const subs = m ? m[2].split('·').map((s) => s.trim()) : [];
    return { slot: bare(slot).replace(/[{}]/g, ''), head, subs, raw: cell };
  });
  /* ★§8-2 정정 — 「`{r_relation}` 층 머리 = **「관계」**」 줄에서 낫표를 집는다(⛔손으로 안 적는다). */
  const fix = ORDER.split('\n').filter((l) => l.includes('`{r_relation}` 층 머리 ='));
  assert.equal(fix.length, 1, `★§8-2 정정 줄이 ${fix.length} — 하나여야 한다`);
  const q = fix[0].match(/「([^「」]+)」/);
  assert.ok(q, '★§8-2 정정 줄에서 낫표를 못 집었다');
  const rel = rows.find((r) => r.slot === 'r_relation');
  assert.ok(rel, '★§2-2 표에 r_relation 행이 없다');
  return { rows: rows.map((r) => (r.slot === 'r_relation' ? { ...r, head: q[1], was: r.head } : r)), fixed: q[1] };
}

/** 층 슬롯 → i18n 키 끝(`r_input` → `input`). */
const layerKey = (slot) => slot.replace(/^r_/, '');

/**
 * ★뒤 판정 `0313 §4` 가 다시 간 리포트 줄 — `{key: 새 글자}`(사슬 끝 · 2026-09-28).
 * 제 눈: 「| `report.」 로 시작하는 줄의 첫 백틱 칸 = 키 · 넷째 칸(「새 글자」) = 글자.
 */
const ORDER_0313 = read(`${SUP}/${readdirSync(join(ROOT, SUP)).find((f) => f.startsWith('0313-order-'))}`);
const LATER = Object.fromEntries(ORDER_0313.split('\n').filter((l) => l.startsWith('| `report.'))
  .map((l) => { const c = l.split('|').slice(1, -1).map((x) => x.trim()); return [c[0].split('`')[1], bare(c[2])]; }));

test('W1 ★★리포트 팩 13문장 == 판정 0309 §2-3 「바꿀 글자」 · 뒤 판정이 다시 간 줄은 사슬 끝과 대조', () => {
  const rows = swapTable();
  assert.equal(rows.length, 13, `★바꿈표가 ${rows.length} 행 — 13 이어야 한다`);
  /* ★`0313 §4` 가 `report.r_precision.gender` 하나를 다시 갈았다(리포트-1 · 거짓 「두 경우」 → 「한 줄뿐」). */
  assert.deepEqual(Object.keys(LATER), ['report.r_precision.gender'], '★0313 이 다시 간 리포트 줄이 그 하나가 아니다');
  const bad = [];
  let later = 0;
  /* 11-3m(0478)이 뒤에 다시 간 줄은 그 층을 되돌린 값으로 0309·0313 사슬과 댄다(현재 값은 0478 시험이 문다). */
  const was = beforeCopy113m('content/ko/_v2/report.json', REPORT);
  for (const r of rows) {
    assert.ok(r.key in REPORT, `★리포트 팩에 없는 키 — ${r.key}`);
    assert.notEqual(r.now, r.next, `★표가 같은 글자를 적었다 — ${r.key}`);
    const want = r.key in LATER ? LATER[r.key] : r.next;
    if (r.key in LATER) { later += 1; assert.notEqual(want, r.next, `★0313 글자가 0309 와 같다 — ${r.key}`); }
    if (was[r.key] !== want) bad.push(`${r.key}: 팩 「${was[r.key]}」 ≠ 표 「${want}」`);
  }
  assert.equal(later, 1, '★사슬 끝 대조가 한 줄이 아니다');
  assert.deepEqual(bad, [], `★팩이 표와 다르다 ${bad.length}/13`);
});

test('W2 ★★층 머리 글자 == 판정 0309 §2-2(+§8-2 「관계」) — 머리 없는 층은 키도 없다', () => {
  const { rows, fixed } = headTable();
  assert.equal(rows.length, 12, `★§2-2 표가 ${rows.length} 행 — 층 12 여야 한다`);
  /* ★정정이 실제로 **다른 글자**를 덮었다(표 그대로면 이 시험은 §8-2 를 안 본 것이다). */
  const rel = rows.find((r) => r.slot === 'r_relation');
  assert.notEqual(rel.was, fixed, '★§8-2 정정이 §2-2 표와 같다 — 정정을 못 읽었다');
  assert.ok(KO.reportLayer && typeof KO.reportLayer === 'object', '★i18n v2steps.reportLayer 가 없다');
  const want = {};
  for (const r of rows) if (r.head) want[layerKey(r.slot)] = r.head;
  assert.equal(Object.keys(want).length, 10, `★머리가 있는 층이 ${Object.keys(want).length} — 10 이어야 한다`);
  assert.deepEqual(KO.reportLayer, want, '★i18n 층 머리가 판정 표와 다르다');
  /* 머리 줄 없는 둘(r_head · r_pin) — 키가 **없어야** 한다. */
  for (const r of rows.filter((x) => !x.head)) {
    assert.equal(layerKey(r.slot) in KO.reportLayer, false, `★머리 없는 층에 키가 있다 — ${r.slot}`);
  }
  /* 기둥 이름 넷 · 줄 이름 넷 — 차례 그대로. */
  const cal = rows.find((r) => r.slot === 'r_calendar');
  const flow = rows.find((r) => r.slot === 'r_flow');
  assert.equal(cal.subs.length, 4, `★기둥 이름이 ${cal.subs.length}`);
  assert.equal(flow.subs.length, 4, `★줄 이름이 ${flow.subs.length}`);
  assert.deepEqual([KO.reportPillar.year, KO.reportPillar.month, KO.reportPillar.day, KO.reportPillar.hour], cal.subs);
  assert.deepEqual([KO.reportFlow.daeun, KO.reportFlow.year, KO.reportFlow.month, KO.reportFlow.day], flow.subs);
  assert.equal(Object.keys(KO.reportPillar).length, 4);
  assert.equal(Object.keys(KO.reportFlow).length, 4);
});

/** 04장 절 안의 `키(ASCII…): \`a b c\`` 줄 — 그 절에서 **처음** 나오는 것. */
function asciiKeys(fromHeading) {
  const lines = CH04.split('\n');
  const at = lines.findIndex((l) => l.startsWith(fromHeading));
  assert.ok(at >= 0, `★04장에 「${fromHeading}」 이 없다`);
  const line = lines.slice(at).find((l) => l.startsWith('키(ASCII'));
  assert.ok(line, `★「${fromHeading}」 뒤에 키(ASCII) 줄이 없다`);
  const m = line.match(/`([a-z ]+)`/);
  assert.ok(m, '★키(ASCII) 줄에서 백틱 목록을 못 읽었다');
  return m[1].trim().split(' ').filter(Boolean);
}

test('W3 ★★십성 10 · 십이운성 12 이름 == 04장 §2 표 · §3 줄(04장을 읽는다)', () => {
  /* 십성 — §2 표 다섯 줄 × (같음 · 다름), 행 우선. */
  const rows = tableUnder(CH04, '## 2. 십성');
  const tenNames = rows.flatMap((r) => [bare(r[1]), bare(r[2])]);
  const tenKeys = asciiKeys('## 2. 십성');
  assert.equal(tenNames.length, 10, `★04장 십성이 ${tenNames.length}`);
  assert.equal(tenKeys.length, 10, `★04장 십성 키가 ${tenKeys.length}`);
  /* ★04장 키 차례가 엔진 키 차례와 같다 — 이름을 엔진 키에 붙이는 근거. */
  assert.deepEqual(tenKeys, [...SIPSEONG_KEYS], '★04장 십성 키 차례가 엔진과 다르다');
  tenKeys.forEach((k, i) => assert.equal(GANJI[`ganji.tenGod.${k}`], tenNames[i], `★십성 ${k} 이 04장과 다르다`));

  /* 십이운성 — §3 「12상태(장생·목욕·…)」 줄. */
  const line = CH04.split('\n').find((l) => l.includes('12상태('));
  assert.ok(line, '★04장에 「12상태(」 줄이 없다');
  const stageNames = line.match(/12상태\(([^)]+)\)/)[1].split('·').map((s) => s.trim());
  const stageKeys = asciiKeys('### 3-2.');
  assert.equal(stageNames.length, 12, `★04장 십이운성이 ${stageNames.length}`);
  assert.deepEqual(stageKeys, [...TWELVE_STAGE_KEYS], '★04장 십이운성 키 차례가 엔진과 다르다');
  stageKeys.forEach((k, i) => assert.equal(GANJI[`ganji.stage.${k}`], stageNames[i], `★십이운성 ${k} 이 04장과 다르다`));

  /* ⛔군더더기 0 — 이 두 무리 키는 정확히 22. */
  const extra = Object.keys(GANJI).filter((k) => /^ganji\.(tenGod|stage)\./.test(k));
  assert.equal(extra.length, 22, `★십성·십이운성 키가 ${extra.length} — 22 여야 한다`);
});

test('W4 ★조사 받침 자 — 바꾼 13문장 · 층 머리가 어긋남 0 (양성 대조 포함)', () => {
  /* 양성 대조 — 자가 살아 있다(「사람는」은 틀렸다). */
  assert.equal(josa('두 사람는 좋아요.').length, 1, '★조사 자가 죽었다 — 명백한 오류를 못 잡는다');
  const texts = [
    ...swapTable().map((r) => ({ where: r.key, text: REPORT[r.key] })),
    ...Object.entries(KO.reportLayer || {}).map(([k, v]) => ({ where: `reportLayer.${k}`, text: v })),
  ];
  assert.ok(texts.length >= 23, `★훑은 글자가 ${texts.length}`);
  const bad = texts.flatMap((t) => josa(t.text).map((h) => `${t.where}: 「${h.word}」 ${h.used}→${h.want}`));
  assert.deepEqual(bad, []);
});

test('W5 ★금지어 「판단」「정밀도」「年柱」 — 층 머리 글자에 0', () => {
  const heads = [
    ...Object.values(KO.reportLayer || {}),
    ...Object.values(KO.reportPillar || {}),
    ...Object.values(KO.reportFlow || {}),
  ];
  assert.equal(heads.length, 18, `★층 머리 글자가 ${heads.length} — 18 이어야 한다`);
  for (const bad of ['판단', '정밀도', '年柱']) {
    const hit = heads.filter((h) => h.includes(bad));
    assert.deepEqual(hit, [], `★「${bad}」 가 층 머리에 있다`);
  }
});

test('W6 vi 패리티 — 같은 키가 vi 에도 있다([VI-TODO] 관례)', () => {
  for (const ns of ['reportLayer', 'reportPillar', 'reportFlow']) {
    assert.ok(VI[ns], `★vi v2steps.${ns} 가 없다`);
    assert.deepEqual(Object.keys(VI[ns]).sort(), Object.keys(KO[ns] || {}).sort(), `★vi ${ns} 키가 ko 와 다르다`);
  }
});

/* ── 판정 0311 §5 3-b — 리포트 새 줄 이름(글자 축) ─────────────────────────────
   ★대조군은 문서다: 판정 0311 §3 표(3b-1 · 3b-3 · 3b-5) · §2-2 R3 줄 · §11-1(3b-5 무효) · 컴프 8e(incoming RC16-D) · 03장.
   ⚠️이 자가 못 보는 것: 글자가 화면에 서는지(v2ReportParts P5 소관) · vi 번역 품질. */
const ORDER_0311 = read(`${SUP}/${readdirSync(join(ROOT, SUP)).find((f) => f.startsWith('0311-order-'))}`);
const COMP_8E = (() => {
  const src = read('_comp-import/incoming/RC16-D-today-steps.dc.html');
  const a = src.indexOf('<!-- 8e -->');
  const b = src.indexOf('<!-- 8f -->');
  assert.ok(a >= 0 && b > a, '★컴프 8e 구간을 못 찾았다');
  return src.slice(a, b);
})();
const CH03 = read('.Lumi_doc/spec-v2/03-input-unknown-policy.md');

/** 판정 0311 에서 그 표지로 시작하는 줄 하나 — 낫표 안 글자를 차례대로. ⛔하나가 아니면 터진다. */
function quotesOnRow(prefix) {
  const hits = ORDER_0311.split('\n').filter((l) => l.startsWith(prefix));
  assert.equal(hits.length, 1, `★판정 0311 에 「${prefix}」 줄이 ${hits.length}`);
  return [...hits[0].matchAll(/「([^「」]+)」/g)].map((m) => m[1]);
}
/** 컴프 8e 안에 **요소 글자 그대로** 선 글자인가(태그 사이 · 앞뒤 공백 무시 · 정규식 없이 잘라 본다). */
function inComp(w) {
  for (const piece of COMP_8E.split('>').slice(1)) {
    if (piece.split('<')[0].trim() === w) return true;
  }
  return false;
}

test('W7 ★★0311 새 줄 이름 == 판정·컴프·장 글자(문서를 읽는다) — 3b-5 대운 두 줄 이름은 §11 에서 무효(새 글자 0)', () => {
  /* 3b-5 — 판정이 정했던 새 글자 둘은 §11-1 에서 **무효**다(성별 모름 = 「대운」 한 줄 · 시각 모름과 같은 모양).
     ⇒ 그 두 글자는 판정 §11 의 「무효」 줄에 있고 · ko·vi i18n 어느 값에도 **없다**. */
  const dir = quotesOnRow('| 3b-5 ').filter((q) => q.startsWith('대운'));
  assert.equal(dir.length, 2, '★3b-5 줄에서 대운 두 줄 이름을 못 집었다');
  const s11 = ORDER_0311.slice(ORDER_0311.indexOf('## 11. '));
  assert.ok(s11.length < ORDER_0311.length, '★판정 0311 에 §11 이 없다');
  const voidLine = s11.split('\n').filter((l) => dir.every((w) => l.includes(w)) && l.includes('무효'));
  assert.ok(voidLine.length >= 1, '★§11 에 두 글자를 무효로 적은 줄이 없다');
  const values = (o) => (o && typeof o === 'object' ? Object.values(o).flatMap(values) : [String(o)]);
  for (const lang of ['ko', 'vi']) {
    const pack = JSON.parse(read(`i18n/${lang}.json`));
    const hits = values(pack).filter((v) => dir.some((w) => v.includes(w)));
    assert.deepEqual(hits, [], `★${lang} i18n 에 무효 글자가 남았다`);
  }
  assert.equal('reportDaeunDir' in KO, false, '★ko v2steps.reportDaeunDir 가 남았다');
  assert.equal('reportDaeunDir' in VI, false, '★vi v2steps.reportDaeunDir 가 남았다');
  /* R3 — 04장 글자(판정 §2-2 R3 줄의 낫표). */
  const r3 = quotesOnRow('- **R3 ').filter((q) => q.startsWith('십'));
  assert.equal(r3.length, 2, '★R3 줄에서 줄 이름 둘을 못 집었다');
  assert.deepEqual([KO.reportNatalRow.tenGod, KO.reportNatalRow.stage], r3, '★십성·십이운성 줄 이름이 판정 R3 와 다르다');
  for (const w of r3) assert.ok(CH04.includes(w), `★04장에 「${w}」 가 없다`);
  /* 3b-1 — 받은 것 줄 라벨 넷 + 「모름」(컴프 8e 에 요소 글자로 있다). */
  const q31 = quotesOnRow('| 3b-1 ');
  const labels = q31[0].split('·').map((s) => s.trim());
  assert.equal(labels.length, 4, '★3b-1 라벨이 넷이 아니다');
  assert.deepEqual([KO.reportInput.birth, KO.reportInput.hour, KO.reportInput.place, KO.reportInput.calendar], labels, '★받은 것 줄 라벨이 판정 3b-1 과 다르다');
  /* ★2026-11-23(RC38-UX 글자 표 · 0445) — 「모름」 → 「몰라요」. 판정 3b-1 과 컴프 8e 는 **여전히 옛 글자**이고, 새 글자의 근거는
   *   수락된 교정 표 행(8e · v2steps.reportInput.unknown · 구 → 신)이다 — 그 표를 **이 시험이 직접** 읽는다(문서가 대조군). */
  const OLD_UNKNOWN = '모름';
  assert.ok(q31.includes(OLD_UNKNOWN), '★「모름」이 판정 3b-1 에 없다');
  const RC38 = read('_comp-import/incoming/RC38-UX-copy.dc.html');
  const row8e = RC38.split('<div data-artboard="8e" data-key="v2steps.reportInput.unknown"')[1];
  assert.ok(row8e, '★RC38-UX 교정 표에 8e reportInput.unknown 행이 없다');
  const cell = (flag) => row8e.split(`data-${flag}="1">`)[1].split('<')[0].trim();
  assert.deepEqual([cell('old'), cell('new')], [OLD_UNKNOWN, KO.reportInput.unknown], '★reportInput.unknown 이 교정 표 8e 행(구 → 신)과 다르다');
  for (const w of [...labels, OLD_UNKNOWN]) assert.ok(inComp(w), `★컴프 8e 에 요소 글자 「${w}」 가 없다`);
  /* 3b-3 — 모르는 것 칩 둘(컴프 8e ②). */
  const q33 = quotesOnRow('| 3b-3 ');
  assert.deepEqual([KO.reportUnknown.hour, KO.reportUnknown.place], q33, '★모르는 것 칩이 판정 3b-3 과 다르다');
  for (const w of q33) assert.ok(inComp(w), `★컴프 8e 에 칩 「${w}」 가 없다`);
  /* 양성 대조 — 컴프에 없는 글자는 없다고 말한다(inComp 가 눈먼 자가 아니다). */
  /* ★요소 글자 **통째**로만 있다고 한다 — 요소 둘의 글자를 이은 것은 어느 요소에도 없다(부분 일치로 속지 않는다). */
  assert.equal(inComp(KO.reportInput.birth + KO.reportInput.hour), false, '★inComp 가 없는 글자를 있다고 한다');
  /* 달력 값 — 03장 글자(달력 = 양/음 · 기본 양력). */
  assert.deepEqual(Object.keys(KO.reportCalendarValue).sort(), ['lunar', 'solar'], '★달력 값은 03장 두 갈래(solar·lunar)');
  for (const w of Object.values(KO.reportCalendarValue)) assert.ok(CH03.includes(w), `★03장에 「${w}」 가 없다`);
});

test('W8 vi 패리티 — 0311 새 줄 이름도 vi 에 같은 키 · [VI-TODO]', () => {
  for (const ns of ['reportInput', 'reportCalendarValue', 'reportUnknown', 'reportNatalRow']) {
    assert.ok(VI[ns], `★vi v2steps.${ns} 가 없다`);
    assert.deepEqual(Object.keys(VI[ns]).sort(), Object.keys(KO[ns] || {}).sort(), `★vi ${ns} 키가 ko 와 다르다`);
    for (const [k, v] of Object.entries(VI[ns])) assert.ok(String(v).startsWith('[VI-TODO]'), `★vi ${ns}.${k} 에 [VI-TODO] 가 없다`);
  }
});
