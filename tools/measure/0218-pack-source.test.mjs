/**
 * ★★**상시 잠금 — 새 팩의 문장은 전부 출처가 있다** (`0218` 조건 4-a · `0217 §2` S1 승격).
 *
 * ★왜 승격했나 — `0216` 의 S1 은 「그 회차 발주」 하나만 봤다. 문구는 회차마다 늘고, 늘 때마다
 *   **발주 파일이 하나 더 생긴다.** 한 회차만 보는 잣대는 다음 회차에 원리적으로 못 본다.
 *   ⇒ **발주 전부 + 옛 팩 전부**를 훑는다. 새 문구가 **출처 없이** 들어오면 여기서 빨개진다
 *   (= 「코드가 만든 문구 0」의 자 · Kenny 2026-09-08 「코드는 디자인을 만들지 않는다」).
 *
 * 출처는 둘뿐이다:
 *   ① **감독 발주** `.Lumi_doc/supervisor/*.md` — 감독이 쓴 문장(ⓒ 수리본 · 신설 문구).
 *   ② **옛 팩** `content/ko/*.json` — ⓐ 그대로 옮긴 것(타로 core · 리추얼 `orthodox`).
 * ⛔셋째는 없다. 코드가 지어낸 문장이 그 자리에 오면 이 시험이 빨개진다.
 *
 * ⚠️안 보는 것: 문장이 **좋은가** · **옳은 자리**에 갔는가(그건 이식 표 축이다) · vi ·
 *   빈 값(아직 안 채운 자리는 여기서 볼 것이 없다).
 */
import { test } from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync, readdirSync, existsSync } from 'node:fs';
import { fileURLToPath } from 'node:url';
import { dirname, join, normalize } from 'node:path';

const ROOT = normalize(join(dirname(fileURLToPath(import.meta.url)), '../..'));
const V2 = join(ROOT, 'content', 'ko', '_v2');
const SUP = join(ROOT, '.Lumi_doc', 'supervisor');
const OLD = join(ROOT, 'content', 'ko');

/** 새 팩의 **값이 든 자리** 전부 — `{키: 문장}` 한 층. */
export function newPackValues() {
  const out = [];
  for (const f of readdirSync(V2).filter((n) => n.endsWith('.json'))) {
    const o = JSON.parse(readFileSync(join(V2, f), 'utf8'));
    for (const [k, v] of Object.entries(o)) if (typeof v === 'string' && v !== '') out.push({ file: f, key: k, text: v });
  }
  return out;
}

/** 출처 뭉치 — 발주 전부 + 옛 팩 전부(한 문자열로 이어 붙여 `includes` 로 본다). */
export function sourceBlobs() {
  const orders = readdirSync(SUP).filter((n) => n.endsWith('.md'))
    .map((n) => ({ what: `supervisor/${n}`, src: readFileSync(join(SUP, n), 'utf8') }));
  const packs = readdirSync(OLD).filter((n) => n.endsWith('.json'))
    .map((n) => ({ what: `content/ko/${n}`, src: readFileSync(join(OLD, n), 'utf8') }));
  /* ③ **0451③ 확정 문구**(총괄 승인 2026-12-02) — `docs/copy-*` 의 확정문 JSON 과, 전후표 md 의
     **마지막 칸(고친 뒤)** 만. 전후표의 앞 칸(옛 글자)은 출처로 치지 않는다. */
  const approved = readdirSync(join(ROOT, 'docs')).filter((n) => /^copy-.*((approved|resolutions)\.json|amend\.md)$/.test(n))
    .map((n) => {
      const src = readFileSync(join(ROOT, 'docs', n), 'utf8');
      if (!n.endsWith('.md')) return { what: `docs/${n}`, src };
      const after = src.split('\n').filter((l) => l.startsWith('|'))
        .map((l) => l.replace(/\|\s*$/, '').split('|').pop().trim().replace(/^`|`$/g, ''));
      return { what: `docs/${n}`, src: after.join('\n') };
    });
  return [...orders, ...packs, ...approved];
}

/** JSON 안의 문장은 `"` 로 감싸여 이스케이프될 수 있다 — 두 모양을 다 본다. */
const inSource = (text, blobs) => {
  const esc = JSON.stringify(text).slice(1, -1);
  return blobs.find((b) => b.src.includes(text) || b.src.includes(esc)) || null;
};

test('S1 — 새 팩의 **모든 문장**이 발주 또는 옛 팩 안에 **바이트로** 있다', () => {
  const vals = newPackValues();
  const blobs = sourceBlobs();
  assert.ok(vals.length > 50, `값이 든 자리가 ${vals.length} 뿐 — 이 시험이 공허하다`);
  assert.ok(blobs.length > 10, `출처 파일이 ${blobs.length} 뿐 — 스캔이 비었다`);
  /* ★★**손으로 앉힌 `ganji.json` 의 출처는 04장이다**(2026-09-28 · `0309 §2-2` 「원본 = 04장」 ·
     `0286` 간지 표기도 04장). ⛔넓히는 것은 **그 한 파일**뿐이고 **그 한 장**뿐이다 — 다른 팩 문장은
     여전히 발주·옛 팩에서만 찾는다(04장의 긴 산문이 다른 팩 문장의 출처 노릇을 하지 않게). */
  const ch04 = { what: 'spec-v2/04', src: readFileSync(join(ROOT, '.Lumi_doc', 'spec-v2', '04-natal-data-model.md'), 'utf8') };
  /* ★궁합 화면의 다른 표현 팩 `couplealt.json`(2026-12-14 · design_1213b (f))의 출처는 전후표 한 장의
     **마지막 칸**이다. ⛔넓히는 것은 그 한 파일 · 그 한 장뿐 — 다른 팩은 이 표를 출처로 못 쓴다. */
  const altDoc = {
    what: 'docs/copy-couplealt-1214.md',
    src: readFileSync(join(ROOT, 'docs', 'copy-couplealt-1214.md'), 'utf8').split('\n').filter((l) => l.startsWith('|'))
      .map((l) => l.replace(/\|\s*$/, '').split('|').pop().trim()).join('\n'),
  };
  const extra = { 'ganji.json': ch04, 'couplealt.json': altDoc };
  const orphan = vals.filter((v) => !inSource(v.text, extra[v.file] ? [...blobs, extra[v.file]] : blobs));
  assert.deepEqual(orphan.map((v) => `${v.key} — ${v.text.slice(0, 30)}`), [],
    '출처 없는 문장이 팩에 있다 — 코드가 문구를 만들었거나, 옮기다 글자가 바뀌었다');
});

test('S2 — 뮤테이션: **한 글자만 바꿔도** 잡힌다 (S1 이 공허하지 않다)', () => {
  const blobs = sourceBlobs();
  const one = newPackValues()[0];
  assert.ok(inSource(one.text, blobs), '전제 확인 — 원본은 출처에 있다');
  assert.equal(inSource(`${one.text}ZZ`, blobs), null, '꼬리를 붙였는데도 출처에 있다고 한다');
  const bent = `${one.text.slice(0, -2)}ZZ`;
  assert.equal(inSource(bent, blobs), null, '끝 두 글자를 바꿨는데도 통과한다 — 잣대가 없다');
});

test('S3 — 출처 둘이 **둘 다 실제로 쓰인다**(한쪽만 쓰이면 나머지 축은 공허하다)', () => {
  const blobs = sourceBlobs();
  const vals = newPackValues();
  const from = vals.map((v) => inSource(v.text, blobs)).filter(Boolean);
  const kinds = new Set(from.map((b) => (b.what.startsWith('supervisor/') ? '발주'
    : b.what.startsWith('docs/') ? '확정 문구' : '옛 팩')));
  // 0451③ 이 옛 팩에서 옮겨 온 문장을 전부 다시 써서, 지금 쓰이는 출처는 발주와 확정 문구 둘이다.
  assert.deepEqual([...kinds].sort(), ['발주', '확정 문구'],
    `출처가 한 종류뿐이다(${[...kinds].join(',')}) — 다른 축은 아직 안 잼`);
});

test('S4 — 훑는 발주가 **한 회차가 아니다**(승격의 요점)', () => {
  const orders = sourceBlobs().filter((b) => b.what.startsWith('supervisor/'));
  assert.ok(orders.length >= 10, `발주 ${orders.length} 개만 훑는다 — 회차별 잣대로 되돌아갔다`);
  // 그리고 새 팩이 실제로 **여러 발주**에서 왔는지(지금은 한 회차라도, 축이 열려 있는지 본다).
  assert.ok(existsSync(join(SUP, '0216-order-meaning-and-display-are-two-things.md')));
});
