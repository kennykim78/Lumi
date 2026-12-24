/**
 * 리추얼·저널 로컬 저장소 — DW-2R R0 (2026-08-06 신설).
 *
 * ★ **로컬 전용이다.** 서버(`api/`)·GA4 로 **값이 나가지 않는다.**
 *   분석은 "했는가/안 했는가" **여부 이벤트만** 발화하고, 고른 카드·적은 문장은 기기에 남는다.
 *   (제3자 데이터 최소화 · 결과 비공개 기본 — 불변 원칙과 §D P0 계열)
 *
 * 스키마(둘 다 `lumi:` 접두라 "내 데이터 삭제"의 `lumi:*` 일괄 삭제에 자동 포함된다):
 *
 *   lumi:ritual   { v:1, [date]: { picked:string, at:string, skipped?:boolean, answer?:string } }
 *                 date = 'YYYY-MM-DD' · **하루 1회 확정**(재방문·재선택 불가 — 컴프 13c)
 *   lumi:journal  { v:1, entries: [{ date, kind, text, at }] }
 *                 kind = 'reflection'|'evening'|'weekly' · text = **사용자가 적은 문장**(최민감)
 *
 * ★ 하루 고정(`lumi:ritual` 의 date 키)은 **비결정 소스 목록의 18번째**다 —
 *   하네스는 날짜를 `harness-clock.mjs` 로 고정하므로 같은 날에 같은 상태를 재현한다.
 *
 * 삭제: `clearRitual()` 이 저장소 키와 **인메모리 폴백**을 함께 지운다
 *   (`clearSelfMemory`·`clearReports` 선례 — localStorage 차단 환경에서 세션 잔존 0).
 */
const RITUAL_KEY = 'lumi:ritual';
const JOURNAL_KEY = 'lumi:journal';
const SCHEMA_V = 1;

/** localStorage 차단(사생활 모드·iOS)에서도 세션 동안 동작하는 폴백. 삭제 대상에 포함된다. */
let _memory = { ritual: null, journal: null };
/** 저장하지 못한 칸 — 저장소의 옛 값보다 메모리의 새 값이 이긴다. */
const _unsaved = new Set();

function store() {
  try { return typeof localStorage !== 'undefined' ? localStorage : null; } catch { return null; }
}
function read(key, fallbackField, empty) {
  const s = store();
  if (!s || _unsaved.has(fallbackField)) return _memory[fallbackField] || empty();
  try {
    const raw = s.getItem(key);
    if (!raw) return empty();
    const o = JSON.parse(raw);
    return o && o.v === SCHEMA_V ? o : empty();   // 스키마 불일치는 조용히 버린다(추측 복구 금지)
  } catch { return _memory[fallbackField] || empty(); }
}
function write(key, fallbackField, value) {
  _memory[fallbackField] = value;
  const s = store();
  if (!s) return false;
  try { s.setItem(key, JSON.stringify(value)); _unsaved.delete(fallbackField); return true; }
  catch { _unsaved.add(fallbackField); return false; }
}

const emptyRitual = () => ({ v: SCHEMA_V });
const emptyJournal = () => ({ v: SCHEMA_V, entries: [] });

/* ── 리추얼(하루 1회 확정) ─────────────────────────────────────────── */

/** 그날의 기록. 없으면 null. */
export function getRitual(date) {
  const all = read(RITUAL_KEY, 'ritual', emptyRitual);
  return (date && all[date]) || null;
}

/**
 * 그날의 선택을 **확정**한다. ★이미 있으면 덮어쓰지 않는다 — 재선택 불가가 사양이다(컴프 13c).
 * @returns {boolean} 새로 확정했으면 true · 이미 있었으면 false
 */
export function setRitual(date, entry) {
  if (!date || !entry) return false;
  const all = read(RITUAL_KEY, 'ritual', emptyRitual);
  if (all[date]) return false;
  all[date] = { ...entry, at: entry.at || date };
  write(RITUAL_KEY, 'ritual', all);
  return true;
}

/* ── 저널(사용자가 적은 문장 · 최민감) ────────────────────────────── */

export function listJournal() {
  return read(JOURNAL_KEY, 'journal', emptyJournal).entries || [];
}

export function addJournal(entry) {
  if (!entry || !entry.date || !entry.kind) return false;
  const j = read(JOURNAL_KEY, 'journal', emptyJournal);
  j.entries = [...(j.entries || []), { ...entry, at: entry.at || entry.date }];
  write(JOURNAL_KEY, 'journal', j);
  return true;
}

/**
 * 저널 한 줄(date · kind 가 같은 첫 줄)에 칸을 더한다 — v2 회수 답(`web/revisitStore.js`)이 쓴다.
 * ★이미 있는 칸은 덮어쓰지 않는다(답은 한 번 — 첫 값이 사실이다).
 * @returns {boolean} 바꿨으면 true
 */
export function patchJournal(date, kind, patch) {
  if (!date || !kind || !patch || typeof patch !== 'object') return false;
  const j = read(JOURNAL_KEY, 'journal', emptyJournal);
  const row = (j.entries || []).find((e) => e.date === date && e.kind === kind);
  if (!row) return false;
  for (const k of Object.keys(patch)) if (row[k] !== undefined) return false;
  Object.assign(row, patch);
  write(JOURNAL_KEY, 'journal', j);
  return true;
}

/* ── 삭제 ─────────────────────────────────────────────────────────── */

/**
 * 리추얼·저널 전량 삭제 — "내 데이터 삭제"(`clearAllLocal`)에서 호출.
 * ★ 인메모리 폴백까지 지운다. `lumi:*` 일괄 삭제만으로는 차단 환경의 세션 잔존이 남는다.
 */
export function clearRitual() {
  _memory = { ritual: null, journal: null };
  _unsaved.clear();
  const s = store();
  if (!s) return;
  try { s.removeItem(RITUAL_KEY); s.removeItem(JOURNAL_KEY); } catch { /* 무음 */ }
}

/** 내보내기용(로컬 JSON) — 서버 전송 경로 없음. */
export function exportRitual() {
  return {
    ritual: read(RITUAL_KEY, 'ritual', emptyRitual),
    journal: read(JOURNAL_KEY, 'journal', emptyJournal),
  };
}
