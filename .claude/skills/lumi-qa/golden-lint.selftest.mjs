#!/usr/bin/env node
/**
 * Golden Lint 자기검증 — 합성 픽스처로 L1~L7 이 실제로 발화하는지 증명한다.
 * (기존 ko 팩은 L1/L6 위반이 0이라 "검출력 0"과 "위반 0"이 구분되지 않는다.
 *  이 스크립트가 그 구분을 만든다. content/ 를 건드리지 않는 임시 디렉터리만 사용.)
 *
 * Usage: node .claude/skills/lumi-qa/golden-lint.selftest.mjs
 */
import { mkdtempSync, writeFileSync, rmSync, mkdirSync } from "node:fs";
import { tmpdir } from "node:os";
import { join } from "node:path";
import { runGoldenLint, l8Scan, v2ReportLines, l1HardIds } from "./golden-lint.mjs";

const dir = mkdtempSync(join(tmpdir(), "golden-selftest-"));
const put = (f, o) => writeFileSync(join(dir, f), JSON.stringify(o, null, 2), "utf8");

// L1: hard 6종 + 반복형 2종
put("blacklist.json", {
  pool: [
    "당신의 운명이 정해져 있습니다. 그대로 흘러갑니다.",
    "이 흐름은 반드시 이렇게 됩니다. 다른 길은 없습니다.",
    "성공 가능성은 100% 입니다. 걱정하지 마세요.",
    "당신의 성격은 맺고 끊음이 확실합니다. 그런 사람입니다.",
    "오늘은 좋은 날입니다. 즐겁게 보내세요.",
    "당신은 원래 조용한 사람이었어요. 늘 그랬습니다.",
    "충동구매를 조심하세요. 지출을 조심하세요. 말실수를 조심하세요. 약속을 조심하세요.",
    "금 기운이 강합니다. 화 기운이 강합니다. 목 기운이 강합니다.",
  ],
});
// L2: 시작어 "오늘은" 편중 (6/6 = 100%)
put("startword.json", {
  pool: [
    "오늘은 마음이 조금 앞서 나가는 하루예요.",
    "오늘은 말보다 행동이 먼저 나가는 결이에요.",
    "오늘은 작은 결정이 오래 남는 날이에요.",
    "오늘은 사람 사이 온도가 달라지는 구간이에요.",
    "오늘은 정리보다 시작이 잘 붙는 흐름이에요.",
    "오늘은 짧은 연락 하나가 길게 이어져요.",
  ],
});
// L3: 라이브러리 표현 복붙 + 근사 변형(어미만 다름)
put("phrase.json", {
  pool: [
    "말이 마음에 고이는 하루예요. 두 사람의 결이 살아났어요.",
    "짧은 침묵이 편안한 자리예요. 대화의 결이 살아났어요.",
    "웃음 코드가 맞물리는 판이에요. 분위기의 결이 살아나요.",
    "먼저 꺼낸 한 마디가 길어져요. 이야기의 결이 살아났네요.",
    "가벼운 농담이 오래 남아요. 자리의 온도가 달라졌어요.",
    "약속 하나가 저절로 풀려요. 하루의 축이 이동했어요.",
  ],
});
// L4/L5: 표본 12 · surprise/rhythm 표기 채택(=접기 대상 아님) · 대역 이탈
put("share.json", {
  pool: Array.from({ length: 12 }, (_, i) => ({
    id: `s-${i}`,
    text: i < 6
      ? `의외지만 오늘의 하이라이트는 저녁이 아니라 아침일 수 있어요 (${i}).`
      : `생각보다 이미 바뀌어 있던 걸 알아차리는 하루예요 (${i}).`,
    tags: ["timing"],
    reason: "date",
    surprise: i < 6 ? "lexical" : "scene",
    rhythm: i < 6 ? "twist" : "discovery",
  })),
});
// L6: 태그 3개 · 목록 외 태그 · 목록 외 reason/surprise/rhythm
put("schema.json", {
  pool: [
    { id: "x-1", text: "마음이 몸보다 반 박자 빠른 날이에요. 한 템포만 늦춰 보세요.", tags: ["tempo", "timing", "energy"] },
    { id: "x-2", text: "결론을 말하기 직전이 가장 오래 망설여질 수 있어요. 첫 문장만 바꿔 보세요.", tags: ["vibes"] },
    { id: "x-3", text: "짧은 인사 하나가 길게 남는 자리예요. 마지막 인사만 천천히 해 보세요.", reason: "astrology", surprise: "twisty", rhythm: "poem" },
  ],
});

// ═══ L7 픽스처 (제목 층 비유 어휘 · brand-bible §4) ═══════════════════════
// (a) content 제목 슬롯 화이트리스트 — 슬롯 밖(detail·lines·본문 풀)은 절대 판정하면 안 된다.
put("scenario.json", {
  bored: {
    place: [
      { chip: "물결 벤치", detail: "이 detail 은 본문층이라 '결이 살아나는 흐름'을 써도 잡히면 안 된다." },
      { chip: "동네 서점", detail: "평범한 설명." },
    ],
  },
  friend: {
    trait: [
      // 첫 문장만 제목 슬롯(splitTitleBody) → 첫 문장의 "결이"는 잡히고,
      "결이 닮은 사이예요. 오늘은 서로의 속도가 잘 맞습니다.",
      // 두 번째 문장의 "해상도"는 본문이라 잡히면 안 된다(슬롯 경계 증명).
      "말수는 적어도 잘 통해요. 정보 해상도가 높은 사이예요.",
    ],
  },
});
put("numerology.json", {
  personalDay: {
    1: { label: "시작하는 날", lines: ["여기 lines 는 본문층 — '결이 살아나는 흐름'."] },
    7: { label: "사색의 날", lines: ["본문."] },
  },
});
// (b) i18n 픽스처 — 제목층(잡혀야 함) / 제목층 음성(형태소 오탐 후보) / 캡션층(면제)
const i18nPath = join(dir, "fixture-i18n.json");
writeFileSync(i18nPath, JSON.stringify({
  // ── 양성: 이번 감사에서 교정된 "옛 값" 들 ──────────────────────────────
  signal: {
    ladder: { title: "정보 해상도", badge: "해상도 {n}/4", l3: "월·일 → 다섯 신호" },
    dateChemi: { title: "케미 5축" },
    bars: { title: "다섯 신호 한눈에" },
    dateTemp: { title: "오늘의 온도" },          // ★ 음성: 키 화이트리스트(컴프 3c 승인)
  },
  report: {
    // section.hint = 'hint' 토큰 **단독**으로 면제되는 유일 케이스.
    // (base `report.section.` 이 L7_TITLE_PATH 에 걸려 title 로 분류되므로,
    //  CAPTION_SEG 에서 'hint' 를 빼면 곧바로 위반으로 뒤집힌다 → 뮤테이션 검출력 확보)
    section: { strengths: "잘 맞는 결", frictions: "주의할 결", forecastWeek: "이번 주 흐름", hint: "잘 맞는 결을 보여줘요" },
    breakdown: { up: "끌어올리는 결" },
    chart: { breakdownAria: "다섯 갈래로 본 근거", elementTitle: "두 사람의 오행 흐름" },
    payCta: "결제하고 전체 보기",
  },
  // timelineTitle 은 **비유어를 실제로 담은 채** 구체 수식어("시간대별")로 통과해야 한다.
  // (값을 이미 교정된 "시간대별 컨디션" 으로 두면 어떤 사전 항목과도 매치되지 않아
  //  pass 규칙을 전혀 검증하지 못하는 공허 단언이 된다 — qa-verifier F5 지적)
  today: { reveal: "오늘의 흐름 보기", timelineTitle: "시간대별 흐름", resultCta: "오늘 결과 공유하기" },
  relaxes: { title: "다섯 갈래로 본 케미" },
  curious: { tempTitle: "오늘 온도" },
  summon: { cta: "케미 소환하기", waitCta: "아직 안 온 친구 소환하기" },
  numer: { suri: { title: "성명 수리", hint: "이름 획수를 원·형·이·정 4격으로 풀어 81수리로 봐요" } },
  home: { dayTitle: "숲의 날", moodLabel: "나무의 기운", decideChip: "결정·판단", celebrateTitle: "생일 축하해요" },
  badge: { rel: { same: "동기의 날" }, element: { same: "같은 기운" } },
  party: {
    board: { eventBadge: "드문 판", progressLabel: "2막", highlightLabel: "가장 웃었던 장" },
    festivalLabel: "축제 같은 하루",
  },
  ritual: { deckTitle: "내일 아침 6시에 새 덱이 열려요" },
  // ── 음성: 제목층인데 형태소 오탐 후보만 들어있음 ────────────────────────
  signalLead: {},
  lead: { work: "오늘은 이렇게 결정한다", bond: "오늘은 이렇게 연결한다" },
  people: { addFirstCta: "첫 사람 저장하기" },
  couple: { dateFirstTitle: "첫 문장 추천" },
  saju: { hourLabel: "축시 (01–03시)", buildTitle: "건축 같은 하루" },
  entry: { today: { title: "오늘의 나" } },
  personDetail: { sparkTitle: "지난 7일 케미" },
  // ── 캡션층 면제: 비유가 있어도 잡히면 안 된다 ───────────────────────────
  caption: {
    hint: "해상도가 올라가면 결이 더 선명해져요",
    sparkCaption: "요즘 둘의 결이 차오르는 흐름이에요",
    note: "다섯 갈래로 본 근거예요",
  },
  personDetailState: { needBirthForSignal: "생년월일을 더하면 오늘 신호를 볼 수 있어요" },
}, null, 2), "utf8");

// ── `_v2` 판단 칸 팩(0315 §12-1) — 셀 규칙만 · 풀 규칙 미적용 ─────────────────
//   v2cell.3 = 「잊지 마세요」(L1 forbid 양성) · v2cell.6 = 「맞았나요?」(L8 양성)
//   v2cell.7 = 「골라야 해요」(L1 ought 축약 활용 양성 · `0319 §6 1` — 옛 자는 원리적으로 못 봤다)
//   v2cell.1~7 은 전부 「오늘」로 시작 — 풀 규칙(L2 시작어)을 걸었다면 100% 로 울 자리(음성 대조).
const V2_FIX = {
  "v2cell.1": "오늘은 말이 먼저 나가요.",
  "v2cell.2": "오늘은 손이 먼저 가요.",
  "v2cell.3": "오늘은 나를 챙기는 것도 잊지 마세요.",
  "v2cell.4": "오늘은 느리게 가도 돼요.",
  "v2cell.5": "오늘은 한 가지만 골라 봐요.",
  "v2cell.6": "오늘 이 말, 맞았나요?",
  "v2cell.7": "오늘은 둘 중 하나를 골라야 해요.",
};

// ── L1 ought 축약 활용(`0319 §6 1`) — 뮤테이션 대조 ──────────────────────────
//   OUGHT_OLD 는 **옛 자의 글자 그대로**(2026-08-11 판)다 — 새 자를 베낀 것이 아니라 대조군이다:
//   양성 표본마다 「옛 자는 안 울고 새 자(`l1HardIds`)는 운다」를 같이 단언해 표본이 공허하지 않음을 보인다.
const OUGHT_OLD = new RegExp("([가-힣]+(어야|아야|여야|해야|셔야)\\s*(한다|합니다|해요|하는|하고|하며|해)|해야만)");
const OUGHT_CONTRACTED = [   // 「아/어」가 앞 음절에 녹은 꼴 — 옛 자 0 · 새 자 전부
  "둘 중 하나를 골라야 해요.", "그 힘이 어디서 오는지는 봐야 해요.", "지금 가야 해요.", "마음을 써야 해요.",
  "먼저 와야 해요.", "답을 줘야 해요.", "준비가 돼야 해요.", "조금 더 기다려야 합니다.",
  "한 번 더 살펴야 하는 날", "골라야만 해요.",
];
const OUGHT_KEPT = [         // 옛 자가 잡던 꼴 — 새 자도 그대로 잡아야 한다(소실 0)
  "오늘은 쉬어야 합니다.", "서로 존중해야 합니다.", "해야만 한다.", "조심하셔야 해요.",
];
const OUGHT_NEG = [          // 당위 아님 — 새 자가 서면 오탐
  "둘 중 하나를 고를 때예요.", "한 번 살펴봐요.", "천천히 해도 돼요.", "내가 고르면 돼요.",
  "그건 아니야.", "이 분야예요.", "고르면 나머지는 놓게 돼요.", "야해요.",
];
// ── L1 ought 보조용언 `할`·`돼요`·`된다`(`0323 §6-B ①` · `0326 §5-B`) — 뮤테이션 대조 ──────────
//   OUGHT_PREV 는 **바로 앞 판(2026-09-29 `0319`) 자의 글자 그대로** — 양성 표본마다 「앞 판은 안 울고 새 자는 운다」.
const OUGHT_PREV = new RegExp("([가-힣]+야만?\\s*(한다|합니다|해요|하는|하고|하며|해)|해야만)");
const OUGHT_AUX = [          // 앞 판이 「안 보는 꼴」이라 적었던 것 — 앞 판 0 · 새 자 전부
  "꼭 챙겨야 할 것", "지금 가야 돼요.", "오늘 안에 끝내야 된다.", "먼저 말해야 됩니다.",
  "기다려야 되는 날", "그냥 넘겨야 돼.",
];
const OUGHT_VOCATIVE = [     // ⚠️이론상 오탐(호격 이름+야) — 팩 전수 0 이라 좁히지 않았다 · **안다고** 단언한다(좁히면 빨개진다)
  "민수야 해 봐.", "민수야 할 말 있어.",
];
const OUGHT_BLIND = [        // ⚠️알고 안 보는 꼴(다짐형 `~야지`·`~야겠어요`) — 새 자도 0 · 이 줄이 바뀌면 머리 주석도 바꿔라
  "이제 가야지.", "오늘은 쉬어야겠어요.",
];
const hasOught = (s) => l1HardIds(s).includes("ought");
mkdirSync(join(dir, "_v2"));
writeFileSync(join(dir, "_v2", "v2fix.json"), JSON.stringify(V2_FIX, null, 2), "utf8");
// 대조군: 같은 일곱을 **풀**(배열)로 두면 L2 가 운다 — 위 음성 단언이 공허하지 않다는 증거.
put("v2aspool.json", { pool: Object.values(V2_FIX) });

const res = runGoldenLint({ dir, locale: "fixture", i18n: i18nPath });
const v2Rows = Object.values(res.findings).flat().filter((f) => f.where.includes("/_v2/"));
// 값이 문자열이 아닌 `_v2` 칸 → **던져야** 한다(모르면 터진다).
const badDir = mkdtempSync(join(tmpdir(), "golden-selftest-v2bad-"));
mkdirSync(join(badDir, "_v2"));
writeFileSync(join(badDir, "_v2", "nested.json"), JSON.stringify({ "a.b": { c: "오늘은 쉬어요." } }, null, 2), "utf8");
let v2Throws = false;
try { runGoldenLint({ dir: badDir, locale: "fixture", i18n: false }); } catch (e) { v2Throws = /문자열이 아니다/.test(e.message); }
rmSync(badDir, { recursive: true, force: true });
const ids = (k) => res.findings[k].map((f) => `${f.sev} ${f.where} ${f.why || f.text}`);
const L7 = res.findings.L7;
const hit = (keyFrag, id) => L7.some((f) => f.where.includes(keyFrag) && (!id || f.id === id));
const noHit = (keyFrag) => !L7.some((f) => f.where.includes(keyFrag));

const expect = [
  ["L1 hard 6종", res.findings.L1.filter((f) => f.sev === "FAIL").length >= 6],
  ["L1 조심하세요 ×4 반복", res.findings.L1.some((f) => f.id === "fear")],
  ["L1 기운이 강합니다 반복", res.findings.L1.some((f) => f.id === "engine")],
  ["L2 시작어 100%", res.findings.L2.some((f) => /startword/.test(f.where) && /100%/.test(f.why))],
  ["L3 라이브러리 표현 초과", res.findings.L3.some((f) => /phrase/.test(f.where) && /라이브러리/.test(f.why))],
  ["L3 근사 일치(어미 변형) 검출", res.findings.L3.some((f) => /phrase/.test(f.where) && /근사군/.test(f.why))],
  ["L4 Surprise 대역 이탈(채택 풀)", res.findings.L4.some((f) => /share/.test(f.where) && !f.unadopted)],
  ["L5 발견형 대역 이탈(채택 풀)", res.findings.L5.some((f) => /share/.test(f.where) && !f.unadopted)],
  ["L6 tags 3개", res.findings.L6.some((f) => /x-1/.test(f.where) && /3개/.test(f.why))],
  ["L6 목록 외 tag", res.findings.L6.some((f) => /x-2/.test(f.where) && /15종 목록 외/.test(f.why))],
  ["L6 목록 외 reason", res.findings.L6.some((f) => /x-3/.test(f.where) && /reason/.test(f.why))],
  ["L6 목록 외 surprise/rhythm", res.findings.L6.filter((f) => /x-3/.test(f.where)).length >= 3],

  // ── L7 양성(교정 전 옛 값이 잡혀야 함) ─────────────────────────────────
  ["L7+ 해상도 (signal.ladder.title)", hit("signal.ladder.title", "resolution")],
  ["L7+ 해상도 배지 (signal.ladder.badge)", hit("signal.ladder.badge", "resolution")],
  ["L7+ 케미 5축 (signal.dateChemi.title)", hit("signal.dateChemi.title", "axis")],
  ["L7+ 잘 맞는 결 (report.section.strengths)", hit("report.section.strengths", "gyeol")],
  ["L7+ 주의할 결 (report.section.frictions)", hit("report.section.frictions", "gyeol")],
  ["L7+ 끌어올리는 결 (report.breakdown.up)", hit("report.breakdown.up", "gyeol")],
  ["L7+ 오늘의 흐름 보기 (today.reveal)", hit("today.reveal", "flow")],
  ["L7+ 다섯 신호 (signal.ladder.l3)", hit("signal.ladder.l3", "signal-word")],
  ["L7+ 다섯 갈래 (relaxes.title)", hit("relaxes.title", "branch")],
  ["L7+ 오늘 온도 (curious.tempTitle)", hit("curious.tempTitle", "temperature")],
  ["L7+ 케미 소환 (summon.cta)", hit("summon.cta", "summon")],
  ["L7+ 성명 수리 (numer.suri.title)", hit("numer.suri.title", "numerology-term")],
  ["L7+ 숲의 날 (home.dayTitle)", hit("home.dayTitle", "worldview")],
  ["L7+ 나무의 기운 (home.moodLabel)", hit("home.moodLabel", "worldview")],
  ["L7+ 동기의 날 (badge.rel.same)", hit("badge.rel.same", "ohaeng-chip")],
  ["L7+ 컴프 '드문 판' (party.board.eventBadge)", hit("party.board.eventBadge", "comp-pan")],
  ["L7+ 컴프 '2막' (party.board.progressLabel)", hit("party.board.progressLabel", "comp-mak")],
  ["L7+ 컴프 '덱' (ritual.deckTitle)", hit("ritual.deckTitle", "comp-deck")],
  ["L7+ 컴프 '웃었던 장' (party.board.highlightLabel)", hit("party.board.highlightLabel", "comp-jang")],
  // ── L7 음성(형태소 오탐 후보 · 교정 후 값 · 통과 규칙) ──────────────────
  ["L7− 결정한다 (lead.work)", noHit("lead.work")],
  ["L7− 연결한다 (lead.bond)", noHit("lead.bond")],
  ["L7− 오늘 결과 공유하기 (today.resultCta)", noHit("today.resultCta")],
  ["L7− 결제하고 (report.payCta)", noHit("report.payCta")],
  ["L7− 결정·판단 (home.decideChip)", noHit("home.decideChip")],
  ["L7− 저장하기 '장' (people.addFirstCta)", noHit("people.addFirstCta")],
  ["L7− 첫 문장 '장' (couple.dateFirstTitle)", noHit("couple.dateFirstTitle")],
  ["L7− 축하 (home.celebrateTitle)", noHit("home.celebrateTitle")],
  ["L7− 축제 (party.festivalLabel)", noHit("party.festivalLabel")],
  ["L7− 축시 (saju.hourLabel)", noHit("saju.hourLabel")],
  ["L7− 건축 (saju.buildTitle)", noHit("saju.buildTitle")],
  ["L7− 교정 후 '오늘의 나' (entry.today.title)", noHit("entry.today.title")],
  ["L7− 구체 수식어 통과 (today.timelineTitle)", noHit("today.timelineTitle")],
  ["L7− 이번 주 흐름 통과 (report.section.forecastWeek)", noHit("forecastWeek")],
  ["L7− 오행 흐름 통과 (report.chart.elementTitle)", noHit("elementTitle")],
  ["L7− 지난 7일 케미 (personDetail.sparkTitle)", noHit("personDetail.sparkTitle")],
  ["L7− 친구 소환 통과 (summon.waitCta)", noHit("summon.waitCta")],
  ["L7− 오행 기운 면제 (badge.element.same)", noHit("badge.element.same")],
  ["L7− 컴프 승인 키 화이트리스트 (signal.dateTemp.title)", noHit("signal.dateTemp.title")],
  // ── L7 캡션층 전면 면제 ────────────────────────────────────────────────
  ["L7~ 캡션 hint 면제", noHit("caption.hint")],
  ["L7~ hint 토큰 단독 면제 (report.section.hint — 경로는 제목층)", noHit("report.section.hint")],
  ["L7~ 캡션 *Caption 면제", noHit("sparkCaption")],
  ["L7~ 캡션 note 면제", noHit("caption.note")],
  ["L7~ aria 면제", noHit("breakdownAria")],
  ["L7~ 상태 안내문(needXxx) 면제", noHit("needBirthForSignal")],
  ["L7~ numer.suri.hint 면제", noHit("numer.suri.hint")],
  // ── L7 content 슬롯 (화이트리스트 한정) ────────────────────────────────
  ["L7c place[].chip 양성 '물결'", hit("bored.place[0].chip", "worldview")],
  ["L7c place[].chip 음성(평범)", noHit("bored.place[1].chip")],
  ["L7c friend.trait 첫 문장 양성 '결이'", hit("friend.trait[0]#1", "gyeol")],
  ["L7c friend.trait 본문(2번째 문장) 미판정", noHit("friend.trait[1]")],
  ["L7c personalDay.label 양성 '사색의 날'", hit("personalDay.7.label", "abstract-day")],
  ["L7c personalDay.label 음성 '시작하는 날'", noHit("personalDay.1.label")],
  ["L7c 슬롯 밖(detail/lines) 미판정", !L7.some((f) => /detail|lines/.test(f.where))],
  ["L7 전량 WARN-class (FAIL 승격 없음)", L7.every((f) => f.sev === "WARN")],
  // ── L8 공명 프레임 (ritual D-5) — 허용 축(기억·공명) vs 금지 축(사실·적중) ─
  //    ★함정: "있었나요?"는 3초 테스트를 통과하지만 발생 확인 = 적중 확인이라 위반.
  //    L7(직관성)만 있으면 오히려 이 함정으로 유도되므로 두 린트가 서로를 견제한다.
  ["L8+ 발생 확인형 '순간 있었나요' (★함정)", l8Scan("오늘 이런 순간 있었나요?").some((v) => v.id === "occurrence-question")],
  ["L8+ 발생 확인형 '그런 일 있었어요'", l8Scan("그런 일 있었어요?").length > 0],
  ["L8+ 적중 질문 '맞았나요'", l8Scan("오늘 이 문장, 맞았나요?").some((v) => v.id === "hit-question")],
  ["L8+ 적중률 % '73% 맞았습니다'", l8Scan("타로는 73% 맞았습니다").some((v) => v.id === "hit-rate")],
  ["L8+ 적중률 % '적중률 68%'", l8Scan("적중률 68%").length > 0],
  ["L8− 허용 축 '생각났나요' (D-5 개정 문구)", l8Scan("오늘, 이 말이 생각났나요?").length === 0],
  ["L8− 허용 축 '생각났어요·조금·오늘은 아니에요'", l8Scan("생각났어요 / 조금 / 오늘은 아니에요").length === 0],
  ["L8− 빈도 어휘 '자주 공명한 엔진'", l8Scan("자주 공명한 엔진").length === 0],
  ["L8− 서수 어휘 '가장 오래 남은 문장'", l8Scan("가장 오래 남은 문장").length === 0],
  ["L8 전량 WARN-class", res.findings.L8.every((f) => f.sev === "WARN")],
  // ── `_v2` 판단 칸(0315 §12-1) — 셀 규칙은 울고 · 풀 규칙은 안 걸리고 · 위치는 키 + 실제 줄 ──
  // 기대 줄은 **픽스처 글자에서 구한다**(⛔줄 번호를 박지 않는다 — 위치 지목은 내용으로).
  ["_v2 L1 forbid 양성 (키 이름 + 실제 줄)", v2Rows.some((f) => f.sev === "FAIL" && f.id === "forbid"
    && f.where === `fixture/_v2/v2fix.json:${JSON.stringify(V2_FIX, null, 2).split("\n").findIndex((l) => l.includes('"v2cell.3"')) + 1} v2cell.3`)],
  ["_v2 L8 양성 (셀마다)", v2Rows.some((f) => f.id === "hit-question" && f.where.endsWith("v2cell.6"))],
  ["_v2 대조군: 같은 일곱을 풀로 두면 L2 가 운다", res.findings.L2.some((f) => f.where.includes("v2aspool.json"))],
  ["_v2 풀 규칙 L2~L5 미적용 (「오늘」 7/7 인데 0)", !["L2", "L3", "L4", "L5"].some((k) => res.findings[k].some((f) => f.where.includes("_v2")))],
  ["_v2 셀 절대수 7 / 7 · 파일 1", res.v2.cells === 7 && res.v2.keys === 7 && res.v2.files === 1],
  // ── L1 ought 축약 활용 (`0319 §6 1`) ─────────────────────────────────────
  ["_v2 L1 ought 축약 양성 「골라야 해요」 (v2cell.7)", v2Rows.some((f) => f.sev === "FAIL" && f.id === "ought" && f.where.endsWith("v2cell.7") && f.text === "골라야 해요")],
  ["_v2 커버리지 줄 ought 1/7 · forbid 1/7 (절대수)", v2ReportLines(res.v2).some((l) => l.includes("ought 1/7") && l.includes("forbid 1/7"))],
  [`ought 축약 대조군: 옛 자 0/${OUGHT_CONTRACTED.length}`, OUGHT_CONTRACTED.every((s) => !OUGHT_OLD.test(s))],
  [`ought 축약 새 자 ${OUGHT_CONTRACTED.length}/${OUGHT_CONTRACTED.length}`, OUGHT_CONTRACTED.every(hasOught)],
  [`ought 옛 꼴 소실 0 (${OUGHT_KEPT.length}/${OUGHT_KEPT.length} · 옛 자도 ${OUGHT_KEPT.length})`, OUGHT_KEPT.every(hasOught) && OUGHT_KEPT.every((s) => OUGHT_OLD.test(s))],
  [`ought 음성 오탐 0/${OUGHT_NEG.length}`, OUGHT_NEG.every((s) => !hasOught(s))],
  [`ought 보조용언 대조군: 앞 판 0/${OUGHT_AUX.length}`, OUGHT_AUX.every((s) => !OUGHT_PREV.test(s))],
  [`ought 보조용언 새 자 ${OUGHT_AUX.length}/${OUGHT_AUX.length}`, OUGHT_AUX.every(hasOught)],
  [`ought 앞 판 적중 소실 0 (${OUGHT_KEPT.length + OUGHT_CONTRACTED.length} · 앞 판도 전부)`, [...OUGHT_KEPT, ...OUGHT_CONTRACTED].every((s) => OUGHT_PREV.test(s) && hasOught(s))],
  [`ought 호격 이론상 오탐 ${OUGHT_VOCATIVE.length} 은 운다 (알고 둔 오탐 · 주석과 일치)`, OUGHT_VOCATIVE.every(hasOught)],
  [`ought 알려진 맹점 ${OUGHT_BLIND.length} 은 여전히 0 (주석과 일치)`, OUGHT_BLIND.every((s) => !hasOught(s))],
  ["l1HardIds 문자열 아님 → 던진다", (() => { try { l1HardIds(null); return false; } catch { return true; } })()],
  ["_v2 출력에 풀 규칙 미적용 줄", v2ReportLines(res.v2).some((l) => l.includes("풀 규칙 L2~L5 미적용"))],
  ["_v2 출력에 L7 맹점 두 줄", v2ReportLines(res.v2).filter((l) => l.includes("L7 맹점")).length === 2],
  ["_v2 문자열 아닌 칸 → 던진다", v2Throws],
];

let bad = 0;
console.log("Golden Lint self-test (합성 픽스처)");
console.log("─".repeat(56));
for (const [name, ok] of expect) { if (!ok) bad++; console.log(`${ok ? "✓" : "✗"} ${name}`); }
console.log("─".repeat(56));
console.log(`L1=${res.findings.L1.length} L2=${res.findings.L2.length} L3=${res.findings.L3.length} L4=${res.findings.L4.length} L5=${res.findings.L5.length} L6=${res.findings.L6.length} L7=${res.findings.L7.length} L8=${res.findings.L8.length}`);
console.log(`L7 분류: 제목층 ${res.l7.title} · 캡션층 ${res.l7.caption} · 미판정 ${res.l7.other} · content 슬롯 ${res.l7.contentSlots}`);
if (bad) { console.log("\n-- 실패 상세 --"); for (const k of ["L1", "L2", "L3", "L4", "L5", "L6", "L7", "L8"]) ids(k).forEach((s) => console.log(`  ${k} ${s}`)); }
rmSync(dir, { recursive: true, force: true });
console.log(bad ? `${bad} 검출 실패` : "8종 전부 발화 확인 ✓");
process.exit(bad ? 1 : 0);
