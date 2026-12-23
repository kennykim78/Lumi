/**
 * LUMI — ★★**「나」의 도장**((104) 부채 닫기 · `OPEN-1 §10` · 판정 `0290` §2-②)
 *
 * ★**한 줄**: 그날의 상태(`plan`·`picks`)가 **누구의 입력에서 나온 것인지**를 레코드에 적는다.
 *   입력이 바뀌면 도장이 달라지고, 그 레코드는 **열 때 버려진다** ⇒ 새 사람 기준으로 다시 선다.
 *
 * ★★**왜 이 꼴인가**(`OPEN-1 §10` 의 후보와 다른 길):
 *   · 키 꼴은 **그대로**다(`lumi:plan:<face>:<date>` · `0271` 이 금했다) — 무효화로 닫는다.
 *   · ⛔**시계를 안 읽는다** — 「오늘이 며칠인가」를 아무도 새로 정하지 않는다. 도장 비교는 **열 때** 일어난다.
 *   · ⛔**지우는 쪽에 손이 없다** — 온보딩·설정·다른 탭 어디서 바뀌어도, 다음에 **여는 쪽**이 알아챈다.
 *   · 비교는 **값**이다(⛔객체가 아니다) ⇒ 같은 사람을 **다시 저장**해도 도장이 같아 **안 지워진다**.
 *
 * ⚠️★**무엇이 「나」인가**: 생일 + 생시. ⛔이름·성별은 **안 든다** —
 *   이름은 결과에 안 들어가고(PII·로컬), 성별은 `0164` 가 입력·저장·읽기를 전부 없앴다(`purgeSelfGender`).
 *   ⇒ **결과를 바꾸는 입력만** 도장에 든다(안 그러면 바뀌지도 않은 값 때문에 오늘의 고름이 날아간다).
 *
 * ⚠️★**도장은 해시다** — 레코드에 생일을 **그대로 적지 않는다**(같은 기기 안이라도 사본을 늘리지 않는다).
 *   ⛔해시는 **비교용**이지 신원이 아니다. 되돌릴 수 없고, 되돌릴 이유도 없다.
 *
 * 순수 web 모듈: DOM 0 · 저장소 접근은 `identity` 를 통해서만.
 * @module web/selfStamp
 */
import { hashSeed } from '../engine/seed.js';
import { getSelfBirth, getSelfBirthHour, getSelfBirthCal } from './identity.js';

/** 레코드에 도장이 앉는 칸 이름 — ⛔두 곳에 글자로 적지 않는다. */
export const STAMP_FIELD = 'self';

/**
 * 사람 → 도장. ⛔없는 값은 `-` 로 **자리만** 채운다(「모른다」와 「없다」를 같은 칸에 둔다).
 *
 * ★★셋째 칸 = **음력 메타**(10장 §7-6 · 판정 `0360` §9 D-6 · §11-5) — 결과를 바꾸는 입력이다:
 *   윤달 「몰라요」를 「아니요」로 풀면 양력 저장값은 같아도 트레이스가 한 벌로 바뀐다 ⇒ 도장이 달라야 한다.
 *   ⛔메타가 **음력일 때만** 붙는다 — 양력 사용자(메타 없음 · `cal:'solar'`)의 도장은 **바이트 동일**(`selfStamp.test.js` S1).
 *   `selfStamp()` 는 `getSelfBirthCal()`(identity · 저장 양력과 짝일 때만)을 읽는다(O1).
 * @param {{birth?:string, hour?:number}|null} person
 * @param {{cal:'solar'|'lunar', lunar?:string, leap?:boolean|null}|null} [cal] `lumi:selfBirthCal` 꼴(L1 ⓒ)
 */
export function stampOf(person, cal) {
  const birth = person && person.birth ? String(person.birth) : '-';
  const hour = person && Number.isInteger(person.hour) ? String(person.hour) : '-';
  const cells = [birth, hour];
  const meta = lunarCell(cal);
  if (meta !== null) cells.push(meta);
  /* ⚠️★구분자는 **코드로 짓는다** — escape 로 타이핑하면 편집기가 **진짜 바이트**로 굳힌다(`K1` 실측). */
  return hashSeed(cells.join(String.fromCharCode(0))).toString(36);
}

/** 음력 메타 → 셋째 칸 글자(없으면 `null` = 칸 없음). ⛔모르는 꼴은 던진다(조용히 양력으로 치지 않는다). */
function lunarCell(cal) {
  if (cal === undefined || cal === null) return null;
  if (typeof cal !== 'object') throw new TypeError('stampOf: calendar meta must be an object');
  if (cal.cal === 'solar') return null;
  if (cal.cal !== 'lunar' || typeof cal.lunar !== 'string' || !cal.lunar) {
    throw new TypeError('stampOf: lunar meta needs cal lunar and a lunar date');
  }
  const leap = cal.leap === true ? 'leap' : cal.leap === false ? 'normal' : cal.leap === null ? 'unknown' : undefined;
  if (leap === undefined) throw new TypeError('stampOf: lunar meta leap must be true, false or null');
  return `lunar:${cal.lunar}:${leap}`;
}

/** 지금 기기의 「나」 도장 — `identity` 가 든 값 그대로(⛔여기서 고르지 않는다). */
export function selfStamp() {
  const birth = getSelfBirth();
  // An hour saved without a date changes no result, so it must not drop today's birthless state.
  const hour = birth ? getSelfBirthHour() : null;
  /* 음력 메타 = 셋째 칸(D-6) — 양력 사용자는 메타가 없어 옛 두 칸 그대로(바이트 동일). */
  return stampOf({ birth, hour: Number.isInteger(hour) ? hour : undefined }, getSelfBirthCal());
}

/**
 * ★**이 레코드가 지금의 「나」 것인가.**
 *
 * ⚠️★**도장이 없는 레코드는 「남의 것」으로 친다** — 이 도장이 서기 **전에** 쓰인 레코드이고,
 *   그때는 (104) 그대로 **누구 것인지 알 수 없다**. ⛔「아마 내 것」으로 넘기지 않는다(제3조).
 *   (실물 비용 0: `plan`·`picks` 는 **그날치**이고 v2 는 **배포 전**이다 — 지울 것이 실사용자에게 없다.)
 */
export function isMine(record, stamp) {
  if (!record || typeof record !== 'object') return false;
  return record[STAMP_FIELD] === stamp;
}
