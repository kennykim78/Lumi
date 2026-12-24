// What every on-screen back button does: leave no closed screen behind for the phone's Back button.
// The entry before this one is the destination → step back to it. Anything else (opened directly, came
// from elsewhere, or a browser without the Navigation API) → put the destination in this screen's place.
export function backTo(hash, win = window) {
  const nav = win.navigation;
  const at = nav?.currentEntry?.index;
  const before = at > 0 ? nav.entries()[at - 1].url : null;
  // The app's first entry has no hash at all, which is home.
  const screen = (url) => { const u = new URL(url, win.location.href); return `${u.pathname}${u.search}${u.hash || '#/'}`; };
  if (before && screen(before) === screen(hash)) win.history.back();
  else win.location.replace(hash);
}
