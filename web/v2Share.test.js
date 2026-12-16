import {beforeViFill} from '../tools/measure/0488-vi-fill-copy.mjs';
import { afterCoupleCopy } from '../tools/measure/0451-couple-copy-expectations.mjs';
/**
 * `web/v2Share.js` 잠금 — ★**공유 카드에 사람이 새어 나갈 손이 없는가**(판정 `0340 §3 D0-2` · `0338 §9-3` 지금 2).
 *
 * 기준표 = `_workspace/design/RC24-L/brief.md` §2(= `.Lumi_doc/lumi-share-system.md` 표면 #6 · #7).
 *   담는다 = 라벨 · 그날의 한 문장 · 날짜. ⛔담지 않는다 = 생일 · 태어난 시 · 내 이름 · 상대의 무엇이든
 *   (이름 · 생일 · 태어난 시 · 고른 면 · 카드 쌍 · `{understand}` · 풀이 · 「나의 오늘」 배지) · 점수.
 *
 * ★**잠금은 구현을 베끼지 않는다** — 기대값은 손으로 적은 객체다(조립 함수를 불러 만들지 않는다).
 *
 * ★**울릴 것을 먼저 만들었다**(CLAUDE.md 「바꿔서 아무것도 안 울면」): 이 파일은 모듈보다 먼저 섰고
 *   HEAD `53555a2` 에서 빨갰다(모듈 없음). 변이 셋(출력에 인자 한 칸 · 펼친 객체 그대로 반환 · 화면 하나가
 *   import)은 `C:\tmp` worktree 사본에서 각각 빨강 — 원자료 `_workspace/0340/D0-2/`.
 *
 * ⚠️★**이 잠금이 안 보는 것**: 카드 **렌더**(캔버스 · DOM — D4 에서 판이 서야 생긴다) · 공유 시트 ·
 *   이 모듈 **밖**에서 사람 정보를 카드에 덧그리는 길. 여기서 지키는 것은 「조립 결과」 한 층뿐이다.
 *   그리고 문장 **안**에 사람 이름이 들어가는지는 팩이 정한다 — 그 축은 `0340 §3 D0-3`(팩 자리표시 잠금)이 든다.
 */
import test from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync, readdirSync, statSync } from 'node:fs';
import { fileURLToPath } from 'node:url';
import { dirname, join, normalize, relative, sep } from 'node:path';
import { buildV2TodayShare, buildV2CoupleShare } from './v2Share.js';

const ROOT = normalize(join(dirname(fileURLToPath(import.meta.url)), '..'));

const DATE = '2026-10-09';
const FINAL = '오늘은 작은 약속 하나를 지키는 것만으로 충분한 하루예요.';
const STORY = '서로의 속도를 맞춰 보는 이야기가 오늘 한 장 더 쌓여요.';

/** ★가짜 결과 — 담지 않을 것을 **전부** 든다. 값은 다른 어디에도 안 나올 표지 글자다. */
const SECRETS = Object.freeze({
  partnerName: 'ZZ상대이름Q7',
  partnerBirth: '1987-02-28',
  partnerBirthHour: 'ZZ상대시각21',
  birth: '1993-11-04',
  birthHour: 'ZZ내시각05',
  selfName: 'ZZ내이름K3',
  callName: 'ZZ부르는이름P1',
  face: 'ZZface-lover',
  relation: 'ZZrel-friend',
  understand: 'ZZ이해문장{understand}',
  interp: 'ZZ풀이문장',
  cards: ['ZZ긴장카드', 'ZZ흐름카드'],
  todayBadge: 'ZZ나의오늘배지',
  score: 'ZZ점수9187',
  band: 'ZZ밴드great',
  tarot: 'ZZ타로이름',
  tool: 'ZZ도구이름',
  person: { id: 'ZZperson-id-4411', name: 'ZZ사람객체이름', birth: '1979-06-30' },
  trace: { layer: 'ZZ트레이스층', seed: 'ZZ시드값' },
});
const SECRET_NEEDLES = (() => {
  const out = [];
  const walk = (v) => {
    if (typeof v === 'string') out.push(v);
    else if (Array.isArray(v)) v.forEach(walk);
    else if (v && typeof v === 'object') Object.values(v).forEach(walk);
  };
  walk(SECRETS);
  // 키 이름도 바늘이다 — 값이 바뀌어도 「칸」이 생기면 운다.
  const keys = (o) => Object.entries(o).flatMap(([k, v]) => [k, ...(v && typeof v === 'object' && !Array.isArray(v) ? keys(v) : [])]);
  out.push(...keys(SECRETS));
  return out;
})();

function leaks(out) {
  const s = JSON.stringify(out);
  return SECRET_NEEDLES.filter((n) => s.includes(n));
}

test('D0-2 ① 오늘 — 출력 = 손으로 적은 네 칸 그대로(라벨 키 · 문장 · 날짜 · 면 종류)', () => {
  const out = buildV2TodayShare({ final: FINAL, date: DATE });
  assert.deepEqual({ ...out }, { kind: 'today', labelKey: 'v2steps.finalLabel', sentence: FINAL, date: DATE });
  assert.ok(Object.isFrozen(out), '출력이 얼어 있지 않다 — 받은 쪽이 칸을 더할 수 있다');
});

test('D0-2 ② 궁합 — 출력 = 네 칸 그대로 · 라벨 키 = v2steps.coupleShareLabel(copy 표 RC24-L · 0352 §10 D4-1)', () => {
  const out = buildV2CoupleShare({ story: STORY, date: DATE });
  assert.deepEqual({ ...out }, { kind: 'couple', labelKey: 'v2steps.coupleShareLabel', sentence: STORY, date: DATE });
  assert.ok(Object.isFrozen(out));
});

/* ★D4-1 — 라벨 키가 **사전에 실재**하고 ko 글자가 copy 표(RC24-L-copy `data-new="1"` 행)와 같은가.
 *   기대 글자는 사전에서 베끼지 않고 **재임포트된 copy 표**에서 읽는다(코드는 디자인을 만들지 않는다). */
test('D4-1 궁합 라벨 키 — ko = copy 표 새 글자 · vi = [VI-TODO] 표지 · 두 사전 모두 실재', (t) => {
  const copy = readFileSync(join(ROOT, '_comp-import/incoming/RC24-L-copy.dc.html'), 'utf8');
  const rows = [...copy.matchAll(/<tr data-new="1">([\s\S]*?)<\/tr>/g)];
  assert.equal(rows.length, 1, `copy 표 새 글자 행이 1 이 아니다(${rows.length})`);
  const cells = [...rows[0][1].matchAll(/<td>([\s\S]*?)<\/td>/g)].map((m) => m[1]);
  const want = cells[1];
  const get = (o, p) => p.split('.').reduce((a, k) => (a == null ? a : a[k]), o);
  const ko = JSON.parse(readFileSync(join(ROOT, 'i18n/ko.json'), 'utf8'));
  const vi = beforeViFill('i18n/vi.json', JSON.parse(readFileSync(join(ROOT, 'i18n/vi.json'), 'utf8')));
  const key = buildV2CoupleShare({ story: STORY, date: DATE }).labelKey;
  t.diagnostic(`[D4-1] copy 표 새 글자 「${want}」 · ko 「${get(ko, key)}」 · vi 「${get(vi, key)}」`);
  assert.equal(get(ko, key), afterCoupleCopy(key, want));
  assert.equal(typeof get(vi, key), 'string');
  assert.ok(get(vi, key).startsWith('[VI-TODO]'), 'vi 값에 [VI-TODO] 표지가 없다');
});

test('D0-2 ③ 오늘 — 가짜 결과를 통째로 펼쳐 넘겨도 직렬화에 담지 않을 것 0', (t) => {
  const out = buildV2TodayShare({ ...SECRETS, final: FINAL, date: DATE });
  const hit = leaks(out);
  t.diagnostic(`[D0-2 ③] 바늘 ${SECRET_NEEDLES.length}개 · 샌 것 ${hit.length}개`);
  assert.deepEqual(hit, []);
  assert.deepEqual(Object.keys(out).sort(), ['date', 'kind', 'labelKey', 'sentence']);
});

test('D0-2 ④ 궁합 — 가짜 결과를 통째로 펼쳐 넘겨도 직렬화에 담지 않을 것 0', (t) => {
  const out = buildV2CoupleShare({ ...SECRETS, story: STORY, date: DATE });
  const hit = leaks(out);
  t.diagnostic(`[D0-2 ④] 바늘 ${SECRET_NEEDLES.length}개 · 샌 것 ${hit.length}개`);
  assert.deepEqual(hit, []);
  assert.deepEqual(Object.keys(out).sort(), ['date', 'kind', 'labelKey', 'sentence']);
});

test('D0-2 ⑤ 둘째 위치 인자로 사람 객체를 밀어 넣어도 0 — 받을 손이 하나뿐이다', () => {
  const a = buildV2TodayShare({ final: FINAL, date: DATE }, SECRETS, SECRETS.person);
  const b = buildV2CoupleShare({ story: STORY, date: DATE }, SECRETS, SECRETS.person);
  assert.deepEqual(leaks(a), []);
  assert.deepEqual(leaks(b), []);
  assert.equal(buildV2TodayShare.length, 1, '오늘 조립이 인자를 하나 넘게 받는다');
  assert.equal(buildV2CoupleShare.length, 1, '궁합 조립이 인자를 하나 넘게 받는다');
});

test('D0-2 ⑥ 모르면 터진다 — 빈 문장 · 문자열 아님 · 남은 자리표시 · 틀린 날짜', (t) => {
  const bad = [
    [buildV2TodayShare, { date: DATE }],
    [buildV2TodayShare, { final: '', date: DATE }],
    [buildV2TodayShare, { final: '   ', date: DATE }],
    [buildV2TodayShare, { final: 42, date: DATE }],
    [buildV2TodayShare, { final: '{name} 님의 오늘이에요.', date: DATE }],
    [buildV2TodayShare, { final: FINAL }],
    [buildV2TodayShare, { final: FINAL, date: '2026-13-01' }],
    [buildV2TodayShare, { final: FINAL, date: '2026-02-30' }],
    [buildV2TodayShare, { final: FINAL, date: '2026/10/09' }],
    [buildV2TodayShare, { final: FINAL, date: new Date() }],
    [buildV2CoupleShare, { date: DATE }],
    [buildV2CoupleShare, { story: '{partner}와의 이야기', date: DATE }],
    [buildV2CoupleShare, { story: STORY, date: '' }],
  ];
  let thrown = 0;
  for (const [fn, arg] of bad) {
    assert.throws(() => fn(arg), Error, `${fn.name}(${JSON.stringify(arg)}) 가 조용히 지나갔다`);
    thrown += 1;
  }
  assert.throws(() => buildV2TodayShare(), Error);
  assert.throws(() => buildV2CoupleShare(), Error);
  t.diagnostic(`[D0-2 ⑥] 터져야 할 입력 ${thrown + 2}개 · 터진 것 ${thrown + 2}개`);
});

/* ★import 0 — `0340 §5`: D4 전에는 어떤 화면도 이 모듈을 부르지 않는다.
 *   「말하는 줄」(주석 · 문자열 안 언급)을 「하는 줄」로 세지 않게 **import 문 꼴만** 본다:
 *   정적 `import … from '…v2Share…'` · `export … from '…v2Share…'` · 동적 `import('…v2Share…')`.
 *   ⚠️안 보는 것: 변수로 조립한 경로(`import(base + name)`) · `web/`·`public/` 밖. 이 파일과 모듈 자신은 뺀다(개수에 적는다). */
const IMPORT_RES = [
  /\bimport\s[^;]*?\bfrom\s*['"][^'"]*\bv2Share(?:\.js)?['"]/g,
  /\bexport\s[^;]*?\bfrom\s*['"][^'"]*\bv2Share(?:\.js)?['"]/g,
  /\bimport\s*\(\s*['"`][^'"`]*\bv2Share(?:\.js)?['"`]\s*\)/g,
  /\bimport\s*['"][^'"]*\bv2Share(?:\.js)?['"]/g,
];
function walkFiles(dir, acc = []) {
  for (const name of readdirSync(dir)) {
    if (name === 'node_modules' || name.startsWith('.')) continue;
    const p = join(dir, name);
    const st = statSync(p);
    if (st.isDirectory()) walkFiles(p, acc);
    else if (/\.(m?js|html)$/.test(name)) acc.push(p);
  }
  return acc;
}

/* ★D4-3(0352 §10-5) — 부르는 파일은 **버튼 모듈 하나뿐**이다. 화면 둘(오늘 · 궁합)은 버튼 모듈만 부르고 조립 함수를 직접 안 부른다
 *   (넘기는 인자가 한 자리에서만 정해진다 — 프라이버시 잠금 `web/v2ShareButton.test.js` 가 그 자리를 문다). */
/* ★예외(세고 적는다 · 시험 1): `web/v2ShareFlow.test.js` — 브라우저 판에서 진짜 조립 함수를 감싸 인자를 적으려고
 *   페이지 안에서 동적 import 한다(제품 경로 아님). 제품 importer 는 여전히 버튼 모듈 하나다.
 *   ⚠️0352 D4 첫 전수에서 이 줄이 빠져 ⑦ 이 울었다 — 그 시험 파일을 쓰기 전에 ⑦ 만 돌렸다. */
// W1: 오늘 화면은 표시된 결론에서 공유 요약만 추출한다. 조립 호출자는 여전히 버튼 하나다.
const ALLOWED_IMPORTERS = ['web/screens/v2-share-button.js', 'web/screens/v2-today-steps.js', 'web/v2ShareCard.test.js', 'web/v2ShareFlow.test.js'];

test('D0-2 ⑦ import — web/ · public/ 에서 v2Share 를 부르는 파일 = 버튼 모듈 하나뿐(D4-3)', (t) => {
  const SELF = new Set(['web/v2Share.js', 'web/v2Share.test.js']);
  const files = ['web', 'public'].flatMap((d) => walkFiles(join(ROOT, d)));
  const rel = (p) => relative(ROOT, p).split(sep).join('/');
  const skipped = files.filter((f) => SELF.has(rel(f))).map(rel);
  const hits = [];
  for (const f of files) {
    if (SELF.has(rel(f))) continue;
    const src = readFileSync(f, 'utf8');
    for (const re of IMPORT_RES) {
      re.lastIndex = 0;
      if (re.test(src)) { hits.push(rel(f)); break; }
    }
  }
  t.diagnostic(`[D0-2 ⑦] 본 파일 ${files.length - skipped.length}개 · 뺀 것 ${skipped.length}개(${skipped.join(' · ')}) · import 한 파일 ${hits.length}개${hits.length ? ': ' + hits.join(' · ') : ''}`);
  assert.equal(skipped.length, 2, '모듈이나 이 시험 파일이 없다 — 뺄 목록이 어긋났다');
  assert.ok(files.length - skipped.length > 100, '본 파일이 너무 적다 — 걷기가 틀렸다');
  assert.deepEqual(hits, ALLOWED_IMPORTERS);
});

test('D0-2 ⑦-b import 잣대 자기 시험 — 네 꼴은 잡고 말하는 줄은 안 잡는다', () => {
  const doing = [
    "import { buildV2TodayShare } from '../v2Share.js';",
    'import * as s from "./v2Share.js"',
    "const m = await import('/web/v2Share.js');",
    "export { buildV2CoupleShare } from './v2Share.js';",
    "import './v2Share.js';",
  ];
  const talking = [
    '// 이 화면은 v2Share 를 아직 import 하지 않는다',
    "const note = 'v2Share.js 는 D4 에서 배선';",
    "import { x } from './v2SharePlus.js';",
  ];
  const hit = (s) => IMPORT_RES.some((re) => { re.lastIndex = 0; return re.test(s); });
  assert.deepEqual(doing.map(hit), doing.map(() => true));
  assert.deepEqual(talking.map(hit), talking.map(() => false));
});
