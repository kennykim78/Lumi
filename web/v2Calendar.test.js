/**
 * 「내일 다시 보기」 달력 파일(web/v2Calendar.js) — 플래그 · 숨김 조건 · 파일 내용.
 * 못 보는 것: 실기기 달력 앱이 파일을 여는지(카카오톡 · iOS 홈 화면 앱) · 버튼이 선 화면의 생김새.
 */
import test from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import { V2_CALENDAR_FLAG, buildIcs, calendarSupported, v2CalendarButton } from './v2Calendar.js';
import { flag, parseFeatures, _resetFlags, _setFlagsForTest } from './flags.js';

const json = (p) => JSON.parse(readFileSync(new URL('../' + p, import.meta.url), 'utf8'));
const NOW = new Date('2026-12-15T01:02:03.456Z');

test('C1 플래그 — 코드 기본 · vn 꺼짐 · kr 켜짐 · 꺼지면 버튼 null', () => {
  _resetFlags();
  assert.equal(flag(V2_CALENDAR_FLAG), false);
  assert.equal(parseFeatures({}).v2Calendar, false);
  for (const [c, on] of [['kr', true], ['vn', false]]) assert.equal(json(`locale/${c}/config.json`).features.v2Calendar, on, c);
  assert.equal(v2CalendarButton('2026-12-15'), null);
});

test('C2 앱 안 브라우저와 네이티브 껍데기에서는 숨긴다', () => {
  const chrome = 'Mozilla/5.0 (Linux; Android 14; SM-S911N) AppleWebKit/537.36 Chrome/120.0 Mobile Safari/537.36';
  const safari = 'Mozilla/5.0 (iPhone; CPU iPhone OS 17_0 like Mac OS X) AppleWebKit/605.1.15 Version/17.0 Mobile/15E148 Safari/604.1';
  for (const userAgent of [chrome, safari]) assert.equal(calendarSupported({ userAgent, native: false }), true, userAgent);
  for (const tail of [' KAKAOTALK 10.4.5', ' NAVER(inapp; search; 1.0)', ' FBAN/FBIOS', ' Instagram 300.0', ' Line/13.0.0', ' Zalo iOS/1']) {
    assert.equal(calendarSupported({ userAgent: safari + tail, native: false }), false, tail);
  }
  assert.equal(calendarSupported({ userAgent: chrome.replace('SM-S911N', 'SM-S911N; wv)'), native: false }), false);
  assert.equal(calendarSupported({ userAgent: safari, native: true }), false);
  const webview = chrome.replace('SM-S911N', 'SM-S911N; wv');
  assert.equal(calendarSupported({ userAgent: webview }), false, '다리가 없는 웹뷰');
  globalThis.YeonaNative = {};
  try {
    assert.equal(calendarSupported({ userAgent: webview }), true, '우리 안드로이드 앱');
  } finally {
    delete globalThis.YeonaNative;
  }
  _setFlagsForTest({ v2Calendar: true });
  const had = Object.getOwnPropertyDescriptor(globalThis, 'navigator');
  Object.defineProperty(globalThis, 'navigator', { value: { userAgent: safari + ' KAKAOTALK' }, configurable: true });
  try {
    assert.equal(v2CalendarButton('2026-12-15'), null, '켜져 있어도 카카오톡이면 버튼 0');
  } finally {
    if (had) Object.defineProperty(globalThis, 'navigator', had); else delete globalThis.navigator;
    _resetFlags();
  }
});

test('C3 파일 — 다음 날 하루 일정 · 09시 알림 · CRLF · 75바이트 접기', () => {
  const ics = buildIcs({ date: '2026-12-31', title: '연아에서 오늘 풀이 다시 보기, 확인;', url: 'https://example.com/lumi/', now: NOW });
  assert.ok(ics.startsWith('BEGIN:VCALENDAR\r\n') && ics.endsWith('END:VCALENDAR\r\n'));
  assert.equal(ics.replace(/\r\n/g, '').includes('\n'), false, '홑 LF 0');
  for (const line of ics.split('\r\n')) assert.ok(Buffer.byteLength(line, 'utf8') <= 75, line);
  const flat = ics.replace(/\r\n /g, '').split('\r\n');
  assert.ok(flat.includes('DTSTART;VALUE=DATE:20270101'));
  assert.ok(flat.includes('DTEND;VALUE=DATE:20270102'));
  assert.ok(flat.includes('DTSTAMP:20261215T010203Z'));
  assert.ok(flat.includes('TRIGGER:PT9H'));
  assert.ok(flat.includes('SUMMARY:연아에서 오늘 풀이 다시 보기\\, 확인\\;'));
  assert.ok(flat.includes('URL:https://example.com/lumi/'));
});

test('C4 날짜나 제목이 없으면 파일 0 · 문구 키는 ko · vi 둘 다', () => {
  assert.equal(buildIcs({ date: '', title: 'x', now: NOW }), null);
  assert.equal(buildIcs({ date: '2026-12-15', title: '', now: NOW }), null);
  for (const c of ['ko', 'vi']) {
    const v = json(`i18n/${c}.json`).v2steps;
    assert.ok(v.calendarAdd && v.calendarTitle && v.calendarSaved, c);
  }
});
