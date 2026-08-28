/**
 * ★★**우리 도메인 밖으로 나가는 자리가 없다**(2026-08-28 · 지시 `0118` 조건 2ⓒ).
 *
 * ★**왜** — `0117` 이 선 위에서 요청을 세다 **`fonts.googleapis.com` 1건**을 봤다.
 *   방침이 뽑아 준 제3자 목록에 **없던** 자리이고, 그 요청에는 **이용자 IP** 가 실린다.
 * ★**목록이 아니라 규칙으로 잠근다** — 「이 도메인은 안 된다」가 아니라
 *   **「우리 것 아닌 출처가 있으면 운다」**. ⇒ 새 제3자가 붙으면 **이름을 몰라도** 걸린다.
 *
 * ⚠️★**이 잠금이 보는 것 / 안 보는 것**:
 *   · **본다** — `public/`·`web/` 의 **정적 출처**(`href`·`src`·`url()`·`fetch('http…')`·`preconnect`).
 *   · ⛔**안 본다** — **실행 시** 만들어지는 URL(문자열 조립) · GA4 스니펫이 **런타임에** 붙는 것
 *     (그건 우리가 아는 제3자이고 방침에 있다) · 실제 네트워크(그건 `_workspace` 몰이가 잰다).
 */
import { test } from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync, readdirSync, statSync } from 'node:fs';
import { fileURLToPath } from 'node:url';
import { dirname, join as pjoin } from 'node:path';

const ROOT = pjoin(dirname(fileURLToPath(import.meta.url)), '..');

/**
 * ★**아는 제3자** — 방침이 이미 말하는 것만. 여기에 **줄을 더하려면 방침도 같이** 고쳐야 한다.
 * ⚠️등재는 **세고 적는다** — 지금 하나다.
 */
export const KNOWN_THIRD_PARTY = Object.freeze([
  { host: 'googletagmanager.com', why: 'GA4 — 방침의 분석 항목(`privacy.sections.1`)이 말하는 그것' },
]);

function files(dir, acc = []) {
  for (const name of readdirSync(pjoin(ROOT, dir))) {
    const rel = `${dir}/${name}`;
    if (statSync(pjoin(ROOT, rel)).isDirectory()) {
      if (name === 'fonts') continue;              // 폰트 **파일** 디렉터리(바이너리)
      files(rel, acc);
      continue;
    }
    if (/\.(html|css|js)$/.test(name) && !/\.test\.js$/.test(name)) acc.push(rel);
  }
  return acc;
}

/** 소스에 박혀 있는 **바깥 출처**를 거둔다(호스트별). */
export function externalOrigins() {
  const hits = [];
  for (const f of [...files('public'), ...files('web')]) {
    const src = readFileSync(pjoin(ROOT, f), 'utf8');
    const lines = src.split('\n');
    for (let i = 0; i < lines.length; i += 1) {
      for (const m of lines[i].matchAll(/https?:\/\/([a-z0-9.-]+)/gi)) {
        const host = m[1].toLowerCase();
        if (host === 'localhost' || /^127\./.test(host)) continue;
        /* ★주석·문서 링크는 **요청이 아니다** — 요청이 되는 자리만 문다.
         *   (`href=`·`src=`·`url(`·`fetch(`·`preconnect`·`import(`) */
        const ctx = lines[i];
        const isRequest = /(href|src)\s*=\s*["']?https?:|url\(\s*["']?https?:|fetch\(\s*["'`]https?:|import\(\s*["'`]https?:/i.test(ctx);
        if (!isRequest) continue;
        hits.push({ file: f, line: i + 1, host, text: ctx.trim().slice(0, 90) });
      }
    }
  }
  return hits;
}

test('NT1 ★★소스에 박힌 **바깥 출처가 없다**(아는 제3자 말고)', () => {
  const hits = externalOrigins();
  const known = new Set(KNOWN_THIRD_PARTY.map((k) => k.host));
  const bad = hits.filter((h) => ![...known].some((k) => h.host.endsWith(k)));
  assert.deepEqual(bad.map((h) => `${h.file}:${h.line} ${h.host}`), [],
    '★제3자가 늘었다 — 자체 호스팅하거나, 방침의 제3자 목록과 `KNOWN_THIRD_PARTY` 를 **같이** 고쳐라');
});

test('NT2 ★아는 제3자는 **사유를 들고** 등재된다(수를 센다)', () => {
  assert.ok(KNOWN_THIRD_PARTY.length >= 1, '등재가 비면 이 잠금은 아무것도 안 가른다');
  assert.ok(KNOWN_THIRD_PARTY.length <= 2,
    `아는 제3자 ${KNOWN_THIRD_PARTY.length} — 늘었으면 방침도 같이 늘어야 한다`);
  for (const k of KNOWN_THIRD_PARTY) assert.ok(k.why && k.why.length > 10, `${k.host}: 사유가 없다`);
});

test('NT3 ★뮤테이션 — 바깥 출처를 하나 넣으면 운다', () => {
  const fake = [{ file: 'public/index.html', line: 1, host: 'cdn.example.com', text: '<link href="https://cdn.example.com/x.css">' }];
  const known = new Set(KNOWN_THIRD_PARTY.map((k) => k.host));
  const bad = fake.filter((h) => ![...known].some((k) => h.host.endsWith(k)));
  assert.equal(bad.length, 1, '★바깥 출처를 안 잡으면 이 잠금은 죽은 것이다');
});

test('NT4 ★폰트는 **로컬**이다 — 그리고 라이선스가 같이 있다', () => {
  /* ⚠️★**주석은 요청이 아니다** — 첫 판은 파일 전체에 정규식을 대서, 「왜 자체 호스팅했나」를
   *   적어 둔 **내 주석**에 걸려 빨개졌다. ⇒ `externalOrigins()`(요청 자리만 보는 자)로 잰다. */
  const html = readFileSync(pjoin(ROOT, 'public/index.html'), 'utf8');
  const fromIndex = externalOrigins().filter((h) => h.file === 'public/index.html');
  assert.deepEqual(fromIndex.map((h) => h.host), [], '★구글 폰트가 다시 들어왔다');
  assert.match(html, /assets\/fonts\.css/, '로컬 폰트 CSS 를 안 부른다');
  const css = readFileSync(pjoin(ROOT, 'public/assets/fonts.css'), 'utf8');
  assert.ok(!/https?:\/\//.test(css), '★fonts.css 안에 바깥 URL 이 남았다');
  assert.match(css, /unicode-range/, '★서브셋 규칙이 사라졌다 — 브라우저가 전부 받게 된다');
  /* ⚠️OFL 1.1 은 **라이선스를 폰트와 함께** 두라고 한다(조건 2ⓔ). */
  const ofl = readFileSync(pjoin(ROOT, 'public/assets/fonts/OFL.txt'), 'utf8');
  assert.match(ofl, /SIL OPEN FONT LICENSE/i, 'OFL 본문이 아니다');
});
