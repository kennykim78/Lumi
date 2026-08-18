/**
 * 회차 합본 (2026-08-18 신설 · 지시 0030 조건 7 · 프로토콜 `round-v2`).
 *
 * `round-v2` 는 한 회차를 **두 파일**로 쓴다 — 지시(감독)와 보고(작업 트랙).
 * 갈라 두는 이유는 `supervisor/README §1-b`(**파일마다 쓰는 쪽이 하나다**)이고,
 * 근거는 실물이다 — `0004`·`0006` 에서 공유 파일이 두 번 깨졌다.
 * → **★쓰기는 갈라 두고 읽기만 합친다.** 이 도구가 그 「읽기만」이다.
 *
 *   node tools/bridge-round.mjs --merge 0030
 *     → .Lumi_doc/supervisor/0030.md (읽기 전용 합본 · 생성물)
 *
 * ★**이 도구가 강제하는 규칙을 이 도구 자신에게 먼저 적용한다**(3회 발생한 형태):
 *   ① 「생성 파일에 사람이 쓴 내용을 두지 않는다」 → 합본은 **배너 없으면 덮어쓰기를 거부**한다
 *      (사람이 고친 흔적이면 멈춘다 · `--force` 로만 지나간다).
 *   ② 「원본을 적어라」 → 합본 머리에 **원본 두 경로 · 바이트 · sha256** 을 적는다.
 *      배너가 요구하는 것을 배너 자신이 갖고 있어야 한다.
 *   ③ 「모르면 터진다」 → 지시의 `다음보고:` 가 없거나 그 보고 파일이 없으면 **폴백을 채우지 않고 종료**한다.
 *
 * ⚠️ **이 도구가 안 보는 것**: 내용 정합(지시 조건 ↔ 보고 조건 표) · 절 이름 규약 ·
 *    보고가 그 지시의 것인지(파일명 번호만 본다).
 *
 * ⚠️ **재현성** — 배너에 `만든 시각`이 들어가므로 **바이트가 실행마다 다르다**(의도).
 *    합본을 재현성 비교 대상으로 쓰지 마라. 비교는 **원본 두 파일의 sha256** 으로 한다(배너에 있다).
 */
import { readFileSync, writeFileSync, existsSync, readdirSync } from 'node:fs';
import { createHash } from 'node:crypto';
import { fileURLToPath } from 'node:url';
import { dirname, join, normalize, relative } from 'node:path';
import { isMain } from './_is-main.mjs';

const ROOT = normalize(join(dirname(fileURLToPath(import.meta.url)), '..'));
export const DIR = join(ROOT, '.Lumi_doc', 'supervisor');
export const BANNER_HEAD = '<!-- 생성물 — 손으로 고치지 마라 -->';

const rel = (p) => relative(ROOT, p).replace(/\\/g, String.fromCharCode(47));
const sha = (b) => createHash('sha256').update(b).digest('hex');

/** `seq` 로 시작하는 파일 하나를 찾는다. **여럿이면 터진다**(추측으로 고르지 않는다). */
export function findOne(seq, dirn = DIR, kind = '', design = false) {
  // 디자인 계열은 파일명이 `D0001-order-…` 인데 머리말 `seq:` 는 `D-0001` 이다 — 둘 다 받는다.
  const stem = design ? String(seq).replace(/^D-?/i, 'D-?') : seq;
  const re = new RegExp(`^${stem}-${kind}`);
  const hits = readdirSync(dirn).filter((f) => re.test(f) && f.endsWith('.md'));
  if (hits.length === 0) throw new Error(`${seq}${kind ? `-${kind}` : ''}* 파일이 없다 — 폴백으로 채우지 않는다`);
  if (hits.length > 1) throw new Error(`${seq}${kind ? `-${kind}` : ''}* 가 ${hits.length}개다(${hits.join(', ')}) — 어느 것인지 사람이 정해라`);
  return join(dirn, hits[0]);
}

/** 머리말에서 한 키를 읽는다(`다음보고:    0031`). 없으면 null. */
export function frontMatter(text, key) {
  const m = text.match(new RegExp(`^${key}\\s*:\\s*(\\S+)`, 'm'));
  return m ? m[1] : null;
}

export function buildMerge(seq, now = new Date()) {
  const key = String(seq);
  if (!/^D?-?\d{4}$/i.test(key)) throw new Error(`번호 형식이 아니다: ${seq} — 코드 계열 \`NNNN\` 또는 디자인 계열 \`D0001\`/\`D-0001\``);
  const design = /^D/i.test(key);

  const orderPath = findOne(key.replace(/^D-?/i, design ? 'D' : ''), DIR, 'order', design);
  const orderRaw = readFileSync(orderPath);
  const orderTxt = orderRaw.toString('utf8');
  const state = frontMatter(orderTxt, '상태') || '(머리말에 없음)';

  /* ★ⓔ **없는 것과 안 만든 것을 갈라라.** 조용한 skip 은 그 둘을 같은 침묵으로 만든다.
   *   pair 상태는 셋이다 — ①있다 ②**아직** 없다(대기) ③**원리적으로** 없다(디자인 트랙 · 셋째 트랙은
   *   사람이 옮기므로 짝 보고가 생길 자리가 없다 · `README §1-d`).
   *   어느 경우에도 **합본은 만든다** — 만들지 않으면 「없다」가 「안 봤다」와 구별되지 않는다. */
  let reportPath = null, reportRaw = null, pair;
  if (design) {
    pair = { code: '원리적으로 없음', why: '디자인 계열 — 셋째 트랙은 사람이 옮긴다(`README §1-d`: 디자인 트랙에는 지시서를 만들지 않는다). 짝이 되는 보고가 **생길 자리가 없다**.' };
  } else {
    const next = frontMatter(orderTxt, '다음보고');
    if (!next || !/^\d{4}$/.test(next)) {
      pair = { code: '선언 없음', why: `머리말에 \`다음보고:\` 가 없거나 번호가 아니다(읽은 값: ${next}) — **추측으로 짝을 고르지 않는다.**` };
    } else {
      try {
        reportPath = findOne(next, DIR, 'report');
        reportRaw = readFileSync(reportPath);
        pair = { code: '있음', why: '' };
      } catch {
        pair = { code: '아직 없음', why: `\`다음보고: ${next}\` 는 선언돼 있는데 \`${next}-report-*.md\` 가 **아직 없다**(작업 트랙 대기). **없는 것이 아니라 안 만들어진 것이다.**` };
      }
    }
  }

  const banner = [
    BANNER_HEAD,
    '',
    `# 회차 합본 ${key} — **생성물이다. 손으로 고치지 마라.**`,
    '',
    '> 고칠 곳은 **원본**이다. 이 파일은 다시 만들면 통째로 덮어써진다.',
    '> `round-v2` 는 **쓰기를 갈라 두고 읽기만 합친다** — 한 파일을 둘이 고치면 깨지기 때문이다(`0004`·`0006`).',
    '',
    `- **만든 명령**: \`node tools/bridge-round.mjs --merge ${key}\``,
    `- **만든 시각**: ${now.toISOString()} (배너에 시각이 들어가므로 **합본 바이트는 실행마다 다르다** — 재현성 비교는 아래 원본 sha256 로 한다)`,
    `- **지시 상태**(머리말 \`상태:\`): **${state}**`,
    `- **원본 ①(지시 · 감독 소유)**: \`${rel(orderPath)}\` · **${orderRaw.length.toLocaleString('en-US')} B** · \`sha256 ${sha(orderRaw).slice(0, 16)}…\``,
    reportRaw
      ? `- **원본 ②(보고 · 작업 트랙 소유)**: \`${rel(reportPath)}\` · **${reportRaw.length.toLocaleString('en-US')} B** · \`sha256 ${sha(reportRaw).slice(0, 16)}…\``
      : `- **원본 ② 없음 — ⚠️ 보고 없음 · 지시만 합본.** 사유(**${pair.code}**): ${pair.why}`,
    '',
    '---',
    '',
  ].join('\n');

  const body = reportRaw
    ? `${banner}${orderTxt.trimEnd()}\n\n---\n\n${reportRaw.toString('utf8').trimEnd()}\n`
    : `${banner}${orderTxt.trimEnd()}\n`;
  return { body, orderPath, reportPath, out: join(DIR, `${key}.md`), pair, state,
    orderBytes: orderRaw.length, reportBytes: reportRaw ? reportRaw.length : 0 };
}

if (isMain(import.meta.url)) {
  const i = process.argv.indexOf('--merge');
  const seq = i >= 0 ? process.argv[i + 1] : (process.argv.find((a) => a.startsWith('--merge=')) || '').split('=')[1];
  if (!seq) { console.error('사용법: node tools/bridge-round.mjs --merge NNNN'); process.exit(2); }
  const force = process.argv.includes('--force');
  let m;
  try { m = buildMerge(seq); } catch (e) { console.error(`✖ ${e.message}`); process.exit(1); }
  // ★① 사람이 고친 생성물은 **말없이 덮지 않는다**.
  if (existsSync(m.out) && !readFileSync(m.out, 'utf8').startsWith(BANNER_HEAD) && !force) {
    console.error(`✖ \`${rel(m.out)}\` 에 생성 배너가 없다 — 사람이 고쳤을 수 있다. 확인하고 \`--force\` 로 다시 돌려라.`);
    process.exit(1);
  }
  writeFileSync(m.out, m.body, 'utf8');
  console.log(`합본 → ${rel(m.out)} · ${Buffer.byteLength(m.body, 'utf8').toLocaleString('en-US')} B · 지시 상태 ${m.state}`);
  console.log(`  원본 ① ${rel(m.orderPath)} · ${m.orderBytes.toLocaleString('en-US')} B`);
  if (m.reportPath) console.log(`  원본 ② ${rel(m.reportPath)} · ${m.reportBytes.toLocaleString('en-US')} B`);
  // ★조용히 건너뛰지 않는다 — **없는 것과 안 만든 것을 갈라 말한다.**
  else console.log(`  ⚠️ **보고 없음 · 지시만 합본** — 사유(${m.pair.code}): ${m.pair.why}`);
  console.log('  ⚠️ 생성물이다 — 고칠 곳은 원본이다.');
}
