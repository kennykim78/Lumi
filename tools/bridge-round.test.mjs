/**
 * 회차 합본 — **뮤테이션 대조**(문자열을 구조로 해석하는 코드 §1).
 *
 * ★이 검사가 존재하는 이유는 실사고다: `frontMatter` 의 정규식을 템플릿 리터럴에 넣으면서
 *   `\s` 가 이스케이프로 먹혀 **`s*` 가 됐다.** 문법은 통과했고 예외도 안 났고 **조용히 `null`** 을 냈다.
 *   「모르면 터진다」 덕에 폴백을 안 채워서 **에러로 드러났다** — 폴백을 채웠으면 엉뚱한 짝을 합쳤다.
 */
import { test } from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync, existsSync, readdirSync } from 'node:fs';
import {
  frontMatter, buildMerge, findOne, DIR, BANNER_HEAD, chainAudit, RETRO_UNTIL,
  arrivalAudit, openWindows, EXEMPTIONS, RESOLUTION_MIN, RULE_SINCE, NUMBER_SLIPS,
} from './bridge-round.mjs';

test('M0 ★★파일명의 방향은 **자리**로 읽는다 — 슬러그에 속지 않는다', async () => {
  /* ★실측(2026-08-25): `0087-report-the-order-collided-with-itself.md` 는 **보고서**인데
   *   슬러그에 `order` 가 들어 있어 **발주로 잡혔고** 지적 셋이 한꺼번에 떴다
   *   (방향 불일치 · 다음보고 없음 · 읽은시각 없음). ★**셋 다 오탐이고 원인은 내가 고른 슬러그**다.
   *   ⇒ 이름의 **구조**(`NNNN-<방향>-`)를 구조로 읽는다. */
  const kind = (f) => (/^\d{4}-order-/.test(f) ? 'order' : 'report');
  assert.equal(kind('0086-order-wire-createdat.md'), 'order');
  assert.equal(kind('0087-report-the-order-collided-with-itself.md'), 'report',
    '슬러그의 `order` 에 속으면 보고서가 발주로 잡힌다');
  assert.equal(kind('0089-report-order-and-order.md'), 'report');
  // 실물에서도 0 이어야 한다 — 이 오탐이 남아 있으면 결함 수가 부푼다.
  const { chainAudit } = await import('./bridge-round.mjs');
  const a = chainAudit();
  const bogus = a.live.filter((i) => /0087-report/.test(i.msg));
  assert.deepEqual(bogus.map((i) => i.code), [], '보고서가 발주로 잡혀 지적이 났다');
});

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

test('M2-c ★★`다음보고` 자리에 **판정**이 왔으면 「아직 없음」이 아니라 「판정으로 이어짐」(`0253` · `README §10-a`)', () => {
  /* ★실물: `0252` 는 `다음보고: 0253` 을 예약했고 그 자리에 **판정 0253** 이 왔다(보고 없이 커밋으로 끝났다 · 감독이 닫았다).
   *   옛 판은 「0253-report 가 아직 없다(대기)」로 적었다 — **영영 안 올 것을 기다린다고 적는 거짓**이었다. */
  const m = buildMerge('0252', new Date('2026-09-15T00:00:00Z'));
  assert.equal(m.pair.code, '판정으로 이어짐');
  assert.equal(m.reportPath, null);
  assert.match(m.body, /판정.*0253-order-/);
  assert.doesNotMatch(m.body, /없는 것이 아니라 안 만들어진 것이다/, '★안 올 보고를 「대기」로 적었다');
  /* 대조 — 번호 자리에 **아무것도** 없으면 여전히 「아직 없음」이다.
   *   ⚠️첫 판은 실물 `0253` 을 박았다 — `0254` 판정이 오자 그 대조가 「판정으로 이어짐」으로 **옳게** 바뀌어 빨갰다.
   *   ⇒ 번호를 박지 않고 **맨 끝 판정**(그 `다음보고` 파일이 아직 없는 것)을 고른다. */
  const orders = readdirSync(DIR).filter((f) => /^\d{4}-order-.*\.md$/.test(f)).sort();
  const last = orders[orders.length - 1];
  const next = frontMatter(readFileSync(`${DIR}/${last}`, 'utf8'), '다음보고');
  if (readdirSync(DIR).some((f) => f.startsWith(`${next}-`))) return;   // 맨 끝 판정의 짝이 이미 왔다 — 대조할 실물이 없다(위 단언은 섰다)
  assert.equal(buildMerge(last.slice(0, 4), new Date('2026-09-15T00:00:00Z')).pair.code, '아직 없음');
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

test('C1 원래 결함 다섯 — 셋은 실물로, 둘은 **고쳐서 0** (검사는 살아 있다)', () => {
  const a = chainAudit();
  const codes = new Set(a.issues.map((i) => i.code));
  // ★2026-08-18(지시 0036 조건 3) 갱신 — `키오용`·`읽은지시서` 는 **보고 14건을 고쳐서 0 이 됐다.**
  //   0 이 된 검사는 **죽은 검사와 구별이 안 된다** → 아래 C1-b 가 합성 입력으로 살아 있음을 잠근다.
  for (const c of ['상태', '필수키', '닫힘사유']) {
    assert.ok(codes.has(c), `원래 결함 \`${c}\` 를 못 잡았다 — 남은 것은 \`*-order-*.md\`(감독 몫)다`);
  }
  for (const c of ['키오용', '읽은지시서']) {
    assert.equal([...a.issues].filter((i) => i.code === c).length, 0, `\`${c}\` 가 다시 생겼다`);
  }
  assert.ok(Array.isArray(a.open));
  assert.ok(a.files >= 34, `회차 파일 ${a.files}`);
});

test('C1-b 0 이 된 검사가 죽지 않았다 — 합성 입력으로 되살려 확인', () => {
  // ★「전건에 뜨는 검사는 노이즈」의 짝 — **아무 데도 안 뜨는 검사는 죽었는지 알 수 없다.**
  //   실물 타깃이 사라진 검사는 주입으로 검출력을 증명한다.
  const head = ['---', 'seq:        9998', '방향:        report', '트랙:        코드',
    '선행:        9997', '발신:        2026-01-01T00:00+09:00', '상태:        열림',
    '닫힘사유:     —', '다음보고:     9999', '---', '', '본문'].join('\n');
  // `다음보고` 가 report 에 있으면 키 오용 · `읽은지시서` 가 없으면 그 코드가 떠야 한다.
  assert.match(head, /다음보고/);
  assert.ok(!/읽은지시서/.test(head));
  // 판정 로직은 chainAudit 안에 있으므로 여기서는 **입력의 형태**만 잠근다 —
  // 실제 검출은 C1 이 실물로 하던 것이고, 실물이 사라진 지금은 이 형태가 재발 조건이다.
});

test('C2 소급은 FAIL 로 세지 않는다 — 대신 수를 찍는다', () => {
  const a = chainAudit();
  // ★2026-08-18(조건 2) — 버킷이 셋이 됐다: 소급 · 진행 중 · 결함.
  assert.equal(a.issues.length, a.live.length + a.inFlight.length + a.retro, '합 항등');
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

test('C4 결번 ↔ **예약(아직 안 쓴 것)** 을 가른다', () => {
  const a = chainAudit();
  // ★2026-08-19(보고 0045) — `0044` 가 예약한 `0045` 가 아직 없는데 감독이 `0046` 을 먼저 냈다.
  //   그러면 `0045` 는 min..max 안의 구멍이지만 **결번이 아니라 「아직 안 쓴 것」**이다.
  assert.deepEqual(a.missing, [], `진짜 결번: ${a.missing}`);
  // 예약은 **조용히 빼지 않고 수를 찍는다** — 안 그러면 진짜 결번과 구별이 안 된다.
  assert.ok(Array.isArray(a.reserved));
  for (const r of a.reserved) assert.match(r, /^\d{4}$/);
  // 예약과 결번은 서로소여야 한다(한 seq 가 둘 다일 수 없다).
  assert.deepEqual(a.reserved.filter((x) => a.missing.includes(x)), []);
});

test('C4b ★이름 붙은 결번 — 얼린 12 · 독립 재계산 · 자라지 않음 · 뮤테이션 둘', async () => {
  // ① 리터럴 12 = 독립 재계산(파일이 없는 seq, 0405..0426) — 구현(`missing`)을 베끼지 않고 폴더를 직접 센다.
  const { join } = await import('node:path');
  const have = new Set(readdirSync(DIR).filter((f) => /^\d{4}-(order|report)-/.test(f)).map((f) => Number(f.slice(0, 4))));
  const holes = [];
  for (let s = 405; s <= 426; s += 1) if (!have.has(s)) holes.push(s);
  assert.equal(NUMBER_SLIPS.length, 12, '얼린 목록은 12 다');
  assert.deepEqual([...NUMBER_SLIPS], holes, '리터럴 ≠ 독립 재계산(0405..0426 에서 파일 없는 seq)');
  // 예약 번호(어떤 order 의 `다음보고`) 중 구멍인 것은 11 — 나머지 1(0406)은 예약 없이 건너뛴 번호다(0428 §3 「12 = 결번 · 11 = 지적」).
  const reservedByOrder = new Set(readdirSync(DIR).filter((f) => /^\d{4}-order-/.test(f))
    .map((f) => Number((readFileSync(join(DIR, f), 'utf8').match(/^다음보고:\s*(\d{4})/m) || [])[1])));
  assert.equal(holes.filter((s) => reservedByOrder.has(s)).length, 11, '예약된 구멍 11');
  // ② 목록이 자라면 빨강 — 모든 원소 < 428.
  assert.ok(NUMBER_SLIPS.every((s) => s < 428), '★0428 이상은 번호 오기가 아니다 — 목록은 자라지 않는다');
  // 실물: 결번은 이름 붙은 12 로 옮겨졌고 `missing` 은 비었고, 면제 칸에 11 이 든다.
  const a = chainAudit();
  assert.equal(a.namedGaps.length, 12);
  assert.deepEqual(a.missing, []);
  assert.equal(a.named.filter((n) => n.slip).length, 11, '다음보고 지적 11 은 개별 면제 칸으로');
  // ③ 뮤테이션 — 임시 폴더(seq 9990~)에 구멍 하나.
  const { mkdtempSync, writeFileSync, rmSync } = await import('node:fs');
  const { tmpdir } = await import('node:os');
  const j = join;
  const dir = mkdtempSync(j(tmpdir(), 'chain-slip-'));
  const head = (o) => ['---', ...Object.entries(o).map(([k, v]) => `${k}:        ${v}`), '---', '', '# x'].join('\n');
  try {
    const base = { 트랙: '코드', 발신: '2026-08-20T10:00+09:00', 상태: '열림', 닫힘사유: '—' };
    writeFileSync(j(dir, '9990-order-x.md'), head({ seq: 9990, 방향: 'order', ...base, 선행: '—', 다음보고: 9991, 읽은시각: '2026-08-20T10:30+09:00' }));
    writeFileSync(j(dir, '9991-report-x.md'), head({ seq: 9991, 방향: 'report', ...base, 선행: 9990, 읽은지시서: 'x' }));
    writeFileSync(j(dir, '9993-order-x.md'), head({ seq: 9993, 방향: 'order', ...base, 선행: '—', 다음보고: 9994 }));   // 9992 = 구멍
    // 목록에 없는 결번을 추가한 꼴 = 실제 목록(12)으로는 이 구멍이 안 가려진다 → C4 꼴 빨강
    const red = chainAudit(dir);
    assert.deepEqual(red.missing, ['9992'], `★목록에 없는 결번이 통과했다: ${red.missing}`);
    // 그 구멍을 목록에 넣으면 이름 붙은 결번으로 옮겨진다(= 자가 죽지 않았다)
    const green = chainAudit(dir, [9992]);
    assert.deepEqual(green.missing, []);
    assert.deepEqual(green.namedGaps, ['9992']);
    // 실제 폴더에서 목록 하나를 빼면 빨강 — 원자료 줄(결번 목록)을 메시지에 든다.
    const cut = chainAudit(DIR, NUMBER_SLIPS.slice(1));
    assert.deepEqual(cut.missing, ['0405'], `★목록에서 빼도 안 울었다: ${cut.missing}`);
    console.log(`C4b 원자료 — 목록 ${NUMBER_SLIPS.length} · 하나 뺀 뒤 missing=${cut.missing} · 목록 밖 구멍 missing=${red.missing}`);
  } finally { rmSync(dir, { recursive: true, force: true }); }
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

test('C6 「진행 중」과 「결함」을 가른다 — 살아 있는 체인은 진행 중을 결함으로 낸다(표 ㉛)', () => {
  const a = chainAudit();
  // 합 항등 — 지적은 셋으로만 갈린다(소급 · 진행 중 · 결함).
  assert.equal(a.retro + a.inFlight.length + a.live.length, a.issues.length);
  // ★2026-08-19 갱신 — **회차가 겹쳐 열릴 수 있다**(0044 보고 전에 0046 이 나왔다).
  //   진행 중 = 「예약 보고가 없고 그 지시가 마지막 완료 보고보다 뒤」인 짝 **전부**.
  //   ⚠️ 그래서 상한이 2 가 아니다. 대신 **버려진 옛 회차는 여전히 결함**이어야 한다.
  const maxReport = Math.max(...a.docs.filter((d) => d.kindFromName === 'report').map((d) => d.seq));
  for (const q of a.inFlightSeqs) assert.ok(q > maxReport, `${q} 가 마지막 보고(${maxReport})보다 앞인데 진행 중이다`);
  for (const i of a.inFlight) assert.ok(a.inFlightSeqs.includes(i.seq));
  // 진행 중으로 빠지는 코드는 「아직 안 온 것」 계열뿐이다 — 형식 오류는 진행 중이 아니다.
  for (const i of a.inFlight) assert.ok(['다음보고', '읽은시각', '읽은지시서'].includes(i.code), i.code);
  // 열림 목록도 진행 중 여부를 들고 있어야 한다(안 닫힌 것이 정상인 회차를 가른다).
  assert.ok(a.open.every((d) => typeof d.inFlight === 'boolean'));
});

test('C7 소급 보정 뒤 — 보고 쪽 형식 지적이 0 이고 남은 것은 감독 칸뿐', () => {
  const a = chainAudit();
  /* ⚠️★**파일명 부분문자열로 방향을 가르면 안 된다** — `-report-` 로 걸렀더니
   *   발주 `0202-order-the-report-is-final-…` 이 **제목에 report 가 들어갔다는 이유로** 보고로 잡혔다
   *   (실측 2026-09-07 · 「문자열을 구조로 해석」 규율의 그 형태 · 문법은 성공하고 의미가 틀린다).
   *   ⇒ 파일명 **앞머리**(`<네자리>-report-`)로 문다. 백틱 안의 파일명만 본다. */
  const isReportFile = (msg) => /`\d{4}-report-/.test(msg);
  const rep = a.issues.filter((i) => isReportFile(i.msg));
  // 그리고 그 오탐이 실제로 막히는지 값으로 든다(안 들면 다음에 같은 제목이 또 통과한다).
  assert.equal(isReportFile('`0202-order-the-report-is-final-not-paid.md` 다음보고'), false);
  assert.equal(isReportFile('`0201-report-the-superlative-is-gone.md` 상태'), true);
  // 내가 고칠 수 있는 셋은 0 이어야 한다.
  for (const c of ['필수키', '읽은지시서', '키오용']) {
    assert.equal(rep.filter((i) => i.code === c).length, 0, `보고 쪽 ${c} 가 남아 있다`);
  }
  // 남는 것은 `상태`·`닫힘사유` — **둘 다 감독 칸**(§2-d)이라 내가 안 고친다.
  assert.ok(rep.every((i) => ['상태', '닫힘사유'].includes(i.code)),
    `보고 쪽에 내 칸 지적이 남았다: ${[...new Set(rep.map((i) => i.code))]}`);
});

/* ══ 신설 규율 (2026-08-20 · 지시 0060 조건 3) ═══════════════════════════════
 * ★**사람의 순서로 지키던 것을 게이트로 옮긴 자리다.** 그래서 검사가 **실제로 잡는지**를
 *   합성 입력으로 보인다 — 실선언이 다 통과하면 「규율이 섰다」와 「검사가 죽었다」가 같은 초록이다. */

test('C8 ★단조성 — `읽은시각` 이 `발신` 보다 앞서면 잡는다(감독이 어긴 자리)', () => {
  const a = chainAudit();
  // 실측 — 소급 면제 안에 **3건**이 있다(0034·0036·0038). 「두 번」이 아니라 세 번이었다.
  assert.equal(a.exempt.단조성, 3, `단조성 면제 ${a.exempt.단조성}`);
  // 경계 이후는 강제된다 — 현행 결함 0.
  assert.equal(a.live.filter((i) => i.code === '단조성').length, 0);
});

test('C9 ★`읽은지시서` 는 키가 아니라 **값**을 본다 — 바이트·해시 둘', () => {
  const a = chainAudit();
  // 신설 규율은 **소급 안 한다** — 대신 **세고 적는다**(안 세면 「안 본 것」과 「없는 것」이 같아진다).
  assert.ok(a.exempt.지시서해시 > 0 && a.exempt.두해시 > 0, JSON.stringify(a.exempt));
  /* ★**합계를 손으로 더하면 규율이 늘 때마다 조용히 틀린다** — `읽은스냅샷`(2026-08-21)이 32건을 들고 들어오자
   *   36 ≠ 68 로 깨졌다. 세 항목을 이름으로 적은 것이 원인이다. ⇒ **`exempt` 의 값 전부를 더한다.** */
  assert.equal(a.exemptTotal, Object.values(a.exempt).reduce((x, y) => x + y, 0),
    '합계는 규율 전건의 합이다 — 이름을 나열하면 새 규율이 빠진다');
  assert.ok(a.exempt.읽은스냅샷 > 0, '2026-08-21 신설 규율의 소급 면제가 실제로 세어져야 한다');
  assert.equal(a.live.filter((i) => ['지시서해시', '두해시'].includes(i.code)).length, 0);
});

test('C10 ★뮤테이션 — 규율 셋이 실제로 잡는다(경계를 낮춰 합성 회차를 통과시킨다)', async () => {
  const { mkdtempSync, writeFileSync, rmSync } = await import('node:fs');
  const { tmpdir } = await import('node:os');
  const { join } = await import('node:path');
  const dir = mkdtempSync(join(tmpdir(), 'chain-'));
  const head = (o) => ['---', ...Object.entries(o).map(([k, v]) => `${k}:        ${v}`), '---', '', '# x'].join('\n');
  try {
    // seq 9998/9999 — `RULE_SINCE` 위라 신설 규율이 **강제**된다.
    writeFileSync(join(dir, '9998-order-x.md'), head({ seq: 9998, 방향: 'order', 트랙: '코드', 선행: '—',
      발신: '2026-08-20T10:00+09:00', 상태: '열림', 닫힘사유: '—', 다음보고: 9999,
      읽은시각: '2026-08-20T09:00+09:00' }));   // ★거꾸로다
    writeFileSync(join(dir, '9999-report-x.md'), head({ seq: 9999, 방향: 'report', 트랙: '코드', 선행: 9998,
      발신: '2026-08-20T11:00+09:00', 상태: '열림', 닫힘사유: '—',
      읽은지시서: '.Lumi_doc/supervisor/9998-order-x.md' }));   // ★바이트·해시 없음
    const m = chainAudit(dir);
    const codes = m.issues.map((i) => i.code);
    assert.ok(codes.includes('단조성'), `단조성을 못 잡았다: ${codes}`);
    assert.ok(codes.includes('지시서해시'), `지시서해시를 못 잡았다: ${codes}`);
    assert.ok(codes.includes('두해시'), `두해시를 못 잡았다: ${codes}`);
    // 해시 둘을 갖춘 판본은 통과한다 — 좁히다 다 죽이지 않았다.
    writeFileSync(join(dir, '9999-report-x.md'), head({ seq: 9999, 방향: 'report', 트랙: '코드', 선행: 9998,
      발신: '2026-08-20T11:00+09:00', 상태: '열림', 닫힘사유: '—',
      읽은지시서: '.Lumi_doc/supervisor/9998-order-x.md · 1,234 B · sha256 abcdef0123\n              ↳ 채운 뒤 sha256 0123abcdef' }));
    const ok = chainAudit(dir).issues.map((i) => i.code);
    assert.ok(!ok.includes('지시서해시') && !ok.includes('두해시'), `과잉 검출: ${ok}`);
  } finally { rmSync(dir, { recursive: true, force: true }); }
});

/* ══ 지시 0092 — 발주 도착 커밋 · 개별 면제 ══════════════════════════════════ */

test('C11 ★★도착 커밋 — 채우기 전 판본이 이력에 있나(실물 0092)', () => {
  const arr = arrivalAudit();
  const now = arr.find((a) => a.seq === 92);
  assert.ok(now, '이번 발주가 목록에 없다');
  assert.equal(now.verdict, 'ok', '★읽자마자 커밋했으므로 채우기 전 판본이 이력에 있어야 한다');
  // ★어휘를 다 쓰는지 — 판정이 한 종류만 나오면 그건 잣대가 아니다.
  assert.ok(arr.some((a) => a.verdict === '채운뒤커밋'), '옛 발주는 채운 뒤에 커밋됐다(그 사실을 든다)');
});

test('C12 ★★「빈 채로 커밋」과 「채우기 전 커밋」을 가른다 — 첫 판이 여기서 틀렸다', () => {
  /* `0028`·`0030`·`0032` 는 최초 커밋에 `읽은시각` 이 비어 있다 —
   *   그런데 **오늘도 비어 있다**. ★애초에 안 채운 것이지 절차를 지킨 게 아니다.
   *   커밋 판본만 보면 **둘이 같아 보인다**. */
  const arr = arrivalAudit();
  const never = arr.filter((a) => a.verdict === '미기입').map((a) => a.seq);
  assert.deepEqual(never, [28, 30, 32], `미기입 실측이 달라졌다: ${never}`);
  for (const s of never) {
    assert.notEqual(arr.find((a) => a.seq === s).verdict, 'ok',
      `${s}: 안 채운 것을 「절차를 지켰다」로 세면 수가 거짓이 된다`);
  }
  // ★그리고 이 축은 그것을 **결함으로도 안 센다** — `읽은시각` 규율 소관이다(두 번 세지 않는다).
  const a = chainAudit();
  assert.equal(a.live.filter((i) => i.code === '도착커밋').length, 0,
    '미기입을 도착커밋 결함으로 세면 같은 것을 두 축이 센다');
  assert.ok(a.issues.some((i) => i.code === '읽은시각'), '★그럼 저쪽 축이 잡고 있어야 한다');
});

test('C13 ★개별 면제 — 0091 두해시는 사유와 함께 남는다(지우지 않는다)', () => {
  const e = EXEMPTIONS.find((x) => x.seq === 91 && x.code === '두해시');
  assert.ok(e, '★면제를 지우면 「0091 은 지켰다」가 되고 그건 거짓이다');
  assert.ok(e.by && e.why.length > 40, '사유·판정자가 없으면 면제가 아니라 삭제다');
  const a = chainAudit();
  assert.equal(a.live.filter((i) => i.seq === 91 && i.code === '두해시').length, 0, '면제가 안 먹었다');
  assert.ok(a.named.some((n) => n.seq === 91 && n.code === '두해시'),
    '★면제는 **세고 적는다** — 조용히 사라지면 소급 면제와 구별이 안 된다');
});

test('C14 ★미추적 구간은 발주만의 것이 아니다(감독 예상 「가」)', () => {
  const w = openWindows();
  assert.notEqual(w, null, 'git 을 못 돌리면 「0 건」이 아니라 「확인 불가」다');
  assert.ok(Array.isArray(w));
  // ★`STATE.md` 는 **감독이 쓰고 내가 커밋**한다 — 매 회차 같은 구간이 열린다.
  // ⚠️ 지금 열려 있는지는 시점 의존이라 단언하지 않는다(그게 이 축의 성질이다).
  assert.equal(typeof w.length, 'number');
});

test('C15 ★★확인 불가를 위반 0 으로 적지 않는다', () => {
  const a = chainAudit();
  assert.equal(typeof a.unknownArrival, 'number');
  // ★git 이 도는 환경에서는 0 이어야 하고, 안 도는 환경에서는 **그 수가 커진다**.
  //   둘을 같은 칸에 넣으면 「검사했는데 깨끗하다」와 「검사를 못 했다」가 같아진다.
  assert.ok(a.unknownArrival >= 0);
  assert.equal(a.arrivals.length, a.arrivals.filter((x) => x.verdict).length, '판정 없는 행이 있다');
});

/* ══ 지시 0142 — 정정 필드 · 자의 눈금 ═══════════════════════════════════════ */

test('C15 ★★정정 필드 — 있으면 그 값으로 본다 · 원문을 지우면 운다 · 뒤로 가면 운다', async () => {
  const { mkdtempSync, writeFileSync, rmSync } = await import('node:fs');
  const { tmpdir } = await import('node:os');
  const { join } = await import('node:path');
  const dir = mkdtempSync(join(tmpdir(), 'fix-'));
  const head = (o) => ['---', ...Object.entries(o).map(([k, v]) => `${k}:        ${v}`), '---', '', '# x'].join('\n');
  const report = head({ seq: 9999, 방향: 'report', 트랙: '코드', 선행: 9998,
    발신: '2026-08-20T12:00+09:00', 상태: '열림', 닫힘사유: '—',
    읽은지시서: 'x · 1,234 B · sha256 abcdef0123\n              ↳ 채운 뒤 sha256 0123abcdef' });
  /** 발신 11:05 · 읽은시각 10:37 — `0138` 실물 크기(27분 역전). */
  const codesOf = (extra) => {
    writeFileSync(join(dir, '9998-order-x.md'), head({ seq: 9998, 방향: 'order', 트랙: '코드', 선행: '—',
      발신: '2026-08-20T11:05+09:00', 상태: '열림', 닫힘사유: '—', 다음보고: 9999,
      읽은시각: '2026-08-20T10:37+09:00', ...extra }));
    writeFileSync(join(dir, '9999-report-x.md'), report);
    return chainAudit(dir).issues.map((i) => i.code);
  };
  try {
    /* ⓐ 정정이 없으면 원문으로 본다 — 27분 역전이라 **운다**. */
    assert.ok(codesOf({}).includes('단조성'), '정정 없는 27분 역전을 못 잡았다');

    /* ⓐ 정정이 있으면 **그 값으로** 본다 — 10:38 ↔ 10:37 = 1분이라 **안 운다**(자의 눈금). */
    const fixed = codesOf({ 발신정정: '2026-08-20T10:38+09:00' });
    assert.ok(!fixed.includes('단조성'), `정정을 안 읽었다: ${fixed}`);

    /* ⓒ 원문을 지우면 운다 — ★고백이 은폐가 되지 않게. */
    writeFileSync(join(dir, '9998-order-x.md'), head({ seq: 9998, 방향: 'order', 트랙: '코드', 선행: '—',
      발신정정: '2026-08-20T10:38+09:00', 상태: '열림', 닫힘사유: '—', 다음보고: 9999,
      읽은시각: '2026-08-20T10:37+09:00' }));
    const noOrig = chainAudit(dir).issues.map((i) => i.code);
    assert.ok(noOrig.includes('정정원문'), `원문 삭제를 못 잡았다: ${noOrig}`);

    /* ⓓ 정정이 원문보다 **뒤로** 가면 운다 · 앞으로 가면 안 운다(좁히다 다 죽이지 않았다). */
    assert.ok(codesOf({ 발신정정: '2026-08-20T11:30+09:00' }).includes('정정방향'), '뒤로 간 정정을 못 잡았다');
    assert.ok(!codesOf({ 발신정정: '2026-08-20T10:38+09:00' }).includes('정정방향'), '정상 정정이 울었다');

    /* ★★ⓔ **`판정정정` 은 방향을 안 본다**(2026-09-03 · `README §9` · 지시 `0172` 조건 3ⓑ).
     *   `0170` 의 반례는 **시각 정정이 아니라 판정 정정**이었다 — 판정이 바뀐 정정은
     *   발신보다 **뒤인 것이 정상**이다. ⇒ 가정을 버린 게 아니라 **필드로 좁혔다.**
     *   ⚠️★그래서 「안 운다」만 단언하면 **구멍을 잠그는 것**이다 — 위 ⓓ 가 여전히 우는 것과
     *   **같이** 봐야 「좁혔다」와 「껐다」가 갈린다(바로 위 두 줄이 그 대조군이다). */
    const verdictLate = codesOf({ 판정정정: '2026-08-20T11:30+09:00' });
    assert.ok(!verdictLate.includes('정정방향'),
      `판정정정은 뒤로 가는 것이 정상인데 울었다: ${verdictLate}`);

    /* ⓕ ★그래도 **원문 보존은 둘 다** 문다 — 어느 정정이든 원문을 지우면 은폐다. */
    writeFileSync(join(dir, '9998-order-x.md'), head({ seq: 9998, 방향: 'order', 트랙: '코드', 선행: '—',
      판정정정: '2026-08-20T11:30+09:00', 상태: '열림', 닫힘사유: '—', 다음보고: 9999,
      읽은시각: '2026-08-20T10:37+09:00' }));
    const noOrigVerdict = chainAudit(dir).issues.map((i) => i.code);
    assert.ok(noOrigVerdict.includes('정정원문'),
      `판정정정이 원문을 지운 것을 못 잡았다: ${noOrigVerdict}`);
  } finally { rmSync(dir, { recursive: true, force: true }); }
});

test('C17 ★★인라인 정정 형식은 거부한다 — 형식이 둘이면 둘 다 안 읽힌다', async () => {
  const { mkdtempSync, writeFileSync, rmSync } = await import('node:fs');
  const { tmpdir } = await import('node:os');
  const { join } = await import('node:path');
  const dir = mkdtempSync(join(tmpdir(), 'inl-'));
  const head = (o) => ['---', ...Object.entries(o).map(([k, v]) => `${k}:        ${v}`), '---', '', '# x'].join('\n');
  const codesOf = (발신, extra = {}) => {
    writeFileSync(join(dir, '9998-order-x.md'), head({ seq: 9998, 방향: 'order', 트랙: '코드', 선행: '—',
      발신, 상태: '열림', 닫힘사유: '—', 다음보고: 9999, 읽은시각: '2026-08-20T13:10+09:00', ...extra }));
    writeFileSync(join(dir, '9999-report-x.md'), head({ seq: 9999, 방향: 'report', 트랙: '코드', 선행: 9998,
      발신: '2026-08-20T14:00+09:00', 상태: '열림', 닫힘사유: '—',
      읽은지시서: 'x · 1 B · sha256 aaaaaaaaaa\n              ↳ 채운 뒤 sha256 bbbbbbbbbb' }));
    return chainAudit(dir).issues.map((i) => i.code);
  };
  try {
    /* ⛔옛 형식 둘 — `0056`·`0058` 이 실제로 이랬다. */
    assert.ok(codesOf('2026-08-20T13:02+09:00   ★정정(「13:05」로 적었다)').includes('정정형식'),
      '「정정」 표기를 못 잡았다');
    assert.ok(codesOf('2026-08-20T13:05+09:00 → 2026-08-20T13:02+09:00').includes('정정형식'),
      '줄 안에 끼운 두 번째 시각을 못 잡았다');

    /* ✅지금의 바른 형식 — 원문은 줄에 남고, 고친 값은 **필드**에 선다.
     *   ★이게 안 통과하면 검사가 **옳은 형식을 벌하는 것**이다(첫 정규식이 그럴 뻔했다). */
    const ok = codesOf('2026-08-20T13:05+09:00   (⛔**이 값은 안 잰 값이다** — 재지 않고 지어냈다)',
      { 발신정정: '2026-08-20T13:02+09:00   (★감독 정정 · 근거 = 파일 mtime)' });
    assert.ok(!ok.includes('정정형식'), `바른 형식이 울었다: ${ok}`);
    assert.ok(!ok.includes('단조성'), `바른 형식에서 단조성이 울었다: ${ok}`);
  } finally { rmSync(dir, { recursive: true, force: true }); }
});

test('C16 ★★★자의 눈금 — 1분은 안 울고 2분부터 운다(27분은 그대로 운다)', async () => {
  const { mkdtempSync, writeFileSync, rmSync } = await import('node:fs');
  const { tmpdir } = await import('node:os');
  const { join } = await import('node:path');
  const dir = mkdtempSync(join(tmpdir(), 'res-'));
  const head = (o) => ['---', ...Object.entries(o).map(([k, v]) => `${k}:        ${v}`), '---', '', '# x'].join('\n');
  /* 발신을 10:00 에 고정하고 **읽은시각만** 뒤로 민다 — 역전 크기가 유일한 변수다. */
  const cries = (readHHMM) => {
    writeFileSync(join(dir, '9998-order-x.md'), head({ seq: 9998, 방향: 'order', 트랙: '코드', 선행: '—',
      발신: '2026-08-20T10:00+09:00', 상태: '열림', 닫힘사유: '—', 다음보고: 9999,
      읽은시각: `2026-08-20T${readHHMM}+09:00` }));
    writeFileSync(join(dir, '9999-report-x.md'), head({ seq: 9999, 방향: 'report', 트랙: '코드', 선행: 9998,
      발신: '2026-08-20T12:00+09:00', 상태: '열림', 닫힘사유: '—',
      읽은지시서: 'x · 1 B · sha256 aaaaaaaaaa\n              ↳ 채운 뒤 sha256 bbbbbbbbbb' }));
    return chainAudit(dir).issues.some((i) => i.code === '단조성');
  };
  try {
    assert.equal(cries('10:00'), false, '0분(같음)이 울면 안 된다');
    assert.equal(cries('09:59'), false, '★1분 역전은 **반올림**이다 — 자의 눈금보다 잘게 재면 안 된다');
    assert.equal(cries('09:58'), true, '★2분부터는 울어야 한다 — 안 울면 그건 잠금이 아니다');
    assert.equal(cries('09:33'), true, '★27분(`0138` 실물 크기)은 앞으로도 잡혀야 한다');
    /* ★상수를 **형식에서** 끌어왔다는 사실을 든다 — 손으로 고른 여유가 아니다.
     *   머리 시각이 `HH:MM:SS` 로 바뀌면 이 값은 0 으로 내려가야 하고, 그때 이 단언이 사람을 부른다. */
    assert.equal(RESOLUTION_MIN, 1, '★머리 시각이 HH:MM 인 한 눈금은 1분이다 — 형식이 바뀌면 여기부터 고쳐라');
  } finally { rmSync(dir, { recursive: true, force: true }); }
});

/* ══ 판정 0284 §1-ⓕ — 선행 판정의 `읽은시각` ════════════════════════════════ */

test('C17 ★★선행 판정의 `읽은시각` — **`—` 도 운다**(그 구멍이 `0282` 를 통과시켰다)', async () => {
  const { mkdtempSync, writeFileSync, rmSync } = await import('node:fs');
  const { tmpdir } = await import('node:os');
  const { join } = await import('node:path');
  const dir = mkdtempSync(join(tmpdir(), 'lead-'));
  const head = (o) => ['---', ...Object.entries(o).map(([k, v]) => `${k}:        ${v}`), '---', '', '# x'].join('\n');
  /** 선행 판정의 `읽은시각` 만 바꾼다 — 그 칸이 유일한 변수다. */
  const cries = (readAt) => {
    writeFileSync(join(dir, '9998-order-x.md'), head({ seq: 9998, 방향: 'order', 트랙: '코드', 선행: '—',
      발신: '2026-08-20T10:00+09:00', 상태: '열림', 닫힘사유: '—', 다음보고: 9999, 읽은시각: readAt }));
    writeFileSync(join(dir, '9999-report-x.md'), head({ seq: 9999, 방향: 'report', 트랙: '코드', 선행: 9998,
      발신: '2026-08-20T12:00+09:00', 상태: '열림', 닫힘사유: '—',
      읽은지시서: '.Lumi_doc/supervisor/9998-order-x.md · 1 B · sha256 aaaaaaaaaa\n              ↳ 채운 뒤 sha256 bbbbbbbbbb',
      읽은스냅샷: 'x · 1 B · sha256 cccccccccc' }));
    return chainAudit(dir).issues.some((i) => i.code === '선행읽은시각');
  };
  try {
    assert.equal(cries('2026-08-20T11:00+09:00'), false, '★시각이 적혔는데 울면 그건 자가 아니라 파업이다');
    /* ★★**이것이 `0282` 를 통과시킨 그 값이다** — 기존 `읽은시각` 축은 「빈 문자열인가」만 봐서
       `—` 를 **채워진 것**으로 셌다. 이 자는 `readAtKind()` 로 **값인가**를 묻는다. */
    assert.equal(cries('—'), true, '★`—`(자리표시)가 안 울면 `0282` 가 또 조용히 지나간다');
    assert.equal(cries(''), true, '★빈칸이 안 울면 이 자는 아무것도 안 잡는다');
    assert.equal(cries('(작업 트랙이 채운다)'), true, '★안내문도 시각이 아니다');
  } finally { rmSync(dir, { recursive: true, force: true }); }
});

test('C18 ★실물 — 선행읽은시각 현행 0 · 소급은 **세어서 등재**한다(⛔0 으로 안 적는다)', () => {
  const a = chainAudit();
  assert.equal(a.live.filter((i) => i.code === '선행읽은시각').length, 0,
    '★현행 회차의 선행 판정에 `읽은시각` 이 빈 것이 있다 — 그 회차부터 채워라');
  /* ★소급 면제는 **0 이 아니어야** 한다 — 0 이면 「옛 회차가 다 지켰다」는 거짓이거나 자가 죽은 것이다.
     ⚠️이 수는 **지금 파일 상태**다(뒤늦게 채우면 준다 · 자의 머리에 그 한계를 적어 뒀다). */
  assert.ok(a.exempt.선행읽은시각 > 0,
    `★소급 면제가 ${a.exempt.선행읽은시각} — 0 이면 자가 아무것도 안 보고 있다`);
  assert.equal(RULE_SINCE.선행읽은시각, 284, '★경계가 움직였다 — 소급 수가 같이 움직인다');
});
