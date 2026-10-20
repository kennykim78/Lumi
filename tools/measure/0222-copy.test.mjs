/**
 * 발주 `0222` §2-a 고침 넷 ↔ 새 팩 잠금 + ★**서식 재발 방지 상시 잠금** (조건 2-a).
 *
 * ★★**이 파일의 본체는 `M1` 이다** — 팩 값 **전수**에 마크다운 서식이 **0** 이어야 한다.
 *   왜 상시인가: 이 병은 **발주 서식이 팩으로 새어 들어와** 생겼다(`0216` 의 백틱 · `0220` 의 `**강조**`).
 *   발주는 회차마다 오고 서식도 회차마다 온다 — **한 회차만 고치면 다음 회차에 또 샌다.**
 *   ⇒ ★**새 문구가 들어와도 도는 자**로 둔다(그것이 이 잠금의 존재 이유다).
 *
 * ★안 보는 것: 문장이 **좋은가**(감독 자리) · **뜻이 정말 안 바뀌었나**(사람이 읽을 일 — 자는 글자만 본다) · vi.
 * ⛔팩·09장·엔진을 **고치지 않는다**(읽기·호출만).
 */
import { test } from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync, readdirSync } from 'node:fs';
import { fileURLToPath } from 'node:url';
import { dirname, join, normalize } from 'node:path';
import { markdownFixes, markupIn, MARKUP_RE, bindKey, ORDER } from './0222-order-copy.mjs';
import { buildSkeleton, DIR } from './0222-pack-skeleton.mjs';
/* ★키 표가 가져간 자리 · 생성물↔디스크 대조 — ⛔목록을 여기 손으로 적지 않는다(`0303 §3`). */
import { keyAmendedKeys, diskHandoff, keyAddedKeys } from './0295-pack-amend.mjs';
import { namesFromTrace } from './0220-pack-skeleton.mjs';
import { declarations } from './0220-branch-audit.mjs';
import { declaredOfV2 } from './0222-branch-audit.mjs';
import { CHAPTER09_BEFORE_0253 } from './0253-chapter-pin.mjs';

const ROOT = normalize(join(dirname(fileURLToPath(import.meta.url)), '../..'));
const V2 = join(ROOT, 'content', 'ko', '_v2');
const disk = (name) => JSON.parse(readFileSync(join(DIR, name), 'utf8'));
const TAKEN_KEYTABLE = keyAmendedKeys();

/** 새 팩 **전 파일**의 값 — 리포트만이 아니다(서식은 어디로든 샌다). */
function allPackValues() {
  const out = [];
  for (const f of readdirSync(V2).filter((n) => n.endsWith('.json'))) {
    const o = JSON.parse(readFileSync(join(V2, f), 'utf8'));
    for (const [k, v] of Object.entries(o)) if (typeof v === 'string' && v !== '') out.push({ file: f, key: k, text: v });
  }
  return out;
}

test('M1 — ★★**상시**: 팩 값 전수에 마크다운 서식 **0** (`*` · `_` · 백틱 · ★ · ⛔)', () => {
  const vals = allPackValues();
  assert.ok(vals.length > 100, `값이 든 자리가 ${vals.length} 뿐 — 이 시험이 공허하다`);
  const bad = vals.filter((v) => MARKUP_RE.test(v.text));
  assert.deepEqual(bad.map((v) => `${v.file}:${v.key} — ${v.text.slice(0, 40)}`), [],
    '★팩 값에 서식이 들어왔다 — 팩 값은 **화면에 그대로 나가는 문자열**이다(발주 서식이 또 샜다)');
});

test('M2 — 뮤테이션: 그 잣대가 **문다**(서식을 심으면 잡힌다 · M1 이 공허하지 않다)', () => {
  const clean = '기운의 세기를 먼저 재고, 넘치면 덜고 모자라면 채우는 방식으로 봤어요.';
  assert.equal(MARKUP_RE.test(clean), false, '멀쩡한 문장을 문다 — 잣대가 너무 넓다');
  for (const bent of ['**강조**', '`백틱`', '_밑줄_', '★별', '⛔금지']) {
    assert.equal(MARKUP_RE.test(`앞 ${bent} 뒤`), true, `${bent} 을 안 문다`);
  }
  // 그리고 **옛 팩 값**(고치기 전 모양)에 실제로 문다 — 잣대가 이 병을 잡는다는 증거.
  assert.equal(MARKUP_RE.test('`calendar 윤달` — 음력 윤달인지가 또렷하지 않았어요.'), true);
});

test('C1 — 고침 넷이 **발주와 바이트로 같다** · 발주 원문에 그대로 있다', () => {
  const report = disk('report.json');
  const fixes = markdownFixes(undefined, report);
  assert.equal(fixes.size, 4);
  /* ★★**소유권이 옮겨갔다**(2026-09-26 · `0303 §3` 쉬운 말 교체) — 키 표가 넷 가운데 일부를 갈았다.
     ⛔지우지 않고 **갈라서** 든다 · 통마다 따로 문다(상수 ⑨). */
  let held = 0;
  let handed = 0;
  for (const [k, v] of fixes) {
    if (TAKEN_KEYTABLE.has(k)) { assert.notEqual(report[k], v, `${k} 는 키 표가 가져간 자리인데 옛 글자 그대로다`); handed += 1; continue; }
    assert.equal(report[k], v, `${k} 가 발주와 다르다`);
    held += 1;
  }
  assert.ok(held > 0, '★이 자가 아직 든 자리가 0 — 이 줄이 통째로 넘어갔다');
  assert.ok(handed > 0, '★키 표에 넘긴 자리가 0 — 그 통이 공허하다');
  assert.equal(held + handed, fixes.size, '★두 통의 합이 넷과 다르다');
  /* ★발주 원문 대조는 **넘긴 자리도 그대로 든다** — 「발주에 그 글자가 있었다」는 지금도 참이다. */
  const md = readFileSync(ORDER, 'utf8');
  for (const v of fixes.values()) assert.ok(md.includes(v), `발주 원문에 없는 문장이 팩에 있다: ${v.slice(0, 30)}`);
});

test('C2 — ★자리 표시 → 실제 키 잇기가 **멱등**이다(고친 뒤에도 이어진다)', () => {
  /* ★첫 판은 **머리 라벨**로만 이었는데, 이 고침이 그 라벨을 **지운다** —
   *   그래서 한 번 돌고 나면 두 번째부터 「키를 못 이었다」로 터졌다.
   *   ★**잇는 단서를 그 일이 없애면 그 이음은 멱등이 아니다.** */
  const report = disk('report.json');                 // 이미 고쳐진 팩
  const a = markdownFixes(undefined, report);
  const b = markdownFixes(undefined, report);
  assert.deepEqual([...a.keys()].sort(), [...b.keys()].sort());
  assert.equal(a.size, 4);
  // 라벨이 정말 사라졌는지 — 사라졌는데도 이어졌다는 것이 이 시험의 요점이다.
  for (const k of a.keys()) assert.equal(/^`/.test(report[k]), false, `${k} 에 머리 라벨이 남아 있다`);
});

test('C3 — 못 이으면 **던진다**(자가 이름을 짓지 않는다 · 뮤테이션)', () => {
  const pack = { 'report.r_precision.9': '아무 말' };
  assert.throws(() => bindKey('`report.r_precision.<없는 갈래>`', pack, '다른 말'), /키를 못 이었다/);
  assert.throws(() => bindKey('이상한 모양', pack), /자리 표시를 못 읽었다/);
  // 접미가 그대로면 잇는다.
  assert.equal(bindKey('`report.r_precision.<9>`', pack), 'report.r_precision.9');
});

test('C4 — 움직인 자리는 **정확히 넷**이고 서식은 **0** 이 됐다', () => {
  const report = disk('report.json');
  assert.equal(markupIn(report).length, 0);
  const fixes = markdownFixes(undefined, report);
  assert.equal(fixes.size, 4);
  // 그 넷이 서로 다른 슬롯 둘에 걸쳐 있다(한 슬롯만 고친 게 아니다).
  const slots = new Set([...fixes.keys()].map((k) => k.split('.')[1]));
  assert.deepEqual([...slots].sort(), ['r_judgment', 'r_precision']);
});

/* ⚠️★**여기도 절대수를 박았다가 한 회차 만에 낡았다**(488 → 486 · `0224` `{final}` 15→13).
 *   ⇒ 키는 **09장 선언을 따라간다**. 타로 220 만 08장 소관이라 수로 든다. */
test('G1 — 키는 **09장 선언 + 타로 220** 이고 예산은 키 − ⓐ58 이다(수가 아니라 관계)', () => {
  const s = buildSkeleton('full', namesFromTrace(400));
  const d = declarations(CHAPTER09_BEFORE_0253);                // ★`0253` — 재생 사슬은 옛 장(발주가 읽은 장)으로 편다
  const step = d.filter((r) => r.where === '§2').reduce((n, r) => n + declaredOfV2(r.axis), 0);
  const report = d.filter((r) => r.where === '§2-d').reduce((n, r) => n + declaredOfV2(r.axis), 0);
  assert.equal(s.files.find((f) => f.path === 'step.json').count, step, '걸음 키가 09장 §2 선언과 다르다');
  assert.equal(s.files.find((f) => f.path === 'report.json').count, report, '리포트 키가 §2-d 선언과 다르다');
  assert.equal(s.files.find((f) => f.path === 'tarot.json').count, 220, '타로 220 은 08장 소관(09장과 무관)');
  assert.equal(s.keys, step + report + 220);
  assert.equal(s.keys - 58, step + report + 162, '예산(키 − ⓐ58)이 안 맞는다');
  assert.ok(step > 0 && report > 0);
});

test('G2 — 생성기는 **결정론** · 디스크는 ★**이제 `0226` 소유**다', () => {
  const names = namesFromTrace(400);
  const a = buildSkeleton('full', names).files.map((f) => `${f.path}\n${f.body}`).join(' ');
  const b = buildSkeleton('full', names).files.map((f) => `${f.path}\n${f.body}`).join(' ');
  assert.equal(a, b);
  /* ★**소유자가 또 옮겨 갔다**(`0220` → `0222` → **`0226`**) — 조건 2-a 가 타로 뜻 키를 **176 → 자리 106** 으로 줄였고
   *   `README.md` 도 그 수를 적는다. ⛔여기서 견주면 키 공간이 줄 때마다 빨개진다.
   *   「디스크 == 생성물」 **전체**는 지금 소유자의 시험(`0226-pack.test G2`)이 든다. */
  /* ★★**또 옮겨 갔다**(`0226` → `0230` → `0236` → **`0238`**) — 조건 2 가 **걸음 115** 를 채웠다.
   *   ⇒ 남는 것은 `report.json` 뿐이고, 그것이 **이 자가 앉힌 자리**다. */
  /* ★★**또 옮겨 갔다 — 이번엔 파일이 아니라 자리다**(2026-09-26 · `0303 §3`): 키 표가 `step.json`
     밖으로 나가 `report.json` **열** 자리를 갈았다. ⛔파일 통째 바이트로 물면 소유권 이동이
     **결함처럼** 보인다 ⇒ **키마다** 대고 넘긴 것·든 것을 따로 센다(`diskHandoff`). */
  const h = diskHandoff(buildSkeleton('full', names).files, {
    dir: DIR,
    skip: ['tarot.json', 'README.md', 'step.json'],     // ★`0226` 소유 · `0238` 소유(걸음 115)
  });
  assert.ok(h.compared > 0, '★견줄 파일이 0 — 이 줄이 공허한 초록이 됐다(소유를 다시 적어라)');
  assert.deepEqual(h.diff, [], '디스크가 생성물과 다르다');
  assert.ok(h.held.length > 0, '★이 자가 아직 든 자리가 0 — 이 줄이 통째로 넘어갔다');
  assert.ok(h.handed.length > 0, '★키 표에 넘긴 자리가 0 — 그 통이 공허하다');
  for (const x of h.handed) assert.notEqual(x.now, x.was, `★넘긴 자리인데 옛 글자 그대로다 — ${x.key}`);
  /* ★★**더한 키도 넘긴 것이다**(2026-10-20 · `0364 §11-4` 「더할 키」 표) — 이 자 산출엔 없고 디스크에만 있다.
     ⛔빼고 끝내지 않는다 — 이름이 표와 같아야 한다(표 밖 키가 디스크에만 있으면 `diskHandoff` 가 여전히 던진다). */
  assert.deepEqual(h.added.map((a) => a.key).sort(), [...keyAddedKeys()].sort(), '★디스크에만 있는 키가 「더할 키」 표와 다르다');
});
