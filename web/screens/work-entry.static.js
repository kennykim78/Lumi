// R3 step1 정적 이식 — 컴프 8e 아트보드 목업 그대로 (로직 0·기존 코드 참조 0).
// SOURCE: 컴프 아트보드 **8e**. 매핑 단일 출처 = `.Lumi_doc/lumi-comp-mirror-map.md`
//   (라인 범위는 적지 않는다 — 라이브가 커질 때마다 썩어 다음 오독의 근거가 된다.)
// 프레임 제거 · hex→tokens.css 토큰 · 헤더 마스코트=정식 SVG(mascot.js SHAPES.block).
// t() 키 추출·엔진 슬롯 바인딩·로직 연결은 R3 step3(승인 후).
export function workEntryStaticHtml() {
  return `<div style="background:var(--color-bg);display:flex;flex-direction:column;color:var(--color-text);">
        <div style="background:linear-gradient(var(--situation-work),rgba(229,232,241,0));padding:30px 24px 8px;">
          <div style="display:flex;align-items:center;justify-content:space-between;"><span style="font-size:24px;color:var(--color-text-muted);line-height:1;">‹</span><span style="font-size:13px;color:var(--color-text-muted);">회의</span><span style="width:18px;"></span></div>
          <div style="display:flex;flex-direction:column;align-items:center;gap:14px;margin-top:6px;">
            <span style="position:relative;width:58px;height:58px;flex:none;display:inline-block;"><svg viewBox="0 0 54 54" width="58" height="58" role="img" aria-hidden="true"><rect x="26" y="2" width="2" height="8" fill="var(--mascot-block-body)"/><circle cx="27" cy="4" r="4" fill="var(--mascot-star)"/><rect x="8" y="11" width="38" height="38" rx="13" fill="var(--mascot-block-body)"/><circle cx="20.5" cy="27.5" r="2.5" fill="var(--mascot-block-ink)"/><circle cx="33.5" cy="27.5" r="2.5" fill="var(--mascot-block-ink)"/><rect x="22" y="35" width="10" height="2" rx="1" fill="var(--mascot-block-ink)"/></svg></span>
            <div style="text-align:center;"><h1 style="font-size:23px;font-weight:600;margin:0 0 6px;letter-spacing:-0.02em;">오늘, 회사에서의 나</h1><div style="font-size:14px;color:var(--color-text-muted);line-height:1.5;">오늘 업무 흐름을 중심으로 짚어드려요</div></div>
          </div>
        </div>
        <div style="padding:20px 24px 26px;display:flex;flex-direction:column;gap:16px;">
          <div>
            <div style="font-size:13px;color:var(--color-text-muted);margin-bottom:9px;">내 정보</div>
            <div style="background:var(--color-surface);border:1px solid var(--color-border);border-radius:18px;padding:14px 18px;display:flex;align-items:center;gap:13px;">
              <div style="width:40px;height:40px;border-radius:50%;background:var(--situation-work);color:var(--color-primary);display:flex;align-items:center;justify-content:center;font-size:16px;font-weight:600;flex:none;">예</div>
              <div style="flex:1;"><div style="font-size:15px;font-weight:600;">예나</div><div style="font-size:13px;color:var(--color-text-muted);margin-top:1px;">1990. 02. 17</div></div>
              <span style="font-size:13px;color:var(--color-primary);font-weight:600;">수정</span>
            </div>
          </div>
          <div>
            <div style="font-size:13px;color:var(--color-text-muted);margin-bottom:8px;">오늘 신경 쓰이는 것 <span style="color:var(--color-text-faint);">(선택)</span></div>
            <div style="display:flex;flex-wrap:wrap;gap:8px;">
              <span style="background:var(--situation-work);border:1.5px solid var(--color-primary);color:var(--color-text);font-size:13px;font-weight:600;padding:9px 14px;border-radius:999px;">발표·보고</span>
              <span style="background:var(--color-surface);border:1px solid var(--color-border);color:var(--color-text-muted);font-size:13px;padding:9px 14px;border-radius:999px;">협업·회의</span>
              <span style="background:var(--color-surface);border:1px solid var(--color-border);color:var(--color-text-muted);font-size:13px;padding:9px 14px;border-radius:999px;">결정·판단</span>
              <span style="background:var(--color-surface);border:1px solid var(--color-border);color:var(--color-text-muted);font-size:13px;padding:9px 14px;border-radius:999px;">집중 작업</span>
            </div>
          </div>
          <button style="width:100%;background:var(--color-primary);border:none;color:var(--color-on-primary);font-size:16px;font-weight:600;padding:17px;border-radius:999px;cursor:pointer;">회사에서의 오늘 보기</button>
          <div style="font-size:12px;color:var(--color-text-faint);text-align:center;">저장된 내 정보로 바로 봐요 · 수정에서 바꿀 수 있어요</div>
        </div>
      </div>`;
}
