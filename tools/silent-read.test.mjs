/**
 * `silent-read` 테스트 — ★**원래 결함을 첫 케이스로**(지시 0054 조건 1ⓒ).
 * 실물 둘: ① `qa-gate` 의 `c["구현됨"]`(조용히 `undefined`) ② 템플릿 안 맨 백틱(터짐 — 검사 대상 아님).
 */
import { test } from 'node:test';
import assert from 'node:assert/strict';
import { keyIndexReads, dynamicIndexReads, fakeInterpolation, quotedStrings, audit, judgeSilent, SILENT_JUDGED, SILENT_NOTES, FAKE_INTERP_KNOWN } from './silent-read.mjs';

test('S10 판독 목록 — 건수·파일·키·수신자가 하나라도 다르면 위험으로 남는다', () => {
  const [j] = SILENT_JUDGED;
  const row = { file: j.at, key: j.key, recv: j.recv, line: 1 };
  const many = (count, over = {}) => Array.from({ length: count }, () => ({ ...row, ...over }));
  const run = (rows) => judgeSilent(rows, [j]);
  assert.deepEqual([run(many(j.n)).risk.length, run(many(j.n)).judged.length], [0, j.n]);
  assert.equal(run(many(j.n + 1)).risk.length, j.n + 1);
  assert.equal(run(many(j.n - 1)).risk.length, j.n - 1);
  assert.equal(run([]).risk.length, 1, '낡은 등재');
  for (const over of [{ key: 'other' }, { recv: 'other' }, { file: 'web/other.js' }]) {
    assert.equal(run([...many(j.n), ...many(1, over)]).risk.length, 1);
  }
});

test('S1 ★원래 결함 — 키 색인을 잡는다(조용히 undefined 가 되는 유일한 문법)', () => {
  const stale = 'covLine = `아트보드 ${n} · 구현됨 ${c["구현됨"]} · 미이식 ${c["미이식"]}`;';
  const keys = keyIndexReads(stale).map((r) => r.key);
  assert.deepEqual(keys, ['구현됨', '미이식']);
  assert.equal(keyIndexReads(stale)[0].recv, 'c');
  // 점 접근·템플릿은 안 잡는다 — **이름이 바뀌면 터지는 부류**라 검사가 필요 없다.
  assert.deepEqual(keyIndexReads('const x = a.구현됨 + `${a.미이식}`;'), []);
});

test('S2 배열 리터럴·인용은 색인이 아니다 — 두 번 좁힌 규칙(axis-readers 선례)', () => {
  assert.deepEqual(keyIndexReads("const a = ['구현됨'];"), []);
  assert.deepEqual(keyIndexReads(`x.includes('c["구현됨"]')`), []);
  assert.deepEqual(keyIndexReads('note: `c["구현됨"]` 을 읽는다'), []);
  // 진짜 색인은 여전히 잡힌다(좁히다가 다 죽이지 않았다).
  assert.equal(keyIndexReads('counts["미검토"]').length, 1);
});

test('S3 동적 키는 갈라 센다 — 원리적으로 못 보는 것을 0 으로 숨기지 않는다', () => {
  const d = dynamicIndexReads('const v = obj[k] + map[name];');
  assert.deepEqual(d.map((x) => x.key), ['k', 'name']);
  // 문자열 키는 동적이 아니다(두 축이 겹치지 않는다).
  assert.deepEqual(dynamicIndexReads('obj["k"]'), []);
});

test('S4 ★가짜 보간 — 정규식이 아니라 상태 기계로 센다(오탐 44 → 5 실물)', () => {
  // 진짜 결함 모양 — 따옴표 문자열 안의 `${}` 는 보간되지 않는다.
  assert.equal(fakeInterpolation('const s = "값: ${x}";').length, 1);
  // ★템플릿 안의 따옴표는 그냥 글자다 — 첫 판이 이걸 전부 오탐으로 냈다.
  assert.equal(fakeInterpolation('const s = `말 "${x}" 끝`;').length, 0);
  assert.equal(fakeInterpolation('log(`a "${b}" c ' + "'${d}'" + ' e`);').length, 0);
  // 주석 안도 아니다.
  assert.equal(fakeInterpolation('// 예: "${x}"').length, 0);
});

test('S5 quotedStrings — 주석·정규식·템플릿을 건너뛴다', () => {
  const src = [
    "const a = 'one';",
    '// 주석 안의 "two"',
    'const re = /"three"/;',
    'const t = `템플릿 "four"`;',
    'const b = "five";',
  ].join('\n');
  assert.deepEqual(quotedStrings(src).map((q) => q.body), ['one', 'five']);
});

test('S6 전수 — 위험군은 **수입 동반 교차 파일**뿐이다(잣대를 적는다)', () => {
  const a = audit();
  assert.ok(a.files > 40, `스캔 ${a.files}`);
  assert.ok(a.keyReads.length > 50, `키 색인 ${a.keyReads.length}`);
  assert.ok(a.crossImported.length >= 15, `수입 동반 교차 ${a.crossImported.length}`);
  /* ★★2026-08-26 — **단언을 갈랐다.** 옛 판은 「전부 `qa-gate` 다」였는데, 그건 **그때의 실측을
   *   신원으로 박아 둔 것**이지 이 축이 지키려는 성질이 아니다. `hold-gate-material` 이 같은 형태를
   *   쓰자(그리고 **껍데기를 씌워 안전하게** 만들었는데도) 빨개졌다.
   *   ⇒ ★**지켜야 할 것은 「누가 하나」가 아니라 「조용한 것이 남았나」다.**
   *   신원 목록은 **등재**로 옮겨 늘어난 사실을 보이게 하고, 불변식은 `risk === 0` 으로 든다. */
  assert.equal(a.risk.length, 0,
    `★남은 조용함: ${a.risk.map((r) => `${r.file}:${r.line} ${r.key}`).join(' / ')}`
    + ' — `strictKeys()` 껍데기를 씌워 터지게 해라');
  const owners = [...new Set(a.crossImported.map((r) => r.file))].sort();
  /* ★등재가 하나 늘었다(2026-09-14 · `0238` 조건 2-c) — `0238-voice` 가 갈래 이름(`KINDS`)을
   *   **수입해서** `byKind[k]` 로 색인한다. ⛔늘어난 것 자체는 결함이 아니고, **껍데기를 확인했다**:
   *   그 객체는 `strictKeys(…, KINDS, '0238-voice.byKind')` 라 **없는 키를 읽으면 터진다**
   *   (그래서 위 `risk === 0` 이 초록이다). ★**보이게 두는 것이 이 목록의 일**이다. */
  /* ★등재가 또 하나 늘었다(2026-09-21 · `0282` §3) — `web/v2CoupleKeys.test.js` 가 끌림 갈래 넷을
   *   **수입해서** `ATTRACT[k]` 로 색인한다. ⛔늘어난 것 자체는 결함이 아니고, **껍데기를 확인했다**:
   *   `strictKeys(ATTRACT, ['yes:yes','yes:no','no:yes','no:no'], …)` 라 없는 갈래를 읽으면 터진다
   *   (그래서 위 `risk === 0` 이 초록이다). ★**보이게 두는 것이 이 목록의 일**이다. */
  /* ★등재가 또 하나 늘었다(2026-09-26 · `0303` §2-2) — `0303-compare` 가 내주는 확장자 목록
   *   (`MIME_EXT`)을 **한 자리에서 읽어** `MIME[ext]` 로 색인한다. ⛔늘어난 것 자체는 결함이 아니고,
   *   **껍데기를 확인했다**: `strictKeys(…, MIME_EXT, '0303-compare: MIME')` 라 없는 확장자를 읽으면
   *   터진다. ★그 앞에 **목록에 없는 확장자는 415 로 돌려보낸다** — 옛 판의 `|| 'application/octet-stream'`
   *   은 「모르면 조용히 아무 꼴」이었고, 그게 이 축이 잡으려는 바로 그 형태다. */
  /* ★등재가 또 하나 늘었다(2026-09-29 · `0315 §5` 1) — `web/v2TodayPromise.test.js` P2 가 수정구 층 표
   *   (`REVEALED.year`)를 **수입해서** `year['+']`·`year['-']` 로 색인한다. ⛔늘어난 것 자체는 결함이 아니고,
   *   **껍데기를 확인했다**: `strictKeys(REVEALED.year, ['+','-','0'], …)` 라 없는 부호를 읽으면 터진다. */
  /* ★등재가 또 하나 늘었다(2026-10-19 · `0360` O1) — `web/v1InputFontSize.test.js` I6 가 시나리오 이름으로
   *   `by['join.html']` 를 색인한다(J1 `ffbc59e` 가 들인 줄 · 그때는 껍데기가 없어 `risk` 1 = 이 시험 빨강).
   *   ⛔늘어난 것 자체는 결함이 아니고, **껍데기를 씌웠다**: `strictKeys(…, SCENARIOS.map((s) => s.id), 'I6 walk')`. */
  /* ★등재가 또 하나 늘었다(2026-10-20 · `0364` S-fix) — `web/v2ReportLeapUnknown.test.js` L5b 가 단계 사유 키
   *   (`DAEUN_REASON`)를 **수입해서** `DAEUN_REASON['leap-unknown']`·`STEP['step.daeun.9']` 로 색인한다(dfedc64).
   *   ⛔늘어난 것 자체는 결함이 아니고, **껍데기를 씌웠다**: 둘 다 `strictKeys(…, Object.keys(원본), …)` 라
   *   없는 키를 읽으면 터진다(그래서 위 `risk === 0` 이 초록이다). */
  /* 2026-12-02 (0451③): 문구 대응표를 키로 색인하는 파일 여섯이 늘었다 — 전부 `strictKeys` 껍데기를 씌웠다(risk 0).
   * 2026-12-08 (0455): W14 승인 파일 색인에도 strictKeys를 씌웠다. 누락·초과 키 모두 실패한다. */
  assert.deepEqual(owners,
    ['.claude/skills/lumi-qa/qa-gate.mjs', 'tools/hold-gate-material.mjs',
      'tools/measure/0238-voice.mjs', 'tools/measure/0303-compare.mjs',
      'tools/measure/0451-w10-copy.mjs', 'tools/measure/0451-w14-copy.mjs', 'tools/measure/0451-w6-copy.mjs', 'tools/measure/0451-w8-copy.mjs',
      'web/boardEvent.test.js', 'web/v2BoardRoleUnavailable.test.js', 'web/v2Door.test.js',
      'web/v1InputFontSize.test.js', 'web/v2CoupleKeys.test.js', 'web/v2ReportLeapUnknown.test.js',
      // 2026-12-22 pair game: pack keys are read through strictKeys, so a missing key throws.
      'web/v2TodayPromise.test.js', 'web/v2GroupTalk.test.js',
      // 2026-12-22 stage-5 talks: pack wrapped in strictKeys.
      'web/v2ExamTalk.test.js', 'web/v2FriendTalk.test.js', 'web/v2LoverTalk.test.js', 'web/v2PresentTalk.test.js',
      // 2026-12-23 games: pack lookups wrapped in strictKeys.
      'web/play/screens/mafia.test.js', 'web/play/screens/mind.test.js',
      // 2026-12-23 today chat: the see-now pack is wrapped in strictKeys.
      'web/v2TodayTalk.test.js',
      // 12/24 P3 keep: the keep pack is wrapped in strictKeys, so a missing key throws.
      'web/keepStore.test.js',
      /* 12/24 — the stage 6 and drawer chat tests index their pack by names the screens declare.
       * Each read goes through strictKeys(pack, Object.keys(pack), …), so a missing key throws. */
      'web/presentTalk.test.js', 'web/v2ClassTalk.test.js', 'web/v2CoworkerTalk.test.js', 'web/v2DecideTalk.test.js',
      'web/v2FocusTalk.test.js', 'web/v2ProjectTalk.test.js', 'web/v2SchoolmateTalk.test.js',
      // 12/24 — the lover result reads two optional friend-pack words through strictKeys: an unlisted name throws.
      'web/screens/v2-lover-talk.js',
      // 12/28 yut days: the today pack is wrapped in strictKeys, so a missing sentence throws.
      'web/yutTool.test.js',
      // 12/28 move-delete: storage snapshot reads of the owner id, counted in SILENT_JUDGED.
      'web/moveData.js', 'tools/real-php-move.mjs'].sort(),
    '★교차 색인을 하는 파일이 늘었다 — 늘어난 것 자체는 결함이 아니지만 **보이게** 두고 껍데기를 확인해라');
  // 수입 없는 교차는 위험군에서 뺐다 — 뺀 수를 센다.
  assert.ok(a.cross.length >= a.crossImported.length);
  // 동적 키는 0 이 아니다 — 0 이면 「못 보는 것」이 없다는 거짓말이 된다.
  assert.ok(a.dynamic.length > 0);
});

test('S7 판독 목록 — 가짜 보간은 전부 읽고 갈랐다(제외는 세고 적는다)', () => {
  const a = audit();
  const unread = a.fake.filter((r) => !FAKE_INTERP_KNOWN.some((k) => k.at === r.file));
  assert.deepEqual(unread.map((r) => `${r.file}:${r.line}`), [], '미판독이 남으면 갈라 적어라');
  assert.ok(FAKE_INTERP_KNOWN.length >= 5);
  for (const k of FAKE_INTERP_KNOWN) assert.ok(k.why && k.why.length > 10, `${k.at}: 사유가 없다`);
});

test('S8 못 보는 것에 처방을 붙였다 — ★터지는 부류는 검사를 안 만든다', () => {
  assert.equal(SILENT_NOTES.length, 3);
  const ids = SILENT_NOTES.map((n) => n.id);
  assert.ok(ids.includes('동적 키') && ids.includes('외부 JSON 스키마') && ids.includes('템플릿 안 맨 백틱'));
  const bt = SILENT_NOTES.find((n) => n.id === '템플릿 안 맨 백틱');
  assert.match(bt.note, /터진다/);
  assert.match(bt.note, /검사를 안 만든다/);
  for (const n of SILENT_NOTES) assert.ok(typeof n.canFix === 'boolean' && n.note.length > 40);
});

/* ★★**속도도 잣대다**(2026-08-23 · 지시 0080 조건 2 의 대가).
 *
 * 범위를 71→254파일로 넓히자 이 감사가 **450초**가 됐고, `qa-gate` 가 `npm test` 에 건
 * **600초 상한**을 넘겨 **게이트의 `tests` 축이 빨개졌다.** ★**정직해지려고 넓힌 것이 게이트를 껐다.**
 * 원인은 범위가 아니라 **O(n²)** 두 곳이었다(매치마다 앞부분을 통째로 복사).
 * 뒤로 훑기로 바꿔 **8.7초**가 됐고 **원자료는 바이트 동일**이었다(`dynamic` 5건만 늘었는데
 * 그건 **이 파일에 그 수정을 쓰면서 생긴 `code[p]`** 다 — 도구가 자기를 스캔한다).
 *
 * ⚠️ **이 잠금이 보는 것**: 감사 한 번의 벽시계 시간이 상한 안인가. **안 보는 것**: 다른 축의 시간 ·
 *   기계 성능 차이. ⇒ 상한을 **넉넉히**(60초) 둔다 — 잡으려는 것은 **자릿수가 도로 튀는 것**이지
 *   몇 초의 흔들림이 아니다.
 */
test('S9 ★감사가 상한 안에 끝난다 — 느려지면 게이트가 조용히 꺼진다', () => {
  const t0 = Date.now();
  const a = audit();
  const ms = Date.now() - t0;
  assert.ok(a.files > 200, `범위가 줄었다(${a.files}파일) — 좁혀서 빨라진 것은 개선이 아니다`);
  assert.ok(ms < 60000,
    `감사 ${ms}ms — 60초를 넘겼다. O(n²) 가 돌아왔는지 봐라(앞 판 실측: 450,522ms → 8,697ms)`);
});
