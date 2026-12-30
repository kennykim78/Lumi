import { strictKeys } from '../tools/_strict-keys.mjs';
import test from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import { generateDaily } from '../engine/fortune.js';
import { toBand } from '../engine/score.js';
import { inspect, loadBaseline, excused, LIMIT } from '../tools/copy-plain.mjs';
import { orderBlocks, restoreTalkState, framePackReady, talkOffered } from './talkFrame.js';
import { WHO, WORRIES, WHEN, READY, SLIPS, presentPackReady, presentSet, presentModel, autoSlip, daySticks, presentKey } from './presentTalk.js';

const disk = path => JSON.parse(readFileSync(new URL('../' + path, import.meta.url), 'utf8'));
const raw = disk('content/ko/_talk/present-talk.json');
// A renamed key has to throw here instead of reading as undefined (silent-read S6).
const pack = strictKeys(raw, Object.keys(raw), 'presentTalk: present-talk.ko'), frame = disk('content/ko/_talk/frame-talk.json');
const daily = (overall, scores) => ({ scores: { overall }, timeline: scores.map((score, i) => ({ slot: ['morning', 'afternoon', 'evening', 'night'][i], score })) });

test('plays are offered in Korean only', () => {
  assert.equal(talkOffered('ko'), true);
  for (const lang of ['vi', 'en', '']) assert.equal(talkOffered(lang), false);
});

test('the pack has every sentence the rules can ask for', () => {
  assert.equal(presentPackReady(pack), true); assert.equal(framePackReady(frame), true);
  assert.equal(presentPackReady({ ...pack, 'best.low': '' }), false); assert.equal(framePackReady(null), false);
  for (const when of [undefined, ...WHEN]) for (const worry of [undefined, ...WORRIES]) for (const who of [undefined, ...WHO]) {
    for (const ready of [undefined, null, ...READY]) for (const value of [daily(80, [40, 50, 90, 60]), daily(30, [20, 30, 25, 10]), null]) {
      const model = presentModel({ when, worry, who, ready }, value);
      const keys = [model.opening, model.answer, model.why, model.best, model.reason, model.rest, model.todo, ...(model.word || []),
        ...SLIPS.map(n => `slip.${n}.${model.use}`), ...model.bars.map(row => `slot.${row.slot}`)];
      for (const key of keys.filter(Boolean)) assert.equal(typeof pack[key], 'string', key);
    }
  }
});

test('every new sentence is classified and passes the plain copy rules', () => {
  const { files, lexicon, exceptions } = loadBaseline();
  for (const [name, value] of [['present-talk', pack], ['frame-talk', frame]]) {
    const kinds = files[`content/ko/_talk/${name}.json`];
    for (const [key, sentence] of Object.entries(value)) {
      const kind = kinds[`/${key}`];
      assert.ok(kind === 'sentence' || kind === 'label', `${name} ${key} is not classified`);
      const hits = inspect(sentence, kind, lexicon).filter(hit => !excused(exceptions, `content/ko/_talk/${name}.json`, `/${key}`, hit.rule, sentence));
      assert.deepEqual(hits, [], `${name} ${key}`);
    }
  }
});

test('good-time lines follow the calculated numbers', () => {
  for (const [scores, best] of [[[90, 40, 50, 60], 'best.am'], [[40, 90, 50, 60], 'best.pm'], [[40, 50, 90, 60], 'best.eve'], [[40, 50, 60, 90], 'best.night'], [[10, 20, 30, 15], 'best.low']]) {
    const model = presentModel({}, daily(70, scores));
    assert.equal(model.best, best);
    assert.equal(model.bars.filter(row => row.best).length, 1);
    assert.equal(model.bars.find(row => row.best).score, Math.max(...scores));
  }
  assert.equal(presentModel({ when: 'am' }, daily(20, [50, 50, 50, 50])).answer, 'answer.care');
  assert.equal(presentModel({ when: 'am' }, daily(90, [50, 50, 50, 50])).answer, 'answer.am');
  for (const overall of [20, 55, 90]) assert.equal(presentModel({}, daily(overall, [1, 2, 3, 4])).opening, `opening.${toBand(overall)}`);
  const none = presentModel({}, null);
  assert.deepEqual([none.opening, none.best, none.bars.length], [null, null, 0]);
});

test('answers never change the numbers of the real daily result', () => {
  const fortune = Object.fromEntries([['fragments', 'fortune'], ['actions', 'actions'], ['lucky', 'lucky'], ['chemistry', 'chemistry'], ['timeline', 'timeline']]
    .map(([key, name]) => [key, disk(`content/ko/${name}.json`)]));
  const value = generateDaily({ birth: '1990-05-17', hour: 10, mode: 'general' }, '2026-12-22', fortune);
  assert.equal(value.timeline.length, 4);
  const bars = JSON.stringify(presentModel({}, value).bars);
  for (const when of WHEN) for (const ready of READY) assert.equal(JSON.stringify(presentModel({ when, ready }, value).bars), bars);
});

test('question set and seeded slip are stable for a day', () => {
  assert.notEqual(presentSet('2026-12-22'), presentSet('2026-12-23'));
  assert.equal(presentSet('2026-12-22'), presentSet('2026-12-22'));
  for (let day = 1; day < 29; day += 1) {
    const when = `2026-12-${String(day).padStart(2, '0')}`, n = autoSlip('1990-05-17', when);
    assert.ok(SLIPS.includes(n)); assert.equal(autoSlip('1990-05-17', when), n);
    const sticks = daySticks('1990-05-17', when);
    assert.equal(new Set(sticks).size, 3); assert.ok(sticks.every(stick => SLIPS.includes(stick)));
    assert.deepEqual(daySticks('1990-05-17', when), sticks);
  }
});

test('sticks walk through all slips, three a day, with no repeat on the next day', () => {
  assert.equal(SLIPS.length, 21);
  const date = i => new Date(Date.UTC(2026, 11, 1 + i)).toISOString().slice(0, 10);
  const orders = new Set();
  for (const birth of ['1990-05-17', '1975-01-02', '2001-11-30']) {
    const days = Array.from({ length: 60 }, (_, i) => daySticks(birth, date(i)));
    orders.add(JSON.stringify(days.slice(0, 7)));
    for (let i = 0; i < days.length; i += 1) {
      if (i) assert.ok(days[i].every(n => !days[i - 1].includes(n)), `${birth} ${date(i)}`);
      assert.ok(days[i].includes(autoSlip(birth, date(i))));
      if (i + 7 < days.length) assert.deepEqual(days[i + 7], days[i]);
    }
    // Any seven days in one turn of the order show every slip once.
    const turns = [0, 1, 2, 3, 4, 5, 6].filter(from => new Set(days.slice(from, from + 7).flat()).size === 21);
    assert.ok(turns.length > 0, birth);
  }
  assert.equal(orders.size, 3);
});

test('a slip number saved before the slips grew keeps its sentence', () => {
  assert.equal(pack['slip.1.text'], '첫 문장에 결론을 말해 보세요');
  const play = { steps: [], tool: { values: SLIPS } };
  for (const pick of [1, 7, 21]) assert.equal(restoreTalkState({ pick, view: 'result' }, play).pick, pick);
});

test('a tone never moves a block; the to-do and the last line close the result', () => {
  const blocks = ['answer', 'why', 'todo', 'word', 'use'].map(k => ({ k }));
  assert.deepEqual(orderBlocks(blocks).map(block => block.k), ['answer', 'why', 'word', 'use', 'todo', 'last']);
});

test('a damaged saved record falls back to a safe place', () => {
  const play = { steps: [{ id: 'who', kind: 'choice', options: [{ value: 'boss' }] }, { id: 'size', kind: 'slider', min: 1, max: 5 },
    { id: 'ready', kind: 'choice', skip: true, options: [{ value: 'yes' }] }], tool: { values: SLIPS } };
  assert.deepEqual(restoreTalkState(null, play), { at: 0, answers: {}, pick: null, view: 'chat', will: false });
  assert.deepEqual(restoreTalkState({ at: 99, answers: { who: null, size: 9, ready: null, x: 1 }, pick: 22, view: 'result', will: 1 }, play),
    { at: 3, answers: { ready: null }, pick: null, view: 'chat', will: false });
  assert.deepEqual(restoreTalkState({ at: 2, answers: { who: 'boss', size: 3 }, pick: 2, view: 'result', will: true }, play),
    { at: 2, answers: { who: 'boss', size: 3 }, pick: 2, view: 'result', will: true });
});

// Source: .Lumi_doc/yeona-plan-integrated.html section 5, example 2 (company presentation).
test('plan example 2: its answers give its sentences', () => {
  let date = null;
  for (let day = 1; day <= 14 && !date; day += 1) {
    const d = `2026-12-${String(day).padStart(2, '0')}`;
    if (presentKey('answer.pm', d) === 'answer.pm') date = d;
  }
  const say = key => pack[presentKey(key, date)];
  const model = presentModel({ who: 'boss', worry: 'ask', ready: 'yes', when: 'pm' }, daily(55, [40, 60, 50, 30]));
  assert.equal(say(model.answer), '오후 발표는 준비한 만큼은 충분히 전해지는 날이에요.');
  assert.deepEqual(model.word.map(say), ['질문이 걱정이라고 하셨어요.', '상사의 질문은 대부분 숫자와 근거를 묻습니다.',
    '모르는 것은 「확인해서 오늘 안에 알려 드리겠습니다」라고 말해도 괜찮아요.']);
  assert.equal(pack.slipLead.replace('{slip}', pack['slip.4.text']), '뽑은 쪽지는 「어려운 말 뒤에는 예를 하나 들어요」예요.');
  assert.equal(say(model.todo), '발표 전에 첫 문장과 마지막 문장만 소리 내서 한 번 말해 보세요. 3분이면 됩니다.');
  assert.equal(pack['slip.4.quick'], '어려운 낱말 하나만 쉬운 말로 바꿔 말하세요.');
  assert.equal(say('word.ask.guest'), '손님 질문은 쓰임새를 묻는 경우가 많아요.');
  assert.equal(pack['slip.4.use'], '발표에서 가장 어려운 낱말 하나를 골라, 그 뒤에 실제 예를 한 문장 붙여 두세요.');
  assert.equal(say(model.best), '오늘은 오후에 말하는 기운이 좋은 날이에요.');
  assert.equal(say(model.rest), '다만 준비가 반쯤이라고 하셨으니, 모든 것을 다 말하려 하기보다 꼭 전할 것 하나에 힘을 주는 편이 좋습니다.');
});

test('the copy check excuses only the recorded sentences, the three plan sentences Kenny had put in among them', () => {
  const { exceptions, lexicon } = loadBaseline();
  const file = 'content/ko/_talk/present-talk.json';
  const planSource = 'Kenny 12/23 16:58 「기획 그대로 넣기」';
  const plan = exceptions.filter(e => e.file === file && e.source === planSource);
  assert.deepEqual(plan.map(e => [e.file, e.key, e.rule, e.text]), [
    [file, '/slip.4.use', 'length', pack['slip.4.use']],
    [file, '/best.pm', 'metaphor', pack['best.pm']],
    [file, '/rest.ready', 'length', pack['rest.ready']],
  ]);
  // Every other exception is listed one by one with the record it rests on; a new one has to be added here too.
  const mock = 'Kenny 12/23 23:2x mock words as written + 12/24 00:00 implement recommendations';
  const drawn = 'Drawn in approved-mocks 2200_result-today.html; Kenny 12/23 23:2x item 2';
  const stage6 = 'Drawn in approved-mocks 2203_mock-stage6.html; APPROVED_DESIGNS frozen mock';
  const week = 'Drawn in approved-mocks 0040_result-company.html, 0040_result-school.html (drawn dates as {care}/{good}); APPROVED_DESIGNS frozen mock';
  const air = 'Drawn in approved-mocks 2200_charts.html; APPROVED_DESIGNS frozen mock';
  const page1 = 'approved-mocks 2026-12-24-1130_page1-decide-focus.html as written; APPROVED_DESIGNS page 1';
  // 12/24 page 2 (협업, 회사 사람), approved as written.
  const p1Source = 'Approved page approved-mocks/2026-12-24-p1-today-tools.html';
  const page2Source = 'Approved page approved-mocks/2026-12-24-1130_page2-collab-coworker.html; APPROVED_DESIGNS 12/24 ~11:30/11:43';
  const page2 = [
    ['coworker-talk.json', 'metaphor', [
      '/big.elements.both.0', '/big.elements.both.1', '/big.elements.them.0', '/big.elements.them.1',
      '/big.elements.me.0', '/big.elements.me.1', '/big.elements.none.0', '/big.elements.none.1',
      '/big.saju.gg.0', '/big.saju.gg.1', '/big.saju.gn.0', '/big.saju.gn.1', '/big.saju.ng.0', '/big.saju.ng.1',
      '/big.saju.mixed.1', '/big.monthYear.gg.0', '/big.monthYear.gg.1', '/big.monthYear.nn.0',
      '/big.monthYear.nn.1', '/big.monthYear.cc.0', '/big.monthYear.gn.0', '/big.monthYear.gn.1',
      '/big.monthYear.ng.0', '/big.monthYear.ng.1', '/big.monthYear.cn.0', '/big.monthYear.cn.1',
      '/big.monthYear.nc.0', '/big.monthYear.nc.1', '/big.monthYear.mixed.0', '/big.monthYear.mixed.1',
      '/why.saju.1', '/why.monthYear.0', '/why.monthYear.1', '/cap.monthYear.nn.0', '/cap.monthYear.other.0',
      '/cap.monthYear.other.1', '/gap.half.both', '/gap.half.them', '/gap.half.me', '/gap.half.none',
      '/gap.theirs', '/gap.theirs.none', '/gap.mine', '/gap.mine.none']],
    ['coworker-talk.json', 'length', [
      '/cap.elements.1', '/cap.numbers.diff.1', '/cap.monthYear.other.1', '/cap.star.diff.0']],
    ['coworker-talk.json', 'ending', ['/gap.theirs', '/gap.mine']],
  ];
  // 12/24 page 3 (연인), approved as written; the drawn names became {them} and 「나」 or {me}.
  const page3Source = 'Approved page approved-mocks/2026-12-24-1130_page3-lover.html; APPROVED_DESIGNS 12/24 ~11:30/11:43';
  const feelings = ['caution.good', 'caution.normal', 'good.caution', 'good.normal', 'normal.caution', 'normal.good'];
  const page3 = [
    ['length', [...feelings.flatMap(pair => ['', '.b', '.named', '.b.named'].map(end => `/feel.${pair}${end}`)),
      '/stair.line.same.named', '/stair.line.same.first.named', '/wheels.line', '/wheels.line.named']],
    ['metaphor', ['/need.both', '/stair.line.same', '/stair.line.same.named', '/stair.line.same.first.named',
      '/why.monthYear.first', '/why.monthYear.from']],
    ['ending', ['/pair.tag.waitGo', '/stair.title.named', '/stair.title.up.named']],
  ];
  // 12/24 P3: the sentence sent to a friend and one line of what is not sent, as drawn.
  const keepDrawn = 'Drawn in approved-mocks 2026-12-24-p3-keep-share.html; ';
  const keepLine = keepDrawn + '12-21 plan line 551; APPROVED_DESIGNS P3 (all recommendations)';
  const keepShown = keepDrawn + 'APPROVED_DESIGNS P3 (all recommendations)';
  const byRow = (a, b) => (a.join() < b.join() ? -1 : 1);
  assert.deepEqual(exceptions.filter(e => !plan.includes(e)).map(e => [e.file.replace('content/ko/_talk/', ''), e.key, e.rule, e.source]).sort(byRow), [
    ['present-talk.json', '/chart.week.say', 'length', week],
    ['present-talk.json', '/chart.week.say.help', 'length', 'Drawn in approved-mocks 2200_result-today.html; read first when the slip tag says so (2026-12-24-p5-group-parts.html part 5)'],
    ['present-talk.json', '/chart.star.air', 'metaphor', air],
    ['friend-result.json', '/result.big', 'metaphor', mock],
    ['friend-result.json', '/need.title', 'metaphor', mock],
    ['friend-result.json', '/need.both', 'metaphor', mock],
    ['friend-result.json', '/stair.line.same', 'metaphor', mock],
    ['friend-result.json', '/arrows.title', 'metaphor', mock],
    ['friend-result.json', '/arrows.line', 'metaphor', mock],
    ['decide-talk.json', '/result.fold.person', 'length', page1],
    ...['has', 'none'].flatMap(kind => ['wood', 'fire', 'earth', 'metal', 'water']
      .map(element => ['work-days.json', `/day.elements.${kind}.${element}`, 'metaphor', page1])),
    ['work-days.json', '/day.week.one', 'length', page1],
    ['work-days.json', '/day.week.many', 'length', page1],
    ['today-talk.json', '/chart.week.say', 'length', drawn],
    ['today-talk.json', '/chart.week.say.care', 'length', 'Drawn in approved-mocks 0040_result-company.html, 0040_result-school.html; read first when the to-do tag says so (2026-12-24-todo-tags.html)'],
    ['coworker-talk.json', '/question.rel', 'metaphor', stage6],
    ['decide-talk.json', '/chart.week.say', 'length', week],
    ['focus-talk.json', '/chart.week.say', 'length', week],
    ['school-result.json', '/chart.week.say', 'length', week],
    ['project-talk.json', '/question.stage', 'ending', stage6],
    ['schoolmate-talk.json', '/note.near.go.0', 'ending', stage6],
    ['schoolmate-talk.json', '/note.near.go.0', 'metaphor', stage6],
    ['schoolmate-talk.json', '/note.near.go.1', 'ending', stage6],
    ['schoolmate-talk.json', '/note.near.go.2', 'ending', stage6],
    ['schoolmate-talk.json', '/note.near.wait.0', 'ending', stage6],
    ['schoolmate-talk.json', '/note.near.wait.1', 'ending', stage6],
    ['schoolmate-talk.json', '/note.near.wait.2', 'ending', stage6],
    ['schoolmate-talk.json', '/note.far.go.0', 'ending', stage6],
    ['schoolmate-talk.json', '/note.far.go.1', 'ending', stage6],
    ['schoolmate-talk.json', '/note.far.go.2', 'ending', stage6],
    ['schoolmate-talk.json', '/note.far.wait.0', 'ending', stage6],
    ['schoolmate-talk.json', '/note.far.wait.1', 'ending', stage6],
    ['schoolmate-talk.json', '/note.far.wait.2', 'ending', stage6],
    // 12/24 lane result packs: the same approved mock words on the other talks.
    ['decide-talk.json', '/chart.star.air', 'metaphor', air],
    ['focus-talk.json', '/chart.star.air', 'metaphor', air],
    ['collab-talk.json', '/chart.week.say', 'length', week],
    ['collab-talk.json', '/chart.star.air', 'metaphor', air],
    ['friend-result.json', '/star.air', 'metaphor', air],
    ['today-talk.json', '/chart.star.air', 'metaphor', air],
    ['today-talk.json', '/auto.done', 'length', 'Kenny 12/24 ~14:30 approved the 17 today lines as written; APPROVED_DESIGNS, yeonalanec/REPORT section 12/24 15:1x'],
    ['schoolmate-talk.json', '/result.methodMore', 'length', 'Drawn in approved-mocks/2026-12-24-0040_result-school.html; Kenny 12/24 09:27 item 1'],
    ...page2.flatMap(([file, rule, keys]) => keys.map(key => [file, key, rule, page2Source])),
    ...page3.flatMap(([rule, keys]) => keys.map(key => ['lover-talk.json', key, rule, page3Source])),
    // 12/26 moving to a new phone: two drawn sentences.
    ...['/move/codeIntro', '/move/enterIntro'].map(key => ['i18n/ko.json', key, 'length',
      'Approved drawing drafts/2026-12-26-move-to-new-phone.html (Kenny 12/26: build as drawn)']),
    ['keep.json', '/send.message', 'ending', keepLine],
    ['keep.json', '/send.notCard', 'metaphor', keepShown],
    // 12/25: the Korean privacy text and contact details, put in as Kenny approved them.
    ...['dot', 'length']
      .map(rule => ['content/ko/legal.json', '/privacy/sections/0/body', rule, "Kenny 12/25 decision 1, 12:20 answer 2 (item 11) and 23:2x choice dialog (invited person's birth date) + 12/26 23:1x choice dialog (moving to a new phone) + 12/27 08:2x choice dialog (room record on the phone) + 12/28 choice dialog (usage and error records) + 12/30 K-043 (app push messages): privacy text approved as written"]),
    ['content/ko/legal.json', '/privacy/sections/3/body', 'length', 'Kenny 12/25 decision 1 and the 1-year sentence + 12/26 23:1x choice dialog (moving to a new phone) + 12/29 privacy line (unanswered invites) + 12/30 K-043 (app push messages): privacy text approved as written'],
    ['content/ko/legal.json', '/privacy/sections/5/body', 'length', 'Kenny 12/26 23:1x choice dialog (moving to a new phone): privacy text approved as written'],
    ...['/privacy/sections/7/body', '/terms/sections/5/body'].flatMap(key => ['ending', 'length']
      .map(rule => ['content/ko/legal.json', key, rule, 'Kenny 12/30 K-042: business name only, no personal name'])),
    // 12/24 P1 day tools, approved as written (17:55).
    ['p1-tools.json', '/pendulum/why', 'length', p1Source],
    ...['/crystal/colors/0/words/1/light', '/crystal/colors/0/words/1/heavy', '/wheel/spins/15/todo']
      .map(key => ['p1-tools.json', key, 'metaphor', `${p1Source}; a real window, not a figure`]),
  ].sort(byRow));
  for (const e of exceptions) {
    assert.equal(excused(exceptions, e.file, e.key, e.rule, e.text), true);
    assert.equal(excused(exceptions, e.file, e.key, e.rule, e.text + ' '), false);
    assert.equal(excused(exceptions, e.file, '/other', e.rule, e.text), false);
  }
  assert.equal(LIMIT, 45);
  assert.ok(inspect(pack['best.pm'], 'sentence', lexicon).some(hit => hit.rule === 'metaphor'));
});
