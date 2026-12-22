/**
 * 실행: node --test tools/copy-plain.test.mjs
 * 독립 순수 함수 + 실제 콘텐츠 게이트 시험. 기존 시험/하네스는 수입하지 않는다.
 * 자식 실행은 아래 새 검사기와 Node 인라인 시험뿐이다. 파일 쓰기/서버/브라우저 없음.
 * 못 보는 것: 문장의 의미·실제 렌더·사용자 저장 데이터. 뮤테이션 원자료는 아래 입력값.
 */
import test from 'node:test';
import assert from 'node:assert/strict';
import { spawnSync } from 'node:child_process';
import { readFileSync } from 'node:fs';
import { join } from 'node:path';
import { pathToFileURL } from 'node:url';
import { ROOT, RULES, LIMIT, readDocuments, loadBaseline, leaves, sentences, complete, inspect, audit, auditDocuments, validateBaseline } from './copy-plain.mjs';

const source = loadBaseline();
const FILE = 'content/ko/example.json';
function fixture(value = { copy: '오늘 할 일을 정해요.' }, classes = { '/copy': 'sentence' }) {
  return { documents: [{ file: FILE, value }], baseline: {
    version: 1, classes: structuredClone(source.classes), lexicon: structuredClone(source.lexicon),
    strict: [], files: { [FILE]: classes }, violations: [],
  } };
}
// 합성 입력은 문구 알고리즘만 검사한다. 독립 잠금은 0451-copy-plain-gate 시험에서 변조한다.
function run(f) { return auditDocuments(f.documents, f.baseline); }
function pin(f) {
  f.baseline.violations = run(f).findings.map(({ file, key, rule, count }) => ({ file, key, rule, count }));
}

const mutations = {
  ending: '오늘은 잠깐 쉬는 날',
  dot: '친구·동료와 이야기해요.',
  arrow: '친구 → 동료 순으로 골라요.',
  metaphor: '물결이 보여요.',
  length: `${'가'.repeat(44)}해요.`,
};

test('strict exact: .1과 .10을 구분하되 지정 키의 회귀는 검출한다', () => {
  const f = fixture({ 'copy.1': '확인해요.', 'copy.10': '준비 완료' }, { '/copy.1': 'sentence', '/copy.10': 'sentence' });
  pin(f);
  f.baseline.strict = [{ file: FILE, keyPrefix: '/copy.1', exact: true }];
  assert.equal(run(f).ok, true);
  assert.deepEqual(run(f).strictMatches, [1]);
  f.documents[0].value['copy.1'] = '확인 완료';
  assert.equal(run(f).ok, false);
  f.baseline.strict[0].exact = 'true';
  assert.throws(() => run(f), /strict 목록 오류/);
});
for (const rule of RULES) test(`${rule}: 정상 → 위반 주입 → 복구`, () => {
  const f = fixture();
  assert.equal(run(f).ok, true);
  f.documents[0].value.copy = mutations[rule];
  const result = run(f);
  assert.equal(result.ok, false);
  assert.equal(result.regressions.some((v) => v.rule === rule), true);
  f.documents[0].value.copy = '오늘 할 일을 정해요.';
  assert.equal(run(f).ok, true);
});

test('어미: 질문/명령/합쇼체/인용/마침표 생략 허용, 명사·반말·죠는 실패', () => {
  for (const s of ['확인해요.', '가능합니다!', '괜찮습니까?', '먼저 해 보세요', '“확인했어요.”']) assert.equal(complete(s), true, s);
  for (const s of ['준비 완료', '좋다.', '정하죠.', '합시다.', '요', '']) assert.equal(complete(s), false, s);
  assert.equal(inspect('준비 완료. 이제 시작해요.', 'sentence', source.lexicon).find((x) => x.rule === 'ending').count, 1);
  assert.equal(inspect('', 'sentence', source.lexicon)[0].rule, 'ending');
});

test('길이: 45/46 경계, 셀 합계 대신 개별 문장, NFC/코드포인트', () => {
  const count = (text) => inspect(text, 'sentence', source.lexicon).find((x) => x.rule === 'length')?.count ?? 0;
  assert.equal(count(`${'가'.repeat(LIMIT - 3)}해요.`), 0);
  assert.equal(count(`${'가'.repeat(LIMIT - 2)}해요.`), 1);
  assert.equal(count(`${'가'.repeat(30)}해요. ${'나'.repeat(30)}해요.`), 0);
  assert.equal(count(`${'😀'.repeat(42)}해요.`), 0);
  assert.equal(count(`${'가'.repeat(42)}해요.`.normalize('NFD')), 0);
  assert.equal(sentences('확인해요.\n다시 봐요.').length, 2);
});

test('기호: 가운데점 반복과 유니코드/이모지/ASCII 화살표 전부 검출', () => {
  assert.equal(inspect('나·너·우리', 'label', source.lexicon).find((x) => x.rule === 'dot').count, 2);
  for (const arrow of ['→', '←', '↗', '⇒', '➜', '➡️', '⬅', '⟶', '⤴', '->', '=>', '<-', '<->']) {
    assert.equal(inspect(`앞 ${arrow} 뒤`, 'label', source.lexicon).some((x) => x.rule === 'arrow'), true, arrow);
  }
  assert.equal(inspect('3-5일 / 2 < 3 / 4 > 3', 'label', source.lexicon).length, 0);
});

const dictionaryExamples = {
  wave: '물결이 일어요.', light: '빛이 나요.', gyeol: '결이 보여요.', flow: '흐름이 피어요.',
  'flow-verb': '흐릅니다.', temperature: '온도가 올라요.', 'warm-verb': '마음을 데웁니다.',
  bloom: '관계가 피어나요.', energy: '기운이 보여요.', branch: '갈래가 보여요.', joint: '큰 마디예요.',
  wind: '바람이 불어요.', sound: '소리를 내요.', door: '문을 열어요.', hearsay: '아직이라 해요.', between: '두 사람 사이예요.',
};
test('사전 데이터 전 항목의 위반 주입 + 오탐 방지 경계', () => {
  assert.deepEqual(source.lexicon.map((x) => x.id).sort(), Object.keys(dictionaryExamples).sort());
  for (const entry of source.lexicon) {
    assert.ok(entry.comment);
    const hit = inspect(dictionaryExamples[entry.id], 'sentence', source.lexicon).find((v) => v.rule === 'metaphor');
    assert.ok(hit?.matches.some((m) => m.id === entry.id), entry.id);
  }
  const clean = '결과를 확인하고 결정해요. 문제를 해결하고 연결해요. 빛깔을 골라요. 피로를 줄여요. 한마디 해요.';
  assert.equal(inspect(clean, 'sentence', source.lexicon).some((x) => x.rule === 'metaphor'), false);
});

test('명시 라벨 면제는 어미/길이뿐, 새 label 이름도 미분류 실패', () => {
  const f = fixture({ title: '가'.repeat(80) }, { '/title': 'label' });
  assert.equal(run(f).ok, true);
  f.documents[0].value.title = '물결·빛 → 앞으로';
  assert.deepEqual(run(f).findings.map((v) => v.rule), ['dot', 'arrow', 'metaphor']);
  f.documents[0].value.newLabel = '다음';
  assert.ok(run(f).errors.some((e) => e.key === '/newLabel'));
});

test('미분류는 한글 없는 값/숫자/새 파일도 실패, 타입 변경으로 검사 회피 불가', () => {
  for (const value of ['hello', '', 3, null, {}]) {
    const f = fixture(); f.documents[0].value.newKey = value;
    assert.equal(run(f).ok, false);
  }
  for (const value of [null, 42, []]) {
    const f = fixture(); f.documents[0].value.copy = value;
    assert.ok(run(f).errors.some((e) => e.error.startsWith('분류 타입 변경')));
  }
  const f = fixture(); f.documents.push({ file: 'content/ko/_v2/new.json', value: {} });
  assert.equal(run(f).ok, false);
});

test('JSON 구조: 배열/중첩/점·슬래시·틸드·따옴표 키와 escaped 문구', () => {
  const value = JSON.parse('{"a.b":"확인해요.","a":{"b":"확인해요."},"a/b":{"~":["그는 \\"확인해요.\\"라고 말해요."]}}'.replaceAll('\\"', '\\"'));
  const keys = leaves(value).map((v) => v.key);
  assert.deepEqual(keys, ['/a.b', '/a/b', '/a~1b/~0/0']);
  const f = fixture(value, Object.fromEntries(keys.map((k) => [k, 'sentence'])));
  assert.equal(run(f).counts.classified, 3);
  assert.throws(() => JSON.parse('{"copy": }'), SyntaxError);
});

test('기준선: 같음/감소/삭제 통과, 같은 셀 반복 증가 실패', () => {
  const f = fixture({ copy: '친구·동료와 이야기해요.' }); pin(f);
  assert.equal(run(f).ok, true);
  f.documents[0].value.copy = '친구·동료·가족과 이야기해요.';
  assert.equal(run(f).ok, false);
  f.documents[0].value.copy = '친구와 이야기해요.';
  assert.equal(run(f).ok, true);
  assert.equal(run(f).reductions.length, 1);
  f.documents[0].value = { other: '확인해요.' }; f.baseline.files[FILE]['/other'] = 'sentence';
  assert.equal(run(f).ok, true);
});

test('한 셀의 감소로 다른 파일/키/규칙 신규 위반 상쇄 불가', () => {
  for (const dimension of ['key', 'file', 'rule']) {
    const f = fixture({ copy: '친구·동료와 이야기해요.', other: '확인해요.' }, { '/copy': 'sentence', '/other': 'sentence' });
    pin(f); f.documents[0].value.copy = '확인해요.';
    if (dimension === 'key') f.documents[0].value.other = mutations.dot;
    if (dimension === 'rule') f.documents[0].value.copy = mutations.arrow;
    if (dimension === 'file') {
      f.baseline.files['i18n/ko.json'] = { '/copy': 'sentence' };
      f.documents.push({ file: 'i18n/ko.json', value: { copy: mutations.dot } });
    }
    assert.equal(run(f).ok, false, dimension);
  }
});

test('strict는 기준선보다 우선, 미매치/메타데이터 전용 범위 실패', () => {
  const f = fixture({ copy: mutations.dot }); pin(f);
  f.baseline.strict = [{ file: FILE, keyPrefix: '/copy' }];
  assert.equal(run(f).ok, false);
  f.documents[0].value.copy = '확인해요.';
  assert.equal(run(f).ok, true);
  f.baseline.strict[0].keyPrefix = '/typo';
  assert.equal(run(f).ok, false);
  f.baseline.strict[0].keyPrefix = '';
  assert.equal(run(f).ok, true);
  f.baseline.files[FILE]['/copy'] = 'comment';
  f.baseline.violations = [];
  assert.equal(run(f).ok, false);
});

test('입력 누락/손상 기준선/중복 기준선은 조용히 통과하지 않는다', () => {
  const f = fixture();
  assert.equal(auditDocuments([], f.baseline).ok, false);
  for (const mutate of [
    (b) => { b.version = 2; }, (b) => { b.lexicon = []; },
    (b) => { b.files[FILE]['/copy'] = 'guess'; },
    (b) => { b.violations = [{ file: FILE, key: '/copy', rule: 'oops', count: 1 }]; },
    (b) => { b.lexicon[0].pattern = '['; },
  ]) { const b = structuredClone(f.baseline); mutate(b); assert.throws(() => validateBaseline(b)); }
  f.documents[0].value.copy = mutations.dot; pin(f);
  f.baseline.violations.push(f.baseline.violations[0]);
  assert.throws(() => run(f), /기준선 오류/);
});

const PACK = 'content/ko/_play/x.json';
function playFixture() {
  const f = fixture();
  f.documents.push({ file: PACK, value: { game: 'x', buckets: { a: { next: 2, items: [{ n: 1, text: '오늘 할 일을 정해요.' }] } } } });
  f.map = { files: { [PACK]: { 'a/text': 'sentence' } }, caps: [] };
  f.item = f.documents[1].value.buckets.a.items[0];
  f.audit = () => auditDocuments(f.documents, f.baseline, f.map);
  return f;
}

test('놀이 파일: 정상 통과, 미분류 bucket 실패', () => {
  const f = playFixture();
  assert.equal(f.audit().ok, true);
  f.documents[1].value.buckets.b = { next: 2, items: [{ n: 1, text: '확인해요.' }] };
  assert.ok(f.audit().errors.some((e) => e.key === '/buckets/b/items/0/text' && e.error.startsWith('미분류 bucket')));
});

test('놀이 파일: 가운데점/화살표 주입 실패', () => {
  for (const rule of ['dot', 'arrow']) {
    const f = playFixture(); f.item.text = mutations[rule];
    const result = f.audit();
    assert.equal(result.ok, false, rule);
    assert.ok(result.regressions.some((v) => v.file === PACK && v.rule === rule), rule);
  }
});

test('놀이 파일: 지도에 있는 pack 누락 실패', () => {
  const f = playFixture();
  f.map.files['content/ko/_play/y.json'] = { 'a/text': 'sentence' };
  assert.ok(f.audit().errors.some((e) => e.file === 'content/ko/_play/y.json' && e.error.startsWith('놀이 파일 누락')));
});

test('놀이 파일: 상한까지 통과, 상한 초과 실패', () => {
  const f = playFixture(); f.item.text = '친구·동료와 이야기해요.';
  f.map.caps = [{ file: PACK, bucket: 'a', field: 'text', rule: 'dot', count: 1 }];
  assert.equal(f.audit().ok, true);
  f.item.text = '친구·동료·가족과 이야기해요.';
  const result = f.audit();
  assert.equal(result.ok, false);
  assert.ok(result.regressions.some((v) => v.rule === 'dot' && v.count === 2 && v.cap === 1));
});

test('놀이 파일: 오탐 등록은 file+key+rule+문구가 모두 같을 때만 통과', () => {
  const setup = () => {
    const f = playFixture(); f.item.text = '친구·동료와 이야기해요.';
    f.hit = { file: PACK, key: '/buckets/a/items/0/text', rule: 'dot', text: f.item.text, why: 'test' };
    f.map.falseHits = [f.hit];
    return f;
  };
  assert.equal(setup().audit().ok, true);
  for (const [field, value] of [['key', '/buckets/a/items/1/text'], ['rule', 'arrow'], ['text', '친구·동료와 이야기해요']]) {
    const f = setup(); f.hit[field] = value;
    const result = f.audit();
    assert.equal(result.ok, false, field);
    assert.ok(result.reductions.includes(f.hit), `${field}: 쓰이지 않는 등록 보고`);
  }
  const changed = setup(); changed.item.text = '친구·가족과 이야기해요.';
  assert.equal(changed.audit().ok, false);
  for (const mutate of [(h) => { h.why = ' '; }, (h) => { h.rule = 'oops'; }, (h) => { h.file = 'content/ko/_play/y.json'; }]) {
    const f = setup(); mutate(f.hit);
    assert.throws(() => f.audit(), /오탐 등록 오류/);
  }
  const twice = setup(); twice.map.falseHits.push({ ...twice.hit });
  assert.throws(() => twice.audit(), /오탐 등록 오류/);
});

test('실제 전량: 완전 분류, 기준선 증가 없음, 새 파일 LF', () => {
  const r = audit(readDocuments(), source);
  assert.equal(r.ok, true, JSON.stringify({ errors: r.errors, regressions: r.regressions }));
  assert.equal(r.counts.classified, r.counts.leaves);
  assert.ok(r.counts.files > 2);
  assert.ok(r.counts.sentence > 0 && r.counts.label > 0 && r.counts.metadata > 0);
  for (const name of ['copy-plain.mjs', 'copy-plain.test.mjs', 'copy-plain.baseline.json', 'copy-plain.play.json']) {
    assert.equal(readFileSync(join(ROOT, 'tools', name)).includes(13), false, name);
  }
});

test('CLI 실제 종료 코드: 통과 0 / 위반 주입 1 / 미지원 옵션 2', () => {
  const cli = join(ROOT, 'tools/copy-plain.mjs');
  const good = spawnSync(process.execPath, [cli, '--json'], { encoding: 'utf8', maxBuffer: 16 * 1024 * 1024 });
  assert.equal(good.status, 0, good.stderr);
  assert.equal(JSON.parse(good.stdout).ok, true);
  const f = fixture({ copy: mutations.arrow });
  const inline = `import {auditDocuments} from ${JSON.stringify(pathToFileURL(cli).href)};const f=${JSON.stringify(f)};process.exitCode=auditDocuments(f.documents,f.baseline).ok?0:1;`;
  const bad = spawnSync(process.execPath, ['--input-type=module', '-e', inline], { encoding: 'utf8' });
  assert.equal(bad.status, 1, bad.stderr);
  const invalid = spawnSync(process.execPath, [cli, '--pin'], { encoding: 'utf8' });
  assert.equal(invalid.status, 2, invalid.stderr);
});
