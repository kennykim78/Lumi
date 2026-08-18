# REPORT_0026 상세 — 재현 재료 (로그·명령·전건)

본문: `.Lumi_doc/supervisor/0027-report-reimport.md`. 여기는 되짚기용 원자료만.

## A. 재임포트 조립 (바이트 충실 경로)

읽기 3종 승인 → `read_file` 이 토큰 상한 초과 시 `tool-results/*.txt` 로 디스크 저장하는 성질 이용.

```
list_projects → 8 projects (Yeona 931f4ef6-e9e0-46d0-9b23-8d3294cd9707)
list_files(depth -1) → "Yeona Redesign.dc.html" size 434640 etag 1786502183764809
read_file offset 1   limit 1500 → tool-results/mcp-claude_design-read_file-1786667940934.txt (lines 1-1500)
read_file offset 1501 limit 1500 → tool-results/mcp-claude_design-read_file-1786667945148.txt (lines 1501-2954)
```

조립 스크립트 `C:/tmp/write-comp.mjs` (요지):
```js
function bodyOf(p){ let t=readFileSync(p,'utf8'); t=t.slice(t.indexOf('\n')+1);
  return t.split('\n</untrusted-project-content>')[0]; }         // wrapper open-line + close-tag/footer 제거
function decode(s){ return s.split('&lt;').join('<').split('&gt;').join('>').split('&amp;').join('&'); }
const out = decode(bodyOf(P1) + bodyOf(P2));                       // 직접 concat = 434640 B 정확
```

후보 검증(`C:/tmp/assemble.mjs`):
```
A 직접 concat        = 434640 B   ← 채택 (list_files 크기와 일치)
B 경계 1-newline     = 434640 B
C 직접+trailing NL   = 434641 B   ← 원본은 trailing NL 없음(</html> 로 끝)
target(list_files)   = 434640 B
```
검증: `wc -c _comp-import/live-Yeona-Redesign.dc.html` = 434640 · head=`<!DOCTYPE html>` · tail=`</html>`
sha256 = `323293efa272cdbc9be50f57882365f32a7706c8dd90d45d816f4abb252ad0d7`

## B. comp-arrival 전체 출력

```
컴프 도착 검증 — _comp-import/live-Yeona-Redesign.dc.html
  계측 3종 + 경로 : sha256 323293efa272cdbc… · size 434640 B · 로컬 mtime 1786668024554686 · 경로 windows
  기준선 대조     : (재기준 전 실행) 다르다 — 내용이 바뀌었다 (기준선 09af0262… · 434324 B)
  크기 하한       : 434640 B ≥ 400000 ok
  [RC9-1] 13g 동시 플립 — 상대 카드 전송 불가
    앵커 id="13g" : 있음
    부재 "두 장 동시" : 0회 (사라짐)
    존재 "같은 순간에 열려요" : 1회
    존재 "내 카드만" : 1회
    존재 "기기 밖으로" : 1회
    → 반영
  전건 반영 · EXIT 0
```

## C. reduced-motion 노트 (grep -in)

```
437: … 뒷면에서 앞면으로 <b>180ms 크로스페이드</b>만 …            (13b 플립 결과 + reduced-motion)
570: … 플립은 <b>내 카드만</b> 180ms 크로스페이드(13b와 동일) …   (카운트다운 아트보드 reduced-motion)
168: rotateY 0→180, 되돌아옴 없음                                (회전 각도 · reduced-motion 노트 아님)
1646: top:200px                                                  (CSS 위치 · 무관)
```
→ reduced-motion 노트 값 = **180** (2개) · **200ms 0개**.

## D. 트립-와이어 2개 (재임포트 후 FAIL → 갱신)

초기 `node --test` = tests 845 · pass 843 · fail 2:
```
✖ request-probe.test.mjs:33  actual [RC8-1,RC8-3]  expected [RC8-1,RC8-3,RC9-1]
✖ comp-arrival.test.mjs:23   sha256 ≠ BASELINE · verdict '반영' ≠ '미반영(옛 문구 잔존)'
```
갱신 diff 요지:
- `request-probe.test.mjs:30,33` — 제목 「반영 14/미반영 2」 · assert `['RC8-1','RC8-3']`
- `comp-arrival.mjs BASELINE` — sha256 `323293ef…` · size 434640 · remoteEtag 1786502183764809 · localMtime 1786668024554686 · readAt 2026-08-14 (+ 0026 재기준 주석 3줄)
- `comp-arrival.test.mjs:23` — 제목 「sha256 기준선 동일(0026 재기준) · RC9-1 반영」 · verdict `'반영'`
갱신 후 `node --test` = 845/845.

## E. incidents 이관

```
before: grep -c "삽입·치환|안 ↔ 사이|줄 시작 앵커" = 0 · wc -c = 218153
Edit: 파일 끝 unique 라인('실물: `tools/comp-arrival.mjs detectPath()`…') 뒤에 두 조항 삽입
after:  grep -c = 4  (행 3368·3379·3380·3384) · wc -c = 220405
```
이관 조항: ①「삽입·치환 지점을 문자열 검색으로 고르지 않는다」(0013·0021) ②「컴프에 없다의 두 종류 — 안 ↔ 사이」(0024 §5). 출처=워크오더 :2339·:2344, 사유=0022 heredoc append 실패.

## F. 커밋 · 스테이징

```
git add (경로 6개 명시): _comp-import/live-Yeona-Redesign.dc.html
  .Lumi_doc/lumi-comp-extraction-incidents.md .Lumi_doc/lumi-workorder-dw2r.md
  tools/comp-arrival.mjs tools/comp-arrival.test.mjs tools/request-probe.test.mjs
git diff --cached --name-only → 위 6개만 (LEDGER·.bridge/* 없음)
git commit → 580ee3f   (git push 안 함)
```
제외(비내 변경·감독 소유): `.Lumi_doc/supervisor/LEDGER.md` · `.bridge/{KICKOFF,STATE,bridge.config,runs/0024.jsonl,scripts/*,watch}` · `_to_delete/*`.

## G. 게이트 전체 (npm run qa, 커밋 후)

`27 PASS · 0 FAIL · 5 WARN · 3 SKIP`. WARN 5 = data-act keyboard 18 · golden lint(레거시 advisory) · TODO/FIXME 2 · display stub 15 · request probe(반영 14/미반영 2). comp snapshot = 동기(8f567a69). i18n parity 874. (0025 베이스라인과 동일 형태.)

## H. playwright (조건 6 · 미수정)

`.mcp.json:3` `playwright` = `npx @playwright/mcp@latest`. 이 세션 deferred-tools 목록에 `mcp__playwright__browser_*` 등장 = 서버 연결됨(스키마 로드). 0025 「미접속」은 npx 콜드스타트/연결 타이밍. 실호출·실렌더는 안 함(범위 밖).

## I. claude_design 도구 호출 로그 (읽기 3종만)

```
mcp__claude_design__list_projects        (승인 · allow)
mcp__claude_design__list_files            (승인 · allow)
mcp__claude_design__read_file  ×3         (승인 · allow · 40/1500/1500 라인)
쓰기 12 도구                               호출 0 (deny · 부르지 않음)
```
