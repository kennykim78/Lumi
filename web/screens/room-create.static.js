// R3 step1 정적 이식 — 컴프 8a 아트보드 목업 그대로 (로직 0·기존 코드 참조 0).
// SOURCE: 컴프 아트보드 **8a**. 매핑 단일 출처 = `.Lumi_doc/lumi-comp-mirror-map.md`
//   (라인 범위는 적지 않는다 — 라이브가 커질 때마다 썩어 다음 오독의 근거가 된다.)
// 프레임 제거 · hex→tokens.css 토큰 · 헤더 마스코트=정식 SVG(mascot.js SHAPES.sun) · 파티 앰버 CTA=--home-hero-cta-bg.
// t() 키 추출·엔진 슬롯 바인딩·로직 연결은 R3 step3(승인 후).
export function roomCreateStaticHtml() {
  return `<div style="background:var(--color-bg);display:flex;flex-direction:column;color:var(--color-text);">
        <div style="background:linear-gradient(var(--situation-party),rgba(249,232,214,0));padding:30px 24px 8px;">
          <div style="display:flex;align-items:center;justify-content:space-between;"><span style="font-size:24px;color:var(--color-text-muted);line-height:1;">‹</span><span style="font-size:13px;color:var(--party-muted-text);font-weight:600;">케미 보드</span><span style="width:18px;"></span></div>
          <div style="display:flex;flex-direction:column;align-items:center;gap:14px;margin-top:6px;">
            <span style="position:relative;width:60px;height:60px;flex:none;display:inline-block;"><svg viewBox="0 0 54 54" width="60" height="60" role="img" aria-hidden="true"><line x1="27" y1="10.5" x2="27" y2="3" stroke="var(--mascot-sun-ray)" stroke-width="2.6" stroke-linecap="round"/><line x1="38.67" y1="15.33" x2="43.97" y2="10.03" stroke="var(--mascot-sun-ray)" stroke-width="2.6" stroke-linecap="round"/><line x1="43.5" y1="27" x2="51" y2="27" stroke="var(--mascot-sun-ray)" stroke-width="2.6" stroke-linecap="round"/><line x1="38.67" y1="38.67" x2="43.97" y2="43.97" stroke="var(--mascot-sun-ray)" stroke-width="2.6" stroke-linecap="round"/><line x1="27" y1="43.5" x2="27" y2="51" stroke="var(--mascot-sun-ray)" stroke-width="2.6" stroke-linecap="round"/><line x1="15.33" y1="38.67" x2="10.03" y2="43.97" stroke="var(--mascot-sun-ray)" stroke-width="2.6" stroke-linecap="round"/><line x1="10.5" y1="27" x2="3" y2="27" stroke="var(--mascot-sun-ray)" stroke-width="2.6" stroke-linecap="round"/><line x1="15.33" y1="15.33" x2="10.03" y2="10.03" stroke="var(--mascot-sun-ray)" stroke-width="2.6" stroke-linecap="round"/><circle cx="27" cy="27" r="16" fill="var(--mascot-sun-body)"/><circle cx="21.25" cy="24.25" r="2.25" fill="var(--mascot-sun-ink)"/><circle cx="32.25" cy="24.25" r="2.25" fill="var(--mascot-sun-ink)"/><ellipse cx="19" cy="30" rx="3" ry="2" fill="var(--mascot-sun-cheek)"/><ellipse cx="35" cy="30" rx="3" ry="2" fill="var(--mascot-sun-cheek)"/><path d="M22 27 Q27 33 32 27" fill="none" stroke="var(--mascot-sun-ink)" stroke-width="2" stroke-linecap="round"/></svg></span>
            <div style="text-align:center;"><h1 style="font-size:23px;font-weight:600;margin:0 0 6px;letter-spacing:-0.02em;">다같이 케미 보드</h1><div style="font-size:14px;color:var(--color-text-muted);line-height:1.5;">방을 만들고 코드나 QR로 친구들을 불러요</div></div>
          </div>
        </div>
        <div style="padding:20px 24px 26px;display:flex;flex-direction:column;gap:16px;">
          <div>
            <div style="font-size:13px;color:var(--color-text-muted);margin-bottom:9px;">내 정보</div>
            <div style="background:var(--color-surface);border:1px solid var(--color-border);border-radius:18px;padding:14px 18px;display:flex;align-items:center;gap:13px;">
              <div style="width:40px;height:40px;border-radius:50%;background:var(--token-mid-bg);color:var(--home-hero-cta-bg);display:flex;align-items:center;justify-content:center;font-size:16px;font-weight:600;flex:none;">예</div>
              <div style="flex:1;"><div style="font-size:15px;font-weight:600;">예나 <span style="font-size:12px;color:var(--party-muted-text);background:var(--situation-party);padding:2px 8px;border-radius:999px;font-weight:600;margin-left:2px;">호스트</span></div><div style="font-size:13px;color:var(--color-text-muted);margin-top:1px;">1994. 07. 22</div></div>
              <span style="font-size:13px;color:var(--home-hero-cta-bg);font-weight:600;">수정</span>
            </div>
          </div>
          <div>
            <div style="font-size:13px;color:var(--color-text-muted);margin-bottom:9px;">이 방에서 부를 이름 <span style="color:var(--color-text-faint);">(선택)</span></div>
            <div style="background:var(--color-surface);border:1px solid var(--color-border);border-radius:18px;padding:15px 20px;display:flex;align-items:center;"><span style="font-size:16px;flex:1;">예나</span><span style="font-size:13px;color:var(--color-text-faint);">기본 이름</span></div>
          </div>
          <div style="font-size:12px;color:var(--color-text-faint);text-align:center;line-height:1.5;">호스트인 나도 케미 보드에 함께해요 · 방은 6시간 뒤 사라져요</div>
          <button style="width:100%;background:var(--home-hero-cta-bg);border:none;color:var(--color-on-primary);font-size:16px;font-weight:600;padding:17px;border-radius:999px;cursor:pointer;">방 만들기</button>
          <button style="width:100%;background:var(--color-surface);border:1px solid var(--color-border);color:var(--color-text);font-size:15px;font-weight:600;padding:14px;border-radius:999px;cursor:pointer;">코드 입력</button>
        </div>
      </div>`;
}
