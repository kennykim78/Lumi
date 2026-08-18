/**
 * 회차 합본 — **뮤테이션 대조**(문자열을 구조로 해석하는 코드 §1).
 *
 * ★이 검사가 존재하는 이유는 실사고다: `frontMatter` 의 정규식을 템플릿 리터럴에 넣으면서
 *   `\s` 가 이스케이프로 먹혀 **`s*` 가 됐다.** 문법은 통과했고 예외도 안 났고 **조용히 `null`** 을 냈다.
 *   「모르면 터진다」 덕에 폴백을 안 채워서 **에러로 드러났다** — 폴백을 채웠으면 엉뚱한 짝을 합쳤다.
 */
import { test } from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync, existsSync } from 'node:fs';
import { frontMatter, buildMerge, findOne, DIR, BANNER_HEAD, chainAudit, RETRO_UNTIL } from './bridge-round.mjs';

test('M1 frontMatter — 공백 폭이 달라도 읽는다(정규식이 죽으면 여기서 터진다)', () => {
  const t = '---\nseq:       0030\n다음보고:    0031\n상태:       열림\n---\n본문\n';
  assert.equal(frontMatter(t, '다음보고'), '0031');
  assert.equal(frontMatter(t, 'seq'), '0030');
  assert.equal(frontMatter(t, '없는키'), null);
  // ★실사고 재현 — `\s` 가 `s` 로 먹힌 정규식은 이걸 못 읽는다.
  assert.equal(new RegExp('^다음보고s*:s*(S+)', 'm').test(t), false, '망가진 형태가 실제로 못 읽는 것을 보인다');
});

test('M2 디자인 계열(D-NNNN) — 건너뛰지 않고 **원리적으로 없음**이라고 적는다', () => {
  const m = buildMerge('D0001', new Date('2026-08-18T00:00:00Z'));
  assert.equal(m.pair.code, '원리적으로 없음');
  assert.equal(m.reportPath, null);
  assert.match(m.body, /보고 없음 · 지시만 합본/);
  assert.match(m.body, /셋째 트랙은 사람이 옮긴다/);
  assert.match(m.body, /지시 상태.*폐기/);          // 폐기 상태도 합본은 만든다(없는 것 ≠ 안 만든 것)
});

test('M2-b 코드 계열인데 보고가 **아직** 없다 — 「원리적으로 없음」과 갈린다', () => {
  const m = buildMerge('0030', new Date('2026-08-18T00:00:00Z'));
  // 0031 보고가 생기면 이 단언은 뒤집힌다 — 그때는 pair.code 가 '있음' 이어야 한다.
  assert.ok(['아직 없음', '있음'].includes(m.pair.code), m.pair.code);
  if (m.pair.code === '아직 없음') {
    assert.match(m.body, /아직 없다/);
    assert.match(m.body, /없는 것이 아니라 안 만들어진 것이다/);
  } else {
    assert.ok(m.reportPath, '있음인데 경로가 없다');
  }
});

test('M3 번호 형식이 아니면 터진다(추측 금지)', () => {
  for (const bad of ['30', '0030a', '', 'abc']) assert.throws(() => buildMerge(bad), /번호 형식이 아니다|파일이 없다/);
});

test('M4 짝이 없으면 폴백을 채우지 않고 터진다', () => {
  assert.throws(() => findOne('9999', DIR, 'order'), /파일이 없다/);
});

test('M5 실물 합본 — 배너가 원본의 경로·바이트·sha 를 갖는다(도구가 자기 규칙을 지킨다)', () => {
  const m = buildMerge('0028', new Date('2026-08-18T00:00:00Z'));
  assert.ok(m.body.startsWith(BANNER_HEAD), '생성 배너가 머리에 없다');
  assert.match(m.body, /만든 명령.*bridge-round\.mjs --merge 0028/);
  assert.match(m.body, /원본 ①.*0028-order/);
  assert.match(m.body, /원본 ②.*0029-report/);
  assert.match(m.body, /sha256 [0-9a-f]{16}…/);
  assert.equal(m.pair.code, '있음');
  const o = readFileSync(m.orderPath, 'utf8'), r = readFileSync(m.reportPath, 'utf8');
  assert.ok(m.body.includes(o.trim().slice(-80)), '지시 본문 끝이 합본에 없다');
  assert.ok(m.body.includes(r.trim().slice(-80)), '보고 본문 끝이 합본에 없다');
  assert.ok(Buffer.byteLength(m.body, 'utf8') > m.orderBytes + m.reportBytes, '합본이 원본 합보다 작다 — 잘렸다');
});
/* ══ 회차 체인 감사 (2026-08-18 신설 · 지시 0034 조건 3) ═══════════════════════
 * ★**원래 결함 다섯을 테스트 케이스로**(§3 표). 다섯 다 **합성 입력이 아니라 실물**로 잡힌다 —
 *   감독이 `0028`~`0033` 은 이미 고쳤지만 `0001`~`0027` 에 같은 형태가 그대로 남아 있다.
 *   **그래서 이 검사가 이번 회차에 값을 낸다**: 고친 여섯 뒤에 **안 고친 스물일곱**이 있었다.
 */

test('C1 원래 결함 다섯 — 전부 실물로 잡힌다(합성 입력 0)', () => {
  const a = chainAudit();
  const codes = new Set(a.issues.map((i) => i.code));
  // ①`상태` 칸에 문장  ②보고에 `다음보고:`(order 전용 키)  ③`읽은시각` 미기입
  // ④머리 필수 키 누락(한 줄 압축 형식의 흔적)  ⑤`닫힘`인데 사유 없음
  for (const c of ['상태', '키오용', '읽은시각', '필수키', '닫힘사유']) {
    assert.ok(codes.has(c), `원래 결함 \`${c}\` 를 못 잡았다`);
  }
  // ★안 닫힌 회차 — 이번 사건의 본체. 0 이면 이 축이 아무것도 안 보는 것이다.
  assert.ok(Array.isArray(a.open));
  assert.ok(a.files >= 34, `회차 파일 ${a.files}`);
});

test('C2 소급은 FAIL 로 세지 않는다 — 대신 수를 찍는다', () => {
  const a = chainAudit();
  assert.equal(a.issues.length, a.live.length + a.retro, '합 항등');
  assert.ok(a.retro > 0, '소급 제외가 0 이면 소급을 안 한 게 아니다');
  // 소급 경계 — RETRO_UNTIL 이하는 전부 retro 로 분류돼야 한다.
  assert.ok(a.issues.filter((i) => i.seq <= RETRO_UNTIL).every((i) => i.retro));
  assert.ok(a.live.every((i) => i.seq > RETRO_UNTIL));
});

test('C3 seq 중복을 잡는다 — 0010 이 둘이었던 실사고', () => {
  const a = chainAudit();
  const dup = a.issues.filter((i) => i.code === 'seq중복');
  assert.equal(dup.length, 1, `seq중복 지적 ${dup.length}`);
  assert.match(dup[0].msg, /0010/);
});

test('C4 결번을 잡는다 — 연속이어야 한다', () => {
  const a = chainAudit();
  assert.deepEqual(a.missing, [], `결번: ${a.missing}`);
});

test('C5 머리 블록만 본다 — 관측 범위를 명시적으로 잠근다', () => {
  const a = chainAudit();
  // 본문·조건 이행은 안 본다. 그 사실이 코드에 남아 있어야 한다(주석이 아니라 구조로).
  const keys = new Set(a.issues.map((i) => i.code));
  for (const forbidden of ['조건이행', '본문', '날짜타당성']) {
    assert.ok(!keys.has(forbidden), `${forbidden} 은 이 검사의 관측 대상이 아니다`);
  }
  // 지적에는 항상 seq 와 코드가 붙는다(어느 회차의 무엇인지 없이 세지 않는다).
  for (const i of a.issues) {
    assert.equal(typeof i.seq, 'number');
    assert.ok(i.code && i.msg);
    assert.equal(typeof i.retro, 'boolean');
  }
});
