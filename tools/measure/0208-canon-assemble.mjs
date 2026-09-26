/**
 * 0208 조건 1 — 라이브 창 **여럿**을 이어 붙여 정본 후보를 만든다.
 *
 * ★★**둘 → N 으로 넓혔다**(2026-09-26 · `0303 ①` 끼움) — 695 KB 판은 창 **일곱**으로 온다.
 *   ⛔인자 꼴은 **그대로 뒤가 `<out> <expectedBytes>`** 라 옛 두 창 호출이 그대로 돈다.
 *   창은 **차례를 안 믿고** `lines=` 로 정렬하고, 맞닿지 않으면(구멍·겹침) **던진다**.
 *
 * 규약(메모리 `claude-design-live-comp-reimport` ②-2):
 *   저장된 도구 결과 = [래퍼 1줄][본문 N줄][닫는 태그][주석 1줄]. 본문만 떼고
 *   엔티티를 되돌린다 — `&lt;`→`<` · `&gt;`→`>` · `&amp;`→`&` **마지막**(순서가 중요하다).
 * 검증은 두 단계: ① 바이트 수 == list_files 의 size · ② 겹침창 대조(별도 자 · ⑦).
 *
 * ★안 보는 것: **내용이 옳은지**를 안 본다 — 바이트 수만 본다. 이음매는 `0208-canon-seam.mjs` 가,
 *   내용은 `comp-reimport.mjs` 의 회계·예측 대조가 본다. **크기는 내용을 보증하지 않는다.**
 *
 * 실행: node tools/measure/0208-canon-assemble.mjs <win...> <out> <expectedBytes>
 */
import { readFileSync, writeFileSync } from 'node:fs';

const args = process.argv.slice(2);
const expected = args[args.length - 1];
const out = args[args.length - 2];
const wins = args.slice(0, -2);
const [w1, w2] = wins;

/* ★★**인자가 없으면 「무엇이 없는지」 말하고 멈춘다**(`0230` 조건 2-b).
 *   ⚠️옛 판은 `readFileSync(undefined)` 로 떨어져 **`ERR_INVALID_ARG_TYPE: Received undefined`** 만 냈다 —
 *   무엇이 없는지 **안 말한다**. ★**「모르면 터진다」는 말하고 터지는 것이다.**
 *   (`0229` CLI 전수가 이 자를 「깨짐」으로 잡았다.) */
const NEEDS = [['win1.txt', w1], ['win2.txt', w2], ['out', out], ['expectedBytes', expected]];
const missing = NEEDS.filter(([, v]) => v === undefined).map(([n]) => n);
if (missing.length) {
  console.error(`0208-canon-assemble: 인자가 없다 — **${missing.join(' · ')}**`);
  console.error('사용: node tools/measure/0208-canon-assemble.mjs <win...> <out> <expectedBytes>');
  console.error('  win...     저장된 라이브 창 파일 **둘 이상**(래퍼·닫는 태그·주석이 붙은 도구 결과)');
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
  /* ★★**창이 256 KiB 에서 잘리면 래퍼가 「잘렸다」 한 줄을 덧댄다**(2026-09-26 실측 · `0303 ①`) —
     그 줄은 **본문이 아니다**. ⛔모양으로 어림하지 않고 **그 문구**로 집고, 뗀 줄 수를 예고와 맞춘다.
     (안 떼면 `본문 160줄 ≠ 예고 158줄` 로 터진다 — 실제로 터졌고, 그게 이 줄이 생긴 이유다.) */
  while (got.length > want && (got[got.length - 1] === ''
    || /truncated at read_file/.test(got[got.length - 1]))) got.pop();
  if (got.length !== want) throw new Error(`${file}: 본문 ${got.length}줄 ≠ 예고 ${want}줄`);
  return { lines: got, from: Number(range[1]), to: Number(range[2]) };
}

const decode = (s) => s.replace(/&lt;/g, '<').replace(/&gt;/g, '>').replace(/&amp;/g, '&');

/**
 * ★창의 **차례를 안 믿는다** — `lines=` 로 정렬한다.
 * ★★**구멍은 던지고 겹침은 대조한다**(2026-09-26 · `0303 ①`):
 *   · **구멍**(앞 창 끝 + 1 < 뒤 창 시작) = ⛔던진다. 실측으로 **여섯 번** 났다 — 창을 부를 때
 *     오류 문구의 줄 수(래퍼 4 줄이 더해진 수)를 다음 오프셋으로 써서 매번 **4 줄씩** 빠졌다.
 *   · **겹침** = 같은 줄을 둘이 들고 있는 것이다 ⇒ **글자가 같은지 대조하고** 뒤 창에서 깎는다.
 *     ⛔조용히 깎으면 「같은 자리에 다른 글자」가 안 보인다 — 다르면 던진다(겹침이 곧 검사다).
 */
const wins0 = wins.map(body).sort((x, y) => x.from - y.from);
if (wins0[0].from !== 1) throw new Error(`첫 창이 1 줄에서 안 연다 — ${wins0[0].from}`);
let overlapped = 0;
let dropped = 0;
const parts = [];
const out0 = [];                                       // 1 줄부터 쌓은 본문(겹침 대조의 기준)
for (const cur of wins0) {
  const have = out0.length;                            // 지금까지 이어 붙인 마지막 줄 번호
  if (cur.from > have + 1) throw new Error(`창이 안 맞닿는다(구멍 ${have + 1}..${cur.from - 1})`);
  if (cur.to <= have) { dropped += 1; overlapped += cur.lines.length; continue; }
  const cut = have - cur.from + 1;                     // 겹치는 줄 수(0 이면 딱 맞닿았다)
  for (let j = 0; j < cut; j += 1) {
    const at = cur.from + j;
    if (cur.lines[j] !== out0[at - 1]) throw new Error(`겹친 줄 ${at} 의 글자가 창마다 다르다`);
  }
  overlapped += cut;
  const kept = cur.lines.slice(cut);
  out0.push(...kept);
  parts.push({ from: have + 1, to: cur.to, lines: kept });
}
const [a] = parts;
const b = parts[parts.length - 1];

/* ⚠️★말미 개행은 **파일마다 다르다** — 어떤 정본은 `</html>` 로 끝나고(개행 없음) 어떤 것은
 *   개행으로 끝난다(`total_lines` 가 개행 수를 세는지 조각 수를 세는지가 갈린다).
 *   **추측하지 않는다** — 둘 다 만들어 보고 `list_files` 의 size 와 맞는 쪽만 쓴다.
 *   (메모리 실측: 1 B 어긋남이 거짓 실패를 만들었고, 0 B 일치가 거짓 성공을 만들기도 했다.) */
const joined = decode(parts.flatMap((p) => p.lines).join('\n'));
const want = Number(expected);
const candidates = [['개행 없음', joined], ['말미 개행 1B', `${joined}\n`]];
for (const p of parts) console.log(`창 ${p.from}-${p.to} (${p.lines.length}줄)`);
console.log(`창 ${wins0.length} 개(통째로 겹쳐 버린 것 ${dropped}) · 이은 줄 ${out0.length} · ${a.from}..${b.to}`
  + ` · 겹쳐 **대조한** 줄 ${overlapped}`);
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
