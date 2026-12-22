// What a session shows: nothing this phone has already seen until a bucket is used up, with the
// buckets (kinds, forms) mixed. A session is one createDraw(). The list stays on this phone under a
// `lumi:` key, so "delete my data" removes it. Losing it only means an item can come again.
import { rng } from '../../engine/seed.js';

export const SEEN_KEY = 'lumi:play:seen:v1';
const OPENERS = 3;

const phoneStorage = () => { try { return globalThis.localStorage ?? null; } catch { return null; } };

/* One bucket is stored as { b: bit set of shown numbers (base64), l: numbers of the last session }. */
function decode(text) {
  const set = new Set();
  try {
    const bytes = atob(text);
    for (let i = 0; i < bytes.length; i += 1) {
      for (let bit = 0; bit < 8; bit += 1) if (bytes.charCodeAt(i) & (1 << bit)) set.add(i * 8 + bit + 1);
    }
  } catch { /* an unreadable entry counts as nothing seen */ }
  return set;
}
function encode(set) {
  const bytes = new Array(Math.ceil(Math.max(0, ...set) / 8)).fill(0);
  for (const n of set) bytes[(n - 1) >> 3] |= 1 << ((n - 1) & 7);
  return btoa(String.fromCharCode(...bytes));
}

function load(storage) {
  try {
    const value = JSON.parse(storage.getItem(SEEN_KEY));
    return value && typeof value === 'object' ? value : {};
  } catch { return {}; }
}

function shuffle(list, random) {
  for (let i = list.length - 1; i > 0; i -= 1) {
    const j = Math.floor(random() * (i + 1));
    [list[i], list[j]] = [list[j], list[i]];
  }
  return list;
}

/**
 * @param {object} options
 * @param {object} options.pack loaded pack: { game, buckets: { name: { items: [{ n, text, g? }] } } }
 * @param {string[]} options.buckets buckets to draw from
 * @param {number} [options.seed] random for each game; never made from a birthday or an id
 * @param {boolean} [options.romance] off until asked for
 * @param {boolean} [options.reducedMotion] leaves out the "do it with your body" forms
 * @param {Record<string, number>} [options.limits] most items one bucket may give a session
 * @param {number} [options.limit] the same for buckets not named in `limits`
 * @param {boolean} [options.freshFirst] use up every bucket before any item comes again, even if the mix narrows
 * @returns {{ pick(count: number): object[], mark(item: object): void }}
 */
export function createDraw({ pack, buckets, storage = phoneStorage(), seed = crypto.getRandomValues(new Uint32Array(1))[0],
  romance = false, reducedMotion = false, limits = {}, limit = Infinity, freshFirst = false }) {
  const random = rng(seed);
  const names = buckets.filter(name => pack.buckets[name]
    && (romance || name !== 'romance') && !(reducedMotion && pack.game === 'bomb' && name === 'body'));
  const id = name => `${pack.game}.${name}`;
  const openKey = `${pack.game}:open`;
  const before = load(storage);
  const last = name => new Set(Array.isArray(before[id(name)]?.l) ? before[id(name)].l : []);
  const openers = Array.isArray(before[openKey]) ? before[openKey] : [];
  const dealt = new Set(), frames = new Set(), shown = {}, taken = {};
  let previous = null, opened = false;

  /** Unseen items first, then seen ones, then those of the last session; each group shuffled. */
  function queue(name) {
    const seen = decode(before[id(name)]?.b ?? ''), recent = last(name), now = decode(load(storage)[id(name)]?.b ?? '');
    const groups = [[], [], []];
    for (const item of pack.buckets[name].items) {
      if (dealt.has(`${name}#${item.n}`)) continue;
      groups[recent.has(item.n) ? 2 : seen.has(item.n) || now.has(item.n) ? 1 : 0].push({ ...item, bucket: name });
    }
    return groups.flatMap((group, rank) => shuffle(group, random).map(item => ({ item, rank })));
  }

  function pick(count) {
    const queues = new Map(names.map(name => [name, queue(name)]));
    const out = [];
    while (out.length < count) {
      let open = names.filter(name => queues.get(name).length && (taken[name] ?? 0) < (limits[name] ?? limit));
      if (!open.length) break;
      const narrow = test => { const kept = open.filter(test); if (kept.length) open = kept; };
      // Leaving out the last session comes before mixing buckets; with freshFirst so does any new item.
      if (freshFirst) narrow(name => queues.get(name)[0].rank === 0);
      narrow(name => queues.get(name)[0].rank < 2);
      narrow(name => name !== previous);
      if (!previous) narrow(name => !openers.includes(name));
      const fewest = Math.min(...open.map(name => taken[name] ?? 0));
      narrow(name => (taken[name] ?? 0) === fewest);
      const name = open[Math.floor(random() * open.length)];
      const list = queues.get(name);
      const other = list.findIndex(({ item, rank }) => rank === list[0].rank && !(item.g && frames.has(item.g)));
      const [{ item }] = list.splice(Math.max(0, other), 1);
      dealt.add(`${name}#${item.n}`);
      if (item.g) frames.add(item.g);
      taken[name] = (taken[name] ?? 0) + 1;
      previous = name;
      out.push(item);
    }
    return out;
  }

  /** Call when the item reaches the screen. */
  function mark(item) {
    const data = load(storage);
    const name = item.bucket, mine = (shown[name] ??= new Set());
    let seen = decode(data[id(name)]?.b ?? '');
    // Showing a seen item again means the bucket is used up: start over, keeping what must not come back next.
    if (seen.has(item.n) && !mine.has(item.n)) seen = new Set([...last(name), ...mine]);
    seen.add(item.n);
    mine.add(item.n);
    data[id(name)] = { b: encode(seen), l: [...mine] };
    if (!opened) data[openKey] = [...openers, name].slice(-OPENERS);
    opened = true;
    try { storage.setItem(SEEN_KEY, JSON.stringify(data)); } catch { /* full or blocked: play on */ }
  }

  return { pick, mark };
}
