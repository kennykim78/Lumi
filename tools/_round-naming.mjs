/**
 * ★★**회차 파일 이름 규약 — 그리고 「규약 밖」을 자가 말하게 한다**(지시 `0238` 조건 1-b).
 *
 * ★**왜 이 파일이 생겼나** — `0236` 발주의 이름에 `-order-` 마디가 없었고, 그래서
 *   `order-conflict.sweep` · `bridge-round --audit` · `0230-order-copy.orderPath` **셋이 한꺼번에
 *   그 파일을 건너뛰었다**. 도착 직후의 「충돌 0 · 결함 0 · 결번 없음」은
 *   ★**「없다」가 아니라 「못 봤다」**였다(`0237 §0`).
 *
 * ⇒ ★★**이름을 고치는 것으로는 안 끝난다** — 자가 **「못 본 것」을 말하지 않는 성질**이 그대로 남기 때문이다.
 *   그러면 다음에 또 **조용히** 난다. ⇒ 세 자가 머리에 **「규약 밖 파일 N」**을 찍는다.
 *   ⛔**0 이어도 찍는다** — 안 찍는 것은 답이 아니다(그게 이번에 당한 그 형태다).
 *
 * ★**상수 ③**(`0238` 신설): **자가 0 을 냈으면 그 자가 무엇을 훑었는지부터 읽어라.**
 *   그래서 이 줄은 **N 과 함께 분모(훑은 회차 꼴 파일 수)**를 같이 찍는다.
 *
 * ⚠️**이 자가 못 보는 것**: 이름만 본다 — **내용이 발주인지 보고인지는 안 본다**
 *   (`방향:` 머리 칸과 어긋나는 이름은 이 자로 못 잡는다 · 적어 둔다).
 */

/** 회차 꼴 파일 — 네 자리 수 **+ 하이픈**으로 시작하는 `.md`. 이것이 **분모**다. */
export const ROUND_FILE_RE = /^\d{4}-.*\.md$/;

/** 규약 — `NNNN-(order|report)-*.md`. 세 자가 전부 이 꼴을 요구한다. */
export const CONVENTION_RE = /^\d{4}-(order|report)-.*\.md$/;

/**
 * ★**분모 밖으로 뺀 것 — 합본 생성물**(`NNNN.md` · `bridge-round --merge` 산출).
 * ⛔**세고 적는다**(CLAUDE.md 실행 규칙 5: 정규화·제외는 목록으로 적고 개수를 찍는다).
 *   이것들은 **원본이 아니라 읽기용 합본**이라 세 자가 안 훑는 것이 맞다 —
 *   ★그러나 **「안 본다」와 「없다」는 다르므로** 수를 같이 낸다.
 */
export const MERGED_RE = /^\d{4}\.md$/;

/**
 * 이름 목록 → 규약 밖. ⛔**순수 함수**다(디스크를 안 읽는다) —
 * 그래야 **고치기 전 판본**(`git ls-tree` 의 이름 목록)에도 같은 자를 댈 수 있다.
 * @param {string[]} names 파일 이름(경로 아님)
 */
export function offConventionOf(names) {
  const all = [...names].filter((n) => ROUND_FILE_RE.test(n)).sort();
  const off = all.filter((n) => !CONVENTION_RE.test(n));
  const merged = [...names].filter((n) => MERGED_RE.test(n)).sort();
  return { all: all.length, strict: all.length - off.length, off, merged };
}

/**
 * 한 줄로 — 세 자가 머리에 그대로 찍는다.
 * ⛔**0 이어도 찍는다.** N 옆에 **분모**를 같이 둔다(상수 ③).
 */
export function offConventionLine({ all, strict, off, merged = [] }) {
  /* ★제외는 **목록이 아니라 수**로라도 같이 낸다 — 「안 본다」와 「없다」를 가르기 위해. */
  const tail = merged.length ? ` (분모 밖: 합본 생성물 ${merged.length})` : '';
  const head = `회차 꼴 파일 ${all} · 규약대로 ${strict} · ★규약 밖 **${off.length}**${tail}`;
  if (!off.length) return `${head} — 전부 \`NNNN-(order|report)-*.md\` 꼴이다.`;
  return `${head} ⛔ ${off.join(' · ')} — ★**이 자는 그 파일을 안 훑는다**(이름에 \`order|report\` 마디가 없다).`;
}
