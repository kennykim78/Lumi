export function roomWaitingStaticHtml() {
  return `<div style="width:430px;flex:none;background:#FBFAF7;border:1px solid #DED9D0;border-radius:34px;overflow:hidden;display:flex;flex-direction:column;color:#2B2A28;">
        <div style="padding:26px 24px 24px;display:flex;flex-direction:column;gap:18px;">
          <!-- 코드 + QR -->
          <div style="background:#FFFFFF;border:1px solid #ECE8E1;border-radius:22px;padding:22px;display:flex;flex-direction:column;align-items:center;gap:14px;">
            <div style="font-size:13px;color:#6E6A63;">참여 코드</div>
            <div style="font-family:ui-monospace,Menlo,monospace;font-size:40px;font-weight:500;letter-spacing:0.16em;line-height:1;">482619</div>
            <div style="background:#FFFFFF;border:1px solid #F1EEE8;border-radius:16px;padding:10px;">
              <svg width="116" height="116" viewBox="0 0 116 116" style="display:block;"><g fill="#2B2A28"><path d="M8 8h30v30h-30z"/><rect x="14" y="14" width="18" height="18" fill="#fff"/><rect x="19" y="19" width="8" height="8"/><path d="M78 8h30v30h-30z"/><rect x="84" y="14" width="18" height="18" fill="#fff"/><rect x="89" y="19" width="8" height="8"/><path d="M8 78h30v30h-30z"/><rect x="14" y="84" width="18" height="18" fill="#fff"/><rect x="19" y="89" width="8" height="8"/><rect x="50" y="10" width="6" height="6"/><rect x="60" y="10" width="6" height="6"/><rect x="50" y="20" width="6" height="6"/><rect x="66" y="24" width="6" height="6"/><rect x="10" y="50" width="6" height="6"/><rect x="20" y="50" width="6" height="6"/><rect x="10" y="62" width="6" height="6"/><rect x="24" y="66" width="6" height="6"/><rect x="50" y="50" width="6" height="6"/><rect x="62" y="50" width="6" height="6"/><rect x="72" y="56" width="6" height="6"/><rect x="88" y="52" width="6" height="6"/><rect x="98" y="60" width="6" height="6"/><rect x="52" y="62" width="6" height="6"/><rect x="60" y="72" width="6" height="6"/><rect x="74" y="72" width="6" height="6"/><rect x="86" y="78" width="6" height="6"/><rect x="98" y="88" width="6" height="6"/><rect x="52" y="86" width="6" height="6"/><rect x="66" y="90" width="6" height="6"/><rect x="78" y="96" width="6" height="6"/><rect x="90" y="98" width="6" height="6"/><rect x="60" y="100" width="6" height="6"/></g></svg>
            </div>
            <button style="width:100%;background:#FFFFFF;border:1px solid #ECE8E1;color:#2B2A28;font-size:14px;font-weight:600;padding:12px;border-radius:999px;cursor:pointer;">초대 링크 공유</button>
            <div style="font-size:12px;color:#A6A199;text-align:center;">친구에게 링크·코드·QR을 공유해 초대하세요<br>이 방은 6시간 뒤 자동으로 사라져요</div>
          </div>
          <!-- 로스터 -->
          <div style="background:#FFFFFF;border:1px solid #ECE8E1;border-radius:20px;padding:18px 20px;">
            <div style="display:flex;align-items:center;justify-content:space-between;margin-bottom:14px;"><span style="font-size:15px;font-weight:600;">지금 모인 사람</span><span style="font-size:12px;color:#96835F;background:#F9E8D6;padding:3px 10px;border-radius:999px;font-weight:600;">3명 합류</span></div>
            <div style="display:flex;flex-direction:column;gap:12px;">
              <div style="display:flex;align-items:center;gap:12px;"><div style="width:38px;height:38px;border-radius:50%;background:#F6EFDD;color:#C9A14B;display:flex;align-items:center;justify-content:center;font-size:15px;font-weight:600;">태</div><span style="font-size:15px;font-weight:500;flex:1;">태호 <span style="font-size:12px;color:#96835F;background:#F9E8D6;padding:2px 8px;border-radius:999px;font-weight:600;margin-left:4px;">호스트</span></span></div>
              <div style="display:flex;align-items:center;gap:12px;"><div style="width:38px;height:38px;border-radius:50%;background:#E3F1EC;color:#4F9A86;display:flex;align-items:center;justify-content:center;font-size:15px;font-weight:600;">민</div><span style="font-size:15px;font-weight:500;flex:1;">민수</span></div>
              <div style="display:flex;align-items:center;gap:12px;"><div style="width:38px;height:38px;border-radius:50%;background:#F2E8F0;color:#B98BB0;display:flex;align-items:center;justify-content:center;font-size:15px;font-weight:600;">예</div><span style="font-size:15px;font-weight:500;flex:1;">예나</span></div>
            </div>
          </div>
          <!-- 친한친구 토글 -->
          <div style="background:#FFFFFF;border:1px solid #ECE8E1;border-radius:18px;padding:14px 18px;display:flex;align-items:center;gap:14px;"><div style="flex:1;"><div style="font-size:15px;font-weight:500;">친한친구 모드</div><div style="font-size:12px;color:#A6A199;margin-top:2px;">켜면 장난스러운 매운맛 카드가 추가돼요</div></div><span style="width:44px;height:26px;border-radius:999px;background:#F3F1EC;position:relative;flex:none;"><span style="position:absolute;left:3px;top:3px;width:20px;height:20px;border-radius:50%;background:#fff;box-shadow:0 1px 2px rgba(0,0,0,0.12);"></span></span></div>
          <button style="width:100%;background:#5A6BC4;border:none;color:#fff;font-size:16px;font-weight:600;padding:17px;border-radius:999px;cursor:pointer;">케미 보드 열기</button>
          <!-- 소환 카드 -->
          <div style="background:#F9E8D6;border-radius:18px;padding:15px 18px;display:flex;align-items:center;gap:12px;">
            <span style="position:relative;width:32px;height:32px;flex:none;display:inline-block;"><svg viewBox="0 0 54 54" width="32" height="32"><line x1="27" y1="10.5" x2="27" y2="3" stroke="#E3A878" stroke-width="3" stroke-linecap="round"/><line x1="38.67" y1="15.33" x2="43.97" y2="10.03" stroke="#E3A878" stroke-width="3" stroke-linecap="round"/><line x1="43.5" y1="27" x2="51" y2="27" stroke="#E3A878" stroke-width="3" stroke-linecap="round"/><line x1="38.67" y1="38.67" x2="43.97" y2="43.97" stroke="#E3A878" stroke-width="3" stroke-linecap="round"/><line x1="27" y1="43.5" x2="27" y2="51" stroke="#E3A878" stroke-width="3" stroke-linecap="round"/><line x1="15.33" y1="38.67" x2="10.03" y2="43.97" stroke="#E3A878" stroke-width="3" stroke-linecap="round"/><line x1="10.5" y1="27" x2="3" y2="27" stroke="#E3A878" stroke-width="3" stroke-linecap="round"/><line x1="15.33" y1="15.33" x2="10.03" y2="10.03" stroke="#E3A878" stroke-width="3" stroke-linecap="round"/><circle cx="27" cy="27" r="16" fill="#EBB585"/><circle cx="21.25" cy="24.25" r="2.25" fill="#8A5A34"/><circle cx="32.25" cy="24.25" r="2.25" fill="#8A5A34"/><path d="M22 28 Q27 33 32 28" fill="none" stroke="#8A5A34" stroke-width="2" stroke-linecap="round"/></svg></span>
            <div style="flex:1;"><div style="font-size:14px;font-weight:600;color:#8A5A34;">아직 안 온 친구 소환하기</div><div style="font-size:12px;color:#96835F;margin-top:2px;">너와 최고 케미는 뱀띠 · 화(火)의 기운</div></div>
            <span style="color:#C9A14B;font-size:17px;">›</span>
          </div>
        </div>
      </div>`;
}
