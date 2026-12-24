/**
 * LUMI — 로컬 데이터 내보내기 (web glue · 빌드리스 ESM) ★ V6-3 설정 (A)
 *
 * 이 기기에 저장된 lumi:* 로컬 데이터(생일·이름·성별·생시·저장한 사람·리포트·설정)를
 * 클라이언트에서 JSON 파일로 내려받는다.
 *
 * ★ 프라이버시(불변 #5 · PII 로컬 전용): **서버로 아무것도 보내지 않는다.**
 *   fetch/XMLHttpRequest/navigator.sendBeacon 를 이 모듈은 절대 사용하지 않는다 —
 *   Blob URL + a[download] 로만 동작(순수 클라이언트 다운로드).
 *
 * 순수 web 모듈: localStorage 사용은 web/ 레이어라 허용(엔진 아님). 엔진 import 0.
 * @module web/dataExport
 */

/** localStorage 안전 접근(identity/settingsStore 규약). 차단 시 null. */
function safeStorage() {
  try {
    // 쓰기 탐침 없음 — 가득 차도 내보내기는 읽기만 하면 된다.
    return typeof localStorage === 'undefined' ? null : localStorage;
  } catch {
    return null;
  }
}

/**
 * lumi:* 키 전체를 { key: value } 로 수집(원문 문자열 보존 · 파싱하지 않음).
 * 서버 미전송 — 반환값은 오직 다운로드 payload 조립에만 쓰인다.
 * @returns {Record<string,string>}
 */
export function collectLocalData() {
  return readLocalData().data;
}

/**
 * 수집 + 「읽기 자체가 됐는가」. ok=false(저장소 차단·순회 실패)와 ok=true·빈 객체(읽었더니 비어 있음)를
 * 구분한다 — 내보내기가 못 읽은 것을 빈 파일 성공으로 둔갑시키지 않게.
 * @returns {{ ok: boolean, data: Record<string,string> }}
 */
function readLocalData() {
  const store = safeStorage();
  /** @type {Record<string,string>} */
  const data = {};
  if (!store) return { ok: false, data };
  let ok = true;
  try {
    for (let i = 0; i < store.length; i++) {
      const k = store.key(i);
      if (k && k.indexOf('lumi:') === 0) {
        try {
          const v = store.getItem(k);
          if (v != null) data[k] = v;
        } catch {
          /* 개별 키 읽기 실패는 건너뜀(부분 내보내기라도 진행) */
          if (Object.keys(data).length === 0) ok = false;
        }
      }
    }
  } catch {
    /* 전체 실패 → throw 0 · ok=false(내보내기는 실패로 처리) */
    ok = false;
  }
  // 읽힌 것이 없으면 쓰기가 되는 저장소일 때만 「비어 있음」으로 본다 — 막힌 저장소의 빈 파일 금지.
  if (ok && Object.keys(data).length === 0) {
    try {
      store.setItem('__lumi_export_probe__', '1');
      store.removeItem('__lumi_export_probe__');
    } catch {
      ok = false;
    }
  }
  return { ok, data };
}

/** 파일명용 날짜 YYYYMMDD(표시용 · 결정론 무관 · 로컬 시각). */
function stampDate() {
  const d = new Date();
  const p = (n) => String(n).padStart(2, '0');
  return `${d.getFullYear()}${p(d.getMonth() + 1)}${p(d.getDate())}`;
}

/**
 * 로컬 lumi:* 데이터를 JSON 파일로 다운로드. ★ 서버 전송 0(Blob URL · a[download]).
 * 파일명 `yeona-data-YYYYMMDD.json`. document/Blob 미가용 환경은 조용히 false.
 * @returns {boolean} 다운로드 트리거 성공 여부
 */
export function exportLocalData() {
  if (typeof document === 'undefined' || typeof Blob === 'undefined' || typeof URL === 'undefined') {
    return false;
  }
  const read = readLocalData();
  if (!read.ok) return false; // 못 읽음 ≠ 비어 있음 — 빈 파일을 성공으로 내려주지 않는다(0443 #18)
  const payload = {
    app: 'yeona',
    exportedAt: new Date().toISOString(),
    data: read.data,
  };
  const json = JSON.stringify(payload, null, 2);
  try {
    const blob = new Blob([json], { type: 'application/json' });
    const url = URL.createObjectURL(blob);
    const a = document.createElement('a');
    a.href = url;
    a.download = `yeona-data-${stampDate()}.json`;
    if (document.body) document.body.appendChild(a);
    a.click();
    a.remove();
    // 다운로드 트리거 후 다음 tick 에 revoke(메모리 정리).
    setTimeout(() => {
      try {
        URL.revokeObjectURL(url);
      } catch {
        /* noop */
      }
    }, 0);
    return true;
  } catch {
    return false;
  }
}
