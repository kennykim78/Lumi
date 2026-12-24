/* Test-only. Layout tests measure the settled page, so they stop motion themselves: since Kenny 12/24 the app moves
 * whatever the phone's reduce-motion setting says, and that setting no longer gives a still page. Never imported by the app. */
export const stillPage = context => context.addInitScript(() => {
  const sheet = new CSSStyleSheet();
  sheet.replaceSync('*, *::before, *::after { animation: none !important; transition: none !important; scroll-behavior: auto !important; }');
  document.adoptedStyleSheets = [...document.adoptedStyleSheets, sheet];
  const scroll = Element.prototype.scrollIntoView;
  Element.prototype.scrollIntoView = function (options) {
    return scroll.call(this, typeof options === 'object' ? { ...options, behavior: 'instant' } : options);
  };
  const animate = Element.prototype.animate;
  Element.prototype.animate = function (frames, options) {
    const animation = animate.call(this, frames, options);
    animation.finish();
    return animation;
  };
});
