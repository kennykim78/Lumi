/**
 * `_pack-write-gate` 잠금 — ★**기준 없는 자가 주인 자리를 못 쓰는지**(지시 `0259 §6-d`·`§6-e`).
 *
 * ★**이 자가 있는 이유는 한 번 당했기 때문이다** — `0258` 회차에 `0226-pack-skeleton` 을
 *   재는 자로 알고 돌려 `content/ko/_v2/` 세 파일이 덮어써졌다(소유자 자가 울어 즉시 복원).
 *   ⇒ 잠그는 것은 「지금 안 쓴다」가 아니라 ★**「쓸 자리를 못 받는다」**이다.
 *
 * ⛔**수를 박지 않는다** — 열한 자는 고치면 줄어드는 수다(`count-locks` 소음위험).
 *   여기서 드는 것은 **판정의 성질**이고, 「열한 자가 실제로 이 자를 쓰나」는 `0259-write-default` 가 든다.
 *
 * ⛔**디스크를 안 만진다** — `decide()` 가 순수라서 합성 입력으로 전부 문다.
 */
import { test } from 'node:test';
import assert from 'node:assert/strict';
import { readdirSync, readFileSync } from 'node:fs';
import { spawnSync } from 'node:child_process';
import { fileURLToPath } from 'node:url';
import { dirname, join } from 'node:path';
import {
  OWNER_DIR, OWNER_NAME, outArg, overlaps, decide,
} from './_pack-write-gate.mjs';
import { classify, NOT_COUNTED } from './measure/0228-cli-sweep.mjs';

const MEASURE = join(dirname(fileURLToPath(import.meta.url)), 'measure');
/** ★재생 사슬 — ⛔손 목록이 아니라 **이름 꼴**로 고른다(`0228-cli-sweep` 이 손 등재로 데었다). */
const chain = () => readdirSync(MEASURE).filter((n) => /-pack-(?:skeleton|seat|patch)\.mjs$/.test(n)).sort();
/** ⛔주석 안의 이름은 안 센다 — **수입 문장**만 본다. */
const importsGate = (name) => /^import \{[^}]*\} from '\.\.\/_pack-write-gate\.mjs';$/m
  .test(readFileSync(join(MEASURE, name), 'utf8'));

/** 합성 판정 — 디스크를 안 보게 `empty` 를 주입한다. */
const verdict = (argv, empty) => decide({ argv, self: 'x-tool', empty: empty || (() => true) });

test('G1 ★`--write` 가 없으면 **대조하지 않고** 한 줄 + 종료 **2**(초록도 결함도 아니다)', () => {
  const one = verdict([]);
  assert.equal(one.code, 2, '★2 가 아니면 세는 자가 통과나 실패로 읽는다');
  assert.match(one.line, /기준 없음/);
  assert.ok(one.line.includes(OWNER_NAME), '주인 이름을 안 말한다 — 다음 사람이 어디를 봐야 할지 모른다');
  assert.equal(one.dir, null);
});

test('G2 ★`--write` 만 있고 `--out=` 이 없으면 **거절**(비0)', () => {
  const one = verdict(['--write']);
  assert.equal(one.code, 1);
  assert.match(one.line, /--out/);
});

test('G3 ★★주인 자리와 **겹치면** 거절 — 같다 · 아래 · 위 **셋 다**', () => {
  /* ⛔「같으면」으로 닫으면 아래(`…/_v2/tmp`)와 위(`content`)가 샌다(`0259 §6-e` 2). */
  for (const out of ['content/ko/_v2', 'content/ko/_v2/tmp', 'content/ko', 'content', '.']) {
    const one = verdict(['--write', '--out=' + out]);
    assert.equal(one.code, 1, out + ' 가 통과했다 — 겹침 판정이 샌다');
    assert.match(one.line, /겹친다/);
  }
});

test('G4 ★겹치지 않는 자리는 **통과**한다(잣대가 너무 넓지 않다)', () => {
  const one = verdict(['--write', '--out=_workspace/0259/probe']);
  assert.equal(one.code, 0, '스크래치 자리까지 막으면 열한 자의 뜻이 사라진다');
  assert.equal(one.line, '');
  assert.ok(one.dir);
});

test('G5 ★비어 있지 않은 자리는 거절 — ★이 조건이 `wipe` 를 없앤다', () => {
  /* `wipe:true` + `--out=.` 이면 나무가 날아간다 ⇒ 지우지 않고 **빈 자리만** 받는다(`§6-e` 3). */
  const one = verdict(['--write', '--out=_workspace/0259/probe'], () => false);
  assert.equal(one.code, 1);
  assert.match(one.line, /비어 있지 않다/);
});

test('G6 ★`--out=<dir>` **한 꼴만** 읽는다(읽는 경로가 둘이면 그게 결함이다)', () => {
  assert.equal(outArg(['--out=abc']), 'abc');
  assert.equal(outArg(['--out', 'abc']), null, '★공백 꼴을 받으면 경로가 둘이 된다(`§6-e` 4)');
  assert.equal(outArg([]), null);
});

test('G7 ★주인 자리는 **이 모듈 한 곳**에 있다(부르는 자는 자기 이름만 넘긴다)', () => {
  assert.ok(OWNER_DIR.endsWith('_v2'), '주인 자리가 팩 디렉터리가 아니다');
  assert.equal(typeof OWNER_NAME, 'string');
  assert.ok(OWNER_NAME.length > 0);
  /* 겹침 판정이 양방향인지 — 한 방향만이면 위/아래 중 하나가 샌다. */
  assert.equal(overlaps(OWNER_DIR, OWNER_DIR + '/tmp'), true);
  assert.equal(overlaps(OWNER_DIR + '/tmp', OWNER_DIR), true);
  assert.equal(overlaps(OWNER_DIR, '_workspace/0259'), false);
});

test('G8 ★★분모는 **수입자**로 센다 — 사슬에서 이 자를 안 쓰는 것은 **주인 하나뿐**이다', () => {
  /* `0259 §6-e` 5: ⛔종료 2 의 분모를 **손 목록**으로 세지 마라 — 목록은 쓴 그 회차에 썩는다.
     ⇒ 사슬은 이름 꼴로 고르고, 「게이트를 쓰나」는 **수입 문장**으로 센다. 손 목록 0. */
  const files = chain();
  assert.ok(files.length > 2, '사슬이 ' + files.length + ' — 이름 꼴이 안 맞으면 아래가 공허하다');

  const owner = files.filter((n) => n.startsWith(OWNER_NAME));
  assert.equal(owner.length, 1, '★주인 이름(' + OWNER_NAME + ')에 맞는 자가 하나가 아니다 — 주인이 둘이면 자리가 둘이다');

  const rest = files.filter((n) => !n.startsWith(OWNER_NAME));
  assert.deepEqual(rest.filter((n) => !importsGate(n)), [],
    '★기준 없는 자가 게이트를 안 쓴다 — 그 자는 아직 **주인 자리에 쓸 수 있다**');
  assert.equal(importsGate(owner[0]), false,
    '★주인이 게이트를 쓰면 **주인이 자기 자리를 잃는다**(`0259 §6-e` 6 — `0253` 은 이번 회차 무변경)');
});

test('G9 ★★두 자가 **같은 열한**을 따로 센다 — 갈리면 결함(`0261` 4)', () => {
  /* 경로 ① **정적** — 게이트를 수입하나(수입 문장 · `G8` 과 같은 자). */
  const importers = chain().filter((n) => !n.startsWith(OWNER_NAME)).filter(importsGate);
  assert.ok(importers.length > 2, '수입자 ' + importers.length + ' — 아래가 공허해진다');

  /* 경로 ② **실행** — 무인자로 돌린 종료 코드를 `0228-cli-sweep` 의 **분류기**에 태운다.
     ⚠️무인자는 디스크를 **안 만진다**(기준 없음 → 종료 2 · 대조 0) ⇒ 사본 없이 돌려도 안전하다.
     ⛔`0228-cli-sweep` 자체는 **안 돌린다** — 그 자는 워크트리 사본을 만들고 **지운다**(`0259 §6-d` 7). */
  const noBasis = [];
  const other = [];
  for (const name of importers) {
    const r = spawnSync(process.execPath, [join(MEASURE, name)], { encoding: 'utf8', timeout: 120000 });
    const verdict = classify({
      code: r.status,
      out: (r.stdout || '') + '\n' + (r.stderr || ''),
      timedOut: r.signal === 'SIGTERM',
    });
    if (verdict.bucket === NOT_COUNTED) noBasis.push(name);
    else other.push(name + ' → ' + verdict.bucket);
  }
  assert.deepEqual(other, [], '★게이트를 수입하는데 **종료 2 를 안 낸다** — 정적 축과 실행 축이 갈렸다');
  assert.deepEqual(noBasis, importers, '★두 경로가 센 자가 다르다');
});
