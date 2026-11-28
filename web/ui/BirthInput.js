import { formatBirthDigits, digitsToISO, isEligibleBirth, isoToDisplay } from './birthField.js';
import { BirthPicker } from './BirthPicker.js';

/**
 * BirthInput — 한 사람의 생년월일(+선택 닉네임) 입력 그룹.
 * 불변 #5: 선입력 강요 금지 — 궁합/합류에 필요한 최소 입력만. 저장 없음(2a).
 * 불변 #2: 모든 노출 문자열은 t() 값으로 주입(하드코딩 0).
 *
 * 생일은 numeric 텍스트 입력(datepicker 없음 · 숫자 키패드 직접 기입) — 표시 'YYYY.MM.DD',
 * read().birth = digitsToISO → 'YYYY-MM-DD'(엔진 birth 계약). birthField SSOT 공유.
 * read() 로 { birth, nickname } 를 반환(엔진 personFromRaw 입력 shape).
 *
 * @param {object} opts
 * @param {string} opts.groupLabel  이 사람 그룹 라벨(예: t('couple.personA'))
 * @param {string} opts.birthLabel  생년월일 라벨(t('birth.label'))
 * @param {string} [opts.birthHint] placeholder(t('birth.hint'))
 * @param {string} [opts.nicknameLabel] 닉네임 라벨(t('birth.nickname'))
 * @param {string} [opts.nicknameHint] 닉네임 placeholder(t('birth.nicknameHint'))
 * @param {boolean} [opts.showNickname=true]  닉네임 필드 노출 여부
 * @param {string} [opts.min]  생일 하한 'YYYY-MM-DD'(기본 1900-01-01) — 미래/5자리 연도 차단
 * @param {string} [opts.max]  생일 상한 'YYYY-MM-DD'(호출자가 오늘 주입 — 미래 입력 차단)
 * @param {boolean} [opts.showHour=false]  생시(時) 선택 필드 노출(P5 · 4주 사주). 기본 off = 기존 호출부 회귀 0.
 * @param {string} [opts.hourLabel]  생시 필드 라벨(t('birth.hourLabel'))
 * @param {string} [opts.hourUnknownLabel]  "모름" 옵션 라벨(t('saju.hourUnknown') · 1급 시민)
 * @param {Array<{value:number, label:string}>} [opts.hourOptions]  12 시진(값=대표시각 0..23·라벨=t())
 * @param {string} [opts.value]  생일 초기 프리필 'YYYY-MM-DD'(불변 #5: 표시만 · 저장 미트리거). 미전달→빈 폼(회귀 0).
 * @param {number|'unknown'|null} [opts.hourValue]  생시 초기 프리필(showHour 시). 미전달→null(placeholder).
 * @param {boolean} [opts.showPicker=true]  생년월일 선택 패널(연·월 select + 일 그리드) 노출.
 *   텍스트 input 이 SoT 이고 패널은 컨트롤러 — read()/isValid()/fill() 계약 불변(회귀 0).
 * @param {object} [opts.pickerLabels]  패널 라벨 묶음(t() 주입 · 불변 #2). 미전달 시 라벨 없는 패널.
 * @param {'auto'|'collapsible'} [opts.pickerOpen='auto']  패널 여닫이 꼴. 기본 = 옛 꼴(접힘 · 칸 포커스/줄로 펼침).
 *   'collapsible' = 「나」 생일 칸 안 B(RC25-M · 설정 4e 가 온보딩과 같은 꼴 · 판정 0360 O1).
 * @param {boolean} [opts.pickerFoldOnDone=false] auto에서 유효한 날 입력 뒤 접기. RC40 사람 추가만 사용.
 * @param {object|null} [opts.calendar]  「나」 생일 칸만 — BirthPicker calendar 옵션(양력·음력 · 윤달). 미전달 = 음력 칸 0(회귀 0).
 *   ⚠️주면 read().birth 는 달력 갈래를 아는 읽기(calendar.lunar.readBirthEntry)로 낸다 — 음력 칸을 digitsToISO 로 읽지 않는다(0360 §10-5).
 * @returns {{ el: HTMLElement, read: () => {birth:string, nickname:string, hour:(number|null)},
 *            readHour: () => (number|'unknown'|null), isValid: () => boolean, focus: () => void,
 *            fill: (raw:{birth?:string, nickname?:string}) => void }}
 */
export function BirthInput({
  groupLabel,
  birthLabel,
  birthHint = '',
  nicknameLabel = '',
  nicknameHint = '',
  showNickname = true,
  min = '1900-01-01',
  max = '',
  showHour = false,
  hourLabel = '',
  hourUnknownLabel = '',
  hourOptions = [],
  value = '',
  hourValue = null,
  showPicker = true,
  pickerLabels = null,
  pickerOpen = 'auto',
  pickerFoldOnDone = false,
  calendar = null,
}) {
  const group = document.createElement('div');
  group.className = 'person-group';

  if (groupLabel) {
    const heading = document.createElement('span');
    heading.className = 't-h2';
    heading.textContent = groupLabel;
    group.appendChild(heading);
  }

  // 생년월일 필드.
  const birthField = document.createElement('label');
  birthField.className = 'field';
  const birthCaption = document.createElement('span');
  birthCaption.className = 'field__label';
  birthCaption.textContent = birthLabel;
  const birthInput = document.createElement('input');
  // datepicker 제거(PC·모바일) → 숫자 키패드 직접 기입. 표시 'YYYY.MM.DD' · read 시 ISO 변환.
  birthInput.type = 'text';
  birthInput.className = 'input';
  birthInput.setAttribute('inputmode', 'numeric');
  birthInput.setAttribute('pattern', '[0-9.]*');
  birthInput.maxLength = 10;
  birthInput.autocomplete = 'off';
  birthInput.setAttribute('aria-label', birthLabel);
  // 포맷 자체가 placeholder(비번역) — birthHint 있으면 유지, 없으면 'YYYY.MM.DD'.
  birthInput.setAttribute('placeholder', birthHint || 'YYYY.MM.DD');
  // 프리필(불변 #5: 표시만 · 수정/비움 자유 · reveal 전까지 저장 미트리거). 미전달→빈 폼.
  if (value) birthInput.value = isoToDisplay(value);
  // 입력 이벤트 자동 포맷('YYYY.MM.DD'). min/max prop 은 하위호환 위해 무시(검증은 isEligibleBirth).
  birthInput.addEventListener('input', () => {
    birthInput.value = formatBirthDigits(birthInput.value);
  });
  birthField.append(birthCaption, birthInput);
  group.appendChild(birthField);

  // 선택 패널(연·월 select + 일 그리드). 텍스트 input 이 SoT — 패널은 값을 쓰고 input 이벤트만 발화하므로
  // read()/isValid() 읽기 경로는 그대로다(회귀 0). 기본 접힘(open:'auto') — 긴 폼 세로 길이 보호.
  let picker = null;
  if (showPicker) {
    picker = BirthPicker({ input: birthInput, open: pickerOpen, foldOnDone: pickerFoldOnDone, labels: pickerLabels || {}, calendar });
    group.appendChild(picker.el);
  }

  // 닉네임(선택).
  let nickInput = null;
  if (showNickname) {
    const nickField = document.createElement('label');
    nickField.className = 'field';
    const nickCaption = document.createElement('span');
    nickCaption.className = 'field__label';
    nickCaption.textContent = nicknameLabel;
    nickInput = document.createElement('input');
    nickInput.type = 'text';
    nickInput.className = 'input';
    nickInput.autocomplete = 'off';
    nickInput.setAttribute('aria-label', nicknameLabel);
    if (nicknameHint) nickInput.setAttribute('placeholder', nicknameHint);
    nickField.append(nickCaption, nickInput);
    group.appendChild(nickField);
  }

  // 생시(선택 · P5). 불변 #5: 강요 0 — birth 만 필수, hour 는 자발·"모름" 1급 시민.
  let hourCtl = null;
  if (showHour) {
    hourCtl = HourSelect({
      label: hourLabel,
      unknownLabel: hourUnknownLabel,
      options: hourOptions,
      value: hourValue, // 프리필(설정 저장된 생시 표시만 · 저장 미트리거)
    });
    group.appendChild(hourCtl.el);
  }

  /** 달력 갈래를 아는 읽기 — calendar 없으면 옛 digitsToISO 그대로(바이트 동일). */
  function readBirth() {
    if (!calendar || !picker) return digitsToISO(birthInput.value);
    const r = calendar.lunar.readBirthEntry(picker.entry(), picker.entry().cal === 'lunar' ? calendar.table : null);
    return r.status === 'ok' ? r.birth : '';
  }

  return {
    el: group,
    /**
     * @returns {{birth:string, nickname:string, hour:(number|null)}} 엔진 personFromRaw 입력 shape.
     *   hour: 시진 선택 시 대표시각(0..23), 모름/미선택 시 null(엔진 3주 폴백).
     */
    read() {
      const h = hourCtl ? hourCtl.read() : null;
      return {
        birth: readBirth(), // 'YYYY.MM.DD' 표시 → 'YYYY-MM-DD'(엔진 계약 · 음력 칸이면 표에서 찾은 양력)
        nickname: nickInput ? nickInput.value.trim() : '',
        hour: typeof h === 'number' ? h : null,
      };
    },
    /**
     * 생시 3상태 그대로(재프롬프트 억제 판별용). 숫자(0..23) · 'unknown'(모름) · null(미선택).
     * @returns {number|'unknown'|null}
     */
    readHour() {
      return hourCtl ? hourCtl.read() : null;
    },
    /**
     * 생일이 유효한 실재 날짜이며 미래·비정상 연도가 아니고 만 10세 이상인지(birthField SSOT).
     * @returns {boolean}
     */
    isValid() {
      return isEligibleBirth(readBirth(), { minAge: 10 });
    },
    /** 칸 그대로({text, cal, leap}) — 호출부가 readBirthEntry 로 상태(빈칸 · 음력 오류)까지 읽는다. */
    readEntry() {
      return picker ? picker.entry() : { text: birthInput.value, cal: 'solar', leap: null };
    },
    /** 칸을 다시 검사해 인라인 오류 줄을 세운다(피커 소유). */
    validate() {
      return picker ? picker.validate() : 'none';
    },
    focus() {
      birthInput.focus();
    },
    /**
     * 저장 지인 빠른선택 등에서 폼을 채운다(불변 #5: 표시만 · 저장 미트리거 · reveal 시에만 저장).
     * @param {{birth?:string, nickname?:string}} raw
     */
    fill(raw) {
      if (!raw) return;
      if (typeof raw.birth === 'string') birthInput.value = isoToDisplay(raw.birth);
      if (nickInput && typeof raw.nickname === 'string') nickInput.value = raw.nickname;
      if (picker) picker.sync(); // 프리필 값을 연·월 select + 일 그리드에 반영(R3)
    },
  };
}

/**
 * HourSelect — 생시(時) 선택 셀렉트(12 시진 + "모름"). 사주 카드·설정·BirthInput 공용 프리미티브.
 * 불변 #2: 라벨 전부 t() 주입(자체 리터럴 0). 불변 #5: "모름"은 1급 시민(선입력 강요 0).
 *
 * 값 3상태: 미선택(placeholder → null) · 모름('unknown') · 시진(대표시각 number 0..23).
 * placeholder 옵션은 라벨 텍스트를 그대로 노출(선택 유도) — 접근성: select aria-label = label.
 *
 * @param {object} opts
 * @param {string} opts.label  필드 라벨(placeholder 옵션 + aria-label)
 * @param {string} opts.unknownLabel  "모름" 옵션 라벨
 * @param {Array<{value:number, label:string}>} [opts.options]  12 시진(값=대표시각·라벨=t())
 * @param {number|'unknown'|null} [opts.value]  초기 선택(설정/수정 프리셀렉트)
 * @returns {{ el: HTMLElement, read: () => (number|'unknown'|null) }}
 */
export function HourSelect({ label, unknownLabel, options = [], value = null }) {
  const wrap = document.createElement('label');
  wrap.className = 'field';
  const select = document.createElement('select');
  select.className = 'input';
  select.setAttribute('aria-label', label);
  // placeholder(미선택) → 값 ''(read 시 null). 라벨 자체를 노출해 선택 유도.
  select.appendChild(new Option(label, ''));
  // "모름"(질문했으나 모름) → 재프롬프트 억제 신호. 1급 시민이라 시진보다 앞.
  select.appendChild(new Option(unknownLabel, 'unknown'));
  for (const opt of options) {
    select.appendChild(new Option(opt.label, String(opt.value)));
  }
  // 프리셀렉트(설정 편집·수정). 숫자면 해당 시진, 'unknown'이면 모름, 그 외 placeholder.
  if (value === 'unknown') select.value = 'unknown';
  else if (Number.isInteger(value)) select.value = String(value);
  else select.value = '';
  wrap.appendChild(select);

  return {
    el: wrap,
    /** @returns {number|'unknown'|null} */
    read() {
      const v = select.value;
      if (v === '') return null;
      if (v === 'unknown') return 'unknown';
      const n = parseInt(v, 10);
      return Number.isInteger(n) ? n : null;
    },
  };
}
