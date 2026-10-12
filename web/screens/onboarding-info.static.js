// SOURCE: 컴프 아트보드 **4b**. 매핑 단일 출처 = .Lumi_doc/lumi-comp-mirror-map.md
//   (라인 범위는 적지 않는다 — 라이브가 커질 때마다 썩어 다음 오독의 근거가 된다.)
export function onboardingInfoStaticHtml() {
  return `<div style="background:var(--color-bg);display:flex;flex-direction:column;color:var(--color-text)">
        <div style="padding:40px 24px 28px;display:flex;flex-direction:column;gap:22px;">
          <h1 style="font-size:26px;font-weight:600;margin:0;letter-spacing:-0.02em;line-height:1.35;">먼저,<br>당신을 알려주세요</h1>
          <div>
            <div style="font-size:13px;color:var(--color-text-muted);margin-bottom:9px;">생년월일</div>
            <div style="background:var(--color-surface);border:1.5px solid var(--color-primary);border-radius:18px;padding:18px 20px;display:flex;align-items:baseline;gap:6px;"><span style="font-size:30px;font-weight:300;letter-spacing:0.02em;color:var(--color-text-disabled);">YYYY.MM.DD</span></div>
          </div>
          <div>
            <div style="font-size:13px;color:var(--color-text-muted);margin-bottom:9px;">부를 이름</div>
            <div style="background:var(--color-surface);border:1px solid var(--color-border);border-radius:18px;padding:16px 18px;display:flex;align-items:center;gap:6px;"><span style="font-size:16px;color:var(--color-text-disabled);">예) 나</span><span style="width:2px;height:18px;background:var(--color-primary);margin-left:auto;opacity:0;"></span></div>
          </div>
          <div>
            <div style="font-size:13px;color:var(--color-text-muted);margin-bottom:9px;">성별</div>
            <div style="display:flex;gap:8px;">
              <span style="flex:1;text-align:center;background:var(--color-primary);color:#fff;border:1.5px solid var(--color-primary);border-radius:14px;padding:13px 0;font-size:15px;font-weight:600;">여성</span>
              <span style="flex:1;text-align:center;background:var(--color-surface);color:var(--color-text-muted);border:1px solid var(--color-border);border-radius:14px;padding:13px 0;font-size:15px;">남성</span>
              <span style="flex:1;text-align:center;background:var(--color-surface);color:var(--color-text-muted);border:1px solid var(--color-border);border-radius:14px;padding:13px 0;font-size:15px;">말하지 않음</span>
            </div>
          </div>
          <div>
            <div style="font-size:13px;color:var(--color-text-muted);margin-bottom:9px;">태어난 시 <span style="color:var(--color-text-faint);">(선택)</span></div>
            <div style="background:var(--color-surface);border:1px solid var(--color-border);border-radius:18px;padding:16px 18px;display:flex;align-items:center;"><span style="font-size:16px;color:var(--color-text-muted);flex:1;">오후 2시 30분</span><span style="width:0;height:0;border-left:5px solid transparent;border-right:5px solid transparent;border-top:6px solid var(--color-text-faint);"></span></div>
          </div>
          <div style="display:flex;flex-direction:column;gap:14px;margin-top:6px;">
            <div style="font-size:13px;color:var(--color-text-faint);text-align:center;">입력한 정보는 이 기기에만 저장돼요</div>
            <button style="width:100%;background:var(--color-primary);border:none;color:#fff;font-size:16px;font-weight:600;padding:17px;border-radius:999px;cursor:pointer;">시작하기</button>
          </div>
        </div>
      </div>`;
}
