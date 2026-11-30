/** QA2-GRAPH-25d-R1 — 파일 응답 목만 사용(서버/DB/외부 요청 0).
 * 원자료: 실제 글자/레일/선/현재점 상자와 SVG stroke hit-test, N=3 전체 비교.
 * 고정: 날짜·시간대·anonId·생일·언어·뷰포트·모션·API·파일 자산. 입력은 정본 표의 6사례.
 * PNG는 래스터화 차이로 픽셀 비교하지 않는다. 개수·치수와 동반 JSON을 확인한다.
 * 관측 밖: 실기기·다른 브라우저·vi 원어민 검수. 기존 리포트는 출력 18개 바이트 불변 잠금.
 */
import test from 'node:test';
import assert from 'node:assert/strict';
import { createHash } from 'node:crypto';
import { readFile, mkdir, writeFile } from 'node:fs/promises';
import { chromium } from 'playwright';
import { sparkline } from './ui/charts.js';
import { fileRoutes, BASE } from './rc40TodayHarness.js';

const OUT = process.env.RC40_GRAPH_OUT;
const CASES = {
  '37-73': [58, 58, 62, 53, 37, 73, 58],
  '48-96': [62, 48, 60, 70, 76, 96, 80],
  near: [60, 61, 62, 62, 61, 60, 61],
  equal: [58, 58, 58, 58, 58, 58, 58],
  ends: [96, 70, 60, 55, 54, 52, 48],
  reverse: [37, 48, 59, 62, 65, 69, 73],
};
const DESIGN = await readFile(new URL('../_workspace/design/RC40/src/RC40-graph.dc.html', import.meta.url), 'utf8');

test('기본 호출(리포트 포함) 6사례 × 노드 3상태 = 변경 전 SVG 18/18 바이트 동일', () => {
  const outputs = Object.values(CASES).flatMap(values => [
    {}, { highlightLast: false, highlightIndex: 0 }, { highlightLast: false },
  ].map(options => sparkline({ points: values.map(value => ({ value })), ariaLabel: 'legacy', ...options })));
  // aa4cd2e 작업 시작 시 원본에서 채집. 선 식/좌표/기존 라벨/노드/aria까지 포함한다.
  assert.equal(createHash('sha256').update(JSON.stringify(outputs)).digest('hex'),
    'd9f22e09bfabaa4ca77f14cc1e9e655766bfe22e600887bb2cb96e952f865000');
});

// 라벨은 Range 글자 상자, div는 레일 상자, SVG stroke는 실제 렌더 엔진의 hit-test로 잰다.
const measure = () => {
  const graph = document.querySelector('#graph-fixture .sparkline-rails');
  if (!graph) return null;
  const box = e => {
    const r = e.getBoundingClientRect();
    return { x: r.x, y: r.y, width: r.width, height: r.height, right: r.right, bottom: r.bottom };
  };
  const svg = graph.querySelector('svg');
  const curve = svg.querySelector('path[stroke="var(--color-primary)"]');
  const curveLength = curve.getTotalLength();
  const curvePoints = Array.from({ length: 1025 }, (_, i) => {
    const p = curve.getPointAtLength(curveLength * i / 1024).matrixTransform(svg.getScreenCTM());
    return { x: p.x, y: p.y };
  });
  const labels = [...graph.querySelectorAll('[data-extreme]')].map(e => {
    const range = document.createRange(); range.selectNodeContents(e);
    const r = range.getBoundingClientRect(), s = getComputedStyle(e);
    return { kind: e.dataset.extreme, value: e.textContent, x: r.x, y: r.y, width: r.width,
      height: r.height, right: r.right, bottom: r.bottom, center: r.x + r.width / 2,
      target: Number(e.dataset.x) / svg.viewBox.baseVal.width * box(svg).width + box(svg).x,
      size: s.fontSize, line: s.lineHeight, color: s.color };
  });
  const leaders = [...svg.querySelectorAll('[data-leader]')].map(e => {
    const length = e.getTotalLength(), a = e.getPointAtLength(0), b = e.getPointAtLength(length);
    let hits = 0;
    for (let i = 0; i <= 512; i++) {
      const p = e.getPointAtLength(length * i / 512);
      if ([-.5, 0, .5].some(dx => curve.isPointInStroke({ x: p.x + dx, y: p.y }))) hits++;
    }
    const node = svg.querySelector('circle');
    return { kind: e.dataset.leader, hidden: getComputedStyle(e).display === 'none', hits,
      x: a.x, from: a.y, to: b.y, box: box(e), token: e.getAttribute('stroke'), stroke: getComputedStyle(e).stroke, width: getComputedStyle(e).strokeWidth,
      nodeGap: node ? Math.hypot(a.x - Number(node.getAttribute('cx')), a.y - Number(node.getAttribute('cy'))) - Number(node.getAttribute('r')) : null };
  });
  return { graph: box(graph), svg: box(svg), node: box(svg.querySelector('circle')),
    rails: [...graph.querySelectorAll('[data-rail]')].map(e => ({ kind: e.dataset.rail, ...box(e) })),
    labels, leaders, curvePoints, d: curve.getAttribute('d'),
    muted: getComputedStyle(document.querySelector('#graph-fixture [data-role="days"]')).color,
    day: [...document.querySelectorAll('#graph-fixture [data-role="days"] span')].map(e => ({ text: e.textContent, ...box(e) })),
    overflow: Math.max(0, document.documentElement.scrollWidth - innerWidth) };
};

function judge(m, values) {
  assert.ok(m, '사람 상세 전용 레일이 없다');
  assert.equal(m.overflow, 0); assert.equal(m.svg.height, 64);
  assert.deepEqual(m.rails.map(r => [r.kind, r.height]), [['max', 18], ['min', 18]]);
  const hi = Math.max(...values), lo = Math.min(...values);
  assert.deepEqual(m.labels.map(l => [l.kind, Number(l.value)]), hi === lo ? [['max', hi]] : [['max', hi], ['min', lo]]);
  const overlaps = (a, b) => a.x < b.right && a.right > b.x && a.y < b.bottom && a.bottom > b.y;
  for (const l of m.labels) {
    assert.equal(l.size, '13px'); assert.equal(l.line, '18px');
    assert.equal(l.color, m.muted);
    assert.ok(l.x >= m.graph.x - .02 && l.right <= m.graph.right + .02, '라벨 가로 경계');
    assert.ok(l.y >= m.graph.y - .02 && l.bottom <= m.graph.bottom + .02, '라벨 세로 경계');
    assert.ok(Math.abs(l.center - Math.max(m.graph.x + l.width / 2, Math.min(l.target, m.graph.right - l.width / 2))) < .1, '실측 halfWidth clamp');
    // Noto의 Range(19px)는 18px 줄보다 1px 크다. SVG 경계의 빈 4px 안까지 허용하되 stroke와는 별도로 대조한다.
    assert.ok(l.kind === 'max' ? l.bottom <= m.svg.y + 4 : l.y >= m.svg.bottom - 4, '최고 위 / 최저 아래');
    assert.ok(!overlaps(l, m.node), '현재점과 라벨 충돌');
    assert.ok(!m.curvePoints.some(p => p.x >= l.x - 1 && p.x <= l.right + 1 && p.y >= l.y - 1 && p.y <= l.bottom + 1), '데이터 stroke와 라벨 충돌');
  }
  if (m.labels.length === 2) assert.ok(!overlaps(...m.labels), '라벨끼리 충돌');
  for (const l of m.leaders) {
    assert.equal(l.hidden, l.hits > 0, '데이터 stroke 충돌 때만 리더 생략');
    assert.equal(l.width, '1px');
    assert.equal(l.token, 'var(--color-border-strong)');
    if (!l.hidden) for (const label of m.labels) assert.ok(!overlaps(label, l.box), '리더선과 라벨 충돌');
    const i = values.indexOf(l.kind === 'max' ? hi : lo);
    assert.equal(l.x, 12 + 36 * i, '첫 도달 x');
    const y = Number((14 + 36 * (1 - values[i] / 100)).toFixed(2));
    assert.ok(Math.abs(l.from - (y + (l.kind === 'max' ? -4 : 4))) < .011, '점에서 4px');
    assert.equal(l.to, l.kind === 'max' ? 4 : 60, '레일 경계에서 4px');
    if (!l.hidden) assert.ok(l.nodeGap >= 1, '현재점과 리더선 겹침');
  }
  assert.equal(m.leaders.length, m.labels.length);
}

async function fixture(page, values) {
  await page.evaluate(async values => {
    const { sparkline } = await import('/web/ui/charts.js');
    const { mountPeopleDetail } = await import('/web/screens/people-detail.js');
    const { t } = await import('/web/i18nClient.js');
    let host = document.querySelector('#graph-fixture');
    if (!host) { host = document.createElement('section'); host.id = 'graph-fixture'; document.querySelector('main').replaceChildren(host); }
    mountPeopleDetail(host, { header: { name: 'R1' }, signal: { tier: 'needBirth' }, spark: {
      svgMarkup: sparkline({ points: values.map(value => ({ value })), ariaLabel: t('personDetail.sparkAria', { hi: Math.max(...values), lo: Math.min(...values) }), labelRails: true }),
      weekdayLabels: Array.from({ length: 6 }, (_, i) => t(`birth.weekday.${i}`)), todayLabel: t('personDetail.sparkToday'),
    } });
    await document.fonts.ready;
    await new Promise(resolve => requestAnimationFrame(() => requestAnimationFrame(resolve)));
  }, values);
}

test('실앱 배선 + 6사례 × ko/vi × 360/390 × N=3 실렌더 상자 / 정본 곡선 / 경계·충돌 뮤테이션', { timeout: 240000 }, async () => {
  const browser = await chromium.launch(), rows = [];
  if (OUT) await mkdir(OUT, { recursive: true });
  try {
    for (const lang of ['ko', 'vi']) for (const width of [360, 390]) {
      const context = await browser.newContext({ viewport: { width, height: 844 }, locale: lang === 'ko' ? 'ko-KR' : 'vi-VN', timezoneId: 'Asia/Seoul', reducedMotion: 'reduce', serviceWorkers: 'block' });
      try {
        await context.clock.setFixedTime(new Date('2026-11-29T09:00:00+09:00'));
        await context.addInitScript(lang => {
          localStorage.setItem('lumi:anonId', 'rc40-graph-fixed'); localStorage.setItem('lumi:ageConfirmed', '1');
          localStorage.setItem('lumi:selfBirth', '1990-01-01'); localStorage.setItem('lumi:lang', lang);
          localStorage.setItem('lumi:people', JSON.stringify([{ id: 'graph-p2', nickname: 'R1', birth: '1994-03-02', relation: 'date' }]));
        }, lang);
        await fileRoutes(context);
        const page = await context.newPage(), errors = [];
        page.setDefaultTimeout(45000); page.setDefaultNavigationTimeout(45000);
        page.on('pageerror', e => errors.push(e.message));
        await page.goto(`${BASE}/public/index.html#/people/graph-p2`, { waitUntil: 'domcontentloaded', timeout: 45000 });
        await page.locator('[data-role="days"]').waitFor();
        assert.equal(await page.locator('.sparkline-rails').count(), 1, '실앱 사람 상세 호출자가 레일 옵션을 전달한다');
        await page.waitForFunction(() => [...document.querySelectorAll('[data-extreme]')].every(e => e.style.left.endsWith('px')));
        for (const [name, values] of Object.entries(CASES)) {
          const rounds = [];
          for (let repeat = 0; repeat < 3; repeat++) {
            await fixture(page, values);
            const m = await page.evaluate(measure);
            if (OUT) await writeFile(`${OUT}/${name}-${lang}-${width}-${repeat}.json`, JSON.stringify(m, null, 2));
            judge(m, values); rounds.push(m);
          }
          assert.deepEqual(rounds[1], rounds[0]); assert.deepEqual(rounds[2], rounds[0]);
          const delta = await page.evaluate(({ design, name }) => {
            const doc = new DOMParser().parseFromString(design, 'text/html');
            const expected = doc.querySelector(`[data-vp="graph-${name}"] path[stroke="var(--color-primary)"]`);
            if (!expected) throw new Error(`정본 사례 없음: ${name}`);
            const svg = document.querySelector('#graph-fixture svg'), actual = svg.querySelector('path[stroke="var(--color-primary)"]');
            const path = document.importNode(expected, true); svg.appendChild(path);
            let delta = 0;
            for (let i = 0; i <= 512; i++) {
              const a = actual.getPointAtLength(actual.getTotalLength() * i / 512), b = path.getPointAtLength(path.getTotalLength() * i / 512);
              delta = Math.max(delta, Math.hypot(a.x - b.x, a.y - b.y));
            }
            path.remove(); return delta;
          }, { design: DESIGN, name });
          assert.ok(delta < .03, `정본 곡선 불일치 ${delta}`);
          if (OUT) await page.screenshot({ path: `${OUT}/${name}-${lang}-${width}.png`, fullPage: true });
          rows.push({ name, lang, width, delta, rounds });
        }
        // clamp가 실제로 필요한 96px 도표 + 3자리 끝값.
        await fixture(page, [100, 70, 60, 55, 54, 52, 0]);
        await page.locator('.sparkline-rails').evaluate(e => { e.style.width = '96px'; });
        await page.waitForTimeout(50);
        judge(await page.evaluate(measure), [100, 70, 60, 55, 54, 52, 0]);
        for (const mutation of ['boundary', 'curve']) {
          await page.locator('[data-extreme="max"]').evaluate((e, mutation) => {
            e.style.transform = mutation === 'boundary' ? 'translateX(-1000px)' : 'translate(-50%, 40px)';
          }, mutation);
          const bad = await page.evaluate(measure);
          assert.throws(() => judge(bad, [100, 70, 60, 55, 54, 52, 0]), undefined, mutation);
        }
        // 리더 중심은 안 닿아도 두 stroke가 겹치는 경우: 실제 SVG 경로를 바꿔 생략/복구 분기를 검증한다.
        await fixture(page, CASES.ends);
        await page.locator('.sparkline-rails').evaluate(e => {
          const path = e.querySelector('path[stroke="var(--color-primary)"]');
          path.dataset.original = path.getAttribute('d');
          path.setAttribute('d', 'M 13.4 4 L 13.4 60');
          e.style.width = '239px';
        });
        await page.waitForFunction(() => document.querySelector('[data-leader="max"]').style.display === 'none');
        const omitted = await page.evaluate(measure);
        assert.equal(omitted.leaders[0].hidden, true); assert.ok(omitted.leaders[0].hits > 0);
        await page.locator('.sparkline-rails').evaluate(e => {
          const path = e.querySelector('path[stroke="var(--color-primary)"]');
          path.setAttribute('d', path.dataset.original); e.style.width = '240px';
        });
        await page.waitForFunction(() => document.querySelector('[data-leader="max"]').style.display !== 'none');
        judge(await page.evaluate(measure), CASES.ends);
        if (OUT) await writeFile(`${OUT}/leader-${lang}-${width}.json`, JSON.stringify(omitted, null, 2));
        assert.deepEqual(errors, []);
      } finally { await context.close(); }
    }
    assert.equal(rows.length, 24);
    console.log('실렌더 24/24 · 원자료 N=3 72/72 · 정본 곡선 24/24 · 경계/충돌 뮤테이션 8/8 · 리더 생략/복구 4/4');
  } finally {
    await browser.close();
    if (OUT) await writeFile(`${OUT}/raw.json`, JSON.stringify(rows, null, 2));
  }
});
