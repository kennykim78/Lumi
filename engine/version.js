/**
 * LUMI — 엔진 버전 상수 (포터블 JS · 순수 · 로직 0)
 *
 * 결과 버전 스탬프(O7)의 engineVersion 소스 = **SSOT**. 엔진 계약(산식·시드·출력 shape)이
 * 바뀔 때 이 값을 수동 범프한다(semver 관례: MAJOR=출력/시드 파괴적, MINOR=가산, PATCH=버그).
 * 값은 로직에 절대 영향 주지 않는다(generateDaily/generateReport 등 미참조) — 표시·스탬프 전용.
 *
 * ★ 불변 #1: 엔진은 순수 상수만. DOM·콘텐츠·PHP 의존 0. web 레이어가 결과 객체에 meta 로 가산한다
 *   (엔진 generateReport 출력은 이 값을 얹지 않음 — freeze 보존).
 *
 * @module engine/version
 */

/** 엔진 계약 버전(표시·결과 스탬프 전용). 계약 변경 시 수동 범프. */
export const ENGINE_VERSION = '1.0.0';
