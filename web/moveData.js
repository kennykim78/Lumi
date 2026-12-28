/**
 * Moving the records of this phone to a new one with an 8-digit code (flag v2Move).
 * The code never leaves the two phones. Both derive the same row id and the same key from it, the old phone locks the
 * records with the key, and the server only holds the locked text under the row id, once and for 10 minutes.
 * Limit: 8 digits are few, so the slow derivation, the short life and the server's request limits carry the protection.
 */
import { apiUrl } from './apiBase.js';
import { collectLocalData } from './dataExport.js';
import { listPeople, retryDeleteSync } from './savedPeople.js';
import { confirmedMovedAway, holdPeopleDelete, rememberMoveCode, resetReceivedMove } from './moveDeleteHold.js';

const TIMEOUT_MS = 18000;
const MADE = 'lumi:moveCodes'; // row ids of the codes this phone made, newest last
const ROUNDS = 600000;
const SALT = 'yeona-move-v1';

// Things of this browser, not of the person: downloaded packs, test switches, the install hint and its visit count.
const STAYS = /^lumi:(pack:|packver:|packchecked:|flagOverrides$|installSnoozeUntil$|visits$|moveCodes$|moveDeleteHold$)/;
// Present without anything worth keeping: with only these on the new phone, nobody is asked before replacing.
const NOT_A_RECORD = /^lumi:(anonId|ageConfirmed|introSeen|lang|soundOff|musicOff|spicyOptOut|lastVisitDate|talk:tone)$/;

const travels = (key) => key.startsWith('lumi:') && !STAYS.test(key);
const localRecords = () => Object.fromEntries(Object.entries(collectLocalData()).filter(([key]) => travels(key)));

/** True when this phone already has records that a move would erase. */
export function hasRecords() {
  return Object.keys(localRecords()).some((key) => !NOT_A_RECORD.test(key));
}

/** The eight digits of what was typed, or '' when it is not eight digits. Spaces and hyphens are ignored. */
export function codeDigits(typed) {
  const digits = String(typed ?? '').normalize('NFKC').replace(/[\s-]/g, '');
  return /^\d{8}$/.test(digits) ? digits : '';
}

function newCode() {
  const room = new Uint32Array(1);
  // 4.2e9 is a multiple of 1e8, so every code is equally likely.
  do crypto.getRandomValues(room); while (room[0] >= 4_200_000_000);
  return String(room[0] % 100_000_000).padStart(8, '0');
}

async function secretsOf(code) {
  const text = new TextEncoder();
  const base = await crypto.subtle.importKey('raw', text.encode(code), 'PBKDF2', false, ['deriveBits']);
  const bits = new Uint8Array(await crypto.subtle.deriveBits(
    { name: 'PBKDF2', hash: 'SHA-512', salt: text.encode(SALT), iterations: ROUNDS }, base, 512));
  return {
    id: Array.from(bits.subarray(0, 16), (byte) => byte.toString(16).padStart(2, '0')).join(''),
    key: await crypto.subtle.importKey('raw', bits.subarray(32), 'AES-GCM', false, ['encrypt', 'decrypt']),
  };
}

function toBase64(bytes) {
  let raw = '';
  for (let i = 0; i < bytes.length; i += 0x8000) raw += String.fromCharCode(...bytes.subarray(i, i + 0x8000));
  return btoa(raw);
}
const fromBase64 = (text) => Uint8Array.from(atob(text), (ch) => ch.charCodeAt(0));

/** @returns {Promise<{status:number, body:object}>} status 0 = no answer */
async function ask(action, body, timeout = TIMEOUT_MS) {
  try {
    const url = apiUrl('../api/move.php', import.meta.url);
    url.searchParams.set('action', action);
    const res = await fetch(url, {
      method: 'POST', headers: { 'Content-Type': 'application/json' }, body: JSON.stringify(body),
      cache: 'no-store', signal: AbortSignal.timeout(timeout),
    });
    return { status: res.status, body: await res.json() };
  } catch {
    return { status: 0, body: {} };
  }
}
const failure = (status) => ({ error: status === 429 ? 'rate' : 'network' });

let _lastId = null; // the row of the code shown before: a new code removes it

function madeCodes() {
  try {
    const rows = JSON.parse(localStorage.getItem(MADE) || '[]');
    if (!Array.isArray(rows)) throw new Error('move history');
    return rows; // never forget a possible move just because the server's receipt expired
  } catch {
    return [{ id: '', at: 0 }]; // preserve uncertainty if older history is unreadable
  }
}

/**
 * True when a code of this phone was used. The new phone then has the same owner number, so deleting the saved people
 * on the server from here would delete those of the new phone. Unknown is held separately by syncDelete.
 */
export async function movedAway() {
  return confirmedMovedAway();
}

/**
 * Old phone: lock the records and leave them with the server.
 * @returns {Promise<{code:string, until:number} | {error:'rate'|'network'}>} until = this phone's clock, ms
 */
export async function makeMoveCode() {
  try {
    const plain = new TextEncoder().encode(JSON.stringify({ v: 1, data: localRecords() }));
    for (let i = 0; i < 3; i += 1) {
      const code = newCode();
      const { id, key } = await secretsOf(code);
      const iv = crypto.getRandomValues(new Uint8Array(12));
      const locked = new Uint8Array(await crypto.subtle.encrypt({ name: 'AES-GCM', iv }, key, plain));
      const data = toBase64(Uint8Array.from([...iv, ...locked]));
      const asked = Date.now(); // the shown time never outlives the row
      // Persist before upload: a lost reply may still have created a usable code. If this fails, do not upload.
      localStorage.setItem(MADE, JSON.stringify([...madeCodes(), { id, at: asked }]));
      rememberMoveCode(localStorage.getItem('lumi:anonId'), { id, at: asked });
      const { status, body } = await ask('put', { id, data, ...(_lastId ? { old: _lastId } : {}) });
      if (status === 409) continue; // someone else's code: draw again
      if (status !== 200 || !(body.seconds > 0)) return failure(status);
      _lastId = id;
      return { code, until: asked + body.seconds * 1000 };
    }
  } catch { /* no secure random or no crypto on this page */ }
  return failure(0);
}

function writable() {
  try {
    localStorage.setItem('lumi:moveProbe', '1');
    localStorage.removeItem('lumi:moveProbe');
    return true;
  } catch {
    return false;
  }
}

function replaceRecords(now, next) {
  for (const key of Object.keys(now)) localStorage.removeItem(key);
  for (const [key, value] of Object.entries(next)) localStorage.setItem(key, value);
}

/**
 * New phone: fetch, unlock and store. Nothing here is erased before the records are unlocked, and a full storage puts
 * the old records back.
 * @returns {Promise<{ok:true} | {error:'code'|'rate'|'network'|'save'}>}
 */
export async function takeMoveCode(code) {
  if (!writable()) return { error: 'save' }; // asked first: taking uses the code up
  let next;
  try {
    const { id, key } = await secretsOf(code);
    const { status, body } = await ask('take', { id });
    if (status === 404) return { error: 'code' };
    if (status !== 200) return failure(status);
    const bytes = fromBase64(body.data);
    const plain = await crypto.subtle.decrypt({ name: 'AES-GCM', iv: bytes.subarray(0, 12) }, key, bytes.subarray(12));
    const { v, data } = JSON.parse(new TextDecoder().decode(plain));
    if (v !== 1) return { error: 'code' };
    next = Object.fromEntries(Object.entries(data).filter(([k, value]) => travels(k) && typeof value === 'string'));
  } catch {
    return { error: 'code' };
  }
  const now = localRecords();
  const people = listPeople();
  try {
    replaceRecords(now, next);
  } catch {
    try { replaceRecords(localRecords(), now); } catch { /* it fitted before */ }
    return { error: 'save' };
  }
  try {
    for (const key of Object.keys(sessionStorage)) if (key.startsWith('lumi:')) sessionStorage.removeItem(key);
  } catch { /* no session storage */ }
  // Record the replaced owner's protection before dropping its code history.
  for (const p of people) for (const id of new Set([p.id, ...(p.serverIds || [])])) {
    if (now['lumi:anonId'] && now['lumi:anonId'] !== next['lumi:anonId']) {
      holdPeopleDelete({ ownerId: now['lumi:anonId'], id }, true);
    }
  }
  localStorage.removeItem(MADE); // codes of the replaced records
  resetReceivedMove(next['lumi:anonId']);
  _lastId = null;
  // The replaced people leave the server too, unless both phones already share one owner.
  const ownerId = now['lumi:anonId'];
  if (ownerId && ownerId !== next['lumi:anonId']) {
    retryDeleteSync(people.flatMap((p) => [p.id, ...(p.serverIds || [])]).map((id) => ({ body: { ownerId, id } })));
  }
  return { ok: true };
}
