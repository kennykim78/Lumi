// R3 step1 정적 이식 — 컴프 1d 아트보드 목업 그대로 (로직 0·기존 코드 참조 0).
// SOURCE(byte-verbatim): _comp-import/live-Yeona-Redesign.dc.html L1262-1368
// t() 키 추출·엔진 슬롯 바인딩·로직 연결은 R3 step3(승인 후).
export function todayStaticHtml() {
  return `      <div style="width:430px;flex:none;background:#FBFAF7;border:1px solid #DED9D0;border-radius:34px;overflow:hidden;display:flex;flex-direction:column;color:#2B2A28;">
        <div style="background:linear-gradient(#EDEAF7,rgba(237,234,247,0));padding:32px 24px 10px;">
          <div style="display:flex;align-items:center;justify-content:space-between;">
            <span style="font-size:24px;color:#6E6A63;line-height:1;">‹</span>
            <span style="font-size:13px;color:#6E6A63;">오늘</span>
            <span style="width:16px;"></span>
          </div>
          <div style="display:flex;justify-content:center;margin-top:8px;">
            <span style="position:relative;width:64px;height:64px;flex:none;display:inline-block;"><span style="position:absolute;right:2px;top:2px;width:9px;height:9px;background:#C9A14B;border-radius:2px;transform:rotate(45deg);"></span><span style="position:absolute;left:8px;top:10px;width:48px;height:48px;border-radius:50%;background:#C6BAE7;"></span><span style="position:absolute;left:22px;top:31px;width:9px;height:6px;border-bottom:2px solid #5B5570;border-radius:0 0 10px 10px;"></span><span style="position:absolute;left:37px;top:31px;width:9px;height:6px;border-bottom:2px solid #5B5570;border-radius:0 0 10px 10px;"></span><span style="position:absolute;left:17px;top:38px;width:8px;height:5px;border-radius:50%;background:#E7ADC3;"></span><span style="position:absolute;left:42px;top:38px;width:8px;height:5px;border-radius:50%;background:#E7ADC3;"></span><span style="position:absolute;left:28px;top:40px;width:9px;height:6px;border-bottom:2px solid #5B5570;border-radius:0 0 10px 10px;"></span></span>
          </div>
        </div>
        <div style="padding:12px 24px 28px;display:flex;flex-direction:column;gap:24px;">
          <div>
            <div style="font-size:13px;color:#6E6A63;margin-bottom:10px;">6월 30일 수요일 · 오늘의 흐름</div>
            <h1 style="font-size:27px;font-weight:600;margin:0 0 18px;letter-spacing:-0.02em;line-height:1.3;">오늘은 잔잔하게<br>흐르는 날</h1>
            <div style="display:flex;align-items:baseline;gap:11px;">
              <span style="width:10px;height:10px;border-radius:50%;background:#C9A14B;display:inline-block;"></span>
              <span style="font-size:54px;font-weight:300;line-height:1;">64</span>
              <span style="font-size:14px;color:#A6A199;">/100 · 보통</span>
            </div>
          </div>

          <!-- 오행 밸런스 도넛 -->
          <div style="background:#FFFFFF;border:1px solid #ECE8E1;border-radius:20px;padding:20px;">
            <div style="font-size:15px;font-weight:600;margin-bottom:4px;">오행 밸런스</div>
            <div style="font-size:12.5px;color:#A6A199;margin-bottom:18px;">오늘 기운이 골고루 안정적이에요</div>
            <div style="display:flex;align-items:center;gap:22px;">
              <div style="width:126px;height:126px;border-radius:50%;flex:none;background:conic-gradient(#4F9A86 0 24%,#7FB8A4 24% 42%,#C9A14B 42% 70%,#DDBE7C 70% 84%,#A9C6BC 84% 100%);display:flex;align-items:center;justify-content:center;">
                <div style="width:84px;height:84px;border-radius:50%;background:#FFFFFF;display:flex;flex-direction:column;align-items:center;justify-content:center;"><span style="font-size:11px;color:#A6A199;">균형</span><span style="font-size:15px;font-weight:600;">안정적</span></div>
              </div>
              <div style="flex:1;display:flex;flex-direction:column;gap:9px;">
                <div style="display:flex;align-items:center;gap:9px;"><span style="width:9px;height:9px;border-radius:50%;background:#4F9A86;"></span><span style="font-size:14px;flex:1;">목</span><span style="font-size:14px;color:#6E6A63;">24</span></div>
                <div style="display:flex;align-items:center;gap:9px;"><span style="width:9px;height:9px;border-radius:50%;background:#7FB8A4;"></span><span style="font-size:14px;flex:1;">화</span><span style="font-size:14px;color:#6E6A63;">18</span></div>
                <div style="display:flex;align-items:center;gap:9px;"><span style="width:9px;height:9px;border-radius:50%;background:#C9A14B;"></span><span style="font-size:14px;flex:1;">토</span><span style="font-size:14px;color:#6E6A63;">28</span></div>
                <div style="display:flex;align-items:center;gap:9px;"><span style="width:9px;height:9px;border-radius:50%;background:#DDBE7C;"></span><span style="font-size:14px;flex:1;">금</span><span style="font-size:14px;color:#6E6A63;">14</span></div>
                <div style="display:flex;align-items:center;gap:9px;"><span style="width:9px;height:9px;border-radius:50%;background:#A9C6BC;"></span><span style="font-size:14px;flex:1;">수</span><span style="font-size:14px;color:#6E6A63;">16</span></div>
              </div>
            </div>
          </div>

          <!-- 오늘 만나면 좋을 사람 -->
          <div style="background:#FFFFFF;border:1px solid #ECE8E1;border-radius:20px;padding:20px;display:flex;flex-direction:column;gap:14px;">
            <div style="font-size:15px;font-weight:600;">오늘 만나면 좋을 사람</div>
            <div style="align-self:flex-start;background:#E3F1EC;color:#4F9A86;font-size:13px;font-weight:600;padding:7px 13px;border-radius:999px;">🌙 말띠와 결이 좋아요 (육합)</div>
            <div style="display:flex;align-items:center;gap:12px;">
              <div style="width:40px;height:40px;border-radius:50%;background:#E3F1EC;color:#4F9A86;display:flex;align-items:center;justify-content:center;font-size:15px;font-weight:600;">민</div>
              <span style="font-size:15px;font-weight:600;flex:1;">민수</span>
              <div style="display:flex;align-items:center;gap:6px;"><span style="width:8px;height:8px;border-radius:50%;background:#4F9A86;"></span><span style="font-size:22px;font-weight:300;">82</span></div>
            </div>
          </div>

          <!-- 방향·장소 칩 -->
          <div style="display:flex;flex-direction:column;gap:11px;">
            <div style="font-size:14px;color:#6E6A63;padding-left:2px;">오늘 좋은 방향과 장소</div>
            <div style="display:flex;flex-wrap:wrap;gap:9px;">
              <span style="background:#F3F1EC;border:1px solid #ECE8E1;border-radius:999px;padding:9px 15px;font-size:14px;">동쪽</span>
              <span style="background:#F3F1EC;border:1px solid #ECE8E1;border-radius:999px;padding:9px 15px;font-size:14px;">남향 창가</span>
              <span style="background:#F3F1EC;border:1px solid #ECE8E1;border-radius:999px;padding:9px 15px;font-size:14px;">조용한 카페</span>
              <span style="background:#F3F1EC;border:1px solid #ECE8E1;border-radius:999px;padding:9px 15px;font-size:14px;">오후 2–4시</span>
            </div>
          </div>

          <!-- 가지면 좋을 생각 -->
          <div style="background:#FFFFFF;border:1px solid #ECE8E1;border-radius:20px;padding:20px;display:flex;align-items:flex-start;gap:16px;">
            <span style="position:relative;width:48px;height:48px;flex:none;display:inline-block;">
              <span style="position:absolute;left:4px;top:2px;width:38px;height:30px;border-radius:16px;background:#EDEAF7;"></span>
              <span style="position:absolute;left:8px;top:34px;width:9px;height:9px;border-radius:50%;background:#EDEAF7;"></span>
              <span style="position:absolute;left:4px;top:42px;width:5px;height:5px;border-radius:50%;background:#EDEAF7;"></span>
              <span style="position:absolute;left:15px;top:9px;width:3px;height:12px;background:#C9A14B;border-radius:2px;"></span>
              <span style="position:absolute;left:15px;top:19px;width:10px;height:3px;background:#C9A14B;border-radius:2px;transform:rotate(20deg);"></span>
              <span style="position:absolute;left:26px;top:11px;width:6px;height:6px;background:#C6BAE7;border-radius:2px;transform:rotate(45deg);"></span>
            </span>
            <div><div style="font-size:15px;font-weight:600;margin-bottom:6px;">가지면 좋을 생각</div><div style="font-size:14px;color:#6E6A63;line-height:1.6;">마음이 무거우면 몸을 먼저 움직여 보세요. 작은 산책 한 번이 생각보다 많은 걸 바꿉니다.</div></div>
          </div>

          <!-- 오늘의 럭키 -->
          <div style="display:flex;flex-direction:column;gap:12px;">
            <div style="font-size:15px;font-weight:600;padding-left:2px;">오늘의 럭키</div>
            <div style="display:flex;gap:10px;">
              <div style="flex:1;background:#F8E3EA;border-radius:18px;padding:16px 8px 14px;display:flex;flex-direction:column;align-items:center;gap:9px;text-align:center;">
                <span style="position:relative;width:40px;height:34px;display:inline-block;"><span style="position:absolute;left:2px;top:5px;width:24px;height:24px;border-radius:50%;background:#EBACC2;"></span><span style="position:absolute;left:16px;top:9px;width:20px;height:20px;border-radius:50%;background:#F0CDD9;"></span><span style="position:absolute;left:8px;top:10px;width:6px;height:5px;border-radius:50%;background:#FBFAF7;opacity:.8;"></span></span>
                <div style="font-size:11px;color:#B5738A;">행운의 색</div>
                <div style="font-size:15px;font-weight:600;">로즈</div>
              </div>
              <div style="flex:1;background:#EDEAF7;border-radius:18px;padding:16px 8px 14px;display:flex;flex-direction:column;align-items:center;gap:9px;text-align:center;">
                <span style="position:relative;width:40px;height:34px;display:inline-block;"><span style="position:absolute;left:6px;top:0;width:28px;height:28px;border-radius:9px;background:#FFFFFF;border:1.5px solid #C9BFE6;"></span><span style="position:absolute;left:16px;top:6px;width:4px;height:16px;background:#8B84C4;border-radius:2px;"></span><span style="position:absolute;left:11px;top:9px;width:14px;height:4px;background:#8B84C4;border-radius:2px;"></span><span style="position:absolute;left:11px;top:9px;width:14px;height:4px;background:#8B84C4;border-radius:2px;transform:rotate(90deg);transform-origin:center;"></span></span>
                <div style="font-size:11px;color:#7C74A8;">행운의 숫자</div>
                <div style="font-size:15px;font-weight:600;">18</div>
              </div>
              <div style="flex:1;background:#F9E8D6;border-radius:18px;padding:16px 8px 14px;display:flex;flex-direction:column;align-items:center;gap:9px;text-align:center;">
                <span style="position:relative;width:40px;height:34px;display:inline-block;"><span style="position:absolute;left:2px;top:20px;width:36px;height:9px;border-radius:50%;background:#F0E4D2;"></span><span style="position:absolute;left:8px;top:8px;width:24px;height:16px;border-radius:14px 14px 4px 4px;background:#E3A878;"></span><span style="position:absolute;left:18px;top:2px;width:2px;height:6px;background:#D8C4A8;border-radius:2px;"></span><span style="position:absolute;left:24px;top:3px;width:2px;height:5px;background:#D8C4A8;border-radius:2px;"></span></span>
                <div style="font-size:11px;color:#B0803F;">행운의 메뉴</div>
                <div style="font-size:15px;font-weight:600;">카레</div>
              </div>
            </div>
          </div>

          <!-- 행동 카드 -->
          <div style="background:#EDEAF7;border-radius:20px;padding:18px;display:flex;flex-direction:column;gap:14px;">
            <div style="font-size:12px;color:#6E6A63;font-weight:600;">오늘의 행동</div>
            <div style="font-size:16px;line-height:1.55;">오후에, 저장한 사람에게 안부 한 줄 어때요?</div>
            <button style="align-self:flex-start;border:none;background:#5A6BC4;color:#fff;font-size:14px;font-weight:600;padding:11px 20px;border-radius:999px;cursor:pointer;">한 문장 복사</button>
          </div>

          <button style="width:100%;background:#FFFFFF;border:1px solid #ECE8E1;color:#2B2A28;font-size:15px;font-weight:600;padding:15px;border-radius:999px;cursor:pointer;">오늘 결과 공유하기</button>
        </div>
      </div>
`;
}
