// SOURCE: 컴프 아트보드 **4b**. 매핑 단일 출처 = `.Lumi_doc/lumi-comp-mirror-map.md`
//   (라인 범위는 적지 않는다 — 라이브가 커질 때마다 썩어 다음 오독의 근거가 된다.)
export function onboardingInfoStaticHtml() {
  return `<div style="background:var(--color-bg);display:flex;flex-direction:column;color:var(--color-text);">
        <div style="padding:44px 24px 28px;display:flex;flex-direction:column;gap:28px;">
          <h1 style="font-size:26px;font-weight:600;margin:0;letter-spacing:-0.02em;line-height:1.35;">먼저,<br>당신을 알려주세요</h1>
          <div>
            <div style="font-size:13px;color:var(--color-text-muted);margin-bottom:10px;">생년월일</div>
            <div style="background:var(--color-surface);border:1.5px solid var(--color-primary);border-radius:18px;padding:22px 20px;display:flex;align-items:baseline;gap:8px;">
              <span style="font-size:34px;font-weight:300;letter-spacing:0.02em;">1997.03.15</span>
              <span style="font-size:13px;color:var(--color-text-faint);margin-left:auto;">수정</span>
            </div>
          </div>
          <div style="background:var(--color-surface);border-radius:20px;">
            <div style="padding:16px 20px;display:flex;align-items:center;"><span style="font-size:15px;flex:1;">부르는 이름</span><span style="font-size:15px;color:var(--color-text-muted);">나</span><span style="color:var(--color-text-faint);font-size:17px;margin-left:12px;">›</span></div>
            <div style="height:1px;background:var(--color-border);"></div>
            <div style="padding:16px 20px;display:flex;align-items:center;"><span style="font-size:15px;flex:1;">성별</span><span style="font-size:15px;color:var(--color-text-faint);">선택 안 함</span><span style="color:var(--color-text-faint);font-size:17px;margin-left:12px;">›</span></div>
            <div style="height:1px;background:var(--color-border);"></div>
            <div style="padding:16px 20px;display:flex;align-items:center;"><span style="font-size:15px;flex:1;">태어난 시간</span><span style="font-size:15px;color:var(--color-text-faint);">몰라요</span><span style="color:var(--color-text-faint);font-size:17px;margin-left:12px;">›</span></div>
          </div>
          <div style="display:flex;flex-direction:column;gap:16px;margin-top:8px;">
            <div style="font-size:13px;color:var(--color-text-faint);text-align:center;">입력한 정보는 이 기기에만 저장돼요</div>
            <button style="width:100%;background:var(--color-primary);border:none;color:#fff;font-size:16px;font-weight:600;padding:17px;border-radius:999px;cursor:pointer;">시작하기</button>
          </div>
        </div>
      </div>`;
}
