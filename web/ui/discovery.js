/**
 * CW-C 발견 경험 — 횡단 표시 헬퍼 3종(계획 §2-3). **W0 = 뼈대 · 화면 배선은 W-B.**
 *
 * 컴프 11c(왜 이렇게 나왔나요) · 11d(내일 예고) · 11e(앵커 하이라이트)를 6표면
 * (오늘 1d · 회사 3b · 친목 3a · 소개팅 3c · 그사람 6f · 모임 3d)이 공유한다. 18곳 중복과
 * 고정 종결구("그래서 오늘만 읽히는 신호예요") 때문에 SSOT 가 필요하다.
 *
 * ── 규약 (전 함수 공통) ───────────────────────────────────────────────────
 * · **순수 표시**: 저장·네트워크·엔진 호출 0. DOM 생성/속성 부착만 한다.
 * · **불변 #2**: 자체 문자열 리터럴 0 — 라벨·본문은 전부 호출부가 `t()`/콘텐츠 팩 값으로
 *   주입한다(이 파일에 한글·영문 카피가 없어야 한다).
 * · **토큰만**: 클래스명만 부여하고 색/치수는 CSS(토큰)로. 인라인 style·hex 0.
 * · 11a~11e(turn-11)·C4 재계산 카드(turn-12 12a/12b) 전부 컴프 확정 시안으로 픽셀 대조 완료 →
 *   `data-comp-pending` 전량 제거(2026-07-21 정식화).
 *
 * ── 앵커 = A안(Kenny 확정) ────────────────────────────────────────────────
 * 전용 카드를 새로 만들어 문장을 두 번 노출하지 않는다. 결과 모듈이 히어로 문장에
 * `data-anchor` 속성 1줄만 달고, applyAnchor 가 **그 자리에서**(in-place) 종이 톤 강조 +
 * 캡션을 얹는다. 모듈 레이아웃 diff 0 · 문장 1회 노출(§I-8).
 *
 * @module web/ui/discovery
 */

/** 앵커가 이미 적용된 요소 표식(중복 적용 방지 · 재렌더 안전). */
const ANCHORED_FLAG = 'anchored';

/** C4 최근 흐름 점 표시 최대 개수(컴프 turn-12: 7일 = 과거 6 + 오늘 1). */
const RECENT_DOT_WINDOW = 7;

/** DOM 부재(노드 테스트 등)에서도 throw 하지 않도록. @returns {boolean} */
function hasDocument() {
  return typeof document !== 'undefined' && typeof document.createElement === 'function';
}

/**
 * 클래스/텍스트를 가진 엘리먼트 생성(로컬 헬퍼 · app.js el() 과 동일 규약).
 * @param {string} tag
 * @param {string} [className]
 * @param {string} [text]
 * @returns {HTMLElement}
 */
function elm(tag, className = '', text = '') {
  const node = document.createElement(tag);
  if (className) node.className = className;
  if (text) node.textContent = text;
  return node;
}

/**
 * C-3/C-5 선택 칩 그룹(컴프 11a 필형 · 11b 세로 리스트형).
 *
 * **선택형·미선택 허용**이 계약이다: 초기 selected 가 비면 아무 칩도 눌리지 않은 상태이고,
 * 눌린 칩을 다시 누르면 해제된다(→ 레거시 freeze 경로 복귀). 선택 상태는 `aria-pressed` 로
 * 노출한다(색 단독 의미전달 금지 · a11y).
 *
 * 이 컴포넌트는 **무엇을 고르면 결과가 어떻게 되는지 모른다** — 상황 토큰 매핑·시드 salt는
 * web/context.js·web/chapter.js 소관이고, 여기는 key 만 콜백으로 돌려준다.
 *
 * @param {object} opts
 * @param {string} [opts.title] 카드 제목(t())
 * @param {string} [opts.hint] 보조 문구(t())
 * @param {Array<{key:string,label:string}>} opts.chips 칩 목록(라벨은 호출부가 t() 로 주입)
 * @param {string} [opts.selected] 현재 선택 key(미선택 = '')
 * @param {'pill'|'list'} [opts.variant] 11a=pill(가로 필) · 11b=list(세로 리스트)
 * @param {(key:string|null)=>void} [opts.onSelect] 선택/해제 콜백(해제 시 null)
 * @param {string} [opts.groupLabel] 그룹 aria-label(없으면 title 사용)
 * @returns {HTMLElement|null}
 */
export function buildChipGroup({
  title = '',
  hint = '',
  chips = [],
  selected = '',
  variant = 'pill',
  onSelect,
  groupLabel = '',
} = {}) {
  if (!hasDocument()) return null;
  const list = (Array.isArray(chips) ? chips : []).filter((c) => c && c.key && c.label);
  if (!list.length) return null;

  const wrap = elm('div', `discovery-chips discovery-chips--${variant === 'list' ? 'list' : 'pill'} card stack--tight stack`);
  if (title) wrap.appendChild(elm('p', 'discovery-chips__title', title));
  if (hint) wrap.appendChild(elm('p', 'discovery-chips__hint t-caption t-faint', hint));

  const row = elm('div', 'discovery-chips__row');
  row.setAttribute('role', 'group');
  if (groupLabel || title) row.setAttribute('aria-label', groupLabel || title);

  let current = typeof selected === 'string' ? selected : '';
  const buttons = [];
  const paint = () => {
    buttons.forEach((b) => {
      const on = b.dataset.key === current;
      b.setAttribute('aria-pressed', on ? 'true' : 'false');
      b.classList.toggle('is-on', on);
    });
  };

  list.forEach((c) => {
    const b = elm('button', 'discovery-chip tap', c.label);
    b.type = 'button';
    b.dataset.key = c.key;
    b.addEventListener('click', () => {
      // 재선택 = 해제(미선택 허용 → freeze 경로 복귀).
      current = current === c.key ? '' : c.key;
      paint();
      if (typeof onSelect === 'function') onSelect(current || null);
    });
    buttons.push(b);
    row.appendChild(b);
  });
  paint();
  wrap.appendChild(row);
  return wrap;
}

/**
 * C-3 After Context — 결과 화면 안 소형 변형(컴프 11a 하단).
 *
 * "오늘은 [현재 칩] · 바꾸기". 바꾸기를 누르면 같은 칩 그룹이 그 자리에 펼쳐지고, 고르면
 * `onSelect` 로 재계산을 요청한다. **무언 교체 금지**(§G v1.5) — 전환 문구·재마운트는
 * 호출부(app.js)가 담당한다. 이 컴포넌트는 선택 이벤트만 돌려준다.
 *
 * @param {object} opts
 * @param {string} opts.prefixLabel 앞말(t('discovery.context.prefix'))
 * @param {string} opts.currentLabel 현재 상태 라벨(미선택이면 t('discovery.context.none'))
 * @param {string} opts.changeLabel 바꾸기 버튼(t('discovery.context.change'))
 * @param {Array<{key:string,label:string}>} opts.chips 칩 목록
 * @param {string} [opts.selected] 현재 선택 key
 * @param {(key:string|null)=>void} [opts.onSelect] 선택 시 재계산 요청
 * @returns {HTMLElement|null}
 */
export function buildContextSwitch({
  prefixLabel = '',
  currentLabel = '',
  changeLabel = '',
  chips = [],
  selected = '',
  onSelect,
} = {}) {
  if (!hasDocument()) return null;
  const wrap = elm('div', 'context-switch');

  const row = elm('div', 'context-switch__row');
  if (prefixLabel) row.appendChild(elm('span', 'context-switch__prefix t-caption t-muted', prefixLabel));
  row.appendChild(elm('span', 'context-switch__current', currentLabel));
  const btn = elm('button', 'context-switch__change tap', changeLabel);
  btn.type = 'button';
  btn.setAttribute('aria-expanded', 'false');
  row.appendChild(btn);
  wrap.appendChild(row);

  const picker = buildChipGroup({
    chips,
    selected,
    variant: 'pill',
    groupLabel: prefixLabel,
    onSelect: (key) => {
      if (typeof onSelect === 'function') onSelect(key);
    },
  });
  if (picker) {
    picker.hidden = true;
    picker.classList.add('context-switch__picker');
    wrap.appendChild(picker);
    btn.addEventListener('click', () => {
      picker.hidden = !picker.hidden;
      btn.setAttribute('aria-expanded', picker.hidden ? 'false' : 'true');
    });
  }
  return wrap;
}

/**
 * C-2 "왜 이렇게 나왔나요?" 접기(컴프 11c).
 *
 * 3줄 디스클로저 — 무엇을 봤나 / 어떻게 읽었나 / 왜 오늘만. 마지막 줄 끝에 고정 종결구를
 * 별도 노드로 붙인다(강조 · SSOT 는 i18n 키 1개, 호출부가 `closing` 으로 주입).
 *
 * **reason 소스 자동 일치**(계획 §2-3): 본문 3줄은 호출부가 content/{locale}/discovery.json
 * 의 `why.<source>` 풀(source = GUIDE §6 reason 10종)에서 뽑아 넘긴다. 이 컴포넌트는 무엇을 뽑을지 결정하지 않는다
 * (결정론은 호출부 salt 소관) — 대신 `source` 를 data 속성으로 남겨 근거 추적을 가능하게 한다.
 *
 * 밀도(Kenny 확정): 화면당 1개(히어로 문장) — 다만 fold 안의 근거성 카드(사주·수비학·별자리)는
 * 각자 접기를 허용한다. 이 함수는 개수를 강제하지 않는다(호출부 책임).
 *
 * @param {object} opts
 * @param {string} opts.summaryLabel 디스클로저 헤더 t('discovery.why.summary')
 * @param {Array<{label:string,text:string}>} opts.rows 3줄(라벨·본문) — 빈 텍스트 줄은 생략된다
 * @param {string} [opts.closing] 고정 종결구 t('discovery.why.closing')(마지막 줄 뒤 강조)
 * @param {string} [opts.source] reason 소스 키(GUIDE §6 10종) — data-source 로만 기록(비노출)
 * @param {boolean} [opts.open] 기본 펼침 여부(기본 false = 접힘)
 * @returns {HTMLElement|null} <details> 또는 null(DOM 부재·표시할 줄 0)
 */
export function buildWhyFold({ summaryLabel = '', rows = [], closing = '', source = '', open = false } = {}) {
  if (!hasDocument()) return null;
  const shown = (Array.isArray(rows) ? rows : []).filter((r) => r && r.text);
  if (!shown.length || !summaryLabel) return null;

  const wrap = elm('details', 'why-fold');
  if (source) wrap.dataset.source = source;
  if (open) wrap.open = true;

  const summary = elm('summary', 'why-fold__summary tap', summaryLabel);
  wrap.appendChild(summary);

  const body = elm('div', 'why-fold__body');
  shown.forEach((row, i) => {
    const item = elm('div', 'why-fold__row');
    if (row.label) item.appendChild(elm('span', 'why-fold__label t-caption t-muted', row.label));
    const text = elm('p', 'why-fold__text t-body', row.text);
    // 종결구는 마지막 줄 끝에 별도 노드로(강조 · 문장 자체는 콘텐츠 팩 소관).
    if (closing && i === shown.length - 1) {
      text.appendChild(elm('span', 'why-fold__closing', ` ${closing}`));
    }
    item.appendChild(text);
    body.appendChild(item);
  });
  wrap.appendChild(body);
  return wrap;
}

/**
 * C-6 내일 예고 1줄(컴프 11d) — 결과 화면 최하단의 "마침표" 블록.
 *
 * **스포일러 금지**(계획 §5-5): 넘어오는 텍스트는 방향 힌트(이어질 결 / 달라질 결)만 담는
 * `tomorrow.<element>` 풀 셀이어야 한다. 내일의 점수·등급·구체 사건을 넣지 않는다.
 * CTA 가 아니다 — 링크·버튼을 만들지 않는다(조용한 톤).
 *
 * 유료 리포트/아카이브는 이 블록의 대상이 아니다(Kenny 확정 · 계획 §2-2 R5):
 * 과거 구매분 재열람에 "내일"을 붙이면 의미가 붕괴한다.
 *
 * @param {object} opts
 * @param {string} opts.text 힌트 1줄(콘텐츠 팩 셀)
 * @returns {HTMLElement|null} 블록 또는 null(DOM 부재·빈 텍스트)
 */
export function buildTomorrowNote({ text = '' } = {}) {
  if (!hasDocument() || !text) return null;
  const wrap = elm('div', 'tomorrow-note');
  // 도트는 장식 — 의미는 인접 문구가 전달(색 단독 의미전달 금지 · a11y).
  const dot = elm('span', 'tomorrow-note__dot');
  dot.setAttribute('aria-hidden', 'true');
  wrap.append(dot, elm('p', 'tomorrow-note__text t-caption', text));
  return wrap;
}

/**
 * C-4 재계산 기억 1줄 — **그래프보다 문장 먼저**(지시서 v7 C-4).
 *
 * 과거 7일을 다시 계산해 얻은 추세를 한 문장으로만 말한다. 스파크라인·막대·숫자를 그리지
 * 않는다(People 상세의 7일 스파크라인은 그 화면 전속 — 여기서 되풀이하면 결과 화면이
 * 대시보드가 된다). 점수 차·기간 수치도 노출하지 않는다.
 *
 * **감시 톤 금지**가 카피 계약이다(지시서 v7 C-4): 사용자를 지켜보다 보고하는 관찰자 어휘
 * ("최근에는"·"며칠째"·"패턴을 보니")를 쓰지 않고, 지난주와 오늘을 나란히 두는 비교 화법으로
 * 쓴다. 기계 강제는 콘텐츠 스캔 테스트(web/recentMemory.test.js)가 한다.
 *
 * `trend` 는 화면에 보이지 않는다 — data 속성으로만 남겨 근거 추적/테스트에 쓴다
 * (색·아이콘으로 등급을 암시하지 않는다 · 색 단독 의미전달 금지).
 *
 * 컴프 turn-12(12a/12b): 뮤트 배경 보조 카드(`--color-surface-sunken`) + 13.5px 관찰 1줄.
 *   `samples`≥1 이면 12a(아주 작은 점 표시 — 오늘만 진하게·나머지 톤다운·기간 라벨 없음),
 *   0/미지정이면 12b(도트 1개 미니). 점은 **표시 전용**(W-C recentMemory 가 계산한 표본 수만 사용,
 *   값·점수·기간 미노출 — 감시 톤 금지·데이터 리포트 아님).
 *
 * @param {object} opts
 * @param {string} opts.text 문장 1줄(content/{locale}/discovery.json `recent.<trend>` 셀)
 * @param {string} [opts.trend] 'rising'|'steady'|'falling' — data-trend 로만 기록(비노출)
 * @param {number} [opts.samples] 과거 표본 수(W-C recentTrend().samples) — 점 개수 결정(표시 전용)
 * @returns {HTMLElement|null} 블록 또는 null(DOM 부재·빈 텍스트)
 */
export function buildRecentNote({ text = '', trend = '', samples = 0 } = {}) {
  if (!hasDocument() || !text) return null;
  const wrap = elm('div', 'recent-note');
  if (trend) wrap.dataset.trend = trend;
  const card = elm('div', 'recent-note__card');
  card.appendChild(elm('p', 'recent-note__text t-caption', text));
  // 점 표시(12a) — 표본이 있으면 (과거+오늘) 점, 최대 창(7). 오늘만 진하게(위치로 구분·색 단독 의미전달 아님).
  const dotCount = Math.min(RECENT_DOT_WINDOW, Math.max(0, Math.floor(samples)) + 1);
  if (dotCount >= 2) {
    const dots = elm('div', 'recent-note__dots');
    // 점은 장식 — 스크린리더 비노출(값/기간 정보 없음).
    dots.setAttribute('aria-hidden', 'true');
    for (let i = 0; i < dotCount; i += 1) {
      const isToday = i === dotCount - 1;
      dots.appendChild(elm('span', `recent-note__dot${isToday ? ' recent-note__dot--today' : ''}`));
    }
    card.appendChild(dots);
  }
  wrap.appendChild(card);
  return wrap;
}

/**
 * C-6 앵커 하이라이트(컴프 11e · A안 in-place).
 *
 * `root` 안에서 첫 `[data-anchor]` 요소를 찾아 **그 자리에** 종이 톤 강조 클래스를 얹고,
 * 바로 위에 캡션("오늘 이 문장을 기억해 두세요")을 삽입한다. 문장을 복제하지 않는다.
 *
 * graceful: 대상 없음·DOM 부재·querySelector 미지원(스텁)이면 아무것도 하지 않고 null.
 * 멱등: 이미 적용된 요소(data-anchored)는 재적용하지 않는다(재렌더·리마운트 안전).
 * 형광펜/경고 색이 아니다 — 색은 CSS 토큰(W-B B-3 신규 종이 톤 2색)이 소유한다.
 *
 * @param {HTMLElement|null} root 결과 뷰 루트(또는 target 직접 지정 시 무시)
 * @param {object} [opts]
 * @param {string} [opts.caption] 캡션 t('discovery.anchor.caption') — 없으면 강조만
 * @param {HTMLElement} [opts.target] 대상 요소 직접 지정(선택자 탐색 생략)
 * @param {string} [opts.selector] 탐색 선택자(기본 '[data-anchor]')
 * @returns {{target:HTMLElement, captionPlaced:boolean}|null} 적용 결과 또는 null
 */
export function applyAnchor(root, { caption = '', target = null, selector = '[data-anchor]' } = {}) {
  if (!hasDocument()) return null;
  const node = target || findAnchorTarget(root, selector);
  if (!node) return null;
  // 멱등 가드 — 두 번 호출돼도 캡션이 쌓이지 않는다.
  if (node.dataset && node.dataset[ANCHORED_FLAG] === '1') return { target: node, captionPlaced: false };

  node.classList.add('anchor-mark');
  if (node.dataset) node.dataset[ANCHORED_FLAG] = '1';

  let captionPlaced = false;
  const parent = node.parentNode;
  if (caption && parent && typeof parent.insertBefore === 'function') {
    const cap = elm('p', 'anchor-caption t-caption', caption);
    parent.insertBefore(cap, node);
    captionPlaced = true;
  }
  return { target: node, captionPlaced };
}

/**
 * 앵커 대상 탐색. querySelector 미지원 컨텍스트(최소 DOM 스텁)면 null(graceful).
 * @param {HTMLElement|null} root
 * @param {string} selector
 * @returns {HTMLElement|null}
 */
function findAnchorTarget(root, selector) {
  if (!root || typeof root.querySelector !== 'function') return null;
  return root.querySelector(selector);
}

export default {
  buildChipGroup,
  buildContextSwitch,
  buildWhyFold,
  buildTomorrowNote,
  buildRecentNote,
  applyAnchor,
};
