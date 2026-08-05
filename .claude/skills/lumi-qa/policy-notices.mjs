/**
 * 정책 문구 보호 축 (2026-08-01 신설).
 *
 * ★왜 필요한가 — 이번 회차에 실제로 벌어질 뻔한 일이다. `room-create` 의 컴프 정본을 6a 로
 *   짐작했는데, 6a 에는 **방 6시간 TTL 고지가 없다**(8a 에만 있다). 그대로 "컴프에 맞췄다면"
 *   법적·정책 고지를 지웠을 것이다. 컴프는 목업이라 정책 문구를 담을 의무가 없고,
 *   **컴프 정합 작업은 구조적으로 정책 문구를 삭제할 수 있다.**
 *   지워지면 사용자가 아니라 회사가 다친다.
 *
 * ★왜 린트인가(대조 도구 예외 목록이 아니라) — 셋 다 대조 도구로는 원리적으로 못 막는다:
 *   (1) 대조 도구는 **등록된 쌍**만 본다. 정책 문구는 미등록 화면에서도 지워질 수 있다.
 *   (2) 대조 도구가 재는 것은 **style 선언**이다. 문장이 사라진 것을 볼 수 없다.
 *   (3) 위험이 컴프 작업에만 있는 것도 아니다 — 아무 리팩터나 문구를 떨어뜨릴 수 있다.
 *   → 제품 전역·텍스트 기반·컴프 무관해야 하므로 게이트 린트가 맞다.
 *
 * 판정: 아래 등록분이 (a) i18n 에 비지 않은 값으로 있고 (b) 명시된 렌더 지점이 그 키를
 *   실제로 호출하면 PASS. 하나라도 어긋나면 **FAIL**(경고 아님 — 되돌릴 수 없는 종류다).
 */
import { readFileSync, existsSync } from 'node:fs';
import { join } from 'node:path';

/** 정책 근거는 `.Lumi_doc/lumi-policy-flow-review-v1.md` §D P0 A1·A2·A3. */
export const POLICY_NOTICES = [
  {
    key: 'party.ttlNotice',
    why: '§D P0 A3 — 방 6시간 자동 삭제 고지(게스트 합류·호스트 대기실)',
    sites: ['web/join.js', 'web/screens/join-form.js', 'web/screens/room-waiting.js'],
  },
  {
    key: 'party.hostTtlHint',
    why: '§D P0 A3 — 방 만들기 화면 TTL 고지 (★컴프 6a 에는 없다. 8a 에만 있다)',
    sites: ['web/screens/room-create.js'],
  },
  {
    key: 'report.deviceNoticeBinding',
    why: '§D P0 A2 — 기기 변경 시 구매 리포트 미이전 고지(구매 화면)',
    sites: ['web/screens/report-preview.js'],
  },
];

/** legal 본문에서 사라지면 안 되는 조항(부분 문자열로 존재만 확인). */
export const LEGAL_CLAUSES = [
  { needle: '익명 식별자 기준으로 백업', why: '§D P0 A1 — 저장한 사람 서버 백업 고지(§1↔§4 모순 해소분)' },
  { needle: '새 기기로 이전되지 않습니다', why: '§D P0 A2 — 기기 변경·저장소 초기화 시 미이전 고지' },
  {
    needle: '리추얼에서 고른 카드와 저널에 적은 문장은 이 기기에만 저장되며',
    why: 'DW-2R R0 — lumi:ritual/lumi:journal 로컬 전용·서버 미전송·분석은 여부만. '
      + '저널은 **사용자가 적은 문장**이라 가장 민감하고, 컴프 정합 작업에 조용히 지워지면 안 된다',
  },
];

const leaf = (obj, path) => path.split('.').reduce((o, k) => (o == null ? o : o[k]), obj);

export function checkPolicyNotices(root) {
  const fails = [];
  const ko = JSON.parse(readFileSync(join(root, 'i18n', 'ko.json'), 'utf8'));
  for (const n of POLICY_NOTICES) {
    const v = leaf(ko, n.key);
    if (typeof v !== 'string' || !v.trim()) {
      fails.push(`i18n ko 에 '${n.key}' 없음/빈값 — ${n.why}`);
      continue;
    }
    for (const s of n.sites) {
      const p = join(root, s);
      if (!existsSync(p)) { fails.push(`${s} 없음 — '${n.key}' 렌더 지점 소실 (${n.why})`); continue; }
      const src = readFileSync(p, 'utf8');
      // t('key') · t("key") · t(`key`) 어느 표기든 잡는다.
      if (!new RegExp(`t\\(\\s*['"\`]${n.key.replace(/\./g, '\\.')}['"\`]`).test(src)) {
        fails.push(`${s} 가 '${n.key}' 를 더 이상 렌더하지 않음 — ${n.why}`);
      }
    }
  }
  const legalPath = join(root, 'content', 'ko', 'legal.json');
  const legal = existsSync(legalPath) ? readFileSync(legalPath, 'utf8') : '';
  for (const c of LEGAL_CLAUSES) {
    if (!legal.includes(c.needle)) fails.push(`content/ko/legal.json 에 '${c.needle}' 조항 소실 — ${c.why}`);
  }
  return fails;
}

export const POLICY_COUNT = POLICY_NOTICES.length + LEGAL_CLAUSES.length;
