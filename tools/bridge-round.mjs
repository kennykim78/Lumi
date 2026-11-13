/**
 * 회차 합본 (2026-08-18 신설 · 지시 0030 조건 7 · 프로토콜 `round-v2`).
 *
 * `round-v2` 는 한 회차를 **두 파일**로 쓴다 — 지시(감독)와 보고(작업 트랙).
 * 갈라 두는 이유는 `supervisor/README §1-b`(**파일마다 쓰는 쪽이 하나다**)이고,
 * 근거는 실물이다 — `0004`·`0006` 에서 공유 파일이 두 번 깨졌다.
 * → **★쓰기는 갈라 두고 읽기만 합친다.** 이 도구가 그 「읽기만」이다.
 *
 *   node tools/bridge-round.mjs --merge 0030
 *     → .Lumi_doc/supervisor/0030.md (읽기 전용 합본 · 생성물)
 *
 * ★**이 도구가 강제하는 규칙을 이 도구 자신에게 먼저 적용한다**(3회 발생한 형태):
 *   ① 「생성 파일에 사람이 쓴 내용을 두지 않는다」 → 합본은 **배너 없으면 덮어쓰기를 거부**한다
 *      (사람이 고친 흔적이면 멈춘다 · `--force` 로만 지나간다).
 *   ② 「원본을 적어라」 → 합본 머리에 **원본 두 경로 · 바이트 · sha256** 을 적는다.
 *      배너가 요구하는 것을 배너 자신이 갖고 있어야 한다.
 *   ③ 「모르면 터진다」 → 지시의 `다음보고:` 가 없거나 그 보고 파일이 없으면 **폴백을 채우지 않고 종료**한다.
 *
 * ⚠️ **이 도구가 안 보는 것**: 내용 정합(지시 조건 ↔ 보고 조건 표) · 절 이름 규약 ·
 *    보고가 그 지시의 것인지(파일명 번호만 본다).
 *
 * ⚠️ **재현성** — 배너에 `만든 시각`이 들어가므로 **바이트가 실행마다 다르다**(의도).
 *    합본을 재현성 비교 대상으로 쓰지 마라. 비교는 **원본 두 파일의 sha256** 으로 한다(배너에 있다).
 */
import { readFileSync, writeFileSync, existsSync, readdirSync } from 'node:fs';
import { execFileSync } from 'node:child_process';
import { createHash } from 'node:crypto';
import { fileURLToPath } from 'node:url';
import { dirname, join, normalize, relative } from 'node:path';
import { isMain } from './_is-main.mjs';
import { offConventionOf, offConventionLine } from './_round-naming.mjs';

const ROOT = normalize(join(dirname(fileURLToPath(import.meta.url)), '..'));
export const DIR = join(ROOT, '.Lumi_doc', 'supervisor');
export const BANNER_HEAD = '<!-- 생성물 — 손으로 고치지 마라 -->';

const rel = (p) => relative(ROOT, p).replace(/\\/g, String.fromCharCode(47));
const sha = (b) => createHash('sha256').update(b).digest('hex');

/** `seq` 로 시작하는 파일 하나를 찾는다. **여럿이면 터진다**(추측으로 고르지 않는다). */
export function findOne(seq, dirn = DIR, kind = '', design = false) {
  // 디자인 계열은 파일명이 `D0001-order-…` 인데 머리말 `seq:` 는 `D-0001` 이다 — 둘 다 받는다.
  const stem = design ? String(seq).replace(/^D-?/i, 'D-?') : seq;
  const re = new RegExp(`^${stem}-${kind}`);
  const hits = readdirSync(dirn).filter((f) => re.test(f) && f.endsWith('.md'));
  if (hits.length === 0) throw new Error(`${seq}${kind ? `-${kind}` : ''}* 파일이 없다 — 폴백으로 채우지 않는다`);
  if (hits.length > 1) throw new Error(`${seq}${kind ? `-${kind}` : ''}* 가 ${hits.length}개다(${hits.join(', ')}) — 어느 것인지 사람이 정해라`);
  return join(dirn, hits[0]);
}

/** 머리말에서 한 키를 읽는다(`다음보고:    0031`). 없으면 null. */
export function frontMatter(text, key) {
  const m = text.match(new RegExp(`^${key}\\s*:\\s*(\\S+)`, 'm'));
  return m ? m[1] : null;
}

export function buildMerge(seq, now = new Date()) {
  const key = String(seq);
  if (!/^D?-?\d{4}$/i.test(key)) throw new Error(`번호 형식이 아니다: ${seq} — 코드 계열 \`NNNN\` 또는 디자인 계열 \`D0001\`/\`D-0001\``);
  const design = /^D/i.test(key);

  const orderPath = findOne(key.replace(/^D-?/i, design ? 'D' : ''), DIR, 'order', design);
  const orderRaw = readFileSync(orderPath);
  const orderTxt = orderRaw.toString('utf8');
  const state = frontMatter(orderTxt, '상태') || '(머리말에 없음)';

  /* ★ⓔ **없는 것과 안 만든 것을 갈라라.** 조용한 skip 은 그 둘을 같은 침묵으로 만든다.
   *   pair 상태는 셋이다 — ①있다 ②**아직** 없다(대기) ③**원리적으로** 없다(디자인 트랙 · 셋째 트랙은
   *   사람이 옮기므로 짝 보고가 생길 자리가 없다 · `README §1-d`).
   *   어느 경우에도 **합본은 만든다** — 만들지 않으면 「없다」가 「안 봤다」와 구별되지 않는다. */
  let reportPath = null, reportRaw = null, pair;
  if (design) {
    pair = { code: '원리적으로 없음', why: '디자인 계열 — 셋째 트랙은 사람이 옮긴다(`README §1-d`: 디자인 트랙에는 지시서를 만들지 않는다). 짝이 되는 보고가 **생길 자리가 없다**.' };
  } else {
    const next = frontMatter(orderTxt, '다음보고');
    if (!next || !/^\d{4}$/.test(next)) {
      pair = { code: '선언 없음', why: `머리말에 \`다음보고:\` 가 없거나 번호가 아니다(읽은 값: ${next}) — **추측으로 짝을 고르지 않는다.**` };
    } else {
      try {
        reportPath = findOne(next, DIR, 'report');
        reportRaw = readFileSync(reportPath);
        pair = { code: '있음', why: '' };
      } catch {
        /* ★`0253` — 그 번호에 **판정**이 왔으면 짝 보고는 **안 온다**(이 판정은 커밋으로 끝났다 · `README §10-a`).
         *   옛 판은 「아직 없다(대기)」로 적었다 — 영영 안 올 것을 기다린다고 적는 거짓이었다. */
        let nextOrder = null;
        try { nextOrder = findOne(next, DIR, 'order'); } catch { /* 판정도 없다 — 아래 「아직 없음」 */ }
        pair = nextOrder
          ? { code: '판정으로 이어짐', why: `\`다음보고: ${next}\` 자리에 **판정**(\`${rel(nextOrder)}\`)이 왔다 — 이 발주는 보고 없이 **커밋으로 끝났다**(\`README §10-a\`). 닫힘사유: ${frontMatter(orderTxt, '닫힘사유') || '(머리말에 없음)'}` }
          : { code: '아직 없음', why: `\`다음보고: ${next}\` 는 선언돼 있는데 \`${next}-report-*.md\` 가 **아직 없다**(작업 트랙 대기). **없는 것이 아니라 안 만들어진 것이다.**` };
      }
    }
  }

  const banner = [
    BANNER_HEAD,
    '',
    `# 회차 합본 ${key} — **생성물이다. 손으로 고치지 마라.**`,
    '',
    '> 고칠 곳은 **원본**이다. 이 파일은 다시 만들면 통째로 덮어써진다.',
    '> `round-v2` 는 **쓰기를 갈라 두고 읽기만 합친다** — 한 파일을 둘이 고치면 깨지기 때문이다(`0004`·`0006`).',
    '',
    `- **만든 명령**: \`node tools/bridge-round.mjs --merge ${key}\``,
    `- **만든 시각**: ${now.toISOString()} (배너에 시각이 들어가므로 **합본 바이트는 실행마다 다르다** — 재현성 비교는 아래 원본 sha256 로 한다)`,
    `- **지시 상태**(머리말 \`상태:\`): **${state}**`,
    `- **원본 ①(지시 · 감독 소유)**: \`${rel(orderPath)}\` · **${orderRaw.length.toLocaleString('en-US')} B** · \`sha256 ${sha(orderRaw).slice(0, 16)}…\``,
    reportRaw
      ? `- **원본 ②(보고 · 작업 트랙 소유)**: \`${rel(reportPath)}\` · **${reportRaw.length.toLocaleString('en-US')} B** · \`sha256 ${sha(reportRaw).slice(0, 16)}…\``
      : `- **원본 ② 없음 — ⚠️ 보고 없음 · 지시만 합본.** 사유(**${pair.code}**): ${pair.why}`,
    '',
    '---',
    '',
  ].join('\n');

  const body = reportRaw
    ? `${banner}${orderTxt.trimEnd()}\n\n---\n\n${reportRaw.toString('utf8').trimEnd()}\n`
    : `${banner}${orderTxt.trimEnd()}\n`;
  return { body, orderPath, reportPath, out: join(DIR, `${key}.md`), pair, state,
    orderBytes: orderRaw.length, reportBytes: reportRaw ? reportRaw.length : 0 };
}

/* ══ 회차 체인 감사 (2026-08-18 신설 · 지시 0034 조건 3) ═══════════════════════
 * ★**어긋남을 지금까지 사람이 눈으로 맞춰 왔다.** 그래서 여섯 회차가 어긋난 채 서 있었고 아무도 몰랐다.
 *   정합은 **문자열·수·존재**다 — `README §6-b` 물음 ①에 「그렇다」가 나오므로 **코드가 든다.**
 *
 * 보는 것: `seq` 연속·중복 · `방향` · `선행` 이 실재하나 · `다음보고` 가 가리키는 보고가 있나 ·
 *          `상태` 3값 · 필수 키 유무(`§2`) · `읽은시각` 미기입(order) · order↔report 짝 · **안 닫힌 회차**.
 *
 * ⚠️ **안 보는 것**: 본문 내용 · 조건 이행 여부 · 날짜의 타당성 · 트랙 값의 정합 ·
 *   `닫힘사유` 의 내용(있나만 본다) · **머리 블록 밖의 어떤 것도**.
 *
 * ⚠️ **소급 FAIL 로 만들지 않는다**(ⓒ) — `RETRO_UNTIL` 이하는 지적하되 **FAIL 로 세지 않고**
 *   「소급 제외 N건」으로 찍는다. 과거가 전부 빨개지면 검사가 아니라 파업이다.
 */
export const HEAD_KEYS_COMMON = Object.freeze(['seq', '방향', '트랙', '선행', '발신', '상태']);
export const STATES = Object.freeze(['열림', '닫힘', '폐기']);
/** 이 seq 이하는 지적만 하고 FAIL 로 세지 않는다(0033 이하 · 지시 0034 조건 3ⓒ). */
export const RETRO_UNTIL = 33;

/* ══ 신설 규율의 소급 경계 (2026-08-20 · 지시 0060 조건 3ⓑ·ⓒ·ⓓ) ═════════════
 * ★**소급하면 옛 회차가 전부 빨개지고 그건 검사가 아니라 파업이다**(`needleHygiene` 선례).
 *   대신 **면제 수를 규율별로 찍는다** — 안 찍으면 「안 본 것」과 「없는 것」이 같아진다.
 *
 * 규율:
 *   `단조성`   — `발신` ≤ `읽은시각`. **감독이 두 번 어긴 자리**(`0054`·`0056`·`0058` 의 지어낸 `발신`).
 *                그래서 사람의 주의가 아니라 **게이트**로 옮긴다.
 *   `지시서해시` — 보고의 `읽은지시서` 에 **바이트와 sha256 이 실제로 있나**(키 존재만으론 모자랐다).
 *   `두해시`   — ★**채우기 전 · 채운 뒤 해시 둘 다.** `0055` 는 했고 `0059` 는 못 했다 —
 *                **그 차이가 사람이면 또 샌다**(지시 0060 §2-②). `읽은시각` 을 채우면 파일이 바뀌므로
 *                **읽은 판본을 가리키려면 두 값이 필요하다.**
 *   `읽은스냅샷` — ★**어느 세계를 쟀나**(`README §2-b` · 2026-08-21 배선 · 지시 0066 조건 4ⓑ).
 *                `읽은지시서` 가 **「무슨 지시를 읽었나」**라면 이건 **「무슨 컴프를 쟀나」**다.
 *                실사고: `0063` 은 **16:49** 판을 재고 저장소는 **17:23** 판이었다 — 보고가
 *                「재임포트 0」이라고 적은 뒤에 재임포트가 일어났고, **감독이 판정 직전에 다시 열어서** 잡았다.
 *                ⚠️ **경로만으론 모자란다** — 정본 파일명은 안 바뀌고 내용만 바뀐다. 그래서
 *                `지시서해시` 와 **같은 형식**(바이트 + sha256)을 요구한다.
 *   ★`선행읽은시각` — **보고가 가리킨 판정의 `읽은시각` 이 실제로 시각인가**(2026-09-21 · 판정 `0284 §1-ⓕ`).
 *                실사고: `0282` 의 칸이 **비어 있는 채로 회차가 끝났고**, 보고를 쓰다 발견했다(`0283 §0-③`).
 *                ⚠️★**왜 기존 `읽은시각` 축이 못 잡았나** — 그 축은 「빈 문자열인가」만 본다.
 *                `0282` 의 칸에는 **`—`** 가 들어 있었고 그건 **비어 있지 않다** ⇒ 조용히 통과했다.
 *                ⇒ 이 축은 `readAtKind()` 로 **`값`인지**를 묻는다(`자리표시`·`빈칸` 둘 다 운다).
 *                ★**좁히는 쪽이다** — 더 많이 운다. 옛 빈 칸은 소급 경계 아래라 **세어서 등재**한다.
 *                ⚠️★**이 축이 못 보는 것**: 「**그때** 비어 있었나」. 파일의 **지금** 상태를 본다 —
 *                뒤늦게 채우면(`0282` 의 `e977458`) 이 자는 조용해진다. 그 사실이 이 자의 한계이고,
 *                「늦게 채운 것」은 **보고가 적어야** 한다(자가 대신 못 본다).
 */
export const RULE_SINCE = Object.freeze({ 단조성: 60, 지시서해시: 61, 두해시: 61, 읽은스냅샷: 67, 도착커밋: 92, 직전판정: 254, 선행읽은시각: 284 });

/**
 * ★★**번호 규약이 바뀌었다**(2026-09-15 · 판정 `0253 §1-ⓓ` · `README §10-a`) — **연속 · 짝홀 교대 폐기 · `방향:` 칸이 정본**.
 *   판정 뒤 판정 **허용**(보고 없이 커밋으로 끝난 판정은 **감독이 닫는다**) · 에스컬레이션 뒤 에스컬레이션 ⛔ ·
 *   `읽은지시서` 는 언제나 **직전 판정**.
 *   ⚠️이 자가 가정하던 것(`0253 §2-③` 전수): 「`다음보고` 자리에 오는 것은 보고다」 — ①`--merge` 짝 ②⑥ 파일 존재만 봄
 *   ③예약 구멍(「아직 안 쓴 것」) ④진행 중(「예약 보고가 없고 마지막 보고보다 뒤」). ⇒ 이 경계 **위**에서는 규약을 따른다:
 *   예약·진행 중은 **맨 끝 문서 하나**에만 선다(연속이라 그 아래 구멍은 결번이다) · 판정이 판정으로 이어져도 앞 판정이 열려 있는 것은 **결함이 아니다**(`openBeforeOrder` 목록 · `0254` 가 실물 · 닫는 것은 감독) ·
 *   보고의 바로 앞은 **판정**이고 `읽은지시서` 가 그 파일을 가리켜야 한다(`직전판정`).
 *   ⛔아래는 옛 규약 그대로다(소급하면 옛 회차가 파업한다 · 면제 수를 찍는다).
 */
export const CONSECUTIVE_SINCE = 252;

/**
 * ★★★**머리 시각의 눈금**(2026-09-01 · 지시 `0142` 조건 2 · ⚠️발주와 다르게 답한 자리).
 *
 * `발신`·`읽은시각` 은 둘 다 `YYYY-MM-DDTHH:MM` — **초를 버린다.** 눈금이 1분인 자다.
 * ⇒ **1분짜리 역전은 측정이 아니라 반올림이다.** 검사는 **자보다 잘게 재지 않는다.**
 *
 * ⚠️★**이건 「두 기계 오차 허용치」가 아니다.** 그건 파생하지 못했고(표본 판정 불가 · `0058` 이
 * 「두 시계가 어긋난 게 아니다」를 이미 쟀다) **세우지 않았다** — 없는 자를 세우느니 「아직 없다」다.
 * ⇒ 이 상수는 **입력 형식에서 나온다.** 형식이 `HH:MM:SS` 가 되면 **0 으로 내려가야 한다.**
 */
export const RESOLUTION_MIN = 1;

/**
 * ★★**면제 — 규율이 옳고 그 회차가 못 지킨 것**(2026-08-25 · 지시 `0092` 조건 1ⓓ).
 *
 * `RULE_SINCE` 는 **경계 아래 전부**를 면제한다(신설 규율의 소급 금지).
 * 이건 다르다 — **경계 위인데 개별 사유로** 면제하는 자리다. ⇒ **사유·판정자를 들고 다닌다.**
 *
 * > ★**지우지 않는다.** 지우면 「그 회차는 지켰다」가 되고, 그건 거짓이다.
 *   ⚠️ **면제는 통과가 아니라 「못 지킨 것을 안 세기로 한 것」이다** — 그래서 **세고 찍는다.**
 */
export const EXEMPTIONS = Object.freeze([
  {
    seq: 91, code: '두해시', by: '지시 0092 §1(감독 판정)',
    why: '★**절차 구멍이다 — 개인의 주의로 못 막는 자리였다.** 발주는 **다음 회차가 커밋**해서 '
      + '발행부터 그때까지 **미추적**이고, 그 사이에 `읽은시각` 이 채워진다 → **채우기 전 판본이 영영 안 남는다.** '
      + '`git show` 로도 복원 불가. ⇒ **처방은 사람이 아니라 절차**(`도착커밋` 규율 신설 · `0092` 조건 1ⓐ)',
  },
  {
    seq: 236, code: '도착커밋', by: '지시 0238 조건 1-a(감독이 `git mv` 근거를 줬다)',
    why: '★★**이름을 고치면 「도착 커밋」의 계보가 끊긴다.** 이 자는 `log --diff-filter=A`(파일이 **더해진** 커밋)로 '
      + '채우기 전 판본을 찾는데, `git mv` 뒤에는 **새 이름으로 더해진 커밋이 없다**(git 이 이름 바꿈으로 본다). '
      + '⇒ 「미커밋」으로 잡히지만 **절차는 지켰다**: 채우기 전 판본은 **옛 이름** `0236-the-marker-was-A-not-B.md` 의 '
      + '도착 커밋 `4c3ed12` 에 있고, `읽은시각` 은 그 다음 커밋에서 채웠다. '
      + '⛔**자를 넓혀서 초록으로 만들지 않았다** — `--no-renames` 를 켜면 이번엔 **「채운 뒤 커밋」**으로 '
      + '거짓이 된다(이름을 바꾼 시점엔 이미 채워져 있었다). ★**둘 다 거짓이라 등재가 답이다.**',
  },
]);
const isExempt = (seq, code) => EXEMPTIONS.some((e) => e.seq === seq && e.code === code);

/**
 * ★★**이름 붙은 결번**(지시 `0428` §3·§5 행 1 · BR) — 감독 번호 오기 12.
 *
 * `README §2-d`(예약한 번호를 자기 문서에 안 쓴다)를 `§10-a`(번호 연속)보다 앞세워 `0407`~`0427` 이
 * 홀수 번호만 냈다 → 짝수(+`0405`·`0406`)가 파일 없는 구멍으로 남았다. **도구가 옳다 · 파일 이름 바꾸기 0 ·
 * 빈 회차 파일 0 · 옛 `다음보고:` 고치기 0.** ⇒ 구멍을 **이름을 붙여 등재**한다.
 *
 * ⛔**결번 판정 일반 완화가 아니다** — 이 목록(얼린 12)에 **없는** 결번은 그대로 `missing` 에 남아 C4 가 운다.
 * ⛔**목록은 자라지 않는다**(모든 원소 < 428 · C4b ②). 새 결번을 여기 넣으면 시험이 빨개진다.
 * ⚠️**좁힌 범위:** 이 목록은 「번호」만 면제한다 — 본문·`다음보고` 가 가리키는 **다른 결함**은 안 가린다.
 */
export const NUMBER_SLIPS = Object.freeze([405, 406, 408, 410, 412, 414, 416, 418, 420, 422, 424, 426]);
export const NUMBER_SLIP_WHY = '감독 번호 오기 — README §2-d 를 §10-a 보다 앞세움 · `0407`~`0427` · `0428 §3`';

/**
 * `git` 한 번. **못 돌면 `null`** — ★「확인 불가」와 「위반」을 가른다.
 *
 * ⚠️ **`maxBuffer` 기본 1MB 를 넘기면 조용히 던진다** — 실측: `log --diff-filter=A -p` 가
 *   그 선을 넘어 **48건 전부 「확인 불가」**로 떨어졌다. ★그때 「위반 0」으로 안 적힌 것이
 *   이 갈래를 둔 이유다(안 그랬으면 **깨진 검사가 초록으로 보였다**).
 */
function git(args) {
  try {
    return execFileSync('git', args,
      { cwd: ROOT, encoding: 'utf8', stdio: ['ignore', 'pipe', 'ignore'], maxBuffer: 64 * 1024 * 1024 });
  } catch { return null; }
}

/**
 * ★★**발주 도착 커밋 검사**(지시 `0092` 조건 1ⓒ) — **채우기 전 판본이 이력에 있나.**
 *
 * `읽은시각` 을 채우면 파일 바이트가 바뀐다. 그 전 판본이 **커밋에 없으면**
 * 「무슨 지시를 읽었나」를 **영영 못 가린다**(그게 `0091` 결함의 실제 원인이었다).
 *
 * ⚠️ **이 검사가 보는 것 / 안 보는 것**:
 *   - **본다**: 발주 파일의 **최초 커밋 판본에서 `읽은시각` 이 비어 있나**.
 *   - **안 본다**: 그 커밋이 *읽기 전에* 찍혔는지(커밋 시각은 사후 조작 가능) · 내용이 옳은지.
 *   ★그래서 이건 **「판본이 복원 가능한가」** 검사이지 **「순서를 지켰나」** 검사가 아니다.
 *
 * ★★**첫 판은 `0028`·`0030`·`0032` 를 `ok` 로 셌다 — 틀렸다.** 그 셋은 「채우기 전에 커밋한 것」이 아니라
 *   ★**애초에 `읽은시각` 을 안 채운 것**이다(오늘도 비어 있다). **빈 채로 커밋된 것**과
 *   **채우기 전에 커밋한 것**은 커밋 판본만 보면 **같아 보인다** — ⇒ **지금 파일도 같이 본다.**
 *   (안 채운 것은 `읽은시각` 규율이 따로 잡는다 — 이 축이 대신 세면 **두 번 세거나 안 세게 된다**.)
 * @returns {{seq:number, file:string, verdict:'ok'|'미기입'|'채운뒤커밋'|'미커밋'|'확인불가'}[]}
 */
const arrivalCache = new Map();
/**
 * ★**`읽은시각` 칸이 무엇인가** — 셋을 가른다(2026-08-26 · 지시 `0096` 회차 실측).
 *   `값`(관측 시각) · `자리표시`(감독이 남긴 안내문) · `빈칸`.
 * ⚠️ **`값` 의 잣대는 「시각처럼 생겼나」다** — 형식이 바뀌면 여기가 먼저 터져야 한다.
 * @returns {'값'|'자리표시'|'빈칸'}
 */
export function readAtKind(raw) {
  const s = String(raw || '').trim();
  if (!s) return '빈칸';
  return /^\d{4}-\d{2}-\d{2}T\d{2}:\d{2}/.test(s) ? '값' : '자리표시';
}

export function arrivalAudit(dirn = DIR) {
  /* ★**메모이즈** — 발주 하나당 `git` 을 **두 번** 부른다(48장 = 90여 프로세스).
   *   첫 판은 테스트가 이걸 루프 안에서 불러 **300초를 넘겼다** — 이 저장소가 만난 O(n²) 계열의 사촌이다.
   *   ⚠️ 캐시는 **프로세스 수명** 동안만이고 키는 디렉터리다(합성 디렉터리를 섞어 쓰지 마라). */
  if (arrivalCache.has(dirn)) return arrivalCache.get(dirn);
  const out = [];
  /* ★**추가 커밋의 diff 를 한 번에 읽는다** — 파일마다 `log`+`show` 를 부르면 90여 프로세스다.
   *   `--diff-filter=A -p` 는 **최초 판본의 전 줄**을 `+` 로 준다 → 거기서 `읽은시각` 을 바로 읽는다. */
  const log = git(['log', '--diff-filter=A', '-p', '--format=COMMIT %H', '--', rel(dirn)]);
  const firstOf = new Map();                       // 파일명 → {commit, 읽은시각(최초 판본)}
  if (log !== null) {
    let commit = '';
    let cur = null;
    for (const line of log.split('\n')) {
      if (line.startsWith('COMMIT ')) { commit = line.slice(7).trim(); continue; }
      const m = /^\+\+\+ b\/(.*)$/.exec(line);
      if (m) { cur = m[1].split('/').pop(); if (!firstOf.has(cur)) firstOf.set(cur, { commit, read: null }); continue; }
      const r = /^\+읽은시각\s*:\s*(.*)$/.exec(line);
      if (r && cur && firstOf.has(cur) && firstOf.get(cur).read === null) firstOf.get(cur).read = r[1].trim();
    }
  }
  for (const f of readdirSync(dirn).filter((x) => /^\d{4}-order-.*\.md$/.test(x)).sort()) {
    const seq = Number(f.slice(0, 4));
    if (log === null) { out.push({ seq, file: f, verdict: '확인불가' }); continue; }
    const first = firstOf.get(f);
    if (!first) { out.push({ seq, file: f, verdict: '미커밋' }); continue; }
    /* ★**지금 파일이 안 채워져 있으면** 「채우기 전 커밋」이 아니라 **애초에 미기입**이다 —
     *   커밋 판본만 보면 둘이 같아 보인다(첫 판이 여기서 틀렸다). */
    const nowFilled = kv(headOf(readFileSync(join(dirn, f), 'utf8')), '읽은시각');
    /* ★★2026-08-26 — **자리표시를 값으로 읽고 있었다**(지시 `0096` 회차 실측).
     *   `0096` 발주는 `읽은시각: (작업 트랙이 채운다 — README §2-a …)` 로 왔다. **비어 있지 않다.**
     *   그래서 절차를 **정확히 지켰는데도**(도착 커밋 `0dfec49` → 그 뒤 기입) `채운뒤커밋` 으로 잡혔다.
     *   ⇒ ★**자리표시는 값이 아니다 — 「비었나」로 묻는 검사는 자리표시를 값으로 읽는다.**
     *   (「`0` 과 `undefined` 를 가른다」·「지어낸 자리를 남기지 마라」와 같은 계열)
     *   ⚠️ **자리표시였다는 사실은 버리지 않는다** — `placeholder` 로 세어서 남긴다. */
    const firstKind = readAtKind(first.read);
    const verdict = firstKind === '값' ? '채운뒤커밋' : (nowFilled ? 'ok' : '미기입');
    out.push({ seq, file: f, verdict, firstCommit: first.commit.slice(0, 7),
      placeholder: firstKind === '자리표시' ? first.read : undefined });
  }
  arrivalCache.set(dirn, out);
  return out;
}

/**
 * ★**미추적 구간을 갖는 산출물**(감독 예상 「가」 · 지시 `0092` 조건 1ⓒ 확장).
 *
 * 발주만 그런 게 아니다 — **감독이 쓰고 내가 커밋하는 파일 전부**가 같은 구간을 갖는다.
 * ★**소유가 나뉜 자리에 이력 공백이 생긴다.** 지금 **열려 있는** 구간을 찍는다.
 */
export function openWindows(dirn = DIR) {
  const st = git(['status', '--porcelain', '--', rel(dirn)]);
  if (st === null) return null;                       // ★확인 불가를 0 으로 적지 않는다
  return st.split('\n').filter(Boolean).map((l) => ({
    state: l.slice(0, 2).trim(), file: l.slice(3).trim().split('/').pop(),
  }));
}

const headOf = (text) => {
  const m = text.match(/^---\n([\s\S]*?)\n---/);
  return m ? m[1] : '';
};
const kv = (head, key) => {
  const m = head.match(new RegExp(`^${key}\\s*:\\s*(.*)$`, 'm'));
  return m ? m[1].trim() : null;
};

/**
 * ★한 키의 **여러 줄 값**을 모아 준다 — `읽은지시서` 는 이어지는 들여쓴 줄(`↳ …`)에
 * **두 번째 해시**를 싣는다. `kv` 는 첫 줄만 보므로 그것만으로는 **있는 값을 없다고 말한다.**
 */
const readBlockOf = (head, key) => {
  const lines = head.split(/\r?\n/);
  const i = lines.findIndex((l) => new RegExp(`^${key}\\s*:`).test(l));
  if (i < 0) return '';
  const out = [lines[i]];
  for (let j = i + 1; j < lines.length; j += 1) {
    if (/^\S/.test(lines[j])) break;          // 다음 키가 시작되면 끝
    out.push(lines[j]);
  }
  return out.join(' ');
};

/** `supervisor/` 의 회차 파일 전건을 읽어 머리 블록을 판정한다. */
/** `slips` 는 뮤테이션 시험용 주입구다(기본 = 얼린 `NUMBER_SLIPS`) — 운영 호출은 인자를 안 준다. */
export function chainAudit(dirn = DIR, slips = NUMBER_SLIPS) {
  const files = readdirSync(dirn)
    .filter((f) => /^\d{4}-(order|report)-.*\.md$/.test(f))
    .sort();
  const docs = files.map((f) => {
    const text = readFileSync(join(dirn, f), 'utf8');
    const head = headOf(text);
    const seq = Number(f.slice(0, 4));
    return { file: f, seq, head,
      방향: kv(head, '방향'), 트랙: kv(head, '트랙'), 선행: kv(head, '선행'),
      /* ★정정 필드는 **둘**이다(`README §9`) — `발신정정`(잰 시각이 틀림 · 앞으로만) ·
       *   `판정정정`(내용·판정이 바뀜 · 방향 무관). 안 읽으면 뒤 검사가 둘을 뭉갠다. */
      발신: kv(head, '발신'), 발신정정: kv(head, '발신정정'), 판정정정: kv(head, '판정정정'),
      상태: kv(head, '상태'), 닫힘사유: kv(head, '닫힘사유'),
      다음보고: kv(head, '다음보고'), 읽은시각: kv(head, '읽은시각'),
      읽은지시서: kv(head, '읽은지시서'), 읽은스냅샷: kv(head, '읽은스냅샷'),
      /* ★★**파일명은 구조다 — 아무 데나 찾으면 슬러그에 속는다**(2026-08-25 실측).
       *   앞 판은 `/-order-/` 라 **이름 어디에든** `-order-` 가 있으면 발주로 봤다.
       *   `0087-report-the-order-collided-with-itself.md` 는 **보고서인데 슬러그에 `order` 가 있어**
       *   발주로 잡혔고 지적 셋이 한꺼번에 떴다(방향 불일치 · 다음보고 없음 · 읽은시각 없음).
       *   ★**세 지적 모두 오탐**이었고, 원인은 **내가 고른 슬러그**다.
       *   ⇒ **`NNNN-<방향>-` 자리에 고정**한다 — 이름의 구조를 구조로 읽는다. */
      kindFromName: /^\d{4}-order-/.test(f) ? 'order' : 'report' };
  });
  const bySeq = new Map(docs.map((d) => [d.seq, d]));
  const issues = [];
  const openBeforeOrder = [];                // ★판정이 판정으로 이어졌는데 앞 판정이 열림(결함 아님 · `0254` 실물)
  const exemptCount = Object.fromEntries(Object.keys(RULE_SINCE).map((k) => [k, 0]));
  /** ★개별 면제(`EXEMPTIONS`)는 **소급 경계와 따로** 센다 — 뭉치면 사유가 사라진다. */
  const named = [];
  let unknownArrival = 0;                    // ★git 을 못 돌린 건수 — 「위반 0」과 가른다
  const add = (seq, code, msg) => issues.push({ seq, code, msg, retro: seq <= RETRO_UNTIL });
  /** 신설 규율은 **경계 이후만** 강제하고, 그 아래는 **면제로 센다**(ⓓ). */
  const addSince = (seq, code, msg) => {
    if (seq < RULE_SINCE[code]) { exemptCount[code] += 1; return; }
    if (isExempt(seq, code)) { named.push({ seq, code, msg }); return; }
    issues.push({ seq, code, msg, retro: false });
  };
  /** `2026-08-20T14:55+09:00` 같은 값에서 비교 가능한 문자열만 뽑는다(시간대 표기는 같다고 본다). */
  const stamp = (v) => (String(v || '').match(/\d{4}-\d{2}-\d{2}T\d{2}:\d{2}/) || [null])[0];

  for (const d of docs) {
    // ① 필수 키
    for (const k of HEAD_KEYS_COMMON) {
      if (!d[k] && k !== 'seq') add(d.seq, '필수키', `\`${d.file}\` 머리에 \`${k}:\` 가 없다`);
    }
    // 파일명 네 자리 ↔ 머리 `seq:` 가 같은가. (형식은 위 파일명 정규식이 이미 걸렀다 —
    //  `String(number)` 로 형식을 다시 보면 **전 파일이 걸린다**. 검사가 전부에 뜨면 그건 신호가 아니다.)
    const headSeq = kv(d.head, 'seq');
    if (headSeq !== null && Number(headSeq) !== d.seq) add(d.seq, 'seq', `\`${d.file}\` 머리 seq \`${headSeq}\` ↔ 파일명 \`${String(d.seq).padStart(4, '0')}\``);
    // ② 방향 ↔ 파일명
    if (d.방향 && d.방향 !== d.kindFromName) add(d.seq, '방향', `\`${d.file}\` 방향 \`${d.방향}\` ↔ 파일명 \`${d.kindFromName}\``);
    // ③ 상태 3값
    if (d.상태 && !STATES.includes(d.상태)) add(d.seq, '상태', `\`${d.file}\` 상태가 3값이 아니다: \`${d.상태.slice(0, 40)}\``);
    // ④ 닫힘·폐기인데 사유 없음
    if (d.상태 && d.상태 !== '열림' && (!d.닫힘사유 || d.닫힘사유 === '—')) add(d.seq, '닫힘사유', `\`${d.file}\` 상태 \`${d.상태}\` 인데 닫힘사유가 비었다`);
    // ⑤ 선행이 실재하나
    if (d.선행 && d.선행 !== '—') {
      const p = Number(String(d.선행).match(/\d{4}/)?.[0]);
      if (!Number.isNaN(p) && !bySeq.has(p)) add(d.seq, '선행', `\`${d.file}\` 선행 \`${d.선행}\` 파일이 없다`);
    }
    // ⑥ order 전용 — 다음보고 · 읽은시각
    if (d.kindFromName === 'order') {
      if (!d.다음보고) add(d.seq, '다음보고', `\`${d.file}\` order 인데 \`다음보고:\` 가 없다`);
      else if (!bySeq.has(Number(d.다음보고)) && slips.includes(Number(d.다음보고))) {
        // ★이름 붙은 결번을 가리키는 예약 — 개별 면제 칸(`named`)으로. 지우지 않고 센다.
        named.push({ seq: d.seq, code: '다음보고', slip: true,
          msg: `\`${d.file}\` 다음보고 \`${d.다음보고}\` — 이름 붙은 결번(${NUMBER_SLIP_WHY})` });
      }
      else if (!bySeq.has(Number(d.다음보고))) add(d.seq, '다음보고', `\`${d.file}\` 다음보고 \`${d.다음보고}\` 보고가 아직 없다`);
      else if (bySeq.get(Number(d.다음보고)).kindFromName === 'order' && d.상태 === '열림') {
        /* ★그 자리에 **판정**이 왔는데 이 판정이 아직 `열림` 이다.
         *   ⚠️`0253` 첫 판은 이것을 **결함**(`닫힘누락`)으로 셌다 — 그런데 감독이 `0254` 를 「`0253` 은 실행 중 · ⛔안 닫는다」로
         *   **앞 판정을 연 채** 냈고 감사가 그것을 결함으로 냈다. `README §10-a` 는 「커밋으로 **끝난** 판정은 감독이 닫는다」이지
         *   「다음 판정 전에 닫아야 한다」가 아니다 ⇒ ★**규약보다 좁힌 것은 내 자였다.**
         *   ⇒ 결함으로 안 세고 **목록으로 든다**(`openBeforeOrder` · 닫는 것은 감독). 옛 판은 이 자리를 아예 안 봤다. */
        openBeforeOrder.push(d.seq);
      }
      if (!d.읽은시각 || /수신자가 채운다/.test(d.읽은시각)) add(d.seq, '읽은시각', `\`${d.file}\` \`읽은시각\` 미기입 — **도착했는지 모르는 상태**다`);
      // ★단조성 — 읽은 시각이 보낸 시각보다 앞설 수 없다(지시 0060 조건 3ⓑ).
      /* ★★**정정 필드를 읽는다**(2026-09-01 · 지시 `0142` 조건 1ⓐ).
       *   `발신정정` 이 있으면 **그 값으로** 본다. ⚠️★**면제 목록을 안 만든다**(1ⓑ) —
       *   `seq` 를 나열하는 순간 그건 면제다. **필드가 있느냐만** 본다. */
      /* ★★**정정 필드는 둘이다**(2026-09-03 · `README §9` · 지시 `0172` 조건 3ⓑ).
       *   `발신정정` = **잰 시각이 틀렸다**(안 재고 적었다) ⇒ ⚠️**앞으로만** 간다.
       *   `판정정정` = **내용·판정이 바뀌었다**(사실이 새로 들어왔거나 Kenny 가 뒤집었다)
       *                ⇒ **방향 무관**(발신보다 뒤인 것이 정상이다).
       *   ★그래서 `정정방향` 은 **`발신정정` 에만** 건다. ★단 **원문 보존**(`정정원문`)은 **둘 다** 문다.
       *   ⚠️이 갈래는 `0170` 이 만들었다 — 판정이 뒤집힌 정정을 `발신정정` 으로 적어 검사가 물었고,
       *   ★**틀린 것은 검사가 아니라 고른 필드였다**(그 검사가 스스로 「가정을 다시 재라」고 적어 뒀다). */
      const orig = stamp(d.발신), fixed = stamp(d.발신정정), verdictFixed = stamp(d.판정정정);
      /* 「보낸 시각」은 **시각 정정**만 따른다 — 판정 정정은 시각을 고치는 것이 아니다. */
      const sent = fixed || orig, read = stamp(d.읽은시각);

      /* ★★**형식은 하나뿐이다**(2026-09-01 · 지시 `0144` 조건 2).
       *   정정 장치는 **이미 있었다** — `0056`·`0058` 이 `발신:` **줄 안에** `★정정(…)` 을 달아 고쳤다.
       *   ⇒ 형식이 둘이 되면 **다음 사람이 둘 다 안 읽는다.** 감독이 둘을 필드로 옮겼고(`0144 §2`),
       *   이 줄은 **되돌아오는 것**을 막는다.
       *
       *   ⚠️★**첫 정규식이 옳은 형식을 위반으로 잡을 뻔했다** — `지어냈다` 로 찾으면
       *   지금의 **바른** 머리(`⛔이 값은 안 잰 값이다 — 재지 않고 지어냈다`)가 전부 걸린다.
       *   ⇒ 보는 것은 **「정정이 이 줄에 있느냐」** 뿐이다:
       *     ① `발신:` 줄에 `정정` 이라는 말이 있다(정정은 **필드**의 일이다)
       *     ② `발신:` 줄에 시각이 **둘 이상**(고친 값을 줄 안에 끼워 넣었다)
       *   ★소급 위반 **0** 을 먼저 재고 걸었다(2026-09-01 · 회차 143 전수). */
      const sentLine = (d.head.match(/^발신:.*$/m) || [''])[0];
      const inlineStamps = (sentLine.match(/\d{4}-\d{2}-\d{2}T\d{2}:\d{2}/g) || []).length;
      if (/정정/.test(sentLine) || inlineStamps > 1) {
        add(d.seq, '정정형식', `\`${d.file}\` **\`발신:\` 줄 안에서 정정하고 있다**`
          + `(${/정정/.test(sentLine) ? '「정정」 표기' : `시각 ${inlineStamps}개`})`
          + ' — ★정정은 **`발신정정:` 필드**의 일이다. 형식이 둘이면 다음 사람이 **둘 다 안 읽는다**'
          + '(`0056`·`0058` 이 그 형식이었고 `0144` 에서 필드로 옮겼다)');
      }

      /* 1ⓒ — ★**정정은 원문을 지울 수 없다.** 고백이 은폐가 되지 않게.
       *   ★**두 필드 다 문다**(`README §9`) — 어느 쪽 정정이든 원문이 사라지면 안 된다. */
      if ((fixed || verdictFixed) && !orig) {
        const which = fixed ? '발신정정' : '판정정정';
        add(d.seq, '정정원문', `\`${d.file}\` **\`${which}\` 만 있고 \`발신\` 원문이 없다**`
          + ' — ★정정은 원문을 **지우지 않는다**. 틀린 값이 보이는 채로 남고 정정이 그 옆에 선다');
      }
      /* 1ⓓ — ★**정정은 앞으로만 간다**(더 이른 값으로). 안 잰 값은 실제보다 **늦게** 적히기 때문이다.
       *   ⚠️★**이 가정이 틀릴 수 있다**(발주가 「틀릴 수 있으면 적어라」라고 했다) — 반례 부류는
       *   **너무 이르게** 적은 값이다(예: 앞 회차 시각을 복사해 붙였다). 그러면 정정이 **뒤로** 가야 옳고
       *   이 검사가 **거짓 울음**을 낸다. ⇒ 그때는 이 줄을 고칠 게 아니라 **가정을 다시 재라.**
       *   실측 근거: 지금까지 정정 3건(`0056` 16:10→11:04 · `0058` 13:05→13:02 · `0138` 11:05→10:38)이
       *   **전부 앞으로** 갔다(n=3 · 반례 0).
       *   ★★**2026-09-03 — 가정을 다시 쟀고, 좁혔다**(`README §9` · 지시 `0172` 조건 3ⓑ).
       *   `0170` 에서 반례가 나왔는데 그것은 **시각 정정이 아니라 판정 정정**이었다.
       *   ⇒ 가정은 **「시각 정정은 앞으로만 간다」**로 여전히 참이고, 필드를 갈라 그 범위에만 건다.
       *   ⚠️`판정정정` 은 이 줄이 **안 본다** — 발신보다 뒤인 것이 정상이다. */
      if (fixed && orig && fixed > orig) {
        add(d.seq, '정정방향', `\`${d.file}\` **\`발신정정\`(${fixed}) 이 원문 \`발신\`(${orig}) 보다 뒤다**`
          + ' — 지금까지 정정 3건은 전부 **앞으로** 갔다(안 잰 값은 실제보다 늦게 적힌다).'
          + ' ★뒤로 가는 정정이 옳다면 **가정이 틀린 것**이니 이 검사가 아니라 가정을 다시 재라');
      }

      if (sent && read) {
        /* ★★★**자보다 잘게 재지 않는다**(2026-09-01 · 지시 `0142` 조건 2 · ⚠️**발주와 다르게 답한다**).
         *   발주는 「두 기계 오차 허용치를 분포에서 파생하라」고 했다. **파생 못 한다** — 그리고
         *   못 하는 이유가 발주의 가정을 뒤집는다(§7-4):
         *     · 쌍 77 전수 중 역전 5. `0017` 은 git 이 `발신` 을 반박한다(파일이 00:33 에 이미
         *       커밋됐는데 `발신` 은 09:55) ⇒ **오기**. `0034`·`0036`·`0038` 은 이틀 뒤 **한 커밋에
         *       몰아 들어와** git 이 시각을 못 준다 ⇒ **판정 불가**. 남는 건 `0138` 하나다.
         *     · ★그리고 **두 시계 차이는 이미 쟀다** — `0058` 머리가 2026-08-20 에
         *       「**두 시계가 어긋난 게 아니다**」라고 적고 닫혔다. ⇒ 파생할 「오차」의 표본이
         *       모자란 게 아니라 **그 오차가 0 이라고 이미 판정돼 있다.**
         *   ⇒ 그러면 `0138` 의 남은 **1분**은 시계 차이가 아니다. **자의 눈금이다** —
         *     두 값 다 `HH:MM` 로 **초를 버린다**. 눈금이 1분인 자로 1분 차이를 재면
         *     그건 측정이 아니라 **반올림**이다.
         *   ⇒ ★**역전 1분은 안 운다. 2분부터 운다.** 손으로 고른 여유가 아니라 **입력의 해상도**다
         *     (형식이 `HH:MM:SS` 로 바뀌면 이 값도 따라 바뀌어야 한다 — 그건 뮤테이션이 든다). */
        const gap = Math.round((new Date(read) - new Date(sent)) / 60000);
        if (gap <= -RESOLUTION_MIN - 1) {
          addSince(d.seq, '단조성', `\`${d.file}\` **\`읽은시각\`(${read}) 이 \`발신${fixed ? '정정' : ''}\`(${sent}) 보다 ${-gap}분 앞선다**`
            + ' — 둘 중 하나가 관측값이 아니다. 갈래 넷: ①`발신` 을 **안 재고 적었다**'
            + '(★가장 흔하다 — `0138` 실물) ②`읽은시각` 을 안 재고 적었다 ③두 기계의 시계가 다르다'
            + '(⚠️`0058` 이 2026-08-20 에 **아니라고 이미 쟀다**) ④정말 역전됐다.'
            + ' ★**①②는 파일 mtime 으로 가른다**(mtime 보다 앞선 쪽이 지어낸 것)'
            + ' — ⚠️★**단 닫기 전에만 유효하다**: `닫힘사유` 를 쓰면 그 쓰기가 **mtime 을 덮는다**'
            + '(`0138` 의 10:38 이 11:20 으로 덮였다). ★**닫힌 회차의 mtime 은 증거가 아니다**'
            + ' — 그때는 **도착 커밋 시각**을 써라(`git log --diff-filter=A`, 덮이지 않는다)');
        }
      }
    } else {
      // ⑦ report 전용 — 읽은지시서 · 다음보고 금지(order 전용 키)
      if (!d.읽은지시서) add(d.seq, '읽은지시서', `\`${d.file}\` report 인데 \`읽은지시서:\` 가 없다(경로·바이트·sha256)`);
      /* ⑬ ★**선행 판정의 `읽은시각` 이 시각인가**(`0284 §1-ⓕ` · 머리 주석 참조).
       *   보고가 섰다는 것은 그 판정을 **읽었다**는 뜻이다 ⇒ 그 칸이 `—` 로 남아 있으면 **기록이 없는 것**이다.
       *   ⛔`선행` 이 가리키는 것을 쓴다(자리로 짐작하지 않는다 — 번호 규약은 이미 한 번 바뀌었다). */
      const leadSeq = Number(String(d.선행 || '').match(/\d{4}/) || [NaN]);
      const lead = bySeq.get(leadSeq);
      /* ⛔**선행이 아예 없는 판은 이 축이 말하지 않는다** — 그건 `직전판정`·`읽은지시서` 가 이미 든다
       *   (2026-09-21 실측: 합성 ⓑ「order 없이 먼저 온 에스컬레이션」에서 **한 사실에 코드 셋**이 붙었다).
       *   ★**같은 것을 두 축이 세면 수가 거짓이 된다** — `C12` 가 `도착커밋`↔`읽은시각` 에서 이미 정한 규율이다.
       *   ⇒ 이 축은 「선행이 **있는데** 그 칸이 시각이 아니다」만 본다. */
      /* ⛔**선행이 판정이 아닌 판도 말하지 않는다** — `읽은시각` 은 **판정에만 있는 칸**이라
       *   보고를 가리키면 「없는 게 당연」하고, 그 어긋남은 `직전판정` 이 든다(합성 ⓕ 실물). */
      if (lead && lead.kindFromName === 'order') {
        const kind = readAtKind(lead.읽은시각);
        if (kind !== '값') {
          addSince(d.seq, '선행읽은시각', `\`${d.file}\` 의 선행 판정 \`${lead.file}\` 의 \`읽은시각\` 이 **${kind}**다`
            + `(\`${String(lead.읽은시각 || '').trim() || '(빈칸)'}\`) — 보고가 섰다는 것은 그 판정을 **읽었다**는 뜻이다`);
        }
      }
      /* ⑩ ★직전 판정(`0253` · `README §10-a`) — 번호가 연속이면 **보고의 바로 앞은 판정**이다
       *   (에스컬레이션 뒤 에스컬레이션 ⛔) · `읽은지시서` 는 **그 파일**을 가리킨다. */
      const prev = bySeq.get(d.seq - 1);
      if (!prev || prev.kindFromName !== 'order') {
        addSince(d.seq, '직전판정', `\`${d.file}\` 바로 앞 seq 가 판정(order)이 아니다(${prev ? `\`${prev.file}\`` : '파일 없음'})`
          + ' — 에스컬레이션 뒤 에스컬레이션은 없다(`README §10-a`)');
      } else if (d.읽은지시서 && !readBlockOf(d.head, '읽은지시서').includes(prev.file)) {
        addSince(d.seq, '직전판정', `\`${d.file}\` \`읽은지시서\` 가 직전 판정 \`${prev.file}\` 을 안 가리킨다(\`README §10-a\`)`);
      }
      else {
        // ★키가 있는 것과 **값이 있는 것**은 다르다 — 바이트·해시를 실제로 든 것만 센다.
        const block = readBlockOf(d.head, '읽은지시서');
        const hashes = block.match(/sha256\s+([0-9a-f]{8,})/g) || [];
        // ⚠️ `B` 뒤에 낱말 경계를 쓸 때 **`\b` 를 셸 heredoc 으로 써 넣지 마라** — 리터럴 백스페이스(0x08)가 되어
        //   **조용히 안 맞는다**(실측: 면제가 15 대신 29 로 부풀었다). 이 저장소 **두 번째** 실물이다.
        if (!/\d[\d,]*\s*B(?![A-Za-z])/.test(block) || !hashes.length) {
          addSince(d.seq, '지시서해시', `\`${d.file}\` \`읽은지시서\` 에 **바이트나 sha256 이 없다** — 판본을 못 가린다`);
        }
        // ★두 해시 — `읽은시각` 을 채우면 파일이 바뀐다. **채우기 전 · 채운 뒤 둘 다** 있어야 판본이 특정된다.
        if (hashes.length < 2) {
          addSince(d.seq, '두해시', `\`${d.file}\` \`읽은지시서\` 에 sha256 이 ${hashes.length}개다`
            + ' — **채우기 전 · 채운 뒤 둘 다** 적어라(0055 는 했고 0059 는 못 했다)');
        }
      }
      /* ⑨ ★`읽은스냅샷` — **어느 세계를 쟀나**(`README §2-b`). 형식은 `읽은지시서` 와 같다(바이트 + sha256).
       *   ⚠️ **해시 하나면 된다** — 지시서와 달리 **보고가 컴프를 고치지 않으므로** 「채우기 전/뒤」가 없다.
       *   ⚠️ **이 검사가 안 보는 것**: 그 해시가 **그 시점의 라이브와 같았는지**는 안 본다(라이브는 과거를 안 준다).
       *      즉 「무엇을 쟀나」는 잡고 「잰 것이 최신이었나」는 못 잡는다 — 그건 재임포트 축이 잰다. */
      if (!d.읽은스냅샷) {
        addSince(d.seq, '읽은스냅샷', `\`${d.file}\` report 인데 \`읽은스냅샷:\` 이 없다`
          + ' — **보고는 세계의 한 시점을 찍은 것이다**(경로·바이트·sha256 · `README §2-b`)');
      } else {
        const snap = readBlockOf(d.head, '읽은스냅샷');
        if (!/\d[\d,]*\s*B(?![A-Za-z])/.test(snap) || !/sha256\s+[0-9a-f]{8,}/.test(snap)) {
          addSince(d.seq, '읽은스냅샷', `\`${d.file}\` \`읽은스냅샷\` 에 **바이트나 sha256 이 없다**`
            + ' — 정본 파일명은 안 바뀌고 내용만 바뀐다(경로만으론 판본을 못 가린다)');
        }
      }
      if (d.다음보고) add(d.seq, '키오용', `\`${d.file}\` report 에 \`다음보고:\` 가 있다 — order 전용 키다(§2)`);
    }
  }
  // ⑧ seq 연속·중복
  const seqs = docs.map((d) => d.seq);
  for (const s of new Set(seqs)) {
    const n = seqs.filter((x) => x === s).length;
    if (n > 1) add(s, 'seq중복', `seq \`${String(s).padStart(4, '0')}\` 가 ${n}개 파일이다`);
  }
  const min = Math.min(...seqs), max = Math.max(...seqs);
  /* ★★표 ㉛ 의 **결번 판본**(2026-08-19 · 보고 0045 에서 실측).
   *   `0044` 가 `다음보고: 0045` 를 예약했고 감독이 **그 사이에 `0046` 을 냈다.**
   *   그러면 `0045` 는 min..max 안의 구멍이 되지만 **결번이 아니라 「아직 안 쓴 것」**이다.
   *   → **예약됐는데 파일이 없는 seq** 는 `reserved` 로 빼고 결번에서 제외한다.
   *   ⚠️ 조용히 빼지 않는다 — **수를 따로 찍는다**(안 그러면 진짜 결번과 구별이 안 된다). */
  /* ★`0253` — 번호가 연속이면 **맨 끝 문서가 예약한 번호**만 「아직 안 쓴 것」이다. 그 아래 구멍은 **결번**이다
   *   (`CONSECUTIVE_SINCE` 아래는 옛 규약 — `0044`→`0046` 같은 겹침이 있었다). */
  const reservedSeqs = new Set(
    docs.filter((d) => d.kindFromName === 'order' && d.다음보고 && /^\d{4}$/.test(d.다음보고))
      .filter((d) => d.seq < CONSECUTIVE_SINCE || d.seq === max)
      .map((d) => Number(d.다음보고))
      .filter((n) => !seqs.includes(n)),
  );
  const missing = [], reserved = [], namedGaps = [];
  for (let s = min; s <= max; s += 1) {
    if (seqs.includes(s)) continue;
    const p = String(s).padStart(4, '0');
    // ★이름 붙은 결번은 `missing` 에서 빼되 **따로 센다**(아래 `namedGaps` · 출력에 절대수).
    (slips.includes(s) ? namedGaps : reservedSeqs.has(s) ? reserved : missing).push(p);
  }
  // ⑨ ★안 닫힌 회차 — 이번 사건의 본체
  const open = docs.filter((d) => d.상태 === '열림');

  /* ★★표 ㉛ — **살아 있는 체인을 검사하면 「진행 중」이 「결함」과 같은 모양으로 나온다**(지시 0036 조건 2).
   *   실물: `0034 다음보고 0035 없음` 이 **0035 가 나오면서 스스로 닫혔다.** 그건 결함이 아니라 **아직 안 온 것**이다.
   *   → **최신 회차 한 짝**(가장 큰 order + 그 order 가 예약한 report)에 걸린 지적은 `진행중` 으로 뺀다.
   *   ⚠️ 최신 **한 짝만**이다. 그 아래는 「진행 중」이라고 부를 수 없다 — 다음 회차가 이미 지나갔기 때문이다. */
  /* ★2026-08-19 갱신(보고 0045 실측) — 옛 판은 **최신 한 짝만** 진행 중으로 뺐다.
   *   그런데 감독이 `0044` 의 보고(`0045`)가 나오기 전에 `0046` 을 냈다 →
   *   **회차 둘이 동시에 열렸고 아래쪽(`0044`)이 결함으로 떴다.**
   *   ★`0041` 이 「못 본 것」에 「회차 둘이 동시에 열려 있으면 아래쪽은 결함으로 뜬다 — 아직 안 겪었다」고
   *   적어 둔 그 상황이 **왔다.**
   *
   *   새 규칙 — **예약 보고가 아직 없고, 그 지시가 「마지막으로 완료된 보고」보다 뒤면 진행 중**이다.
   *   그래야 **버려진 옛 회차**(뒤에 보고가 이미 여럿 지나간 지시)는 계속 결함으로 남는다. */
  const orders = docs.filter((d) => d.kindFromName === 'order');
  const reports = docs.filter((d) => d.kindFromName === 'report');
  const maxReport = reports.length ? Math.max(...reports.map((d) => d.seq)) : -1;
  const inFlightSeqs = new Set();
  for (const o of orders) {
    const rep = o.다음보고 && /^\d{4}$/.test(o.다음보고) ? Number(o.다음보고) : -1;
    const repMissing = rep >= 0 && !bySeq.has(rep);
    /* ★`0253` — 연속 번호에서 「진행 중」은 **맨 끝 판정 하나**다. 판정 뒤 판정이 오면 앞 판정은
     *   진행 중으로 쌓이지 않는다(열려 있으면 `openBeforeOrder` 목록 · 결함 아님). ⛔경계 아래는 옛 규칙. */
    const latest = o.seq < CONSECUTIVE_SINCE || o.seq === max;
    if (repMissing && o.seq > maxReport && latest) { inFlightSeqs.add(o.seq); inFlightSeqs.add(rep); }
  }
  const isInFlight = (i) => inFlightSeqs.has(i.seq)
    && ['다음보고', '읽은시각', '읽은지시서'].includes(i.code);

  /* ⑫ ★**발주 도착 커밋**(지시 `0092` 조건 1ⓒ) — 채우기 전 판본이 **이력에 있나.**
   *   ★★**절차가 만드는 결함은 개인의 주의로 못 막는다** — `0091` 의 `[두해시]` 가 그 실물이고,
   *   그래서 규율을 사람에게서 **절차로** 옮긴다. 경계는 `RULE_SINCE.도착커밋`(이 절차가 선 회차). */
  const arrivals = arrivalAudit(dirn);
  for (const a of arrivals) {
    if (a.verdict === 'ok') continue;
    if (a.verdict === '미기입') continue;      // ★`읽은시각` 규율이 잡는다 — 여기서 또 세지 않는다
    if (a.verdict === '확인불가') { unknownArrival += 1; continue; }   // ★「위반」으로 안 센다
    addSince(a.seq, '도착커밋', `\`${a.file}\` ${a.verdict === '미커밋'
      ? '**발주가 아직 커밋되지 않았다** — 지금 커밋하지 않으면 채우기 전 판본이 사라진다'
      : '**최초 커밋에 이미 `읽은시각` 이 채워져 있다** — 채우기 전 판본이 이력에 없다'}`
      + '(`0092` 조건 1ⓐ · 읽자마자 발주 파일만 먼저 커밋한다)');
  }

  const notRetro = issues.filter((i) => !i.retro);
  const inFlight = notRetro.filter(isInFlight);
  const live = notRetro.filter((i) => !isInFlight(i));
  // 「진행 중」인 회차는 **안 닫힌 것이 정상**이다 — 그 사실을 열림 목록에도 들려 보낸다.
  const openWithFlag = open.map((d) => ({ ...d, inFlight: inFlightSeqs.has(d.seq) }));
  return { files: docs.length, issues, live, inFlight, exempt: exemptCount, openBeforeOrder,
    exemptTotal: Object.values(exemptCount).reduce((a, b) => a + b, 0),
    retro: issues.length - notRetro.length,
    missing, namedGaps, slipsLen: slips.length, reserved, open: openWithFlag, openInFlight: openWithFlag.filter((d) => d.inFlight).length,
    inFlightSeqs: [...inFlightSeqs], docs,
    arrivals, unknownArrival, named, windows: openWindows(dirn) };
}

if (isMain(import.meta.url)) {
  if (process.argv.includes('--audit')) {
    const a = chainAudit();
    /* ★★**못 본 것을 먼저 말한다**(지시 `0238` 조건 1-b) — 이 자의 거르개는
     *   `^\d{4}-(order|report)-` 이고, `0236` 이 그 꼴 밖이라 **파일 수에도 안 들어왔다**.
     *   그때의 「결번 없음」은 **「없다」가 아니라 「못 봤다」**였다. ⛔0 이어도 찍는다. */
    console.log(offConventionLine(offConventionOf(readdirSync(DIR))).replace(/\*\*/g, ''));
    console.log(`회차 체인 감사 — 파일 ${a.files} · 지적 ${a.issues.length}`
      + ` (**소급 제외 ${a.retro}**(seq ≤ ${RETRO_UNTIL}) · **진행 중 ${a.inFlight.length}**(seq ${a.inFlightSeqs.join('·')}) · **결함 ${a.live.length}**)`
      + ` · 결번 ${a.missing.length ? a.missing.join(',') : '없음'}`
      // ★좁힌 범위를 적는다 — 「결번 없음」은 **이름 붙은 결번 N 을 뺀** 값이다(`NUMBER_SLIPS` · 얼린 목록).
      + ` · **이름 붙은 결번 ${a.namedGaps.length}**(${a.namedGaps.join(',') || '없음'} · 목록 ${a.slipsLen} 외 결번만 센다)`
      + ` · **예약(아직 안 쓴 것) ${a.reserved.length ? a.reserved.join(',') : '없음'}**`);
    // ★진행 중은 결함이 아니다 — 아직 안 온 것이다. 갈라 찍지 않으면 회차마다 가짜 적색이 하나 선다.
    for (const i of a.inFlight) console.log(`    · [진행중] ${i.msg}`);
    // ★ⓑ 안 닫힌 회차 — 이번 사건의 본체. **수와 목록을 항상 찍는다.**
    console.log(`  **안 닫힌 회차 ${a.open.length}**(그중 진행 중 ${a.openInFlight}) — `
      + `${a.open.length ? a.open.map((d) => d.file.slice(0, 4) + (d.inFlight ? '(진행중)' : '')).join(' · ') : '없음'}`
      + '  (닫는 것은 감독이다 · `README §2-d`)');
    /* ★★**목록이 안 보이면 자를 지운 것과 같다**(`0255 §6`) — `0253` 이 결함으로 세던 자리를 `0254` 가 반증해 목록으로 내렸다.
     *   ⇒ **수와 목록을 여기서 찍는다**(0 이어도 찍는다 · 「없다」와 「안 봤다」를 가른다). */
    console.log(`  ★판정 뒤 판정인데 앞이 열림 ${a.openBeforeOrder.length}`
      + `${a.openBeforeOrder.length ? ` — ${a.openBeforeOrder.map((s) => String(s).padStart(4, '0')).join(' · ')}` : ''}`
      + '  (⛔결함 아님 · `README §10-a` 는 「커밋으로 **끝난** 판정을 닫는다」 · 닫는 것은 감독)');
    const by = {};
    for (const i of a.issues) by[i.code] = (by[i.code] || 0) + 1;
    console.log(`  코드별 — ${Object.entries(by).sort((x, y) => y[1] - x[1]).map(([k, v]) => `${k} ${v}`).join(' · ') || '없음'}`);
    for (const i of a.live) console.log(`    ✗ [${i.code}] ${i.msg}`);
    /* ★**면제는 세고 적는다**(실행 규칙 5). 2026-08-21 까지 이 수는 **계산만 되고 안 찍혔다** —
     *   `exemptTotal` 이 반환값에 있었는데 **출력에 없었다.** 「세고 적는다」의 **적는다**가 빠져 있었다. */
    console.log(`  신설 규율 소급 면제 ${a.exemptTotal}건 — `
      + Object.entries(a.exempt).map(([k, v]) => `${k} ${v}(seq < ${RULE_SINCE[k]})`).join(' · ')
      + ' · ⚠️**면제는 통과가 아니라 「안 본 것」이다**');
    /* ★★**개별 면제는 소급 면제와 갈라 찍는다** — 뭉치면 **사유가 사라진다**(지시 0092 조건 1ⓓ). */
    console.log(`  ★개별 면제 ${a.named.length}건(경계 위인데 사유로 면제 — **지우지 않는다**)`);
    for (const n of a.named) {
      if (n.slip) { console.log(`    ▸ ${String(n.seq).padStart(4, '0')} [${n.code}] 지시 0428 §3 — ${n.msg}`); continue; }
      const e = EXEMPTIONS.find((x) => x.seq === n.seq && x.code === n.code);
      console.log(`    ▸ ${String(n.seq).padStart(4, '0')} [${n.code}] ${e ? e.by : '?'} — ${e ? e.why : ''}`);
    }
    /* ★★**발주 도착 커밋**(지시 0092 조건 1ⓒ) — 채우기 전 판본이 이력에 있나. */
    const arr = a.arrivals || [];
    const okA = arr.filter((x) => x.verdict === 'ok').length;
    console.log(`  ★발주 도착 커밋 — 발주 ${arr.length} · 채우기 전 판본 있음 **${okA}**`
      + ` · 채운 뒤 커밋 ${arr.filter((x) => x.verdict === '채운뒤커밋').length}`
      + ` · 미커밋 ${arr.filter((x) => x.verdict === '미커밋').length}`
      + ` · ★애초에 미기입 ${arr.filter((x) => x.verdict === '미기입').length}(**이 축이 안 센다** — \`읽은시각\` 규율 소관)`
      // ★자리표시로 온 것을 세어 남긴다 — 「빈칸이었다」와 「안내문이 있었다」는 다른 사실이다.
      + ` · 자리표시로 도착 ${arr.filter((x) => x.placeholder).length}`
      + ` · ⚠️확인 불가 ${a.unknownArrival}(git 미실행 — **위반 0 과 다르다**)`
      + ` · 강제 경계 seq ≥ ${RULE_SINCE.도착커밋}`);
    /* ★★**미추적 구간은 발주만의 것이 아니다**(감독 예상 「가」) —
     *   감독이 쓰고 내가 커밋하는 파일은 **매 회차** 같은 구간을 갖는다. */
    if (a.windows === null) console.log('  ⚠️ 열린 이력 구간 — **확인 불가**(git 미실행)');
    else {
      console.log(`  ★지금 열려 있는 이력 구간 ${a.windows.length}건`
        + (a.windows.length ? ` — ${a.windows.map((w) => `${w.file}(${w.state})`).join(' · ')}` : '')
        + ' · ★**소유가 나뉜 자리에 이력 공백이 생긴다**');
    }
    console.log('  ⚠️ 머리 블록만 본다 — 본문·조건 이행·날짜 타당성은 **안 본다**.');
    // ★ⓑ 다음 사람이 같은 판단을 하도록 규율을 **출력에** 박는다(문서에만 있으면 안 읽힌다).
    /* ★★**발주 자기충돌**(2026-08-25 · 지시 0088 조건 3ⓐ) — 조건이 **같은 발주의 금지**에 걸리나.
     *   `0072`·`0086` 에서 두 번 났고, 소급을 돌리니 **우리가 넘은 것**도 하나 나왔다(`0082`/`14c-2`).
     * ⚠️★**경고다 — 종료 코드를 안 바꾼다**(조건 3ⓒ). **발주는 사람이 쓴다** —
     *   소음이 되는 게이트는 「발주를 짧게 써라」를 가르친다(`0086` 규율). */
    try {
      const oc = await import('./order-conflict.mjs');
      const cm = await import('./comp-coverage-matrix.mjs');
      const swept = oc.sweep(cm.WAVE_ARTBOARDS);
      const hits = swept.filter((s) => s.rows.length);
      const real = oc.CONFIRMED.filter((c) => String(c.verdict).startsWith('실물')).length;
      console.log(`  ★**발주 자기충돌 경고 ${hits.length}회차**(읽어서 확인: 실물 ${real}`
        + ` · 오탐 ${oc.CONFIRMED.filter((c) => c.verdict === '오탐').length}`
        + ` · 미확인 ${oc.CONFIRMED.filter((c) => c.verdict === '미확인').length})`
        + ` — ${hits.map((h) => h.file.slice(0, 4)).join('·') || '없음'}`);
      console.log('     ★**금지와 조건이 같은 종이에 있으면, 서로를 읽어야 한다** ·'
        + ' ⚠️**막지 않는다**(발주는 사람이 쓴다) · 자세히는 `node tools/order-conflict.mjs`');
    } catch (e) {
      console.log(`  ⚠️ 발주 자기충돌 검사 **못 돌렸다**(판정 아님): ${String(e.message).slice(0, 60)}`);
    }
    console.log('  ★전건에 뜨는 검사는 신호가 아니라 노이즈다 — 대상 전부가 걸리면 대상이 아니라 **검사를 의심해라**.');
    console.log('     (실물: seq 검사 첫 판이 `String(number)` 로 형식을 봐서 35/35 에 떴다 → 오탐 35 → 0 · 지적 153 → 118)');
    process.exit(a.live.length ? 1 : 0);
  }

  const i = process.argv.indexOf('--merge');
  const seq = i >= 0 ? process.argv[i + 1] : (process.argv.find((a) => a.startsWith('--merge=')) || '').split('=')[1];
  if (!seq) { console.error('사용법: node tools/bridge-round.mjs --merge NNNN  |  --audit'); process.exit(2); }
  const force = process.argv.includes('--force');
  let m;
  try { m = buildMerge(seq); } catch (e) { console.error(`✖ ${e.message}`); process.exit(1); }
  // ★① 사람이 고친 생성물은 **말없이 덮지 않는다**.
  if (existsSync(m.out) && !readFileSync(m.out, 'utf8').startsWith(BANNER_HEAD) && !force) {
    console.error(`✖ \`${rel(m.out)}\` 에 생성 배너가 없다 — 사람이 고쳤을 수 있다. 확인하고 \`--force\` 로 다시 돌려라.`);
    process.exit(1);
  }
  writeFileSync(m.out, m.body, 'utf8');
  console.log(`합본 → ${rel(m.out)} · ${Buffer.byteLength(m.body, 'utf8').toLocaleString('en-US')} B · 지시 상태 ${m.state}`);
  console.log(`  원본 ① ${rel(m.orderPath)} · ${m.orderBytes.toLocaleString('en-US')} B`);
  if (m.reportPath) console.log(`  원본 ② ${rel(m.reportPath)} · ${m.reportBytes.toLocaleString('en-US')} B`);
  // ★조용히 건너뛰지 않는다 — **없는 것과 안 만든 것을 갈라 말한다.**
  else console.log(`  ⚠️ **보고 없음 · 지시만 합본** — 사유(${m.pair.code}): ${m.pair.why}`);
  console.log('  ⚠️ 생성물이다 — 고칠 곳은 원본이다.');
}
