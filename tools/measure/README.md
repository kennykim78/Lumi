# `tools/measure/` — **보고서가 인용하는 수를 내는 자**

> 규칙(`0198 §1-①` · 감독 판정): ★**보고서가 인용하는 수의 스크립트는 여기 커밋되어 있어야 한다.**
> `_workspace/` 는 **산출물 전용**(md · json · png · txt)이고 `.gitignore` 에 있다 —
> 거기에만 있는 자는 `git clean` 한 번이면 사라지고 **다른 기계에서는 처음부터 없다.**
> 그래서 `0191` 의 favor 분포는 **전사 오류인지 측정 오류인지 영영 못 가른다**(`0195 §3`).

## 왜 도구인가

「인용에 쓸 자는 도구다.」 일회성 스크립트로 두면 다음 회차가 **같은 자로 다시 잴 수 없고**,
값이 달라졌을 때 **대상이 변한 건지 측정기가 변한 건지** 가르지 못한다.
`CLAUDE.md` 실행 규칙 6(네 조합)이 성립하려면 **옛 측정기가 남아 있어야 한다.**

## 이름 규약

```
tools/measure/<회차>-<이름>.mjs
```
회차는 그 자가 **처음 인용된 보고**의 앞 발주 번호다(예: `0194-favor-per-config.mjs` 는 `0195` 보고가 인용).

## 목록

| 자 | 무엇을 재나 | 인용한 보고 |
|---|---|---|
| `0192-relation-direction-measure.mjs` | 관계 두 방향의 비대칭 · 옛 점수와의 ρ | `0193 §2` |
| `0194-band-snapshot.mjs` | 432,094 명식의 밴드·전왕 분포(`pre`/`post` 인자) | `0195 §4` · `REASON-0194` |
| `0194-band-diff.mjs` | 위 둘의 **원자료 대조**(명식마다 한 글자) | `0195 §4` |
| `0194-quantile-check.mjs` | 분위수 문턱 ↔ 반올림한 코드 상수의 차 | `0195 §4` |
| `0194-jeonwang-plus1.mjs` | 종왕 +1 이 된 그 명식 찾기 | `0195 §4` |
| `0194-dayfavor-sample.mjs` | 일진 favor 분포(300명 × 500일) | `0195 §3` |
| `0194-favor-exact.mjs` | 그 분포가 **용신 5 체계의 섞임**임을 보인다 | `0195 §3` |
| `0194-favor-per-config.mjs` | 체계별 favor 극값 — ★`−4` 의 **구조적 바닥 3.33%** | `0195 §3` · 06장 §2-1 |
| `0194-daeun-hash.mjs` | 199,428 벌 대운 출력 sha256(리팩터 전후 동일성) | `0195 §6` |
| `0196-current-check.mjs` | 대운 경계 손검산 6 대조 | `0197 §3` |
| `0196-pin-size.mjs` | 트레이스 저장 용량(한 사람 · 쌍 · 5 MB 환산) | `0197 §2` |
| `0196-trace-favor-dist.mjs` | `today.favor`·`daeun.current` 분포 · 결정론 · 난수 0 | `0195 §2` · `0197 §3` |
| `0196-relation-score-candidates.mjs` | 2급 점수 후보 넷 · 채택본 `pairScore` 대조 | `0195 §5` · `0197 §4` |
| `0206-ontology-check.mjs` | 타로 T0 22행 검산(빈칸·7/5/5/5·12/10·키 176·옛 팩 id 1:1) | `0207 §1` |
| `0206-ontology-mutation.mjs` | T0 잠금 뮤테이션 6 + **기준선 대조** | `0207 §1` |
| `0206-spread-measure.mjs` | 231 쌍 × 순서 2 미판정 0 · 원소 신호 구조값 · 정역 비율 | `0207 §2` |
| `0206-spread-mutation.mjs` | T1·T2·T3 잠금 뮤테이션 7 + 기준선 | `0207 §2` |
| `0206-trace-tarot.mjs` | 300명 × 500일 `agree` 분포 · `weight` 비 · `today` 바이트 동일 | `0207 §3` |
| `0206-trace-dump.mjs` | 옛 엔진 대조용 트레이스 덤프(워크트리와 sha256 비교) | `0207 §3` |
| `0206-judge-mutation.mjs` | T6 합류 잠금 뮤테이션 5(원본 고쳤다 되돌리고 sha 확인) | `0207 §3` |
| `0208-worktree-residue.mjs` | 워크트리 잔여 — 등록 · 메타 · 디스크 셋을 따로 세어 고아를 낸다 | `0209 §0` |
| `0208-canon-assemble.mjs` | 라이브 창 둘 → 정본 후보(엔티티 되돌리기 · 말미 개행 후보 둘 중 바이트가 맞는 쪽) | `0209 §1` |
| `0208-canon-seam.mjs` | **이음매** — 경계를 가로지르는 겹침창과 조립본을 줄 단위로 대조 | `0209 §1` |
| `0208-ds-bundle-measure.mjs` | 번들 — 카드·슬롯 43/43·컴포넌트 8/8·생성 2회 바이트 동일 | `0209 §2` |
| `0208-ssot-mismatch.mjs` | 「컴프가 정본」 문장 세기(뜻은 판정하지 않는다 · ⛔편집 0) | `0209 §5` |

⚠️★**표에 빠진 자가 있다** — `0198`·`0200`·`0202`·`0204` 회차의 자 **10개**(`0198-cell-map` ·
`0198-chemline-map` · `0198-room-size` · `0198-golden-set` · `0200-pairline-shift` ·
`0200-room-from-stored` · `0200-cell-map` · `0202-paid-gates` · `0204-pairline-surface` ·
`0204-paid-keys`)는 **파일은 있는데 이 표에 행이 없다**. 이 표는 「자가 어디 있나」의 색인인데
**한 방향으로만** 적혀 있어서 그동안 안 보였다(같은 형태의 사고: `comp-coverage-matrix`).
지금 채우지 않는 이유는 **설명을 지어내지 않기 위해서**다 — 각 자의 헤더를 읽고 옮겨 적는 회차가 필요하다.

⚠️**옛 보고의 경로 인용은 옮기기 전 것이다** — `0193`~`0197` 은 `tools/<이름>.mjs` 또는
`_workspace/<회차>/<이름>.mjs` 로 적었다. 위 표가 그 매핑이다. **옛 보고 파일은 고치지 않는다**(읽힌 문서는 불변).

## 쓰는 법

전부 **저장소 뿌리에서** 돌린다(픽스처 경로가 상대다). 산출물은 `--out=<디렉터리>`(기본 `_workspace/<회차>`).

```
node tools/measure/0194-favor-per-config.mjs
node tools/measure/0196-trace-favor-dist.mjs --out=_workspace/0198
```

⚠️`0194-band-snapshot.mjs` 는 **`pre`/`post` 를 인자로 받는 전후 대조기**다 —
`pre` 는 **문턱을 바꾸기 전 트리**에서 돌려야 나온다(지금 트리에서 `pre` 를 돌리면 `post` 와 같은 값이 나온다).
`git worktree add <경로> golden-pre-0194` 로 옛 트리를 띄워서 돌린다.

## ★워크트리 절차 — **끝에 「잔여 0」을 확인한다** (`0208` 조건 0)

```
git worktree add --detach C:/tmp/lumi-<슬러그> <태그>     # 띄운다
… 자를 돌린다 …
git worktree remove --force C:/tmp/lumi-<슬러그>          # 지운다
rm -rf C:/tmp/lumi-<슬러그> .git/worktrees/lumi-<슬러그>  # ★남으면 직접 지운다(아래)
node tools/measure/0208-worktree-residue.mjs              # ★끝에 「고아 0 · 목록 일치 YES」
```

⚠️★**`git worktree prune` 은 이 기계에서 메타를 못 지운다** — `failed to delete
'.git/worktrees/<이름>': Permission denied` 가 **비어 있는 디렉터리에서도** 난다(실측 `0208`:
빈 디렉터리로 만들어 놓고 다시 돌려도 같은 오류). 같은 경로에 **`rm -rf` 는 성공한다** ⇒
막고 있는 것은 파일 시스템 권한이 아니라 **git 의 삭제 경로**다. 그래서 절차가 `rm -rf` 를 쓴다.

⚠️`worktree remove` 가 「Permission denied」로 반쯤 성공하는 일이 있다 — **등록은 지워지고
폴더·메타가 남는다.** 그래서 `git worktree list` 만 보면 **깨끗해 보인다**(`0207` 이 그렇게 보고했다).
위 자는 **등록 · 메타 · 디스크 셋을 따로** 세어 차집합을 낸다 — 하나만 보면 딴 쪽이 안 보인다.
실측(`0208` 정리 전): 등록 1 · 메타 12(고아 **11**) · 디스크 11(고아 **10**).
