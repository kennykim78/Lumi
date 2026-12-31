import {beforeViFill} from '../tools/measure/0488-vi-fill-copy.mjs';
import { afterCoupleCopy, beforeCoupleCopy } from '../tools/measure/0451-couple-copy-expectations.mjs';
/**
 * v2 두 사람 방 클라이언트(플래그 v2CoupleDoor 꺼짐) — 판정 `0364 §3 DR` = `0362 §12-7` + `§13-2 규칙 ⑧` + `0364 §15-8 덧 ⑤~⑩`
 *   장 = 09장 §2-f(R1~R6) · 판 = RC26-P r1 수락본(etag 1792411049853332 · 19a~19h).
 *
 * 노드(DOM 0 · 목 백엔드 0):
 *   N1 덧 ⑤ · R4 — 파티 create/join 몸에 hour · cal · day 0 · pair 몸 키 ⊆ ROOM_BODY_KEYS.
 *   N2 cal 글자 ⇄ 메타 왕복 — 서버 꼴(목 MOCK_CAL_RE)과 같은 글자 · 959 표본 + 확정 둘.
 *   N3 ★R2 왕복 — 호스트 로컬 「나」(v2PersonOf) ≡ 서버 몸 → 서버 사람 → personOfMember 의 judgeToday 트레이스(바이트) ·
 *      대조: 몸에서 cal 을 빼면 윤달 몰라요 판이 운다 · hour 를 빼면 시 있는 판이 운다(관측 창이 비지 않았음).
 *   N4 R1 거울 — 방이 세운 두 입력으로 J(x,y,D) ↔ J(y,x,D) natal · directional · current 거울 같음(flowStep 은 단언 0).
 *   N5 덧 ③ · ⑨ — pair 에 세 키가 없으면 cantOpen · 파티는 판정 밖(notPair) · 사람 칸 hour/cal 키 없음 = cantOpen.
 *   N6 덧 ⑥ — 같은 초 픽스처(게스트가 members[0])에서 나 · 상대가 id 로 맞다 · 호스트 = hostId.
 *   N7 덧 ⑦ — 공유층 입력 = 서버 get 값(게스트 기기 폼 시 9 · 서버 시 7 → 두 기기 다 7).
 *   N8 열 수 없는 cal(꼴 밖 · 표 밖) → roomInputs null(19g ③) · 포인터 TTL · 최근 하나.
 *   N9 i18n 20 키 ko · vi(vi = [VI-TODO]) · 키 집합 = 장 §2-f 목록 15 + 0364 DR3 진입 손잡이 둘(openHint · openCta) + 12-M 카드 같이 열기 셋(revealWait · revealBoth · revealSolo — 판 RC34-X).
 *   N10 ★0364 §16 DR2 ② 방 상대 보기 입력 = 서버 사람(partnerOfMember) 그대로 — 윤달 몰라요 후보까지 싣어 걸음 ① 상대 카드와 같은 {signal0} 키 ·
 *      대조 = 앞 판 꼴(생일 · 시)이 운다 · 이름 · 돌아갈 주소는 판단 입력 밖 · 돌아갈 자리(방 주소 · 해시 꼴 밖 = 궁합 면).
 * 브라우저(playwright · 목 백엔드 실제 — 없으면 건너뜀 · 시계 = 실제(목이 방의 날을 서버 시계로 잰다)):
 *   B1 ★호스트 19a → 게스트 19b → 19c · 호스트 해금(토스트 · 포커스 · 맨 위) · 토스트 떠 있는 동안 「걸음 시작」 탭이 버튼에 닿는다 ·
 *      storageNote 글자 0 · ttlNotice 1 · R4 몸 키 · R6 리포트/공유 호출 0 · R5 액션 키 날 = 방의 날 · 두 기기 공유층(이해 밴드 · 카드 둘) 같음 ·
 *      PNG 19a · 19c(430).
 *   B2 ★19h 자정 넘은 방 — 게스트 기기 시계 = 다음 날: 「나의 오늘」 0 · 「그날의」 2 · 날짜 칩 1 · 공유층(이해 밴드) = 호스트(R3) · PNG 19h(430).
 *   B3 ★규칙 ⑧ — 360 · 7 자 이름(가나다라마바사) 머리 줄 높이 = 자리 표시 이름 · 「궁합」 한 줄 · 이름은 끝까지 보임(긴 이름 시안 2026-12-29).
 *   B4 19g — 사라짐(get 404) · 가득 참(join 409) · 열 수 없음(꼴 밖 cal · 옛 서버 키 없음) 각각 글자 · 손잡이 1 · 망 끊김 = 배너(「사라졌어요」 0).
 *   B5 플래그 꺼짐 = #/v2/room notFound(#/v2/nope 와 같은 화면) · 문 행 0(포인터가 있어도) · 켜짐 + 포인터 = 행 1(맨 위) ·
 *      ★DR2 ④ 7 시간 전 포인터 = 행 0 · 키 삭제.
 *   B1 · B2 덧(DR2): B1 「상대의 오늘 보기 ›」 호스트 1 · 게스트 0 · B2 G4 배지(이해 걸음 배지 줄) 자정 넘은 기기 = 「그날의 나」 · 같은 날 기기 = 「나의 오늘」.
 *   B7 ★DR2 ② 호스트 방 「상대의 오늘 보기 ›」 → 상대 보기(머리 = 방 칩 이름 · 한 줄 = 방 걸음 ① 상대 카드) · 저장소 쓰기 0(탐침 포함) · 새 키 0 ·
 *      머리 뒤로 · 「궁합 걸음으로」 둘 다 방 주소(+ 0366 RB: 돌아오면 걸음 ① — B9).
 *   B9 ★0366 RB 방 걸음 ① → 상대 보기 → 뒤로 = 걸음 ① · 같은 면 칩(친구 · 연인 · 고르지 않는 길) · 면은 주소 · 저장 · 서버에 안 간다 · 손님 링크 0 ·
 *      머리 뒤로 = 관계 고르기 · 다시 읽기 · 홈 거쳐 오면 관계 고르기(누수 0).
 *   DR2 ①(코드로 들어온 게스트 = 19b)은 이 자에 없다 — DR2b(resolve · 0364 §18-3)가 web/v2RoomCodeJoin.test.js 에서 든다.
 *
 * ⚠️★이 자가 못 보는 것: 실서버(api/room.php · DB2 가 고치는 중 — 목만) · 360 은 B3 만(19a · 19b 360 첫 화면 수 0) · 다크 · vi 게스트 화면(PNG 만 ·
 *   단언 0) · 960 전수(N2 · N3 은 표본 36) · 실기기 둘(두 브라우저 컨텍스트) · 토스트 덮음의 전역 정책(16e) · reduced-motion 실 매체 질의.
 */
import test from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync, mkdirSync } from 'node:fs';
import { createServer } from 'node:http';
import { readFile } from 'node:fs/promises';
import { fileURLToPath } from 'node:url';
import { dirname, join, normalize, extname } from 'node:path';
import { judgePair, judgeToday } from '../engine/judge.js';
import { lunarToSolar, lunarMonthInfo } from '../engine/lunar.js';
import { LUNAR_TABLE } from '../locale/kr/lunarTable.js';
import { v2PersonOf } from './lunarCalendar.js';
import { createBody, joinBody } from './roomClient.js';
import * as R from './screens/v2-room.js';
import { shareInvite } from './screens/v2-room-view.js';
import { t } from './i18nClient.js';
import { OLD_VN_FLAGS } from '../tools/measure/0601-vn-screens.mjs';

const ROOT = normalize(join(dirname(fileURLToPath(import.meta.url)), '..'));
const KO = JSON.parse(readFileSync(join(ROOT, 'i18n/ko.json'), 'utf8'));
const VI = beforeViFill('i18n/vi.json', JSON.parse(readFileSync(join(ROOT, 'i18n/vi.json'), 'utf8')));
const OUT = join(ROOT, '_workspace/0364/DR');
const J = (x) => JSON.stringify(x);
const D = '2026-10-23';

/* 0360 L3 sweep 과 같은 집합 — 윤달이 있는 해의 그 달 · 두 후보 날(959) · 표본 36(고르게 · 결정론). */
const pad = (n) => String(n).padStart(2, '0');
const TWO = [];
for (let y = LUNAR_TABLE.firstYear; y < LUNAR_TABLE.firstYear + LUNAR_TABLE.years.length; y += 1) {
  const info = lunarMonthInfo(LUNAR_TABLE, y);
  if (info.status !== 'ok' || info.leapMonth === null) continue;
  for (let d = 1; d <= 30; d += 1) {
    const r = lunarToSolar(LUNAR_TABLE, { y, m: info.leapMonth, d, leap: null });
    if (r.status === 'ok' && r.dates.length === 2) TWO.push({ lunar: `${y}-${pad(info.leapMonth)}-${pad(d)}`, dates: r.dates });
  }
}
const SAMPLE = Array.from({ length: 36 }, (_, i) => TWO[Math.round((i * (TWO.length - 1)) / 35)]);

/** 사람 집합 — 양력(시 있음/없음) · 음력 확정(아니요 · 예) · 윤달 몰라요 표본(시 있음/없음). 로컬 꼴 = {birth, hour, meta}. */
function people() {
  const out = [
    { birth: '1990-05-17', hour: 10, meta: null },
    { birth: '1985-12-24', hour: null, meta: null },
    { birth: '2000-01-01', hour: 0, meta: null },
  ];
  SAMPLE.forEach((s, i) => {
    out.push({ birth: s.dates[0], hour: i % 2 ? 14 : null, meta: { v: 1, cal: 'lunar', lunar: s.lunar, leap: null, solar: s.dates[0] } });
  });
  /* 음력 확정 둘 — 같은 표본의 평달(아니요) · 윤달(예). */
  const s0 = SAMPLE[5];
  out.push({ birth: s0.dates[0], hour: 9, meta: { v: 1, cal: 'lunar', lunar: s0.lunar, leap: false, solar: s0.dates[0] } });
  out.push({ birth: s0.dates[1], hour: null, meta: { v: 1, cal: 'lunar', lunar: s0.lunar, leap: true, solar: s0.dates[1] } });
  return out;
}
const localPerson = (p) => v2PersonOf({ birth: p.birth, hour: p.hour === null ? undefined : p.hour, cal: p.meta });
/** 서버가 저장하고 되돌려 주는 사람(같은 키 · 같은 값 — 목 · room.php 둘 다 몸 값을 그대로 싣는다). */
const serverMember = (p, id, nickname = null) => ({ id, nickname, birth: p.birth, ...R.pairBodyOf({ hour: p.hour, meta: p.meta }) });
const judgeInput = (person, when) => {
  const input = { ...person, when };
  delete input.cal;
  return input;
};

test('N1 덧 ⑤ · R4 — 파티 몸에 hour · cal · day 0 · pair 몸 키 ⊆ ROOM_BODY_KEYS', () => {
  const party = createBody({ country: 'KR', locale: 'ko', birth: '1990-05-17', kind: 'party', hour: 7, cal: 'lunar:1995-08-15:unknown', day: D });
  for (const k of ['hour', 'cal', 'day']) assert.ok(!(k in party), `★파티 create 몸에 ${k} 가 실렸다`);
  const joinParty = joinBody({ roomId: 'r', birth: '1990-05-17', hour: 7, cal: 'lunar:1995-08-15:unknown' });
  for (const k of ['hour', 'cal', 'day']) assert.ok(!(k in joinParty), `★파티 join 몸에 ${k} 가 실렸다`);
  assert.equal(J(Object.keys(joinParty)), J(['code', 'roomId', 'birth', 'nickname']), '★파티 join 몸이 앞 판 키 넷과 다르다');
  const pair = createBody({ country: 'KR', locale: 'ko', birth: '1990-05-17', nickname: '', kind: 'pair', hour: 7, cal: null, day: D });
  assert.equal(pair.day, D);
  assert.equal(pair.hour, 7);
  assert.ok('cal' in pair && pair.cal === null, '★pair create 몸에 cal 키가 없다(양력 = null)');
  const joinPair = joinBody({ roomId: 'r', birth: '1990-05-17', pair: true, hour: null, cal: 'lunar:1995-08-15:unknown' });
  for (const body of [pair, joinPair]) {
    for (const k of Object.keys(body)) assert.ok(R.ROOM_BODY_KEYS.includes(k), `★몸 키 ${k} 가 R4 목록 밖`);
  }
  assert.equal(joinPair.cal, 'lunar:1995-08-15:unknown');
});

test('N2 cal 글자 ⇄ 메타 왕복 — 서버 꼴과 같은 글자', async () => {
  const { MOCK_CAL_RE } = await import('../tools/mock-api.mjs');
  let n = 0;
  for (const p of people()) {
    const cal = R.calOfMeta(p.meta);
    if (!p.meta) { assert.equal(cal, null); continue; }
    assert.ok(MOCK_CAL_RE.test(cal), `★서버 꼴 밖: ${cal}`);
    const back = R.metaOfCal(cal, p.birth);
    assert.equal(J([back.cal, back.lunar, back.leap, back.solar]), J([p.meta.cal, p.meta.lunar, p.meta.leap, p.meta.solar]));
    n += 1;
  }
  assert.equal(n, SAMPLE.length + 2, `★음력 사람 ${n} — 표본이 비었다`);
  assert.throws(() => R.metaOfCal('lunar:1995-08-15:maybe', '1995-09-09'), TypeError);
  assert.throws(() => R.calOfMeta({ cal: 'lunar', lunar: '1995-08-15', leap: 'x' }), TypeError);
});

test('N3 ★R2 왕복 — 로컬 「나」 ≡ 서버에서 다시 세운 사람(judgeToday 바이트) · 대조 둘이 운다', (tc) => {
  let same = 0;
  let calRings = 0;
  let hourRings = 0;
  for (const p of people()) {
    const local = localPerson(p);
    const member = serverMember(p, 'm1');
    const back = R.personOfMember(member);
    assert.equal(J(judgeToday(judgeInput(back, D), {})), J(judgeToday(judgeInput(local, D), {})), `★왕복이 다르다 ${p.birth} ${J(p.meta)}`);
    same += 1;
    /* 대조 — 몸에서 cal 을 뺀 사본(평달 채움)이면 윤달 몰라요 판에서 달라야 한다. */
    if (p.meta && p.meta.leap === null) {
      const noCal = R.personOfMember({ ...member, cal: null });
      if (J(judgeToday(judgeInput(noCal, D), {})) !== J(judgeToday(judgeInput(local, D), {}))) calRings += 1;
    }
    if (Number.isInteger(p.hour)) {
      const noHour = R.personOfMember({ ...member, hour: null });
      if (J(judgeToday(judgeInput(noHour, D), {})) !== J(judgeToday(judgeInput(local, D), {}))) hourRings += 1;
    }
  }
  assert.equal(same, people().length);
  assert.ok(calRings > 0, `★cal 을 뺀 사본이 한 판도 안 운다(${calRings}) — 이 잠금은 평달 채움을 못 본다`);
  assert.ok(hourRings > 0, `★hour 를 뺀 사본이 한 판도 안 운다(${hourRings})`);
  tc.diagnostic(`N3 R2 왕복 같음 ${same}/${people().length} · 대조 cal 뺌 운 판 ${calRings} · hour 뺌 운 판 ${hourRings}`);
});

test('N4 R1 거울 — 방이 세운 두 입력(서버 값)으로 J(x,y) ↔ J(y,x) natal · directional · current', () => {
  const ps = people();
  let n = 0;
  for (let i = 0; i < ps.length; i += 1) {
    const a = ps[i];
    const b = ps[(i * 7 + 3) % ps.length];
    if (a === b) continue;
    const room = { kind: 'pair', day: D, hostId: 'h', members: [serverMember(b, 'g'), serverMember(a, 'h')] };
    const host = R.roomInputs(room, 'h');
    const guest = R.roomInputs(room, 'g');
    const strip = (x) => { const o = { ...x }; delete o.cal; return o; };
    const x = judgePair(strip(host.me), host.them, D, null, {}).relation;
    const y = judgePair(strip(guest.me), guest.them, D, null, {}).relation;
    assert.equal(J(x.natal.aToB), J(y.natal.bToA), `natal 거울 ${i}`);
    assert.equal(J(x.natal.bToA), J(y.natal.aToB));
    assert.equal(J(x.directional.aToB), J(y.directional.bToA), `directional 거울 ${i}`);
    assert.equal(J(x.directional.bToA), J(y.directional.aToB));
    assert.equal(J(x.current.a), J(y.current.b), `current 거울 ${i}`);
    assert.equal(J(x.current.b), J(y.current.a));
    n += 1;
  }
  assert.ok(n >= 30, `★거울 쌍 ${n}`);
});

test('N5 덧 ③ · ⑨ — 키 부재 판정은 pair 에만 · 사람 칸 키 없음 = cantOpen', () => {
  const m = (o) => ({ id: 'h', nickname: null, birth: '1990-05-17', hour: null, cal: null, ...o });
  assert.equal(R.roomShapeOf({ kind: 'pair', day: D, hostId: 'h', members: [m()] }), 'ok');
  assert.equal(R.roomShapeOf({ kind: 'pair', hostId: 'h', members: [{ id: 'h', birth: '1990-05-17' }] }), 'cantOpen', '★옛 서버(세 키 없음)');
  assert.equal(R.roomShapeOf({ kind: 'pair', day: null, hostId: 'h', members: [m()] }), 'cantOpen', '★방의 날 없음');
  assert.equal(R.roomShapeOf({ kind: 'pair', day: D, hostId: 'h', members: [{ id: 'h', birth: '1990-05-17', cal: null }] }), 'cantOpen', '★hour 키 없음');
  assert.equal(R.roomShapeOf({ kind: 'party', hostId: 'h', members: [{ id: 'h', birth: '1990-05-17' }] }), 'notPair', '★파티를 판정했다(덧 ⑨)');
  assert.equal(R.isV2Room({ kind: 'pair', day: null }), false, '★v1 소프트잠금 방(day null)이 v2 로 읽혔다');
  assert.equal(R.isV2Room({ kind: 'pair' }), false);
  assert.equal(R.isV2Room({ kind: 'pair', day: D }), true);
});

test('N6 덧 ⑥ — 같은 초 픽스처(게스트가 members[0]) · id 로만 가린다', () => {
  const host = { id: 'h1', nickname: null, birth: '1990-05-17', hour: 10, cal: null };
  const guest = { id: 'g1', nickname: '가나', birth: '1994-03-02', hour: null, cal: null };
  const room = { kind: 'pair', day: D, hostId: 'h1', members: [guest, host] };    // 서버 순서 = 게스트 먼저(같은 초 · id 사전순)
  const onHost = R.peopleOfRoom(room, room.hostId);
  const onGuest = R.peopleOfRoom(room, 'g1');
  assert.equal(onHost.me.id, 'h1');
  assert.equal(onHost.them.id, 'g1');
  assert.equal(onGuest.me.id, 'g1');
  assert.equal(onGuest.them.id, 'h1');
  const hi = R.roomInputs(room, 'h1');
  assert.equal(hi.me.birth, '1990-05-17', '★호스트 기기의 나가 호스트가 아니다');
  assert.equal(hi.themMember.nickname, '가나', '★호스트 기기의 이름 칩이 게스트가 아니다');
  const gi = R.roomInputs(room, 'g1');
  assert.equal(gi.me.birth, '1994-03-02');
  /* 소스 — members[0] · 배열 위치 · createdAt 에 기대는 줄 0. */
  const src = readFileSync(join(ROOT, 'web/screens/v2-room.js'), 'utf8') + readFileSync(join(ROOT, 'web/screens/v2-room-view.js'), 'utf8');
  const code = src.replace(/\/\*[\s\S]*?\*\//g, '').replace(/(^|[^:])\/\/.*$/gm, '$1');
  assert.ok(!/members\s*\[\s*\d/.test(code), '★members[숫자] 로 사람을 가렸다');
  assert.ok(!/createdAt/.test(code), '★createdAt 에 기댔다');
});

test('N7 덧 ⑦ — 공유층 입력 = 서버 get 값(게스트 폼 시 9 · 서버 시 7 → 두 기기 다 7)', () => {
  const room = { kind: 'pair', day: D, hostId: 'h', members: [
    { id: 'h', nickname: null, birth: '1990-05-17', hour: 10, cal: null },
    { id: 'g', nickname: null, birth: '1994-03-02', hour: 7, cal: null },   // 서버 = 첫 값(재합류에서 9 를 넣어도 쓰기 0 · 0364 §15-2 MED-2)
  ] };
  assert.equal(R.roomInputs(room, 'h').them.hour, 7, '★호스트 기기의 상대 시가 서버 값이 아니다');
  assert.equal(R.roomInputs(room, 'g').me.hour, 7, '★게스트 기기의 나 시가 서버 값이 아니다');
  /* 소스 — 게스트 착지는 폼 값이 아니라 get 응답만 받는다(mountGuestRoom 의 인자에 생일 · 시 칸 0). */
  const view = readFileSync(join(ROOT, 'web/screens/v2-room-view.js'), 'utf8');
  const sig = /export async function mountGuestRoom\(root, \{([^}]*)\}/.exec(view);
  assert.ok(sig, '★mountGuestRoom 서명을 못 찾았다');
  assert.ok(!/birth|hour|cal\b/.test(sig[1]), `★게스트 착지가 폼 값을 받는다: ${sig[1]}`);
});

test('N8 열 수 없는 cal → roomInputs null · 포인터 TTL · 최근 하나', () => {
  const bad = { kind: 'pair', day: D, hostId: 'h', members: [
    { id: 'h', birth: '1990-05-17', hour: null, cal: 'lunar:1995-13-40:leap' },
    { id: 'g', birth: '1994-03-02', hour: null, cal: null },
  ] };
  assert.equal(R.roomInputs(bad, 'h'), null, '★꼴 밖 cal 이 섰다');
  const stale = { kind: 'pair', day: D, hostId: 'h', members: [
    { id: 'h', birth: '1990-05-17', hour: null, cal: 'lunar:1995-08-15:unknown' },   // 저장 양력이 그 음력과 안 맞는다
    { id: 'g', birth: '1994-03-02', hour: null, cal: null },
  ] };
  assert.equal(R.roomInputs(stale, 'h'), null, '★표가 안 읽는 메타가 섰다(평달로 떨어졌다)');

  const mem = new Map();
  globalThis.localStorage = {
    get length() { return mem.size; },
    key: (i) => [...mem.keys()][i] ?? null,
    getItem: (k) => (mem.has(k) ? mem.get(k) : null),
    setItem: (k, v) => mem.set(k, String(v)),
    removeItem: (k) => mem.delete(k),
  };
  try {
    const t0 = 1_800_000_000_000;
    R.rememberRoomPointer('a', { code: '111111', day: D }, t0);
    R.rememberRoomPointer('b', { code: '222222', day: D }, t0 + 1000);
    assert.equal(R.latestRoomPointer(t0 + 2000).roomId, 'b', '★가장 최근 하나가 아니다');
    assert.equal(R.latestRoomPointer(t0 + R.ROOM_POINTER_TTL_MS + 5000), null, '★6 시간 지난 포인터가 남았다');
    assert.equal(mem.size, 0, '★지난 포인터를 지우지 않았다');
    R.rememberRoomPointer('a', { code: '1', day: D }, t0);
    const keys = [...mem.keys()];
    assert.ok(keys.every((k) => k.startsWith('lumi:room:pair:')), `★포인터 키 꼴: ${keys}`);
    assert.ok(!J([...mem.values()]).includes('birth'), '★포인터에 사람 정보');
  } finally {
    delete globalThis.localStorage;
  }
});

test('N9 i18n 20 키 — ko · vi(vi = [VI-TODO]) · 장 §2-f 목록(15) + 0364 DR3 진입 손잡이 둘(openHint · openCta) + 12-M 카드 같이 열기 셋과 같은 집합', () => {
  const want = ['inviteQ', 'locked', 'waiting', 'headChip', 'joinQ', 'joinSub', 'joinCta', 'unlocked', 'resumeQ', 'resumeCta',
    'gone', 'cantOpen', 'dayChip', 'dayFrameMe', 'dayFrameThem', 'openHint', 'openCta', 'revealWait', 'revealBoth', 'revealSolo'];
  assert.equal(J(Object.keys(KO.v2room).sort()), J([...want].sort()), '★ko v2room 키 집합');
  assert.equal(J(Object.keys(VI.v2room).sort()), J([...want].sort()), '★vi v2room 키 집합');
  assert.ok(!('retry' in KO.v2room), '★삭제된 v2room.retry 가 있다');
  for (const k of want) assert.ok(VI.v2room[k].startsWith('[VI-TODO]'), `★vi ${k} 가 스텁이 아니다`);
  assert.equal(KO.v2room.dayFrameMe, afterCoupleCopy('v2room.dayFrameMe', '그날의 나'));
  assert.equal(KO.v2room.dayFrameThem, afterCoupleCopy('v2room.dayFrameThem', '그날의 {name}'));
  assert.equal(KO.v2room.headChip, afterCoupleCopy('v2room.headChip', '함께 보는 방 · {name}'));
  /* 장 §2-f 의 글자와 같다(장이 따옴표로 적은 다섯). */
  const ch = readFileSync(join(ROOT, '.Lumi_doc/spec-v2/09-domain-experience-projection.md'), 'utf8');
  for (const k of ['locked', 'headChip', 'cantOpen', 'dayChip', 'dayFrameMe', 'dayFrameThem']) {
    assert.ok(ch.includes(`v2room.${k}`) && ch.includes(beforeCoupleCopy('i18n/ko.json', KO).v2room[k]), `★장 §2-f 글자와 다르다: ${k}`);
  }
});

test('N10 ★DR2 ② 방 「상대의 오늘 보기 ›」 입력 = 서버 get 값 그대로(윤달 몰라요 후보까지) · 걸음 ① 상대 카드와 같은 한 줄 · 돌아갈 자리', async (tc) => {
  const { curiousInputOf, curiousBackOf, CURIOUS_BACK_HASH } = await import('./screens/v2-curious-steps.js');
  const { judgeCouple } = await import('./screens/v2-couple-steps.js');
  const { signal0KeyOf } = await import('./v2CuriousKeys.js');
  const me = R.personOfMember({ id: 'h', birth: '1990-05-17', hour: 10, cal: null });
  let n = 0;
  let leap = 0;
  let headRings = 0;
  for (const p of people()) {
    const them = R.partnerOfMember(serverMember(p, 'g'));
    const card = signal0KeyOf(judgeCouple(me, them, D, {}).b);   // 걸음 ① 오른쪽 카드의 {signal0} 키
    assert.equal(signal0KeyOf(judgeToday(curiousInputOf(them, D), {})), card, `★상대 보기 한 줄 ≠ 걸음 ① 카드 ${p.birth} ${J(p.meta)}`);
    n += 1;
    if (them.birthCandidates !== undefined) {
      leap += 1;
      /* 대조 — 앞 판 꼴(생일 · 시 두 칸)이면 후보가 빠져 카드와 다른 판이 있어야 한다(관측 창이 비지 않았음). */
      const head = them.hour == null ? { birth: them.birth, when: D } : { birth: them.birth, hour: them.hour, when: D };
      if (signal0KeyOf(judgeToday(head, {})) !== card) headRings += 1;
    }
  }
  assert.ok(leap > 0, '★윤달 몰라요 상대가 표본에 없다');
  assert.ok(headRings > 0, `★후보를 뺀 앞 판 꼴이 한 판도 안 운다(${headRings}/${leap}) — 이 잠금은 후보 누락을 못 본다`);
  /* 이름 · 돌아갈 주소는 판단 입력에 안 간다. */
  const extra = curiousInputOf({ birth: '1994-03-02', hour: 7, name: '가나', back: '#/v2/room?id=x' }, D);
  assert.equal(J(Object.keys(extra).sort()), J(['birth', 'hour', 'when']), `★판단 입력에 다른 칸: ${J(extra)}`);
  assert.equal(curiousBackOf({ back: R.roomHashOf('abc') }), R.roomHashOf('abc'), '★방에서 왔는데 돌아갈 자리가 방이 아니다');
  assert.equal(curiousBackOf(null), CURIOUS_BACK_HASH);
  assert.equal(curiousBackOf({ back: 'https://x.example' }), CURIOUS_BACK_HASH, '★해시 꼴 밖 주소로 보낸다');
  tc.diagnostic(`N10 같은 한 줄 ${n}/${people().length} · 윤달 몰라요 ${leap} · 앞 판 꼴 운 판 ${headRings}`);
});

/* ═══════════════════════ 브라우저(목 백엔드 실제) ═══════════════════════ */

let SKIP = false;
try { await import('playwright'); } catch { SKIP = 'playwright 부재 — 실렌더 검사 불가'; }
const OPTS = { skip: SKIP, timeout: 600000 };
const MIME = {
  '.html': 'text/html; charset=utf-8', '.js': 'text/javascript; charset=utf-8', '.mjs': 'text/javascript; charset=utf-8',
  '.json': 'application/json; charset=utf-8', '.css': 'text/css; charset=utf-8', '.svg': 'image/svg+xml', '.png': 'image/png',
  '.woff2': 'font/woff2',
};
async function serve() {
  const { handleMockApi } = await import('../tools/mock-api.mjs');
  const server = createServer(async (req, res) => {
    const url = new URL(req.url || '/', 'http://x');
    if (await handleMockApi(req, res, url)) return;
    const file = normalize(join(ROOT, decodeURIComponent(url.pathname)));
    if (!file.startsWith(ROOT)) { res.writeHead(403).end(); return; }
    let body;
    try { body = await readFile(file); } catch { res.writeHead(404).end('not found'); return; }
    res.writeHead(200, { 'content-type': MIME[extname(file)] || 'application/octet-stream' });
    res.end(body);
  });
  return new Promise((resolve) => server.listen(0, '127.0.0.1', () => resolve({ server, base: `http://127.0.0.1:${server.address().port}` })));
}

const HOST_SEED = {
  'lumi:anonId': 'anon_fixed_0364dr', 'lumi:ageConfirmed': '1', 'lumi:selfBirth': '1990-05-17', 'lumi:selfBirthHour': '10',
  'lumi:flagOverrides': J({ v2Category4: false, v2CoupleDoor: true, v2PairReveal: false }), // 2026-11-23 kr 설정 켜짐 → 이 시험의 기준선은 꺼짐 고정
};

/** 0366 L1 — 호스트 기기 = 그 방의 포인터를 가진 기기(포인터 없는 기기가 앱 방 주소를 열면 손님 길로 간다). */
const hostSeed = (roomId) => ({ ...HOST_SEED, [`lumi:room:pair:${roomId}`]: J({ code: '000000', day: '2026-10-23', at: Date.now() }) });

let ENV = null;
async function withEnv(fn) {
  const { server, base } = await serve();
  const browser = await (await import('playwright')).chromium.launch();
  ENV = { base, browser };
  try { return await fn(); } finally { ENV = null; await browser.close(); server.close(); }
}
/** 컨텍스트 하나 = 기기 하나. ★시계는 실제(목이 방의 날을 서버 시계 ±1 일로 잰다) · shiftDays 면 그만큼 미래로 고정. */
async function device(seed, { width = 430, height = 932, shiftDays = 0 } = {}) {
  const ctx = await ENV.browser.newContext({ viewport: { width, height }, locale: 'ko-KR' });
  if (shiftDays) await ctx.clock.setFixedTime(new Date(Date.now() + shiftDays * 86400000));
  await ctx.addInitScript((s) => {
    if (sessionStorage.getItem('__seeded')) return;
    localStorage.clear();
    for (const [k, v] of Object.entries(s)) localStorage.setItem(k, v);
    sessionStorage.setItem('__seeded', '1');
  }, seed);
  const page = await ctx.newPage();
  page.setDefaultTimeout(20000);
  const errors = [];
  const calls = [];
  page.on('pageerror', (e) => errors.push(String(e.message).split('\n')[0]));
  page.on('request', (r) => {
    const u = r.url();
    if (u.includes('/api/')) calls.push({ url: u, body: r.postData() });
  });
  return { ctx, page, errors, calls };
}
const text = (page, sel) => page.$$eval(sel, (ns) => ns.map((n) => n.textContent));
const count = (page, needle) => page.evaluate((s) => (document.body.textContent.split(s).length - 1), needle);
const pageKeys = (page) => page.evaluate(() => Object.keys(localStorage));
const png = async (page, name) => { mkdirSync(OUT, { recursive: true }); await page.screenshot({ path: join(OUT, name), fullPage: true }); };

/** 목에 직접 방 하나(호스트 + 게스트 이름) — 규칙 ⑧ 용. */
async function apiRoom(base, guestName) {
  const post = (action, body) => fetch(`${base}/api/room.php?action=${action}`, { method: 'POST', headers: { 'content-type': 'application/json' }, body: J(body) }).then((r) => r.json());
  const today = new Date();
  const day = `${today.getFullYear()}-${pad(today.getMonth() + 1)}-${pad(today.getDate())}`;
  const c = await post('create', { country: 'KR', locale: 'ko', birth: '1990-05-17', nickname: '', kind: 'pair', hour: 10, cal: null, day });
  const j = await post('join', { roomId: c.roomId, birth: '1994-03-02', nickname: guestName, hour: null, cal: null });
  return { roomId: c.roomId, memberId: j.memberId, day };
}

test('B1 ★호스트 19a → 게스트 19b · 19c → 호스트 해금(토스트 · 포커스 · 맨 위) · R4 · R5 · R6 · 공유층 같음 · PNG', OPTS, () => withEnv(async () => {
  const H = await device(HOST_SEED);
  const G = await device({ 'lumi:anonId': 'anon_guest_0364dr', 'lumi:flagOverrides': J({ v2Category4: false, v2PairReveal: false }) });
  try {
    await H.page.goto(`${ENV.base}/public/index.html#/v2/room`);
    await H.page.waitForSelector('[data-room-state="half"]');
    await H.page.waitForFunction(() => document.querySelector('.v2-room__today-signal').textContent.length > 0);
    const hostUrl = H.page.url();
    assert.ok(/#\/v2\/room\?id=/.test(hostUrl), `★주소가 방 id 로 갈음되지 않았다: ${hostUrl}`);
    const roomId = decodeURIComponent(hostUrl.split('id=')[1]);
    assert.equal(await count(H.page, KO.v2steps.storageNote), 0, '★19a 에 storageNote 글자');
    assert.equal(await count(H.page, KO.party.ttlNotice), 1, '★19a ttlNotice 가 하나가 아니다');
    assert.equal(await H.page.$$eval('[data-role="roomChip"]', (n) => n.length), 0, '★19a 에 방 칩(상대 이름 전)');
    assert.equal(await count(H.page, KO.v2steps.myToday), 1, '★19a 「나의 오늘」 한 틀');
    await png(H.page, 'DR-19a-430.png');

    await G.page.goto(`${ENV.base}/public/join.html?room=${encodeURIComponent(roomId)}`);
    await G.page.waitForSelector('[data-room-state="join"]');
    assert.equal(await count(G.page, KO.v2steps.storageNote), 0, '★19b 에 storageNote 글자');
    assert.equal(await count(G.page, KO.party.ttlNotice), 1, '★19b ttlNotice 가 하나가 아니다');
    assert.ok((await text(G.page, '[data-role="roomChip"]'))[0].includes(KO.v2steps.namePlaceholder), '★19b 방 칩 = 호스트 자리 이름');
    await G.page.fill('#v2r-guest', '19940302');
    await G.page.fill('#v2r-guest-name', '가나');
    await G.page.press('#v2r-guest-name', 'Enter'); // Enter sends, like the group form
    await G.page.waitForSelector('[data-room-state="steps"] .v2-steps__face-start');
    assert.equal(await count(G.page, KO.v2steps.storageNote), 0, '★19c DOM 에 storageNote 글자');
    assert.equal(await count(G.page, KO.party.ttlNotice), 1, '★19c DOM 에 ttlNotice 가 하나가 아니다');
    await png(G.page, 'DR-19c-430.png');

    /* 호스트 — 조작 0 으로 해금 · 토스트 · 포커스 = 질문 · 맨 위. */
    await H.page.waitForSelector('[data-room-state="steps"] .v2-steps__face-start', { timeout: 15000 });
    await H.page.waitForSelector('.feedback-toast.is-open');
    const toastText = await text(H.page, '.feedback-toast');
    assert.ok(toastText.join('').includes(KO.v2room.unlocked), `★토스트 글자: ${toastText}`);
    const focus = await H.page.evaluate(() => document.activeElement && document.activeElement.id);
    assert.equal(focus, 'v2c-face-q', '★해금 포커스가 질문 줄이 아니다');
    assert.equal(await H.page.evaluate(() => (document.scrollingElement || document.documentElement).scrollTop), 0);
    /* 토스트가 떠 있는 동안 「걸음 시작」 탭이 버튼에 닿는다(가로채기 0 · 0362 §11-2 ④). */
    const hit = await H.page.evaluate(() => {
      const b = document.querySelector('.v2-steps__face-start');
      b.scrollIntoView({ block: 'center' });
      const r = b.getBoundingClientRect();
      const at = document.elementFromPoint(r.left + r.width / 2, r.top + r.height / 2);
      return { onButton: at === b || b.contains(at), toastOpen: !!document.querySelector('.feedback-toast.is-open') };
    });
    assert.ok(hit.toastOpen, '★재는 동안 토스트가 닫혔다(관측 창이 비었다)');
    assert.ok(hit.onButton, '★토스트가 「걸음 시작」 탭을 가로챈다');
    assert.ok((await text(H.page, '[data-role="roomChip"]'))[0].includes('가나'), '★호스트 방 칩 = 게스트 이름');
    assert.equal(await H.page.$eval('[data-role="roomChip"]', (n) => n.textContent), KO.v2room.headChip.replace('{name}', '가나'));
    /* 칩 글자 칸의 끝 빈칸이 그림에 남는가 — 지금 ko 문구엔 이름 옆 빈칸이 없어 같은 칸에 시험 글자 둘을 넣어 잰다(플렉스가 접으면 같다). */
    const kept = await H.page.$eval('[data-role="roomChip"] .v2-room__chip-pre', (pre) => {
      const w = ['· ', '·'].map((t) => {
        const probe = pre.cloneNode(false);
        probe.textContent = t;
        pre.parentNode.insertBefore(probe, pre);
        const width = probe.getBoundingClientRect().width;
        probe.remove();
        return width;
      });
      return w;
    });
    assert.ok(kept[0] > kept[1] + 1, `★방 칩 글자 칸 끝 빈칸이 접혔다(${kept})`);

    /* 두 기기 걸음 시작(고르지 않는 길) → 공유층 = 이해 밴드 · 카드 둘(같은 쌍 덱). */
    for (const D2 of [H, G]) await D2.page.click('.v2-steps__face-start');
    const shared = (p) => p.evaluate(() => ({
      understand: (document.querySelector('[data-couple-step="understand"]') || {}).getAttribute
        ? document.querySelector('[data-couple-step="understand"]').getAttribute('data-band') : null,
      cards: [...document.querySelectorAll('.v2-step__card')].map((n) => n.textContent).sort(),
      link: document.querySelectorAll('.v2-couple__today-link').length,
    }));
    const hs = await shared(H.page);
    const gs = await shared(G.page);
    assert.ok(hs.understand, '★이해 걸음이 안 섰다(관측 창 비었음)');
    assert.equal(hs.understand, gs.understand, '★두 기기 이해 밴드(공유층)가 다르다');
    assert.equal(J(hs.cards), J(gs.cards), '★두 기기 카드 둘이 다르다');
    /* ★0364 §16 DR2 ② — 호스트(앱)만 「상대의 오늘 보기 ›」 · 게스트 문서 = 없음(OPEN-1 (142)). */
    assert.equal(hs.link, 1, '★호스트 방 걸음 ① 에 「상대의 오늘 보기 ›」가 하나가 아니다');
    assert.equal(gs.link, 0, '★게스트 문서에 「상대의 오늘 보기 ›」가 섰다');

    /* R4 몸 키 · R6 리포트 · 공유 호출 0. */
    const all = [...H.calls, ...G.calls];
    assert.ok(all.length >= 4, `★호출이 ${all.length} — 관측 창이 얇다`);
    for (const c of all) {
      assert.ok(/\/api\/room\.php\?action=(create|join|get)/.test(c.url), `★방 밖 호출(R6): ${c.url}`);
      if (c.body) for (const k of Object.keys(JSON.parse(c.body))) assert.ok(R.ROOM_BODY_KEYS.includes(k), `★몸 키 ${k}(R4)`);
    }
    const create = all.find((c) => c.url.includes('action=create'));
    const join = all.find((c) => c.url.includes('action=join'));
    assert.ok('day' in JSON.parse(create.body) && 'hour' in JSON.parse(create.body), '★create 몸에 day · hour 가 없다');
    assert.ok('cal' in JSON.parse(join.body) && 'hour' in JSON.parse(join.body), '★join 몸에 cal · hour 가 없다');
    /* R5 — 액션 키 날 = 방의 날. */
    const day = JSON.parse(create.body).day;
    for (const p of [H.page, G.page]) {
      const ak = (await pageKeys(p)).filter((k) => k.startsWith('lumi:action:couple:'));
      assert.ok(ak.length >= 1, '★액션 키가 없다(관측 창 비었음)');
      for (const k of ak) assert.ok(k.endsWith(`:${day}`), `★액션 키 날이 방의 날이 아니다: ${k}`);
    }
    /* 게스트 기기에 남은 것 — 부르는 이름 · 상대 시 저장 0. */
    const gk = await pageKeys(G.page);
    assert.ok(!gk.some((k) => /callName|v2hour|selfBirth/.test(k)), `★게스트 입력이 기기에 남았다: ${gk}`);
    assert.deepEqual([...H.errors, ...G.errors], []);

    /* ★0366 PR(K-023-a ①) — 카드 장면 손질(굴리기 · 다음 ×3 · 구 만지기) 뒤: 상대 정보가 이 기기에 어디까지 남나 + 손질 뒤 호출.
       관측 창: 위 「걸음 시작」 까지 → 손질 끝까지로 넓힘(PI-0 진단 `_workspace/0366/PI/raw/` 를 단언으로). 카드 고르기는 코드가 자동(사용자 손 단추 0).
       ⛔안 본다: 상대 시 · 음력이 있는 판(이 B1 은 게스트 시 · 음력 0 — PI-0 `L` 판이 사본에서 잰 것) · 실서버 · 서버에 남는 값. */
    const before = { H: H.calls.length, G: G.calls.length };
    for (const D2 of [H, G]) {
      for (const n of [1, 2, 3]) {
        const roll = D2.page.locator(`.v2-step--${n} .v2-step__act:visible`);
        if (n === 1) assert.ok(await roll.count() >= 1, '★PR0 걸음 1 굴리기 단추가 없다(관측 창 비었음)');
        if (await roll.count()) await roll.first().click();
        await D2.page.locator(`.v2-step--${n} .v2-step__next`).click();
      }
      await D2.page.locator('.v2-step--4').waitFor({ state: 'visible' });
      const touch = D2.page.locator('[data-couple-step="understand"]:not([hidden]) .v2-step__act:visible');
      assert.ok(await touch.count() >= 1, '★PR0 걸음 4 구 만지기 단추가 없다(관측 창 비었음)');
      await touch.first().click();
      await D2.page.locator('[data-reveal="busy"]').waitFor({ state: 'detached' });
    }
    const dumpOf = (page) => page.evaluate(() => {
      const out = [];
      for (const [tag, st] of [['local', localStorage], ['session', sessionStorage]]) {
        for (let i = 0; i < st.length; i += 1) { const k = st.key(i); out.push([`${tag}:${k}`, st.getItem(k) || '']); }
      }
      return out;
    });
    const dumps = { H: await dumpOf(H.page), G: await dumpOf(G.page) };
    /* 기기 × 상대 바늘: 호스트 기기의 상대 = 게스트(1994-03-02 · 이름 가나) · 게스트 기기의 상대 = 호스트(1990-05-17 · 시 10). */
    for (const [dn, dump, other] of [['호스트', dumps.H, '1994-03-02'], ['게스트', dumps.G, '1990-05-17']]) {
      const needles = [other, other.replace(/-/g, ''), other.replace(/-/g, '.')];
      let nameHits = 0;
      for (const [key, value] of dump) {
        const keyHit = needles.some((s) => key.includes(s));
        if (keyHit) { assert.ok(key.startsWith('local:lumi:action:couple:'), `★PR1 ${dn} 기기 상대 생일이 lumi:action:couple: 키 이름 밖의 키 이름에 남았다: ${key}`); nameHits += 1; }
        assert.ok(!needles.some((s) => value.includes(s)), `★PR1 ${dn} 기기 상대 생일이 값에 남았다(키 ${key})`);
        assert.ok(!/lunar:\d{4}-\d{2}-\d{2}|"cal"\s*:\s*"lunar"/.test(key + value), `★PR3 ${dn} 기기에 음력 표기가 남았다(키 ${key})`);
      }
      assert.ok(nameHits >= 1, `★PR1 ${dn} 기기에 lumi:action:couple: 키가 없다(관측 창 비었음)`);
    }
    for (const [key, value] of dumps.H) assert.ok(!(key + value).includes('가나'), `★PR3 호스트 기기에 상대 이름이 남았다(키 ${key})`);
    /* ★0368 PR′ L1 — 상대 시를 **값**으로 본다(철자 `hour` 에 묶지 않는다): 게스트 기기의 상대 = 호스트 · 시 10.
       저장 값(날것 · JSON 이면 잎 전부 · 키 이름은 보지 않는다)이 10 이면 — 키가 `hr` 이든 `h` 든 — 운다.
       ⚠️이 판에서 값 10 이 정당하게 있을 곳이 0 이라는 가정이다(오탐이면 호스트 시를 더 희귀한 값으로).
       ⛔안 본다: 시를 다른 꼴로 바꿔 쓴 것(600분 · "열시") · 호스트 기기의 게스트 시(이 판 게스트 시 = null). */
    const HOST_HOUR = 10;
    const leaves = (raw) => {
      const out = [String(raw).trim()];
      try {
        const walk = (v) => { if (v !== null && typeof v === 'object') Object.values(v).forEach(walk); else out.push(String(v).trim()); };
        walk(JSON.parse(raw));
      } catch { /* JSON 아님 — 날것만 */ }
      return out;
    };
    for (const [key, value] of dumps.G) {
      assert.ok(!leaves(value).includes(String(HOST_HOUR)), `★PR3 게스트 기기에 상대 시(값 ${HOST_HOUR})가 남았다(키 ${key} · 값 ${value})`);
    }
    /* 손질 뒤 호출 = 방 create · join · get 셋 밖 0 · 몸 키 ⊆ ROOM_BODY_KEYS(손질 뒤 구간만). */
    for (const [dn, D2, from] of [['호스트', H, before.H], ['게스트', G, before.G]]) {
      for (const c of D2.calls.slice(from)) {
        assert.ok(/\/api\/room\.php\?action=(create|join|get)/.test(c.url), `★PR2 ${dn} 기기 손질 뒤 방 셋 밖 호출: ${c.url}`);
        if (c.body) for (const k of Object.keys(JSON.parse(c.body))) assert.ok(R.ROOM_BODY_KEYS.includes(k), `★PR2 ${dn} 기기 손질 뒤 몸 키 ${k} 가 ROOM_BODY_KEYS 밖`);
      }
    }
    assert.deepEqual([...H.errors, ...G.errors], [], '★PR0 손질 중 페이지 오류');
  } finally {
    await H.ctx.close();
    await G.ctx.close();
  }
}));

test('B2★19h 자정 넘은 방 — 게스트 기기 시계 = 다음 날 · 라벨 갈음 · 날짜 칩 · 공유층 = 호스트(R3) · PNG', OPTS, () => withEnv(async () => {
  const H = await device(HOST_SEED);
  const G = await device({ 'lumi:anonId': 'anon_guest2_0364dr', 'lumi:flagOverrides': J({ v2Category4: false }) }, { shiftDays: 1 });
  try {
    await H.page.goto(`${ENV.base}/public/index.html#/v2/room`);
    await H.page.waitForSelector('[data-room-state="half"]');
    const roomId = decodeURIComponent(H.page.url().split('id=')[1]);
    await G.page.goto(`${ENV.base}/public/join.html?room=${encodeURIComponent(roomId)}`);
    await G.page.waitForSelector('[data-room-state="join"]');
    await G.page.fill('#v2r-guest', '19940302');
    await G.page.fill('#v2r-guest-name', '가나');
    await G.page.click('[data-role="enter"]');
    await G.page.waitForSelector('[data-room-state="steps"] .v2-steps__face-start');
    await G.page.click('.v2-steps__face-start');
    await G.page.waitForSelector('.v2-couple__today');
    assert.equal(await count(G.page, KO.v2steps.myToday), 0, '★자정 넘은 방에 「나의 오늘」');
    const labels = await text(G.page, '.v2-couple__today-label');
    assert.deepEqual(labels, [KO.v2room.dayFrameMe, KO.v2room.dayFrameThem.replace('{name}', KO.v2steps.namePlaceholder)], `★두 틀 라벨: ${labels}`);
    assert.equal(await G.page.$$eval('[data-role="dayChip"]', (n) => n.length), 1, '★날짜 칩');
    await png(G.page, 'DR-19h-430.png');
    await H.page.waitForSelector('[data-room-state="steps"] .v2-steps__face-start');
    /* ★0364 §16 DR2 ③ G4 배지 — 자정 넘은 기기 = 「그날의 나」 · 같은 날 기기 = 방 밖과 같은 「나의 오늘」(배지 줄은 드러내기 전엔 숨어 있어도 DOM 에 선다). */
    const badge = (p) => p.$$eval('.v2-step__score-frame', (n) => n.map((x) => x.textContent));
    const gBadge = await badge(G.page);
    assert.ok(gBadge.length >= 1, '★게스트 배지 줄이 없다(관측 창 비었음)');
    assert.ok(gBadge.every((x) => x === KO.v2room.dayFrameMe), `★자정 넘은 방 배지: ${gBadge}`);
    await H.page.click('.v2-steps__face-start');
    await H.page.waitForSelector('.v2-couple__today');
    assert.equal(await count(H.page, '그날의'), 0, '★호스트(방의 날 = 기기 오늘)에 「그날의」');
    const hBadge = await badge(H.page);
    assert.ok(hBadge.length >= 1, '★호스트 배지 줄이 없다(관측 창 비었음)');
    assert.ok(hBadge.every((x) => x === KO.v2steps.myToday), `★같은 날 방 배지가 방 밖 라벨과 다르다: ${hBadge}`);
    const band = (p) => p.evaluate(() => document.querySelector('[data-couple-step="understand"]').getAttribute('data-band'));
    assert.equal(await band(H.page), await band(G.page), '★R3 — 기기 날이 다르면 공유층이 갈렸다');
    assert.deepEqual([...H.errors, ...G.errors], []);
  } finally {
    await H.ctx.close();
    await G.ctx.close();
  }
}));

test('B3 ★규칙 ⑧ — 360 · 7 자 이름 머리 줄 높이 = 자리 표시 이름 · 제목 한 줄 · 긴 이름은 칩 안에서 줄 바꿈', OPTS, (tc) => withEnv(async () => {
  const seven = await apiRoom(ENV.base, '가나다라마바사');
  const plain = await apiRoom(ENV.base, '');
  /* 7 자는 360 에서 한 줄에 들 수 있다 ⇒ 줄 바꿈 길을 지나는 열두 자 이름 하나 더. */
  const twelve = await apiRoom(ENV.base, '가나다라마바사아자차카타');
  const measure = async (roomId) => {
    const H = await device(hostSeed(roomId), { width: 360, height: 800 });
    try {
      await H.page.goto(`${ENV.base}/public/index.html#/v2/room?id=${encodeURIComponent(roomId)}`);
      await H.page.waitForSelector('[data-room-state="steps"] .v2-steps__face-start');
      const read = () => H.page.evaluate(() => {
        const head = document.querySelector('.v2-steps__head--room');
        const title = head.querySelector('.v2-steps__title');
        const nm = head.querySelector('.v2-room__chip-name');
        const cs = getComputedStyle(title);
        return { head: head.getBoundingClientRect().height, title: title.getBoundingClientRect().height,
          lh: parseFloat(cs.lineHeight) || parseFloat(cs.fontSize) * 1.5,
          clipped: nm.scrollWidth > nm.clientWidth, name: nm.textContent, over: head.scrollWidth > head.clientWidth };
      });
      const pick = await read();
      /* 걸음 화면 = 면 칩(연인)까지 머리 줄에 선다(19e · 19h 꼴). */
      await H.page.click('.v2-steps__face[data-face="lover"]');
      await H.page.click('.v2-steps__face-start');
      await H.page.waitForSelector('.v2-steps__head--room .v2-step__face-chip');
      const step = await read();
      return { pick, step, errors: H.errors };
    } finally { await H.ctx.close(); }
  };
  const a = await measure(seven.roomId);
  const b = await measure(plain.roomId);
  const c = await measure(twelve.roomId);
  tc.diagnostic(`B3 360 머리 줄 높이(고르기/걸음) — 7자 ${a.pick.head}/${a.step.head} · 자리 표시 ${b.pick.head}/${b.step.head} · 12자 ${c.pick.head}/${c.step.head} · 제목 ${a.step.title} · 말줄임 7자 ${a.pick.clipped}/${a.step.clipped} · 12자 ${c.pick.clipped}/${c.step.clipped}`);
  for (const [nm, m] of [['7자', a], ['12자', c]]) {
    assert.equal(m.pick.head, b.pick.head, `★${nm} 이름에서 머리 줄 높이가 달라졌다(고르기)`);
    assert.equal(m.step.head, b.step.head, `★${nm} 이름에서 머리 줄 높이가 달라졌다(걸음 · 면 칩)`);
    for (const s of [m.pick, m.step]) {
      assert.ok(s.title <= s.lh * 1.2, `★「궁합」 제목이 두 줄(${s.title} > ${s.lh})`);
      assert.equal(s.over, false, '★머리 줄이 넘쳤다');
    }
  }
  assert.equal(a.pick.name, '가나다라마바사', '★이름 글자 노드가 이름 전체를 안 든다');
  for (const s of [c.pick, c.step]) assert.equal(s.clipped, false, '★12 자 이름이 잘렸다');
  assert.deepEqual([...a.errors, ...b.errors, ...c.errors], []);
}));

test('B4 19g — 사라짐 · 가득 참 · 열 수 없음 · 옛 서버 · 망 끊김 = 배너', OPTS, () => withEnv(async () => {
  const base = ENV.base;
  const goneCase = async (route, expectKey) => {
    const H = await device(hostSeed('fake123'));
    try {
      await route(H.page);
      await H.page.goto(`${base}/public/index.html#/v2/room?id=fake123`);
      await H.page.waitForSelector('.v2-room--gone');
      const line = (await text(H.page, '.v2-room__gone-line'))[0];
      const handles = await H.page.$$eval('.v2-room--gone a, .v2-room--gone button', (n) => n.map((x) => x.textContent));
      assert.equal(line, expectKey, `★19g 글자: ${line}`);
      assert.deepEqual(handles, [KO.common.goHome], `★19g 손잡이: ${handles}`);
      assert.equal(await count(H.page, KO.common.retry), 0, '★「다시 시도」 가 섰다');
      assert.deepEqual(H.errors, []);
    } finally { await H.ctx.close(); }
  };
  const fulfill = (status, body) => (page) => page.route('**/api/room.php?action=get*', (r) => r.fulfill({ status, contentType: 'application/json', body: J(body) }));
  await goneCase(fulfill(404, { error: 'room_not_found' }), KO.v2room.gone);
  const dayNow = (() => { const d = new Date(); return `${d.getFullYear()}-${pad(d.getMonth() + 1)}-${pad(d.getDate())}`; })();
  await goneCase(fulfill(200, { id: 'fake123', code: '123456', hostId: 'h', kind: 'pair', day: dayNow, nextPollMs: 2500,
    members: [{ id: 'h', nickname: null, birth: '1990-05-17', hour: null, cal: 'lunar:1995-13-40:leap' }] }), KO.v2room.cantOpen);
  await goneCase(fulfill(200, { id: 'fake123', code: '123456', hostId: 'h', kind: 'pair', nextPollMs: 2500,
    members: [{ id: 'h', nickname: null, birth: '1990-05-17' }] }), KO.v2room.cantOpen);   // 옛 서버(세 키 없음 · 덧 ③)

  /* 가득 참 — 게스트 합류 409. */
  const room = await apiRoom(base, '');
  const G = await device({ 'lumi:anonId': 'anon_g4', 'lumi:flagOverrides': J({ v2Category4: false }) });
  try {
    await G.page.goto(`${base}/public/join.html?room=${encodeURIComponent(room.roomId)}`);
    await G.page.waitForSelector('[data-room-state="join"]');
    await G.page.fill('#v2r-guest', '19800101');
    await G.page.click('[data-role="enter"]');
    await G.page.waitForSelector('.v2-room--gone');
    assert.equal((await text(G.page, '.v2-room__gone-line'))[0], KO.join.error.roomFull, '★409 = 19g ②');
    assert.deepEqual(await G.page.$$eval('.v2-room--gone a', (n) => n.map((x) => x.textContent)), [KO.common.goHome]);
  } finally { await G.ctx.close(); }

  /* 망 끊김 — 배너(「사라졌어요」 0). */
  const N = await device(hostSeed(room.roomId));
  try {
    await N.page.route('**/api/room.php?action=get*', (r) => r.abort('internetdisconnected'));
    await N.page.goto(`${base}/public/index.html#/v2/room?id=${encodeURIComponent(room.roomId)}`);
    await N.page.waitForSelector('.conn-banner:not([hidden])', { timeout: 30000 });
    assert.equal(await count(N.page, KO.v2room.gone), 0, '★망 끊김에 「사라졌어요」');
  } finally { await N.ctx.close(); }
}));

test('B5 플래그 — 꺼짐 = notFound · 문 행 0 · 켜짐 + 포인터 = 행 1(맨 위)', OPTS, () => withEnv(async () => {
  const ptr = { 'lumi:room:pair:abc': J({ code: '123456', day: '2026-10-23', at: Date.now() }) };
  const OFF = { ...HOST_SEED, ...ptr, 'lumi:flagOverrides': J({ v2Category4: false, v2CoupleDoor: false }) };
  const A = await device(OFF);
  try {
    await A.page.goto(`${ENV.base}/public/index.html#/v2/room`);
    await A.page.waitForTimeout(400);
    const room = await A.page.evaluate(() => document.getElementById('app').innerHTML);
    await A.page.goto(`${ENV.base}/public/index.html#/v2/nope`);
    await A.page.waitForTimeout(400);
    const nope = await A.page.evaluate(() => document.getElementById('app').innerHTML);
    assert.equal(room, nope, '★꺼진 판 #/v2/room 이 notFound 가 아니다');
    assert.ok(!A.calls.some((c) => c.url.includes('action=create')), '★꺼진 판이 방을 만들었다');
    await A.page.goto(`${ENV.base}/public/index.html#/v2`);
    await A.page.waitForSelector('.v2-door');
    assert.equal(await A.page.$$eval('[data-role="resume"]', (n) => n.length), 0, '★꺼진 판에 다시 열기 행');
  } finally { await A.ctx.close(); }
  const B = await device({ ...HOST_SEED, ...ptr });
  try {
    await B.page.goto(`${ENV.base}/public/index.html#/v2`);
    await B.page.waitForSelector('[data-role="resume"]');
    /* 0451③ 문 위에 제목·안내 문단이 섰다 — 「맨 위 행」 = 목록(.v2-door__list) 바로 앞 형제. */
    const first = await B.page.evaluate(() => document.querySelector('.v2-door__list').previousElementSibling.getAttribute('data-role'));
    assert.equal(first, 'resume', '★다시 열기 행이 목록 맨 위가 아니다');
    assert.equal(await B.page.$$eval('[data-role="resume"]', (n) => n.length), 1);
    assert.ok((await B.page.$eval('.v2-room__resume-go', (a) => a.getAttribute('href'))).endsWith('id=abc'));
  } finally { await B.ctx.close(); }
  /* ★0364 §16 DR2 ④ — 7 시간 전 포인터(at + 6 h 지남) = 19f 행 0 · 키 삭제(읽지 않고 지운다). 대조 = 위 B(같은 꼴 · 지금 at) 행 1. */
  const old = { 'lumi:room:pair:old7h': J({ code: '654321', day: '2026-10-23', at: Date.now() - 7 * 60 * 60 * 1000 }) };
  const C = await device({ ...HOST_SEED, ...old });
  try {
    await C.page.goto(`${ENV.base}/public/index.html#/v2`);
    await C.page.waitForSelector('.v2-door');
    assert.equal(await C.page.$$eval('[data-role="resume"]', (n) => n.length), 0, '★7 시간 전 포인터가 19f 행으로 섰다');
    const left = (await pageKeys(C.page)).filter((k) => k.startsWith('lumi:room:pair:'));
    assert.deepEqual(left, [], `★지난 포인터를 지우지 않았다: ${left}`);
    assert.deepEqual(C.errors, []);
  } finally { await C.ctx.close(); }
}));

test('B7 ★DR2 ② 방 「상대의 오늘 보기 ›」 — 호스트만 · 서버 값 · 기기 쓰기 0 · 뒤로 = 방 주소', OPTS, () => withEnv(async () => {
  const room = await apiRoom(ENV.base, '가나');
  const H = await device(hostSeed(room.roomId));
  try {
    const roomHash = R.roomHashOf(room.roomId);
    await H.page.goto(`${ENV.base}/public/index.html${roomHash}`);
    await H.page.waitForSelector('[data-room-state="steps"] .v2-steps__face-start');
    await H.page.click('.v2-steps__face-start');
    await H.page.waitForSelector('.v2-couple__today-link');
    const card = await H.page.$eval('.v2-couple__today-card[data-side="them"] .v2-couple__today-signal', (n) => n.textContent);
    assert.ok(card.length > 0, '★걸음 ① 상대 카드 글자가 비었다(관측 창)');
    /* 쓰기 감시 — 링크를 누른 뒤 상대 보기가 설 때까지 저장소 쓰기 0(lumi:* 새 키 0 · 탐침 쓰기 포함). */
    const before = await pageKeys(H.page);
    await H.page.evaluate(() => {
      window.__writes = [];
      const s = Storage.prototype.setItem;
      const r = Storage.prototype.removeItem;
      Storage.prototype.setItem = function (k, v) { window.__writes.push(`set:${k}`); return s.call(this, k, v); };
      Storage.prototype.removeItem = function (k) { window.__writes.push(`rm:${k}`); return r.call(this, k); };
    });
    await H.page.click('.v2-couple__today-link');
    await H.page.waitForSelector('.v2-steps--curious .v2-step__signal0');
    const writes = await H.page.evaluate(() => window.__writes);
    assert.deepEqual(writes, [], `★상대 보기가 기기에 썼다: ${writes}`);
    const after = await pageKeys(H.page);
    assert.deepEqual(after.filter((k) => !before.includes(k)), [], '★새 키');
    const title = await H.page.$eval('.v2-steps--curious .v2-steps__title', (n) => n.textContent);
    assert.equal(title, KO.v2steps.theirToday.replace('{name}', '가나'), `★상대 보기 머리 = 방 칩 이름이 아니다: ${title}`);
    const sig = await H.page.$eval('.v2-steps--curious .v2-step__signal0', (n) => n.textContent);
    assert.equal(sig, card, '★상대 보기 한 줄 ≠ 방 걸음 ① 상대 카드(서버 값 · 같은 입력)');
    /* 뒤로 = 방 주소(머리 뒤로) · 「궁합 걸음으로」도 같은 자리. */
    await H.page.click('.v2-steps--curious .v2-steps__head button');
    await H.page.waitForSelector('[data-room-state="steps"] .v2-couple__today-link');   // ★0366 RB — 돌아오면 떠난 자리(걸음 ①) · 관계 고르기가 아니다
    assert.equal(await H.page.evaluate(() => location.hash), roomHash, '★머리 뒤로가 방 주소가 아니다');
    await H.page.click('.v2-couple__today-link');
    await H.page.waitForSelector('.v2-curious__to-couple');
    await H.page.click('.v2-curious__to-couple');
    await H.page.waitForSelector('[data-room-state="steps"] .v2-couple__today-link');
    assert.equal(await H.page.evaluate(() => location.hash), roomHash, '★「궁합 걸음으로」가 방 주소가 아니다');
    assert.deepEqual(H.errors, []);
  } finally { await H.ctx.close(); }
}));

test('B9 ★0366 RB 방 걸음 ① 에서 「상대의 오늘 보기 ›」 갔다 뒤로 = 걸음 ① · 같은 면 칩 (친구 · 연인 · 고르지 않는 길) · 면은 주소·저장·서버에 안 간다 · 손님 문서 링크 0 · 다시 읽기 = 관계 고르기', OPTS, () => withEnv(async () => {
  const H = await device(HOST_SEED);
  const G = await device({ 'lumi:anonId': 'anon_guest_0366rb', 'lumi:flagOverrides': J({ v2Category4: false }) });
  try {
    await H.page.goto(`${ENV.base}/public/index.html#/v2/room`);
    await H.page.waitForSelector('[data-room-state="half"]');
    const roomHash = await H.page.evaluate(() => location.hash);
    const roomId = decodeURIComponent(roomHash.split('id=')[1]);
    await G.page.goto(`${ENV.base}/public/join.html?room=${encodeURIComponent(roomId)}`);
    await G.page.waitForSelector('[data-room-state="join"]');
    await G.page.fill('#v2r-guest', '19940302');
    await G.page.fill('#v2r-guest-name', '가나');
    await G.page.click('[data-role="enter"]');
    await G.page.waitForSelector('[data-room-state="steps"] .v2-steps__face-start');
    await H.page.waitForSelector('[data-room-state="steps"] .v2-steps__face-start', { timeout: 15000 });

    /* 손님 문서 = 링크 0(OPEN-1 (142)) · 걸음 ① 에서도 — 왕복이 호스트(앱) 몫임을 못 박는다. */
    await G.page.click('.v2-steps__face-start');
    await G.page.waitForSelector('.v2-step__face-chip, .v2-step--1');
    assert.equal(await G.page.$$eval('.v2-couple__today-link', (n) => n.length), 0, '★손님 문서에 상대 보기 링크');

    const state = () => H.page.evaluate(() => {
      const vis = (n) => !!n && !n.hidden && !n.closest('[hidden]') && n.getClientRects().length > 0;
      const chip = document.querySelector('.v2-steps__head .v2-step__face-chip');
      return {
        hash: location.hash,
        pickerShown: vis(document.querySelector('.v2-steps__picker')),
        step1Shown: vis(document.querySelector('.v2-step--1')),
        linkShown: vis(document.querySelector('.v2-couple__today-link')),
        chipFace: chip ? chip.getAttribute('data-face') : null,
      };
    });
    const cases = [
      { name: 'friend', pick: '.v2-steps__face[data-face="friend"]', want: 'friend' },
      { name: 'lover', pick: '.v2-steps__face[data-face="lover"]', want: 'lover' },
      { name: 'none', pick: null, want: null },
    ];
    const names = [];
    for (const c of cases) {
      /* 관계 고르기(처음 · 또는 뒤로로 돌아온 자리)에서 고른다. */
      if (c.pick) { await H.page.click(c.pick); await H.page.click('.v2-steps__face-start'); } else { await H.page.click('.v2-steps__face-skip'); }
      await H.page.waitForSelector('.v2-couple__today-link');
      const before = await state();
      assert.equal(before.chipFace, c.want, `★${c.name}: 고른 면 칩`);
      const keys0 = await pageKeys(H.page);
      await H.page.evaluate(() => {
        window.__w = [];
        const s = Storage.prototype.setItem;
        Storage.prototype.setItem = function (k, v) { window.__w.push(`${k}=${v}`); return s.call(this, k, v); };
      });
      const callsFrom = H.calls.length;
      await H.page.click('.v2-couple__today-link');
      await H.page.waitForSelector('.v2-steps--curious .v2-step__signal0');
      await H.page.click('.v2-steps--curious .v2-steps__head button');
      await H.page.waitForSelector('[data-room-state="steps"]');
      await H.page.waitForTimeout(400);
      const after = await state();
      if (!(after.step1Shown && after.linkShown && !after.pickerShown && after.chipFace === c.want && after.hash === roomHash)) names.push(`${c.name}:back`);
      const writes = await H.page.evaluate(() => window.__w);
      /* 면은 저장 · 주소 · 서버로 가지 않는다 — 쓰인 값 · 새 호출 몸에 면 글자 0 · 새 키 0 · 주소 = 방 주소 그대로. */
      if (writes.some((w) => /friend|lover|work|face/i.test(w))) names.push(`${c.name}:storage-face`);
      if ((await pageKeys(H.page)).some((k) => !keys0.includes(k))) names.push(`${c.name}:new-key`);
      if (H.calls.slice(callsFrom).some((x) => /face|friend|lover/i.test(`${x.url} ${x.body || ''}`))) names.push(`${c.name}:server-face`);
      /* 머리 뒤로(걸음 ① → 관계 고르기) — 다시 고를 수 있다(막다른 길 0). */
      if (names.some((n) => n.startsWith(`${c.name}:back`))) continue;   // 이미 어긋났다 — 이름만 남기고 다음 면(머리 뒤로는 방을 떠난다)
      await H.page.click('.v2-steps__head button');
      await H.page.waitForSelector('.v2-steps__face-start');
      if (!(await state()).pickerShown) names.push(`${c.name}:repick`);
    }
    /* 다시 읽기 = 메모리째 없다 → 관계 고르기(앞 판 그대로 · 한계를 못 박는다). */
    await H.page.click('.v2-steps__face[data-face="friend"]');
    await H.page.click('.v2-steps__face-start');
    await H.page.waitForSelector('.v2-couple__today-link');
    await H.page.reload();
    await H.page.waitForSelector('[data-room-state="steps"] .v2-steps__face-start');
    if (!(await state()).pickerShown) names.push('reload:picker');
    /* 다른 방 주소로 갔다 오면 면을 안 든다(누수 0) — 상대 보기에서 홈으로 갔다 방 주소로 돌아온 판. */
    await H.page.click('.v2-steps__face[data-face="lover"]');
    await H.page.click('.v2-steps__face-start');
    await H.page.click('.v2-couple__today-link');
    await H.page.waitForSelector('.v2-steps--curious .v2-step__signal0');
    await H.page.evaluate(() => { location.hash = '#/'; });
    await H.page.waitForTimeout(300);
    await H.page.evaluate((h) => { location.hash = h; }, roomHash);
    await H.page.waitForSelector('[data-room-state="steps"] .v2-steps__face-start');
    if (!(await state()).pickerShown) names.push('leak:picker');
    assert.deepEqual(names, [], `★RB 어긋난 이름 ${names.length}: ${names.join(' | ')}`);
    assert.deepEqual(H.errors, []);
    assert.deepEqual(G.errors, []);
  } finally { await H.ctx.close(); await G.ctx.close(); }
}));

test('B9b ★0366 TQ-a(D-RB1) 방 A 걸음 ① 에서 「상대의 오늘 보기 ›」 → 홈을 거치지 않고 방 B 주소로 직행(location.hash 대입 한 번) = B 는 관계 고르기 · 면 칩 0 · 그 뒤 B 의 친구 왕복 = B 의 친구 걸음 ① (A 의 면이 B 로 새지 않는다 · v2CoupleHold home 가드)', OPTS, () => withEnv(async () => {
  const A = await apiRoom(ENV.base, '가나');
  const B = await apiRoom(ENV.base, '다라');
  assert.notEqual(A.roomId, B.roomId, '★방 둘이 같은 id');
  const H = await device({ ...hostSeed(A.roomId), [`lumi:room:pair:${B.roomId}`]: J({ code: '000000', day: A.day, at: Date.now() }) });
  try {
    const hashA = `#/v2/room?id=${encodeURIComponent(A.roomId)}`;
    const hashB = `#/v2/room?id=${encodeURIComponent(B.roomId)}`;
    await H.page.goto(`${ENV.base}/public/index.html${hashA}`);
    await H.page.waitForSelector('[data-room-state="steps"] .v2-steps__face-start');
    const state = () => H.page.evaluate(() => {
      const vis = (n) => !!n && !n.hidden && !n.closest('[hidden]') && n.getClientRects().length > 0;
      const chip = document.querySelector('.v2-steps__head .v2-step__face-chip');
      return {
        hash: location.hash,
        pickerShown: vis(document.querySelector('.v2-steps__picker')),
        step1Shown: vis(document.querySelector('.v2-step--1')),
        linkShown: vis(document.querySelector('.v2-couple__today-link')),
        chipFace: chip ? chip.getAttribute('data-face') : null,
        chipCount: document.querySelectorAll('.v2-steps__head .v2-step__face-chip').length,
      };
    });
    const names = [];
    /* A: 연인 면 걸음 ① → 상대 보기(여기서 A 의 면 'lover' 가 메모리에 잡힌다). */
    await H.page.click('.v2-steps__face[data-face="lover"]');
    await H.page.click('.v2-steps__face-start');
    await H.page.waitForSelector('.v2-couple__today-link');
    assert.equal((await state()).chipFace, 'lover', '★A 의 고른 면 칩');
    await H.page.click('.v2-couple__today-link');
    await H.page.waitForSelector('.v2-steps--curious .v2-step__signal0');
    /* ★홈을 거치지 않는다 — 해시 대입 한 번으로 방 B. */
    await H.page.evaluate((h) => { location.hash = h; }, hashB);
    /* 면 칩이 새면 관계 고르기가 숨는다 — 보이는 것을 기다리지 말고 B 가 섰는지만(방 면이 서고 · 상대 보기 면이 갔다) 기다려 이름으로 가린다. */
    await H.page.waitForFunction(() => document.querySelector('[data-room-state="steps"] .v2-steps__face-start') && !document.querySelector('.v2-steps--curious'));
    const arrive = await state();
    if (arrive.hash !== hashB) names.push('direct:hash');
    if (!arrive.pickerShown) names.push('direct:picker');
    if (arrive.step1Shown) names.push('direct:step1-shown');
    if (arrive.linkShown) names.push('direct:link-shown');
    if (arrive.chipCount !== 0 || arrive.chipFace !== null) names.push('direct:chip');
    /* B 에서 친구 왕복 = B 의 친구 걸음 ① (A 의 연인 면이 아니라). */
    if (arrive.pickerShown) {                              // 새어 이미 어긋났으면 이름만 남기고 왕복은 건너뛴다(보이지 않는 칸을 20 초 기다리지 않는다)
      await H.page.click('.v2-steps__face[data-face="friend"]');
      await H.page.click('.v2-steps__face-start');
      await H.page.waitForSelector('.v2-couple__today-link');
      await H.page.click('.v2-couple__today-link');
      await H.page.waitForSelector('.v2-steps--curious .v2-step__signal0');
      await H.page.click('.v2-steps--curious .v2-steps__head button');
      await H.page.waitForFunction(() => document.querySelector('[data-room-state="steps"] .v2-couple__today-link') && !document.querySelector('.v2-steps--curious'));
      const back = await state();
      if (!(back.step1Shown && back.linkShown && !back.pickerShown && back.chipFace === 'friend' && back.hash === hashB)) names.push('B-roundtrip:friend-step1');
    }
    assert.deepEqual(names, [], `★B9b 어긋난 이름 ${names.length}: ${names.join(' | ')}`);
    assert.deepEqual(H.errors, []);
  } finally { await H.ctx.close(); }
}));

test('B6 정할 것 — vi 기기 게스트가 KR 호스트 v2 방에(기존 join 로케일 규칙 그대로 · PNG 1 · 단언 = 막다른 길 0 · 음력 칸 0)', OPTS, () => withEnv(async () => {
  const today = new Date();
  const day = `${today.getFullYear()}-${pad(today.getMonth() + 1)}-${pad(today.getDate())}`;
  const c = await fetch(`${ENV.base}/api/room.php?action=create`, {
    method: 'POST', headers: { 'content-type': 'application/json' },
    body: J({ country: 'KR', locale: 'ko', birth: '1990-05-17', nickname: '', kind: 'pair', hour: 10, cal: null, day }),
  }).then((r) => r.json());
  const G = await device({ 'lumi:anonId': 'anon_vi', 'lumi:lang': 'vi', 'lumi:flagOverrides': J(OLD_VN_FLAGS) });
  try {
    await G.page.goto(`${ENV.base}/public/join.html?room=${encodeURIComponent(c.roomId)}`);
    await G.page.waitForSelector('[data-room-state="join"]');
    const lunarTracks = await G.page.$$eval('.v2-room [role="radiogroup"]', (n) => n.length);
    await G.page.fill('#v2r-guest', '19940302');
    await G.page.click('[data-role="enter"]');
    await G.page.waitForSelector('[data-room-state="steps"]');
    await G.page.waitForTimeout(600);
    await png(G.page, 'DR-vi-guest-430.png');
    const handles = await G.page.$$eval('[data-room-state="steps"] button', (n) => n.length);
    assert.ok(handles >= 1, '★vi 게스트 화면에 손잡이 0(막다른 길)');
    assert.equal(lunarTracks, 0, '★vi 기기에 음력 칸(VN 표 없음 · D-h)');
    assert.deepEqual(G.errors, []);
  } finally { await G.ctx.close(); }
}));


/* ═══════════════ 0366 L1 — 앱 방 주소(#/v2/room?id=)는 포인터를 가진 기기(= 호스트)만 호스트 화면 ═══════════════ */

test('N11 0366 L1 hasRoomPointer — 살아 있음만 참 · 다른 방 · 6 시간 지남 · 미래 · 깨진 값 · 저장소 없음 = 거짓 · 읽기만(아무것도 안 지운다)', () => {
  assert.equal(R.hasRoomPointer('a'), false, '저장소 없음(노드) = 거짓');
  const mem = new Map();
  globalThis.localStorage = {
    get length() { return mem.size; },
    key: (i) => [...mem.keys()][i] ?? null,
    getItem: (k) => (mem.has(k) ? mem.get(k) : null),
    setItem: (k, v) => mem.set(k, String(v)),
    removeItem: (k) => mem.delete(k),
  };
  try {
    const t0 = 1_800_000_000_000;
    R.rememberRoomPointer('a', { code: '111111', day: D }, t0);
    R.rememberRoomPointer('old', { code: '222222', day: D }, t0 - R.ROOM_POINTER_TTL_MS - 1);
    mem.set('lumi:room:pair:future', J({ code: '3', day: D, at: t0 + 60_000 }));
    mem.set('lumi:room:pair:broken', '{not json');
    mem.set('lumi:room:pair:noat', J({ code: '4' }));
    const before = J([...mem.entries()]);
    assert.equal(R.hasRoomPointer('a', t0 + 1000), true, '살아 있는 포인터');
    assert.equal(R.hasRoomPointer('b', t0 + 1000), false, '다른 방 id');
    assert.equal(R.hasRoomPointer('old', t0), false, '6 시간 지난 포인터');
    assert.equal(R.hasRoomPointer('a', t0 + R.ROOM_POINTER_TTL_MS), false, '정확히 6 시간 = 지남(latestRoomPointer 와 같은 경계)');
    assert.equal(R.hasRoomPointer('future', t0), false, '미래 시각');
    assert.equal(R.hasRoomPointer('broken', t0), false, '깨진 값');
    assert.equal(R.hasRoomPointer('noat', t0), false, 'at 없음');
    assert.equal(R.hasRoomPointer('', t0), false, '빈 id');
    assert.equal(J([...mem.entries()]), before, '★읽기만 — 남의 포인터 · 지난 포인터를 지웠다');
    /* latestRoomPointer 와 같은 규칙: 둘이 같은 값에서 같은 판정을 낸다(경계 두 점). */
    for (const now of [t0 + 1000, t0 + R.ROOM_POINTER_TTL_MS - 1, t0 + R.ROOM_POINTER_TTL_MS]) {
      const latest = R.latestRoomPointer(now);
      assert.equal(R.hasRoomPointer('a', now), !!(latest && latest.roomId === 'a'), `latest 와 판정이 다르다 now=${now - t0}`);
      mem.clear(); R.rememberRoomPointer('a', { code: '111111', day: D }, t0);   // latest 가 지난 것을 지웠을 수 있다 — 다시 세운다
    }
  } finally {
    delete globalThis.localStorage;
  }
});

test('B8 ★0366 L1 포인터 없는 기기가 #/v2/room?id=X → 호스트 마운트 0 · join.html?room=X · 포인터 있는 기기 = HEAD 같은 길 · 꺼짐 = notFound 먼저 · 남의 포인터 안 지움', OPTS, () => withEnv(async () => {
  const room = await apiRoom(ENV.base, '가나');
  const open = (id) => `${ENV.base}/public/index.html#/v2/room?id=${encodeURIComponent(id)}`;
  /* 호스트 프레임이 한 번이라도 섰는지 sessionStorage 에 남긴다(같은 출처 이동 뒤에도 남는다 — 「잠깐 서고 떠남」도 잡는다). */
  const spy = async (page) => page.addInitScript(() => {
    const mark = () => { if (document.querySelector('.v2-room__frame')) sessionStorage.setItem('__hostMounted', '1'); };
    new MutationObserver(mark).observe(document, { childList: true, subtree: true });
  });

  /* ① 포인터 없는 기기(손님 · 다른 기기) — 호스트 화면 0 · 손님 길. 남의(다른 방) 포인터와 같은 방의 지난 포인터는 지우지 않는다. */
  const other = { 'lumi:room:pair:otherroom': J({ code: '999999', day: '2026-10-23', at: Date.now() }) };
  const stale = { [`lumi:room:pair:${room.roomId}`]: J({ code: '000000', day: '2026-10-23', at: Date.now() - 7 * 60 * 60 * 1000 }) };
  for (const [name, extra] of [['포인터 0', {}], ['남의 방 포인터만', other], ['같은 방 지난 포인터(7 h)', { ...other, ...stale }]]) {
    const N = await device({ ...HOST_SEED, ...extra });
    try {
      await spy(N.page);
      await N.page.goto(open(room.roomId));
      await N.page.waitForURL(new RegExp(`join\\.html\\?room=${room.roomId}`), { timeout: 20000 });
      assert.ok(N.page.url().includes(`join.html?room=${room.roomId}`), `${name}: 손님 길 주소 ${N.page.url()}`);
      assert.equal(await N.page.evaluate(() => sessionStorage.getItem('__hostMounted')), null, `${name}: ★호스트 화면이 섰다(meId = hostId)`);
      const keys = await pageKeys(N.page);
      for (const k of Object.keys(extra)) assert.ok(keys.includes(k), `${name}: ★읽기만이어야 한다 — ${k} 를 지웠다`);
      assert.deepEqual(N.errors, [], name);
    } finally { await N.ctx.close(); }
  }

  /* ② 포인터 있는 기기(호스트) = HEAD 와 같은 길 — 앱 안에서 호스트 프레임이 서고 주소는 그대로. */
  const H = await device(hostSeed(room.roomId));
  try {
    await spy(H.page);
    await H.page.goto(open(room.roomId));
    await H.page.waitForSelector('.v2-room__frame');
    await H.page.waitForTimeout(300);
    assert.ok(H.page.url().includes('index.html'), `★호스트가 손님 길로 갔다: ${H.page.url()}`);
    assert.equal(await H.page.evaluate(() => sessionStorage.getItem('__hostMounted')), '1');
    assert.deepEqual(H.errors, []);
  } finally { await H.ctx.close(); }

  /* ③ 플래그 꺼짐 = notFound 가 먼저(포인터 없어도 손님 길 아님). */
  const OFF = await device({ ...HOST_SEED, 'lumi:flagOverrides': J({ v2Category4: false, v2CoupleDoor: false }) });
  try {
    await OFF.page.goto(open(room.roomId));
    await OFF.page.waitForTimeout(500);
    assert.ok(OFF.page.url().includes('index.html'), `★꺼진 판이 손님 길로 보냈다: ${OFF.page.url()}`);
    const html = await OFF.page.evaluate(() => document.getElementById('app').innerHTML);
    await OFF.page.goto(`${ENV.base}/public/index.html#/v2/nope`);
    await OFF.page.waitForTimeout(400);
    assert.equal(html, await OFF.page.evaluate(() => document.getElementById('app').innerHTML), '★꺼진 판 #/v2/room?id= 이 notFound 가 아니다');
  } finally { await OFF.ctx.close(); }
}));

test('N12 초대 공유 — 공유 창을 닫으면(AbortError) 복사 0 · 공유 창이 없거나 실패하면 복사하고 알린다 · 복사를 못 하면 못 했다고 알린다', async (tc) => {
  const prior = Object.getOwnPropertyDescriptor(globalThis, 'navigator');
  // Node 20 (CI) has no navigator at all, so there is nothing to put back.
  tc.after(() => (prior ? Object.defineProperty(globalThis, 'navigator', prior) : delete globalThis.navigator));
  const run = async ({ share, writeFails = false, noClipboard = false }) => {
    const copied = [], said = [];
    const clipboard = { writeText: async (u) => { if (writeFails) throw new Error('denied'); copied.push(u); } };
    Object.defineProperty(globalThis, 'navigator', { configurable: true, value: { ...(noClipboard ? {} : { clipboard }), ...(share ? { share } : {}) } });
    await shareInvite('u', (m) => said.push(m));
    return { copied, said };
  };
  const fail = (name) => async () => { throw Object.assign(new Error(name), { name }); };
  const toasted = { copied: ['u'], said: [t('signal.action.copied')] };
  assert.deepEqual(await run({ share: fail('AbortError') }), { copied: [], said: [] });
  assert.deepEqual(await run({ share: async () => {} }), { copied: [], said: [] });
  assert.deepEqual(await run({}), toasted);
  assert.deepEqual(await run({ share: fail('NotAllowedError') }), toasted);
  const failed = { copied: [], said: [t('signal.invite.copyFailed')] };
  assert.deepEqual(await run({ writeFails: true }), failed);
  assert.deepEqual(await run({ noClipboard: true }), failed);
});

test('host half: a failed step pack offers retry and keeps the invite', OPTS, () => withEnv(async () => {
  const H = await device(HOST_SEED);
  try {
    let down = true;
    await H.page.route('**/_v2/step.json', (route) => (down ? route.fulfill({ status: 500, body: '' }) : route.continue()));
    await H.page.goto(`${ENV.base}/public/index.html#/v2/room`);
    await H.page.waitForSelector('[data-room-state="half"]');
    const retry = H.page.locator('.v2-room__today [data-act="v2-pack-retry"]');
    await retry.waitFor();
    const code = await text(H.page, '[data-role="code"]');
    down = false;
    await retry.click();
    await H.page.waitForFunction((missing) => {
      const s = document.querySelector('.v2-room__today-signal').textContent;
      return s.length > 0 && s !== missing;
    }, KO.v2steps.packMissing);
    assert.equal(await retry.count(), 0);
    assert.deepEqual(await text(H.page, '[data-role="code"]'), code, 'the same room stays');
    assert.equal(await H.page.evaluate(() => document.activeElement !== document.body), true, 'focus is not lost');
    assert.deepEqual(H.errors, []);
  } finally { await H.ctx.close(); }
}));

/* Text at 200%: every font size doubles while the screen stays 360 wide. */
const birthFits = (page, field, input) => page.evaluate(([f, i]) => {
  const box = document.querySelector(f), el = document.querySelector(i);
  box.style.fontSize = `${parseFloat(getComputedStyle(box).fontSize) * 2}px`;
  const c = getComputedStyle(el);                              // read after the field text grew
  const ctx = document.createElement('canvas').getContext('2d');
  ctx.font = `${c.fontWeight} ${parseFloat(c.fontSize) * 2}px ${c.fontFamily}`;
  const need = ctx.measureText(el.placeholder).width + (parseFloat(c.letterSpacing) || 0) * 2 * el.placeholder.length;
  const have = el.clientWidth - parseFloat(c.paddingLeft) - parseFloat(c.paddingRight);
  return need <= have ? 'fits' : `needs ${Math.round(need)} of ${Math.round(have)}`;
}, [field, input]);

test('large text: the join form shows the whole birth date', OPTS, () => withEnv(async () => {
  const G = await device({ 'lumi:anonId': 'anon_large_1' }, { width: 360, height: 720 });
  try {
    await G.page.goto(`${ENV.base}/public/join.html`);
    await G.page.waitForSelector('.join-form [data-role="birth"]');
    await G.page.waitForLoadState('networkidle');
    await G.page.evaluate(() => document.fonts.ready);
    assert.equal(await birthFits(G.page, '.join-form__birth', '.join-form [data-role="birth"]'), 'fits');
  } finally { await G.ctx.close(); }
}));

test('large text: the two-person join form shows the whole birth date', OPTS, () => withEnv(async () => {
  const { roomId } = await apiRoom(ENV.base, '');
  const G = await device({ 'lumi:anonId': 'anon_large_2', 'lumi:flagOverrides': J({ v2Category4: false, v2PairReveal: false }) }, { width: 360, height: 720 });
  try {
    await G.page.goto(`${ENV.base}/public/join.html?room=${roomId}`);
    await G.page.waitForSelector('[data-room-state="join"]');
    await G.page.waitForLoadState('networkidle');
    await G.page.evaluate(() => document.fonts.ready);
    assert.equal(await birthFits(G.page, '.v2-room__field', '#v2r-guest'), 'fits');
  } finally { await G.ctx.close(); }
}));

test('large text: the join code stays on one line', OPTS, () => withEnv(async () => {
  const H = await device(HOST_SEED, { width: 360, height: 720 });
  try {
    await H.page.goto(`${ENV.base}/public/index.html#/v2/room`);
    await H.page.waitForSelector('[data-room-state="half"]');
    await H.page.waitForLoadState('networkidle');
    const lines = await H.page.$eval('.v2-room__code-value', (el) => {
      el.style.fontSize = `${parseFloat(getComputedStyle(el).fontSize) * 2}px`;
      const range = document.createRange();
      range.selectNodeContents(el);
      return new Set([...range.getClientRects()].map((r) => Math.round(r.top))).size;
    });
    assert.equal(lines, 1);
  } finally { await H.ctx.close(); }
}));

test('large text: the lines of the two-person done title do not overlap', OPTS, () => withEnv(async () => {
  const G = await device({ 'lumi:anonId': 'anon_large_3' }, { width: 360, height: 720 });
  try {
    await G.page.goto(`${ENV.base}/public/join.html`);
    await G.page.waitForSelector('.join-form');
    const ratio = await G.page.evaluate(async () => {
      const m = await import('/web/screens/join-pair.js');
      const box = document.body.appendChild(document.createElement('div'));
      m.mountJoinPair(box, {});
      const c = getComputedStyle(box.querySelector('h1'));
      return parseFloat(c.lineHeight) / parseFloat(c.fontSize);
    });
    assert.ok(ratio >= 1.2, `line height is ${ratio} of the font size`);
  } finally { await G.ctx.close(); }
}));
