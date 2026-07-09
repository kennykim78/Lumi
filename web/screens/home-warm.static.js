// R3 개정3 묶음2 step1 정적 이식 — 컴프 2a 홈 · 캐릭터 적용(관계 모드) 아트보드 목업 그대로(로직 0·기존 코드 참조 0).
// SOURCE(byte-verbatim): _comp-import/live-Yeona-Redesign.dc.html L1132-1238
// t() 키 추출·엔진 슬롯 바인딩·로직 연결은 R3 step3(승인 후).
export function homeWarmStaticHtml() {
  return `      <div style="width:430px;flex:none;background:#FBFAF7;border:1px solid #DED9D0;border-radius:34px;overflow:hidden;display:flex;flex-direction:column;color:#2B2A28;">
        <div style="position:relative;padding:34px 24px 0;display:flex;justify-content:space-between;align-items:center;">
          <span style="position:absolute;left:120px;top:30px;width:5px;height:5px;background:#C9A14B;transform:rotate(45deg);border-radius:1px;opacity:.5;"></span>
          <span style="position:absolute;left:150px;top:44px;width:3px;height:3px;background:#B98BB0;transform:rotate(45deg);border-radius:1px;opacity:.5;"></span>
          <span style="font-size:14px;color:#6E6A63;">민수님, 수요일이에요</span>
          <span style="font-size:17px;font-weight:600;letter-spacing:-0.02em;color:#2B2A28;display:inline-flex;align-items:center;">ye<span style="width:10px;height:10px;margin:0 1px;border-radius:50%;border:1.5px solid #2B2A28;box-shadow:inset -2.6px 0 0 #2B2A28;display:inline-block;"></span>na</span>
        </div>
        <div style="padding:20px 24px 26px;display:flex;flex-direction:column;gap:26px;">

          <!-- 1. 케미보드 (대표) -->
          <a href="#" style="display:block;background:linear-gradient(140deg,#FBECD9,#F5DCC0);border:1px solid #EBD3B4;border-radius:26px;padding:22px;color:inherit;position:relative;overflow:hidden;">
            <span style="position:absolute;right:26px;top:20px;width:6px;height:6px;background:#C9843F;transform:rotate(45deg);border-radius:1px;opacity:.5;"></span>
            <span style="position:absolute;right:60px;top:34px;width:4px;height:4px;background:#C9843F;transform:rotate(45deg);border-radius:1px;opacity:.4;"></span>
            <div style="display:flex;align-items:center;gap:16px;">
              <span style="width:66px;height:66px;flex:none;display:flex;align-items:center;justify-content:center;"><span style="position:relative;width:60px;height:60px;display:inline-block;"><span style="position:absolute;left:3px;top:3px;width:54px;height:54px;border-radius:50%;background:repeating-conic-gradient(#E3A878 0deg 14deg,transparent 14deg 45deg);"></span><span style="position:absolute;left:12px;top:12px;width:36px;height:36px;border-radius:50%;background:#EBB585;"></span><span style="position:absolute;left:21px;top:25px;width:5px;height:5px;border-radius:50%;background:#8A5A34;"></span><span style="position:absolute;left:34px;top:25px;width:5px;height:5px;border-radius:50%;background:#8A5A34;"></span><span style="position:absolute;left:24px;top:30px;width:12px;height:7px;border-bottom:2.5px solid #8A5A34;border-radius:0 0 12px 12px;"></span><span style="position:absolute;left:17px;top:31px;width:7px;height:5px;border-radius:50%;background:#E39A6A;"></span><span style="position:absolute;left:36px;top:31px;width:7px;height:5px;border-radius:50%;background:#E39A6A;"></span></span></span>
              <div style="flex:1;">
                <div style="font-size:12px;color:#B0803F;font-weight:700;letter-spacing:0.03em;margin-bottom:4px;">다같이 · 지금 인기</div>
                <div style="font-size:23px;font-weight:700;letter-spacing:-0.02em;line-height:1.2;">케미 보드</div>
                <div style="font-size:13px;color:#8A6A3C;margin-top:5px;line-height:1.5;">방을 만들고 코드·QR로 친구들을 불러요</div>
              </div>
            </div>
            <div style="margin-top:18px;display:flex;align-items:center;gap:10px;">
              <span style="flex:1;background:#C9843F;color:#fff;text-align:center;font-size:15px;font-weight:600;padding:13px;border-radius:999px;">방 만들기</span>
              <span style="background:#FFFFFF;color:#B0803F;font-size:14px;font-weight:600;padding:13px 18px;border-radius:999px;border:1px solid #EBD3B4;">코드 입력</span>
            </div>
          </a>

          <!-- 2. 카테고리 버튼 -->
          <div style="display:flex;flex-direction:column;gap:12px;">
            <div style="font-size:14px;color:#6E6A63;padding-left:2px;">오늘은 어떤 걸 볼까요?</div>
            <div style="display:grid;grid-template-columns:repeat(4,1fr);gap:10px;">
              <a href="#" style="background:#EDEAF7;border-radius:18px;padding:14px 4px 12px;display:flex;flex-direction:column;align-items:center;gap:9px;color:inherit;">
                <span style="position:relative;width:44px;height:44px;flex:none;display:inline-block;"><span style="position:absolute;right:0;top:0;width:7px;height:7px;background:#C9A14B;border-radius:2px;transform:rotate(45deg);"></span><span style="position:absolute;left:4px;top:6px;width:34px;height:34px;border-radius:50%;background:#C6BAE7;"></span><span style="position:absolute;left:13px;top:20px;width:6px;height:4px;border-bottom:2px solid #5B5570;border-radius:0 0 8px 8px;"></span><span style="position:absolute;left:24px;top:20px;width:6px;height:4px;border-bottom:2px solid #5B5570;border-radius:0 0 8px 8px;"></span><span style="position:absolute;left:10px;top:25px;width:6px;height:3px;border-radius:50%;background:#E7ADC3;"></span><span style="position:absolute;left:28px;top:25px;width:6px;height:3px;border-radius:50%;background:#E7ADC3;"></span><span style="position:absolute;left:18px;top:26px;width:6px;height:4px;border-bottom:2px solid #5B5570;border-radius:0 0 8px 8px;"></span></span>
                <span style="font-size:12.5px;font-weight:600;">오늘</span>
              </a>
              <a href="#" style="background:#E6F0E2;border-radius:18px;padding:14px 4px 12px;display:flex;flex-direction:column;align-items:center;gap:9px;color:inherit;">
                <span style="position:relative;width:44px;height:44px;flex:none;display:inline-block;"><span style="position:absolute;left:3px;top:17px;width:38px;height:20px;border-radius:12px;background:#B7D1AB;"></span><span style="position:absolute;left:6px;top:10px;width:18px;height:18px;border-radius:50%;background:#B7D1AB;"></span><span style="position:absolute;left:21px;top:8px;width:20px;height:20px;border-radius:50%;background:#B7D1AB;"></span><span style="position:absolute;left:15px;top:21px;width:4px;height:4px;border-radius:50%;background:#4A5942;"></span><span style="position:absolute;left:26px;top:21px;width:4px;height:4px;border-radius:50%;background:#4A5942;"></span><span style="position:absolute;left:19px;top:25px;width:8px;height:4px;border-bottom:2px solid #4A5942;border-radius:0 0 8px 8px;"></span></span>
                <span style="font-size:12.5px;font-weight:600;">친구</span>
              </a>
              <a href="#" style="background:#F8E3EA;border-radius:18px;padding:14px 4px 12px;display:flex;flex-direction:column;align-items:center;gap:9px;color:inherit;">
                <span style="position:relative;width:44px;height:44px;flex:none;display:inline-block;"><span style="position:absolute;left:17px;top:0;width:5px;height:5px;border-radius:50%;background:#D98BA6;"></span><span style="position:absolute;left:21px;top:0;width:5px;height:5px;border-radius:50%;background:#D98BA6;"></span><span style="position:absolute;left:19px;top:3px;width:5px;height:5px;background:#D98BA6;transform:rotate(45deg);"></span><span style="position:absolute;left:5px;top:9px;width:33px;height:33px;border-radius:50%;background:#EBACC2;"></span><span style="position:absolute;left:14px;top:22px;width:4px;height:4px;border-radius:50%;background:#8A4A5C;"></span><span style="position:absolute;left:26px;top:22px;width:4px;height:4px;border-radius:50%;background:#8A4A5C;"></span><span style="position:absolute;left:9px;top:26px;width:7px;height:4px;border-radius:50%;background:#DE8AA6;"></span><span style="position:absolute;left:28px;top:26px;width:7px;height:4px;border-radius:50%;background:#DE8AA6;"></span><span style="position:absolute;left:18px;top:29px;width:7px;height:4px;border-bottom:2px solid #8A4A5C;border-radius:0 0 8px 8px;"></span></span>
                <span style="font-size:12.5px;font-weight:600;">소개팅</span>
              </a>
              <a href="#" style="background:#E5E8F1;border-radius:18px;padding:14px 4px 12px;display:flex;flex-direction:column;align-items:center;gap:9px;color:inherit;">
                <span style="position:relative;width:44px;height:44px;flex:none;display:inline-block;"><span style="position:absolute;left:21px;top:1px;width:2px;height:7px;background:#9AA3BD;"></span><span style="position:absolute;left:18px;top:0;width:7px;height:7px;border-radius:50%;background:#C9A14B;"></span><span style="position:absolute;left:6px;top:9px;width:32px;height:32px;border-radius:11px;background:#ABB4CB;"></span><span style="position:absolute;left:15px;top:21px;width:4px;height:4px;border-radius:50%;background:#3E465C;"></span><span style="position:absolute;left:26px;top:21px;width:4px;height:4px;border-radius:50%;background:#3E465C;"></span><span style="position:absolute;left:18px;top:29px;width:9px;height:2px;border-radius:2px;background:#3E465C;"></span></span>
                <span style="font-size:12.5px;font-weight:600;">회의</span>
              </a>
            </div>
          </div>

          <!-- 3. 오늘의 사람 (부가) -->
          <div style="display:flex;flex-direction:column;gap:12px;">
            <div style="display:flex;align-items:center;justify-content:space-between;padding:0 2px;">
              <span style="font-size:16px;font-weight:600;">오늘의 사람</span>
              <span style="font-size:13px;color:#A6A199;">더보기 ›</span>
            </div>
            <div style="display:flex;gap:12px;overflow-x:auto;padding:2px 0 6px;">
              <div style="flex:0 0 156px;background:#FFFFFF;border:1px solid #ECE8E1;border-radius:20px;overflow:hidden;">
                <div style="height:6px;background:#4F9A86;"></div>
                <div style="padding:16px;display:flex;flex-direction:column;gap:12px;">
                  <div style="display:flex;align-items:center;justify-content:space-between;">
                    <div style="width:44px;height:44px;border-radius:50%;background:#E3F1EC;color:#4F9A86;display:flex;align-items:center;justify-content:center;font-size:17px;font-weight:600;">민</div>
                    <div style="display:flex;align-items:baseline;gap:5px;"><span style="width:8px;height:8px;border-radius:50%;background:#4F9A86;display:inline-block;"></span><span style="font-size:34px;font-weight:300;line-height:1;">82</span></div>
                  </div>
                  <div><div style="font-size:16px;font-weight:600;">민수</div><div style="font-size:12.5px;color:#6E6A63;line-height:1.45;margin-top:4px;">커피 한잔 하자고 먼저 연락해봐요</div></div>
                </div>
              </div>
              <div style="flex:0 0 156px;background:#FFFFFF;border:1px solid #ECE8E1;border-radius:20px;overflow:hidden;">
                <div style="height:6px;background:#C9A14B;"></div>
                <div style="padding:16px;display:flex;flex-direction:column;gap:12px;">
                  <div style="display:flex;align-items:center;justify-content:space-between;">
                    <div style="width:44px;height:44px;border-radius:50%;background:#F6EFDD;color:#C9A14B;display:flex;align-items:center;justify-content:center;font-size:17px;font-weight:600;">지</div>
                    <div style="display:flex;align-items:baseline;gap:5px;"><span style="width:8px;height:8px;border-radius:50%;background:#C9A14B;display:inline-block;"></span><span style="font-size:34px;font-weight:300;line-height:1;">58</span></div>
                  </div>
                  <div><div style="font-size:16px;font-weight:600;">지훈</div><div style="font-size:12.5px;color:#6E6A63;line-height:1.45;margin-top:4px;">가볍게 인사만 해도 좋은 날</div></div>
                </div>
              </div>
              <div style="flex:0 0 156px;background:#FFFFFF;border:1px solid #ECE8E1;border-radius:20px;overflow:hidden;">
                <div style="height:6px;background:#B98BB0;"></div>
                <div style="padding:16px;display:flex;flex-direction:column;gap:12px;">
                  <div style="display:flex;align-items:center;justify-content:space-between;">
                    <div style="width:44px;height:44px;border-radius:50%;background:#F2E8F0;color:#B98BB0;display:flex;align-items:center;justify-content:center;font-size:17px;font-weight:600;">수</div>
                    <div style="display:flex;align-items:baseline;gap:5px;"><span style="width:8px;height:8px;border-radius:50%;background:#B98BB0;display:inline-block;"></span><span style="font-size:34px;font-weight:300;line-height:1;">34</span></div>
                  </div>
                  <div><div style="font-size:16px;font-weight:600;">수진</div><div style="font-size:12.5px;color:#6E6A63;line-height:1.45;margin-top:4px;">오늘은 각자의 하루, 내일이 좋아요</div></div>
                </div>
              </div>
            </div>
          </div>

          <!-- 4. 지난 모임 (히스토리) -->
          <div style="display:flex;flex-direction:column;gap:12px;">
            <div style="font-size:16px;font-weight:600;padding:0 2px;">지난 모임</div>
            <div style="background:#FFFFFF;border:1px solid #ECE8E1;border-radius:18px;padding:15px 18px;display:flex;align-items:center;gap:14px;">
              <div style="width:40px;height:40px;border-radius:12px;background:#F9E8D6;display:flex;align-items:center;justify-content:center;"><span style="position:relative;width:26px;height:26px;display:inline-block;"><span style="position:absolute;left:1px;top:1px;width:24px;height:24px;border-radius:50%;background:repeating-conic-gradient(#E3A878 0deg 14deg,transparent 14deg 45deg);"></span><span style="position:absolute;left:6px;top:6px;width:14px;height:14px;border-radius:50%;background:#EBB585;"></span></span></div>
              <div style="flex:1;"><div style="font-size:15px;font-weight:600;">홍대 5명 모임</div><div style="font-size:12.5px;color:#A6A199;margin-top:2px;">6월 28일 · 케미 88</div></div>
              <span style="color:#A6A199;font-size:18px;">›</span>
            </div>
          </div>

        </div>
        <div style="margin-top:auto;display:flex;justify-content:space-around;align-items:flex-end;padding:14px 24px 24px;border-top:1px solid #ECE8E1;">
          <div style="display:flex;flex-direction:column;align-items:center;gap:6px;"><span style="width:20px;height:20px;border-radius:50%;border:1.6px solid #2B2A28;box-shadow:inset -5px 0 0 #2B2A28;"></span><span style="font-size:11px;color:#2B2A28;font-weight:600;">홈</span></div>
          <div style="display:flex;flex-direction:column;align-items:center;gap:6px;"><span style="position:relative;width:22px;height:16px;display:inline-block;"><span style="position:absolute;left:1px;top:2px;width:11px;height:11px;border-radius:50%;border:1.6px solid #A6A199;"></span><span style="position:absolute;right:1px;top:2px;width:11px;height:11px;border-radius:50%;border:1.6px solid #A6A199;background:#FBFAF7;"></span></span><span style="font-size:11px;color:#A6A199;">사람</span></div>
          <div style="display:flex;flex-direction:column;align-items:center;gap:6px;"><span style="display:flex;flex-direction:column;gap:3.5px;width:19px;"><span style="height:1.7px;background:#A6A199;border-radius:2px;"></span><span style="height:1.7px;background:#A6A199;border-radius:2px;width:13px;"></span><span style="height:1.7px;background:#A6A199;border-radius:2px;"></span></span><span style="font-size:11px;color:#A6A199;">설정</span></div>
        </div>
      </div>
`;
}
