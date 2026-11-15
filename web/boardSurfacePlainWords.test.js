/**
 * **보드 면 전용 쉬운 말 잠금**(감독 0435 §4 행 F5 + §5 ⑤ PW-M) — 보드 면 i18n **전 키**(`board.*` · `party.*` · `seat.*`)가 `plain-words.md` §1-1 금지어를 담으면 FAIL.
 *
 * ★왜 이 시험인가 — `golden-lint` L7 은 설계상 WARN 이라 `board.*` 를 FAIL 로 못 문다(0434 §6-4 · L7 은 손대지 않는다). EV5 의 P3 는 **자기가 바꾼 7 글자**만 봤다
 *   (`board.event.rounds.1.caption` 에 「기운」 을 넣어도 E4 스냅숏만 울고 쉬운 말 잠금은 안 울었다 — qa-F I-1). 이 시험은 **면 전체**가 범위다.
 *
 * 규칙(정의대로 — 손 사본 0):
 *   · 금지어 = `plain-words.md` 의 「1-1.」 줄에서 **읽는다**(줄을 못 찾거나 낱말 8 개 미만이면 던진다).
 *   · 면제 낱말(시험 안 상수 · 어간 「결」 · 「마디」 가 걸리는 일상어): 결과 · 결국 · 한마디 · 결정 · 연결 · 결제 · 한결. 면제는 **판정 전에 글자에서 빼고 그 수를 센다**(출력).
 *   · 「사이」 = §1-1 이 「관계 뜻의 사이(→ 관계)」 라 적었지만 §2-1 가 「일상 용법은 사람이 본다(기계는 목록으로만)」 라 했다 → **사람이 보는 낱말**로 두고, 걸려도 되는 키를 **정확한 목록**으로 못 박는다
 *     (목록 밖 키에 「사이」 가 생기면 FAIL · 목록 안 키에서 사라지면 「낡은 목록」 으로 FAIL). 지금 2 키(꺼진 영역 `board.queue.gate.*`) — 처분은 감독(문장 교체 웨이브).
 *   · 같은 키에 오행 이름(`목(木)` 등) · 한자 오행이 있어도 FAIL(P3 가 7 글자에 걸던 것을 면 전체로 넓힌다).
 *   · 0 매치 = 던진다: 금지어 < 8 · 키 접두사별 잎 0 · 문자열이 아닌 잎.
 *
 * ⚠️ 이 잣대가 **안 보는 것**(상위 조항): ① vi(전부 `[VI-TODO] + ko` · 실제 번역 아님) ② `web/` 코드 안 문자열 리터럴 ③ `content/ko` 팩(라이브 v1 보드 팩 `chemistry.json` C 19 셀 + 목록 밖 비유 2 셀 = 문장 교체 웨이브 CW-1 몫)
 *   ④ 「기운」 E 11 키(오늘 · 소환 · 바퀴 · 배지 — `board.*`·`party.*`·`seat.*` 밖 · 장 결정 보류) ⑤ 금지어의 **변형형**(어간만 — 흘러요 · 소리를 낸) ⑥ 목록 밖 비유(「말문이 트여요」 류는 §1-1 에 한 글자도 안 걸린다)
 *   ⑦ 면제 낱말이 **다른 뜻**으로 쓰인 경우(「결과」 는 모두 일상어로 본다) ⑧ 보드 면이 쓰는 키가 이 세 접두사 밖에도 있는 경우(`history.*` · `v2room.*` · `today.*` 는 범위 밖).
 */
import test from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import { fileURLToPath } from 'node:url';
import { dirname, join, normalize } from 'node:path';

const ROOT = normalize(join(dirname(fileURLToPath(import.meta.url)), '..'));
const read = (p) => readFileSync(join(ROOT, p), 'utf8');
const KO = JSON.parse(read('i18n/ko.json'));
const PLAIN = read('.Lumi_doc/spec-v2/plain-words.md');

const PREFIXES = ['board', 'party', 'seat'];
/** 면제 낱말(일상어 — 어간 「결」 · 「마디」 가 걸린다). 시험 안 상수. */
const EXEMPT = ['결과', '결국', '한마디', '결정', '연결', '결제', '한결'];
/** 사람이 보는 낱말 → 걸려도 되는 키(정확한 목록). */
const HUMAN = { 사이: ['board.queue.gate.accept', 'board.queue.gate.body'] };
const ELEMENT_NAMES = ['목(木)', '화(火)', '토(土)', '금(金)', '수(水)'];
const HANJA = /[木火土金水]/;

/** plain-words.md §1-1 줄 → 금지어 어간(줄을 읽는다 · EV5 `boardEventElements.test.js` 와 같은 규칙). */
function bannedFrom(md) {
  const line = md.split('\n').find((l) => l.startsWith('1-1.'));
  if (!line) throw new Error('plain-words.md 에서 「1-1.」 줄을 못 찾았다(0 매치 = 던짐)');
  const body = line.replace(/^1-1\.\s*금지어\([^)]*\):\s*/, '').replace(/\.\s*$/, '');
  const out = body.split(' · ').map((raw) => {
    let w = raw.replace(/\(→[^)]*\)/g, '').trim();
    const q = /「([^」]+)」/.exec(w);
    if (q) w = q[1];
    w = w.replace(/^~/, '').trim();
    if (w.endsWith('다')) w = w.slice(0, -1);
    return w;
  }).filter(Boolean);
  if (out.length < 8) throw new Error(`금지어 ${out.length} 개 — §1-1 형식이 바뀌었다(던짐)`);
  return out;
}
const BANNED = bannedFrom(PLAIN);
const MACHINE = BANNED.filter((w) => !Object.hasOwn(HUMAN, w));

const leaves = (o, p = '') => Object.entries(o).flatMap(([k, v]) => (typeof v === 'object' && v !== null ? leaves(v, `${p}${k}.`) : [[`${p}${k}`, v]]));

/** 면 전체를 훑는다 — 사전 하나 → { keys, byPrefix, exempt(낱말별 수), hits, human, nonString }. 모르면 던진다. */
function scan(dict) {
  const byPrefix = {};
  const all = [];
  for (const p of PREFIXES) {
    if (!dict[p]) throw new Error(`접두사 ${p} 가 사전에 없다(0 매치 = 던짐)`);
    const ls = leaves({ [p]: dict[p] });
    byPrefix[p] = ls.length;
    all.push(...ls);
  }
  const nonString = all.filter(([, v]) => typeof v !== 'string').map(([k]) => k);
  if (nonString.length) throw new Error(`문자열이 아닌 잎 ${nonString.length}: ${nonString.join(', ')}`);
  const exempt = Object.fromEntries(EXEMPT.map((w) => [w, 0]));
  const hits = [];
  const human = {};
  for (const [k, v] of all) {
    let text = String(v);
    for (const w of EXEMPT) { const n = text.split(w).length - 1; if (n) { exempt[w] += n; text = text.split(w).join(''); } }
    const bad = [...MACHINE.filter((w) => text.includes(w)), ...ELEMENT_NAMES.filter((w) => text.includes(w)), ...(HANJA.test(text) ? ['한자 오행'] : [])];
    if (bad.length) hits.push(`${k} → ${bad.join('·')} 「${v}」`);
    for (const w of Object.keys(HUMAN)) if (text.includes(w)) (human[w] ||= []).push(k);
  }
  return { keys: all.length, byPrefix, exempt, exemptTotal: Object.values(exempt).reduce((a, b) => a + b, 0), hits, human };
}

test('PW1 ★금지어는 plain-words.md §1-1 에서 읽는다 — 8 개 이상 · 대표 낱말 · 가짜 줄에서 던진다 · 사람이 보는 낱말은 목록 밖', () => {
  for (const w of ['결', '흐름', '기운', '온도', '갈래', '마디']) assert.ok(BANNED.includes(w), `목록에 ${w} 가 없다`);
  assert.ok(BANNED.includes('사이'), '「사이」 는 §1-1 에 있다(사람이 보는 낱말로 분리했다)');
  assert.ok(MACHINE.length >= 8 && !MACHINE.includes('사이'));
  assert.throws(() => bannedFrom('no such line'), /0 매치/);
  assert.throws(() => bannedFrom('1-1. 금지어(모든 층): 결 · 흐름.'), /형식이 바뀌었다/);
});

test('PW2 ★보드 면 i18n 전 키(board.* · party.* · seat.*)에 금지어 0 · 오행 이름 0 · 한자 오행 0 — 면제 · 사람이 보는 낱말 절대수 출력', (t) => {
  const r = scan(KO);
  assert.ok(r.keys >= 100, `잎 ${r.keys} — 범위가 줄었다(0 매치 방지)`);
  for (const p of PREFIXES) assert.ok(r.byPrefix[p] > 0, `${p}.* 잎 0`);
  assert.deepEqual(r.hits, [], `금지어가 보드 면에 있다:\n${r.hits.join('\n')}`);
  // 사람이 보는 낱말 — 정확한 목록(낡은 목록도 FAIL)
  for (const [w, keys] of Object.entries(HUMAN)) assert.deepEqual((r.human[w] || []).sort(), [...keys].sort(), `「${w}」 가 걸린 키 목록이 다르다 — 새로 생기면 감독이 보고 목록에 올린다 · 사라졌으면 목록을 줄인다`);
  const humanN = Object.values(r.human).reduce((a, l) => a + l.length, 0);
  t.diagnostic(`PW2 보드 면 잎 ${r.keys}(board ${r.byPrefix.board} · party ${r.byPrefix.party} · seat ${r.byPrefix.seat}) · 기계 금지어 ${MACHINE.length}종 FAIL 0 · 면제 낱말 ${EXEMPT.length}종 중 ${Object.values(r.exempt).filter(Boolean).length}종 ${r.exemptTotal}건 면제(${EXEMPT.map((w) => `${w} ${r.exempt[w]}`).join(' · ')}) · 사람이 보는 낱말 「사이」 ${humanN} 키 목록 고정(${Object.values(HUMAN).flat().join(' · ')})`);
});

test('PW3 ★뮤턴트 — 판정기가 면 어디에 넣어도 잡는다(board · party · seat 각 1 · 기운 · 흐름 · 목(木) · 새 키 caption) · 면제 낱말은 안 잡는다 · 목록 밖 「사이」 는 잡는다', (t) => {
  // 실제 글자와 독립 — 면의 모든 잎을 중립 글자로 바꾼 사본에 뮤턴트를 넣는다(실제 ko 가 위반이어도 PW3 은 판정기만 본다 · 면 자체는 PW2)
  const scrub = (o) => Object.fromEntries(Object.entries(o).map(([k, v]) => [k, typeof v === 'object' && v !== null ? scrub(v) : '가나다']));
  const clone = () => ({ ...JSON.parse(JSON.stringify(KO)), ...Object.fromEntries(PREFIXES.map((q) => [q, scrub(KO[q])])) });
  const baseHits = scan(clone()).hits.length;
  assert.equal(baseHits, 0, '중립 사본에 위반 0');
  const cases = [
    ['board.event.rounds.1.caption 신설 「기운」(F5 빨강 증거)', (d) => { d.board.event.rounds['1'].caption = '오늘 기운이 좋아요'; }, /board\.event\.rounds\.1\.caption → 기운/],
    ['board.aggregate 한 키에 「흐름」', (d) => { const k = Object.keys(d.board.aggregate)[0]; d.board.aggregate[k] = '모임의 흐름'; }, /board\.aggregate\.\S+ → 흐름/],
    ['party 한 키에 「기운」', (d) => { const k = Object.keys(d.party).find((x) => typeof d.party[x] === 'string'); d.party[k] = '기운 가득'; }, /party\.\S+ → 기운/],
    ['seat 한 키에 「온도」', (d) => { const k = Object.keys(d.seat).find((x) => typeof d.seat[x] === 'string'); d.seat[k] = '온도 맞춤'; }, /seat\.\S+ → 온도/],
    ['board 한 키에 「목(木)」', (d) => { const k = Object.keys(d.board.aggregate)[1]; d.board.aggregate[k] = '목(木)이 많아요'; }, /목\(木\)/],
    ['board 한 키에 한자 오행', (d) => { const k = Object.keys(d.board.aggregate)[2]; d.board.aggregate[k] = '水 많음'; }, /한자 오행/],
    ['면제 낱말과 금지어가 한 글자에(결과 면제 · 결 남음)', (d) => { d.board.event.save = '이 결과 결 저장'; }, /board\.event\.save → 결/],
  ];
  let dead = 0;
  for (const [name, mut, re] of cases) {
    const d = clone(); mut(d);
    const r = scan(d);
    assert.ok(r.hits.length > baseHits && r.hits.some((h) => re.test(h)), `뮤턴트가 안 잡힌다: ${name} · ${JSON.stringify(r.hits)}`);
    dead++;
  }
  // 면제 낱말만 있는 글자는 안 잡는다
  const ok = clone(); ok.board.event.save = '이 결과 저장 · 결국 · 한마디 · 결정 · 연결 · 결제 · 한결';
  assert.equal(scan(ok).hits.length, baseHits);
  // 목록 밖 키에 「사이」 가 생기면 PW2 의 정확 목록 단언이 울 수 있다 — 같은 계산을 여기서 확인
  const sai = clone(); sai.party.__probe = '우리 사이';
  assert.deepEqual(scan(sai).human['사이'], ['party.__probe'], '중립 사본이라 실제 두 키는 없고 새 키 하나만 잡힌다');
  t.diagnostic(`PW3 판정기 뮤턴트 ${dead}/${cases.length} 사망 · 면제 낱말 7종 통과 1/1 · 목록 밖 「사이」 포착 1/1`);
});
