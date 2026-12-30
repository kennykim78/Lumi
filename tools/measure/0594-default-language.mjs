// Plan 12/30 step 6: default language when more than one is released, and boot text for every locale.
// Newest layer, reversed inside 0578 before 0593. Exact blocks only; no new or replaced digests.

const APP = [
  [String.raw`/* Default language when more than one is released (plan 12/30 step 6). Same rule: web/bootGuard.js. */
const REGION_LOCALE = { kr: 'ko', vn: 'vi', jp: 'ja', ru: 'ru', cn: 'zh-Hans' };

function multiLanguage() {
  return typeof window !== 'undefined' && Array.isArray(window.LUMI_CONFIG?.languages) && releaseLocales().length > 1;
}

/** Lower-cased subtags of one device tag → locale code, 'traditional' (Chinese) or ''. */
function tagLanguage([base, ...rest]) {
  if (base !== 'zh') return ['ko', 'vi', 'ja', 'ru'].includes(base) ? base : '';
  if (rest.includes('hans')) return 'zh-Hans';
  if (rest.some((p) => p === 'hant' || p === 'tw' || p === 'hk')) return 'traditional';
  return !rest.length || rest[0] === 'cn' || rest[0] === 'sg' ? 'zh-Hans' : '';
}

/** Device languages in order, then the region of the first one, then en. */
function deviceDefault() {
  const on = releaseLocales();
  const nav = typeof navigator === 'undefined' ? {} : navigator;
  const tags = (nav.languages?.length ? [...nav.languages] : [nav.language || ''])
    .map((tag) => String(tag).toLowerCase().split('-'));
  const listed = tags.map(tagLanguage).find((l) => on.includes(l));
  if (listed) return listed;
  const region = tagLanguage(tags[0]) === 'traditional' ? '' : tags[0].slice(1).find((p) => p.length === 2);
  if (on.includes(REGION_LOCALE[region])) return REGION_LOCALE[region];
  return on.includes('en') ? 'en' : FALLBACK_LOCALE;
}

/** Any lumi: key besides the language itself = this device used the app before. */
function hasUserData() {
  const store = safeStorage();
  try {
    for (let i = 0; store && i < store.length; i += 1) {
      const key = store.key(i);
      if (key.startsWith('lumi:') && key !== LANG_KEY) return true;
    }
  } catch { /* blocked storage = no data */ }
  return false;
}

/**
 * No saved pick. With more than one language: earlier users keep ko, others get the device default.
 * Both are saved, so a new user is not taken for an earlier one on the next visit.
 */
function firstPick() {
  if (!multiLanguage()) return detectLanguage();
  const lang = hasUserData() && releaseLocales().includes(FALLBACK_LOCALE) ? FALLBACK_LOCALE : detectLanguage();
  setLanguage(lang);
  return lang;
}

`, ''],
  ["  if (multiLanguage()) return deviceDefault();\n", ''],
  ['    : readSavedLanguage() || firstPick();\n', '    : readSavedLanguage() || detectLanguage();\n'],
];

// The boot guard source; the two pages carry the same text.
const GUARD = [
  ["(Array.isArray(on) ? on.indexOf(l) >= 0 : l === 'ko' || l === 'vi'); }\n", "(!Array.isArray(on) || on.indexOf(l) >= 0); }\n"],
  ["    if (Array.isArray(on) && Object.keys(T).filter(ok).length > 1) return used() && ok('ko') ? 'ko' : device(ok);\n", ''],
  [String.raw`  /* 언어가 둘 이상일 때의 기본값 — web/i18nClient.js(firstPick·deviceDefault)와 같은 규칙. 여기서는 저장하지 않는다. */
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
`, ''],
];

// The text table the generator appends for the four added locales.
const TABLE = [
  [`,"en":{"loading":"Loading…","retry":"Try again","failed":"We couldn't load the screen."},"ja":{"loading":"読み込み中…","retry":"再試行","failed":"画面を読み込めませんでした"},"ru":{"loading":"Загрузка…","retry":"Повторить","failed":"Не удалось загрузить экран"},"zh-Hans":{"loading":"加载中…","retry":"重试","failed":"画面没能加载出来"}}`, '}'],
];

const GENERATOR = [
  [", others = Object.fromEntries(['en', 'ja', 'ru', 'zh-Hans'].map(l => [l, JSON.parse(read(`i18n/${l}.json`))])) } = {}) {", ' } = {}) {'],
  ['Object.entries({ ko, vi, ...others })', 'Object.entries({ ko, vi })'],
  ['    if (lang !== \'ko\' && lang !== \'vi\') continue; // the no-script lines stay ko and vi\n', ''],
];

export const DEFAULT_LANGUAGE = Object.freeze({
  'web/i18nClient.js': APP,
  'web/bootGuard.js': GUARD,
  'tools/boot-guard-gen.mjs': GENERATOR,
  'public/index.html': [...GUARD, ...TABLE],
  'public/join.html': [...GUARD, ...TABLE],
});

export function beforeDefaultLanguage(file, source) {
  const pairs = DEFAULT_LANGUAGE[file];
  if (!pairs || typeof source !== 'string') return source;
  let text = source.replaceAll('\r\n', '\n');
  for (const [now, old] of pairs) {
    // A block found any other number of times leaves the source as it is.
    if (text.split(now).length !== 2) return source;
    text = text.replace(now, () => old);
  }
  return text;
}
