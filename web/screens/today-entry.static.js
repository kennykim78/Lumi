// R3 step1 정적 이식 — 컴프 8b 아트보드 목업 그대로 (로직 0·기존 코드 참조 0).
// SOURCE: 컴프 아트보드 **8b**. 매핑 단일 출처 = .Lumi_doc/lumi-comp-mirror-map.md
//   (라인 범위는 적지 않는다 — 라이브가 커질 때마다 썩어 다음 오독의 근거가 된다.)
// 프레임(width/border/radius/overflow) 제거 · hex→tokens.css 토큰 · 헤더 마스코트=정식 SVG(mascot.js SHAPES.moon).
// t() 키 추출·엔진 슬롯 바인딩·로직 연결은 R3 step3(승인 후).
export function todayEntryStaticHtml() {
  return `<div style="background:var(--color-bg);display:flex;flex-direction:column;color:var(--color-text);">
        <div style="background:linear-gradient(var(--situation-bored),rgba(237,234,247,0));padding:30px 24px 8px;position:relative;">
          <span style="position:absolute;left:64px;top:26px;width:5px;height:5px;background:var(--token-mid-fg);transform:rotate(45deg);border-radius:1px;opacity:.5;"></span>
          <span style="position:absolute;right:70px;top:40px;width:4px;height:4px;background:var(--token-caution-fg);transform:rotate(45deg);border-radius:1px;opacity:.5;"></span>
          <div style="display:flex;align-items:center;justify-content:space-between;"><span style="font-size:24px;color:var(--color-text-muted);line-height:1;">‹</span><span style="font-size:13px;color:var(--color-text-muted);">오늘</span><span style="width:18px;"></span></div>
          <div style="display:flex;flex-direction:column;align-items:center;gap:14px;margin-top:6px;">
            <span style="position:relative;width:60px;height:60px;flex:none;display:inline-block;"><svg viewBox="0 0 54 54" width="60" height="60" role="img" aria-hidden="true"><rect x="46" y="0" width="8" height="8" rx="1.5" transform="rotate(45 50 4)" fill="var(--mascot-star)"/><circle cx="26" cy="28" r="21" fill="var(--mascot-moon-body)"/><path d="M16 25 Q20 30 24 25" fill="none" stroke="var(--mascot-moon-ink)" stroke-width="2" stroke-linecap="round"/><path d="M30 25 Q34 30 38 25" fill="none" stroke="var(--mascot-moon-ink)" stroke-width="2" stroke-linecap="round"/><ellipse cx="15.5" cy="33" rx="3.5" ry="2" fill="var(--mascot-moon-cheek)"/><ellipse cx="38.5" cy="33" rx="3.5" ry="2" fill="var(--mascot-moon-cheek)"/><path d="M22 33 Q26 38 30 33" fill="none" stroke="var(--mascot-moon-ink)" stroke-width="2" stroke-linecap="round"/></svg></span>
            <div style="text-align:center;"><h1 style="font-size:23px;font-weight:600;margin:0 0 6px;letter-spacing:-0.02em;">오늘의 나</h1><div style="font-size:14px;color:var(--color-text-muted);line-height:1.5;">생년월일을 넣으면 오늘의 흐름을 볼 수 있어요</div></div>
          </div>
        </div>
        <div style="padding:20px 24px 26px;display:flex;flex-direction:column;gap:16px;">
          <div>
            <div style="font-size:13px;color:var(--color-text-muted);margin-bottom:9px;">내 정보</div>
            <div style="background:var(--color-surface);border:1px solid var(--color-border);border-radius:18px;padding:14px 18px;display:flex;align-items:center;gap:13px;">
              <div style="width:40px;height:40px;border-radius:50%;background:var(--situation-bored);color:var(--illus-number-label);display:flex;align-items:center;justify-content:center;font-size:16px;font-weight:600;flex:none;">예</div>
              <div style="flex:1;"><div style="font-size:15px;font-weight:600;">예나</div><div style="font-size:13px;color:var(--color-text-muted);margin-top:1px;">1997. 03. 15</div></div>
              <span style="font-size:13px;color:var(--color-primary);font-weight:600;">수정</span>
            </div>
          </div>
          <div style="background:var(--color-surface);border:1px solid var(--color-border);border-radius:18px;padding:14px 18px;display:flex;align-items:center;gap:12px;">
            <div style="flex:1;"><div style="font-size:14px;font-weight:500;">태어난 시 <span style="color:var(--color-text-faint);font-weight:400;">(선택)</span></div><div style="font-size:12px;color:var(--color-text-faint);margin-top:2px;">태어난 시를 알면 4주 사주가 완성돼요</div></div>
            <span style="font-size:13px;color:var(--color-primary);font-weight:600;">추가</span>
          </div>
          <button style="width:100%;background:var(--color-primary);border:none;color:var(--color-on-primary);font-size:16px;font-weight:600;padding:17px;border-radius:999px;cursor:pointer;">오늘의 나 보기</button>
          <div style="font-size:12px;color:var(--color-text-faint);text-align:center;">저장된 내 정보로 바로 봐요 · 수정에서 바꿀 수 있어요</div>
        </div>
      </div>`;
}
