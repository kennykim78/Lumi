/**
 * 생성물 잠금 — `public/index.html` modulepreload 구간 === `generate()` (지시 `0442` · 총괄 06:0x).
 *
 * ★이 시험이 잠그는 것: ① 디스크 목록이 정적 import 그래프와 같다(import 가 바뀌어 목록이 낡으면 빨강)
 *   ② 파서가 **미끼**(주석·문자열·동적 import·들여쓴 줄)에 안 속고 진짜 형태(여러 줄·export-from·부수효과·순환)를 잡는다
 *   ③ 모르는 형태(비상대·쿼리·부재 파일·마커 없음)는 조용히 채우지 않고 던진다.
 * ⚠️안 보는 것: 목록이 **브라우저가 실제로 받는 요청**과 같은지(0442 도구 몫) · preload 의 효과(DCL).
 *   초록 = 「파서가 정의대로 그래프를 읽었다」이지 「성능이 좋아졌다」가 아니다.
 */
import { test } from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import { join } from 'node:path';
import { generate, graph, staticSpecifiers, splice, block, HTML, BEGIN, END } from './preload-gen.mjs';

const fake = (tree) => (rel) => { if (!(rel in tree)) throw new Error('없음'); return tree[rel]; };

test('G1 디스크 index.html == 생성기 출력', (t) => {
  const { files, html } = generate();
  const disk = readFileSync(HTML, 'utf8');
  t.diagnostic(`정적 그래프 ${files.length} 개`);
  assert.equal(disk, html, 'modulepreload 구간이 낡았다 — node tools/preload-gen.mjs --write');
  assert.ok(files.length >= 100, `그래프가 비정상으로 작다(${files.length})`);
  assert.equal(files[0], 'web/app.js');
  assert.equal(new Set(files).size, files.length, '중복 0');
  assert.equal((disk.match(/rel="modulepreload"/g) || []).length, files.length, '링크 수 == 그래프 수');
});

test('G2 파서 — 진짜 형태는 잡고 미끼는 거른다(정확한 목록으로 단언)', () => {
  const tree = {
    'web/a.js': [
      "import { x,", "  y } from './b.js';", // 여러 줄
      "import z from './sub/c.js';",
      "import './side.js';", // 부수효과
      "export * from './d.js';",
      "export { q } from './e.js';",
      "// import { no } from './comment.js';",
      " * import { no } from './block-comment.js';",
      "const s = \"import w from './string.js'\";",
      "const lazy = () => import('./lazy.js');", // 동적
      "export const k = 'from ./nope.js';",
      '',
    ].join('\n'),
    'web/b.js': "import { back } from './a.js';\n", // 순환
    'web/sub/c.js': "import { up } from '../f.js';\n",
    'web/side.js': '', 'web/d.js': '', 'web/e.js': '', 'web/f.js': '',
  };
  assert.deepEqual(
    graph('web/a.js', fake(tree)),
    ['web/a.js', 'web/b.js', 'web/sub/c.js', 'web/side.js', 'web/d.js', 'web/e.js', 'web/f.js'],
  );
});

test('G3 모르는 형태는 던진다 — 비상대·쿼리·부재 파일·루트 밖', () => {
  assert.throws(() => staticSpecifiers("import x from 'lodash';\n", 't'), /상대 경로가 아닌/);
  assert.throws(() => staticSpecifiers("import x from './a.js?v=1';\n", 't'), /쿼리/);
  assert.throws(() => staticSpecifiers("import x from './a.css';\n", 't'), /\.js 가 아닌/);
  assert.throws(() => graph('web/a.js', fake({ 'web/a.js': "import './gone.js';\n" })), /읽을 수 없다/);
  assert.throws(() => graph('a.js', fake({ 'a.js': "import '../out.js';\n" })), /루트 밖/);
});

test('G4 마커 — 없거나 둘이면 던지고, 줄바꿈 형식은 보존한다', () => {
  assert.throws(() => splice('<html></html>', ['web/app.js']), /마커 구간이 없다/);
  const one = `<head>\n    ${BEGIN}\n    ${END}\n</head>\n`;
  assert.throws(() => splice(one + one, ['web/app.js']), /둘 이상/);
  const out = splice(one, ['web/app.js', 'web/x.js']);
  assert.ok(out.includes(block(['web/app.js', 'web/x.js'])));
  const crlf = splice(one.replace(/\n/g, '\r\n'), ['web/app.js']);
  assert.ok(!/[^\r]\n/.test(crlf), 'CRLF 문서는 CRLF 로 남는다');
});

test('G5 실제 트리 — 목록 파일은 전부 디스크에 있고 들여쓴 정적 import 가 없다(파서 맹점 확인)', () => {
  const { files } = generate();
  const root = join(HTML, '..', '..');
  for (const f of files) {
    const src = readFileSync(join(root, f), 'utf8'); // 부재면 여기서 던진다
    const indented = src.split('\n').filter((l) => /^[ \t]+(?:import\s+[^(]*from|import\s+['"]|export\s+[^=(]*from)\s*['"]/.test(l) && !/^[ \t]*(?:\/\/|\*)/.test(l));
    // 문자열/템플릿 안의 인용 줄(테스트 하네스 등)은 제외해야 하므로 후보만 보고 진짜 모듈 문장 형태(세미콜론 끝)만 센다
    const real = indented.filter((l) => /;\s*$/.test(l) && !/['"`].*import/.test(l.replace(/^[ \t]+/, '').slice(6)));
    assert.deepEqual(real, [], `${f}: 들여쓴 정적 import — 생성기가 놓친다`);
  }
});

test('G7 개수 교차 — 파일마다 `from \'./…js\'` 등장 수 == 파서가 읽은 상대 specifier 수(압축형·한 줄 두 문장 누락 감시)', () => {
  const root = join(HTML, '..', '..');
  const bad = [];
  for (const f of generate().files) {
    const src = readFileSync(join(root, f), 'utf8');
    const code = src.split('\n').filter((l) => !/^\s*(?:\/\/|\*|\/\*)/.test(l)).join('\n');
    const seen = (code.match(/\bfrom\s*['"]\.\.?\/[^'"\n]+\.m?js['"]/g) || []).length;
    const side = (code.match(/^import\s*['"]\.\.?\/[^'"\n]+\.m?js['"]/gm) || []).length;
    const parsed = staticSpecifiers(src, f).length;
    if (seen + side !== parsed) bad.push(`${f}: 등장 ${seen + side} ≠ 파서 ${parsed}`);
  }
  assert.deepEqual(bad, [], '파서가 놓쳤거나 인용 줄을 잘못 읽은 파일 — V8 링크 오라클로 대조');
});

test('G6 index.html — preload 는 모듈 script 앞에 오고 href 에 쿼리가 없다(?v= 규율)', () => {
  const html = readFileSync(HTML, 'utf8');
  const script = html.indexOf('<script type="module" src="../web/app.js"></script>');
  const lastLink = html.lastIndexOf('rel="modulepreload"');
  assert.ok(script > 0 && lastLink > 0 && lastLink < script, 'preload 가 module script 뒤에 있으면 효과가 없다');
  for (const m of html.matchAll(/rel="modulepreload" href="([^"]+)"/g)) assert.ok(!/[?#]/.test(m[1]), m[1]);
});
