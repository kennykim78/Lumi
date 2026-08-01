// R3 개정3 묶음2 step1 정적 이식 — 컴프 2a 홈 · 캐릭터 적용(관계 모드) 아트보드 목업 그대로(로직 0·기존 코드 참조 0).
// SOURCE: 컴프 아트보드 **2a**. 매핑 단일 출처 = `.Lumi_doc/lumi-comp-mirror-map.md`
//   (라인 범위는 적지 않는다 — 라이브가 커질 때마다 썩어 다음 오독의 근거가 된다.)
// t() 키 추출·엔진 슬롯 바인딩·로직 연결은 R3 step3(승인 후).
export function homeWarmStaticHtml() {
  return `      <div style="background:var(--color-bg);display:flex;flex-direction:column;color:var(--color-text);">
        <div style="position:relative;padding:34px 24px 0;display:flex;justify-content:space-between;align-items:center;">
          <span style="position:absolute;left:120px;top:30px;width:5px;height:5px;background:var(--element-earth);transform:rotate(45deg);border-radius:1px;opacity:.5;"></span>
          <span style="position:absolute;left:150px;top:44px;width:3px;height:3px;background:var(--token-caution-fg);transform:rotate(45deg);border-radius:1px;opacity:.5;"></span>
          <span style="font-size:14px;color:var(--color-text-muted);">민수님, 수요일이에요</span>
          <span style="font-size:17px;font-weight:600;letter-spacing:-0.02em;color:var(--color-text);display:inline-flex;align-items:center;">ye<span style="width:10px;height:10px;margin:0 1px;border-radius:50%;border:1.5px solid var(--color-text);box-shadow:inset -2.6px 0 0 var(--color-text);display:inline-block;"></span>na</span>
        </div>
        <div style="padding:20px 24px 26px;display:flex;flex-direction:column;gap:26px;">

          <!-- 1. 케미보드 (대표) -->
          <a href="#" style="display:block;background:linear-gradient(140deg,var(--home-hero-grad-start),var(--home-hero-grad-end));border-radius:26px;padding:22px;color:inherit;position:relative;">
            <span style="position:absolute;right:26px;top:20px;width:6px;height:6px;background:var(--home-hero-cta-bg);transform:rotate(45deg);border-radius:1px;opacity:.5;"></span>
            <span style="position:absolute;right:60px;top:34px;width:4px;height:4px;background:var(--home-hero-cta-bg);transform:rotate(45deg);border-radius:1px;opacity:.4;"></span>
            <div style="display:flex;align-items:center;gap:16px;">
              <span style="width:66px;height:66px;display:flex;align-items:center;justify-content:center;"><span style="position:relative;width:60px;height:60px;display:inline-block;"><span style="position:absolute;left:3px;top:3px;width:54px;height:54px;border-radius:50%;background:repeating-conic-gradient(var(--illus-curry-body) 0deg 14deg,transparent 14deg 45deg);"></span><span style="position:absolute;left:12px;top:12px;width:36px;height:36px;border-radius:50%;background:var(--mascot-sun-body);"></span><span style="position:absolute;left:21px;top:25px;width:5px;height:5px;border-radius:50%;background:var(--mascot-sun-ink);"></span><span style="position:absolute;left:34px;top:25px;width:5px;height:5px;border-radius:50%;background:var(--mascot-sun-ink);"></span><span style="position:absolute;left:24px;top:30px;width:12px;height:7px;border-bottom:2.5px solid var(--mascot-sun-ink);border-radius:0 0 12px 12px;"></span><span style="position:absolute;left:17px;top:31px;width:7px;height:5px;border-radius:50%;background:var(--mascot-sun-cheek);"></span><span style="position:absolute;left:36px;top:31px;width:7px;height:5px;border-radius:50%;background:var(--mascot-sun-cheek);"></span></span></span>
              <div style="flex:1;">
                <div style="font-size:12px;color:var(--color-accent-warm);font-weight:700;letter-spacing:0.03em;margin-bottom:4px;">다같이 · 지금 인기</div>
                <div style="font-size:23px;font-weight:700;letter-spacing:-0.02em;line-height:1.2;">케미 보드</div>
                <div style="font-size:13px;color:var(--home-hero-desc);margin-top:5px;line-height:1.5;">방을 만들고 코드·QR로 친구들을 불러요</div>
              </div>
            </div>
            <div style="margin-top:18px;display:flex;align-items:center;gap:10px;">
              <span style="flex:1;background:var(--home-hero-cta-bg);color:#fff;text-align:center;font-size:15px;font-weight:600;padding:13px;border-radius:999px;">방 만들기</span>
              <span style="background:var(--color-surface);color:var(--color-accent-warm);font-size:14px;font-weight:600;padding:13px 18px;border-radius:999px;">코드 입력</span>
            </div>
          </a>

          <!-- 2. 카테고리 버튼 -->
          <div style="display:flex;flex-direction:column;gap:12px;">
            <div style="font-size:14px;color:var(--color-text-muted);padding-left:2px;">오늘은 어떤 걸 볼까요?</div>
            <div style="display:grid;grid-template-columns:repeat(4,1fr);gap:10px;">
              <a href="#" style="background:var(--situation-bored);border-radius:18px;padding:14px 4px 12px;display:flex;flex-direction:column;align-items:center;gap:9px;color:inherit;">
                <span style="position:relative;width:44px;height:44px;display:inline-block;"><span style="position:absolute;right:0;top:0;width:7px;height:7px;background:var(--element-earth);border-radius:2px;transform:rotate(45deg);"></span><span style="position:absolute;left:4px;top:6px;width:34px;height:34px;border-radius:50%;background:var(--mascot-moon-body);"></span><span style="position:absolute;left:13px;top:20px;width:6px;height:4px;border-bottom:2px solid var(--mascot-moon-ink);border-radius:0 0 8px 8px;"></span><span style="position:absolute;left:24px;top:20px;width:6px;height:4px;border-bottom:2px solid var(--mascot-moon-ink);border-radius:0 0 8px 8px;"></span><span style="position:absolute;left:10px;top:25px;width:6px;height:3px;border-radius:50%;background:var(--mascot-moon-cheek);"></span><span style="position:absolute;left:28px;top:25px;width:6px;height:3px;border-radius:50%;background:var(--mascot-moon-cheek);"></span><span style="position:absolute;left:18px;top:26px;width:6px;height:4px;border-bottom:2px solid var(--mascot-moon-ink);border-radius:0 0 8px 8px;"></span></span>
                <span style="font-size:12.5px;font-weight:600;">오늘</span>
              </a>
              <a href="#" style="background:var(--situation-bond);border-radius:18px;padding:14px 4px 12px;display:flex;flex-direction:column;align-items:center;gap:9px;color:inherit;">
                <span style="position:relative;width:44px;height:44px;display:inline-block;"><span style="position:absolute;left:3px;top:17px;width:38px;height:20px;border-radius:12px;background:var(--mascot-cloud-body);"></span><span style="position:absolute;left:6px;top:10px;width:18px;height:18px;border-radius:50%;background:var(--mascot-cloud-body);"></span><span style="position:absolute;left:21px;top:8px;width:20px;height:20px;border-radius:50%;background:var(--mascot-cloud-body);"></span><span style="position:absolute;left:15px;top:21px;width:4px;height:4px;border-radius:50%;background:var(--mascot-cloud-ink);"></span><span style="position:absolute;left:26px;top:21px;width:4px;height:4px;border-radius:50%;background:var(--mascot-cloud-ink);"></span><span style="position:absolute;left:19px;top:25px;width:8px;height:4px;border-bottom:2px solid var(--mascot-cloud-ink);border-radius:0 0 8px 8px;"></span></span>
                <span style="font-size:12.5px;font-weight:600;">친구</span>
              </a>
              <a href="#" style="background:var(--situation-date);border-radius:18px;padding:14px 4px 12px;display:flex;flex-direction:column;align-items:center;gap:9px;color:inherit;">
                <span style="position:relative;width:44px;height:44px;display:inline-block;"><span style="position:absolute;left:17px;top:0;width:5px;height:5px;border-radius:50%;background:var(--mascot-heart-antenna);"></span><span style="position:absolute;left:21px;top:0;width:5px;height:5px;border-radius:50%;background:var(--mascot-heart-antenna);"></span><span style="position:absolute;left:19px;top:3px;width:5px;height:5px;background:var(--mascot-heart-antenna);transform:rotate(45deg);"></span><span style="position:absolute;left:5px;top:9px;width:33px;height:33px;border-radius:50%;background:var(--mascot-heart-body);"></span><span style="position:absolute;left:14px;top:22px;width:4px;height:4px;border-radius:50%;background:var(--mascot-heart-ink);"></span><span style="position:absolute;left:26px;top:22px;width:4px;height:4px;border-radius:50%;background:var(--mascot-heart-ink);"></span><span style="position:absolute;left:9px;top:26px;width:7px;height:4px;border-radius:50%;background:var(--mascot-heart-cheek);"></span><span style="position:absolute;left:28px;top:26px;width:7px;height:4px;border-radius:50%;background:var(--mascot-heart-cheek);"></span><span style="position:absolute;left:18px;top:29px;width:7px;height:4px;border-bottom:2px solid var(--mascot-heart-ink);border-radius:0 0 8px 8px;"></span></span>
                <span style="font-size:12.5px;font-weight:600;">소개팅</span>
              </a>
              <a href="#" style="background:var(--situation-work);border-radius:18px;padding:14px 4px 12px;display:flex;flex-direction:column;align-items:center;gap:9px;color:inherit;">
                <span style="position:relative;width:44px;height:44px;display:inline-block;"><span style="position:absolute;left:21px;top:1px;width:2px;height:7px;background:var(--mascot-block-antenna);"></span><span style="position:absolute;left:18px;top:0;width:7px;height:7px;border-radius:50%;background:var(--element-earth);"></span><span style="position:absolute;left:6px;top:9px;width:32px;height:32px;border-radius:11px;background:var(--mascot-block-body);"></span><span style="position:absolute;left:15px;top:21px;width:4px;height:4px;border-radius:50%;background:var(--mascot-block-ink);"></span><span style="position:absolute;left:26px;top:21px;width:4px;height:4px;border-radius:50%;background:var(--mascot-block-ink);"></span><span style="position:absolute;left:18px;top:29px;width:9px;height:2px;border-radius:2px;background:var(--mascot-block-ink);"></span></span>
                <span style="font-size:12.5px;font-weight:600;">회의</span>
              </a>
            </div>
          </div>

          <!-- 3. 오늘의 사람 (부가) -->
          <div style="display:flex;flex-direction:column;gap:12px;">
            <div style="display:flex;align-items:center;justify-content:space-between;padding:0 2px;">
              <span style="font-size:16px;font-weight:600;">오늘의 사람</span>
              <span style="font-size:13px;color:var(--color-text-faint);">더보기 ›</span>
            </div>
            <div style="display:flex;gap:12px;overflow-x:auto;padding:2px 0 6px;">
              <div style="flex:0 0 156px;background:var(--color-surface);border-radius:20px;">
                <div style="height:6px;background:var(--element-wood);"></div>
                <div style="padding:16px;display:flex;flex-direction:column;gap:12px;">
                  <div style="display:flex;align-items:center;justify-content:space-between;">
                    <div style="width:44px;height:44px;border-radius:50%;background:var(--token-good-bg);color:var(--element-wood);display:flex;align-items:center;justify-content:center;font-size:17px;font-weight:600;">민</div>
                    <div style="display:flex;align-items:baseline;gap:5px;"><span style="width:8px;height:8px;border-radius:50%;background:var(--element-wood);display:inline-block;"></span><span style="font-size:34px;font-weight:300;line-height:1;">82</span></div>
                  </div>
                  <div><div style="font-size:16px;font-weight:600;">민수</div><div style="font-size:12.5px;color:var(--color-text-muted);line-height:1.45;margin-top:4px;">커피 한잔 하자고 먼저 연락해봐요</div></div>
                </div>
              </div>
              <div style="flex:0 0 156px;background:var(--color-surface);border-radius:20px;">
                <div style="height:6px;background:var(--element-earth);"></div>
                <div style="padding:16px;display:flex;flex-direction:column;gap:12px;">
                  <div style="display:flex;align-items:center;justify-content:space-between;">
                    <div style="width:44px;height:44px;border-radius:50%;background:var(--token-mid-bg);color:var(--element-earth);display:flex;align-items:center;justify-content:center;font-size:17px;font-weight:600;">지</div>
                    <div style="display:flex;align-items:baseline;gap:5px;"><span style="width:8px;height:8px;border-radius:50%;background:var(--element-earth);display:inline-block;"></span><span style="font-size:34px;font-weight:300;line-height:1;">58</span></div>
                  </div>
                  <div><div style="font-size:16px;font-weight:600;">지훈</div><div style="font-size:12.5px;color:var(--color-text-muted);line-height:1.45;margin-top:4px;">가볍게 인사만 해도 좋은 날</div></div>
                </div>
              </div>
              <div style="flex:0 0 156px;background:var(--color-surface);border-radius:20px;">
                <div style="height:6px;background:var(--token-caution-fg);"></div>
                <div style="padding:16px;display:flex;flex-direction:column;gap:12px;">
                  <div style="display:flex;align-items:center;justify-content:space-between;">
                    <div style="width:44px;height:44px;border-radius:50%;background:var(--token-caution-bg);color:var(--token-caution-fg);display:flex;align-items:center;justify-content:center;font-size:17px;font-weight:600;">수</div>
                    <div style="display:flex;align-items:baseline;gap:5px;"><span style="width:8px;height:8px;border-radius:50%;background:var(--token-caution-fg);display:inline-block;"></span><span style="font-size:34px;font-weight:300;line-height:1;">34</span></div>
                  </div>
                  <div><div style="font-size:16px;font-weight:600;">수진</div><div style="font-size:12.5px;color:var(--color-text-muted);line-height:1.45;margin-top:4px;">오늘은 각자의 하루, 내일이 좋아요</div></div>
                </div>
              </div>
            </div>
          </div>

          <!-- 4. 지난 모임 (히스토리) -->
          <div style="display:flex;flex-direction:column;gap:12px;">
            <div style="font-size:16px;font-weight:600;padding:0 2px;">지난 모임</div>
            <div style="background:var(--color-surface);border-radius:18px;padding:15px 18px;display:flex;align-items:center;gap:14px;">
              <div style="width:40px;height:40px;border-radius:12px;background:var(--situation-party);display:flex;align-items:center;justify-content:center;"><span style="position:relative;width:26px;height:26px;display:inline-block;"><span style="position:absolute;left:1px;top:1px;width:24px;height:24px;border-radius:50%;background:repeating-conic-gradient(var(--illus-curry-body) 0deg 14deg,transparent 14deg 45deg);"></span><span style="position:absolute;left:6px;top:6px;width:14px;height:14px;border-radius:50%;background:var(--mascot-sun-body);"></span></span></div>
              <div style="flex:1;"><div style="font-size:15px;font-weight:600;">홍대 5명 모임</div><div style="font-size:12.5px;color:var(--color-text-faint);margin-top:2px;">6월 28일 · 케미 88</div></div>
              <span style="color:var(--color-text-faint);font-size:18px;">›</span>
            </div>
          </div>

        </div>
        <div style="margin-top:auto;display:flex;justify-content:space-around;align-items:flex-end;padding:14px 24px 24px;border-top:1px solid var(--color-border);">
          <div style="display:flex;flex-direction:column;align-items:center;gap:6px;"><span style="width:20px;height:20px;border-radius:50%;border:1.6px solid var(--color-text);box-shadow:inset -5px 0 0 var(--color-text);"></span><span style="font-size:11px;color:var(--color-text);font-weight:600;">홈</span></div>
          <div style="display:flex;flex-direction:column;align-items:center;gap:6px;"><span style="position:relative;width:22px;height:16px;display:inline-block;"><span style="position:absolute;left:1px;top:2px;width:11px;height:11px;border-radius:50%;border:1.6px solid var(--color-text-faint);"></span><span style="position:absolute;right:1px;top:2px;width:11px;height:11px;border-radius:50%;border:1.6px solid var(--color-text-faint);background:var(--color-bg);"></span></span><span style="font-size:11px;color:var(--color-text-faint);">사람</span></div>
          <div style="display:flex;flex-direction:column;align-items:center;gap:6px;"><span style="display:flex;flex-direction:column;gap:3.5px;width:19px;"><span style="height:1.7px;background:var(--color-text-faint);border-radius:2px;"></span><span style="height:1.7px;background:var(--color-text-faint);border-radius:2px;width:13px;"></span><span style="height:1.7px;background:var(--color-text-faint);border-radius:2px;"></span></span><span style="font-size:11px;color:var(--color-text-faint);">설정</span></div>
        </div>
      </div>
`;
}
