import {beforeViFill} from '../../tools/measure/0488-vi-fill-copy.mjs';
/**
 * C199 — 생일 오류 문장 세 갈래(판정 0400 §6 · §7-2 · OPEN-1 (199)).
 *
 *   거짓이던 것: `birth.invalid` 한 키가 「(미래 날짜는 넣을 수 없어요)」 를 달고 형식 · 없는 날 · 하한 미달까지 말했다 —
 *   2023 생 상대(미래 아님 · 만 10 미달)에도, 5 세 「나」(selfBirthVerdict 가 하한 10 미달을 'invalid' 로 돌림)에도 섰다.
 *   고친 뒤: 사유 넷(`birthReason`) → 키 셋(`birthErrorKey`) · 「나」 길 셋(온보딩 · 설정 · 손님 본인)은 underMin 대신
 *   기존 나이 문장(`onboarding.tooYoung` · 그 나라 하한).
 *
 *   잠금은 구현을 베끼지 않는다 — 날짜별 기대 사유를 손으로 적고, isEligibleBirth 의 바이트 동일은 옛 정의를
 *   이 파일에서 다시 세운 신탁(oracle)과 날짜 전수 비교로 본다.
 *
 * ⚠️ 안 보는 것: 실렌더(피커 노드 · 칸 아래 글자 · 화면별 배선의 실제 표시) — 그건 settingsBirthInput · v2BirthNote ·
 *   birthPickerFix0360(브라우저)이 본다. 여기 「나」 길 배선 검사(S1~S4)는 **소스 글자**를 본다(호출 여부 · 실행 아님).
 */
import { test } from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import { fileURLToPath } from 'node:url';
import { dirname, join } from 'node:path';

import * as BF from './birthField.js';

const ROOT = join(dirname(fileURLToPath(import.meta.url)), '..', '..');
const KO = JSON.parse(readFileSync(join(ROOT, 'i18n', 'ko.json'), 'utf8'));
const VI = beforeViFill('i18n/vi.json', JSON.parse(readFileSync(join(ROOT, 'i18n', 'vi.json'), 'utf8')));
const src = (p) => readFileSync(join(ROOT, p), 'utf8');

const ASOF = '2026-11-03';
const fn = (name) => {
  assert.equal(typeof BF[name], 'function', `birthField.${name} 이 없다`);
  return BF[name];
};

/* 대표 날(§7-2) — [이름, iso, 기대 사유]. 기대는 손으로 적었다(구현 호출 0). */
const CASES = Object.freeze([
  ['future', '2027-01-01', 'future'],
  ['under10-2023', '2023-05-05', 'underMin'],
  ['today', ASOF, 'underMin'],
  ['feb30', '2000-02-30', 'invalid'],
  ['y1899', '1899-12-31', 'invalid'],
  ['dotted', '1996.09.08', 'invalid'],
  ['empty', '', 'invalid'],
  ['adult', '1996-09-08', 'ok'],
]);

test('R1 birthReason — 사유 넷 × 대표 날', () => {
  const birthReason = fn('birthReason');
  for (const [name, iso, want] of CASES) {
    assert.equal(birthReason(iso, { asOf: ASOF }), want, `${name} ${iso}`);
  }
});

test('R2 birthReason — 판정 순서: 1899 미래 아님 · 없는 날 + 미래 해 = invalid 가 future 보다 먼저 · 미래 = future 가 underMin 보다 먼저', () => {
  const birthReason = fn('birthReason');
  assert.equal(birthReason('2030-02-30', { asOf: ASOF }), 'invalid'); // 없는 날이 미래보다 먼저
  assert.equal(birthReason('2030-01-01', { asOf: ASOF, minAge: 0 }), 'future'); // 하한 0 이어도 미래
  assert.equal(birthReason('2016-11-04', { asOf: ASOF, minAge: 10 }), 'underMin'); // 하루 모자람
  assert.equal(birthReason('2016-11-03', { asOf: ASOF, minAge: 10 }), 'ok'); // 막 채움
});

/* 옛 isEligibleBirth 정의(C199 앞 · birthField.js:70-82) 를 이 파일에서 다시 세운 신탁. */
function oldEligible(iso, opts = {}) {
  const s = String(iso == null ? '' : iso);
  if (!/^\d{4}-\d{2}-\d{2}$/.test(s)) return false;
  const [y, m, d] = s.split('-').map(Number);
  if (y < 1900) return false;
  const dt = new Date(`${s}T00:00:00`);
  if (dt.getFullYear() !== y || dt.getMonth() + 1 !== m || dt.getDate() !== d) return false;
  const asOf = opts.asOf;
  if (s > asOf) return false;
  const minAge = opts.minAge == null ? 10 : opts.minAge;
  const [ty, tm, td] = asOf.split('-').map(Number);
  let age = ty - y;
  if (tm < m || (tm === m && td < d)) age -= 1;
  return age >= minAge;
}

test('R3 isEligibleBirth = birthReason(...) === "ok" · 옛 정의와 반환값 동일(전수)', () => {
  const birthReason = fn('birthReason');
  let n = 0;
  const ys = [1898, 1899, 1900, 1901, 1996, 2000, 2012, 2013, 2015, 2016, 2017, 2023, 2026, 2027, 2100];
  for (const y of ys) {
    for (let m = 0; m <= 13; m += 1) {
      for (let d = 0; d <= 32; d += 1) {
        const iso = `${y}-${String(m).padStart(2, '0')}-${String(d).padStart(2, '0')}`;
        for (const minAge of [undefined, 0, 10, 13, 16]) {
          const opts = { asOf: ASOF, minAge };
          const got = BF.isEligibleBirth(iso, opts);
          assert.equal(typeof got, 'boolean');
          assert.equal(got, oldEligible(iso, opts), `${iso} minAge=${minAge}`);
          assert.equal(got, birthReason(iso, opts) === 'ok', `${iso} minAge=${minAge} (reason)`);
          n += 1;
        }
      }
    }
  }
  assert.equal(n, 15 * 14 * 33 * 5); // 34650 — 커버리지 절대수
});

test('R4 selfBirthVerdict — 「나」 5 세 = tooYoung(미래 아님) · 미래 = future · 없는 날 = invalid · 11 세 KR 13 = tooYoung · 성인 = ok', () => {
  const v = BF.selfBirthVerdict;
  assert.equal(v('2021-06-01', 13, ASOF), 'tooYoung'); // 5 세 — 옛 판은 'invalid' → 「미래 날짜」 문장
  assert.equal(v(ASOF, 13, ASOF), 'tooYoung'); // 오늘 태어남 = 0 세
  assert.equal(v('2027-01-01', 13, ASOF), 'future');
  assert.equal(v('2000-02-30', 13, ASOF), 'invalid');
  assert.equal(v('1899-12-31', 13, ASOF), 'invalid');
  assert.equal(v('2015-06-01', 13, ASOF), 'tooYoung');
  assert.equal(v('1996-09-08', 13, ASOF), 'ok');
});

test('K1 birthErrorKey — 사유 → 키 한 곳 · 모르는 사유는 던진다', () => {
  const k = fn('birthErrorKey');
  assert.equal(k('invalid'), 'birth.invalid');
  assert.equal(k('future'), 'birth.future');
  assert.equal(k('underMin'), 'birth.underMin');
  assert.throws(() => k('ok'));
  assert.throws(() => k('tooYoung'));
  assert.throws(() => k(undefined));
});

test('I1 i18n ko — 감독 글자 그대로(0400 §6) · invalid 에 「미래」 0', () => {
  assert.equal(KO.birth.invalid, '생년월일을 확인해 주세요');
  assert.equal(KO.birth.future, '오늘 이후 날짜는 넣을 수 없어요');
  assert.equal(KO.birth.underMin, '만 {age}세 이상만 넣을 수 있어요');
  assert.ok(!KO.birth.invalid.includes('미래'));
});

test('I2 i18n vi — 셋 다 [VI-TODO] 표지 · 옛 「tương lai」 꼬리 0', () => {
  for (const k of ['invalid', 'future', 'underMin']) {
    assert.equal(typeof VI.birth[k], 'string', `vi birth.${k} 없음`);
    assert.ok(VI.birth[k].startsWith('[VI-TODO] '), `vi birth.${k} 표지 없음`);
  }
  assert.equal(VI.birth.invalid, '[VI-TODO] Hãy kiểm tra lại ngày sinh');
  assert.ok(!VI.birth.invalid.includes('tương lai'));
  assert.ok(VI.birth.underMin.includes('{age}'));
});

/* t 흉내 — 키와 인자를 그대로 드러낸다. */
const tm = (k, p) => (p ? `${k}|${JSON.stringify(p)}` : k);

test('L1 birthErrorLabels(t) — 상대 · 친구 칸: underMin = birth.underMin({age: DEFAULT_MIN_AGE})', () => {
  const L = fn('birthErrorLabels')(tm);
  assert.equal(L.invalid, 'birth.invalid');
  assert.equal(L.future, 'birth.future');
  assert.equal(L.underMin, `birth.underMin|{"age":${BF.DEFAULT_MIN_AGE}}`);
});

test('L2 birthErrorLabels(t, {selfMinAge}) — 「나」 칸: underMin = onboarding.tooYoung(그 나라 하한 · 늦게 읽음)', () => {
  let age = null;
  const L = fn('birthErrorLabels')(tm, { selfMinAge: () => age });
  assert.equal(typeof L.underMin, 'function');
  age = 13;
  assert.equal(BF.birthErrorLabel(L, 'underMin'), 'onboarding.tooYoung|{"age":13}');
  assert.ok(!String(BF.birthErrorLabel(L, 'underMin')).includes('birth.underMin'));
  assert.equal(BF.birthErrorLabel(L, 'future'), 'birth.future');
  assert.equal(BF.birthErrorLabel(L, 'invalid'), 'birth.invalid');
});

test('L3 birthErrorLabel — 2023 생 상대 = underMin 문장(「미래」 글자 0) · 실제 ko 글자', () => {
  const t = (k, p) => {
    const [ns, key] = k.split('.');
    let s = KO[ns][key];
    for (const [a, b] of Object.entries(p || {})) s = s.replace(`{${a}}`, String(b));
    return s;
  };
  const L = BF.birthErrorLabels(t);
  const reason = BF.birthReason('2023-05-05', { asOf: ASOF });
  const text = BF.birthErrorLabel(L, reason);
  assert.equal(text, '만 10세 이상만 넣을 수 있어요');
  assert.ok(!text.includes('미래'));
  const self = BF.birthErrorLabels(t, { selfMinAge: () => 15 });
  const r5 = BF.birthReason('2021-06-01', { asOf: ASOF });
  assert.equal(BF.birthErrorLabel(self, r5), 'Yeona는 만 15세 이상만 이용할 수 있어요');
});

test('L4 assertBirthErrorLabels — invalid 만 주고 future · underMin 이 없으면 던진다(모르면 터진다) · 셋 다 없으면 통과', () => {
  const a = fn('assertBirthErrorLabels');
  assert.throws(() => a({ invalid: 'I' }));
  assert.throws(() => a({ invalid: 'I', future: 'F' }));
  assert.throws(() => a({ invalid: 'I', underMin: 'U' }));
  assert.doesNotThrow(() => a({ invalid: 'I', future: 'F', underMin: 'U' }));
  assert.doesNotThrow(() => a({}));
  assert.throws(() => BF.birthErrorLabel({ invalid: 'I', future: 'F', underMin: 'U' }, 'ok'));
});

/* ── 배선(소스 글자 · 실행 아님) ── */

test('S1 피커 라벨 묶음 9 곳 전부 birthErrorLabels 경유 · 맨 `invalid: t(\'birth.invalid\')` 0', () => {
  const files = ['web/app.js', 'web/join.js', 'web/screens/dating-entry.js', 'web/screens/friend-entry.js',
    'web/screens/join-form.js', 'web/screens/onboarding.js'];
  let n = 0;
  for (const f of files) {
    const s = src(f);
    assert.ok(!/invalid:\s*t\('birth\.invalid'\)/.test(s), `${f} 에 맨 invalid 라벨`);
    n += (s.match(/birthErrorLabels\(t\b/g) || []).length;
  }
  assert.equal(n, 6); // 라벨 묶음 함수 6 개(app · join · dating · friend · join-form · onboarding)
});

test('S2 「나」 길 셋 — 온보딩 · 손님(join.js · join-form) 라벨이 selfMinAge 를 준다', () => {
  assert.match(src('web/screens/onboarding.js'), /birthErrorLabels\(t, \{ selfMinAge/);
  assert.match(src('web/screens/join-form.js'), /birthErrorLabels\(t, \{ selfMinAge/);
  assert.match(src('web/join.js'), /birthErrorLabels\(t, \{ selfMinAge/);
});

test('S3 「나」 길 — 설정 · 온보딩 라벨 호출이 self 옵션을 준다(app.js)', () => {
  const s = src('web/app.js');
  const self = s.match(/buildBirthPickerLabels\(\{ selfMinAge/g) || [];
  assert.equal(self.length, 1, '설정 칸 1 곳'); // 온보딩은 screens/onboarding.js 가 자기 라벨을 만든다
});

test('S4 미래 · 하한 문장을 키 문자열로 직접 박은 호출부 0 — 사유는 birthErrorKey 한 곳으로', () => {
  const files = ['web/app.js', 'web/join.js', 'web/screens/v2-couple-steps.js', 'web/screens/v2-curious-steps.js',
    'web/screens/v2-room-view.js'];
  for (const f of files) {
    const s = src(f);
    assert.ok(!/t\('birth\.(future|underMin)'/.test(s), `${f} 가 future/underMin 을 직접 부른다`);
  }
  /* birth.invalid 를 직접 부르는 남은 줄 = 서버 응답 코드 하나(join.js COMPLETE_ERROR_KEY invalid_birth) 뿐 */
  let direct = 0;
  for (const f of files) direct += (src(f).match(/'birth\.invalid'/g) || []).length;
  assert.equal(direct, 1);
});
