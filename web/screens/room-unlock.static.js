export function roomUnlockStaticHtml() {
  return `<div style="width:430px;flex:none;background:#FBFAF7;border:1px solid #DED9D0;border-radius:34px;overflow:hidden;display:flex;flex-direction:column;color:#2B2A28;">
        <div style="background:linear-gradient(#F8E3EA,rgba(248,227,234,0));padding:30px 24px 6px;">
          <div style="display:flex;align-items:center;justify-content:space-between;"><span style="font-size:24px;color:#6E6A63;line-height:1;">‹</span><span style="font-size:13px;color:#6E6A63;">오늘 소개팅 궁합</span><span style="font-size:13px;color:#5A6BC4;font-weight:600;">공유</span></div>
        </div>
        <div style="padding:8px 24px 26px;display:flex;flex-direction:column;gap:18px;">
          <div style="display:inline-flex;align-self:center;align-items:center;gap:8px;background:#E3F1EC;color:#4F9A86;font-size:13px;font-weight:600;padding:8px 16px;border-radius:999px;"><span style="width:16px;height:16px;border-radius:50%;background:#4F9A86;display:inline-flex;align-items:center;justify-content:center;"><span style="width:6px;height:3px;border-left:2px solid #fff;border-bottom:2px solid #fff;transform:rotate(-45deg);margin-top:-1px;"></span></span>둘의 케미가 완성됐어요!</div>
          <!-- 페어 마스코트 + 점수 -->
          <div style="display:flex;flex-direction:column;align-items:center;gap:10px;">
            <span style="position:relative;width:132px;height:74px;display:inline-block;">
              <span style="position:absolute;left:6px;top:12px;width:56px;height:56px;display:inline-block;"><svg viewBox="0 0 54 54" width="56" height="56"><rect x="46" y="0" width="8" height="8" rx="1.5" transform="rotate(45 50 4)" fill="#C9A14B"/><circle cx="26" cy="28" r="21" fill="#C6BAE7"/><path d="M16 25 Q20 30 24 25" fill="none" stroke="#5B5570" stroke-width="2" stroke-linecap="round"/><path d="M30 25 Q34 30 38 25" fill="none" stroke="#5B5570" stroke-width="2" stroke-linecap="round"/><ellipse cx="15.5" cy="33" rx="3.5" ry="2" fill="#E7ADC3"/><ellipse cx="38.5" cy="33" rx="3.5" ry="2" fill="#E7ADC3"/><path d="M22 33 Q26 38 30 33" fill="none" stroke="#5B5570" stroke-width="2" stroke-linecap="round"/></svg></span>
              <span style="position:absolute;right:6px;top:8px;width:60px;height:60px;display:inline-block;"><svg viewBox="0 0 54 54" width="60" height="60"><circle cx="25" cy="4" r="3" fill="#EBACC2"/><circle cx="29" cy="4" r="3" fill="#EBACC2"/><rect x="24" y="4" width="6" height="6" rx="1" transform="rotate(45 27 7)" fill="#EBACC2"/><circle cx="27" cy="32" r="20" fill="#EBACC2"/><circle cx="19.5" cy="30.5" r="2.5" fill="#8A4A5C"/><circle cx="34.5" cy="30.5" r="2.5" fill="#8A4A5C"/><ellipse cx="15" cy="35.5" rx="4" ry="2.5" fill="#DE8AA6"/><ellipse cx="39" cy="35.5" rx="4" ry="2.5" fill="#DE8AA6"/><path d="M23 36 Q27 40 31 36" fill="none" stroke="#8A4A5C" stroke-width="2" stroke-linecap="round"/></svg></span>
              <span style="position:absolute;left:60px;top:34px;color:#D98BA6;font-size:16px;">♥</span>
            </span>
            <div style="font-size:13px;color:#6E6A63;">나 <span style="color:#D98BA6;">♥</span> 지현</div>
            <div style="display:flex;align-items:baseline;gap:10px;"><span style="width:10px;height:10px;border-radius:50%;background:#4F9A86;"></span><span style="font-size:52px;font-weight:300;line-height:1;">86</span><span style="font-size:15px;color:#6E6A63;">설레는 케미</span></div>
          </div>
          <p style="margin:0;font-size:15px;line-height:1.6;text-align:center;color:#2B2A28;">오늘은 먼저 말 걸기 좋은 날 — 취향이 겹치는 대화로 시작해봐요</p>
          <!-- 케미 5축 -->
          <div style="background:#FFFFFF;border:1px solid #ECE8E1;border-radius:20px;padding:20px;">
            <div style="font-size:15px;font-weight:600;margin-bottom:16px;">케미 5축</div>
            <div style="display:flex;flex-direction:column;gap:12px;">
              <div style="display:flex;align-items:center;gap:12px;"><span style="font-size:13px;color:#6E6A63;width:44px;">대화</span><span style="flex:1;height:7px;background:#F3F1EC;border-radius:999px;position:relative;overflow:hidden;"><span style="position:absolute;left:0;top:0;bottom:0;width:90%;background:#4F9A86;border-radius:999px;"></span></span></div>
              <div style="display:flex;align-items:center;gap:12px;"><span style="font-size:13px;color:#6E6A63;width:44px;">취향</span><span style="flex:1;height:7px;background:#F3F1EC;border-radius:999px;position:relative;overflow:hidden;"><span style="position:absolute;left:0;top:0;bottom:0;width:82%;background:#4F9A86;border-radius:999px;"></span></span></div>
              <div style="display:flex;align-items:center;gap:12px;"><span style="font-size:13px;color:#6E6A63;width:44px;">에너지</span><span style="flex:1;height:7px;background:#F3F1EC;border-radius:999px;position:relative;overflow:hidden;"><span style="position:absolute;left:0;top:0;bottom:0;width:74%;background:#C9A14B;border-radius:999px;"></span></span></div>
              <div style="display:flex;align-items:center;gap:12px;"><span style="font-size:13px;color:#6E6A63;width:44px;">가치관</span><span style="flex:1;height:7px;background:#F3F1EC;border-radius:999px;position:relative;overflow:hidden;"><span style="position:absolute;left:0;top:0;bottom:0;width:68%;background:#C9A14B;border-radius:999px;"></span></span></div>
              <div style="display:flex;align-items:center;gap:12px;"><span style="font-size:13px;color:#6E6A63;width:44px;">거리감</span><span style="flex:1;height:7px;background:#F3F1EC;border-radius:999px;position:relative;overflow:hidden;"><span style="position:absolute;left:0;top:0;bottom:0;width:78%;background:#4F9A86;border-radius:999px;"></span></span></div>
            </div>
          </div>
          <!-- 첫 문장 추천 -->
          <div style="background:#F8E3EA;border-radius:18px;padding:16px 18px;display:flex;align-items:center;gap:12px;">
            <div style="flex:1;"><div style="font-size:12px;color:#B5738A;font-weight:600;margin-bottom:3px;">첫 문장 추천</div><div style="font-size:14.5px;font-weight:500;line-height:1.4;">주말엔 보통 뭐 하면서 쉬세요?</div></div>
            <button style="border:1px solid #E6C2CE;background:#FFFFFF;color:#B5738A;font-size:13px;font-weight:600;padding:9px 15px;border-radius:999px;cursor:pointer;flex:none;">복사</button>
          </div>
        </div>
      </div>`;
}
