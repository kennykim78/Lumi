/**
 * `#/v2` 문 잠금 — ★**한 방향**이고 **글자를 안 짓는다**(판정 `0284` §3).
 *
 * ⚠️보는 것: 문이 여는 주소가 **라우터에 실재하나** · v1 에서 이리로 오는 링크가 **0 인가** ·
 *   라벨이 **표지인가**(문구 0) · 「상대 보기」가 **경로로** 서 있나.
 *   안 보는 것: 그 화면이 **예쁜지**(디자인 자리) · 진짜 브라우저의 가시성(`0282-faces-walk` 축).
 */
import test from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync, readdirSync, statSync } from 'node:fs';
import { fileURLToPath } from 'node:url';
import { dirname, join, normalize } from 'node:path';
import { afterCopy21 } from '../tools/measure/0456-copy21-copy.mjs';
import { DOORS, doorHashes } from './screens/v2-door.js';
import { SKELETON_TEMPS } from './skeletonTemp.js';
import { strictKeys } from '../tools/_strict-keys.mjs';

const ROOT = normalize(join(dirname(fileURLToPath(import.meta.url)), '..'));
const APP = readFileSync(join(ROOT, 'web/app.js'), 'utf8');
const DOOR = readFileSync(join(ROOT, 'web/screens/v2-door.js'), 'utf8');

test('V1 ★★문이 여는 주소가 **라우터에 실재한다** — 허공으로 보내지 않는다', () => {
  const hashes = doorHashes();
  assert.equal(hashes.length, 5, `★문이 여는 것이 ${hashes.length} — 면 넷 + 경로 하나다`);
  assert.equal(new Set(hashes).size, 5, '★같은 주소를 두 번 연다');
  for (const h of hashes) {
    const seg = h.replace('#/v2/', '');
    /* 라우터가 그 마디를 **실제로** 가른다(`seg[1] === '<마디>'`). */
    assert.ok(APP.includes(`seg[1] === '${seg}'`), `★${h} 를 라우터가 모른다 — 문이 허공을 가리킨다`);
  }
});

test('V2 ★★v1 에 `#/v2` **주소 글자**가 0 — 주소는 문의 표(DOORS)만 든다', () => {
  /* ⛔`#/v2` 로 가는 주소 **글자**가 제품 어디에도 없어야 한다(주소를 아는 자리는 문 하나 · `0284` §7).
     ⚠️문 **자신**이 내놓는 링크(`#/v2/...`)는 이 축 밖이다 — 그건 문 뒤에서 문 뒤로 가는 것이다.
     ★정정(0394 · 판 RC30-T) — 앞 판 이름 「v1 에서 오는 링크 0」 은 이제 거짓이다: 입구 셋(설정 리포트 · 사람 탭 보드 ·
       사람 상세 상대 보기)이 v1 화면에 섰다. 그 입구들은 **DOORS 에서 집어** 글자를 안 쓰므로 이 자는 그것을 **못 본다** —
       입구의 자리 · 주소는 `web/v2Entries.test.js` EN1 · EN4 · EN6 가 센다(이 자는 「글자 0」 만 잰다). */
  const files = [];
  const walk = (d) => {
    for (const e of readdirSync(d)) {
      if (e === 'node_modules') continue;
      const p = join(d, e);
      if (statSync(p).isDirectory()) walk(p);
      else if (/\.js$/.test(e) && !/\.test\.js$/.test(e)) files.push(p);
    }
  };
  walk(join(ROOT, 'web'));
  walk(join(ROOT, 'public'));
  const offenders = [];
  for (const f of files) {
    const rel = f.replace(ROOT, '').replace(/\\/g, '/').slice(1);
    if (rel === 'web/screens/v2-door.js') continue;            // 문 자신은 제외(위 주석)
    const src = readFileSync(f, 'utf8');
    /* 주석은 뺀다 — 「말하는 줄」이 링크가 아니다. */
    const code = src.replace(/\/\*[\s\S]*?\*\//g, '').replace(/(^|[^:])\/\/.*$/gm, '$1');
    for (const m of code.match(/['"`]#\/v2[^'"`]*['"`]/g) || []) offenders.push(`${rel} ${m}`);
  }
  assert.deepEqual(offenders, [], `★v1 에서 문 뒤로 가는 링크가 생겼다 — ${offenders.join(' · ')}`);
  /* 공허 방지 — 훑은 파일이 0 이면 위 단언이 저절로 참이다. */
  assert.ok(files.length > 30, `★훑은 파일이 ${files.length} — 이 0 이 얇다`);
});

test('V3 ⛔라벨은 **표지**다 — 문이 글자를 안 짓는다', () => {
  /* 노출 한글 리터럴 0 — 라벨은 라우트 이름이고 표지 꼴(`[{...}]`)로 나간다. */
  const code = DOOR.replace(/\/\*[\s\S]*?\*\//g, '').replace(/(^|[^:])\/\/.*$/gm, '$1');
  const strings = code.match(/'[^']*'|"[^"]*"|`[^`]*`/g) || [];
  const hangul = strings.filter((s) => /[가-힣]/.test(s));
  /* ★**한글 0** — 라벨은 전부 라우트 이름이다(경로도 `couple/curious` 꼴). 불변 #2 를 예외로 안 뚫었다. */
  assert.deepEqual(hangul, [], `★문이 글자를 들고 있다 — ${hangul.join(' · ')}`);
  assert.ok(strings.length >= 10, `★문자열 ${strings.length} 개 — 훑기가 비었다`);
});

test('V4 ★「상대 보기」는 **경로**로 선다 — 면이 아니다(`0284` §1-ⓑ)', () => {
  const path = DOORS.filter((d) => d.path);
  assert.equal(path.length, 1, '★경로가 하나가 아니다');
  assert.ok(path[0].id.startsWith('couple/'), '★경로가 궁합 밑에 안 달렸다');
  assert.equal(path[0].hash, '#/v2/curious', '★경로의 주소가 달라졌다');
});

test('V5 R8 승인 제목·설명·목적지로 표지를 대체하고 임시 목록도 내린다', () => {
  const door = SKELETON_TEMPS.filter((t) => t.face === 'door');
  assert.equal(door.length, 0);
  assert.doesNotMatch(DOOR, /mark\('doorLabels'/);
  for (const suffix of ['Title','Body','Today','Couple','Curious','Report','Board']) {
    assert.ok(DOOR.includes('flow.door' + suffix));
  }
  const raw = JSON.parse(readFileSync(join(ROOT, 'docs/copy-w6-1201-r8-approved.json'),'utf8'));
  const approved = strictKeys(raw, Object.keys(raw), 'v2Door.approved');
  const ko = JSON.parse(readFileSync(join(ROOT, 'i18n/ko.json'),'utf8'));
  for (const [key,value] of Object.entries(approved['i18n/ko.json']).filter(([key])=>key.startsWith('flow.door'))) {
    assert.equal(ko.flow[key.slice(5)], afterCopy21(key, value));
  }
});
