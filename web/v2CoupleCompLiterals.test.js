/**
 * 궁합 면 옷 **값 규약** 잠금 — ★판정 `0334 §2-4`(RULES 19) · §3 B5 · §9-3 ⑧ · §10-3 8 · 컴프 RC22-J 14a·14b·14c·14e.
 *
 *   RULES 19: 값이 ① 토큰 표에 있고 용도가 맞으면 **토큰** · ② 표에 없고 판에 있으면 **리터럴 + 꼬리 주석 `comp-literal <판 id>`** +
 *   목록(`_workspace/0334/comp-literals.txt` · 절대수) · ③ 판끼리 다르면 그 값만 멈춤 · ④ 어디에도 없으면 멈춤.
 *
 *   S1 ★빠짐 0 — `public/assets/v2-couple.css` 의 리터럴 px 선언은 전부 ② 꼬리 또는 ④ 멈춤 표지를 단다(분류 안 된 값 0).
 *   S2 ★① 0 — 리터럴 px 중 **같은 가족 토큰에 같은 값**이 있는 것은 「같은 값 · 다른 용도」 목록(SAME_VALUE · 세고 적는다)에만 있다.
 *   S3 ★목록 = 꼬리 — 아래 COMP_LITERALS 행 수 = CSS 꼬리 주석 수 · 행마다 선택자·선언·판 id 가 꼬리와 같다 ·
 *      `_workspace/0334/comp-literals.txt`(있으면) 의 ② 행 수도 같다.
 *   S4 ★판 증거 — ② 행마다 증거 글자(`{토큰}` 은 tokens-v2.css 값으로 바꿔 넣는다)가 **그 판 id 안에** 있다(⛔값을 베낀 것이 아니라 판에서 찾는다).
 *   S5 ★표 값 넷을 읽는다 — `space-card-s` · `space-card-pair` · `control-h-min` · `text-input-choice` 가 CSS 에서 읽히고,
 *      값이 RC22-J 판 글자와 같다 · 「몰라요」가 `text-final` 빌림을 걷었다 · 화면 모듈(v2-couple-steps.js) 인라인 px 0.
 *   S6 ★뮤테이션(순수) — 토큰을 리터럴로 되돌린 사본 · 꼬리를 하나 지운 사본 · 꼬리를 단 ① 사본 · 판 값을 바꾼 사본이 **운다**.
 *   S7 ★RC23-K 15b · 15c(0336 §9-4 R4) — ④ 0 · 15b 판 값 다섯 = 꼬리 · 15c 토큰 넷을 읽는다 · 뮤테이션(토큰→리터럴 · 15b 값 ±1)이 운다.
 *
 * ★0336 §9-4 R4(RC23-K 15b · 15c): ④ 멈춤 4 → **0** — 15b 가 일곱을 처분했다. 판 값 다섯(세모 right 18 · 시 칸 오른쪽 안쪽 38 ·
 *   줄높이 normal 셋)은 리터럴 그대로 꼬리 `comp-literal RC23-K 15b (13e|7e)`(판 id = 15b · 괄호 = 그 값이 그려진 판) ·
 *   「판에 넣지 않음」 둘(화살표 line-height 1 · 세모 margin-top −3)은 지웠다(자리 잠금 = web/v2CoupleRc23kValues.test.js V1·V2).
 *   15c 새 행 셋으로 「같은 값 · 다른 용도」 빌림 넷(반경 18 ×2 · 안쪽 10 · 화살표 20)이 토큰이 됐다(5 → 1 · 남은 하나 = 14b 판 고유 주사위 10).
 *
 * ★0336 A3: rem · em 도 길이 리터럴로 분류한다(qa Q2 `gap: 0.75rem` 생존의 폐쇄) · S2 같은 값 판정은 rem 만 16 기준 px 환산 —
 *   **em 은 요소 font-size 의존이라 환산·판정하지 않고 `emOutOfSameValue` 로 따로 센다** ·
 *   **단위 없는 값 범위 밖**(line-height · opacity · z-index · flex 의 숫자만) — 출력 SCOPE 줄 + `unitlessOutOfScope` 셈 · ④ 목록 수 = CSS 표지 수(S1~S4 가 단언).
 * ⚠️★**이 자가 안 보는 것**: 길이 아닌 리터럴(색 rgba · 줄높이 normal · 그라데이션)은 **꼬리가 달린 것만** 센다(꼬리 없는 px 밖 값은 안 찾는다) ·
 *   판 증거는 **글자가 그 판 안에 있다**까지다(그 글자가 같은 요소의 값인지는 실렌더 잠금 몫 — v2CoupleWhiteCard · v2CoupleRoll 등) ·
 *   「같은 값 · 다른 용도」 판정은 표의 용도 칸을 사람이 읽은 결과다(자는 목록이 닫혀 있는지만 본다) · 다른 면 CSS · vi.
 */
import test from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync, existsSync } from 'node:fs';
import { fileURLToPath } from 'node:url';
import { dirname, join, normalize } from 'node:path';
import * as SELF from './v2CoupleCompLiterals.test.js';   // S9 가 아래 export 를 이름으로 읽는다(없으면 단언이 빨개진다 — import 자체는 안 터진다)

const ROOT = normalize(join(dirname(fileURLToPath(import.meta.url)), '..'));
const CSS_REL = 'public/assets/v2-couple.css';
const read = (rel) => readFileSync(join(ROOT, rel), 'utf8');
const LIST_REL = '_workspace/0334/comp-literals.txt';

/** 판 id → 판 파일(정본 ① · incoming). */
export const BOARD_FILE = Object.freeze({
  '7e': 'live-Lumi-v2.dc.html', '7f': 'live-Lumi-v2.dc.html',
  '12a': 'incoming/RC20-H-couple.dc.html',
  '13a': 'incoming/RC21-I-couple.dc.html', '13b': 'incoming/RC21-I-couple.dc.html', '13c': 'incoming/RC21-I-couple.dc.html',
  '13d': 'incoming/RC21-I-couple.dc.html', '13e': 'incoming/RC21-I-couple.dc.html',
  '15b': 'incoming/RC23-K-values.dc.html',
});

/**
 * ★② 목록 — 꼬리 주석 하나 = 한 행. `sel` = 규칙 선택자(공백 하나로 접음) · `decls` = 꼬리 앞 같은 줄 선언 ·
 *   `ev` = 판 안에서 찾을 글자(`{이름}` = `--v2-이름` 값) · `absent` = 판이 그 속성을 **안 적은** 값(증거 = 없음 · 세고 적는다) ·
 *   `same` = 같은 가족 토큰에 같은 값이 있으나 용도가 다른 것(① 아님의 사유 · 세고 적는다).
 */
export const COMP_LITERALS = Object.freeze([
  /* 7e ① 상대 칸 제목 자간(0336 §2-6 결정 4(c) · A8) */
  { sel: '.v2-steps--couple .v2-skeleton__target-title', decls: ['letter-spacing: -0.02em'], board: '7e', ev: ['font-weight:600;margin:6px 0 0;letter-spacing:-0.02em;line-height:1.4;">상대를 알려 주세요'], what: '상대 칸 제목 자간' },
  /* 7e ③ 관계 고르기(B3 · 0334 §2-7) */
  { sel: '.v2-steps__face-q', decls: ['margin: 6px 0 0'], board: '7e', ev: ['margin:6px 0 0'], what: '질문 위' },
  { sel: '.v2-steps__face', decls: ['border: 1px solid var(--v2-line-default)'], board: '7e', ev: ['border:1px solid {line-default}'], what: '줄 테두리' },
  { sel: '.v2-steps__face', decls: ['padding: 0 18px'], board: '7e', ev: ['padding:0 18px'], what: '줄 안쪽' },
  { sel: '.v2-steps__face[aria-checked="true"]', decls: ['border: 1.5px solid var(--v2-compat-accent)'], board: '7e', ev: ['border:1.5px solid {compat-accent}'], what: '고른 줄 테두리' },
  { sel: '.v2-steps__face-dot', decls: ['width: 20px'], board: '7e', ev: ['width:20px;height:20px'], what: '라디오 점 폭' },
  { sel: '.v2-steps__face-dot', decls: ['height: 20px'], board: '7e', ev: ['width:20px;height:20px'], what: '라디오 점 높이' },
  { sel: '.v2-steps__face-dot', decls: ['border: 1.5px solid var(--v2-ink-faint)'], board: '7e', ev: ['border:1.5px solid {ink-faint}'], what: '점 테두리' },
  { sel: '.v2-steps__face[aria-checked="true"] .v2-steps__face-dot', decls: ['border: 6px solid var(--v2-compat-accent)'], board: '7e', ev: ['border:6px solid {compat-accent}'], what: '고른 점' },
  { sel: '.v2-steps__face-name', decls: ['line-height: normal'], board: '15b', ev: ['<div class="pk">line-height: normal</div><div class="wh">v2-couple.css:68 .v2-steps__face-name</div><div class="wh">판 값 7e'], what: '줄 이름 줄높이(15b 판 값 · 7e 판이 줄높이를 안 적음 = normal)' },
  { sel: '.v2-steps__face-skip', decls: ['line-height: normal'], board: '15b', ev: ['<div class="pk">line-height: normal</div><div class="wh">v2-couple.css:78 .v2-steps__face-skip</div><div class="wh">판 값 7e'], what: '링크 줄높이(15b 판 값 · 7e 판이 줄높이를 안 적음 = normal)' },
  { sel: '.v2-steps__face-start', decls: ['line-height: normal'], board: '15b', ev: ['<div class="pk">line-height: normal</div><div class="wh">v2-couple.css:98 .v2-steps__face-start</div><div class="wh">판 값 7e'], what: '걸음 시작 줄높이(15b 판 값 · 7e 판이 줄높이를 안 적음 = normal)' },
  /* 13e 상대 태어난 시 칸(0332 §9-1 D5) */
  { sel: '.v2-steps--couple .v2-couple__hour-unknown', decls: ['padding: 0 16px'], board: '13e', ev: ['padding:0 16px;border-radius:18px;font-size:15px'], what: '「몰라요」 안쪽' },
  { sel: '.v2-steps--couple .v2-couple__hour-unknown', decls: ['border: 1px solid var(--v2-line-subtle)'], board: '13e', ev: ['border:1px solid {line-subtle};">'], what: '「몰라요」 테두리' },
  { sel: '.v2-steps--couple .v2-couple__hour[data-hour-state="unknown"] .v2-couple__hour-unknown', decls: ['border: 1.5px solid var(--v2-compat-accent)'], board: '13e', ev: ['font-weight:600;border:1.5px solid {compat-accent};">'], what: '고른 「몰라요」 테두리' },
  { sel: '.v2-steps--couple .v2-couple__hour-select', decls: ['padding: 16px 38px 16px 18px'], board: '15b', ev: ['<div class="pk">padding-right: 38px</div><div class="wh">v2-couple.css 시 칸 select padding 16px 38px 16px 18px</div><div class="wh">판 값 13e'], what: '시 칸 안쪽(오른쪽 38 = 18 + 세모 10 + 사이 10 · 15b 판 값)' },
  { sel: '.v2-steps--couple .v2-couple__hour-select', decls: ['border: 1px solid var(--v2-line-subtle)'], board: '13e', ev: ['data-role="hourPick" style="flex:1;background:{surface-card};border:1px solid {line-subtle}'], what: '시 칸 테두리' },
  { sel: '.v2-steps--couple .v2-couple__hour-pick::after', decls: ['right: 18px'], board: '15b', ev: ['<div class="pk">right: 18px</div><div class="wh">v2-couple.css:175 .v2-couple__hour-pick::after</div><div class="wh">판 값 13e'], what: '세모 오른쪽(13e 시 칸 padding 16px 18px 의 오른쪽 · 15b 판 값)' },
  { sel: '.v2-steps--couple .v2-couple__hour-pick::after', decls: ['border-left: 5px solid transparent'], board: '13e', ev: ['border-left:5px solid transparent'], what: '세모 왼' },
  { sel: '.v2-steps--couple .v2-couple__hour-pick::after', decls: ['border-right: 5px solid transparent'], board: '13e', ev: ['border-right:5px solid transparent'], what: '세모 오른' },
  { sel: '.v2-steps--couple .v2-couple__hour-pick::after', decls: ['border-top: 6px solid var(--v2-ink-muted)'], board: '13e', ev: ['border-top:6px solid {ink-muted}'], what: '세모 높이' },
  { sel: '.v2-steps--couple .v2-couple__hour[data-hour-state="set"] .v2-couple__hour-select', decls: ['border: 1.5px solid var(--v2-compat-accent)'], board: '13e', ev: ['data-role="hourPick" style="flex:1;background:{surface-card};border:1.5px solid {compat-accent}'], what: '고른 시 칸 테두리' },
  { sel: '.v2-steps--couple .v2-couple__hour[data-hour-state="unknown"] .v2-couple__hour-select', decls: ['border: 1px dashed var(--v2-line-default)'], board: '13e', ev: ['border:1px dashed {line-default}'], what: '물러난 시 칸 점선' },
  /* 12a 카드 두 틀(0328 §15-1 3) — 반경 18 ×2 · 안쪽 10 · 화살표 20/600 은 RC23-K 15c 토큰(0336 R4 · 여기서 빠짐) */
  { sel: '.v2-step__pair-frame', decls: ['min-height: 166px'], board: '12a', ev: ['min-height:166px'], what: '든 틀 최소 높이' },
  { sel: '.v2-step__pair-frame', decls: ['border: 1.5px solid var(--v2-compat-accent)'], board: '12a', ev: ['border-radius:18px;background:{surface-card};border:1.5px solid {compat-accent}'], what: '든 틀 테두리' },
  { sel: '.v2-step__pair-empty', decls: ['width: 118px'], board: '12a', ev: ['width:118px;height:166px'], what: '빈 틀 폭' },
  { sel: '.v2-step__pair-empty', decls: ['height: 166px'], board: '12a', ev: ['width:118px;height:166px'], what: '빈 틀 높이' },
  { sel: '.v2-step__pair-empty', decls: ['border: 1px dashed var(--v2-line-default)'], board: '12a', ev: ['background:{surface-sunken};border:1px dashed {line-default}'], what: '빈 틀 점선' },
  /* 13a ②(13c ③ · 13d ⓒ 같은 꼴) 흰 카드 틀 · 풀이 위 가름선(0334 §3 B5) */
  { sel: '.v2-steps--couple .v2-step__interp-label', decls: ['border-top: 1px solid var(--v2-line-divider)'], board: '13a', ev: ['height:1px;background:{line-divider}'], what: '풀이 위 가름선 두께' },
  { sel: '.v2-couple__card', decls: ['border: 1px solid var(--v2-line-subtle)'], board: '13a', ev: ['background:{surface-card};border:1px solid {line-subtle};border-radius:24px;padding:18px 20px'], what: '흰 카드 틀 테두리' },
  /* 13b ① 두 카드 · 링크 줄 · 가름선 · 굴린 뒤 주사위(0332 §9-1 D3 · RC22-J 14b 판 고유값) */
  { sel: '.v2-couple__today-card', decls: ['border: 1px solid var(--v2-line-subtle)'], board: '13b', ev: ['flex:1;background:{surface-card};border:1px solid {line-subtle};border-radius:24px;padding:16px 15px'], what: '두 카드 테두리' },
  { sel: '.v2-couple__today-link', decls: ['margin: -4px -4px -8px'], board: '13b', ev: ['margin:-4px -4px -8px'], what: '링크 줄 바깥(14b 판 고유)' },
  { sel: '.v2-couple__today-link', decls: ['padding: 0 4px'], board: '13b', ev: ['padding:0 4px'], what: '링크 줄 안쪽(14b 판 고유)' },
  { sel: '.v2-couple__today-rule', decls: ['height: 1px'], board: '13b', ev: ['height:1px;background:{line-divider}'], what: '카드 ↔ 질문 가름선' },
  { sel: '.v2-shape--dice.v2-shape--couple.v2-shape--acted', decls: ['margin-block: 4px'], board: '13b', ev: ['padding:4px 0;'], what: '굴린 뒤 주사위 위아래(14b 판 고유)' },
  /* 7e ④ 굴리기 전 주사위 · 마름모(RC22-J 14b 판 고유값) */
  { sel: '.v2-shape--dice.v2-shape--couple', decls: ['width: 96px'], board: '7e', ev: ['width:96px;height:96px'], what: '주사위 폭(14b 판 고유)' },
  { sel: '.v2-shape--dice.v2-shape--couple', decls: ['height: 96px'], board: '7e', ev: ['width:96px;height:96px'], what: '주사위 높이(14b 판 고유)' },
  { sel: '.v2-shape--dice.v2-shape--couple', decls: ['border: 1.5px solid var(--v2-compat-line)'], board: '7e', ev: ['border:1.5px solid {compat-line}'], what: '주사위 테두리' },
  { sel: '.v2-shape--dice.v2-shape--couple', decls: ['margin-block: 10px'], board: '7e', ev: ['padding:10px 0'], what: '굴리기 전 주사위 위아래(14b 판 고유)',
    same: { token: 'gap-10', why: 'RC22-J 14b 가 「판 고유값 · 표에 안 올림」으로 정함' } },
  { sel: '.v2-shape--couple .v2-shape__gem', decls: ['width: 34px'], board: '7e', ev: ['width:34px;height:34px'], what: '마름모 폭(14b 판 고유)' },
  { sel: '.v2-shape--couple .v2-shape__gem', decls: ['height: 34px'], board: '7e', ev: ['width:34px;height:34px'], what: '마름모 높이(14b 판 고유)' },
  { sel: '.v2-shape--couple .v2-shape__gem', decls: ['border: 1.5px solid var(--v2-compat-accent)'], board: '7e', ev: ['border:1.5px solid {compat-accent};transform:rotate(45deg)'], what: '마름모 테두리' },
  /* 13d ④ 이해 드러내기(B2 · 0334 §2-6) · 배지 알약 */
  { sel: '.v2-couple__reveal', decls: ['padding: 12px 0'], board: '13d', ev: ['padding:12px 0'], what: 'ⓐⓑ 구 둘레' },
  { sel: '[data-reveal="done"] > .v2-couple__reveal', decls: ['padding: 2px 0'], board: '13d', ev: ['padding:2px 0'], what: 'ⓒ 구 둘레' },
  { sel: '.v2-shape--crystal.v2-shape--couple .v2-shape__film', decls: ['background: linear-gradient(150deg, rgba(255,255,255,.88), rgba(250,237,239,.72))'], board: '13d', ev: ['linear-gradient(150deg,rgba(255,255,255,.88),rgba(250,237,239,.72))'], what: 'ⓐ 겉막' },
  { sel: '.v2-shape--crystal.v2-shape--couple.v2-shape--busy .v2-shape__orb', decls: ['border: 1.5px solid var(--v2-compat-line-active)'], board: '13d', ev: ['border:1.5px solid {compat-line-active}'], what: 'ⓑ 구 테두리' },
  { sel: '.v2-shape--crystal.v2-shape--couple.v2-shape--busy .v2-shape__film', decls: ['background: linear-gradient(150deg, rgba(255,255,255,.55), rgba(250,237,239,.4))'], board: '13d', ev: ['linear-gradient(150deg,rgba(255,255,255,.55),rgba(250,237,239,.4))'], what: 'ⓑ 겉막' },
  { sel: '.v2-shape__ring--a', decls: ['left: 34px', 'top: 34px', 'width: 68px', 'height: 68px', 'border: 1.5px solid rgba(169,100,122,.4)'], board: '13d', ev: ['left:34px;top:34px;width:68px;height:68px;border-radius:50%;border:1.5px solid rgba(169,100,122,.4)'], what: 'ⓑ 바깥 고리' },
  { sel: '.v2-shape__ring--b', decls: ['left: 50px', 'top: 50px', 'width: 36px', 'height: 36px', 'border: 1.5px solid rgba(169,100,122,.55)'], board: '13d', ev: ['left:50px;top:50px;width:36px;height:36px;border-radius:50%;border:1.5px solid rgba(169,100,122,.55)'], what: 'ⓑ 안 고리' },
  { sel: '.v2-shape--crystal.v2-shape--couple.v2-shape--acted .v2-shape__orb', decls: ['border: 1.5px solid var(--v2-compat-accent)'], board: '13d', ev: ['border:1.5px solid {compat-accent};box-shadow'], what: 'ⓒ 구 테두리' },
  { sel: '.v2-step__score-row .v2-step__score', decls: ['border: 1px solid var(--v2-line-subtle)'], board: '13d', ev: ['border:1px solid {line-subtle};border-radius:999px'], what: '배지 알약 테두리' },
  /* 7f 상대 보기 */
  { sel: '.v2-steps--curious .v2-step--1', decls: ['border: 1px solid var(--v2-line-subtle)'], board: '7f', ev: ['border:1px solid {line-subtle};border-radius:24px;padding:20px'], what: '한 줄 카드 테두리' },
  { sel: '.v2-curious__to-couple', decls: ['border: 1.5px solid var(--v2-compat-accent)'], board: '7f', ev: ['background:{surface-card};border:1.5px solid {compat-accent};color:{compat-accent}'], what: '「궁합 걸음으로」 테두리' },
]);

/** ★④ 멈춤 — 표에도 판에도 없는 값(그 값 하나만 멈춤 · 보고 · 디자인 RC 대기). CSS 같은 줄에 `RULES 19 ④` 표지. */
export const STOPPED = Object.freeze([
  /* 0336 §9-4 R4 — RC23-K 15b 가 일곱을 처분해 0. 판 값 다섯(38 · right 18 · 줄높이 normal 셋) = 위 ② 의 15b 행 ·
     판에 넣지 않음 둘(margin-top −3 · 화살표 line-height 1) = CSS 에서 지움. 새 ④ 가 생기면 여기 적고 같은 줄에 표지. */
]);

/* ── 순수 몸 ─────────────────────────────────────────────────────────── */

/** tokens-v2.css → 이름(접두 `--v2-` 뺌) → { value, use }. */
export function parseTokens(src) {
  const out = new Map();
  for (const m of src.matchAll(/^\s*--v2-([a-z0-9-]+):\s*([^;]+);\s*(?:\/\*\s*([^*]*?)\s*\*\/)?/gm)) out.set(m[1], { value: m[2].trim(), use: m[3] || '' });
  return out;
}

/** ★0336 A3 — px 뿐 아니라 rem · em 도 길이 리터럴로 분류한다(S1·S3·S4). 같은 값 판정(S2)은 rem 만 16 기준 px 로 환산 — em 은 요소 font-size 의존이라 환산하지 않는다. 단위 없는 값은 범위 밖. */
const PX = /(^|[\s(,])-?\d*\.?\d+(?:px|rem|em)\b/;
const REM_BASE = 16;
/** 값 안 rem 을 px 글자로 바꾼다(0.75rem → 12px). ★em 은 안 바꾼다(요소 font-size 의존 — 16 이라 가정하면 조용히 틀린 판정). */
export function toPx(value) {
  return value.replace(/(-?\d*\.?\d+)rem\b/g, (_, n) => `${+(parseFloat(n) * REM_BASE).toFixed(4)}px`);
}
/** em 단위가 든 값(같은 값 판정 밖 — 따로 센다). rem 의 「em」은 앞이 r 이라 숫자 바로 뒤 em 만 문다. */
export const hasEm = (value) => /\d(em)\b/.test(value);
/** 단위 없는 값 선언(범위 밖 · 세어 출력에 적는다): SCOPE 가 이름 붙인 속성(line-height · opacity · z-index · flex)이 숫자만. */
const UNITLESS_PROPS = ['line-height', 'opacity', 'z-index', 'flex'];
const isUnitless = (d) => UNITLESS_PROPS.includes(d.prop) && /^-?\d*\.?\d+(\s+-?\d*\.?\d+){0,2}$/.test(d.value);
/** ★출력에 적는 범위 — 이 자가 안 보는 것. */
export const SCOPE = '길이 단위 px·rem·em 만 분류한다 · rem 은 16 기준 px 환산 · em 은 요소 font-size 의존이라 같은 값 판정 범위 밖(따로 센다) — 단위 없는 값 범위 밖(line-height: 1 · 숫자만 · opacity · z-index · flex)';

/**
 * CSS → 선언 목록(줄 · 선택자 · 속성 · 값 · 글자 · 꼬리 판 id · ④ 표지) + 꼬리 목록.
 * ★주석은 같은 길이 공백으로 바꿔 자리(줄 · 오프셋)를 지킨다 · 꼬리 = 같은 줄에서 주석 **앞**에 끝난 선언 전부.
 */
export function scanCss(src) {
  const comments = [];
  let code = '';
  for (let i = 0; i < src.length;) {
    if (src.startsWith('/*', i)) {
      const e = src.indexOf('*/', i + 2);
      if (e < 0) throw new Error('닫히지 않은 주석');
      comments.push({ at: i, text: src.slice(i, e + 2) });
      code += src.slice(i, e + 2).replace(/[^\n]/g, ' ');
      i = e + 2;
    } else { code += src[i]; i += 1; }
  }
  const lineOf = (off) => src.slice(0, off).split('\n').length;
  const decls = [];
  let sel = null;
  let start = 0;
  for (let i = 0; i < code.length; i += 1) {
    const ch = code[i];
    if (ch === '{') { if (sel !== null) throw new Error(`중첩 규칙 — 줄 ${lineOf(i)}`); sel = code.slice(start, i).replace(/\s+/g, ' ').trim(); start = i + 1; }
    else if (ch === ';' || ch === '}') {
      if (sel !== null) {
        const text = code.slice(start, i).replace(/\s+/g, ' ').trim();
        if (text) {
          const k = text.indexOf(':');
          if (k < 0) throw new Error(`선언 아님 「${text}」 — 줄 ${lineOf(i)}`);
          decls.push({ sel, prop: text.slice(0, k).trim(), value: text.slice(k + 1).trim(), text, end: i, line: lineOf(i) });
        }
      }
      if (ch === '}') sel = null;
      start = i + 1;
    }
  }
  const tails = [];
  let stopMarkers = 0;
  for (const c of comments) {
    const m = /comp-literal\s+(?:(RC\d+-[A-Z])\s+)?(\S+)(?:\s+\(\w+\))?\s*\*\/$/.exec(c.text);   // 「comp-literal 12a」 · 「comp-literal RC23-K 15b (13e)」
    const stop = /RULES 19 ④/.test(c.text) && !/\n/.test(c.text);
    if (!m && !stop) continue;
    const line = lineOf(c.at);
    const on = decls.filter((d) => d.line === line && d.end < c.at);
    if (!on.length) throw new Error(`꼬리 주석 앞에 선언이 없다 — 줄 ${line}`);
    if (m) {
      for (const d of on) d.tail = m[2];
      tails.push({ line, rc: m[1] || null, board: m[2], sel: on[0].sel, decls: on.map((d) => d.text) });
    } else { stopMarkers += 1; for (const d of on) d.stopped = true; }
  }
  return { decls, tails, stopMarkers };
}

/** 4 값 펼침(CSS 줄임 규칙). */
const expand4 = (v) => {
  const p = v.trim().split(/\s+/);
  if (p.length === 1) return [p[0], p[0], p[0], p[0]];
  if (p.length === 2) return [p[0], p[1], p[0], p[1]];
  if (p.length === 3) return [p[0], p[1], p[2], p[1]];
  return p;
};
const FAMILIES = [
  [/^(padding|margin)(-(top|right|bottom|left|block|inline))?$|^((row|column)-)?gap$/, /^(space|gap)-/],
  [/^(min-|max-)?(width|height)$/, /^(control-h|size-)/],
  [/^border(-[a-z]+)*-radius$/, /^radius-/],
  [/^font-size$/, /^text-.*-size$/],
];
/** ★같은 가족 토큰 중 **같은 값**(4 값 펼침이 같거나 · 둘 다 한 값으로 같거나). */
export function sameValueTokens(prop, value, tokens) {
  if (hasEm(value)) return [];   // em 은 font-size 의존 — 같은 값이라 판정하지 않는다(S2 밖 · emOutOfSameValue 로 센다)
  const fam = FAMILIES.find(([p]) => p.test(prop));
  if (!fam) return [];
  const mine = expand4(toPx(value));
  const uniform = mine.every((x) => x === mine[0]) ? mine[0] : null;
  const out = [];
  for (const [name, t] of tokens) {
    if (!fam[1].test(name) || hasEm(t.value)) continue;
    const theirs = expand4(toPx(t.value));
    const tu = theirs.every((x) => x === theirs[0]) ? theirs[0] : null;
    if (mine.join(' ') === theirs.join(' ') || (uniform !== null && uniform === tu)) out.push(name);
  }
  return out;
}

/** 판 id 안 HTML(같은 파일에서 다음 판 id 앞까지). */
export function boardSlice(html, id) {
  const ids = [...html.matchAll(/id="(\d+[a-z][\w-]*)"/g)];   // 판 id 문법 — 8c2 · 5b-2 · 14c-2 도 문다(tools/narrow-grammar artboard)
  const k = ids.findIndex((m) => m[1] === id);
  if (k < 0) throw new Error(`판 ${id} 없음`);
  return html.slice(ids[k].index, k + 1 < ids.length ? ids[k + 1].index : html.length);
}
const fillTokens = (s, tokens) => s.replace(/\{([a-z0-9-]+)\}/g, (_, n) => {
  if (!tokens.has(n)) throw new Error(`토큰 ${n} 없음`);
  return tokens.get(n).value;
});

/**
 * ★판정 — 문제 목록(빈 목록 = 맞다) + 셈. 화면·브라우저 0.
 * @returns {{problems:string[], counts:object}}
 */
export function judgeCss(css, tokens, { table = COMP_LITERALS, stopped = STOPPED, boards = null, registry = null } = {}) {
  const p = [];
  const { decls, tails, stopMarkers } = scanCss(css);
  const lit = decls.filter((d) => PX.test(d.value));
  /* S1 빠짐 0 */
  const loose = lit.filter((d) => !d.tail && !d.stopped);
  for (const d of loose) p.push(`S1 분류 안 된 리터럴 px — 줄 ${d.line} ${d.sel} {${d.text}}`);
  /* ④ 표지 = STOPPED 목록 */
  const stopDecls = decls.filter((d) => d.stopped);
  for (const d of stopDecls) if (!stopped.some((s) => s.sel === d.sel && s.decl === d.text)) p.push(`④ 표지가 목록에 없다 — 줄 ${d.line} ${d.text}`);
  for (const s of stopped) if (!stopDecls.some((d) => s.sel === d.sel && s.decl === d.text)) p.push(`④ 목록 행이 CSS 에 없다 — ${s.sel} {${s.decl}}`);
  /* S3 목록 = 꼬리 */
  const used = new Set();
  for (const t of tails) {
    const hits = table.map((e, i) => [e, i]).filter(([e]) => e.sel === t.sel && e.decls.join(' ; ') === t.decls.join(' ; '));
    if (hits.length !== 1) { p.push(`S3 꼬리 ↔ 목록 ${hits.length} 행 — 줄 ${t.line} ${t.sel} {${t.decls.join(' ; ')}}`); continue; }
    const [[e, i]] = hits;
    if (used.has(i)) p.push(`S3 목록 행이 꼬리 둘에 걸렸다 — ${e.sel}`);
    used.add(i);
    if (e.board !== t.board) p.push(`S3 판 id — 줄 ${t.line} 꼬리 ${t.board} ≠ 목록 ${e.board}`);
  }
  table.forEach((e, i) => { if (!used.has(i)) p.push(`S3 목록 행에 꼬리가 없다 — ${e.sel} {${e.decls.join(' ; ')}}`); });
  if (tails.length !== table.length) p.push(`S3 꼬리 ${tails.length} ≠ 목록 ${table.length}`);
  /* T3-a(0338 §2-4 2) 꼬리 접두 RC ∈ 등재 RC 목록(design-requests) · 판 id ∈ 그 RC 의 판 목록 */
  let tailRcChecked = 0;
  if (registry) {
    for (const t of tails) {
      if (!t.rc) continue;
      tailRcChecked += 1;
      const bs = registry.get(t.rc);
      if (!bs) p.push(`T3 등재 안 된 RC ${t.rc} — 줄 ${t.line} ${t.sel} {${t.decls.join(' ; ')}}`);
      else if (bs.size === 0) p.push(`T3 RC ${t.rc} 의 판 목록이 빈 집합이다(판 id 를 못 읽었거나 아직 안 적었다) — 줄 ${t.line} ${t.sel}`);
      else if (!bs.has(t.board)) p.push(`T3 판 ${t.board} 는 ${t.rc} 의 판 목록(${[...bs].sort().join(' ')})에 없다 — 줄 ${t.line} ${t.sel}`);
    }
  }
  /* S2 ① 0 — 같은 가족 같은 값은 「같은 값 · 다른 용도」로 적힌 것만 */
  let sameCount = 0;
  const firstOne = [];
  for (const d of [...lit.filter((x) => x.tail || x.stopped)]) {
    const cands = sameValueTokens(d.prop, d.value, tokens);
    if (!cands.length) continue;
    const e = table.find((x) => x.sel === d.sel && x.decls.includes(d.text));
    if (e && e.same && cands.includes(e.same.token)) { sameCount += 1; continue; }
    firstOne.push(`${d.sel} {${d.text}} → ${cands.join('/')}`);
  }
  for (const x of firstOne) p.push(`S2 ① 리터럴(표에 같은 값) — ${x}`);
  for (const e of table) if (e.same && !lit.some((d) => d.sel === e.sel && e.decls.includes(d.text) && sameValueTokens(d.prop, d.value, tokens).includes(e.same.token))) p.push(`S2 「같은 값」 사유가 빈 말이다 — ${e.sel} ${e.same.token}`);
  /* S4 판 증거 */
  let absent = 0;
  if (boards) {
    for (const e of table) {
      if (!BOARD_FILE[e.board]) { p.push(`S4 모르는 판 ${e.board}`); continue; }
      if (e.absent) { absent += 1; continue; }
      if (!e.ev || !e.ev.length) { p.push(`S4 증거 0 — ${e.sel}`); continue; }
      const html = boards(e.board);
      for (const g of e.ev) if (!html.includes(fillTokens(g, tokens))) p.push(`S4 판 ${e.board} 에 「${fillTokens(g, tokens)}」 없음 — ${e.sel} {${e.decls.join(' ; ')}}`);
    }
  }
  return {
    problems: p,
    counts: { tailRcChecked, literalPx: lit.length, tails: tails.length, table: table.length, stopped: stopDecls.length, sameValueOtherUse: sameCount, firstClassLiteral: firstOne.length, absentEvidence: absent, loose: loose.length, stopMarkers, unitlessOutOfScope: decls.filter(isUnitless).length, emOutOfSameValue: decls.filter((d) => hasEm(d.value)).length },
    scope: SCOPE,
  };
}

/**
 * ★T3-a — design-requests.md 의 `## ... RCnn-X` 절마다 그 RC 의 판 id 를 읽는다: 제목 줄의 `15a~15f` 범위 · 절 안 굵은 `**15a**`.
 * 제목 줄의 굵지 않은 판 id(예: RC22-J 제목의 「7i 이어 표」 — 이어받은 옛 판 이름)는 이 RC 의 판이 아니라 읽지 않는다.
 * 등재 RC 가 0 이면 던진다(폴백으로 채우지 않는다). 안 보는 것: 굵지 않게 적힌 판 id · 절 밖에 적힌 판.
 */
export function parseRcRegistry(md) {
  const reg = new Map();
  for (const sec of md.split(/^(?=## )/m)) {
    const head = sec.split('\n', 1)[0];
    const m = /^##\s+\S*\s*(RC\d+-[A-Z])\b/.exec(head);
    if (!m) continue;
    const set = reg.get(m[1]) || new Set();
    for (const r of head.matchAll(/\b(\d{1,2})([a-z])~\*{0,2}(?:\d{1,2})?([a-z])\b/g)) {
      for (let c = r[2].charCodeAt(0); c <= r[3].charCodeAt(0); c += 1) set.add(r[1] + String.fromCharCode(c));
    }
    for (const r of sec.matchAll(/\*\*(\d{1,2}[a-z])\*\*/g)) set.add(r[1]);
    reg.set(m[1], set);
  }
  if (!reg.size) throw new Error('등재 RC 0 — design-requests.md 에서 RC 절을 못 읽었다');
  return reg;
}

/**
 * ★0340 L1 ⓐ — 판 목록이 **빈 집합**으로 읽히는 등재 RC(design-requests.md 에 굵은 판 id 도 `15a~15f` 범위도 없다).
 * 이 RC 는 접두 꼬리의 판 id 를 검증할 근거가 없다(T3 는 이 RC 를 접두로 단 꼬리를 운다). 면제 = 현재 이 RC 를 접두로 단 꼬리가 0 이라는 뜻이지 「검증됐다」가 아니다.
 * 새 빈 RC 가 생기면 `unexemptedEmptyRcs` 가 비지 않아 S9 가 운다 — 이 목록에 사유와 함께 더하거나 design-requests 에 판 id 를 적는다.
 */
export const EMPTY_BOARD_RC_EXEMPT = Object.freeze(['RC13-A', 'RC16-D', 'RC17-E', 'RC18-F', 'RC19-G']);
export const emptyBoardRcs = (reg) => [...reg].filter(([, s]) => s.size === 0).map(([k]) => k).sort();
export const unexemptedEmptyRcs = (reg) => emptyBoardRcs(reg).filter((k) => !EMPTY_BOARD_RC_EXEMPT.includes(k));

/** `_workspace/0334/comp-literals.txt` 의 ② 행(머리 `#` 아닌 줄 중 `comp-literal` 행). */
export function listRows(txt) {
  return txt.split('\n').filter((l) => /^v2-couple\.css:\d+\s/.test(l));
}

/* ── 시험 ─────────────────────────────────────────────────────────────── */

const TOKENS = parseTokens(read('public/assets/tokens-v2.css'));
const CSS = read(CSS_REL);
const htmlCache = new Map();
const boards = (id) => {
  const f = BOARD_FILE[id];
  if (!htmlCache.has(f)) htmlCache.set(f, read(`_comp-import/${f}`));
  return boardSlice(htmlCache.get(f), id);
};

test('S1~S4 ★RULES 19 — 분류 안 된 px 0 · ① 리터럴 0 · 목록 = 꼬리 · 판 증거', (t) => {
  const r = judgeCss(CSS, TOKENS, { boards, registry: parseRcRegistry(read('.Lumi_doc/design-requests.md')) });
  t.diagnostic(`T3-a 접두 꼬리 검증 ${r.counts.tailRcChecked}/${r.counts.tails}`);
  assert.ok(r.counts.tailRcChecked > 0, 'T3-a 검증 0 — 자가 안 봤다');
  t.diagnostic(`SCOPE ${r.scope}`);
  t.diagnostic(`COUNTS ${JSON.stringify(r.counts)}`);
  t.diagnostic(`④ 목록 ${STOPPED.length} = CSS 표지 ${r.counts.stopMarkers}`);
  assert.equal(r.counts.stopMarkers, STOPPED.length, '④ 목록 수 ≠ CSS 표지 수');
  t.diagnostic(`STOPPED(④) ${STOPPED.map((s) => `${s.sel} {${s.decl}}`).join(' | ')}`);
  t.diagnostic(`SAME-VALUE-OTHER-USE ${COMP_LITERALS.filter((e) => e.same).map((e) => `${e.sel} {${e.decls[0]}} ~ ${e.same.token}`).join(' | ')}`);
  assert.deepEqual(r.problems, []);
  assert.equal(r.counts.firstClassLiteral, 0);
  assert.equal(r.counts.tails, r.counts.table);
  assert.ok(r.counts.tails > 0 && r.counts.literalPx > 0, '셈 0 — 자가 아무것도 안 봤다');
});

test('S3′ 목록 파일(_workspace) ② 행 수 = CSS 꼬리 수 · 행 = 목록', (t) => {
  if (!existsSync(join(ROOT, LIST_REL))) { t.skip(`${LIST_REL} 없음(작업 사본 밖 · gitignore) — 목록 파일 ② 행 수 = CSS 꼬리 수는 안 쟀다(저장소 안 목록 COMP_LITERALS 는 S1~S4 가 잰다)`); return; }
  const rows = listRows(read(LIST_REL));
  const { tails } = scanCss(CSS);
  assert.equal(rows.length, tails.length, `목록 파일 ② ${rows.length} ≠ CSS 꼬리 ${tails.length}`);
  for (const tl of tails) assert.ok(rows.some((r) => r.startsWith(`v2-couple.css:${tl.line} `) && r.includes(`comp-literal ${tl.board}`)), `목록 파일에 줄 ${tl.line} (${tl.board}) 행이 없다`);
});

test('S5 ★표 값 넷을 읽는다 · 값 = RC22-J 판 글자 · 「몰라요」 text-final 빌림 0 · 화면 모듈 인라인 px 0', () => {
  const rc = read('_comp-import/incoming/RC22-J-tokens.dc.html');
  const want = { 'space-card-s': '18px 20px 18px 20px', 'space-card-pair': '16px 15px 16px 15px', 'control-h-min': '44px',
    'text-input-choice-size': '15px', 'text-input-choice-weight': '400' };
  for (const [n, v] of Object.entries(want)) {
    assert.equal(TOKENS.get(n)?.value, v, `tokens-v2 ${n}`);
    assert.ok(CSS.includes(`var(--v2-${n})`), `v2-couple.css 가 ${n} 을 안 읽는다`);
  }
  for (const g of ['--space-card-s: 18px 20px 18px 20px;', '--space-card-pair: 16px 15px 16px 15px;', '--control-h-min: 44px;', 'font-size: 15px; font-weight: 400;']) {
    assert.ok(rc.includes(g), `RC22-J 판에 「${g}」 없음 — 대조군이 썩었다`);
  }
  const unknown = scanCss(CSS).decls.filter((d) => d.sel === '.v2-steps--couple .v2-couple__hour-unknown');
  assert.ok(unknown.length > 0, '「몰라요」 규칙을 못 찾았다');
  assert.ok(!unknown.some((d) => d.value.includes('text-final')), '「몰라요」가 아직 text-final 을 빌린다');
  const js = read('web/screens/v2-couple-steps.js').replace(/\/\*[\s\S]*?\*\//g, '').replace(/\/\/.*$/gm, '');
  assert.equal((js.match(/\d+px\b/g) || []).length, 0, '화면 모듈 인라인 px');
  assert.equal((js.match(/\.style\b|cssText/g) || []).length, 0, '화면 모듈 인라인 style');
});

test('S6 ★뮤테이션(순수) — 되돌린 토큰 · 지운 꼬리 · 꼬리 단 ① · 바꾼 판 값이 운다', () => {
  const swap = (from, to) => {
    const n = CSS.split(from).length - 1;
    if (n !== 1) throw new Error(`뮤테이션 자리 ${n} 곳 — 「${from}」`);
    return CSS.replace(from, to);
  };
  const pos = judgeCss(CSS, TOKENS, { boards });
  assert.deepEqual(pos.problems, [], '양성 대조가 안 선다');
  const cases = [
    ['토큰 → 리터럴(꼬리 없음)', swap('padding: var(--v2-space-card-pair);', 'padding: 16px 15px;'), /S1 분류 안 된/],
    ['토큰 → 리터럴(꼬리 단 ①)', swap('padding: var(--v2-space-card-pair);', 'padding: 16px 15px; /* comp-literal 13b */'), /S2 ① 리터럴|S3 꼬리 ↔ 목록/],
    ['흰 카드 틀 안쪽 → 리터럴 + 꼬리', swap('padding: var(--v2-space-card-s);', 'padding: 18px 20px; /* comp-literal 13a */'), /S2 ① 리터럴/],
    ['링크 줄 44 → 리터럴 + 꼬리', swap('min-height: var(--v2-control-h-min);\n  margin: -4px', 'min-height: 44px; /* comp-literal 13b */\n  margin: -4px'), /S2 ① 리터럴/],
    ['꼬리 하나 지움', swap('width: 118px; /* comp-literal 12a */', 'width: 118px;'), /S1 분류 안 된|S3 목록 행에 꼬리가 없다/],
    ['판 id 바꿈', swap('width: 118px; /* comp-literal 12a */', 'width: 118px; /* comp-literal 13a */'), /S3 판 id/],
    ['rem 리터럴(qa Q2 · 꼬리 없음)', swap('gap: var(--v2-gap-12);\n  box-sizing: border-box;\n  background: var(--v2-surface-card);', 'gap: 0.75rem;\n  box-sizing: border-box;\n  background: var(--v2-surface-card);'), /S1 분류 안 된/],
    ['em 리터럴(꼬리 없음)', swap('gap: var(--v2-gap-12);\n  box-sizing: border-box;\n  background: var(--v2-surface-card);', 'gap: 0.75em;\n  box-sizing: border-box;\n  background: var(--v2-surface-card);'), /S1 분류 안 된/],
    ['rem 리터럴(꼬리 단 ① · 12px 환산)', swap('gap: var(--v2-gap-12);\n  box-sizing: border-box;\n  background: var(--v2-surface-card);', 'gap: 0.75rem; /* comp-literal 13a */\n  box-sizing: border-box;\n  background: var(--v2-surface-card);'), /S2 ① 리터럴|S3 꼬리 ↔ 목록/],
    ['판 값 바꿈', swap('width: 118px; /* comp-literal 12a */', 'width: 120px; /* comp-literal 12a */'), /S3 꼬리 ↔ 목록/],
  ];
  for (const [name, css, re] of cases) {
    assert.notEqual(css, CSS, `${name}: 고착`);
    const r = judgeCss(css, TOKENS, { boards });
    assert.ok(r.problems.some((x) => re.test(x)), `${name}: 못 잡았다 — ${r.problems.join(' / ') || '0'}`);
  }
  /* 증거 쪽 — 판에 없는 증거 글자를 든 목록이 운다. */
  const badTable = COMP_LITERALS.map((e) => (e.sel === '.v2-step__pair-empty' && e.decls[0] === 'width: 118px' ? { ...e, ev: ['width:120px;height:166px'] } : e));
  assert.ok(judgeCss(CSS, TOKENS, { boards, table: badTable }).problems.some((x) => x.startsWith('S4 판 12a')), 'S4 증거 뮤테이션을 못 잡았다');
  /* 환산 단위 잠금 + 범위 문장. */
  assert.equal(toPx('0.75rem 1.5em'), '12px 1.5em');   // em 은 환산 0
  /* ★em 뮤테이션 — 16 가정이면 0.6em == 9.6px 로 같은 값이라 판정된다. font-size 가 16 이 아니면 틀린 판정이므로 판정 자체를 안 한다. */
  const synth = new Map([['gap-9-6', { value: '9.6px', use: '' }], ['gap-em', { value: '0.6em', use: '' }]]);
  assert.deepEqual(sameValueTokens('gap', '0.6em', synth), [], '0.6em 이 16 기준으로 조용히 판정됐다');
  assert.deepEqual(sameValueTokens('gap', '9.6px', synth), ['gap-9-6'], '대조군(px)이 안 선다');
  const emCss = swap('gap: var(--v2-gap-12);\n  box-sizing: border-box;\n  background: var(--v2-surface-card);', 'gap: 0.75em; /* comp-literal 13a */\n  box-sizing: border-box;\n  background: var(--v2-surface-card);');
  const emR = judgeCss(emCss, TOKENS, { boards });
  assert.ok(!emR.problems.some((x) => x.startsWith('S2 ①')), 'em 이 S2 같은 값으로 판정됐다');
  assert.equal(emR.counts.emOutOfSameValue, pos.counts.emOutOfSameValue + 1, 'em 셈이 안 늘었다');
  assert.match(pos.scope, /em 은 요소 font-size 의존이라 같은 값 판정 범위 밖\(따로 센다\)/);
  assert.deepEqual(sameValueTokens('gap', '0.75rem', TOKENS), ['gap-12']);
  assert.match(pos.scope, /단위 없는 값 범위 밖/);
  assert.ok(pos.counts.unitlessOutOfScope >= 1, '단위 없는 값 셈 0 — 범위 밖 항목을 안 센다');
  /* ④ 쪽 — 목록(0)에 없는 표지가 운다 · 표지 없는 셈값(지운 −3 을 되돌린 사본)이 운다. */
  const stray = swap('right: 18px; /* comp-literal RC23-K 15b (13e) */', 'right: 18px; /* ⚠️RULES 19 ④ 18 */');
  assert.ok(judgeCss(stray, TOKENS, { boards }).problems.some((x) => x.startsWith('④ 표지가 목록에 없다')), '④ 표지 뮤테이션을 못 잡았다');
  const backMinus3 = swap('  top: 50%;\n  transform: translateY(-50%);', '  top: 50%;\n  margin-top: -3px;\n  transform: translateY(-50%);');
  assert.ok(judgeCss(backMinus3, TOKENS, { boards }).problems.some((x) => x.startsWith('S1 분류 안 된')), '되돌린 −3 을 못 잡았다');
});

test('S8 ★T3-a(0338 §2-4 2) — 꼬리 접두 RC 는 design-requests.md 등재 · 판 id 는 그 RC 의 판 목록 · 없는 RC/판 변이가 운다', (t) => {
  const reg = parseRcRegistry(read('.Lumi_doc/design-requests.md'));
  t.diagnostic(`등재 RC ${reg.size}: ${[...reg.keys()].join(' ')}`);
  t.diagnostic(`빈 판 목록 RC ${emptyBoardRcs(reg).length}/${reg.size}: ${emptyBoardRcs(reg).join(' ')} (면제 ${EMPTY_BOARD_RC_EXEMPT.length}) — 이 RC 는 접두 꼬리의 판 id 를 검증할 근거가 없다`);
  t.diagnostic(`RC23-K 판 ${reg.get('RC23-K') ? [...reg.get('RC23-K')].join(' ') : '없음'}`);
  assert.deepEqual([...(reg.get('RC23-K') || [])].sort(), ['15a', '15b', '15c', '15d', '15e', '15f'], 'RC23-K 판 목록 읽기');
  assert.ok(reg.get('RC22-J').has('14e') && !reg.get('RC22-J').has('15b'), 'RC22-J 판 목록 읽기');
  const pos = judgeCss(CSS, TOKENS, { boards, registry: reg });
  assert.deepEqual(pos.problems, [], '양성 대조 — 기존 꼬리 전수 초록');
  const tails = scanCss(CSS).tails;
  const prefixed = tails.filter((x) => x.rc);
  t.diagnostic(`꼬리 ${tails.length} · 접두 있음 ${prefixed.length}(검증 ${pos.counts.tailRcChecked}) · 접두 없음 ${tails.length - prefixed.length} — 접두 없는 꼬리는 판 id 가 BOARD_FILE 에 있는지(S4)만 본다`);
  assert.equal(prefixed.length, 5);
  assert.equal(pos.counts.tailRcChecked, prefixed.length, '검증 수 ≠ 접두 꼬리 수 — 자가 안 봤다');
  const swap = (from, to) => {
    const n = CSS.split(from).length - 1;
    if (n !== 1) throw new Error(`뮤테이션 자리 ${n} 곳 — 「${from}」`);
    return CSS.replace(from, to);
  };
  const L = 'right: 18px; /* comp-literal RC23-K 15b (13e) */';
  const cases = [
    ['없는 RC', swap(L, 'right: 18px; /* comp-literal RC99-K 15b (13e) */'), /T3 .*RC99-K/],
    ['등재 아닌 글자 RC', swap(L, 'right: 18px; /* comp-literal RC23-Z 15b (13e) */'), /T3 .*RC23-Z/],
    ['RC 의 판 목록에 없는 판 id', swap(L, 'right: 18px; /* comp-literal RC23-K 15z (13e) */'), /T3 .*15z/],
    ['다른 RC 의 판 id', swap(L, 'right: 18px; /* comp-literal RC22-J 15b (13e) */'), /T3 판 15b 는 RC22-J/],
  ];
  for (const [name, css, re] of cases) {
    assert.notEqual(css, CSS, `${name}: 고착`);
    const m = judgeCss(css, TOKENS, { boards, registry: reg });
    assert.ok(m.problems.some((x) => re.test(x)), `${name}: 못 잡았다 — ${m.problems.join(' / ') || '0'}`);
  }
  /* 등재 쪽 변이 — 목록에서 RC23-K 를 뺀 사본 · 그 RC 에서 15b 를 뺀 사본: 접두 꼬리 다섯이 전부 운다 */
  const noRc = new Map([...reg].filter(([k]) => k !== 'RC23-K'));
  assert.equal(judgeCss(CSS, TOKENS, { boards, registry: noRc }).problems.filter((x) => x.startsWith('T3 ')).length, prefixed.length, '등재 RC 를 뺐는데 다섯이 다 안 운다');
  const noBoard = new Map([...reg].map(([k, v]) => [k, k === 'RC23-K' ? new Set([...v].filter((b) => b !== '15b')) : v]));
  assert.equal(judgeCss(CSS, TOKENS, { boards, registry: noBoard }).problems.filter((x) => x.startsWith('T3 ')).length, prefixed.length, '판 15b 를 뺐는데 다섯이 다 안 운다');
  assert.throws(() => parseRcRegistry('아무 RC 도 없는 글'), /등재 RC 0/);
  assert.equal(judgeCss(CSS, TOKENS, { boards }).counts.tailRcChecked, 0, 'registry 없이 부르면 T3 는 건너뛴다 — 그 사실을 센다');
});

test('S9 ★T3-a 잔여(0340 L1 ⓐ) — 판 목록이 빈 RC 는 이름·개수를 찍고 · 명시 면제 목록과 같아야 하고 · 빈 RC 를 접두로 단 꼬리는 운다', (t) => {
  const reg = parseRcRegistry(read('.Lumi_doc/design-requests.md'));
  const empties = [...reg].filter(([, s]) => s.size === 0).map(([k]) => k).sort();
  t.diagnostic(`빈 판 목록 RC ${empties.length}/${reg.size}: ${empties.join(' ')}`);
  assert.ok(Array.isArray(SELF.EMPTY_BOARD_RC_EXEMPT), 'EMPTY_BOARD_RC_EXEMPT 면제 목록이 없다');
  assert.equal(SELF.EMPTY_BOARD_RC_EXEMPT.length, new Set(SELF.EMPTY_BOARD_RC_EXEMPT).size, '면제 목록에 중복');
  assert.deepEqual([...SELF.EMPTY_BOARD_RC_EXEMPT].sort(), empties, '빈 판 목록 RC 가 면제 목록과 다르다 — 새 빈 RC 는 면제 목록에 이유와 함께 더하거나 design-requests 에 굵은 판 id 를 적어라');
  assert.deepEqual(SELF.unexemptedEmptyRcs(reg), []);
  /* 변이: 판 id 없는 새 RC 절이 생기면 면제 밖 빈 RC 로 잡힌다 */
  const grown = parseRcRegistry(`${read('.Lumi_doc/design-requests.md')}\n## RC99-Z 판 id 없는 새 요청\n본문\n`);
  assert.deepEqual(SELF.unexemptedEmptyRcs(grown), ['RC99-Z'], '새 빈 RC 를 못 잡았다');
  /* 변이: 접두로 단 RC 의 판 목록이 빈 집합이면 「빈 집합」 사유로 운다 */
  const emptied = new Map([...reg].map(([k, v]) => [k, k === 'RC23-K' ? new Set() : v]));
  const m = judgeCss(CSS, TOKENS, { boards, registry: emptied });
  assert.equal(m.problems.filter((x) => /T3 .*빈 집합/.test(x)).length, scanCss(CSS).tails.filter((x) => x.rc === 'RC23-K').length, '빈 집합 RC 접두 꼬리가 사유 있게 안 운다');
});

test('S7 ★RC23-K 15b · 15c(0336 §9-4 R4) — ④ 0 · 15b 다섯 = 꼬리 · 15c 토큰 · 뮤테이션(토큰→리터럴 · 15b 값 ±1) 운다', (t) => {
  const r = judgeCss(CSS, TOKENS, { boards });
  const t15 = scanCss(CSS).tails.filter((x) => x.board === '15b');
  t.diagnostic(`15b 꼬리 ${t15.length} · ④ ${r.counts.stopped} · 같은 값·다른 용도 ${r.counts.sameValueOtherUse} · 판 증거 없음 ${r.counts.absentEvidence}`);
  assert.equal(r.counts.stopped, 0, '④ 멈춤이 남았다');
  assert.equal(STOPPED.length, 0);
  assert.equal(t15.length, 5, '15b 판 값 다섯 꼬리');
  assert.equal(r.counts.absentEvidence, 0, '「판 증거 없음」 이 남았다 — 15b 가 판 값으로 정했다');
  assert.equal(r.counts.sameValueOtherUse, 1, '「같은 값 · 다른 용도」 = 14b 주사위 하나만');
  for (const [n, v] of Object.entries({ 'radius-two-card': '18px', 'space-two-card': '10px', 'text-two-card-arrow-size': '20px', 'text-two-card-arrow-weight': '600' })) {
    assert.equal(TOKENS.get(n)?.value, v, `tokens-v2 ${n}`);
    assert.ok(CSS.includes(`var(--v2-${n})`), `v2-couple.css 가 ${n} 을 안 읽는다`);
  }
  const rc = read('_comp-import/incoming/RC23-K-values.dc.html');
  for (const g of ['--radius-two-card: 18px;', '--space-two-card: 10px;', 'font-size: 20px; font-weight: 600;']) assert.ok(rc.includes(g), `RC23-K 판에 「${g}」 없음 — 대조군이 썩었다`);
  const swap = (from, to) => {
    const n = CSS.split(from).length - 1;
    if (n !== 1) throw new Error(`뮤테이션 자리 ${n} 곳 — 「${from}」`);
    return CSS.replace(from, to);
  };
  const cases = [
    ['15c 반경 토큰 → 리터럴(꼬리 없음)', swap('border-radius: var(--v2-radius-two-card);\n  background: var(--v2-surface-card);', 'border-radius: 18px;\n  background: var(--v2-surface-card);'), /S1 분류 안 된/],
    ['15c 안쪽 토큰 → 리터럴 + 꼬리', swap('padding: var(--v2-space-two-card);', 'padding: 10px; /* comp-literal 12a */'), /S2 ① 리터럴|S3 꼬리 ↔ 목록/],
    ['15c 화살표 토큰 → 리터럴(꼬리 없음)', swap('font-size: var(--v2-text-two-card-arrow-size);', 'font-size: 20px;'), /S1 분류 안 된/],
    ['15b right 18 → 19', swap('right: 18px; /* comp-literal RC23-K 15b (13e) */', 'right: 19px; /* comp-literal RC23-K 15b (13e) */'), /S3 꼬리 ↔ 목록/],
    ['15b right 18 → 17', swap('right: 18px; /* comp-literal RC23-K 15b (13e) */', 'right: 17px; /* comp-literal RC23-K 15b (13e) */'), /S3 꼬리 ↔ 목록/],
    ['15b 38 → 39', swap('padding: 16px 38px 16px 18px; /* comp-literal RC23-K 15b (13e) */', 'padding: 16px 39px 16px 18px; /* comp-literal RC23-K 15b (13e) */'), /S3 꼬리 ↔ 목록/],
    ['15b 38 → 37', swap('padding: 16px 38px 16px 18px; /* comp-literal RC23-K 15b (13e) */', 'padding: 16px 37px 16px 18px; /* comp-literal RC23-K 15b (13e) */'), /S3 꼬리 ↔ 목록/],
    ['15b 꼬리 판 id → 13e', swap('right: 18px; /* comp-literal RC23-K 15b (13e) */', 'right: 18px; /* comp-literal 13e */'), /S3 판 id/],
  ];
  for (const [name, css, re] of cases) {
    assert.notEqual(css, CSS, `${name}: 고착`);
    const m = judgeCss(css, TOKENS, { boards });
    assert.ok(m.problems.some((x) => re.test(x)), `${name}: 못 잡았다 — ${m.problems.join(' / ') || '0'}`);
  }
});
