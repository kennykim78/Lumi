/** 묶음 나 1차: 실제 앱을 Chromium에서 실행한다. HTTP 요청은 파일/목 응답으로만 처리한다.
 * 관측: 이름 저장·삭제 확인·히스토리·스크롤·토스트. 실서버/DB/실기기 공유 시트는 미확인.
 * 원자료 = node:test stdout + _workspace/qa2-1127/fix-b1-browser/*.json.
 * 날짜·anonId·사람·뷰포트 고정, 각 흐름은 독립 컨텍스트. 스크린샷 픽셀 비교는 하지 않는다.
 */
import test from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync, mkdirSync, writeFileSync } from 'node:fs';
import { resolve, extname, sep } from 'node:path';
import { fileURLToPath } from 'node:url';
import { chromium } from 'playwright';

const ROOT = fileURLToPath(new URL('../', import.meta.url));
const BEFORE = process.env.B1_BEFORE === '1';
const OUT = process.env.RC40_SETTINGS_OUT ? resolve(ROOT, process.env.RC40_SETTINGS_OUT, 'existing-b') : resolve(ROOT, BEFORE ? '_workspace/qa2-1127/fix-b1-before/run' : '_workspace/qa2-1127/fix-b1-browser');
const KO = JSON.parse(readFileSync(resolve(ROOT, 'i18n/ko.json'), 'utf8'));
const APP = readFileSync(resolve(ROOT, BEFORE ? '_workspace/qa2-1127/fix-b1-before/app.js.txt' : 'web/app.js'), 'utf8');
const VI = JSON.parse(readFileSync(resolve(ROOT, 'i18n/vi.json'), 'utf8'));
const BASE = 'http://yeona.test/public/index.html';
const MIME = { '.html': 'text/html', '.js': 'text/javascript', '.json': 'application/json', '.css': 'text/css', '.svg': 'image/svg+xml', '.png': 'image/png', '.woff2': 'font/woff2' };
mkdirSync(OUT, { recursive: true });

test('B 새 안내는 ko/vi 키·이름 자리표시자 쌍, 일반 저장 키는 유지', () => {
  for (const key of ['imageDownloaded', 'selfNameCleared', 'localDataDeleted']) {
    for (const dict of [KO, VI]) {
      assert.equal(typeof dict.feedback[key], 'string');
      assert.ok(dict.feedback[key].length > 0 && !dict.feedback[key].includes('[VI-TODO]'));
    }
  }
  for (const dict of [KO, VI]) {
    assert.ok(dict.feedback.selfNameCleared.includes('{name}'));
    assert.ok(dict.personDetail.deleteConfirm.includes('{name}'));
  }
  assert.equal(KO.feedback.saved, '저장했어요');
  assert.equal(VI.feedback.saved, 'Đã lưu');
});

for (const result of ['downloaded', 'shared', 'cancelled']) test(`B 2-3 다시 모이기 ${result}: 기존 방 QR 이미지와 결과 안내`, async () => {
  const start = 'async function shareReconveneCard(';
  const at = APP.indexOf(start);
  assert.ok(at >= 0 && APP.indexOf(start, at + start.length) < 0, '유일한 함수 시작');
  const end = APP.indexOf('\n}\n', at);
  assert.ok(end > at, '함수 종료');
  const messages = [], tracks = [];
  let data, options;
  const deps = { buildSummonShareData: x => (data = x), summonTypeOf: () => ({}), t: x => x,
    joinUrlFor: id => 'join:' + id, track: x => tracks.push(x), document: { createElement: () => ({}) },
    renderShareCard() {}, shareOrDownload: async (_canvas, opts) => { options = opts; return result; },
    toast: message => messages.push(message) };
  const run = new Function(...Object.keys(deps), `${APP.slice(at, end + 2)}; return shareReconveneCard;`)(...Object.values(deps));
  await run({}, 'existing-room');
  assert.equal(data.joinUrl, 'join:existing-room');
  assert.equal(options.fileName, 'lumi-reconvene.png');
  assert.deepEqual(messages, result === 'cancelled' ? [] : [result === 'shared' ? 'feedback.shared' : 'feedback.imageDownloaded']);
  assert.equal(tracks.includes('reconvene_share_done'), result !== 'cancelled');
});

const JOIN = readFileSync(resolve(ROOT, 'web/join.js'), 'utf8');
const SAID = { shared: ['feedback.shared'], downloaded: ['feedback.imageDownloaded'], cancelled: [], failed: ['share.failed'] };
function joinShare(name, result) {
  const at = JOIN.search(new RegExp(`(async )?function ${name}\\(`));
  const body = JOIN.slice(at, JOIN.indexOf('\n}\n', at) + 2);
  const messages = [], tracks = [];
  const deps = { t: x => x, toast: m => messages.push(m), joinUrlFor: () => 'join:x', cardKindLabel: x => x,
    buildShareData: x => x, buildSeatingShareData: x => x, renderShareCard() {}, renderSeatingCard() {},
    trackCardShareTap() {}, trackShareComplete: x => tracks.push(x), document: { createElement: () => ({}) },
    shareOrDownload: async () => { if (result === 'failed') throw new Error('x'); return result; },
    downloadCard: () => { if (result === 'failed') throw new Error('x'); }, ShareCard: x => x };
  return { fn: new Function(...Object.keys(deps), `${body}; return ${name};`)(...Object.values(deps)), messages, tracks };
}
for (const result of Object.keys(SAID)) test(`N2 guest card share ${result}: the guest is told`, async () => {
  const done = result === 'shared' || result === 'downloaded' ? 1 : 0;
  const board = joinShare('guestShareSection', result);
  await board.fn({}, 'room').onShare();
  assert.deepEqual(board.messages, SAID[result]);
  assert.equal(board.tracks.length, done);
  const seat = joinShare('shareGuestSeating', result);
  await seat.fn(['a', 'b'], x => x, 'room');
  assert.deepEqual(seat.messages, SAID[result]);
  assert.equal(seat.tracks.length, done);
});
for (const result of ['downloaded', 'failed']) test(`N2 guest save image ${result}`, () => {
  const board = joinShare('guestShareSection', result);
  board.fn({}, 'room').onDownload();
  assert.deepEqual(board.messages, SAID[result]);
  assert.equal(board.tracks.length, result === 'failed' ? 0 : 1);
});

async function session(t, width = 390) {
  const previous = { TEMP: process.env.TEMP, TMP: process.env.TMP };
  process.env.TEMP = OUT; process.env.TMP = OUT;
  let browser;
  try { browser = await chromium.launch({ channel: 'chrome', headless: true }); }
  finally { for (const [k, v] of Object.entries(previous)) { if (v === undefined) delete process.env[k]; else process.env[k] = v; } }
  t.after(() => browser.close());
  const context = await browser.newContext({ viewport: { width, height: 844 }, locale: 'ko-KR', timezoneId: 'Asia/Seoul', serviceWorkers: 'block', reducedMotion: 'reduce' });
  const api = [];
  await context.route('**/*', async route => {
    const url = new URL(route.request().url());
    if (url.origin !== 'http://yeona.test') return route.abort();
    if (url.pathname === '/public/config.js') return route.fulfill({ contentType: MIME['.js'], body: 'window.LUMI_CONFIG = {};' });
    if (url.pathname.startsWith('/api/')) {
      api.push(url.pathname + url.search);
      return route.fulfill({ json: url.searchParams.get('action') === 'delete' ? { ok: true } : { people: [] } });
    }
    const file = resolve(ROOT, '.' + decodeURIComponent(url.pathname));
    if (!file.startsWith(ROOT) || !['public', 'web', 'engine', 'i18n', 'content', 'locale'].includes(file.slice(ROOT.length).split(sep)[0])) return route.abort();
    const oldFiles = { '/web/app.js': 'app.js.txt', '/web/ui/feedback/toast.js': 'toast.js.txt', '/i18n/ko.json': 'ko.json.txt', '/i18n/vi.json': 'vi.json.txt' };
    const source = BEFORE && oldFiles[url.pathname] ? resolve(ROOT, '_workspace/qa2-1127/fix-b1-before', oldFiles[url.pathname]) : file;
    try { return await route.fulfill({ body: readFileSync(source), contentType: MIME[extname(file)] || 'application/octet-stream' }); }
    catch { return route.fulfill({ status: 404, body: '' }); }
  });
  await context.addInitScript(() => {
    const RealDate = Date;
    globalThis.Date = class extends RealDate { constructor(...a) { super(...(a.length ? a : ['2026-11-27T03:00:00Z'])); } static now() { return +new RealDate('2026-11-27T03:00:00Z'); } };
    if (sessionStorage.getItem('b1-seeded')) return;
    const seed = { 'lumi:lang': 'ko', 'lumi:anonId': 'anon_fix_b1', 'lumi:selfBirth': '1985-05-20', 'lumi:selfName': '미영', 'lumi:ageConfirmed': '1',
      'lumi:people': JSON.stringify([{ id: 'p1', nickname: '서연', birth: '1991-03-02', relation: 'friend' }]) };
    for (const [k, v] of Object.entries(seed)) localStorage.setItem(k, v);
    sessionStorage.setItem('b1-seeded', '1');
  });
  await context.addInitScript(() => { try { localStorage.setItem('lumi:introSeen', '1'); } catch { /* 저장 불가 시험 */ } }); // 첫 소개 3장은 전용 시험이 본다
  // This case reads the birth form after a full delete; the one-tap age screen has its own test.
  await context.addInitScript(() => { try { localStorage.setItem('lumi:flagOverrides', JSON.stringify({ ageOneTap: false })); } catch { /* 저장 불가 시험 */ } });
  const page = await context.newPage();
  page.setDefaultTimeout(8000);
  await page.goto(BASE + '#/people');
  await page.locator('nav a[href="#/settings"]').click();
  await page.locator('[data-row="name"]').waitFor();
  return { page, api };
}
async function go(page, hash) { await page.evaluate(h => { location.hash = h; }, hash); }
async function snap(page, name) {
  const state = await page.evaluate(() => ({ hash: location.hash, scrollY, text: document.body.innerText, toast: [...document.querySelectorAll('.feedback-toast__msg')].map(e => e.textContent) }));
  writeFileSync(resolve(OUT, name + '.json'), JSON.stringify(state, null, 2) + '\n');
  if (process.env.B1_CAPTURE === '1') await page.screenshot({ path: resolve(OUT, name + '.png') });
  return state;
}

test('B 공유 폴백은 실제 PNG 다운로드이며 링크·글 복사가 아님', async t => {
  const { page } = await session(t);
  const downloadReady = page.waitForEvent('download');
  const result = await page.evaluate(async () => {
    Object.defineProperty(navigator, 'share', { configurable: true, value: undefined });
    let copies = 0;
    Object.defineProperty(navigator, 'clipboard', { configurable: true, value: { writeText: async () => { copies++; } } });
    const { shareOrDownload } = await import('/web/share.js');
    const canvas = document.createElement('canvas'); canvas.width = 10; canvas.height = 10;
    return { result: await shareOrDownload(canvas, { fileName: 'proof.png' }), copies };
  });
  const download = await downloadReady;
  const stream = await download.createReadStream();
  const chunks = []; for await (const chunk of stream) chunks.push(chunk);
  assert.equal(download.suggestedFilename(), 'proof.png');
  assert.deepEqual([...Buffer.concat(chunks).subarray(0, 8)], [137, 80, 78, 71, 13, 10, 26, 10]);
  assert.deepEqual(result, { result: 'downloaded', copies: 0 });
});

test('B 5-4 이름을 비우면 기존 저장 규칙 유지 + 기본 표시 안내', async t => {
  const { page } = await session(t);
  await page.locator('[data-row="name"]').click();
  await page.locator('[data-slot="name"] input').fill('   ');
  await page.locator('[data-slot="name"]').getByRole('button', { name: KO.common.save, exact: true }).click(); // RC40 취소 버튼과 구분
  const state = await snap(page, 'name');
  assert.equal(await page.evaluate(() => localStorage.getItem('lumi:selfName')), null);
  assert.match(state.text, /이름을 비웠어요/);
  assert.match(state.text, /나/);
});

test('B 5-9 삭제 확인에 실제 대상 이름 표시, 취소는 보존', async t => {
  const { page } = await session(t);
  await go(page, '#/people/p1');
  await page.locator('.person-delete-btn').click();
  const body = await page.locator('.feedback-dialog__title').innerText(); // RC40 대상 문장을 제목으로 전사
  await page.getByRole('button', { name: KO.common.cancel, exact: true }).click();
  await page.locator('[role="dialog"]').waitFor({ state: 'detached' });
  assert.equal(await page.evaluate(() => JSON.parse(localStorage.getItem('lumi:people')).length), 1);
  assert.match(body, /서연/);
});

test('B 5-10 삭제 뒤 목록 이동은 상세 히스토리를 대체', async t => {
  const { page } = await session(t);
  await go(page, '#/people'); await page.waitForFunction(() => !document.querySelector('[data-row="name"]'));
  await go(page, '#/people/p1');
  await page.locator('.person-delete-btn').click();
  await page.getByRole('button', { name: KO.personDetail.deleteConfirmYes, exact: true }).click();
  await page.waitForURL(url => url.hash === '#/people');
  await page.goBack();
  const state = await snap(page, 'person-back');
  assert.notEqual(state.hash, '#/people/p1');
  assert.ok(!state.text.includes(KO.people.notFound));
});

test('B 1-8 화면 이동 시 표시 중 토스트와 대기열을 즉시 비움', async t => {
  const { page } = await session(t);
  await page.evaluate(async () => { const { toast } = await import('/web/ui/feedback/toast.js'); toast('first'); toast('queued'); });
  await page.locator('.feedback-toast').waitFor();
  await go(page, '#/people');
  await page.waitForFunction(() => location.hash === '#/people' && !document.querySelector('[data-row="name"]'));
  const count = await page.locator('.feedback-toast').count();
  await snap(page, 'toast-route');
  assert.equal(count, 0);
  await page.waitForTimeout(2800);
  assert.equal(await page.locator('.feedback-toast').count(), 0);
});

test('B 5-15 저장소 삭제 실패는 성공이라고 말하지 않고 재시도 제공', async t => {
  const { page } = await session(t);
  await page.evaluate(() => {
    const original = Storage.prototype.removeItem;
    window.restoreRemove = () => { Storage.prototype.removeItem = original; };
    Storage.prototype.removeItem = function(key) {
      if (key === 'lumi:selfBirth') throw new Error('blocked deletion');
      return original.call(this, key);
    };
  });
  await page.locator('[data-row="delete"]').click();
  await page.getByRole('button', { name: KO.settings.deleteConfirmYes, exact: true }).click();
  await page.locator('.onboarding-profile').waitFor();
  assert.ok(!(await page.locator('.feedback-toast').innerText()).includes(KO.feedback.localDataDeleted));
  await page.evaluate(() => window.restoreRemove());
  await page.locator('.feedback-toast__action').click();
  await page.waitForFunction(expected => document.querySelector('.feedback-toast__msg')?.textContent === expected, KO.feedback.localDataDeleted);
  assert.equal(await page.evaluate(() => localStorage.getItem('lumi:selfBirth')), null);
});

// RC39 17c-r2 상태⑪: 360도 같은 삭제 직후 계약을 확인한다(기존 단언 유지).
for (const width of [360, 390, 1280]) test(`B 5-15 ${width} 전체 삭제 직후 온보딩·스크롤·안내·뒤로`, async t => {
  const { page } = await session(t, width);
  await page.locator('[data-row="delete"]').click();
  const confirmBody = await page.locator('.feedback-dialog__body').innerText();
  await page.getByRole('button', { name: KO.settings.deleteConfirmYes, exact: true }).click();
  await page.locator('[role="dialog"]').waitFor({ state: 'detached' });
  await page.waitForTimeout(500);
  const after = await snap(page, `delete-${width}`);
  await page.goBack();
  await page.waitForTimeout(150);
  const back = await snap(page, `delete-back-${width}`);
  await t.test('5-14 범위', () => assert.match(confirmBody, /생일/));
  await t.test('즉시 온보딩', () => assert.match(after.text, /내 생일을 입력해요/));
  await t.test('상단', () => assert.equal(after.scrollY, 0));
  await t.test('완료 안내', () => assert.ok(after.toast.some(x => /이 기기의 데이터를 지웠어요$/.test(x.trim()))));
  await t.test('뒤로 가도 온보딩', () => assert.match(back.text, /내 생일을 입력해요/));
  await t.test('설정 미노출', async () => {
    assert.equal(await page.locator('#app > .onboarding-profile').count(), 1);
    assert.equal(await page.locator('.tabbar').count(), 0);
  });
  await page.locator('.birth-picker__year').selectOption('1990');
  await page.locator('.birth-picker__month').selectOption('5');
  await page.locator('[data-day="17"]').click();
  await page.locator('[data-act="start"]').click();
  await page.getByRole('button', { name: '다음', exact: true }).click(); // 0451③ 환영 안내는 눌러야 넘어간다
  await page.locator('[data-act="intro-skip"]').click(); // 삭제 뒤에도 첫 방문처럼 소개 3장
  await page.locator('.tabbar').waitFor();
  assert.equal(await page.evaluate(() => location.hash), '#/');
  await page.locator('nav a[href="#/settings"]').click();
  await page.locator('[data-row="delete"]').waitFor();
  assert.equal(await page.evaluate(() => localStorage.getItem('lumi:selfBirth')), '1990-05-17');
  // 재입력 후 다시 삭제해 새로고침까지 같은 온보딩으로 이어지는지 본다.
  await page.locator('[data-row="delete"]').click();
  await page.getByRole('button', { name: KO.settings.deleteConfirmYes, exact: true }).click();
  await page.locator('.onboarding-profile').waitFor();
  await page.reload();
  await page.getByText('내 생일을 입력해요', { exact: true }).waitFor();
});
