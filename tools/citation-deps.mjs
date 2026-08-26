/**
 * **인용 의존 축** — 아트보드가 **다른 아트보드의 산출물을 물고 있는 자리** 전수 (2026-08-20 신설 · 지시 0058 조건 1).
 *
 * ★**왜** — 웨이브 순서를 정하는 것은 동결의 주제어가 아니라 **「누가 누구의 산출물을 물고 있나」**다.
 *   `14f` 는 **동작**으로 갈렸고, `13j`·`13k`·`14h` 는 **인용 의존**으로 갈렸다(`0058 §1`).
 *   그리고 우리 뿌리 집계는 **「원문 자리」만 세고 「인용 자리」를 안 셌다** — `0051` 의
 *   「가로지름 2→1」이 그래서 거짓이었다. 이 축이 그 자리를 전수한다.
 *
 * ══ 잣대 — **먼저 적는다**(조건 1ⓐ) ═════════════════════════════════════════
 *
 * **표지(marker)** = 두 아트보드에 **같이 나타나는 문자열**. 네 종류로 갈라 센다:
 *   ① `문장`   — 텍스트 노드 하나가 통째로(≥ `SENTENCE_MIN` 자) 다른 장에 **그대로** 있다. 가장 강한 표지.
 *   ② `토큰`   — 낱말 하나(≥ `TOKEN_MIN` 자)가 **제품 카피 코퍼스에 없다**(= 흔한 낱말이 아니다).
 *   ③ `수치`   — `5명`·`3장` 처럼 **수 + 단위**. 2자여도 센다(**예외 · 개수를 찍는다**).
 *   ④ `고유명` — 2자 한글이고 **코퍼스에 없고**, 문서 어딘가에서 **텍스트 노드 한 줄을 통째로 차지한다**
 *              (로스터의 `민수`·`예나` 처럼). 2자여도 센다(**예외 · 개수를 찍는다**).
 *   ★**1판은 ④ 를 「2자 + 코퍼스에 없음」으로만 잡았고 `낭독`·`가독`·`제거`·`유지`·`배지` 가 줄줄이 걸렸다** —
 *     우리 카피에 안 쓰는 평범한 낱말일 뿐이었다. **「이름은 한 줄로 선다」**는 자리 조건을 더해 좁혔다.
 *
 * ★**「흔한 낱말」은 이 문서로 재지 않는다** — 컴프 안에서의 빈도로 거르면 **여러 장에 퍼진 고유명이
 *   먼저 잘린다**(`민수` 는 5장에 있다). 그래서 **바깥 코퍼스**(`content/ko/**`·`i18n/ko.json`)를 쓴다.
 *   그 코퍼스에 **토큰으로** 있으면 흔한 낱말이다. ⚠️ 부분 문자열이 아니라 **토큰**으로 본다 —
 *   `소라` 를 부분 문자열로 세면 57회가 잡히는데 **토큰으로는 0**이다(형태소 경계 · 같은 뿌리의 실물).
 *
 * ⚠️ **발주의 가드와 어긋난 것**(`README §7-4` — 실측을 버리지 말고 가드를 의심한다):
 *   조건 1ⓐ 은 **「3자 미만 금지」**인데, 발주 자신이 첫 케이스로 든 표지가 **`민수`(2자)·`5명`(2자)**다.
 *   3자 바닥을 그대로 걸면 **판정의 근거가 통째로 사라진다.** → 바닥은 **일반 토큰에만** 걸고
 *   ③④ 를 **명시적 예외**로 두고 **개수를 찍는다**(`--strict-3` 로 바닥을 전면 적용해 손실을 볼 수 있다).
 *
 * ⚠️ **이 축이 못 보는 것**:
 *   · **방향을 모른다** — 「A 가 B 를 물었다」인지 「둘 다 C 를 물었다」인지 텍스트만으론 못 가른다.
 *     그래서 **쌍으로만** 적고 **판정하지 않는다**(조건 1ⓔ).
 *   · **같은 사람이 예시를 재사용한 습관**과 **설계상의 의존**을 구별하지 못한다(감독 예상 「가」의 그 물음).
 *   · 그림·색·배치는 안 본다(텍스트 노드뿐).
 *
 *   node tools/citation-deps.mjs           전수
 *   node tools/citation-deps.mjs --strict-3  2자 예외를 끄고 손실을 본다
 */
import { readFileSync, existsSync, readdirSync } from 'node:fs';
import { fileURLToPath } from 'node:url';
import { dirname, join, normalize } from 'node:path';
import { isMain } from './_is-main.mjs';
import { slice, loadLive } from './comp-artboard-slice.mjs';
import { artboardIds } from './comp-mirror-diff.mjs';
import { WAVE_ARTBOARDS } from './comp-coverage-matrix.mjs';
import { tokenize, copyCorpus, personNames, NAME_LEN as NAME_LEN_SSOT } from './_comp-names.mjs';

export { tokenize, copyCorpus };

const ROOT = normalize(join(dirname(fileURLToPath(import.meta.url)), '..'));

/** 잣대 상수 — **수를 인용할 때 같이 인용한다**(바꾸면 수가 바뀐다). */
export const TOKEN_MIN = 3;      // 일반 토큰 바닥(조건 1ⓐ)
export const SENTENCE_MIN = 8;   // 「문장 재사용」으로 셀 최소 길이
export const NAME_LEN = NAME_LEN_SSOT;   // 고유명 예외 길이(정본은 `_comp-names.mjs`)

const isNumeric = (t) => /^\d+[가-힣A-Za-z]+$/.test(t);

/**
 * 한 아트보드의 표지 — `{marker, kind}` 목록.
 * @param {string[]} lines 텍스트 노드
 * @param {Set<string>} corpus 흔한 낱말 집합
 */
export function markersOf(lines, corpus, { strict3 = false, standalone = null } = {}) {
  const out = new Map();
  const add = (marker, kind) => { if (!out.has(marker)) out.set(marker, kind); };
  for (const raw of lines) {
    const line = raw.trim();
    if (line.length >= SENTENCE_MIN) add(line, '문장');
    for (const t of tokenize(line)) {
      if (corpus.has(t)) continue;                       // 흔한 낱말
      if (t.length >= TOKEN_MIN) { add(t, '토큰'); continue; }
      if (strict3) continue;                             // ★바닥을 전면 적용하면 아래 둘이 사라진다
      if (isNumeric(t)) { add(t, '수치'); continue; }     // `5명` — 2자 예외
      // ★자리 조건 — 문서 어딘가에서 **한 줄을 통째로** 차지한 적이 있어야 이름 후보다.
      if (t.length === NAME_LEN && /^[가-힣]+$/.test(t) && (!standalone || standalone.has(t))) add(t, '고유명');
    }
  }
  return out;
}

/** 아트보드 → 웨이브. 없으면 `null` — **지어내지 않는다**. */
export const waveOfArt = (art) => {
  for (const [w, arts] of Object.entries(WAVE_ARTBOARDS)) if (arts.includes(art)) return w;
  return null;
};

/**
 * 전수 감사. **상한 없다**(조건 1ⓑ).
 * @returns {{arts:number, corpusFiles:number, common:number, markers:object[], crossWave:object[], exceptions:object}}
 */
/**
 * ★**한 프로세스 안에서 같은 값을 다시 만들지 않는다** — 스냅샷은 실행 중에 안 바뀐다.
 * 이유는 성능이 아니라 **게이트 시간**이다: 테스트가 이 축을 여러 번 부르면서 `npm test` 가
 * `qa` 의 240s 상한에 닿아 **테스트 축이 「개수 미추출」로 빨개졌다**(실측). 캐시가 그걸 되돌린다.
 * ⚠️ 캐시 키는 **옵션뿐**이다 — 파일이 도중에 바뀌는 상황(재임포트)은 프로세스를 새로 띄운다.
 */
const _auditCache = new Map();

export function audit({ strict3 = false } = {}) {
  const ck = strict3 ? 'strict3' : 'full';
  if (_auditCache.has(ck)) return _auditCache.get(ck);
  const live = loadLive();
  if (!live) return { skip: '컴프 스냅샷 부재' };
  const { set: corpus, files: corpusFiles } = copyCorpus();
  const ids = artboardIds(live);

  // ★먼저 **한 줄을 통째로 차지한 낱말**을 모은다(고유명의 자리 조건).
  const linesOf = new Map();
  const standalone = new Set();
  for (const id of ids) {
    const s = slice(live, id);
    if (!s) continue;
    const lines = s.lines.filter((l) => l !== id);
    linesOf.set(id, lines);
    for (const l of lines) { const t = l.trim(); if (/^[가-힣]{2}$/.test(t)) standalone.add(t); }
  }

  // ★**줄바꿈을 넘어 본다**(2판) — `14b` 는 `민수님이` / `제일 늦게 자요` 로 **두 줄**인데
  //   `14e` 는 한 줄이다. 노드 단위로만 맞대면 **발주가 첫 케이스로 든 그 인용이 안 잡힌다.**
  //   그래서 문장 표지는 상대 장의 **이어붙인 본문**에서 찾는다(공백 정규화).
  const joined = new Map();
  for (const [id, lines] of linesOf) joined.set(id, lines.join(' ').replace(/\s+/g, ' '));

  const byArt = new Map();
  let commonDropped = 0, sentenceN = 0;
  for (const [id, lines] of linesOf) {
    for (const l of lines) for (const t of tokenize(l)) if (corpus.has(t)) commonDropped += 1;
    const m = markersOf(lines, corpus, { strict3, standalone });
    sentenceN += [...m.values()].filter((k) => k === '문장').length;
    byArt.set(id, m);
  }

  // 표지 → 그 표지를 가진 아트보드들
  const where = new Map();
  for (const [art, m] of byArt) {
    for (const [marker, kind] of m) {
      if (!where.has(marker)) where.set(marker, { marker, kind, arts: [] });
      where.get(marker).arts.push(art);
    }
  }
  // 문장 표지는 **이어붙인 본문**으로 한 번 더 넓힌다(줄바꿈이 끊어 놓은 인용을 잇는다).
  let bridged = 0;
  for (const r of where.values()) {
    if (r.kind !== '문장') continue;
    for (const [id, text] of joined) {
      if (r.arts.includes(id)) continue;
      if (text.includes(r.marker)) { r.arts.push(id); bridged += 1; }
    }
  }
  // 이름 후보 = 한 줄로 서고 **코퍼스에 없는** 2자(고유명 잣대와 같은 집합).
  const names = new Set([...standalone].filter((t) => !corpus.has(t)));
  const markers = [...where.values()].filter((r) => r.arts.length >= 2);
  for (const r of markers) {
    // ★**참여자 표지 ↔ 문구 표지** — 감독 예상 「가」(예시 재사용 습관)를 가르는 데 필요한 분류다.
    //   참여자 = **이름 후보**(한 줄로 서고 코퍼스에 없는 2자)가 **토큰으로** 들어 있거나 `\d+명`.
    //   ⚠️ 1판은 `marker.includes(name)` 로 봤다가 「한 줄로 선 2자」 67개(상태·오늘·빨강…)를 다 이름으로 쳐서
    //   `prefers-reduced-motion` 쌍까지 「참여자」가 됐다. **부분 문자열이 아니라 토큰**으로 본다(같은 뿌리의 세 번째 실물).
    r.group = (r.kind === '고유명' || /^\d+명$/.test(r.marker)
      || tokenize(r.marker).some((t) => names.has(t) || /^\d+명$/.test(t)
        || (t.length > NAME_LEN && names.has(t.slice(0, NAME_LEN)) && /^(님|이|가|은|는|와|과|도|의)/.test(t.slice(NAME_LEN)))))
      ? '참여자' : '문구';
    r.waves = [...new Set(r.arts.map(waveOfArt))];
    r.declaredWaves = r.waves.filter(Boolean);
    r.crossWave = r.declaredWaves.length >= 2;
  }
  markers.sort((a, b) => (b.crossWave - a.crossWave) || (b.marker.length - a.marker.length));
  const exceptions = {
    수치: markers.filter((r) => r.kind === '수치').length,
    고유명: markers.filter((r) => r.kind === '고유명').length,
  };
  const out = { arts: ids.length, corpusFiles, common: commonDropped, sentenceN, standalone: standalone.size,
    names: [...names], bridged, markers, crossWave: markers.filter((r) => r.crossWave), exceptions, strict3,
    groups: { 참여자: markers.filter((r) => r.group === '참여자').length,
      문구: markers.filter((r) => r.group === '문구').length } };
  _auditCache.set(ck, out);
  return out;
}

/** 아트보드 쌍으로 접기 — **어느 두 장이 무엇으로 묶였나**. 방향은 안 정한다. */
export function pairs(markers) {
  const map = new Map();
  for (const r of markers) {
    for (let i = 0; i < r.arts.length; i += 1) {
      for (let j = i + 1; j < r.arts.length; j += 1) {
        const key = [r.arts[i], r.arts[j]].sort().join('↔');
        // ★표시 순서와 웨이브 순서를 맞춘다 — 어긋나면 라벨이 내용과 다른 말을 한다.
        const [a, b] = [r.arts[i], r.arts[j]].sort();
        if (!map.has(key)) map.set(key, { pair: key, a, b, markers: [] });
        map.get(key).markers.push({ marker: r.marker, kind: r.kind, group: r.group });
      }
    }
  }
  const out = [...map.values()];
  for (const p of out) {
    p.waves = [waveOfArt(p.a), waveOfArt(p.b)];
    p.crossWave = !!(p.waves[0] && p.waves[1] && p.waves[0] !== p.waves[1]);
    p.group = p.markers.some((m) => m.group === '참여자') ? '참여자' : '문구';
  }
  return out.sort((a, b) => (b.crossWave - a.crossWave) || (b.markers.length - a.markers.length));
}

/**
 * ★**뿌리 × 인용 자리** — `0051` 의 「가로지름 2 → 1」을 **다시 잰다**(조건 1ⓓ).
 *
 * 뿌리 집계는 **결함의 원문 자리**만 센다. 그런데 그 문장이 **다른 장에 인용돼 있으면**
 * 고칠 자리도 거기까지다 — `0051` 은 그 자리를 안 세고 「B 는 한 웨이브 안」이라고 적었다.
 *
 * 잣대(**둘을 갈라 낸다** — 강한 쪽만으로도 결론이 서는지 보이기 위해):
 *   · `문장` — 원문 장의 텍스트 노드(≥8자)가 **그대로** 있는 장. 가장 강하다.
 *   · `+참여자` — 거기에 이름·인원수 표지까지 더한 것.
 * ⚠️ **방향은 여전히 모른다** — 「저기가 여기를 인용했다」가 아니라 「같은 문자열이 두 곳에 있다」다.
 */
export async function rootCitationSpan() {
  const m = await import('./comp-coverage-matrix.mjs');
  const live = loadLive();
  if (!live) return { skip: '컴프 스냅샷 부재' };
  const { rows } = m.matrix(live);
  const rt = m.rootCounts(rows);
  const a = audit();
  /** @param {(r:object)=>boolean} pick 어떤 표지를 「인용」으로 셀지 — **잣대를 인자로 받는다**(수를 인용할 때 같이 인용한다). */
  const linked = (arts, pick) => {
    const out = new Set(arts);
    for (const r of a.markers) {
      if (!pick(r)) continue;
      if (!r.arts.some((x) => arts.includes(x))) continue;
      for (const x of r.arts) out.add(x);
    }
    return [...out];
  };
  const out = rt.roots.map((e) => {
    const s1 = linked(e.arts, (r) => r.kind === '문장');
    const s2 = linked(e.arts, (r) => r.kind === '문장' || r.group === '참여자');
    // ★**좁힌 판** — 결함 문장이 아니라 **스펙 상용구**(`prefers-reduced-motion`)로 이어진 자리를 뺀다.
    //   넓은 판만 내면 「가로지름」이 **문구 재사용의 그림자**가 된다(감독 예상 「가」의 그 함정).
    const s3 = linked(e.arts, (r) => r.kind === '문장' && r.group === '참여자');
    const w = (set) => [...new Set(set.map(waveOfArt).filter(Boolean))];
    return { root: e.root, arts: e.arts, waves: e.waves,
      citedArts: s1, citedWaves: w(s1), citedArts2: s2, citedWaves2: w(s2),
      strictArts: s3, strictWaves: w(s3) };
  });
  return {
    declaredCross: out.filter((e) => e.waves.length >= 2).length,
    citedCross: out.filter((e) => e.citedWaves.length >= 2).length,
    citedCross2: out.filter((e) => e.citedWaves2.length >= 2).length,
    strictCross: out.filter((e) => e.strictWaves.length >= 2).length,
    roots: out,
  };
}

/* ══ 합류 산출물의 **도착** (2026-08-20 신설 · 지시 0060 조건 1) ═══════════════
 * ★**문자열 일치는 예시 재사용과 구별되지 않지만, 「산출물의 도착」은 구별된다.**
 *   `민수` 는 데모 이름이라 39/71 장에 퍼져 있다(`audit()` 실측) — 그래서 이름만으로는 아무것도 안 갈린다.
 *   그런데 **합류가 만들어 내는 것**은 다르다: 취향 2픽으로 **생성된 캐릭터명**(`13k`) · **방 코드** ·
 *   **소스 배지 4종**. 이것들이 R4 화면에 **있으면** R4 는 합류 이후를 그린 것이고, **없으면** 이전이다.
 *
 * ★**「도착」은 동작이다**(조건 1ⓒ) — 같은 문자열이 **다른 뜻**으로 쓰인 것은 도착이 아니다:
 *   · `14d` 의 이름 칩(예나·민수·지훈·소라·현우) = **소스 배지 없는 이름** → **이름만**(도착 아님)
 *   · `8a`·`6b`·`5b` 의 `호스트` = 방/보드의 **역할어** → **역할어만**(합류 산출물이 아니다)
 *   기계 잣대: 그 장에 **소스 배지나 방 코드가 같이 있나**(합류 체계가 그 화면에 서 있나).
 *
 * ⚠️ **못 보는 것**: 텍스트 노드뿐이다(아이콘·색·배치 안 봄) · 스냅샷 한 판본 · **판정은 안 한다**(조건 1ⓓ).
 */
export const ARRIVAL_MARKERS = Object.freeze([
  { s: '한여름 불꽃', kind: '캐릭터명', why: '`13k` 이 취향 2픽으로 **만들어 내는** 이름 — 「이 이름으로 케미 보드에 올라가요」' },
  /* ★★2026-08-26(RC16 ②) — **컴프의 방 코드가 `4B2K` → `482619` 로 바뀌었다**(6자리 통일 ·
   *   `5a` 입력 필드는 **원래부터 6자리**였고 `api/room.php` 도 6자리 숫자였다 — 어긋나 있던 것은 `14h` 뿐).
   *   ⚠️ 이 니들은 **컴프 값의 사본**이라 값이 바뀌면 썩는다 — 이번에 `D9` 가 그것을 잡았다.
   *   ★**사본이 썩는 것은 결함 발견이 아니라 잣대가 낡은 것이다** — 값을 옮겨 적고 사유를 남긴다. */
  { s: '482619', kind: '방 코드', why: '`14h` 로스터 머리의 방 식별자(RC16 ②로 6자리 통일 · 옛 값 `4B2K`)' },
  { s: '🔥 생일', kind: '소스 배지', why: '`13j` 의 4소스 중 하나가 로스터에 붙은 형태' },
  { s: '🐯 띠', kind: '소스 배지', why: '위와 같다' },
  { s: '🌸 취향', kind: '소스 배지', why: '위와 같다' },
  { s: '🎭 캐릭터', kind: '소스 배지', why: '위와 같다' },
  { s: '호스트', kind: '역할어', why: '★합류 산출물이 아니라 **역할 이름**이다 — 갈라 세는 대조군' },
]);

/**
 * ★**만드는 자리**(산출처) — 도착과 갈라야 한다. `13k` 는 캐릭터명을 **만들고**, `13j` 는 소스를 **고르게** 한다.
 * 그 두 장을 「이름만 있는 장」에 넣으면 **만드는 쪽과 받는 쪽이 같은 칸에 앉는다.**
 */
export const MAKER_MARKERS = Object.freeze([
  { s: '이 이름으로', art: '13k', why: '「이 이름으로 케미 보드에 올라가요」 — 캐릭터명을 만들어 보드로 보낸다' },
  { s: '어떻게 참여할래요', art: '13j', why: '「어떻게 참여할래요?」 — 4소스 중 하나를 고르게 한다' },
]);

/**
 * R4 의 장들 — 「도착했나」를 묻는 대상.
 *
 * ★★**사본이었다**(2026-08-23 · 지시 0080 조건 1ⓑ). `['14a','14b','14c','14g']` 를 **손으로 적어 뒀는데**,
 *   `WAVE_ARTBOARDS.R4` 는 **이미 이 파일이 수입하고 있었다** — 베낄 이유가 없었다.
 *   `0077` 이 `14c-2` 를 R4 에 넣자 **정본은 5 장이 됐고 이 사본은 4 장에 머물렀다** ⇒
 *   합류 산출물 도착 검사가 **`14c-2` 를 안 봤다**(조용히).
 *   ★**사본은 그 순간의 정본이다 — 정본이 움직이면 거짓이 된다.**
 *
 * ⚠️ 이름을 `R4_FOUR` 로 두지 않는다 — **개수를 이름에 박으면 그 이름이 또 사본**이다.
 *   (실측: 출력이 「R4 **4장**」을 찍고 있었는데 웨이브는 5 장이었다.)
 * ⚠️ **결론은 안 바뀐다**(실측: `14c-2` 의 판정은 이미 `—` 다) — 넓어진 것은 **관측 범위**다.
 */
export const R4_ARTS = Object.freeze([...WAVE_ARTBOARDS.R4]);
/** @deprecated 옛 이름 — 개수를 이름에 박은 자리. 부르는 쪽이 남아 있어 한동안 둔다. */
export const R4_FOUR = R4_ARTS;

export function arrivalSweep() {
  const live = loadLive();
  if (!live) return { skip: '컴프 스냅샷 부재' };
  const ids = artboardIds(live);
  const linesOf = new Map();
  for (const id of ids) { const s = slice(live, id); if (s) linesOf.set(id, s.lines.filter((l) => l !== id)); }

  // ★**좁은 판을 쓴다** — `audit().names`(느슨)는 `빨강`·`수국`·`가을`(13k 취향 칩)까지 이름으로 세어
  //   「이름만 있는 장」이 부풀었다(25 → 아래 수). 로스터 자리 규칙으로 좁힌 `personNames` 가 정본이다.
  const names = personNames(live);
  const loose = new Set(audit().names);
  const has = (id, str) => (linesOf.get(id) || []).some((l) => l.includes(str));
  const badgeIds = ids.filter((id) => ARRIVAL_MARKERS.filter((m) => m.kind === '소스 배지').some((m) => has(id, m.s)));
  /* ★★2026-08-26 — 여기 `'4B2K'` 가 **리터럴로 한 번 더** 박혀 있었다(`ARRIVAL_MARKERS` 와 **같은 값 두 곳**).
   *   RC16 이 값을 바꾸자 등재는 고쳐도 **이 줄이 조용히 0 을 냈다** — ★**사본은 한 곳에서 판다.**
   *   ⇒ 배지와 같은 방식으로 **등재에서 파생**한다. 값이 또 바뀌어도 여기는 안 고친다. */
  const codeIds = ids.filter((id) => ARRIVAL_MARKERS.filter((m) => m.kind === '방 코드').some((m) => has(id, m.s)));
  // ★합류 체계가 그 화면에 **서 있나** — 도착 판정의 기계 잣대.
  const systemIds = new Set([...badgeIds, ...codeIds]);

  const markers = ARRIVAL_MARKERS.map((m) => {
    const arts = ids.filter((id) => has(id, m.s));
    return { ...m, arts, waves: arts.map((a) => waveOfArt(a) || '미배정'),
      inR4: arts.filter((a) => R4_FOUR.includes(a)) };
  });

  // 아트보드별 — 이름이 있나 · 합류 체계가 서 있나(둘을 갈라 적는다).
  const perArt = ids.map((id) => {
    const ls = linesOf.get(id) || [];
    const nameHits = [...names].filter((n) => ls.some((l) => l.trim() === n));
    const looseHits = [...loose].filter((n) => ls.some((l) => l.trim() === n));
    const maker = MAKER_MARKERS.some((m) => ls.some((l) => l.includes(m.s)));
    return { art: id, wave: waveOfArt(id) || '미배정', names: nameHits, looseNames: looseHits, maker,
      system: systemIds.has(id),
      verdict: systemIds.has(id) ? '도착' : (maker ? '산출처' : (nameHits.length ? '이름만' : '—')) };
  });

  const arrivedInR4 = markers.filter((m) => m.kind !== '역할어').flatMap((m) => m.inR4);
  return { arts: ids.length, markers, perArt, systemIds: [...systemIds],
    arrivedInR4, r4Arrival: arrivedInR4.length > 0,
    names: [...names], looseNames: [...loose],
    makers: perArt.filter((p) => p.verdict === '산출처'),
    nameOnly: perArt.filter((p) => p.verdict === '이름만'),
    nameOnlyLoose: perArt.filter((p) => !p.system && p.looseNames.length),
    arrived: perArt.filter((p) => p.verdict === '도착') };
}

if (isMain(import.meta.url)) {
  const strict3 = process.argv.includes('--strict-3');
  const a = audit({ strict3 });
  if (a.skip) { console.log(`SKIP — ${a.skip}`); process.exit(0); }
  const ps = pairs(a.markers);
  console.log(`인용 의존 — 아트보드 ${a.arts} · **표지 ${a.markers.length}건**(2장 이상 공유)`
    + ` · **쌍 ${ps.length}** · ★**웨이브 가로지름 ${ps.filter((p) => p.crossWave).length}쌍**`
    + `${strict3 ? ' · **--strict-3(2자 예외 끔)**' : ` · 2자 예외 = 수치 ${a.exceptions.수치} · 고유명 ${a.exceptions.고유명}`}`);
  console.log(`  잣대 — 문장 ≥${SENTENCE_MIN}자 · 토큰 ≥${TOKEN_MIN}자 · 흔한 낱말은 **제품 카피 코퍼스**(${a.corpusFiles}파일)의 토큰으로 거른다`
    + ` · 거른 토큰 출현 ${a.common}회 · **방향은 안 정한다**(조건 1ⓔ)`);
  const shown = ps.filter((p) => p.crossWave);
  for (const p of shown) {
    const ms = p.markers.slice(0, 6).map((m) => `${m.kind}「${m.marker.length > 24 ? `${m.marker.slice(0, 24)}…` : m.marker}」`).join(' · ');
    console.log(`    ${p.crossWave ? '⛔' : '·'} [${p.group}] ${p.pair.padEnd(9)} [${p.waves.map((w) => w || '미배정').join('↔')}] ${p.markers.length}표지 — ${ms}`
      + `${p.markers.length > 6 ? ` … 외 ${p.markers.length - 6}` : ''}`);
  }
  console.log(`  … 웨이브 안에서만 묶인 쌍 **${ps.length - shown.length}** 은 위에 안 찍었다(전수는 \`audit()\` 반환값에 있다 — **자른 수를 적는다**).`);
  console.log('  ⚠️ **방향을 모른다** — 「A 가 B 를 물었다」인지 「둘 다 셋째를 물었다」인지 텍스트만으론 못 가른다. 등재만이다.');
  console.log('  ⚠️ **예시 재사용과 설계 의존을 구별 못 한다** — 같은 사람이 그렸으면 습관일 수 있다(감독 예상 「가」).');

  // ★조건 1(지시 0060) — 합류 산출물의 도착. **판정은 안 한다**(ⓓ).
  const av = arrivalSweep();
  console.log('');
  console.log('합류 산출물의 도착(지시 0060 조건 1) — **문자열 일치가 아니라 동작 축**');
  for (const m of av.markers) {
    console.log(`    ${m.kind === '역할어' ? '·' : '◆'} ${m.s.padEnd(8)} [${m.kind}] ${m.arts.length}장: ${m.arts.map((a, i) => `${a}(${m.waves[i]})`).join(' ')}`
      + `${m.inR4.length ? `  ← ★R4 ${R4_ARTS.length}장 중 ${m.inR4.join('·')}` : ''}`);
  }
  // ★개수를 문자열에 박지 않는다 — 박으면 그 숫자가 **또 하나의 사본**이 된다(실측: 「4장」이 5장을 가리켰다).
  console.log(`  ★**R4 ${R4_ARTS.length}장(${R4_ARTS.join('·')})에 합류 산출물이 도착했나 — ${av.r4Arrival ? '**있다**' : '**없다**'}**`
    + `(역할어 \`호스트\` 는 합류 산출물이 아니라 제외)`);
  console.log(`  ★**도착 ↔ 산출처 ↔ 이름만**(조건 1ⓒ) — **산출처 ${av.makers.length}**(${av.makers.map((p) => p.art).join('·')} — 만드는 쪽)`
    + ` · 합류 체계가 선 장 **${av.arrived.length}**(${av.arrived.map((p) => p.art).join('·')})`
    + ` · **이름만 있는 장 ${av.nameOnly.length}**(사람 이름 ${av.names.length}개 기준)`
    + ` — 느슨한 잣대로는 ${av.nameOnlyLoose.length}장(${av.looseNames.length}개 후보 · 취향 칩까지 이름으로 센다)`);
  console.log(`      이름만: ${av.nameOnly.map((p) => `${p.art}[${p.names.join(',')}]`).join(' ')}`);
  console.log('  ⚠️ 기계 잣대 = 「그 장에 소스 배지나 방 코드가 같이 있나」 — **텍스트 노드만** 본다(아이콘·배치 미관측).');

  const rc = await rootCitationSpan();
  console.log(`
뿌리 × 인용 자리(조건 1ⓓ · \`0051\` 재측정) — 선언 자리만 볼 때 가로지름 **${rc.declaredCross}**`
    + ` → ★**참여자 「문장」만 세도 ${rc.strictCross}** → 문장 전부 ${rc.citedCross} → +이름 토큰까지 ${rc.citedCross2}`);
  console.log('    ⚠️ 잣대마다 수가 다르다 — 넓은 판은 `prefers-reduced-motion`(스펙 상용구)·데모 이름으로도 이어진다.'
    + ' **좁은 판(참여자 문장)이 결론에 쓸 수다.**');
  const nameArts = new Set();
  for (const r of a.markers) if (r.group === '참여자') for (const x of r.arts) nameArts.add(x);
  console.log(`    ★**데모 이름·인원수는 아트보드 ${nameArts.size}/${a.arts} 장에 퍼져 있다** — 이름 자체는 R4·R6 만의 것이 아니다`
    + `(감독 예상 「가」의 그 물음에 대한 실측 · 이름 후보 ${a.names.length}개).`);
  for (const e of rc.roots) {
    console.log(`    ● ${e.root.padEnd(16)} 선언 ${e.arts.join('·')} [${e.waves.join('·') || '미배정'}]`
      + `  → 참여자 인용 ${e.strictArts.join('·')} [${e.strictWaves.join('·')}]`
      + `${e.strictWaves.length > e.waves.length ? '  ← ★**인용 자리를 세니 가로지른다**' : ''}`);
  }
  process.exit(0);
}
