export function dailyPeopleEmptyStaticHtml() {
  return `<div style="width:430px;flex:none;background:#FBFAF7;border:1px solid #DED9D0;border-radius:34px;overflow:hidden;display:flex;flex-direction:column;color:#2B2A28;">
        <div style="background:linear-gradient(#EDEAF7,rgba(237,234,247,0));padding:32px 24px 6px;">
          <div style="display:flex;align-items:center;justify-content:space-between;"><span style="font-size:24px;color:#6E6A63;line-height:1;">‹</span><span style="font-size:13px;color:#6E6A63;">오늘</span><span style="width:18px;"></span></div>
        </div>
        <div style="padding:14px 24px 28px;display:flex;flex-direction:column;gap:18px;">
          <div style="font-size:15px;font-weight:600;">오늘 잘 맞는 사람</div>
          <div style="background:#FFFFFF;border:1px solid #ECE8E1;border-radius:22px;padding:32px 24px;display:flex;flex-direction:column;align-items:center;gap:18px;text-align:center;">
            <span style="position:relative;width:70px;height:70px;display:inline-block;">
              <svg viewBox="0 0 54 54" width="70" height="70"><rect x="46" y="0" width="8" height="8" rx="1.5" transform="rotate(45 50 4)" fill="#C9A14B"/><circle cx="26" cy="28" r="21" fill="#C6BAE7"/><path d="M16 25 Q20 30 24 25" fill="none" stroke="#5B5570" stroke-width="2" stroke-linecap="round"/><path d="M30 25 Q34 30 38 25" fill="none" stroke="#5B5570" stroke-width="2" stroke-linecap="round"/><ellipse cx="15.5" cy="33" rx="3.5" ry="2" fill="#E7ADC3"/><ellipse cx="38.5" cy="33" rx="3.5" ry="2" fill="#E7ADC3"/><path d="M22 33 Q26 38 30 33" fill="none" stroke="#5B5570" stroke-width="2" stroke-linecap="round"/></svg>
              <span style="position:absolute;right:-4px;bottom:2px;width:22px;height:22px;border-radius:50%;background:#FFFFFF;border:1px solid #ECE8E1;display:inline-flex;align-items:center;justify-content:center;color:#A6A199;font-size:15px;font-weight:300;">+</span>
            </span>
            <div style="font-size:15px;color:#6E6A63;line-height:1.55;">생년월일을 넣으면<br>오늘 가장 잘 맞는 사람을 알려드려요</div>
            <button style="background:#5A6BC4;border:none;color:#fff;font-size:15px;font-weight:600;padding:14px 26px;border-radius:999px;cursor:pointer;">내 생일 넣기</button>
          </div>
          <div style="display:flex;align-items:center;gap:8px;font-size:12px;color:#A6A199;justify-content:center;"><span style="width:5px;height:5px;border-radius:50%;background:#C6BAE7;flex:none;"></span>한 명 더 저장하면 매일 케미 순위가 열려요</div>
        </div>
      </div>`;
}
