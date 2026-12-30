/** RC39 4a-r1 독립 조각의 실행 원본. 생성기가 사전 표와 함께 HTML에 굽는다(ESM/import 0).
 * 시간 초과는 회복 가능, 모듈/CSS/boot 오류는 재로드까지 끝 상태. 전역 promise 거부는 보지 않는다.
 */
function installBootGuard(w, d, T) {
  var shown = '', hard = false, done = false, t1, t2;
  /* 언어는 그릴 때 고른다 — config.js(배포 언어 목록)는 이 조각 뒤에 실린다. */
  function pick() {
    var on = w.LUMI_CONFIG && w.LUMI_CONFIG.languages, saved = null;
    function ok(l) { return Object.prototype.hasOwnProperty.call(T, l) && (Array.isArray(on) ? on.indexOf(l) >= 0 : l === 'ko' || l === 'vi'); }
    try { saved = w.localStorage.getItem('lumi:lang'); } catch (e) { /* 저장소 차단 = navigator */ }
    if (ok(saved)) return saved;
    if (Array.isArray(on) && Object.keys(T).filter(ok).length > 1) return used() && ok('ko') ? 'ko' : device(ok);
    return String(w.navigator.language || '').toLowerCase().split('-')[0] === 'vi' && ok('vi') ? 'vi' : 'ko';
  }
  /* 언어가 둘 이상일 때의 기본값 — web/i18nClient.js(firstPick·deviceDefault)와 같은 규칙. 여기서는 저장하지 않는다. */
  function used() {
    try {
      var s = w.localStorage;
      for (var i = 0; i < s.length; i++) if (s.key(i).indexOf('lumi:') === 0 && s.key(i) !== 'lumi:lang') return true;
    } catch (e) { /* 저장소 차단 = 데이터 없음 */ }
    return false;
  }
  function code(p) {
    if (p[0] !== 'zh') return /^(ko|vi|ja|ru)$/.test(p[0]) ? p[0] : '';
    var rest = p.slice(1);
    if (rest.indexOf('hans') >= 0) return 'zh-Hans';
    if (rest.some(function (x) { return x === 'hant' || x === 'tw' || x === 'hk'; })) return 'traditional';
    return !rest.length || rest[0] === 'cn' || rest[0] === 'sg' ? 'zh-Hans' : '';
  }
  function device(ok) {
    var nav = w.navigator, list = nav.languages && nav.languages.length ? nav.languages : [nav.language || ''];
    var tags = Array.prototype.map.call(list, function (x) { return String(x).toLowerCase().split('-'); });
    for (var i = 0; i < tags.length; i++) if (ok(code(tags[i]))) return code(tags[i]);
    var region = code(tags[0]) === 'traditional' ? '' : tags[0].slice(1).filter(function (x) { return x.length === 2; })[0];
    var by = { kr: 'ko', vn: 'vi', jp: 'ja', ru: 'ru', cn: 'zh-Hans' }[region];
    return ok(by) ? by : ok('en') ? 'en' : 'ko';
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
