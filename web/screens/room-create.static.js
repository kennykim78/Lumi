export function roomCreateStaticHtml() {
  return `<div style="background:var(--color-bg);display:flex;flex-direction:column;color:var(--color-text);">
        <div style="background:linear-gradient(var(--situation-party),rgba(249,232,214,0));padding:32px 24px 6px;">
          <div style="display:flex;align-items:center;justify-content:space-between;"><span style="font-size:24px;color:var(--color-text-muted);line-height:1;">‹</span><span style="font-size:13px;color:var(--color-text-muted);">케미 보드</span><span style="width:18px;"></span></div>
          <div style="display:flex;flex-direction:column;align-items:center;gap:12px;margin-top:6px;">
            <span style="position:relative;width:60px;height:60px;display:inline-block;"><svg viewBox="0 0 54 54" width="60" height="60"><line x1="27" y1="10.5" x2="27" y2="3" stroke="var(--illus-curry-body)" stroke-width="2.6" stroke-linecap="round"/><line x1="38.67" y1="15.33" x2="43.97" y2="10.03" stroke="var(--illus-curry-body)" stroke-width="2.6" stroke-linecap="round"/><line x1="43.5" y1="27" x2="51" y2="27" stroke="var(--illus-curry-body)" stroke-width="2.6" stroke-linecap="round"/><line x1="38.67" y1="38.67" x2="43.97" y2="43.97" stroke="var(--illus-curry-body)" stroke-width="2.6" stroke-linecap="round"/><line x1="27" y1="43.5" x2="27" y2="51" stroke="var(--illus-curry-body)" stroke-width="2.6" stroke-linecap="round"/><line x1="15.33" y1="38.67" x2="10.03" y2="43.97" stroke="var(--illus-curry-body)" stroke-width="2.6" stroke-linecap="round"/><line x1="10.5" y1="27" x2="3" y2="27" stroke="var(--illus-curry-body)" stroke-width="2.6" stroke-linecap="round"/><line x1="15.33" y1="15.33" x2="10.03" y2="10.03" stroke="var(--illus-curry-body)" stroke-width="2.6" stroke-linecap="round"/><circle cx="27" cy="27" r="16" fill="var(--mascot-sun-body)"/><circle cx="21.25" cy="24.25" r="2.25" fill="var(--mascot-sun-ink)"/><circle cx="32.25" cy="24.25" r="2.25" fill="var(--mascot-sun-ink)"/><ellipse cx="19" cy="30" rx="3" ry="2" fill="var(--mascot-sun-cheek)"/><ellipse cx="35" cy="30" rx="3" ry="2" fill="var(--mascot-sun-cheek)"/><path d="M22 27 Q27 33 32 27" fill="none" stroke="var(--mascot-sun-ink)" stroke-width="2" stroke-linecap="round"/></svg></span>
            <div style="text-align:center;"><h1 style="font-size:24px;font-weight:600;margin:0 0 6px;letter-spacing:-0.02em;">케미 보드</h1><div style="font-size:14px;color:var(--color-text-muted);line-height:1.5;">방을 만들고 코드나 QR로 친구들을 불러요</div></div>
          </div>
        </div>
        <div style="padding:22px 24px 26px;display:flex;flex-direction:column;gap:16px;">
          <div style="background:var(--color-surface);border-radius:18px;padding:14px 18px;display:flex;align-items:center;gap:12px;">
            <div style="width:38px;height:38px;border-radius:50%;background:var(--token-mid-bg);color:var(--element-earth);display:flex;align-items:center;justify-content:center;font-size:15px;font-weight:600;">태</div>
            <div style="flex:1;"><div style="font-size:15px;font-weight:600;">나 (호스트)</div><div style="font-size:12px;color:var(--color-text-muted);margin-top:1px;">1994. 07. 22</div></div>
            <span style="font-size:12px;color:var(--element-wood);background:var(--token-good-bg);padding:4px 10px;border-radius:999px;font-weight:600;">내 생일</span>
          </div>
          <div>
            <div style="font-size:13px;color:var(--color-text-muted);margin-bottom:9px;">부를 이름 <span style="color:var(--color-text-faint);">(선택)</span></div>
            <div style="background:var(--color-surface);border-radius:18px;padding:15px 20px;display:flex;align-items:center;"><span style="font-size:16px;flex:1;color:var(--color-text-faint);">닉네임</span></div>
          </div>
          <div style="font-size:12px;color:var(--color-text-faint);text-align:center;">호스트인 나도 케미 보드에 함께해요</div>
          <button style="width:100%;background:var(--color-primary);border:none;color:#fff;font-size:16px;font-weight:600;padding:17px;border-radius:999px;cursor:pointer;">방 만들기</button>
          <div style="text-align:center;font-size:12px;color:var(--color-text-faint);margin-top:2px;">이미 코드를 받았나요?</div>
          <button style="width:100%;background:var(--color-surface);color:var(--color-text);font-size:15px;font-weight:600;padding:14px;border-radius:999px;cursor:pointer;">코드로 합류하기</button>
        </div>
      </div>`;
}
