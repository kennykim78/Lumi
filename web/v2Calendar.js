// 「내일 다시 보기」 달력 파일(.ics) — ORDERS 12/15 ㊽ 2번.
//
// ★플래그 features.v2Calendar 가 true 일 때만 버튼이 선다(false = DOM 0 · 코드 기본 false · kr/vn 설정 false).
// ★앱 안 브라우저(카카오톡 등)와 네이티브 껍데기에서는 버튼을 숨긴다 — 파일이 안 열릴 수 있고 실기기 확인 전이다.
//   단 우리 안드로이드 앱(주입된 YeonaNative 다리가 있는 창)은 파일을 직접 저장하고 달력을 열어 주므로 보인다.
// ★파일에 들어가는 것 = 내일 날짜 · 제목 한 줄 · 앱 주소(경로까지만). 이름 · 생일 · 결과 · 쿼리 · 해시는 안 들어간다.
//   서버 호출 0 · 저장 키 0 · 계측 0.
// ⚠️이 파일 주석에 backtick 을 안 쓴다(qa-gate screen literal 검사) · 던지는 글자에 한글을 안 쓴다.

import { t } from './i18nClient.js';
import { flag } from './flags.js';
import { toast } from './ui/feedback/toast.js';

export const V2_CALENDAR_FLAG = 'v2Calendar';
const FILE_NAME = 'yeona-tomorrow.ics';
const IN_APP = /KAKAOTALK|NAVER\(inapp|DaumApps|FBAN|FBAV|FB_IAB|Instagram|Line\/|Zalo|; wv\)/i;

/** 이 브라우저에서 달력 파일 내려받기를 보여 줄지. */
export function calendarSupported({ userAgent, native, shell } = {}) {
  if (shell ?? Boolean(globalThis.YeonaNative)) return true;
  const ua = userAgent ?? globalThis.navigator?.userAgent ?? '';
  const isNative = native ?? Boolean(globalThis.Capacitor?.isNativePlatform?.());
  return !isNative && !IN_APP.test(ua);
}

/** YYYY-MM-DD 에서 days 뒤 날짜를 YYYYMMDD 로. 날짜가 아니면 null. */
function dayAfter(date, days) {
  const m = /^(\d{4})-(\d{2})-(\d{2})$/.exec(String(date));
  if (!m) return null;
  const d = new Date(Date.UTC(Number(m[1]), Number(m[2]) - 1, Number(m[3]) + days));
  return d.toISOString().slice(0, 10).replace(/-/g, '');
}

const escapeText = (s) => String(s).replace(/\\/g, '\\\\').replace(/;/g, '\\;').replace(/,/g, '\\,').replace(/\r?\n/g, '\\n');

/** RFC 5545 줄 접기 — 한 줄 75바이트 이하(이어지는 줄은 공백으로 시작). 글자 중간은 안 자른다. */
function fold(line) {
  const enc = new TextEncoder();
  let out = '';
  let size = 0;
  for (const ch of line) {
    const n = enc.encode(ch).length;
    if (size + n > 75) { out += '\r\n '; size = 1; }
    out += ch;
    size += n;
  }
  return out;
}

/**
 * @param {object} o
 * @param {string} o.date 화면이 그린 날짜 YYYY-MM-DD(일정은 그 다음 날 하루 · 오전 9시 알림)
 * @param {string} o.title 일정 제목
 * @param {string} [o.url] 앱 주소
 * @param {Date} [o.now] 파일을 만든 시각
 * @returns {string|null} 날짜나 제목이 없으면 null
 */
export function buildIcs({ date, title, url, now = new Date() } = {}) {
  const start = dayAfter(date, 1);
  if (!start || !title) return null;
  const stamp = now.toISOString().replace(/[-:]/g, '').replace(/\.\d{3}/, '');
  const lines = [
    'BEGIN:VCALENDAR',
    'VERSION:2.0',
    'PRODID:-//Yeona//Tomorrow//EN',
    'BEGIN:VEVENT',
    'UID:yeona-' + start + '@yeona',
    'DTSTAMP:' + stamp,
    'DTSTART;VALUE=DATE:' + start,
    'DTEND;VALUE=DATE:' + dayAfter(date, 2),
    'SUMMARY:' + escapeText(title),
    ...(url ? ['DESCRIPTION:' + escapeText(url), 'URL:' + url] : []),
    'BEGIN:VALARM',
    'ACTION:DISPLAY',
    'DESCRIPTION:' + escapeText(title),
    'TRIGGER:PT9H',
    'END:VALARM',
    'END:VEVENT',
    'END:VCALENDAR',
  ];
  return lines.map(fold).join('\r\n') + '\r\n';
}

function download(text) {
  const href = URL.createObjectURL(new Blob([text], { type: 'text/calendar;charset=utf-8' }));
  const a = document.createElement('a');
  a.href = href;
  a.download = FILE_NAME;
  document.body.appendChild(a);
  a.click();
  a.remove();
  setTimeout(() => URL.revokeObjectURL(href), 10000);
}

/** 버튼 하나. 플래그가 꺼져 있거나 지원하지 않는 브라우저면 null(DOM 0). */
export function v2CalendarButton(date) {
  if (!flag(V2_CALENDAR_FLAG) || !calendarSupported()) return null;
  if (!dayAfter(date, 1)) return null;
  const btn = document.createElement('button');
  btn.type = 'button';
  btn.className = 'v2-cal-btn';
  btn.setAttribute('data-role', 'calendar');
  btn.textContent = t('v2steps.calendarAdd');
  btn.addEventListener('click', () => {
    const ics = buildIcs({ date, title: t('v2steps.calendarTitle'), url: location.origin + location.pathname });
    download(ics);
    toast(t('v2steps.calendarSaved'));
  });
  return btn;
}
