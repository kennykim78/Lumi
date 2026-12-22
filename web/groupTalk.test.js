// Pure rules and exact positive/neutral question review. Does not assess real personalities.
import test from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import { MOODS, GROUP_KINDS, QUESTIONS, groupPackReady, kindOrder, nextQuestion, sajuAnswer, sameGuess, tally } from './groupTalk.js';
import { loadGroupTalkPack, _resetV2Cache } from './v2Pack.js';
const pack = JSON.parse(readFileSync(new URL('../content/ko/_talk/group-talk.json', import.meta.url), 'utf8'));
const members = ['wood', 'fire', 'earth', 'metal', 'water'].map((element, i) => ({ id: String(i), element, birth: '1990-05-17' }));

test('moods recommend same answers for coworkers, odd for loud, praise otherwise', () => {
  assert.deepEqual(MOODS, ['calm', 'easy', 'loud', 'new']);
  for (const [mood, kind] of [['new', 'same'], ['loud', 'odd'], ['calm', 'praise'], ['easy', 'praise'], [null, 'praise']]) {
    const order = kindOrder(mood); assert.equal(order[0].kind, kind);
    assert.deepEqual(new Set(order.map(o => o.kind)), new Set(GROUP_KINDS));
    assert.equal(order.filter(o => o.recommended).length, 1);
  }
});
test('calm praise once; kinds advance independently without mutating the state', () => {
  const state = Object.freeze({ mood: 'calm', turns: Object.freeze({}) });
  const calm = nextQuestion(state, 'praise', pack); assert.equal(calm.question.key, 'q.praise.calm');
  const first = nextQuestion(calm.state, 'praise', pack); assert.equal(first.question.key, 'q.praise.0');
  const habit = nextQuestion(first.state, 'habit', pack); assert.equal(habit.question.key, 'q.habit.0');
  assert.equal(nextQuestion(habit.state, 'praise', pack).question.key, 'q.praise.1');
  assert.equal(nextQuestion({ turns: { odd: 8 } }, 'odd', pack).question.key, 'q.odd.0');
  assert.equal(nextQuestion(state, 'unsafe', pack), null);
});
test('saju rank: question element order, roster tie, no repeat until all eligible used', () => {
  const q = nextQuestion({}, 'praise', pack).question;
  const roster = [...members, { id: 'missing', element: 'wood' }, { id: 'wood2', birth: '1995-01-01', element: 'wood' }];
  let used = [];
  for (const expected of ['0', 'wood2', '3', '4', '2', '1']) {
    const id = sajuAnswer(roster, q, used); assert.equal(id, expected); used.push(id);
  }
  assert.equal(sajuAnswer(roster, q, used), '0');
  assert.equal(sajuAnswer([members[0], roster[5]], q), null);
  assert.equal(sajuAnswer(roster, { ...q, kind: 'same' }), null);
});
test('same-answer guesses use engine element tally, deterministic ties and no member identities', () => {
  const q = nextQuestion({}, 'same', pack).question;
  assert.equal(sameGuess([members[4], { ...members[4], id: 'water2' }, members[0]], q), 0);
  assert.equal(sameGuess([members[0], members[0], members[4]], q), 1);
  assert.equal(sameGuess(members, q), 1); // topElementTally ties choose earth alphabetically.
  assert.equal(sameGuess([...members].reverse(), q), 1);
  assert.equal(sameGuess([members[0]], q), null);
  assert.equal(sameGuess([], q), null);
  assert.deepEqual(tally({ results: [{ match: true }, { match: false }, { match: true }] }), { round: 3, same: 2 });
  assert.deepEqual(tally(), { round: 0, same: 0 });
});
test('every question has an exact, manually reviewed positive or neutral wording', () => {
  // Exact approved set: any new or edited question requires a fresh semantic review.
  const reviewed = {
    'praise.calm': '함께 있으면 마음이 편해지는 사람은 누구일까요?',
    'praise.0': '길을 찾을 때 먼저 지도를 펼 사람은 누구일까요?',
    'praise.1': '모임 날짜를 잘 챙겨 줄 사람은 누구일까요?',
    'praise.2': '힘든 날 웃게 해 줄 사람은 누구일까요?',
    'praise.3': '고민을 끝까지 들어 줄 사람은 누구일까요?',
    'praise.4': '새로운 것을 시작할 때 먼저 응원해 줄 사람은 누구일까요?',
    'praise.5': '약속 시간을 잘 지킬 것 같은 사람은 누구일까요?',
    'praise.6': '분위기를 밝게 만들어 줄 사람은 누구일까요?',
    'praise.7': '작은 변화도 잘 알아봐 줄 사람은 누구일까요?',
    'habit.0': '음식이 나오면 먼저 사진을 찍을 사람은 누구일까요?',
    'habit.1': '노래방에서 첫 곡을 먼저 고를 사람은 누구일까요?',
    'habit.2': '단체 사진을 찍자고 먼저 말할 사람은 누구일까요?',
    'habit.3': '식당을 고를 때 미리 찾아보고 올 사람은 누구일까요?',
    'habit.4': '새로 생긴 가게에 먼저 가 보자고 할 사람은 누구일까요?',
    'habit.5': '재미있었던 이야기를 오래 기억해 줄 사람은 누구일까요?',
    'habit.6': '게임 규칙을 먼저 설명해 줄 사람은 누구일까요?',
    'habit.7': '모임이 끝난 뒤에 잘 들어갔는지 물어볼 사람은 누구일까요?',
    'odd.0': '무인도에서 함께 지낼 집을 지을 사람은 누구일까요?',
    'odd.1': '하루 동안 강아지가 된다면 잘 어울릴 사람은 누구일까요?',
    'odd.2': '갑자기 여행 안내를 맡아도 잘할 사람은 누구일까요?',
    'odd.3': '하루 동안 방송 진행자가 된다면 잘 어울릴 사람은 누구일까요?',
    'odd.4': '동화 속 마을에 산다면 이야기를 들려줄 사람은 누구일까요?',
    'odd.5': '우주여행을 간다면 짐을 가장 잘 챙길 사람은 누구일까요?',
    'odd.6': '작은 가게를 연다면 손님을 반갑게 맞을 사람은 누구일까요?',
    'odd.7': '숲속에서 길을 잃은 다람쥐를 만난다면 잘 도와줄 사람은 누구일까요?',
    'same.0': '쉬러 간다면 바다와 산 가운데 어디가 더 좋아요?',
    'same.1': '아침과 밤 가운데 언제 더 활동하기 좋아요?',
    'same.2': '영화를 본다면 웃긴 영화와 감동적인 영화 가운데 어느 쪽이 좋아요?',
    'same.3': '여행을 갈 때 계획을 세우는 것과 그때그때 정하는 것 가운데 어느 쪽이 좋아요?',
    'same.4': '비 오는 날에는 집에 있는 것과 밖에 나가는 것 가운데 어느 쪽이 좋아요?',
    'same.5': '만나면 걸으면서 이야기하는 것과 앉아서 이야기하는 것 가운데 어느 쪽이 좋아요?',
    'same.6': '간식을 고른다면 단것과 짭짤한 것 가운데 어느 쪽이 좋아요?',
    'same.7': '함께 논다면 몸을 움직이는 놀이와 앉아서 하는 놀이 가운데 어느 쪽이 좋아요?',
  };
  const actual = Object.fromEntries(Object.entries(pack).filter(([k]) => k.startsWith('q.') && k.endsWith('.text')).map(([k, v]) => [k.slice(2, -5), v]));
  assert.deepEqual(actual, reviewed, 'Unreviewed question: manual positive/neutral review required');
  assert.equal(Object.keys(reviewed).length, Object.values(QUESTIONS).flat().length);
  assert.equal(groupPackReady(pack), true);
  // P1 pair keys have their own fail-closed gate; the original group stays usable without them.
  for (const key of Object.keys(pack).filter(key => !key.startsWith('pair.'))) { const incomplete = { ...pack }; delete incomplete[key]; assert.equal(groupPackReady(incomplete), false, key); }
  assert.equal(groupPackReady({ ...pack, 'q.same.0.guess.water': '' }), false);
  assert.equal(groupPackReady({ ...pack, 'q.praise.0.element': 7 }), false);
  assert.equal(groupPackReady({ ...pack, 'q.praise.0.element': 'wood,wood,earth,fire,water' }), false);
  for (const [key, value] of Object.entries(pack)) if (!key.endsWith('.element') && !key.includes('.guess.')) {
    assert.doesNotMatch(value, /·|\{(?:name|nickname|member)\}/, key);
  }
});
test('group pack: separate locale caches, failure retries, no room data in requests', async () => {
  const original = globalThis.fetch; const requests = [];
  try {
    _resetV2Cache(); globalThis.fetch = async (url, options) => { requests.push({ url: String(url), options }); return { ok: true, json: async () => JSON.parse(readFileSync(url, 'utf8')) }; };
    const a = loadGroupTalkPack('ko'), b = loadGroupTalkPack('vi'); assert.notEqual(a, b); assert.deepEqual(await a, pack);
    assert.equal(groupPackReady(await b), true); assert.notDeepEqual(await b, pack);
    assert.equal(loadGroupTalkPack('vi'), b); assert.equal(loadGroupTalkPack('ko'), a);
    assert.equal(requests.length, 2); assert.ok(requests[0].url.endsWith('/content/ko/_talk/group-talk.json'));
    assert.ok(requests[1].url.endsWith('/content/vi/_talk/group-talk.json'));
    for (const request of requests) { assert.equal(request.options.body, undefined); assert.equal(new URL(request.url).search, ''); }
    _resetV2Cache(); globalThis.fetch = async () => ({ ok: false }); assert.equal(await loadGroupTalkPack('ko'), null);
    globalThis.fetch = async () => ({ ok: true, json: async () => pack }); assert.deepEqual(await loadGroupTalkPack('ko'), pack);
  } finally { globalThis.fetch = original; _resetV2Cache(); }
});
