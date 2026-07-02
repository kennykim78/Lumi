/**
 * LUMI — 배포 런타임 설정 샘플 (COMMITTED sample · non-module)
 *
 * ★ 이 파일을 public/config.js 로 복사해서 환경별 값을 채운다(config.js 는 gitignored).
 *   index.html·join.html 의 <head> 에서 ES 모듈보다 먼저 동기 로드되어
 *   window.LUMI_CONFIG 를 선점한다(web/apiBase.js 가 읽음).
 *
 * apiBase:
 *   ''(빈 문자열, 기본)  = 같은 출처 상대 fetch(../api/xxx.php) 유지.
 *                          로컬 개발 / Cafe24 단독(docroot=repo 루트) 에 그대로.
 *   'https://<Cafe24 부가도메인>' = 하이브리드 배포(프론트=Vercel, PHP=Cafe24) 시
 *                          PHP 엔드포인트(room·save·report) fetch 를 Cafe24 로 보냄.
 *                          예) 'https://lumi.example.cafe24.com'
 *
 * 주의: apiBase 는 공개 URL(비밀 아님) 이지만, config.js 를 gitignore 해
 *       로컬(빈값) 과 프로덕션(Cafe24 URL) 을 분리한다. 이 값은 UI 카피가 아닌
 *       배포 설정이므로 i18n t() 대상이 아니다(불변 #2).
 */
window.LUMI_CONFIG = { apiBase: '' };
