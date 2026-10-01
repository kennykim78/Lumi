/**
 * qa ⑥ — `tests skipped` 줄 판정(순수 · `.claude/skills/lumi-qa/qa-gate.mjs` 의 tests 축이 부른다).
 *
 * ★왜 따로 뺐나(0329 §3 B3 qa 구멍 4): 옛 판은 `counted && skip > 0` 일 때만 WARN 을 냈다. skip 수를
 *   **못 뽑으면**(`num('skipped') === null` — 리포터 형식이 바뀌었거나 요약 줄이 잘렸다) `null > 0` 이 거짓이라
 *   **아무 줄도 안 찍었다** — 「skip 0」과 「skip 모름」이 출력에서 같았다(「모른다」≠「0」 규율 위반).
 *   qa-gate 는 실행하면 전 검사를 돌리는 스크립트라 그 자리를 시험이 직접 부를 수 없다 ⇒ 판정만 여기로 뺐다.
 *   `.claude/` 아래는 `node --test` 기본 순회가 건너뛰므로(숨김 디렉터리 · token-role-lint.selftest 머리 실측)
 *   시험이 상시 도는 `tools/` 에 둔다.
 *
 * ⚠️이 판정이 안 보는 것: tests 축 자체의 PASS/FAIL(그건 qa-gate 가 그대로 낸다) · skip 사유가 **맞는가**.
 *
 * @param {{counted:boolean, skip:number|null, out:string}} r
 *   counted = tests·pass·fail 셋을 뽑았나 · skip = `ℹ|# skipped N` 에서 뽑은 수(못 뽑으면 null) · out = 러너 stdout
 * @returns {{level:'WARN', label:string, detail:string}|null} null = 줄 없음(skip 0 을 **확인**했다)
 */
export function skipVerdict({ counted, skip, out }) {
  if (!counted) return null;                             // 개수 미추출은 tests 축이 이미 따로 말한다
  if (skip === null || skip === undefined || !Number.isFinite(skip)) {
    return { level: 'WARN', label: 'tests skipped', detail: 'skip 수 모름 — 요약 줄(`ℹ|# skipped N`)을 못 뽑았다(0 이 아니라 **모른다** · 리포터 형식이 바뀌었나?)' };
  }
  if (skip > 0) {
    const m = String(out || '').match(/^﹣.*#\s*(.+)$/m);
    return { level: 'WARN', label: 'tests skipped', detail: `skip ${skip} — ${m ? m[1] : '사유 추출 실패(리포터 형식이 바뀌었나?)'}` };
  }
  return null;
}
