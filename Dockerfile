# LUMI — 웹 컨테이너 (PHP 얇은 백엔드, 개발환경)
# php:8.2-apache + pdo_mysql + rewrite. 루트를 document root 로 마운트(compose).
FROM php:8.2-apache

RUN docker-php-ext-install pdo_mysql \
    && a2enmod rewrite

# 개발 편의: config.local.php 가 없으면 DB_* 환경변수로 생성(시크릿 아님 — 로컬 전용).
COPY docker/entrypoint.sh /usr/local/bin/lumi-entrypoint.sh
RUN chmod +x /usr/local/bin/lumi-entrypoint.sh

ENTRYPOINT ["lumi-entrypoint.sh"]
CMD ["apache2-foreground"]
