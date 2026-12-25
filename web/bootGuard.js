/** RC39 4a-r1 독립 조각의 실행 원본. 생성기가 사전 표와 함께 HTML에 굽는다(ESM/import 0).
 * 시간 초과는 회복 가능, 모듈/CSS/boot 오류는 재로드까지 끝 상태. 전역 promise 거부는 보지 않는다.
 */
function installBootGuard(w, d, T) {
  var shown = '', hard = false, done = false, t1, t2;
  /* 언어는 그릴 때 고른다 — config.js(배포 언어 목록)는 이 조각 뒤에 실린다. */
  function pick() {
    var on = w.LUMI_CONFIG && w.LUMI_CONFIG.languages, saved = null;
    function ok(l) { return Object.prototype.hasOwnProperty.call(T, l) && (!Array.isArray(on) || on.indexOf(l) >= 0); }
    try { saved = w.localStorage.getItem('lumi:lang'); } catch (e) { /* 저장소 차단 = navigator */ }
    if (ok(saved)) return saved;
    return String(w.navigator.language || '').toLowerCase().split('-')[0] === 'vi' && ok('vi') ? 'vi' : 'ko';
  }
  function node(tag, cls, text) { var n = d.createElement(tag); n.className = cls; n.textContent = text; return n; }
  function paint() {
    var box = d.getElementById('boot-guard');
    if (!box || !shown || done) return;
    var failed = shown === 'fail', lang = pick();
    var btn = node('button', 'bg-retry', T[lang].retry);
    btn.type = 'button';
    btn.addEventListener('click', function () { w.location.reload(); });
    box.lang = lang;
    box.setAttribute('role', failed ? 'alert' : 'status');
    box.textContent = '';
    box.hidden = false;
    box.appendChild(failed ? node('h1', 'bg-title', T[lang].failed) : node('p', 'bg-note', T[lang].loading));
    box.appendChild(btn);
  }
  function show(kind) { if (done || shown === kind) return; shown = kind; paint(); }
  function release() { w.clearTimeout(t1); w.clearTimeout(t2); w.removeEventListener('error', onError, true); }
  function fail() {
    if (done || hard) return;
    hard = true;
    release();
    d.documentElement.setAttribute('data-boot', 'fail');
    show('fail');
  }
  function ready() {
    if (hard) return false;
    done = true;
    release();
    d.removeEventListener('DOMContentLoaded', paint);
    var box = d.getElementById('boot-guard');
    if (box) box.parentNode.removeChild(box);
    return true;
  }
  function onError(e) {
    var n = e.target;
    if (!n || !n.tagName) return;
    var script = n.tagName === 'SCRIPT' && /\/web\/(app|join)\.js(\?|$)/.test(n.src);
    var style = n.tagName === 'LINK' && n.rel === 'stylesheet' && /\/assets\/(tokens|base)\.css(\?|$)/.test(n.href);
    if (script || style) fail();
  }
  w.addEventListener('error', onError, true);
  d.addEventListener('DOMContentLoaded', paint);
  var since = w.performance && w.performance.now ? w.performance.now() : 0;
  t1 = w.setTimeout(function () { show('slow'); }, Math.max(0, 8000 - since));
  t2 = w.setTimeout(function () { w.clearTimeout(t1); show('fail'); }, Math.max(0, 20000 - since));
  w.__boot = { ready: ready, fail: fail };
}
