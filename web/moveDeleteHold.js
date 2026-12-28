// Kenny 12/28 A/B: uncertain moves hold server people deletions; local deletion never waits.
import { apiUrl } from './apiBase.js';

export const MOVE_DELETE_HOLD = 'lumi:moveDeleteHold';
const CODES = 'lumi:moveCodes';
const TIMEOUT_MS = 5000;
const RECEIPT_MS = 30 * 86400_000; // MOVE_TAKEN_DAYS, measured conservatively from put
const CLOCK_MARGIN_MS = 86400_000; // Allow 24 hours for an inexact client clock at both proof boundaries.
const LIVE_AT = Date.parse('2026-12-28T09:12:00+09:00');
let sendDelete;
let sendClear;
const permits = new WeakSet(); // one synchronous send after checking all current code evidence
// Use the existing guarded save.php deletion path and its result reporting.
export function setMoveDeleteSender(sender) { sendDelete = sender; }
export function setMoveClearSender(sender) { sendClear = sender; }
// A storage failure must not turn a hold into permission to delete. No names or birth dates.
const sessions = new WeakMap();
let lastStore = {};

function session() {
  let backing;
  try { backing = localStorage; } catch { /* keep this phone's session when access is blocked */ }
  const key = backing || lastStore;
  lastStore = key;
  let ctx = sessions.get(key);
  if (!ctx) {
    const memory = new Map(), dirty = new Set();
    const store = {
      getItem(k) {
        try { if (!dirty.has(k) && backing) memory.set(k, backing.getItem(k)); } catch { /* session fallback */ }
        return memory.get(k) ?? null;
      },
      setItem(k, value) {
        memory.set(k, value);
        dirty.add(k);
        backing?.setItem(k, value);
        if (backing) dirty.delete(k);
      },
      removeItem(k) {
        memory.set(k, null);
        dirty.add(k);
        try { backing?.removeItem(k); if (backing) dirty.delete(k); } catch { /* session reset wins */ }
      },
    };
    ctx = { store, state: { rows: [], running: null } };
    sessions.set(key, ctx);
  }
  const { store, state } = ctx;
  const raw = store.getItem(MOVE_DELETE_HOLD);
  if (raw) {
    const rows = JSON.parse(raw);
    if (!Array.isArray(rows)) throw new Error('hold shape');
    for (const row of rows) {
      if (!row || typeof row.ownerId !== 'string' || !Array.isArray(row.codes) || !Array.isArray(row.ids)
        || !row.ids.every(id => typeof id === 'string')
        || (row.clears && (!Array.isArray(row.clears) || !row.clears.every(id => typeof id === 'string')))) {
        throw new Error('hold row');
      }
      // The previous hold format kept only ids. Recover times when history still exists.
      const history = store.getItem('lumi:anonId') === row.ownerId
        ? readCodes(store.getItem(CODES)).codes : [];
      const codes = row.codes.flatMap(code => typeof code === 'string'
        ? history.filter(c => c.id === code).length ? history.filter(c => c.id === code) : [normalizeCode({ id: code })]
        : [normalizeCode(code)]);
      merge(state, { ...row, codes });
    }
  }
  return { store, state };
}

function merge(state, input) {
  let row = state.rows.find(r => r.ownerId === input.ownerId);
  if (!row) {
    row = { ownerId: input.ownerId, codes: [], ids: [], moved: false };
    state.rows.push(row);
  }
  row.moved ||= input.moved === true;
  if (row.moved) {
    row.codes = [];
    delete row.uncertain;
  } else {
    if (input.uncertain || !input.codes.length) row.uncertain = true;
    for (const code of input.codes) {
      const prior = row.codes.find(c => c.id === code.id && c.at === code.at);
      if (!prior) row.codes.push({ ...code });
      else {
        if (code.checked === true) prior.checked = true;
        if (code.seenAt) prior.seenAt = Math.min(prior.seenAt || code.seenAt, code.seenAt);
      }
    }
  }
  row.ids = row.moved ? [] : [...new Set([...row.ids, ...input.ids])];
  if (row.moved) delete row.clears;
  else if (input.clears?.length) row.clears = [...new Set([...(row.clears || []), ...input.clears])];
  return row;
}

/** Capture before upload, so later blocked storage cannot hide a code made in this session. */
export function rememberMoveCode(ownerId, code) {
  const ctx = session();
  captureCurrent(ctx);
  if (ownerId) merge(ctx.state, { ownerId, codes: [normalizeCode(code)], ids: [] });
  persist(ctx);
}

/** Successfully received records make this phone the owner again; old checks cannot revive its history. */
export function resetReceivedMove(ownerId) {
  const ctx = session();
  for (const row of ctx.state.rows.filter(r => r.ownerId === ownerId)) row.retired = true;
  ctx.state.rows = ctx.state.rows.filter(r => r.ownerId !== ownerId);
  ctx.store.removeItem(CODES);
  persist(ctx);
}

function persist({ store, state }) {
  try {
    store.setItem(MOVE_DELETE_HOLD, JSON.stringify(state.rows));
  } catch { /* retain the hold in this session; retry persistence after the wipe frees space */ }
}

function normalizeCode(code) {
  if (!code || !/^[0-9a-f]{32}$/.test(code.id)) throw new Error('move code');
  if (Object.hasOwn(code, 'at')) {
    return { id: code.id, at: Number.isFinite(code.at) ? code.at : 0, ...(code.checked === true ? { checked: true } : {}) };
  }
  // Legacy codes cannot predate launch. Observation bounds their latest possible put;
  // waiting from observation avoids pretending an unknown creation time is already expired.
  return { id: code.id, seenAt: Number.isFinite(code.seenAt) && code.seenAt > 0 ? code.seenAt : Date.now(),
    ...(code.checked === true ? { checked: true } : {}) };
}

function readCodes(raw) {
  try {
    const rows = JSON.parse(raw);
    if (!Array.isArray(rows) || !rows.length) throw new Error('move history');
    const codes = [];
    let uncertain = false;
    for (const row of rows) {
      try {
        // Confirmation belongs to the local hold ledger, never the transferable history.
        codes.push(normalizeCode({ id: row?.id, ...(Object.hasOwn(row, 'at') ? { at: row.at } : {}) }));
      } catch { uncertain = true; }
    }
    return { codes, uncertain };
  } catch { return { codes: [], uncertain: true }; }
}

function captureCurrent(ctx) {
  const ownerId = ctx.store.getItem('lumi:anonId');
  const raw = ctx.store.getItem(CODES);
  if (ownerId && raw !== null) merge(ctx.state, { ownerId, ...readCodes(raw), ids: [] });
}

function allUnused(row) {
  return !row.retired && !row.moved && !row.uncertain && row.codes.length > 0
    && row.codes.every(c => c.checked);
}

function falseProvesUnused(code, asked, answered) {
  const earliest = Object.hasOwn(code, 'at') ? code.at : LIVE_AT;
  const latest = Object.hasOwn(code, 'at') ? code.at : code.seenAt;
  return earliest > 0 && latest >= earliest && asked >= latest + CLOCK_MARGIN_MS
    && answered >= asked && answered < earliest + RECEIPT_MS - CLOCK_MARGIN_MS;
}

/** Synchronous guard for ALL delete sends, including late create replies and manual retries. */
export function holdPeopleDelete(body, replacedOwner = false, action = 'delete') {
  const { ownerId, id } = body;
  if (permits.delete(body)) return false;
  try {
    const ctx = session();
    const raw = ctx.store.getItem(CODES);
    const currentOwner = ctx.store.getItem('lumi:anonId');
    const known = ctx.state.rows.find(r => r.ownerId === ownerId);
    const made = raw !== null && (replacedOwner || !currentOwner || currentOwner === ownerId);
    if (!made && !known) return false;
    const row = made ? merge(ctx.state, { ownerId, ...readCodes(raw), ids: [] }) : known;
    if (allUnused(row)) return false;
    const field = action === 'clear' ? 'clears' : 'ids';
    if (!row.moved) row[field] = [...new Set([...(row[field] || []), id])];
    persist(ctx); // before clearAllLocal can remove the person and owner
    void retryMoveDeleteHolds();
    return true;
  } catch { return true; } // unable to read evidence: never send a destructive request
}

/** Re-persist after a local wipe, including a queue that previously did not fit. */
export function preserveMoveDeleteHolds() {
  try {
    const ctx = session();
    if (ctx.state.rows.length) persist(ctx);
  } catch { /* blocked storage cannot promise persistence across a reload */ }
}

/** Used only for the existing moved-phone confirmation text. Unknown still returns false here. */
export async function confirmedMovedAway() {
  try {
    const ctx = session();
    const ownerId = ctx.store.getItem('lumi:anonId');
    if (!ownerId) return false;
    captureCurrent(ctx);
    const row = ctx.state.rows.find(r => r.ownerId === ownerId);
    if (!row || row.moved) return !!row?.moved;
    // Keep the confirmation's original five-code / five-second bound. Older evidence is
    // retained and checked by the background retry; an unchecked code never permits deletion.
    await Promise.all(row.codes.filter(c => !c.checked).slice(-5).map(code => checkCode(ctx, row, code)));
    persist(ctx);
    return row.moved;
  } catch { /* the destructive send guard handles uncertainty independently */ }
  return false;
}

async function taken(id) {
  let timer;
  try {
    const ctrl = new AbortController();
    const timeout = new Promise(resolve => {
      timer = setTimeout(() => { ctrl.abort(); resolve(null); }, TIMEOUT_MS);
      timer?.unref?.();
    });
    const url = apiUrl('../api/move.php', import.meta.url);
    url.searchParams.set('action', 'state');
    const answer = (async () => {
      const res = await fetch(url, {
        method: 'POST', headers: { 'Content-Type': 'application/json' }, body: JSON.stringify({ id }),
        cache: 'no-store', signal: ctrl.signal,
      });
      const body = await res.json();
      return res.status === 200 && body !== null && typeof body === 'object' && !Array.isArray(body)
        && Object.keys(body).length === 1 && typeof body.taken === 'boolean' ? body.taken : null;
    })().catch(() => null);
    return await Promise.race([answer, timeout]);
  } catch { return null; }
  finally { clearTimeout(timer); }
}

async function checkCode(ctx, row, code) {
  const asked = Date.now();
  const answer = await taken(code.id);
  if (row.retired) return false;
  if (answer === true) merge(ctx.state, { ownerId: row.ownerId, codes: [], ids: [], moved: true });
  const unused = answer === false && !row.moved && falseProvesUnused(code, asked, Date.now());
  if (unused) code.checked = true;
  persist(ctx);
  return answer;
}

/** App start / reconnect: resolve every code, even before a deletion is requested.
 * A true receipt discards pending ids; final false for ALL codes resumes the original deletes.
 * Keep confirmation after the 30-day window and keep failed deletions for the next retry.
 */
export function retryMoveDeleteHolds() {
  let ctx;
  try { ctx = session(); captureCurrent(ctx); } catch { return Promise.resolve(); }
  if (ctx.state.running) return ctx.state.running;
  const run = async () => {
    const asked = new Set();
    for (const row of ctx.state.rows) {
      if (row.moved || row.retired) continue;
      const attempted = new Set();
      let observed = false;
      // Even without a pending send, boot/reconnect can save a final false for after the window.
      while (!row.moved && !row.retired) {
        const request = [
          ...row.ids.map(id => ({ id, action: 'delete' })),
          ...(row.clears || []).map(id => ({ id, action: 'clear' })),
        ].find(r => !attempted.has(`${r.action}:${r.id}`));
        if (!request && observed) break;
        observed = true;
        if (request) attempted.add(`${request.action}:${request.id}`);
        session();
        captureCurrent(ctx);
        while (!row.moved && !row.retired) {
          const code = row.codes.find(c => !c.checked && !asked.has(c));
          if (!code) break;
          asked.add(code);
          if (await checkCode(ctx, row, code) === null) return;
          if (row.moved || row.retired) break;
          // Include codes made during an awaited reply before allowing any further send.
          session();
          captureCurrent(ctx);
        }
        // Re-read after awaits: a new code or a successful receive invalidates this check.
        session();
        captureCurrent(ctx);
        if (!allUnused(row)) break;
        if (!request) continue;
        const sender = request.action === 'clear' ? sendClear : sendDelete;
        if (!sender) break;
        persist(ctx);
        const body = { ownerId: row.ownerId, id: request.id };
        permits.add(body);
        const pending = sender(body);
        permits.delete(body);
        const result = await pending;
        const field = request.action === 'clear' ? 'clears' : 'ids';
        if (result?.ok) row[field] = (row[field] || []).filter(value => value !== request.id);
        persist(ctx);
      }
    }
    if (ctx.state.rows.length) persist(ctx);
  };
  ctx.state.running = run().catch(() => { /* unreadable evidence keeps the remaining ids held */ })
    .finally(() => { ctx.state.running = null; });
  return ctx.state.running;
}

export function installMoveDeleteRetry(target) {
  void retryMoveDeleteHolds();
  target.addEventListener('online', retryMoveDeleteHolds);
}
