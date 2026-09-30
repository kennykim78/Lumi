/**
 * `#/today` 를 여는 자가 **이름과 다른 껍질을 조용히 재지 않게** 한다(판정 `0323` §3 1 · §6-B ②).
 *
 * ★왜 — `#/today` 는 교체(2b1f6e0 · `0321` §4) 뒤 **내 생일이 있고 무상황·심심이면 v2 오늘 면**을 그린다
 *   (`web/todayShell.js`) · 생일 없는 폼 제출 뒤 착지도 v2 다(`0323` §6-A 1). 그런데 v1 1d(8b 입력·1d 결과)를
 *   전제로 쓴 렌더 도구 10 이 **게이트 밖**에 있어서, 다음에 누가 돌리면 v2 화면을 v1 아트보드 이름으로 잰
 *   수가 **예외 없이** 나온다(`_workspace/0321/today-observers.txt`). 「모르면 터진다」 — 그 자리를 던지게 한다.
 *
 * 판정 = DOM 표식 하나: `.v2-step--1`(v2 오늘 면 걸음 ① · `web/screens/v2-today-steps.js`) 개수.
 *   `expectShell(page, 'v1', where)` — v2 표식이 **있으면** 던진다(v1 1d 를 재려는 자).
 *   `expectShell(page, 'v2', where)` — v2 표식이 **없으면** 던진다(v2 오늘 면으로 다시 쓴 자 · `wordbreak-sweep`).
 * 화면이 서기 전에 재면 「0」이 공허하다 ⇒ `#app` 에 자식이 설 때까지 기다린다(최대 `timeoutMs` · 안 서면 던진다).
 *
 * ⚠️못 보는 것: 표식 이름이 바뀌면(`.v2-step--1` 개명) v1 쪽 판정이 조용히 통과한다 — 시험
 *   `tools/_today-shell-guard.test.mjs` 가 표식이 제품 소스에 **실제로 있는지**를 같이 든다.
 *   색·레이아웃·글자는 안 본다(껍질 하나만).
 */
export const V2_TODAY_MARK = 'v2-step--1';

/** 껍질 불일치 — 도구가 `try/catch` 로 삼키는 자리에서 **다시 던지라고** 이름을 붙인다(`e instanceof ShellMismatch`). */
export class ShellMismatch extends Error {
  constructor(msg) { super(msg); this.name = 'ShellMismatch'; }
}

/**
 * @param {{ evaluate: Function, waitForTimeout?: Function }} page  Playwright Page(또는 같은 모양)
 * @param {'v1'|'v2'} want
 * @param {string} where  던질 때 이름(도구·표면)
 * @param {{ timeoutMs?: number, stepMs?: number }} [opt]
 * @returns {Promise<number>} v2 표식 개수
 */
export async function expectShell(page, want, where, opt = {}) {
  if (want !== 'v1' && want !== 'v2') throw new Error(`expectShell: want 는 v1|v2 — ${want}`);
  const timeoutMs = opt.timeoutMs ?? 10000;
  const stepMs = opt.stepMs ?? 100;
  const sleep = (ms) => (page.waitForTimeout ? page.waitForTimeout(ms) : new Promise((r) => setTimeout(r, ms)));
  let probe = null;
  for (let t = 0; t <= timeoutMs; t += stepMs) {
    probe = await page.evaluate((cls) => {
      const app = document.getElementById('app');
      return { kids: app ? app.childElementCount : 0, v2: app ? app.getElementsByClassName(cls).length : 0 };
    }, V2_TODAY_MARK);
    if (probe.kids > 0) break;
    await sleep(stepMs);
  }
  if (!probe || probe.kids === 0) throw new ShellMismatch(`${where}: #app 이 ${timeoutMs}ms 안에 안 섰다 — 껍질을 가를 수 없다`);
  if (want === 'v1' && probe.v2 > 0) {
    throw new ShellMismatch(`${where}: #/today 가 v2 오늘 면을 그렸다(.${V2_TODAY_MARK} ${probe.v2}) — 이 자는 v1 1d 를 잰다 · `
      + '조용히 v2 를 v1 이름으로 재지 않게 멈춘다(판정 0323 §3 1)');
  }
  if (want === 'v2' && probe.v2 === 0) {
    throw new ShellMismatch(`${where}: v2 오늘 면 표식(.${V2_TODAY_MARK})이 없다 — 이 자는 v2 오늘 면을 잰다(판정 0323 §3 1)`);
  }
  return probe.v2;
}
