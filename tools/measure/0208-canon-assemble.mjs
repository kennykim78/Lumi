/**
 * 0208 조건 1 — 라이브 창 둘을 이어 붙여 정본 후보를 만든다.
 *
 * 규약(메모리 `claude-design-live-comp-reimport` ②-2):
 *   저장된 도구 결과 = [래퍼 1줄][본문 N줄][닫는 태그][주석 1줄]. 본문만 떼고
 *   엔티티를 되돌린다 — `&lt;`→`<` · `&gt;`→`>` · `&amp;`→`&` **마지막**(순서가 중요하다).
 * 검증은 두 단계: ① 바이트 수 == list_files 의 size · ② 겹침창 대조(별도 자 · ⑦).
 *
 * ★안 보는 것: **내용이 옳은지**를 안 본다 — 바이트 수만 본다. 이음매는 `0208-canon-seam.mjs` 가,
 *   내용은 `comp-reimport.mjs` 의 회계·예측 대조가 본다. **크기는 내용을 보증하지 않는다.**
 *
 * 실행: node tools/measure/0208-canon-assemble.mjs <win1.txt> <win2.txt> <out> <expectedBytes>
 */
import { readFileSync, writeFileSync } from 'node:fs';

const [, , w1, w2, out, expected] = process.argv;

/* ★★**인자가 없으면 「무엇이 없는지」 말하고 멈춘다**(`0230` 조건 2-b).
 *   ⚠️옛 판은 `readFileSync(undefined)` 로 떨어져 **`ERR_INVALID_ARG_TYPE: Received undefined`** 만 냈다 —
 *   무엇이 없는지 **안 말한다**. ★**「모르면 터진다」는 말하고 터지는 것이다.**
 *   (`0229` CLI 전수가 이 자를 「깨짐」으로 잡았다.) */
const NEEDS = [['win1.txt', w1], ['win2.txt', w2], ['out', out], ['expectedBytes', expected]];
const missing = NEEDS.filter(([, v]) => v === undefined).map(([n]) => n);
if (missing.length) {
  console.error(`0208-canon-assemble: 인자가 없다 — **${missing.join(' · ')}**`);
  console.error('사용: node tools/measure/0208-canon-assemble.mjs <win1.txt> <win2.txt> <out> <expectedBytes>');
  console.error('  win1/win2  저장된 라이브 창 파일(래퍼·닫는 태그·주석이 붙은 도구 결과)');
  console.error('  out        이어 붙인 정본 후보를 쓸 자리');
  console.error('  expectedBytes  `list_files` 가 말한 크기(이 수와 같아야 통과)');
  process.exit(2);
}
if (!Number.isFinite(Number(expected))) {
  console.error(`0208-canon-assemble: \`expectedBytes\` 가 수가 아니다 — "${expected}"`);
  process.exit(2);
}

/** 저장된 창 파일에서 본문 줄만 뽑는다(래퍼·닫는 태그·주석 제거). */
function body(file) {
  const lines = readFileSync(file, 'utf8').split('\n');
  if (!lines[0].startsWith('<untrusted-project-content')) throw new Error(`${file}: 래퍼 첫 줄이 아니다`);
  const range = lines[0].match(/lines="(\d+)-(\d+)"/);
  if (!range) throw new Error(`${file}: lines= 속성이 없다`);
  const want = Number(range[2]) - Number(range[1]) + 1;
  const close = lines.lastIndexOf('</untrusted-project-content>');
  if (close < 0) throw new Error(`${file}: 닫는 태그가 없다`);
  const got = lines.slice(1, close);
  /* ⚠️래퍼가 닫는 태그 앞에 **빈 줄 하나**를 덧댄다 — 그래서 본문이 예고보다 딱 1줄 많다.
   *   원본의 마지막 줄이 진짜 빈 줄일 수도 있으므로(파일이 개행으로 끝나면 그렇다)
   *   **하나만** 떼고, 옳게 뗐는지는 **바이트 수**로 판정한다(여기서 단정하지 않는다). */
  if (got.length === want + 1 && got[got.length - 1] === '') got.pop();
  if (got.length !== want) throw new Error(`${file}: 본문 ${got.length}줄 ≠ 예고 ${want}줄`);
  return { lines: got, from: Number(range[1]), to: Number(range[2]) };
}

const decode = (s) => s.replace(/&lt;/g, '<').replace(/&gt;/g, '>').replace(/&amp;/g, '&');

const a = body(w1);
const b = body(w2);
if (b.from !== a.to + 1) throw new Error(`창이 안 맞닿는다: ${a.to} → ${b.from}`);

/* ⚠️★말미 개행은 **파일마다 다르다** — 어떤 정본은 `</html>` 로 끝나고(개행 없음) 어떤 것은
 *   개행으로 끝난다(`total_lines` 가 개행 수를 세는지 조각 수를 세는지가 갈린다).
 *   **추측하지 않는다** — 둘 다 만들어 보고 `list_files` 의 size 와 맞는 쪽만 쓴다.
 *   (메모리 실측: 1 B 어긋남이 거짓 실패를 만들었고, 0 B 일치가 거짓 성공을 만들기도 했다.) */
const joined = decode([...a.lines, ...b.lines].join('\n'));
const want = Number(expected);
const candidates = [['개행 없음', joined], ['말미 개행 1B', `${joined}\n`]];
console.log(`창1 ${a.from}-${a.to} (${a.lines.length}줄) · 창2 ${b.from}-${b.to} (${b.lines.length}줄)`);
for (const [label, s] of candidates) console.log(`  후보 ${label.padEnd(14)} ${Buffer.byteLength(s, 'utf8')} B`);
const hit = candidates.find(([, s]) => Buffer.byteLength(s, 'utf8') === want);
console.log(`기대 ${want} B · ${hit ? `MATCH (${hit[0]})` : 'MISMATCH'}`);
if (!hit) {
  console.log('⛔ 바이트가 안 맞는다 — 쓰지 않는다.');
  process.exit(1);
}
const text = hit[1];
writeFileSync(out, text, 'utf8');
console.log(`wrote ${out}`);
