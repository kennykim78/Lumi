/**
 * 0224 조건 4-b — ★**「한가할 때 값이 부하 값으로 적힌 자리」 전수**.
 *
 * ★**실물** — `OPEN-1 ⑪` 의 `RW2` 등재가 「여유 **1.9배**」라고 적었다. 그 수는 **한가할 때**(단독 실행)
 *   잰 것이고, **부하 아래**서는 **1.0배**(101%)였다 — 그래서 그 판이 빨개졌다.
 *   ★**같은 수가 두 조건에서 다른 값을 갖는데 조건이 안 적혀 있으면, 읽는 사람은 아무 쪽으로나 읽는다.**
 *
 * ★**무엇을 세나** — 등재·문서의 **성능/여유 수치** 중 **어느 조건에서 쟀는지 안 적힌 것**.
 *   조건 표지: `단독`·`전 스위트`·`부하`·`한가`·`냉시작`·`N회`·`동시`·`직렬` 같은 말이 **그 줄 안**에 있나.
 *
 * ⚠️★**이 자가 못 보는 것**(먼저 적는다):
 *   · 조건이 **다른 줄**에 적힌 경우 — 줄 단위라 못 본다(그래서 **후보**이지 위반이 아니다).
 *   · 수가 **표 안**에 있고 조건이 **표 머리**에 있는 경우(같은 줄이 아니다).
 *   · 성능이 아닌 수(개수·비율)를 성능으로 잘못 잡을 수 있다 — 그래서 **니들을 좁게** 잡는다.
 *   ⇒ 이 자의 산출은 **읽어서 확인할 후보 목록**이다. ⛔고치지 않는다(감독이 정한다).
 *
 * 실행: node tools/measure/0224-perf-context.mjs
 */
import { readFileSync, readdirSync, statSync, existsSync } from 'node:fs';
import { fileURLToPath } from 'node:url';
import { dirname, join, normalize, relative } from 'node:path';
import { isMain } from '../_is-main.mjs';

const ROOT = normalize(join(dirname(fileURLToPath(import.meta.url)), '../..'));

/** 훑는 곳 — 등재·문서. ⛔코드 주석은 안 본다(수치 등재가 사는 곳이 아니다). */
export const SCAN = Object.freeze([
  join('.Lumi_doc', 'supervisor'),
  join('.Lumi_doc', 'spec-v2'),
  join('tools', 'measure'),
]);

/**
 * ★★**니들을 두 번 좁혔다 — 첫 판이 병을 못 봤기 때문이다.**
 *
 * ⓐ 첫 판: 「시간·배수가 있는데 조건 표지가 없는 줄」 ⇒ **376 후보**. 대부분이 **설계 상수**였다
 *   (180ms 크로스페이드 · 3초 카운트다운 · 폴링 2,500ms). 그건 **선언**이지 측정이 아니다 — 조건이 필요 없다.
 * ⓑ 더 나쁜 것: ★**그 니들은 아는 병(`RW2`)을 못 문다.** 그 줄은 조건을 **적었다**
 *   (「24회 냉시작 · 중앙 678ms · 한가할 때는 안 흔들린다」). 문제는 조건이 없는 게 아니라
 *   ★**머리에 선 수(「여유 1.9배」)가 그 조건보다 넓게 읽힌다**는 것이었다.
 *
 * ⇒ ★**병의 서명은 「헤드룸 주장」이다** — `여유`·`배` 로 적힌 **일반화된 수**.
 *   그 수 곁에 **부하 쪽 조건**(부하·전 스위트·동시·병렬)이 같이 있나를 본다.
 *   ⛔시간 상수(ms·초)는 **안 문다**(설계 선언이다).
 */
export const HEADROOM_RE = /여유[^\n]{0,20}?([\d.]+)\s*배|([\d.]+)\s*배[^\n]{0,12}(여유|빠르|느리|넉넉)/;
/** 부하 쪽 조건이 곁에 있나 — **이것이 없으면 한가할 때 값이 일반값으로 읽힌다**. */
export const LOAD_RE = /부하|전 스위트|동시|병렬|경합|load/i;

/** 헤드룸 주장이 든 줄인가 — 그리고 **부하 조건**이 곁에 있나. */
export function scanFile(src, rel) {
  const out = [];
  const lines = String(src).split('\n');
  lines.forEach((line, i) => {
    if (!HEADROOM_RE.test(line)) return;
    /* 같은 **문단**(앞뒤 3줄)까지 본다 — 조건이 다음 줄에 적히는 일이 흔하다. */
    const near = lines.slice(Math.max(0, i - 3), i + 4).join('\n');
    if (LOAD_RE.test(near)) return;
    out.push({ file: rel, line: i + 1, text: line.trim().slice(0, 140) });
  });
  return out;
}

const walk = (dir) => {
  const out = [];
  const rec = (d) => {
    if (!existsSync(d)) return;
    for (const f of readdirSync(d)) {
      const p = join(d, f);
      if (statSync(p).isDirectory()) { rec(p); continue; }
      if (/\.(md|mjs)$/.test(f)) out.push(p);
    }
  };
  rec(dir);
  return out;
};

export function scan() {
  const files = SCAN.flatMap((d) => walk(join(ROOT, d)));
  const hits = [];
  for (const p of files) hits.push(...scanFile(readFileSync(p, 'utf8'), relative(ROOT, p).replace(/\\/g, '/')));
  return { files: files.length, hits };
}

/**
 * ★★**양성 대조 — 아는 병(`RW2`)을 무는가.** ⛔이걸 먼저 보이고 0/N 을 믿는다.
 * 원문(등재 `OPEN-1 ⑪` 첫 판): 「여유가 **1.9배**(24회 냉시작 · 중앙 678ms …)이고 **한가할 때**는 안 흔들린다.
 *  남은 후보는 **`qa-gate` 의 부하**다.」
 */
export const KNOWN_CASE = [
  '**⑪ (73) RW2 — ⛔타임아웃을 늘리지 마라.**',
  '여유가 **1.9배**(24회 냉시작 · 중앙 678ms · 최대 1,326ms / 예산 2,500ms)이고 한가할 때는 안 흔들린다. 남은 후보는 **`qa-gate` 의 부하**다.',
].join('\n');

export const positiveControl = () => scanFile(KNOWN_CASE, 'known.md').length > 0;

if (isMain(import.meta.url)) {
  const r = scan();
  const bites = positiveControl();
  const say = (k, v) => console.log(`${String(k).padEnd(34)} ${v}`);
  say('훑은 파일', r.files);
  say('★양성 대조(아는 병을 무나)', bites ? '**문다**' : '★**안 문다 — 이 자는 그 병을 못 잰다**');
  say('★부하 조건 없는 헤드룸 주장(후보)', r.hits.length);
  console.log('');
  if (r.hits.length) {
    console.log('| 파일:줄 | 줄 |');
    console.log('|---|---|');
    for (const h of r.hits.slice(0, 40)) console.log(`| ${h.file}:${h.line} | ${h.text.replace(/\|/g, '\\|')} |`);
    if (r.hits.length > 40) console.log(`| … | 더 ${r.hits.length - 40} 줄 |`);
  } else {
    console.log('  ★**0** — 성능 수치가 든 줄에는 전부 조건 표지가 있다.');
  }
  console.log('');
  console.log('⚠️★**후보이지 위반이 아니다** — 조건이 **다른 줄**이나 **표 머리**에 있으면 이 자가 못 본다.');
  console.log('   ⛔고치지 않았다(감독 자리). 읽어서 확인할 목록이다.');
  console.log('');
  if (!bites) {
    console.log('⛔★★**이 자는 그 병을 못 잰다 — 그래서 위 수는 「0 도 N 도」 아니고 「못 잼」이다.**');
    console.log('   왜: `RW2` 원문은 조건을 **적었다**(「24회 냉시작」·「한가할 때」·「`qa-gate` 의 부하」).');
    console.log('   병은 **줄 안에** 없었다 — 머리에 선 수(「여유 1.9배」)가 **나중에 더 넓게 인용된 것**이다.');
    console.log('   ⇒ ★**이 축은 줄 모양이 아니라 「인용」 관계다**(수가 난 자리 ↔ 그 수가 쓰인 자리).');
    console.log('   한 줄을 훑는 자로는 원리적으로 못 본다 — 두 끝을 맞대야 한다.');
    console.log('   ★**그래서 이 회차의 답은 「후보 2」가 아니라 「못 잼」이다.**');
  }
}
