<?php
/**
 * LUMI — 진입점 (document root = repo 루트).
 *
 * 배포 모델: Cafe24 document root를 **repo 루트**로 둔다. 그래야 정적 자산
 * (web/·engine/·i18n/·content/·public/assets)과 PHP API(api/)가 모두 한 docroot
 * 아래에서 서빙된다. public/ 만 떼어 docroot로 분리하면 web/·engine/·i18n/ 가
 * docroot 밖이 되어 클라이언트 fetch가 404 → 앱 부팅이 깨진다(B1 qa-verifier gap#1).
 *
 * 사용자가 / 로 진입하면 SPA(public/index.html)로 보낸다.
 */
header('Location: public/index.html');
exit;
