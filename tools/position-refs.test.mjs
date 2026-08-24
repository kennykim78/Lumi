/**
 * **위치 지목 잠금**(2026-08-24 · 지시 `0082` 조건 3).
 *
 * ★★**위치로 지목한 것은 전부 사본이다 — 내용이 안 변해도 주변이 변하면 틀린다.**
 *   `0081` 이 그 실물을 냈다(`:784` → `795`). 여기서는 **그 형태가 남아 있는지**를 전수로 든다.
 */
import { test } from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync, writeFileSync, mkdtempSync } from 'node:fs';
import { tmpdir } from 'node:os';
import { fileURLToPath } from 'node:url';
import { dirname, join, normalize } from 'node:path';
import { census, isMachine, POS_RE, CONVERTED, KEPT, SYNTHETIC, scopeAdmission } from './position-refs.mjs';
import { RC2B_EVIDENCE, lineOfAnchor } from './request-probe.mjs';

const ROOT = normalize(join(dirname(fileURLToPath(import.meta.url)), '..'));
const DOC = join(ROOT, '.Lumi_doc', 'design-requests.md');

test('P1 ★원래 결함 — `file:line` 을 문자열로 든 자리를 잡는다', () => {
  assert.equal(isMachine("  { at: 'tools/qa-gate.mjs:784', why: '…' },"), true);
  assert.equal(isMachine("  const seen = new Set(rows.map((r) => `${r.file}:${r.line}`));"), true);
  // 주석은 사람이 읽는 자리다 — 기계 지목이 아니다.
  assert.equal(isMachine(" *   `web/app.js:2440` 이 그 경로다"), false);
  assert.equal(isMachine("// 선례: tools/reason-reach.mjs:51"), false);
});

test('P2 ★추출기가 경로:숫자 꼴을 문자열 안에서만 문다', () => {
  const hits = [...`const a = 'web/app.js:2440';`.matchAll(new RegExp(POS_RE.source, 'g'))];
  assert.equal(hits.length, 1);
  assert.equal(hits[0][1], 'web/app.js');
  assert.equal(hits[0][2], '2440');
  // 따옴표 밖의 시각 표기 등을 물면 목록이 부푼다.
  assert.equal([...`const t = 12:30;`.matchAll(new RegExp(POS_RE.source, 'g'))].length, 0);
});

test('P3 ★★기계 지목이 0 이다 — 남은 것은 전부 산문이다', () => {
  const { rows, files } = census();
  assert.ok(files > 200, `훑은 파일 ${files} — 범위가 줄었다`);
  assert.ok(rows.length > 20, `위치 지목 ${rows.length} — 추출기가 죽으면 여기서 터진다`);
  // ★합성 입력(이 파일이 판정기에 먹이는 예시)은 **세어서 뺀다** — 면제는 숨기지 않는다.
  const synth = new Set(SYNTHETIC.map((s) => s.file));
  const machine = rows.filter((r) => r.kind === 'machine' && !synth.has(r.file));
  assert.deepEqual(machine.map((r) => `${r.file}:${r.line}`), [],
    '기계가 그 값으로 찾는 위치 지목이 생겼다 — 내용 지목으로 바꾸거나 사유를 등재해라');
  // 합성 입력이 **실제로 있는지**도 본다 — 0 이면 `P1`·`P2` 가 죽은 것이다.
  assert.ok(rows.some((r) => synth.has(r.file)), '합성 입력이 사라졌다 — 판정기 뮤테이션이 죽었는지 봐라');
  for (const s of SYNTHETIC) assert.ok(s.why && s.why.length > 15, `${s.file}: 사유가 없다`);
});

test('P4 ★내용 지목이 실제로 값을 낸다 — 저장하지 않고 구한다', () => {
  for (const k of ['요청측', '통보측']) {
    const e = RC2B_EVIDENCE[k];
    assert.ok(e.anchor, `${k}: 앵커가 없다`);
    assert.equal(/:\d+/.test(e.where), false, `${k}: \`where\` 에 아직 줄 번호가 박혀 있다`);
    const at = lineOfAnchor(e.anchor);
    assert.ok(Number.isInteger(at) && at > 0, `${k}: 앵커를 문서에서 못 찾았다 — 인용의 근거가 없어졌다`);
  }
});

test('P5 ★★뮤테이션 — 위쪽에 줄을 더해도 안 빗나간다(조건 3ⓓ)', () => {
  /* `0081` 의 실사고를 그대로 재현한다: **문서 위쪽에 줄을 하나 넣는다.**
   *   저장된 줄 번호는 빗나가고, 앵커는 안 빗나가야 한다. */
  const src = readFileSync(DOC, 'utf8');
  const before = lineOfAnchor(RC2B_EVIDENCE.요청측.anchor);
  const tmp = join(mkdtempSync(join(tmpdir(), 'posref-')), 'design-requests.md');
  writeFileSync(tmp, `<!-- 새 줄 -->\n${src}`);
  const after = lineOfAnchor(RC2B_EVIDENCE.요청측.anchor, tmp);
  assert.equal(after, before + 1, '앵커는 밀린 만큼 따라가야 한다 — 그게 내용 지목이다');
  // ★대조군 — **저장했다면** 어긋났을 것이다. 그 사실을 수로 든다.
  assert.notEqual(after, before, '줄이 밀렸는데 안 움직이면 이 뮤테이션은 아무것도 안 지킨다');
});

test('P6 ★모르면 지어내지 않는다 — 앵커가 없으면 `null`', () => {
  assert.equal(lineOfAnchor('이 문자열은 문서에 없다 zz9'), null);
  assert.equal(lineOfAnchor(''), null);
  assert.equal(lineOfAnchor('x', join(ROOT, 'no-such-file.md')), null);
});

test('P8 ★★선언한 범위가 실제로 파일을 들인다(조건 3ⓔ)', () => {
  /* ★`silent read` 는 「`web/`·`engine/` 미관측」이라 **정직하게** 적어 뒀는데
   *   필터가 `.mjs` 뿐이라 **범위에 넣어도 0 파일**이었다 — 「안 본다」가 아니라 **「넣어도 못 본다」**.
   *   ⇒ 범위를 선언하면 **몇 개를 들이는지** 같이 잰다. 0 이면 그 범위 선언은 거짓이다. */
  const adm = scopeAdmission();
  assert.ok(adm.length >= 3, '범위가 줄었다');
  for (const a of adm) {
    assert.ok(a.files > 0, `범위 \`${a.dir}\` 가 **0 파일**을 들인다 — 선언이 낙관적이다`);
  }
  // 실측(2026-08-24) — 자릿수가 통째로 바뀌면 필터나 트리가 바뀐 것이다.
  const total = adm.reduce((s, a) => s + a.files, 0);
  assert.ok(total > 200, `합계 ${total} — 범위가 통째로 좁아졌는지 봐라`);
});

test('P9 ★★면제는 세되 얼어붙이지 않는다(지시 0084 조건 2ⓑⓒ)', () => {
  /* ★산문 지목은 **주석을 쓸 때마다 는다.** 절대수를 잠그면 **설명을 쓰는 것이 게이트를 깬다** —
   *   그건 신호가 아니라 소음이고 다음 사람이 주석을 안 쓰게 만든다.
   *   ★**세는 것과 잠그는 것은 다르다** — 「면제는 세고 적는다」는 **세라**는 뜻이지 얼리라는 뜻이 아니다.
   *   ⇒ 잠그는 것은 **「기계 지목 0」** 하나이고, 산문은 **수를 낼 수 있는지**만 본다. */
  const { rows } = census();
  const prose = rows.filter((r) => r.kind === 'prose');
  assert.ok(prose.length > 30, `산문 지목 ${prose.length} — 세는 경로가 죽으면 여기서 터진다`);
  const kept = KEPT.find((k) => k.what.includes('산문'));
  assert.ok(kept && kept.counted, '산문 면제에 「어떻게 세는지」가 안 적혀 있다');
  assert.match(kept.why, /조용히 틀리지 않는다/, '면제 사유가 「왜 안전한가」를 말해야 한다');
  // 파일별로 셀 수 있어야 한다 — 「67건」만으로는 어디에 몰렸는지 못 읽는다.
  const byFile = new Set(prose.map((r) => r.file));
  assert.ok(byFile.size > 5, `산문 지목이 ${byFile.size}개 파일에만 있다 — 집계가 죽었는지 봐라`);
});

test('P7 ★안 바꾼 것은 사유를 갖는다(조건 3ⓒ)', () => {
  assert.ok(CONVERTED.length >= 1);
  for (const c of CONVERTED) {
    assert.ok(c.at && c.was && c.now && c.why.length > 20, `등재가 비었다: ${JSON.stringify(c)}`);
  }
  assert.ok(KEPT.length >= 2);
  for (const k of KEPT) assert.ok(k.what && k.why.length > 30, `${k.what}: 사유가 없다`);
});
