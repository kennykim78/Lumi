// R3 개정3 묶음2 step3 — SETTINGS(컴프 4e) 바인드 모듈. REFERENCE = web/screens/today.js(패턴 기준).
//
// 접근 = Option B(strangler). 이 모듈이 승인된 컴프 마크업(step1 settings.static.js의 픽셀 진실)을
// 소유하고, 평범한 ctx 데이터 객체로 값만 주입한다. 기존 DOM 섹션빌더(settingsInfoGroup·
// settingsAppGroup·settingsDataGroup·settingsInfoLinksGroup …, app.js)는 호출하지 않는다.
// 단, 이미 구축된 .settings-* CSS 컴포넌트 시스템(public/assets/base.css §V6-3b — 컴프 4e 전용으로
// 이미 만들어져 있음: settings-group/-card/-row/-row__label/-row__value/-row__chevron/
// -row--danger/-row--toggle/-row__text/-row__hint/-switch/-editor/-version)은 그대로 재사용한다
// — 인라인 style 중복 대신 클래스 재사용(지시서 "매운맛 스위치 CSS 재발명 금지"와 동일 원칙을
// 전 행에 일괄 적용 — 이 화면은 today/friend/dating 결과 3화면과 달리 전용 CSS가 선재).
// 엔진/시드/freeze 무접촉 — 이 화면은 엔진을 참조하지 않는다(전부 로컬 프로필/설정 데이터).
//
// 실 인터랙션(생일/이름/성별/시간 인라인 편집기 · 삭제 2단계 확인)은 이 모듈이 만들지 않는다
// — 슬롯(data-slot="<rowKey>")만 마크업에 존재시켜 두고, 여닫기·buildEditor 주입은 상위 라우터
// (app.js, step4)가 한다. 이 모듈은 "탭했다"는 이벤트만 handlers.onRowTap(rowKey)로 전달한다.
//
// 변환 규칙(settings.static.js → 이 파일):
//   · 목업 텍스트 → ${ctx.*} (사용자 데이터는 esc() HTML 이스케이프)
//   · 고정 UI 라벨 → ${t(EXISTING_KEY)} (하드코딩 한글 0 · 불변 #2 · 전 키 i18n/ko.json 기존 확인됨)
//   · 인라인 hex → 기존 .settings-* CSS 클래스(전부 var(--token) 기반, base.css) 재사용
//   · 하단 3탭 탭바 목업 = 미이식(실 앱이 별도 렌더 · 지시 §6)
//   · 프레젠테이션 프레임(430px 캔버스 목업 테두리) = 미이식(캔버스 전용 · 지시 §5)
//
// ── ctx 계약 ────────────────────────────────────────────────────────────────
// [데이터: 로컬 프로필/설정 유래 — 엔진 미접촉]
//   rows.birth.valueText     string  "1997. 03. 15" (포맷은 상위가 함 · settingsBirthLabel 형식)
//   rows.birth.unset         boolean 미설정이면 true(연한 톤 값 스타일)
//   rows.name.valueText      string  부르는 이름(또는 "나" 폴백 표시 텍스트)
//   rows.name.unset          boolean
//   rows.hour.valueText      string  태어난 시간 라벨(또는 "몰라요" 표시 텍스트)
//   rows.hour.unset          boolean
//   soundOn                  boolean|undefined 소리와 진동 (켬이 기본) · undefined 면 행 없음(플래그 v2Sound 꺼짐)
//   spicyOptedOut            boolean 저장된 거부 여부(`lumi:spicyOptOut`) — 스위치는 반전 표시(켬 = 보임 = !spicyOptedOut · DS-2b1 ⑤)
//   version                  string  settings.version {version} 치환값(ENGINE_VERSION)
// [라벨 GAP: 없음 — settings.* 그룹/행 라벨 전부 기존 i18n 키로 정확 일치]
//
// mountSettings(container, ctx, handlers): innerHTML=settingsHtml → 핸들러 배선.
//   handlers = { onRowTap, onToggleSpicy, onExport }
//     onRowTap(rowKey)      6개 슬롯 행 탭 통지: 'birth'|'name'|'hour'|'gender'|'delete'
//     ★ 'gender' 행 = 「나」 성별(선택) — 0164 가 지웠다가 0394(판 RC30-T 21d)가 되살렸다(쓰는 곳 = 리포트 대운).
//     onReportEntry(ev)     21a 「내 리포트 ›」 탭 통지(실 <a href> · 생일 없음 갈래는 호출자가 기본 이동을 막고 생일 슬롯을 연다)
//                           (슬롯 여닫기·에디터 빌드는 호출자 책임 — 이 모듈은 탭 통지만 한다)
//     onToggleSpicy(checked:boolean)  「매운맛 카드 보기」 스위치 change(checked = 보임 — 호출자가 setSpicyOptOut(!checked))
//     onExport()            내보내기 행 탭(즉시 실행 · 슬롯 없음)
//   이용약관/개인정보 행 = 실 <a href="#/legal/terms|privacy">(해시 라우팅 · 핸들러 불필요)

import { t, LOCALE_NAME } from '../i18nClient.js';
import { isStorageBlocked } from '../identity.js';
/* ★입구 주소 · 성별 칩 표 — 문의 표에서 집는다(주소 글자 0 · 0394 EN). */
import { REPORT_ENTRY_HASH, GENDER_CHIPS } from '../v2Entries.js';

/* ── HTML 이스케이프(사용자 데이터 XSS 가드) ── */
function esc(v) {
  return String(v == null ? '' : v)
    .replace(/&/g, '&amp;')
    .replace(/</g, '&lt;')
    .replace(/>/g, '&gt;')
    .replace(/"/g, '&quot;')
    .replace(/'/g, '&#39;');
}

/* 줄바꿈 유지 이스케이프('\n' → <br>). 이 화면엔 다행 텍스트가 없어 미사용 — 관례상 보유(today.js 패턴). */
function escLines(v) {
  return String(v == null ? '' : v)
    .split('\n')
    .map(esc)
    .join('<br>');
}

/* 드릴다운 행(라벨+값+chevron) + 바로 뒤 편집 슬롯(hidden div). 여닫기·에디터 주입은 호출자 책임. */
/* 고르는 칩 꼴(성별 21d 칩과 같은 값) — 말투 줄도 같은 꼴을 쓴다. */
const chipLook = (on) => (on
  ? 'background:var(--color-primary);color:var(--color-on-primary);border:1.5px solid var(--color-primary);font-weight:600;'
  : 'background:var(--color-surface);color:var(--color-text-muted);border:1px solid var(--color-border);');
const chipStyle = (on) => `flex:1;text-align:center;${chipLook(on)}border-radius:14px;padding:13px 0;font-size:15px;font-family:inherit;cursor:pointer;`;
const TONE_KEYS = { gentle: 'v2talk.tone.gentle', honest: 'v2talk.tone.honest', short: 'v2talk.tone.short' };

/* 오늘의 운세 대화에서 고른 말투를 여기서도 바꾼다(기획 12/21 §8). 대화가 꺼진 곳에는 줄이 없다. */
function toneRow(selected) {
  if (selected === undefined) return '';
  return (
    `<div class="settings-editor">` +
    `<p class="t-body">${t('v2talk.toneQuestion')}</p>` +
    `<div role="group" aria-label="${esc(t('v2talk.toneQuestion'))}" style="display:flex;flex-direction:column;gap:8px;">` +
    Object.entries(TONE_KEYS).map(([tone, key]) =>
      `<button type="button" data-tone="${tone}" aria-pressed="${tone === selected}" class="tap" style="${chipStyle(tone === selected)}">${t(key)}</button>`
    ).join('') +
    `</div></div>`
  );
}

function drillRow(rowKey, labelKey, value, optional = false) {
  const v = value || {};
  const unsetClass = v.unset ? ' settings-row__value--unset' : '';
  /* ★「(선택)」 = 흐린 글자(판 21a · 21d `.fa` = --color-text-faint) — 기존 키 common.optional. */
  const opt = optional ? ` <span class="t-faint">${t('common.optional')}</span>` : '';
  return (
    `<button type="button" data-act="row" data-row="${rowKey}" class="settings-row settings-row--tap tap" aria-expanded="false">` +
    `<span class="settings-row__label t-body">${t(labelKey)}${opt}</span>` +
    `<span class="settings-row__value t-body${unsetClass}">${esc(v.valueText)}</span>` +
    `<span class="settings-row__chevron" aria-hidden="true">›</span>` +
    `</button>` +
    `<div data-slot="${rowKey}" class="settings-editor" hidden></div>`
  );
}

/* 그룹 래퍼(회색 소제목 + 흰 카드). childrenHtml = 이미 조립된 행 HTML 문자열들. */
function group(titleKey, childrenHtml) {
  return (
    `<div class="settings-group">` +
    `<div class="settings-group__title t-caption">${t(titleKey)}</div>` +
    `<div class="settings-card">${childrenHtml}</div>` +
    `</div>`
  );
}

/**
 * 컴프 4e 아트보드 마크업 문자열.
 * @param {object} ctx 상단 ctx 계약 참조
 * @returns {string}
 */
function soundRow(soundOn) {
  if (soundOn === undefined) return '';
  return `<label class="settings-row settings-row--toggle">` +
    `<span class="settings-row__text">` +
    `<span class="settings-row__label t-body">${t('settings.sound')}</span>` +
    `<span class="settings-row__hint t-caption t-faint" id="settings-sound-hint">${t('settings.soundHint')}</span>` +
    `</span>` +
    `<input type="checkbox" role="switch" class="settings-switch" data-act="toggle-sound" aria-label="${esc(t('settings.sound'))}" aria-describedby="settings-sound-hint"${soundOn ? ' checked' : ''}>` +
    `</label>`;
}

function musicRow(musicOn) {
  if (musicOn === undefined) return '';
  return `<label class="settings-row settings-row--toggle">` +
    `<span class="settings-row__text">` +
    `<span class="settings-row__label t-body">${t('settings.music')}</span>` +
    `<span class="settings-row__hint t-caption t-faint" id="settings-music-hint">${t('settings.musicHint')}</span>` +
    `</span>` +
    `<input type="checkbox" role="switch" class="settings-switch" data-act="toggle-music" aria-label="${esc(t('settings.music'))}" aria-describedby="settings-music-hint"${musicOn ? ' checked' : ''}>` +
    `</label>`;
}

export function settingsHtml(ctx) {
  const c = ctx || {};
  const rows = c.rows || {};

  const infoGroup = group(
    'settings.myInfo',
    drillRow('birth', 'settings.rowBirth', rows.birth) +
      drillRow('name', 'settings.rowName', rows.name) +
      drillRow('hour', 'settings.rowHour', rows.hour) +
      drillRow('gender', 'settings.rowGender', rows.gender, true) +
      `<p class="settings-row t-caption t-muted">${t('settings.whereUsed')}</p>`
  );

  /* ★21a 리포트 입구(판 RC30-T · 0394 §2-4) — 「내 정보」 카드 바로 아래 · 머리 글 없는 카드 한 장 · 4e 행 꼴 그대로. */
  const reportEntry =
    `<div class="settings-card">` +
    `<a href="${REPORT_ENTRY_HASH}" data-act="report-entry" class="settings-row settings-row--tap tap">` +
    `<span class="settings-row__label t-body">${t('report.review.title')}</span>` +
    `<span class="settings-row__chevron" aria-hidden="true">›</span>` +
    `</a>` +
    `</div>`;

  const appGroup = group(
    'settings.groupApp',
    toneRow(c.talkTone) +
      `<label class="settings-row settings-row--toggle">` +
      `<span class="settings-row__text">` +
      /* ★DS-2b1 ⑤(0432 §3-2 · 정본 = 반입본 RC36-Z 4e) — 라벨 「매운맛 카드 보기」(켬 = 보임) · 저장값 `lumi:spicyOptOut`('1' = 거부)은 **그대로** — 표시만 반전:
         checked = !spicyOptedOut · 저장은 app.js 가 setSpicyOptOut(!checked). 최초 렌더 쓰기 0. 잠금 web/b5SpicySwitch.test.js. */
      `<span class="settings-row__label t-body">${t('settings.spicyShow')}</span>` +
      `<span class="settings-row__hint t-caption t-faint" id="settings-spicy-hint">${t('settings.spicyShowHint')}</span>` +
      `</span>` +
      `<input type="checkbox" role="switch" class="settings-switch" data-act="toggle-spicy" aria-label="${esc(t('settings.spicyShow'))}" aria-describedby="settings-spicy-hint"${c.spicyOptedOut ? '' : ' checked'}>` +
      `</label>` +
      soundRow(c.soundOn) +
      musicRow(c.musicOn) +
      (rows.language ? drillRow('language', 'settings.language', rows.language) : '')
  );

  const dataGroup = group(
    'settings.groupData',
    (c.move ? `<a href="#/move" data-act="move" class="settings-row settings-row--tap tap">` +
      `<span class="settings-row__label t-body">${t('settings.move')}</span>` +
      `<span class="settings-row__chevron" aria-hidden="true">›</span>` +
      `</a>` : '') +
    `<button type="button" data-act="export" class="settings-row settings-row--tap tap">` +
      `<span class="settings-row__label t-body">${t('settings.exportData')}</span>` +
      `<span data-note="export" class="settings-row__value t-body settings-row__value--unset"></span>` +
      `<span class="settings-row__chevron" aria-hidden="true">›</span>` +
      `</button>` +
      (c.talkTone === undefined ? '' :
        `<button type="button" data-act="clear-answers" class="settings-row settings-row--tap tap">` +
        `<span class="settings-row__label t-body" aria-live="polite">${t('settings.clearAnswers')}</span>` +
        `</button>`) +
      `<button type="button" data-act="row" data-row="delete" class="settings-row settings-row--tap settings-row--danger tap" aria-expanded="false">` +
      `<span class="settings-row__label t-body">${t('settings.deleteData')}</span>` +
      `</button>` +
      `<div data-slot="delete" class="settings-editor" hidden></div>`
  );

  const linksGroup = group(
    'settings.groupInfo',
    `<a href="#/legal/terms" class="settings-row settings-row--tap tap">` +
      `<span class="settings-row__label t-body">${t('settings.terms')}</span>` +
      `<span class="settings-row__chevron" aria-hidden="true">›</span>` +
      `</a>` +
      `<a href="#/legal/privacy" class="settings-row settings-row--tap tap">` +
      `<span class="settings-row__label t-body">${t('settings.privacy')}</span>` +
      `<span class="settings-row__chevron" aria-hidden="true">›</span>` +
      `</a>`
  );

  return `      <div style="display:flex;flex-direction:column;color:var(--color-text);margin-top:calc(-1 * var(--space-2xl));margin-inline:calc(-1 * var(--space-xl));">
        <div style="padding:34px 24px 0;"><h1 style="font-size:26px;font-weight:600;margin:0;letter-spacing:-0.02em;">${t('settings.title')}</h1></div>
        <div style="padding:24px 24px 24px;display:flex;flex-direction:column;gap:24px;">
          ${infoGroup}
          ${reportEntry}
          ${appGroup}
          ${dataGroup}
          ${linksGroup}
          <p class="t-caption t-faint settings-version">${t('settings.version', { version: esc(c.version) })}</p>
        </div>
      </div>
`;
}

/**
 * 컨테이너에 렌더 + 핸들러 배선.
 * @param {HTMLElement} container
 * @param {object} ctx  settingsHtml ctx 계약
 * @param {{onRowTap?:Function,onToggleSpicy?:Function,onExport?:Function}} [handlers]
 */
export function mountSettings(container, ctx, handlers = {}) {
  container.innerHTML = settingsHtml(ctx);

  container.querySelectorAll('[data-act="row"]').forEach((rowEl) => {
    if (typeof handlers.onRowTap === 'function') {
      rowEl.addEventListener('click', () => handlers.onRowTap(rowEl.dataset.row));
    }
  });

  const spicy = container.querySelector('[data-act="toggle-spicy"]');
  if (spicy && typeof handlers.onToggleSpicy === 'function') {
    spicy.addEventListener('change', () => handlers.onToggleSpicy(spicy.checked));
  }

  const music = container.querySelector('[data-act="toggle-music"]');
  if (music && typeof handlers.onToggleMusic === 'function') {
    music.addEventListener('change', () => handlers.onToggleMusic(music.checked));
  }
  const sound = container.querySelector('[data-act="toggle-sound"]');
  if (sound && typeof handlers.onToggleSound === 'function') {
    sound.addEventListener('change', () => handlers.onToggleSound(sound.checked));
  }

  const tones = container.querySelectorAll('[data-tone]');
  tones.forEach((button) => button.addEventListener('click', () => {
    handlers.onTone?.(button.dataset.tone);
    tones.forEach((other) => {
      other.setAttribute('aria-pressed', String(other === button));
      other.setAttribute('style', chipStyle(other === button));
    });
  }));

  const answers = container.querySelector('[data-act="clear-answers"]');
  if (answers) {
    let asked = false;
    answers.addEventListener('click', () => {
      const label = answers.querySelector('span');
      if (!asked) { asked = true; label.textContent = t('settings.clearAnswersAgain'); return; }
      asked = false;
      handlers.onClearAnswers?.();
      label.textContent = t('settings.clearAnswersDone');
    });
  }

  const reportEntry = container.querySelector('[data-act="report-entry"]');
  if (reportEntry && typeof handlers.onReportEntry === 'function') {
    reportEntry.addEventListener('click', (ev) => handlers.onReportEntry(ev));
  }

  const exportBtn = container.querySelector('[data-act="export"]');
  if (exportBtn && typeof handlers.onExport === 'function') {
    exportBtn.addEventListener('click', () => handlers.onExport());
  }
}

/** Language slot (approved mock lang-picker-1230): one radio chip per language. */
export function languageEditorHtml(languages, selected) {
  const chips = languages.map((code) =>
    `<button type="button" role="radio" aria-checked="${code === selected}" lang="${code}" data-lang="${code}" class="tap" style="${chipStyle(code === selected)}">${LOCALE_NAME[code]}</button>`
  ).join('');
  return `<div role="radiogroup" aria-label="${esc(t('settings.language'))}" style="display:flex;flex-direction:column;gap:8px;">${chips}</div>`;
}

/**
 * ★21d 성별 슬롯 안쪽(판 RC30-T 21d · 0394 §2-2) — 안내 한 줄 · 칩 셋 · 저장하기.
 *   칩 꼴 = 7e 칩(셋 같은 폭 · 사이 8 · 반경 14 · 위아래 13 · 15px) · 고른 칩 = 설정 주 색 --color-primary 채움 + 흰 글자 + 1.5 테두리 + 600.
 *   ⛔장밋빛 0(장밋빛 = 궁합 면 색). 「몰라요」 = 값 없음(안 넣음과 같은 값).
 * @param {'F'|'M'|null} selected 지금 고른 값
 * @param {boolean} unknownPicked 이번 편집에서 몰라요를 직접 눌렀는지(영속 상태 아님)
 * @returns {string}
 */
export function genderEditorHtml(selected, unknownPicked = false) {
  const chip = (c) => {
    const on = c.value === selected && (c.value !== null || unknownPicked);
    return (
      `<button type="button" role="radio" aria-checked="${on ? 'true' : 'false'}" data-gender="${c.value === null ? '' : c.value}" class="tap" ` +
      `style="${chipStyle(on)}">` +
      `${t(c.key)}</button>`
    );
  };
  return (
    `<p class="t-caption t-muted">${t(isStorageBlocked() ? 'error.storageBlocked' : 'onboarding.trust')}</p>` +
    `<div role="radiogroup" aria-label="${esc(t('settings.rowGender'))}" style="display:flex;gap:8px;">${GENDER_CHIPS.map(chip).join('')}</div>` +
    /* 「저장하기」 = 다른 슬롯과 같은 btn--ghost(18b 슬롯 꼴). */
    `<button type="button" data-act="gender-save" class="btn btn--ghost tap">${t('common.save')}</button>`
  );
}
