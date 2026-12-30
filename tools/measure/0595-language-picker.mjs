// Plan 12/30 step 7: language row and picker in settings (approved mock lang-picker-1230).
// Newest layer, reversed inside 0578 before 0594. Exact blocks only; no new or replaced digests.

const APP = [
  ['t, getLanguage, getCountry, setLanguage, pickableLanguages, LOCALE_NAME, LOCALE_TAG }', 't, getLanguage, getCountry, LOCALE_TAG }'],
  ['genderEditorHtml, languageEditorHtml }', 'genderEditorHtml }'],
  [`// Set before the reload that applies a new language, so focus returns to that row.
const FOCUS_LANGUAGE_KEY = 'lumi:focus-language';
`, ''],
  [`  try {
    if (sessionStorage.getItem(FOCUS_LANGUAGE_KEY)) {
      sessionStorage.removeItem(FOCUS_LANGUAGE_KEY);
      setTimeout(() => wrap.querySelector('[data-row="language"]')?.focus({ preventScroll: true }), 0);
    }
  } catch { /* focus is best-effort */ }
`, ''],
  ["      ...(pickableLanguages().length ? { language: settingsRowValue('language') } : {}),\n", ''],
  ["  if (rowKey === 'language') return { valueText: LOCALE_NAME[getLanguage()] };\n", ''],
  ["['birth', 'name', 'hour', 'gender', 'language']", "['birth', 'name', 'hour', 'gender']"],
  [`    rowKey === 'gender' ? { value: getSelfGender() } :
    rowKey === 'language' ? { value: getLanguage() } : null
`, `    rowKey === 'gender' ? { value: getSelfGender() } : null
`],
  [`  if (rowKey === 'language') {
    const box = el('div', 'stack--tight stack');
    box.settingsSnapshot = snapshot;
    let picked = snapshot.value;
    box.innerHTML = languageEditorHtml(pickableLanguages(), picked);
    box.addEventListener('click', (ev) => {
      const chip = ev.target.closest?.('[data-lang]');
      if (!chip) return;
      picked = chip.dataset.lang;
      box.querySelector('[role="radiogroup"]').outerHTML = languageEditorHtml(pickableLanguages(), picked);
      box.querySelector(\`[data-lang="\${picked}"]\`).focus();
    });
    const saveBtn = el('button', 'btn btn--ghost tap', t('common.save'));
    saveBtn.type = 'button';
    saveBtn.addEventListener('click', () => {
      if (picked === getLanguage()) {
        onSettingsRowTap(moduleEl, rowKey);
        moduleEl.querySelector(\`[data-row="\${rowKey}"]\`)?.focus({ preventScroll: true });
        return;
      }
      if (!setLanguage(picked)) { toast(t('error.saveFailed'), { failed: true }); return; }
      location.hash = '#/settings';
      try { sessionStorage.setItem(FOCUS_LANGUAGE_KEY, '1'); } catch { /* focus is best-effort */ }
      location.reload();
    });
    box.append(saveBtn);
    return box;
  }

`, ''],
];

const I18N = [
  ['설정의 언어 줄이 여기에 저장한다.', '설정의 언어 행은 없어졌다(한국어 먼저 출시).'],
  [`/* Settings language picker (plan 12/30 step 7): each language in its own script, in the order of the approved mock. */
export const LOCALE_NAME = Object.freeze({ ko: '한국어', en: 'English', vi: 'Tiếng Việt', ja: '日本語', ru: 'Русский', 'zh-Hans': '简体中文' });

/** Languages the picker offers. Empty unless the release list has two or more. */
export function pickableLanguages() {
  return multiLanguage() ? Object.keys(LOCALE_NAME).filter((l) => releaseLocales().includes(l)) : [];
}

`, ''],
  [' * 부르는 화면 = 설정의 언어 줄(내보내는 언어가 둘 이상일 때만 보인다).\n', ' * 지금은 부르는 화면이 없다(한국어 먼저 출시) — 베트남 출시 때 쓰려고 남긴다.\n'],
];

const SETTINGS = [
  ["import { t, LOCALE_NAME } from '../i18nClient.js';", "import { t } from '../i18nClient.js';"],
  [`      musicRow(c.musicOn) +
      (rows.language ? drillRow('language', 'settings.language', rows.language) : '')
`, `      musicRow(c.musicOn)
`],
  [`/** Language slot (approved mock lang-picker-1230): one radio chip per language. */
export function languageEditorHtml(languages, selected) {
  const chips = languages.map((code) =>
    \`<button type="button" role="radio" aria-checked="\${code === selected}" lang="\${code}" data-lang="\${code}" class="tap" style="\${chipStyle(code === selected)}">\${LOCALE_NAME[code]}</button>\`
  ).join('');
  return \`<div role="radiogroup" aria-label="\${esc(t('settings.language'))}" style="display:flex;flex-direction:column;gap:8px;">\${chips}</div>\`;
}

`, ''],
];

export const LANGUAGE_PICKER = Object.freeze({
  'web/app.js': APP,
  'web/i18nClient.js': I18N,
  'web/screens/settings.js': SETTINGS,
});

export function beforeLanguagePicker(file, source) {
  const pairs = LANGUAGE_PICKER[file];
  if (!pairs || typeof source !== 'string') return source;
  let text = source.replaceAll('\r\n', '\n');
  for (const [now, old] of pairs) {
    // A block found any other number of times leaves the source as it is.
    if (text.split(now).length !== 2) return source;
    text = text.replace(now, () => old);
  }
  return text;
}
