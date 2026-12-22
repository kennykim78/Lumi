// Observes actual app context builders + HTML strings, with file-backed packs.
// Does not observe browser layout, navigation, clipboard permissions or a live server.
import test from 'node:test';
import {beforeDayRotationSource} from './0543-day-rotation.mjs';
import assert from 'node:assert/strict';
import { beforeDeleteAllCopy } from './0519-ko-delete-all-copy.mjs';
import { readFileSync } from 'node:fs';
import { beforeKoNameless } from './0509-ko-nameless.mjs';
import { beforeViPartnerSentences, partnerSentences, partnerSentencesHash } from './0507-vi-partner-sentences.mjs';
import { beforeViReportDisplay, reportDisplay } from './0506-vi-report-display.mjs';
import { reportSentencePair } from '../../web/reportNames.js';
import { applyLocaleText } from '../../web/localeText.js';
import { pickActionMentCell } from '../../web/actionMent.js';
import { hashSeed } from '../../engine/seed.js';
import { toBand } from '../../engine/score.js';
import { personFromRaw } from '../../engine/person.js';
import { generatePairwise } from '../../engine/relationship.js';
import { friendHtml } from '../../web/screens/friend.js';
import { datingHtml } from '../../web/screens/dating.js';
import { installEnv } from './0278-walk.mjs';
import { initI18n, t } from '../../web/i18nClient.js';

const read = file => readFileSync(new URL('../../' + file, import.meta.url), 'utf8');
const app = read('web/app.js');
const before = beforeViPartnerSentences('web/app.js', app);
const json = file => JSON.parse(read(file));
const birth = '1992-07-16';
const self = personFromRaw({ id: 'anon_self-1234', birth: '1990-05-17' });
const argsFor = partner => ({ score: 71, sortedKey: [self.id, partner.id].sort().join('|'), ctx: '2026-12-18', partnerName: partner.nickname, partner });

function declaration(source, name) {
  const at = source.indexOf(`function ${name}(`);
  assert.ok(at >= 0, 'missing app function: ' + name);
  const end = source.indexOf('\n}', at);
  assert.ok(end > at, 'missing function end: ' + name);
  return source.slice(source.slice(at - 6, at) === 'async ' ? at - 6 : at, end + 2);
}

async function builders(locale, { source = app, knownPeople = [], cell } = {}) {
  installEnv();
  await initI18n(locale);
  const pack = json(`content/${locale}/scenario.json`);
  if (cell) pack.friend = { ...pack.friend, ment: [cell], mentWhen: [] };
  const dependencies = {
    t, getLanguage: () => locale, getAnonId: () => self.id,
    getSelfName: () => '', selfDisplayName: () => t('me'), listPeople: () => knownPeople,
    reportSentencePair, applyLocaleText, pickActionMentCell, hashSeed, toBand,
    loadScenarioPack: async () => pack, personFromRaw, generatePairwise,
    todayStr: () => '2026-12-18', memo: (_key, compute) => compute(),
    // Unrelated detail header/history/chart dependencies are fixed for context comparisons.
    personInitial: name => name.slice(0, 1), personRelationLabel: relation => relation,
    zodiacIndex: () => 0, historyPointsFor: () => [], historyNames: person => [person.nickname].filter(Boolean),sparkline: () => '',
    personSparkTrendKey: () => '', listHistory: () => [], coupleLinkFor: id => '#/couple?p=' + id,
    dateChemiRows: () => ({ rows: [], publicRows: [], lockedCount: 0 }),
  };
  const names = ['reportNameLabels', 'sentencePersonName', 'fillMentName', 'resolveMentText',
    'isStubOnly', 'pickMentField', 'actionMentCellFor', 'splitTitleBody', 'pickSeededLine',
    'bandLinePick', 'buildFriendCtx', 'buildPersonDetailCtx', 'buildDatingCtx'];
  if (source.includes('function partnerSentenceName(')) names.push('partnerSentenceName');
  return Function(...Object.keys(dependencies), names.map(name => declaration(source, name)).join('\n')
    + '\nreturn { buildFriendCtx, buildPersonDetailCtx, buildDatingCtx };')(...Object.values(dependencies));
}

test('0507 reverses all seven exact hunks, composes with 0506, rejects unknown edits and preserves LF', () => {
  // Job 54 edits one of these lines; this lock is about the sources before it.
  const layered = beforeKoNameless('web/app.js', app);
  assert.ok(partnerSentences.files['web/app.js'].reverse.length >= 7);
  assert.equal(partnerSentencesHash(before), reportDisplay.files['web/app.js'].afterSha256);
  assert.equal(beforeViPartnerSentences('web/app.js', before), before);
  assert.equal(partnerSentencesHash(beforeViReportDisplay('web/app.js', layered)), reportDisplay.files['web/app.js'].beforeSha256);
  assert.throws(() => beforeViPartnerSentences('web/app.js', layered + ' '), /0507 registered/);
  assert.throws(() => beforeViReportDisplay('web/app.js', layered + ' '), /0506 registered/);
  for (const [next, old] of partnerSentences.files['web/app.js'].reverse) {
    assert.throws(() => beforeViPartnerSentences('web/app.js', layered.replace(next, () => old)), /0507 registered/);
  }
  assert.equal(beforeViPartnerSentences('web/app.js', 'older source', { ifCurrent: true }), 'older source');
  assert.equal(beforeViPartnerSentences('other.js', 'untouched'), 'untouched');
  for (const file of ['web/app.js', 'tools/measure/0506-vi-report-display.mjs',
    'tools/measure/0507-vi-partner-sentences.mjs', 'tools/measure/0507-vi-partner-sentences.test.mjs',
    'tools/measure/fixtures/0507-vi-partner-sentences.json']) assert.doesNotMatch(read(file), /\r/, file);
});

test('0507 Korean content and engine files keep their existing byte locks', () => {
  for (const [file, digest] of Object.entries(partnerSentences.unchanged)) {
    const source = readFileSync(new URL('../../' + file, import.meta.url), 'utf8');
    assert.equal(partnerSentencesHash(beforeDeleteAllCopy(file, beforeDayRotationSource(file, source), { ifCurrent: true })), digest, file);
  }
});

test('38 all vi friend ment cells and both CTAs use the sentence label; header and inputs stay intact', async () => {
  const dict = json('i18n/vi.json');
  const pack = json('content/vi/scenario.json');
  const cells = [...pack.friend.ment, ...pack.friend.mentWhen];
  assert.equal(cells.length, 13);
  const fallbacks = ['', dict.couple.partnerBond, dict.couple.partnerDate, dict.couple.personB, dict.people.anonymous];
  let checked = 0;
  for (const cell of cells) {
    const current = await builders('vi', { cell });
    for (const nickname of fallbacks) {
      const partner = Object.freeze({ id: `p:${birth}:`, birth, nickname });
      const args = argsFor(partner);
      const snapshot = JSON.stringify(args);
      const ctx = await current.buildFriendCtx(args);
      const name = dict.report.names.other;
      const fill = text => text.replace(/\{(?:A|NAME)\}/g, name);
      assert.equal(ctx.ment, fill(cell.line || cell.copy));
      assert.equal(ctx._mentCopy, fill(cell.copy || cell.line));
      assert.equal(ctx.ctaLabel, t('result.friend.cta', { name }));
      assert.equal(ctx.reportCtaLabel, t('result.friend.reportCta', { name }));
      assert.equal(ctx.partnerName, nickname);
      assert.equal(JSON.stringify(args), snapshot);
      const html = friendHtml(ctx);
      assert.ok(html.includes(ctx.ctaLabel));
      assert.ok(html.includes(ctx.reportCtaLabel));
      checked++;
    }
  }
  assert.equal(checked, 65);
  const fallbackCell = { line: 'Gặp {A}.', copy: '' };
  const current = await builders('vi', { cell: fallbackCell });
  const ctx = await current.buildFriendCtx(argsFor({ id: 'saved-empty', birth, nickname: '' }));
  assert.equal(ctx._mentCopy, 'Gặp người ấy.');
});

test('38 explicit and saved fallback-word nicknames survive both entry provenance shapes', async () => {
  for (const nickname of ['Linh', 'Bạn bè', 'Người ấy', 'Chưa có tên', 'Người B', 'A.(B)+', '<An & Bình>']) {
    const saved = Object.freeze({ id: 'saved-person', birth, nickname });
    const current = await builders('vi', { knownPeople: [saved], cell: { line: 'Gặp {A}.', copy: 'Chào {NAME}.' } });
    for (const partner of [saved, { ...saved, id: `p:${birth}:` }, { ...saved, id: `p:${birth}:${nickname}` }]) {
      const ctx = await current.buildFriendCtx(argsFor(partner));
      assert.equal(ctx.ment, `Gặp ${nickname}.`);
      assert.equal(ctx._mentCopy, `Chào ${nickname}.`);
      assert.equal(ctx.ctaLabel, t('result.friend.cta', { name: nickname }));
      assert.equal(ctx.reportCtaLabel, t('result.friend.reportCta', { name: nickname }));
      if (nickname.includes('<')) assert.ok(friendHtml(ctx).includes('&lt;An &amp; Bình&gt;'));
    }
    const typed = await builders('vi', { cell: { line: 'Gặp {A}.' } });
    assert.equal((await typed.buildFriendCtx(argsFor({ ...saved, id: `p:${birth}:${nickname}` }))).ment, `Gặp ${nickname}.`);
  }
});

test('38 both buildFriendCtx callers pass the unchanged partner object; dating has no name interpolation', async () => {
  const calls = [...app.matchAll(/await buildFriendCtx\(\{([\s\S]*?)\n\s*\}\)/g)];
  assert.equal(calls.length, 2);
  for (const [, body] of calls) {
    assert.match(body, /partnerName: rawB\.nickname,/);
    assert.match(body, /partner: pb,/);
  }
  assert.equal(declaration(app, 'buildDatingCtx'), declaration(before, 'buildDatingCtx'));
  for (const locale of ['vi', 'ko']) {
    const current = await builders(locale);
    const old = await builders(locale, { source: before });
    const args = { pairwise: { score: 71, band: 'mid' }, rax: {}, sortedKey: 'a|b', ctx: '2026-12-18' };
    assert.equal(datingHtml(current.buildDatingCtx(args)), datingHtml(old.buildDatingCtx(args)));
    assert.doesNotMatch(current.buildDatingCtx(args).firstLine, /\{(?:name|A|B)\}/);
  }
});

test('39 saved unnamed person detail uses người ấy for the exact reported sentences; saved nicknames are retained', async () => {
  const pack = json('content/vi/scenario.json');
  const cells = pack.friend.ment.filter(cell => cell.line.startsWith('Hãy đề nghị với {A}:'));
  assert.equal(cells.length, 3);
  for (const cell of cells) {
    for (const nickname of ['', 'Chưa có tên', 'Bạn bè', 'Người ấy', 'Linh']) {
      const fresh = Object.freeze({ id: 'saved-person', birth, nickname });
      const snapshot = JSON.stringify(fresh);
      const current = await builders('vi', { cell, knownPeople: [fresh] });
      const ctx = await current.buildPersonDetailCtx(self, fresh, fresh.id, 3, nickname || t('people.anonymous'));
      assert.equal(ctx.signal.ment, cell.line.replace('{A}', nickname || 'người ấy'));
      assert.equal(ctx.header.name, nickname || 'Chưa có tên');
      assert.equal(JSON.stringify(fresh), snapshot);
    }
  }
});

test('38/39 pre-fix contexts reproduce both defects, so the regressions detect the original bug', async () => {
  const cell = { line: 'Hãy đề nghị với {A}: "Cùng đi nhé."', copy: 'Chào {A}.' };
  const old = await builders('vi', { source: before, cell });
  const generated = { id: `p:${birth}:`, birth, nickname: 'Bạn bè' };
  assert.match((await old.buildFriendCtx(argsFor(generated))).ment, /với Bạn bè:/);
  const unnamed = { id: 'saved-person', birth, nickname: '' };
  const detail = await old.buildPersonDetailCtx(self, unnamed, unnamed.id, 3, 'Chưa có tên');
  assert.match(detail.signal.ment, /với Chưa có tên:/);
});

test('ko friend contexts/HTML and saved detail contexts remain byte-identical to pre-0507 for all 13 ment cells', async () => {
  const pack = json('content/ko/scenario.json');
  const cells = [...pack.friend.ment, ...pack.friend.mentWhen];
  assert.equal(cells.length, 13);
  let checked = 0;
  for (const cell of cells) {
    const current = await builders('ko', { cell });
    const old = await builders('ko', { source: before, cell });
    for (const nickname of ['', undefined, '   ', '민수', ' 지훈 ', '이름 없음', '친구', 'Bạn bè']) {
      const partner = { id: `p:${birth}:`, birth, nickname };
      const args = argsFor(partner);
      const actual = await current.buildFriendCtx(args);
      const expected = await old.buildFriendCtx(args);
      // Job 54: the report button uses the same name as the ment line (trimmed; nameless = 「이 사람」, not 「이름 없음」).
      expected.ctaLabel = t('result.friend.cta', { name: (nickname || '').trim() || '이 사람' });
      expected.reportCtaLabel = applyLocaleText(t('result.friend.reportCta', { name: (nickname || '').trim() || '이 사람' }), 'ko');
      assert.equal(JSON.stringify(actual), JSON.stringify(expected));
      assert.equal(friendHtml(actual), friendHtml(expected));
      const inputs = [self, partner, partner.id, 3, nickname || t('people.anonymous')];
      assert.equal(JSON.stringify(await current.buildPersonDetailCtx(...inputs)), JSON.stringify(await old.buildPersonDetailCtx(...inputs)));
      checked++;
    }
  }
  assert.equal(checked, 104);
});
