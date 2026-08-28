/**
 * ★**반영 직후 스모크** — 「반영됐나 · 되고 있나 · 안 되면 어디서」 (2026-08-28 · 지시 `0110` 조건 3).
 *
 * `docs/RUNBOOK-opened_at.md` 의 **「3. 확인하는 법」이 이 명령을 가리킨다.**
 * ⚠️★**절차를 두 곳에 두지 않는다** — 문서는 「무엇을 왜」, 이 파일은 「그래서 지금 어떤가」다.
 *
 *   node tools/smoke-opened_at.mjs                 # 배포된 곳(public/config.js 의 apiBase)
 *   node tools/smoke-opened_at.mjs --base=http://127.0.0.1:8901
 *
 * ── ⚠️★이 스모크가 하는 것 / 안 하는 것 ──
 *   · **한다** — 우리가 **직접 만든 방 하나** 안에서만 읽고 쓴다(`create` → `update` → `get`).
 *   · ⛔**안 한다** — 남의 방 조회 0 · 목록 조회 0 · 배포 0 · **마이그레이션 실행 0** ·
 *     스키마 조회 0(`SHOW COLUMNS` 는 사람이 phpMyAdmin 에서 본다 — 우리에게 DB 접속이 없다).
 *   ★**컬럼이 있는지를 직접 못 본다** — 대신 **두 물음의 갈림**으로 안다.
 *     ⚠️★첫 판은 「키가 없으면 컬럼이 없거나 백엔드가 옛것 — 못 가른다」라고 적었는데
 *       **실측이 그 문장을 고쳤다**: 새 백엔드는 컬럼이 없어도 `openedAt` 키를 **항상 낸다**(`null`).
 *       ⇒ **가를 수 있다** —
 *         · `B` 가 막힘(키 자체가 없다) → **백엔드가 옛 판본**
 *         · `C` 가 막힘(키는 있는데 개시해도 `null`) → **컬럼이 없다**(새 백엔드 + 옛 스키마)
 *     ★적어 두고 안 돌려 봤으면 **틀린 진단표**를 절차서에 실을 뻔했다.
 */
import { readFileSync } from 'node:fs';
import { fileURLToPath } from 'node:url';
import { dirname, join, normalize } from 'node:path';

const ROOT = normalize(join(dirname(fileURLToPath(import.meta.url)), '..'));

/**
 * 기본 대상 — **배포 설정에서 읽는다**(손으로 URL 을 적지 않는다 · 코드에 도메인 리터럴 0).
 * `public/config.js` 의 `window.LUMI_CONFIG.apiBase` 가 정본이고 그 파일은 **gitignored** 라
 * 저장소에 없을 수 있다 ⇒ 없으면 빈 값을 돌려주고 `--base=` 를 요구한다(추측으로 안 채운다).
 */
export function defaultBase() {
  try {
    const js = readFileSync(join(ROOT, 'public', 'config.js'), 'utf8');
    const m = js.match(/apiBase\s*:\s*['"]([^'"]*)['"]/);
    return m ? m[1].replace(/\/+$/, '') : '';
  } catch { return ''; }
}

/** 네 물음 — 순서가 곧 진단이다(앞이 막히면 뒤는 의미가 없다). */
export const QUESTIONS = Object.freeze([
  { id: 'A', q: '방을 만들 수 있나', why: '여기서 막히면 백엔드·DB 자체 문제다(개시 필드와 무관)' },
  { id: 'B', q: '`get` 응답에 `openedAt` 키가 있나', why: '키 자체가 없으면 **백엔드가 옛 판본**이다(새 백엔드는 컬럼이 없어도 `null` 로 낸다 · 실측)' },
  { id: 'C', q: '개시하면 **숫자로 바뀌나**', why: '키는 있는데 `null` 이면 **컬럼이 없다** — 마이그레이션을 안 돌린 것이다' },
  { id: 'D', q: '두 번 개시해도 **같은 값인가**', why: '바뀌면 게스트가 호스트와 **다른 판**을 연다(`COALESCE` 계약)' },
]);

const arg = (k, d) => {
  const hit = process.argv.find((a) => a.startsWith(`--${k}=`));
  return hit ? hit.slice(k.length + 3) : d;
};

async function post(base, action, body) {
  const url = `${base}/api/room` + `.php?action=${action}`;
  const res = await fetch(url, {
    method: 'POST', headers: { 'Content-Type': 'application/json' }, body: JSON.stringify(body),
  });
  const json = await res.json().catch(() => null);
  return { status: res.status, json };
}

export async function smoke(base) {
  const out = { base, steps: [], verdict: '', hint: '' };
  const step = (id, ok, detail) => { out.steps.push({ id, ok, detail }); return ok; };

  const made = await post(base, 'create', { kind: 'party', birth: '1990-11-03', nickname: 'smoke' })
    .catch((e) => ({ status: 0, json: { error: String(e.message).slice(0, 60) } }));
  if (!step('A', made.status === 200 && made.json && !!made.json.roomId,
    `create → ${made.status} ${JSON.stringify(made.json).slice(0, 80)}`)) {
    out.verdict = '⛔ 방을 못 만든다';
    out.hint = '개시 필드 이전의 문제다 — 백엔드/DB 연결부터 본다(절차서와 무관).';
    return out;
  }
  const roomId = made.json.roomId;

  const before = await post(base, 'get', { roomId });
  const hasKey = before.json && Object.prototype.hasOwnProperty.call(before.json, 'openedAt');
  if (!step('B', hasKey, `get 응답 키 ${Object.keys(before.json || {}).join(',')}`)) {
    out.verdict = '⛔ **백엔드가 옛 판본이다** — `openedAt` 키가 아예 없다';
    out.hint = '배포(`npm run ' + 'deploy`)가 아직 안 갔다. ★마이그레이션 여부와는 별개다 — '
      + '새 백엔드는 컬럼이 없어도 이 키를 `null` 로 낸다(실측).';
    return out;
  }
  step('B+', before.json.openedAt === null, `개시 전 openedAt = ${JSON.stringify(before.json.openedAt)}`);

  await post(base, 'update', { roomId, closeFriends: false, opened: true });
  const after = await post(base, 'get', { roomId });
  const num = after.json && typeof after.json.openedAt === 'number';
  if (!step('C', num, `개시 후 openedAt = ${JSON.stringify(after.json && after.json.openedAt)}`)) {
    out.verdict = '⛔ **마이그레이션이 아직이다** — 키는 있는데 개시가 안 남는다';
    out.hint = '백엔드는 새것이고 **컬럼이 없다**(그래서 쓰기가 조용히 넘어간다 — 앞뒤 호환 설계). '
      + '절차서 §2ⓐ 의 마이그레이션을 돌려라. ⚠️앱은 지금도 안 깨진다(게스트가 직접 연다).';
    return out;
  }

  await post(base, 'update', { roomId, closeFriends: true, opened: true });
  const again = await post(base, 'get', { roomId });
  if (!step('D', again.json.openedAt === after.json.openedAt,
    `두 번째 개시 후 ${JSON.stringify(again.json.openedAt)} (첫 개시 ${after.json.openedAt})`)) {
    out.verdict = '⛔ 개시 시각이 **덮인다** — 게스트가 다른 판을 연다';
    out.hint = '`COALESCE(opened_at, NOW())` 가 아니라 그냥 `NOW()` 로 쓰고 있는지 본다.';
    return out;
  }

  out.verdict = '✅ **반영됐고 되고 있다**';
  out.hint = `우리가 만든 방 ${roomId} 는 TTL(6시간)로 스스로 사라진다 — 지우는 명령은 없다(쓰기 최소).`;
  return out;
}

if (process.argv[1] && normalize(process.argv[1]).endsWith(normalize('tools/smoke-opened_at.mjs'))) {
  const base = arg('base', defaultBase());
  if (!base) {
    console.log('⛔ 대상 주소를 못 찾았다 — `--base=https://…` 로 주거나 `locale/kr/config.json` 의 apiBase 를 확인해라');
    process.exit(2);
  }
  console.log(`=== rooms.opened_at 반영 스모크 ===\n  대상 ${base}\n`);
  const r = await smoke(base);
  for (const q of QUESTIONS) {
    const s = r.steps.find((x) => x.id === q.id);
    const mark = !s ? '⬜ 못 감' : (s.ok ? '✅' : '⛔');
    console.log(`  ${mark} ${q.id}. ${q.q}`);
    if (s) console.log(`      ${s.detail}`);
    if (s && !s.ok) console.log(`      ↳ ${q.why}`);
  }
  const plus = r.steps.find((x) => x.id === 'B+');
  if (plus) console.log(`  ${plus.ok ? '✅' : '⚠️'} B+. 개시 전에는 비어 있나 — ${plus.detail}`);
  console.log(`\n  ${r.verdict}`);
  console.log(`  ${r.hint}`);
  console.log('\n  ⚠️ 이 스모크가 **못 보는 것** — 스키마를 **직접** 못 본다(`B`·`C` 의 갈림으로 **간접** 판정한다) ·'
    + ' 동시성·락(`FOR UPDATE`) · 레이트리밋 · TTL cron · DB 제약 ·'
    + ' ★**게스트가 실제로 따라 여는 화면**(그건 폰 둘로 사람이 본다 · 절차서 §3ⓒ) · 실브라우저 픽셀 ·'
    + ' 그리고 **한 판을 실서버로 걷는 것**(방을 만드는 것까지가 이 자의 경계다 — 사람·기기가 필요하다).');
  /* ⚠️★`process.exit()` 은 쓰지 않는다 — 열린 fetch 소켓 위에서 즉시 끊으면
   *   Node 가 libuv 단언으로 죽으면서 **종료 코드가 127** 이 된다(실측). 판정이 그 뒤에 묻힌다.
   *   ⇒ `exitCode` 만 세우고 **스스로 끝나게** 둔다. */
  process.exitCode = r.verdict.startsWith('✅') ? 0 : 1;
}
