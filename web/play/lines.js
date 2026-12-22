/* Single lines of a pack (a night's news, a place in a ranking) that do not come back in the next games.
 * Same memory as the questions (draw.js): only item numbers per bucket, never a name or who got the line. */
import { createDraw } from './draw.js';

/**
 * One per game. A line does not repeat within the game, nor across games until its bucket is used up.
 * @param {object} options
 * @param {string} options.game name of the pack
 * @param {object} [options.storage] as in createDraw
 * @param {number} [options.seed] as in createDraw
 * @returns {(bucket: string, items: { n: number, text: string }[]) => object} the next line, counted as shown.
 *   `items` are those that fit; they have to be the same for every call with that bucket.
 */
export function createLines({ game, storage, seed }) {
  const draws = new Map();
  return (bucket, items) => {
    if (!items.length) throw new TypeError(`too few lines: ${bucket}`);
    // Its own name, so the lines do not count as the opening question of the next game.
    const make = () => createDraw({
      pack: { game: `${game}-lines`, buckets: { [bucket]: { items } } }, buckets: [bucket],
      ...(storage && { storage }), ...(seed !== undefined && { seed }),
    });
    if (!draws.has(bucket)) draws.set(bucket, make());
    let [line] = draws.get(bucket).pick(1);
    if (!line) {
      draws.set(bucket, make());
      [line] = draws.get(bucket).pick(1);
    }
    draws.get(bucket).mark(line);
    return line;
  };
}
