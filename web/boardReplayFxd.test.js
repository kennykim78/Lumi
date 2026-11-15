/**
 * FX-D(0431 행 2 · 감독 판정 §3 ⓒ ⓓ ⓗ · qa-C RP-i · 통 A 토큰 추출) — Replay 14e/14i 켜기 전 고침 잠금.
 *
 * 관측 범위(적는다): 대역 DOM + CSS · 소스 파일 텍스트를 읽는 정적 시험이다 — 실브라우저 렌더 · computedStyle · 다크 전환 · 줄바꿈은 안 본다(RB 행이 따로 본다).
 * R19 · R20 · R23 은 FX-D 착수 때(HEAD d5c2779) 코드가 이미 규칙을 지키고 있었다 — 시험이 **빨강으로 시작하지 않았다**(= 첫 발견 · 감독 지시 문장이 앞선 상태를 본 것).
 *   그래서 그 셋은 뮤턴트(규칙을 부순 사본)가 빨개지는 것으로만 잠금을 증명한다. R21 · R22 는 먼저 빨강이었다.
 * ★대역 DOM 시험이다 — 초록을 안전으로 읽지 마라.
 */
import test from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import { fileURLToPath } from 'node:url';
import { dirname, join, normalize } from 'node:path';
import { installFakeDom, byClass, makeT } from './boardQueueHarness.js';

const ROOT = normalize(join(dirname(fileURLToPath(import.meta.url)), '..'));
const read = (p) => readFileSync(join(ROOT, p), 'utf8');
const KO = JSON.parse(read('i18n/ko.json'));
const t = makeT(KO);

installFakeDom();
const P = await import('./savedPeople.js');
const R = await import('./boardReplay.js');

const NAMES = ['Quentin', 'Rosalind', 'Tobias', 'Ursula', 'Vivian'];
const YESTERDAY = '2026-11-13';
const snapOf = (over = {}) => ({
  roomId: 'r1', date: YESTERDAY, memberNicknames: NAMES.slice(), topPairs: [], closeFriends: false,
  openedAt: new Date(`${YESTERDAY}T22:07:00`).getTime(), agg: { traitKey: 'wood', n: 4 }, ...over,
});
const ELEMENTS = ['wood', 'fire', 'earth', 'metal', 'water'];
/** 22d 「이 멤버 저장」 앰버(통 A 추출 값) — 리터럴 hex 를 소스에 두지 않으려 조립한다(값은 아래 컴프 원문 정규식이 따로 대조한다). */
const AMBER = ['#', 'C9843F'].join('');
const strip = (s) =>s.replace(/\/\*[\s\S]*?\*\//g, '');

function installStorage() {
  const m = new Map();
  globalThis.localStorage = {
    get length() { return m.size; },
    key: (i) => [...m.keys()][i] ?? null,
    getItem: (k) => (m.has(k) ? m.get(k) : null),
    setItem: (k, v) => { m.set(k, String(v)); },
    removeItem: (k) => { m.delete(k); },
  };
}

test('R19 ★ⓒ 22d 타일 최대 2장 — 나무 판만 「모임 성향」 + 「이번 모임 구성」 2장 · 나머지 원소 넷은 1장(「모임 성향」 뿐) · 집계 없음 0장', () => {
  for (const traitKey of ELEMENTS) {
    const card = R.createReplayCard(t, snapOf({ agg: { traitKey, n: 3 } }), {});
    const tiles = byClass(card, 'board-replay__tile');
    const labels = tiles.map((x) => byClass(x, 'board-replay__tile-label')[0]._text);
    if (traitKey === 'wood') assert.deepEqual(labels, ['모임 성향', '이번 모임 구성'], '나무 판 타일');
    else assert.deepEqual(labels, ['모임 성향'], `${traitKey} 판에 타일 ${tiles.length} 장(1 장이어야 한다)`);
    assert.ok(tiles.length <= 2, '타일이 2 장을 넘었다');
  }
  assert.equal(byClass(R.createReplayCard(t, snapOf({ agg: undefined }), {}), 'board-replay__tile').length, 0);
});

/* ★R20 은 0432 RB-9 로 **개정**됐다(옛 규칙 「Event 제목이 행 제목으로 가는 경로 0」 = 0431 ⓓ① → 22i 각주 「행 제목 = 그날의 대표 문장(22b 집계 카드 · 22f Event 제목)」 이 이긴다).
   새 규칙(14d 섰으면 Event 제목)의 잠금은 web/boardFixedSurface.test.js RB9 — 여기서는 14d 가 안 선 판(나무 아님)만 옛 규칙 그대로 본다. */
test('R20 ★ⓓ① 22i 행 제목(14d 안 선 판) = 집계 제목 또는 「{n}명 모임」 — 나무 판은 RB9 가 본다(0432 개정)', () => {
  const rows = [
    ...ELEMENTS.filter((e) => e !== 'wood').map((traitKey) => snapOf({ roomId: `e-${traitKey}`, agg: { traitKey, n: 3 } })),
    snapOf({ roomId: 'none', agg: undefined, memberNicknames: ['A', 'B', 'C'] }),
    snapOf({ roomId: 'bad', agg: { traitKey: 'wood', n: 99 }, memberNicknames: ['A', 'B', 'C', 'D'] }),
  ];
  const view = R.createReplayList(t, rows, { dateLabel: (d) => d });
  const titles = byClass(view, 'board-replay-row__title').map((x) => x._text);
  assert.equal(titles.length, rows.length);
  for (const [i, title] of titles.entries()) {
    assert.ok(!/오늘은/.test(title), `행 ${i} 제목이 직시 문장이다: ${title}`);
    assert.notEqual(title, t('board.event.title'));
    assert.notEqual(title, t('board.event.caption', { n: 3 }));
  }
  assert.equal(titles[titles.length - 2], '3명 모임');
  assert.equal(titles[titles.length - 1], '4명 모임');
  const src = read('web/boardReplay.js');
  const listFn = src.slice(src.indexOf('export function createReplayList'), src.indexOf('export function createHistoryEntry'));
  assert.deepEqual(listFn.match(/board\.event\.[\w.]+/g), ['board.event.title'], '목록 함수가 읽는 board.event.* 키는 14d 제목 하나뿐이다(0432 RB-9)');
  assert.match(listFn, /t\('history\.memberCountTitle', \{ count: n \}\)/, '「{n}명 모임」 폴백 키가 아니다');
  assert.equal(KO.history.memberCountTitle, '{count}명 모임');
});

test('R21 ★ⓗ 22i 빈 상태 안내 · 행 메타 글자색 = --action-help-fg(CT-1 이 22i faint 보다 우선 · 새 색 0) · 캡션색 칸의 정본은 반입본(칸 단위 갈음 · 도구에게 물어 단언 · F2 예외 0)', async () => {
  const css = strip(read('public/assets/base.css'));
  const colorOf = (sel) => {
    const m = new RegExp(`(?:^|\\})\\s*${sel.replace(/[.]/g, '\\.')}\\s*\\{([^}]*)\\}`, 'm').exec(css);
    assert.ok(m, `${sel} 규칙이 없다`);
    return (/(?<![\w-])color\s*:\s*([^;]+);/.exec(m[1]) || [])[1]?.trim();
  };
  assert.equal(colorOf('.board-replay-row__meta'), 'var(--action-help-fg)');
  assert.equal(colorOf('.board-replay-empty__hint'), 'var(--action-help-fg)');
  assert.equal(colorOf('.board-replay-list__head'), 'var(--color-text-soft)', '대조군 — 다른 22i 글자는 안 건드렸다');
  /* ★2026-11-15(0433 §3-2 단계 3 · F2R) — 정본 개정 판이 **도착했다**: 갈음된 반입본 7e 가 CT-1 `caption.color` 칸의 정본이다(판 caption 색 = 코드 `--action-help-fg` = rgb(110, 106, 99)).
     ★2026-11-16(0434 §3-1~§3-2 · F2R2) — 갈음은 **칸 단위**라 「캡션색」 은 칸 목록(`caption.color`)에 든 칸이다 · F2 의 예외 목록은 **없다**(옛 28 = 반입본이 안 그린 칸 → 비교 대상 밖).
     이 시험이 지키려던 뜻의 새 꼴: 「캡션색 칸의 정본은 **반입본**이다」 — 도구에게 **물어서**(`canonCellSource`) 단언한다(소스 글자를 읽지 않는다 · 칸 목록에서 빠지면 여기서도 운다). */
  const { canonCellSource } = await import('../tools/_comp-incoming.mjs');
  const cap = canonCellSource('7e', 'live-Lumi-v2.dc.html', 'caption.color');
  assert.equal(cap.source, 'incoming', `캡션색 칸의 정본이 반입본이 아니다(${cap.file}) — 갈음 선언의 칸 목록에서 caption.color 가 빠졌다(감독)`);
  assert.equal(canonCellSource('7e', 'live-Lumi-v2.dc.html', 'caption.line').source, 'live', '캡션의 다른 칸(줄 구조 15f)은 목록 밖 = 라이브 7e 가 정본이다');
  /* ⚠️F2 가 그 칸을 실제로 **직접 비교**하는지(예외 목록 0)는 `web/v2CoupleFacePicker.test.js` F2 · F2z 가 렌더로 문다 — 여기는 정본 소스 판별만 본다(같은 수를 두 파일이 베끼면 한쪽이 낡는다). */
});

test('R22 ★통 A 토큰 추출 — 22d 「이 멤버 저장」 앰버 리터럴 → --replay-save-bg(컴프 원문과 같은 값 · :root 에만 · 다크 재선언 0) · 소비 = base.css(tokens.css 밖) · 교차 역할 참조 0 · design.md 등재', () => {
  const tok = strip(read('public/assets/tokens.css'));
  const decls = [...tok.matchAll(/(?<![\w-])--replay-save-bg\s*:\s*([^;]+);/g)].map((m) => m[1].trim());
  assert.deepEqual(decls, [AMBER],'정의는 :root 한 곳 · 다크 재선언 0 이어야 한다');
  const c = read('_comp-import/incoming/RC32-V-board-fixes.dc.html');
  const d = c.slice(c.indexOf('id="22d"'), c.indexOf('id="22e"'));
  const m = /<button style="flex:1;background:(#[0-9A-Fa-f]{6});border:none;color:#fff;font-size:15px;font-weight:600;padding:15px;border-radius:999px;cursor:pointer;">이 멤버 저장<\/button>/.exec(d);
  assert.ok(m, '컴프 22d 「이 멤버 저장」 버튼 리터럴을 못 찾았다');
  assert.equal(decls[0].toLowerCase(), m[1].toLowerCase(), '토큰 값이 컴프와 다르다');
  const base = strip(read('public/assets/base.css'));
  const rule = [...base.matchAll(/([^{}]+)\{([^{}]*)\}/g)].find((m) => m[1].trim() === '.board-replay__save');   // 단독 규칙(묶음 규칙 `.later, .save {` 가 아니라)
  const save = rule && [null, rule[2]];
  assert.ok(save && /background:\s*var\(--replay-save-bg\)/.test(save[1]), '.board-replay__save 가 새 토큰을 안 쓴다');
  assert.equal(/--home-hero-cta-bg/.test(save[1]), false, '교차 역할 참조가 남았다');
  assert.match(read('.Lumi_doc/design.md'), new RegExp('`--replay-save-bg`[^\\n]*`' + AMBER + '`'),'design.md 에 등재가 없다');
  // 출처 줄 원자료(`_workspace/0431/fxd/sources.txt`)는 git 이 무시하는 폴더라 시험이 읽지 않는다 — 출처는 design.md 표(판 · 줄)가 들고 위 컴프 정규식이 값을 다시 뽑는다.
});

test('R23 ★qa-C RP-i — savePerson 의 opts.local 은 `=== true` 엄격 비교: true 만 서버 동기를 건너뛴다 · 참 같은 값(문자열 · 1 · 객체)은 동기를 부른다 · 소스 한 줄', () => {
  installStorage();
  const realFetch = globalThis.fetch;
  try {
    for (const [local, want] of [[true, 0], ['true', 1], [1, 1], [{}, 1], ['yes', 1], [false, 1], [undefined, 1], [null, 1]]) {
      const calls = [];
      globalThis.fetch = (...a) => { calls.push(a); return Promise.resolve({ ok: true }); };
      P.clearPeople();
      P.savePerson({ nickname: `L-${String(local)}`, birth: '' }, local === undefined ? {} : { local });
      assert.equal(calls.length, want, `local=${JSON.stringify(local)} → 서버 요청 ${calls.length} (기대 ${want})`);
    }
  } finally { globalThis.fetch = realFetch; delete globalThis.localStorage; P.clearPeople(); }
  const sp = strip(read('web/savedPeople.js')).replace(/\/\/.*$/gm, '');
  assert.equal((sp.match(/opts\.local\s*===\s*true/g) || []).length, 1);
  assert.equal(/opts\.local\s*(?:\)|&&|\|\|)/.test(sp), false, 'opts.local 을 truthy 로 읽는 줄이 있다');
});
