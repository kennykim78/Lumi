export function onboardingInfoStaticHtml() {
  return `<div style="width:430px;flex:none;background:#FBFAF7;border:1px solid #DED9D0;border-radius:34px;overflow:hidden;display:flex;flex-direction:column;color:#2B2A28;">
        <div style="padding:44px 24px 28px;display:flex;flex-direction:column;gap:28px;">
          <h1 style="font-size:26px;font-weight:600;margin:0;letter-spacing:-0.02em;line-height:1.35;">먼저,<br>당신을 알려주세요</h1>
          <div>
            <div style="font-size:13px;color:#6E6A63;margin-bottom:10px;">생년월일</div>
            <div style="background:#FFFFFF;border:1.5px solid #5A6BC4;border-radius:18px;padding:22px 20px;display:flex;align-items:baseline;gap:8px;">
              <span style="font-size:34px;font-weight:300;letter-spacing:0.02em;">1997.03.15</span>
              <span style="font-size:13px;color:#A6A199;margin-left:auto;">수정</span>
            </div>
          </div>
          <div style="background:#FFFFFF;border:1px solid #ECE8E1;border-radius:20px;overflow:hidden;">
            <div style="padding:16px 20px;display:flex;align-items:center;"><span style="font-size:15px;flex:1;">부르는 이름</span><span style="font-size:15px;color:#6E6A63;">나</span><span style="color:#A6A199;font-size:17px;margin-left:12px;">›</span></div>
            <div style="height:1px;background:#ECE8E1;"></div>
            <div style="padding:16px 20px;display:flex;align-items:center;"><span style="font-size:15px;flex:1;">성별</span><span style="font-size:15px;color:#A6A199;">선택 안 함</span><span style="color:#A6A199;font-size:17px;margin-left:12px;">›</span></div>
            <div style="height:1px;background:#ECE8E1;"></div>
            <div style="padding:16px 20px;display:flex;align-items:center;"><span style="font-size:15px;flex:1;">태어난 시간</span><span style="font-size:15px;color:#A6A199;">몰라요</span><span style="color:#A6A199;font-size:17px;margin-left:12px;">›</span></div>
          </div>
          <div style="display:flex;flex-direction:column;gap:16px;margin-top:8px;">
            <div style="font-size:13px;color:#A6A199;text-align:center;">입력한 정보는 이 기기에만 저장돼요</div>
            <button style="width:100%;background:#5A6BC4;border:none;color:#fff;font-size:16px;font-weight:600;padding:17px;border-radius:999px;cursor:pointer;">시작하기</button>
          </div>
        </div>
      </div>`;
}
