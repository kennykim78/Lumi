/**
 * ★★**「내 데이터 삭제」가 정말 지우나**(2026-08-28 · 지시 `0114` 조건 2).
 *
 * 약속은 로케일별 `legal.json` 에 있고 **실측은 0** 이었다. 실측해 보니 —
 * (⚠️경로를 별표로 적으면 블록 주석이 **거기서 닫힌다** — 이 회차에 한 번 당했다.)
 *   · `localStorage` **8키 → 0** ✅
 *   · `sessionStorage` `lumi:activeParty` **남았다** ⛔ (방 id·참여 코드)
 * ★그 세션 키들은 `0106`·`0108` 에서 **내가 넣은 것**이고 그때 삭제 경로에 안 물었다.
 * > ★★**저장소를 늘리면 지우는 자리도 같이 늘어야 한다.**
 *
 * ⚠️★**이 잠금이 보는 것 / 안 보는 것**:
 *   · **본다** — 삭제 코드가 **두 저장소를 다** 도는가(소스 구조) · 접두 규약.
 *   · ⛔**안 본다** — 실렌더에서 정말 비는지. 그 근거는 `_workspace/0114/delete-5.txt`
 *     (버튼 두 걸음 → 확인 다이얼로그 → 저장소 전수 스캔 · **8키 → 0 · 세션 1 → 0**).
 *   · ⛔**서버는 안 본다** — `api/` 잠김. 방·멤버 행은 **남고** TTL 6시간으로 사라진다(보고 §D).
 */
import { test } from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import { fileURLToPath } from 'node:url';
import { dirname, join as pjoin } from 'node:path';
import { stripComments } from '../tools/strip-strings.mjs';

const ROOT = pjoin(dirname(fileURLToPath(import.meta.url)), '..');
const APP = readFileSync(pjoin(ROOT, 'web/app.js'), 'utf8');

/** 삭제 함수 본문만 잘라 본다 — ★좌표를 못 찾으면 터뜨린다(빈 구간은 무엇이든 통과시킨다). */
function clearBody() {
  const from = APP.indexOf('function clearAllLocal()');
  assert.ok(from > 0, '`clearAllLocal` 을 못 찾았다 — 이 잠금의 좌표가 깨졌다');
  const to = APP.indexOf('\n}', APP.indexOf('sessionStorage', from));
  assert.ok(to > from, '구간 끝을 시작 뒤에서 못 찾았다');
  const body = APP.slice(from, to);
  assert.ok(body.length > 300, `구간이 너무 짧다(${body.length})`);
  return body;
}

test('DD1 ★두 저장소를 **다** 돈다 — 하나만 지우면 「지웠다」가 거짓이 된다', () => {
  const body = clearBody();
  for (const store of ['localStorage', 'sessionStorage']) {
    assert.ok(body.includes(store), `★${store} 를 안 지운다`);
    // 각 저장소마다 **키를 훑어** 지우는 루프가 있어야 한다(한 키만 지우면 새 키가 남는다).
    const re = new RegExp(`${store}[\\s\\S]{0,400}?\\.key\\(i\\)`);
    assert.match(body, re, `★${store} 를 **전수로** 안 돈다 — 키를 하나씩 적으면 다음 키를 놓친다`);
  }
});

test('DD2 ★접두 하나로 지운다 — 새 키가 생겨도 같이 지워진다', () => {
  const body = clearBody();
  const prefixes = body.match(/indexOf\('lumi:'\)\s*===?\s*0/g) || [];
  assert.ok(prefixes.length >= 2,
    `★\`lumi:\` 접두 검사가 ${prefixes.length}곳 — 두 저장소 각각에 있어야 한다`);
});

test('DD3 ★인메모리 폴백도 정리한다(차단 환경에서 잔존 0)', () => {
  /* ★말하는 줄(주석)이 아니라 하는 줄(부름)로 묻는다 — 주석을 걷은 본문에서 「이름(」 을 찾는다(0332 D5 qa 틈 4). */
  const body = stripComments(clearBody(), 'clearAllLocal');
  for (const fn of ['clearSelfMemory', 'clearReports', 'clearRitual', 'clearPartnerHours', 'clearCallNames', 'clearActions', 'clearPlans']) {
    assert.match(body, new RegExp('\\b' + fn + '\\s*\\(\\s*\\)'), `★${fn} 를 안 부른다 — 저장소가 막힌 환경에서 값이 남는다`);
  }
});

test('DD4 ★세션에 방 핸들을 넣은 자리들이 **같은 접두**를 쓴다(그래야 한 번에 지워진다)', () => {
  const client = readFileSync(pjoin(ROOT, 'web/roomClient.js'), 'utf8');
  for (const [file, src, key] of [
    ['web/app.js', APP, 'ACTIVE_PARTY_KEY'],
    ['web/roomClient.js', client, 'ACTIVE_ROOM_KEY'],
  ]) {
    const m = src.match(new RegExp(`${key}\\s*=\\s*'([^']+)'`));
    assert.ok(m, `${file}: ${key} 를 못 찾았다`);
    assert.match(m[1], /^lumi:/, `★${file}: ${m[1]} 가 \`lumi:\` 접두가 아니다 — 삭제가 못 잡는다`);
  }
  // 재입장 dedup 키도 같은 접두여야 한다.
  assert.match(client, /`lumi:room:\$\{roomId\}:member`/, '★재입장 키 접두가 바뀌었다');
});

test('DD5 ★내보내기는 **있다**(약속만 있고 없는 것이 아니다)', () => {
  assert.ok(APP.includes('exportLocalData'), '내보내기 호출부가 없다');
  const ko = JSON.parse(readFileSync(pjoin(ROOT, 'i18n/ko.json'), 'utf8'));
  assert.ok(String(ko.settings && ko.settings.exportData || '').trim(), '내보내기 라벨이 없다');
});
