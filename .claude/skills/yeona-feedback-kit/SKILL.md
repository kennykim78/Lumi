---
name: yeona-feedback-kit
description: Apply yeona's feedback & interaction policy (design.md §10) when building or editing any screen. Use whenever a task touches input validation, an error/empty/loading state, a completion confirmation (copy/save/share), a choice/sub-input, or a destructive action — it picks the right feedback tier (inline / toast / bottom-sheet / confirm-dialog), wires the shared web/ui/feedback components, and blocks banned patterns (alert/confirm/prompt, center modals on mobile, error text with no recovery). Pair with yeona-flow-qa to verify.
---

# yeona feedback kit (피드백 계층 자동 적용)

**SSOT = `design.md §10`(피드백·인터랙션 계층).** 이 스킬은 그 정책을 구현에 강제하는 도구다. 새 화면·수정에서 입력/에러/완료/선택/파괴 표면을 만나면 **결정 트리로 계층을 판정 → `web/ui/feedback` 컴포넌트를 배선**하고, 금지 패턴을 만들지 않는다.

## 결정 트리 — "흐름을 얼마나 끊어야 하는가" 하나로 판정

```
입력/에러/완료/선택 표면 발견
 ├─ 필드 검증·입력 힌트(흐름 절단 0)        → 계층 1 인라인   → fieldError(input, msg)
 ├─ 완료 확인·비차단 알림(행동 불필요)       → 계층 2 토스트   → toast(msg)
 ├─ 선택·서브 입력(컨텍스트 유지·잠시 집중)  → 계층 3 바텀시트 → bottomSheet({...})
 └─ 파괴적·비가역 행동만                     → 계층 4 다이얼로그 → confirmDialog({destructive:true})
```

- **에러**는 절대 토스트 단독 금지 → 인라인(fieldError) 또는 복구 CTA 동반 토스트/배너.
- **모바일 중앙 모달 금지** → 선택·서브입력은 항상 바텀시트. 다이얼로그는 파괴 확인 전용.
- **네이티브 `alert()/confirm()/prompt()` 금지**(lumi-qa `native dialog` 린트 BLOCKING). PWA `deferred.prompt()`만 예외.

## 컴포넌트 API (`web/ui/feedback/`)

```js
import { toast } from './ui/feedback/toast.js';
import { bottomSheet } from './ui/feedback/bottomSheet.js';
import { confirmDialog } from './ui/feedback/confirmDialog.js';
import { fieldError } from './ui/feedback/fieldError.js';

// 계층 2 — 완료/비차단. 큐잉(중첩 금지)·2.5s 자동소멸·aria-live·탭바 위.
toast(t('feedback.copied'));                        // "복사됐어요"
toast(t('feedback.saved'), { action: { label: t('feedback.undo'), onAct: undo } });

// 계층 3 — 선택/서브입력. 반환 { close }. 딤/스와이프/ESC/백버튼 닫기·포커스 트랩·닫힘 시 포커스 복원.
const sheet = bottomSheet({
  title: t('feedback.pickPerson'),
  content: nodeOrBuilder,                            // HTMLElement 또는 (close)=>HTMLElement
  onClose: () => {},
});

// 계층 4 — 파괴 확인만. 반환 Promise<boolean>. 파괴 시 주요 버튼 라일락.
const ok = await confirmDialog({
  title: t('feedback.deletePersonTitle'),
  body: t('feedback.deletePersonBody'),
  confirmLabel: t('feedback.delete'),
  cancelLabel: t('feedback.cancel'),
  destructive: true,
});
if (ok) doDelete();

// 계층 1 — 인라인. msg=null 이면 해제. 필드 바로 아래 라일락 캡션.
fieldError(birthInput, isValid ? null : t('feedback.birthFuture'));
```

## t() 키 네이밍 규약 — `feedback.*`

- 공통 액션 라벨: `feedback.confirm`·`feedback.cancel`·`feedback.delete`·`feedback.undo`·`feedback.close`·`feedback.retry`.
- 완료 토스트: `feedback.copied`·`feedback.saved`·`feedback.shared`·`feedback.reconnected`.
- 인라인 에러: `feedback.birthFormat`·`feedback.birthFuture`·`feedback.birthTooYoung`(기존 form-note 문구를 흡수).
- 시트/다이얼로그 제목·본문: `feedback.<action>Title`·`feedback.<action>Body`.
- **하드코딩 0** — 모든 문구는 t() 경유, ko↔vi 패리티. 신규 vi 미번역은 `[VI-TODO]` + manifest 등록(콘텐츠 팩만 해당; i18n 은 실번역 권장).

## 금지 패턴 체크리스트 (배선 전 자문)

- [ ] `alert(`·`confirm(`·`window.prompt(` 호출 0 (→ 계층 2/3/4 컴포넌트).
- [ ] 에러 문구가 필드에서 떨어져 있지 않은가 (→ fieldError 로 필드 하단 인라인).
- [ ] 에러에 복구 행동(재시도/돌아가기)이 있는가 (막다른 문구 금지).
- [ ] 모바일에서 중앙 모달을 새로 만들지 않았는가 (→ bottomSheet).
- [ ] 완료 피드백(복사·저장·공유)이 토스트로 보이는가 (무반응 탭 0).
- [ ] 시트/다이얼로그 = 포커스 트랩·ESC/백버튼 닫기·배경 스크롤 잠금·닫힘 시 포커스 복원.
- [ ] 모든 신규 문구가 `feedback.*` t() 키인가 (ko↔vi 패리티).

## 검증

배선 후 반드시 **`yeona-flow-qa`** 1회전 + `lumi-qa`(native dialog 린트 PASS 확인). 엔진·시드·퍼널 무접촉(표시 계층만).
