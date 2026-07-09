export function joinFormStaticHtml() {
  return `<div style="width:430px;flex:none;background:#FBFAF7;border:1px solid #DED9D0;border-radius:34px;overflow:hidden;display:flex;flex-direction:column;color:#2B2A28;">
        <div style="background:linear-gradient(#F9E8D6,rgba(249,232,214,0));padding:16px 24px 6px;">
          <div style="display:flex;justify-content:center;margin-bottom:8px;"><span style="display:inline-flex;align-items:center;gap:7px;background:#FFFFFF;border:1px solid #EAD9C1;border-radius:999px;padding:6px 13px;font-family:ui-monospace,Menlo,monospace;font-size:12px;color:#96835F;"><span style="width:11px;height:6px;border:1.6px solid #C9A14B;border-radius:99px;transform:rotate(-40deg);display:inline-block;"></span>yeona.app/join</span></div>
          <div style="display:flex;flex-direction:column;align-items:center;gap:12px;margin-top:6px;">
            <span style="position:relative;width:64px;height:64px;flex:none;display:inline-block;"><svg viewBox="0 0 54 54" width="64" height="64"><line x1="27" y1="10.5" x2="27" y2="3" stroke="#E3A878" stroke-width="2.6" stroke-linecap="round"/><line x1="38.67" y1="15.33" x2="43.97" y2="10.03" stroke="#E3A878" stroke-width="2.6" stroke-linecap="round"/><line x1="43.5" y1="27" x2="51" y2="27" stroke="#E3A878" stroke-width="2.6" stroke-linecap="round"/><line x1="38.67" y1="38.67" x2="43.97" y2="43.97" stroke="#E3A878" stroke-width="2.6" stroke-linecap="round"/><line x1="27" y1="43.5" x2="27" y2="51" stroke="#E3A878" stroke-width="2.6" stroke-linecap="round"/><line x1="15.33" y1="38.67" x2="10.03" y2="43.97" stroke="#E3A878" stroke-width="2.6" stroke-linecap="round"/><line x1="10.5" y1="27" x2="3" y2="27" stroke="#E3A878" stroke-width="2.6" stroke-linecap="round"/><line x1="15.33" y1="15.33" x2="10.03" y2="10.03" stroke="#E3A878" stroke-width="2.6" stroke-linecap="round"/><circle cx="27" cy="27" r="16" fill="#EBB585"/><circle cx="21.25" cy="24.25" r="2.25" fill="#8A5A34"/><circle cx="32.25" cy="24.25" r="2.25" fill="#8A5A34"/><ellipse cx="19" cy="30" rx="3" ry="2" fill="#E39A6A"/><ellipse cx="35" cy="30" rx="3" ry="2" fill="#E39A6A"/><path d="M22 27 Q27 33 32 27" fill="none" stroke="#8A5A34" stroke-width="2" stroke-linecap="round"/></svg></span>
            <div style="text-align:center;"><h1 style="font-size:24px;font-weight:600;margin:0 0 6px;letter-spacing:-0.02em;">모임에 합류하기</h1><div style="font-size:14px;color:#6E6A63;line-height:1.5;">생년월일을 넣으면 케미 보드에 함께해요</div></div>
          </div>
        </div>
        <div style="padding:22px 24px 26px;display:flex;flex-direction:column;gap:18px;">
          <div style="display:flex;align-items:center;justify-content:center;gap:8px;font-size:12px;color:#A6A199;"><span style="width:5px;height:5px;border-radius:50%;background:#C9A14B;flex:none;"></span>이 방은 6시간 뒤 자동으로 사라져요 · 짧게만 열려요</div>
          <div>
            <div style="font-size:13px;color:#6E6A63;margin-bottom:9px;">참여 코드</div>
            <div style="background:#FFFFFF;border:1.5px solid #ECE8E1;border-radius:18px;padding:16px 20px;display:flex;justify-content:center;gap:12px;">
              <span style="font-family:ui-monospace,Menlo,monospace;font-size:30px;font-weight:500;letter-spacing:0.12em;color:#2B2A28;">4 8 2 6</span><span style="font-family:ui-monospace,Menlo,monospace;font-size:30px;font-weight:500;letter-spacing:0.12em;color:#CFC8BC;">1 9</span>
            </div>
          </div>
          <div>
            <div style="font-size:13px;color:#6E6A63;margin-bottom:9px;">생년월일</div>
            <div style="background:#FFFFFF;border:1.5px solid #5A6BC4;border-radius:18px;padding:18px 20px;display:flex;align-items:baseline;gap:8px;">
              <span style="font-size:30px;font-weight:300;letter-spacing:0.02em;">1997.03.15</span>
              <span style="font-size:13px;color:#A6A199;margin-left:auto;">수정</span>
            </div>
          </div>
          <div>
            <div style="font-size:13px;color:#6E6A63;margin-bottom:9px;">부를 이름 <span style="color:#A6A199;">(선택)</span></div>
            <div style="background:#FFFFFF;border:1px solid #ECE8E1;border-radius:18px;padding:15px 20px;display:flex;align-items:center;">
              <span style="font-size:16px;flex:1;">민수</span><span style="font-size:13px;color:#A6A199;">닉네임</span>
            </div>
          </div>
          <div style="display:flex;flex-direction:column;gap:14px;margin-top:4px;">
            <div style="font-size:12px;color:#A6A199;text-align:center;">생년월일은 케미 계산에만 쓰고, 다른 사람에겐 이름·점수만 보여요</div>
            <button style="width:100%;background:#5A6BC4;border:none;color:#fff;font-size:16px;font-weight:600;padding:17px;border-radius:999px;cursor:pointer;">합류하기</button>
          </div>
        </div>
      </div>`;
}
