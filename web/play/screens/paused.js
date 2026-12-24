/* A paused round outlives its start page: when people join or leave the room, the game is opened anew
 * for them and that newer start page offers the old round, which keeps its own people. Memory only. */

/**
 * @param {null|(() => Function|null)} earlier the round paused before the room changed, if any is still there
 * @param {() => Function|null} own what resumes this instance's paused round, or null
 */
export function carry(earlier, own) {
  let older = earlier, newer = null;
  const paused = () => own() ?? older?.() ?? null;
  return {
    paused,
    /** A new round, or the close-friend switch: the earlier round is dropped. */
    forget() { older = null; },
    /** `toStart` shows the newer start page from now on. Returns what that page resumes with. */
    handOff(toStart) { newer = toStart; return paused; },
    /** True when the start page is the newer one's: it has been shown. */
    moved() {
      newer?.();
      return !!newer;
    },
  };
}
