// Loads content/ko/_play/<game>.json. Only a good answer is kept, so a failed load can be tried again.
// A close-friend file (<game>.close.json) loads only when it is named with its dot, and carries its game's name:
// ask for it with the v2PlayClose flag only. No other dot is a name.
const cache = new Map();

/** A line may break between 」 and the particle after it (「위치」/를): a word joiner holds the two together.
 * Changes the pack in place. */
function joinParticles(value) {
  if (typeof value === 'string') return value.replace(/」(?=[가-힣])/g, '」\u2060');
  if (value && typeof value === 'object') for (const key of Object.keys(value)) value[key] = joinParticles(value[key]);
  return value;
}

/** @returns {Promise<object|null>} the pack, or null when it did not load */
export function loadPlayPack(game, { fetch: get = globalThis.fetch, timeoutMs = 18000 } = {}) {
  if (!/^[a-z]+(-[a-z]+)*(\.close)?$/.test(game)) return Promise.resolve(null);
  if (cache.has(game)) return cache.get(game);
  const controller = new AbortController();
  let timer;
  const request = (async () => {
    try {
      const late = new Promise((_, reject) => {
        timer = setTimeout(() => { controller.abort(); reject(new Error('play pack: timeout')); }, timeoutMs);
      });
      const load = (async () => {
        const url = new URL(`../../content/ko/_play/${game}.json`, import.meta.url);
        const res = await get(url, { cache: 'no-cache', signal: controller.signal });
        return res.ok ? res.json() : null;
      })();
      const json = await Promise.race([load, late]);
      if (json?.game === game.replace('.close', '') && json.buckets) return joinParticles(json);
    } catch {
      // falls through to the failure below
    } finally {
      clearTimeout(timer);
    }
    cache.delete(game);
    return null;
  })();
  cache.set(game, request);
  return request;
}
