// R3 개정3 묶음2 step1 정적 이식 — 컴프 4d People · 상세(민수) 아트보드 목업 그대로(로직 0·기존 코드 참조 0).
// SOURCE(byte-verbatim): _comp-import/live-Yeona-Redesign.dc.html L736-769
// t() 키 추출·엔진 슬롯 바인딩·로직 연결은 R3 step3(승인 후).
export function peopleDetailStaticHtml() {
  return `      <div style="width:430px;flex:none;background:#FBFAF7;border:1px solid #DED9D0;border-radius:34px;overflow:hidden;display:flex;flex-direction:column;color:#2B2A28;">
        <div style="padding:32px 24px 4px;display:flex;align-items:center;justify-content:space-between;"><span style="font-size:24px;color:#6E6A63;line-height:1;">‹</span><span style="font-size:13px;color:#6E6A63;">사람</span><span style="font-size:18px;color:#A6A199;">⋯</span></div>
        <div style="padding:12px 24px 28px;display:flex;flex-direction:column;gap:20px;">
          <div style="display:flex;align-items:center;gap:14px;"><div style="width:56px;height:56px;border-radius:50%;background:#E3F1EC;color:#4F9A86;display:flex;align-items:center;justify-content:center;font-size:22px;font-weight:600;">민</div><div><div style="font-size:22px;font-weight:600;">민수</div><div style="font-size:13px;color:#6E6A63;margin-top:2px;">친구 · 말띠</div></div></div>
          <div style="background:#FFFFFF;border:1px solid #ECE8E1;border-radius:20px;padding:20px;display:flex;flex-direction:column;gap:16px;">
            <div style="display:flex;align-items:center;justify-content:space-between;"><span style="font-size:14px;color:#6E6A63;">오늘 신호</span><div style="display:flex;align-items:baseline;gap:7px;"><span style="width:9px;height:9px;border-radius:50%;background:#4F9A86;"></span><span style="font-size:36px;font-weight:300;line-height:1;">82</span></div></div>
            <div style="background:#E3F1EC;border-radius:16px;padding:14px 16px;display:flex;align-items:center;gap:12px;"><span style="font-size:14px;flex:1;line-height:1.5;">커피 한잔 하자고 먼저 연락해봐요</span><button style="border:1px solid #C5E0D5;background:#FFFFFF;color:#4F9A86;font-size:13px;font-weight:600;padding:8px 15px;border-radius:999px;cursor:pointer;flex:none;">복사</button></div>
          </div>
          <div style="background:#FFFFFF;border:1px solid #ECE8E1;border-radius:20px;padding:20px;">
            <div style="display:flex;align-items:center;justify-content:space-between;margin-bottom:6px;"><span style="font-size:15px;font-weight:600;">7일 케미</span><span style="font-size:12.5px;color:#4F9A86;font-weight:600;">이번 주 상승세</span></div>
            <svg width="100%" height="76" viewBox="0 0 340 76" preserveAspectRatio="none" style="overflow:visible;">
              <polyline points="20,47 70,50 120,41 170,32 220,35 270,25 320,14" fill="none" stroke="#4F9A86" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"/>
              <circle cx="20" cy="47" r="3" fill="#FFFFFF" stroke="#4F9A86" stroke-width="2"/><circle cx="70" cy="50" r="3" fill="#FFFFFF" stroke="#4F9A86" stroke-width="2"/><circle cx="120" cy="41" r="3" fill="#FFFFFF" stroke="#4F9A86" stroke-width="2"/><circle cx="170" cy="32" r="3" fill="#FFFFFF" stroke="#4F9A86" stroke-width="2"/><circle cx="220" cy="35" r="3" fill="#FFFFFF" stroke="#4F9A86" stroke-width="2"/><circle cx="270" cy="25" r="3" fill="#FFFFFF" stroke="#4F9A86" stroke-width="2"/><circle cx="320" cy="14" r="5" fill="#4F9A86"/>
              <text x="320" y="8" font-size="10" fill="#4F9A86" text-anchor="middle" font-weight="700" font-family="Noto Sans KR">82</text>
            </svg>
            <div style="display:flex;justify-content:space-between;font-size:10px;color:#A6A199;margin-top:8px;"><span>목</span><span>금</span><span>토</span><span>일</span><span>월</span><span>화</span><span style="color:#4F9A86;font-weight:600;">오늘</span></div>
          </div>
          <div style="background:#FFFFFF;border:1px solid #ECE8E1;border-radius:20px;padding:20px;">
            <div style="font-size:15px;font-weight:600;margin-bottom:16px;">함께한 모임</div>
            <div style="display:flex;flex-direction:column;gap:14px;">
              <div style="display:flex;align-items:center;gap:14px;"><span style="width:11px;height:11px;border-radius:50%;background:#4F9A86;flex:none;"></span><span style="font-size:14px;flex:1;">홍대 5명 모임</span><span style="font-size:13px;color:#A6A199;">6.28 · 케미 88</span></div>
              <div style="display:flex;align-items:center;gap:14px;"><span style="width:11px;height:11px;border-radius:50%;background:#C9A14B;flex:none;"></span><span style="font-size:14px;flex:1;">강남 저녁</span><span style="font-size:13px;color:#A6A199;">5.12 · 케미 72</span></div>
            </div>
          </div>
          <div style="background:#E6F0E2;border-radius:18px;padding:16px 18px;display:flex;align-items:center;gap:12px;">
            <span style="position:relative;width:24px;height:24px;flex:none;display:inline-block;"><span style="position:absolute;left:11px;top:9px;width:2px;height:13px;background:#4F9A86;border-radius:2px;"></span><span style="position:absolute;left:2px;top:7px;width:10px;height:7px;border-radius:0 10px 0 10px;background:#7FB89F;transform:rotate(-8deg);"></span><span style="position:absolute;left:12px;top:5px;width:10px;height:7px;border-radius:10px 0 10px 0;background:#4F9A86;transform:rotate(8deg);"></span></span>
            <span style="font-size:14px;color:#4A5942;flex:1;line-height:1.5;">생년을 알면 <b>띠 케미</b>가 열려요</span>
          </div>
          <div style="display:flex;gap:12px;">
            <button style="flex:1;background:#5A6BC4;border:none;color:#fff;font-size:15px;font-weight:600;padding:15px;border-radius:999px;cursor:pointer;">궁합 보기</button>
            <button style="flex:1;background:#FFFFFF;border:1px solid #ECE8E1;color:#2B2A28;font-size:15px;font-weight:600;padding:15px;border-radius:999px;cursor:pointer;">리포트 보기</button>
          </div>
        </div>
      </div>
`;
}
