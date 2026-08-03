// R3 개정3 묶음2 step1 정적 이식 — 컴프 4d People · 상세(민수) 아트보드 목업 그대로(로직 0·기존 코드 참조 0).
// SOURCE: 컴프 아트보드 **4d**. 매핑 단일 출처 = .Lumi_doc/lumi-comp-mirror-map.md
//   (라인 범위는 적지 않는다 — 라이브가 커질 때마다 썩어 다음 오독의 근거가 된다.)
// t() 키 추출·엔진 슬롯 바인딩·로직 연결은 R3 step3(승인 후).
export function peopleDetailStaticHtml() {
  return `<div style="background:var(--color-bg);display:flex;flex-direction:column;color:var(--color-text)">
        <div style="padding:32px 24px 4px;display:flex;align-items:center;justify-content:space-between;"><span style="font-size:24px;color:var(--color-text-muted);line-height:1;">‹</span><span style="font-size:13px;color:var(--color-text-muted);">사람</span><span style="font-size:18px;color:var(--color-text-faint);">⋯</span></div>
        <div style="padding:12px 24px 28px;display:flex;flex-direction:column;gap:20px;">
          <div style="display:flex;align-items:center;gap:14px;"><div style="width:56px;height:56px;border-radius:50%;background:var(--token-good-bg);color:var(--element-wood);display:flex;align-items:center;justify-content:center;font-size:22px;font-weight:600;">민</div><div><div style="font-size:22px;font-weight:600;">민수</div><div style="font-size:13px;color:var(--color-text-muted);margin-top:2px;">친구 · 말띠</div></div></div>
          <div style="background:var(--color-surface);border:1px solid var(--color-border);border-radius:20px;padding:20px;display:flex;flex-direction:column;gap:16px;">
            <div style="display:flex;align-items:center;justify-content:space-between;"><span style="font-size:14px;color:var(--color-text-muted);">오늘 이 사람과</span><div style="display:flex;align-items:baseline;gap:7px;"><span style="width:9px;height:9px;border-radius:50%;background:var(--element-wood);"></span><span style="font-size:36px;font-weight:300;line-height:1;">82</span></div></div>
            <div style="background:var(--token-good-bg);border-radius:16px;padding:14px 16px;display:flex;align-items:center;gap:12px;"><span style="font-size:14px;flex:1;line-height:1.5;">커피 한잔 하자고 먼저 연락해봐요</span><button style="border:1px solid var(--people-detail-action-btn-border);background:var(--color-surface);color:var(--element-wood);font-size:13px;font-weight:600;padding:8px 15px;border-radius:999px;cursor:pointer;flex:none;">복사</button></div>
          </div>
          <div style="background:var(--color-surface);border:1px solid var(--color-border);border-radius:20px;padding:20px;">
            <div style="display:flex;align-items:center;justify-content:space-between;margin-bottom:6px;"><span style="font-size:15px;font-weight:600;">지난 7일 케미</span><span style="font-size:12.5px;color:var(--element-wood);font-weight:600;">이번 주 상승세</span></div>
            <svg width="100%" height="76" viewBox="0 0 340 76" preserveAspectRatio="none" style="overflow:visible;">
              <polyline points="20,47 70,50 120,41 170,32 220,35 270,25 320,14" fill="none" stroke="var(--element-wood)" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"/>
              <circle cx="20" cy="47" r="3" fill="var(--color-surface)" stroke="var(--element-wood)" stroke-width="2"/><circle cx="70" cy="50" r="3" fill="var(--color-surface)" stroke="var(--element-wood)" stroke-width="2"/><circle cx="120" cy="41" r="3" fill="var(--color-surface)" stroke="var(--element-wood)" stroke-width="2"/><circle cx="170" cy="32" r="3" fill="var(--color-surface)" stroke="var(--element-wood)" stroke-width="2"/><circle cx="220" cy="35" r="3" fill="var(--color-surface)" stroke="var(--element-wood)" stroke-width="2"/><circle cx="270" cy="25" r="3" fill="var(--color-surface)" stroke="var(--element-wood)" stroke-width="2"/><circle cx="320" cy="14" r="5" fill="var(--element-wood)"/>
              <text x="320" y="8" font-size="10" fill="var(--element-wood)" text-anchor="middle" font-weight="700" font-family="Noto Sans KR">82</text>
            </svg>
            <div style="display:flex;justify-content:space-between;font-size:10px;color:var(--color-text-faint);margin-top:8px;"><span>목</span><span>금</span><span>토</span><span>일</span><span>월</span><span>화</span><span style="color:var(--element-wood);font-weight:600;">오늘</span></div>
          </div>
          <div style="background:var(--color-surface);border:1px solid var(--color-border);border-radius:20px;padding:20px;">
            <div style="font-size:15px;font-weight:600;margin-bottom:16px;">함께한 모임</div>
            <div style="display:flex;flex-direction:column;gap:14px;">
              <div style="display:flex;align-items:center;gap:14px;"><span style="width:11px;height:11px;border-radius:50%;background:var(--element-wood);flex:none;"></span><span style="font-size:14px;flex:1;">홍대 5명 모임</span><span style="font-size:13px;color:var(--color-text-faint);">6.28 · 케미 88</span></div>
              <div style="display:flex;align-items:center;gap:14px;"><span style="width:11px;height:11px;border-radius:50%;background:var(--element-earth);flex:none;"></span><span style="font-size:14px;flex:1;">강남 저녁</span><span style="font-size:13px;color:var(--color-text-faint);">5.12 · 케미 72</span></div>
            </div>
          </div>
          <div style="background:var(--situation-bond);border-radius:18px;padding:16px 18px;display:flex;align-items:center;gap:12px;">
            <span style="position:relative;width:24px;height:24px;flex:none;display:inline-block;"><span style="position:absolute;left:11px;top:9px;width:2px;height:13px;background:var(--element-wood);border-radius:2px;"></span><span style="position:absolute;left:2px;top:7px;width:10px;height:7px;border-radius:0 10px 0 10px;background:var(--illus-friend-sprout);transform:rotate(-8deg);"></span><span style="position:absolute;left:12px;top:5px;width:10px;height:7px;border-radius:10px 0 10px 0;background:var(--element-wood);transform:rotate(8deg);"></span></span>
            <span style="font-size:14px;color:var(--mascot-cloud-ink);flex:1;line-height:1.5;">생년을 알면 <b>띠 케미</b>가 열려요</span>
          </div>
          <div style="display:flex;gap:12px;">
            <a href="#3a" style="flex:1;background:var(--color-primary);border:none;color:#fff;font-size:15px;font-weight:600;padding:15px;border-radius:999px;cursor:pointer;text-align:center;text-decoration:none;">궁합 보기</a>
            <button style="flex:1;background:var(--color-surface);border:1px solid var(--color-border);color:var(--color-text);font-size:15px;font-weight:600;padding:15px;border-radius:999px;cursor:pointer;">리포트 보기</button>
          </div>
          <div style="font-size:12px;color:var(--color-text-faint);text-align:center;">관계 매핑 · 연인 → 소개팅(<a href="#3c" style="color:#B5738A;">3c</a>) · 친구·직장·가족·미지정 → 친목(<a href="#3a" style="color:var(--element-wood);">3a</a>)</div>
        </div>
      </div>`;
}
